import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from deploy import autodeploy as release
from deploy.autodeploy import Validation
from worker import pages


SHA = 'a' * 40
OLD = 'b' * 40
PR = 'refs/pull/14/head'


def run(**changes):
    return dict({
        'head_sha': SHA, 'repository': {'full_name': release.REPO},
        'event': 'push', 'head_branch': 'main', 'pull_requests': [],
        'head_repository': {'full_name': release.REPO},
        'status': 'completed', 'conclusion': 'success',
    }, **changes)


class Permissions(unittest.TestCase):
    def test_only_fetch_has_the_longer_timeout(self):
        with patch.object(release.subprocess, 'check_output', return_value='ok') as command:
            for action in ('fetch', 'ls-remote', 'checkout', 'rev-parse'):
                release.git(action)
                self.assertEqual(command.call_args.kwargs['timeout'], 360 if action == 'fetch' else 90)

    def test_only_latest_success_on_main_can_publish(self):
        for changes in ({'conclusion': 'failure'}, {'event': 'pull_request'}, {'head_branch': 'dev'},
                        {'head_sha': OLD}, {'head_repository': {'full_name': 'fork/demo'}},
                        {'status': 'queued'}, {'event': 'schedule'}):
            with self.subTest(changes), patch.object(release, 'api', return_value={'workflow_runs': [run(**changes)]}):
                self.assertIsNot(release.validation(release.MAIN, SHA), Validation.PASSED)
        with patch.object(release, 'api', return_value={'workflow_runs': [run(conclusion='failure'), run()]}):
            self.assertIsNot(release.validation(release.MAIN, SHA), Validation.PASSED)
        with patch.object(release, 'api', return_value={'workflow_runs': [run()]}):
            self.assertIs(release.validation(release.MAIN, SHA), Validation.PASSED)

    def test_pr_must_match_open_head(self):
        workflow = run(event='pull_request', head_branch='web', pull_requests=[{'number': 14}])
        pr = {'state': 'open', 'base': {'ref': 'main'},
              'head': {'ref': 'web', 'sha': SHA, 'repo': {'full_name': release.REPO}}}
        with patch.object(release, 'api', side_effect=[{'workflow_runs': [workflow]}, pr]):
            self.assertIs(release.validation(PR, SHA), Validation.PASSED)
        for change in ({'state': 'closed'}, {'base': {'ref': 'test'}}, {'head': {**pr['head'], 'sha': OLD}}):
            with patch.object(release, 'api', side_effect=[{'workflow_runs': [workflow]}, {**pr, **change}]):
                self.assertIsNot(release.validation(PR, SHA), Validation.PASSED)

    def test_only_exact_main_push_can_start_early(self):
        running = run(status='in_progress', conclusion=None)
        with patch.object(release, 'api', return_value={'workflow_runs': [running]}):
            self.assertIs(release.validation(release.MAIN, SHA), Validation.RUNNING)
        for changes in ({'event': 'pull_request'}, {'event': 'workflow_dispatch'},
                        {'head_repository': {'full_name': 'fork/demo'}},
                        {'head_branch': 'feature'}, {'head_sha': OLD}, {'status': 'queued'}):
            candidate = {**running, **changes}
            with self.subTest(changes), patch.object(release, 'api', return_value={'workflow_runs': [candidate]}):
                self.assertIs(release.validation(release.MAIN, SHA), Validation.PENDING)
        with patch.object(release, 'api', return_value={'workflow_runs': [{**running, 'event': 'pull_request'}]}):
            self.assertIs(release.validation(PR, SHA), Validation.PENDING)

    def test_recent_status_query_changes_with_time(self):
        with patch.object(release, 'urlopen') as opening, patch.object(release.time, 'time', side_effect=[110, 122]):
            opening.return_value.__enter__.return_value.read.return_value = b'{}'
            release.api('actions/workflows/pages.yml/runs?head_sha=' + SHA)
            release.api('actions/workflows/pages.yml/runs?head_sha=' + SHA)
            first, second = [call.args[0] for call in opening.call_args_list]
            self.assertIn('?head_sha=' + SHA + '&ts=', first.full_url)
            self.assertNotEqual(first.full_url, second.full_url)
            self.assertEqual(first.get_header('Cache-control'), 'no-cache')

    def test_forks_cannot_target_production(self):
        for branch in ('main', 'pr-1/main', 'main\n', 'pr-1.other', 'pr-0'):
            with self.assertRaises(ValueError):
                release.preview(None, branch, SHA)


class Deployment(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name).resolve()
        self.app = self.home / 'candidate'
        self.app.mkdir()
        releases = self.home / 'releases'
        (releases / OLD).mkdir(parents=True)
        (releases / 'current').symlink_to(OLD)
        (self.home / 'data').mkdir()
        (self.home / 'data/revision.json').write_text('{}')
        self.enterContext(patch.multiple(release, STATE=self.home, RELEASES=releases,
                                         ACTIVE=releases / 'current'))
        self.heads = self.enterContext(patch.object(release, 'heads', return_value={release.MAIN: SHA}))
        self.publish = self.enterContext(patch.object(release, 'publish'))

    def test_no_upload_when_checkout_was_superseded(self):
        self.heads.return_value[release.MAIN] = 'c' * 40
        with self.assertRaises(ValueError):
            release.promote(self.app, SHA)
        self.assertEqual(release.current().name, OLD)
        self.publish.assert_not_called()

    def test_failed_promotion_and_retry(self):
        self.publish.side_effect = RuntimeError('test failure')
        with self.assertRaises(RuntimeError):
            release.promote(self.app, SHA)
        self.assertEqual(release.current().name, OLD)
        self.publish.side_effect = None
        release.promote(self.app, SHA)
        self.assertEqual(release.current().name, SHA)
        release.refresh()
        self.publish.assert_called_with(release.RELEASES / SHA, refresh=True)
        self.assertTrue((release.RELEASES / OLD).is_dir())

    def test_identical_head_does_not_query_rest_or_republish(self):
        self.heads.return_value[release.MAIN] = OLD
        with patch.object(release, 'api') as api, patch.object(release, 'deploy') as deploy:
            release.poll()
            api.assert_not_called()
            deploy.assert_not_called()

    def test_ci_failure_and_new_sha(self):
        with patch.object(release, 'validation', side_effect=[Validation.FAILED, Validation.PASSED]), patch.object(release, 'deploy') as deploy:
            release.poll()
            deploy.assert_not_called()
            self.heads.return_value[release.MAIN] = 'c' * 40
            release.poll()
            deploy.assert_called_once_with(release.MAIN, 'c' * 40)

    def test_build_overlaps_ci_but_upload_waits_for_success(self):
        statuses = [Validation.RUNNING, Validation.RUNNING, Validation.PASSED]
        with patch.object(release, 'validation', side_effect=statuses) as ci, \
                patch.object(release, 'checkout') as checkout, patch.object(release, 'build') as build, \
                patch.object(release.time, 'sleep') as sleep:
            build.side_effect = lambda app: self.assertEqual(ci.call_count, 1)
            self.publish.side_effect = lambda app: self.assertEqual(ci.call_count, 3)
            release.poll()
            sleep.assert_called_once_with(12)
            checkout.assert_called_once()
            build.assert_called_once()
            self.publish.assert_called_once()
            self.assertEqual(release.current().name, SHA)

    def test_failed_or_pending_build_is_never_promoted(self):
        for final in (Validation.FAILED, Validation.PENDING, Validation.RUNNING):
            with self.subTest(final), patch.object(release, 'validation', return_value=final), \
                    patch.object(release, 'checkout'), patch.object(release, 'build'), \
                    patch.object(release.time, 'sleep') as sleep:
                self.assertFalse(release.deploy(release.MAIN, SHA))
                self.assertEqual(sleep.call_count, 0 if final is Validation.FAILED else 4)
                self.publish.assert_not_called()
                self.assertEqual(release.current().name, OLD)

    def test_new_head_discards_in_progress_build(self):
        self.heads.side_effect = [{release.MAIN: SHA}, {release.MAIN: OLD}]
        with patch.object(release, 'validation', return_value=Validation.RUNNING), \
                patch.object(release, 'checkout'), patch.object(release, 'build') as build:
            release.poll()
            build.assert_called_once()
            self.publish.assert_not_called()
            self.assertEqual(release.current().name, OLD)

    def test_pending_validation_retries_next_tick_without_rebuilding(self):
        states = [Validation.PENDING, Validation.PENDING, Validation.RUNNING,
                  Validation.RUNNING, Validation.PASSED]
        with patch.object(release.time, 'time') as now, patch.object(release, 'validation', side_effect=states), \
                patch.object(release, 'deploy', side_effect=[False, True]) as deploy:
            for tick, expected in [(0, 0), (30, 0), (60, 1), (250, 1), (280, 2)]:
                now.return_value = 1000 + tick
                release.poll()
                self.assertEqual(deploy.call_count, expected)

    def test_pr_never_builds_until_approved(self):
        self.heads.return_value = {release.MAIN: OLD, PR: SHA}
        with patch.object(release, 'validation', return_value=Validation.RUNNING), \
                patch.object(release, 'deploy') as deploy:
            release.poll()
            deploy.assert_not_called()

    def test_missing_live_data_never_uses_old_checkout(self):
        with patch.object(pages, 'publish') as upload, self.assertRaises(ValueError):
            pages.cycle(self.home, existing=True)
        upload.assert_not_called()

    def test_preview_uses_trusted_controls_and_rejects_links(self):
        trusted = self.home / 'trusted'
        trusted.mkdir()
        for name in ('_worker.js', '_headers', '_routes.json', '_redirects'):
            (self.app / name).write_text('candidate')
            (trusted / name).write_text('trusted')
        (self.app / 'index.html').write_text('web')
        site = self.home / 'preview'
        release.prepare_preview(self.app, site, trusted, SHA)
        self.assertEqual((site / '_worker.js').read_text(), 'trusted')
        self.assertEqual(json.loads((site / 'despliegue.json').read_text()), {'sha': SHA})
        (self.app / 'link.js').symlink_to(self.home / 'data/revision.json')
        with self.assertRaises(ValueError):
            release.prepare_preview(self.app, self.home / 'bad', trusted, SHA)


if __name__ == '__main__':
    unittest.main()
