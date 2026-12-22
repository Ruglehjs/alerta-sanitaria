import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from deploy import autodeploy as release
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
    def test_only_latest_success_on_main_can_publish(self):
        for changes in ({'conclusion': 'failure'}, {'event': 'pull_request'}, {'head_branch': 'dev'},
                        {'head_sha': OLD}, {'head_repository': {'full_name': 'fork/demo'}},
                        {'status': 'queued'}, {'event': 'schedule'}):
            with self.subTest(changes), patch.object(release, 'api', return_value={'workflow_runs': [run(**changes)]}):
                self.assertFalse(release.approved(release.MAIN, SHA))
        with patch.object(release, 'api', return_value={'workflow_runs': [run(conclusion='failure'), run()]}):
            self.assertFalse(release.approved(release.MAIN, SHA))
        with patch.object(release, 'api', return_value={'workflow_runs': [run()]}):
            self.assertTrue(release.approved(release.MAIN, SHA))

    def test_pr_must_match_open_head(self):
        workflow = run(event='pull_request', head_branch='web', pull_requests=[{'number': 14}])
        pr = {'state': 'open', 'base': {'ref': 'main'},
              'head': {'ref': 'web', 'sha': SHA, 'repo': {'full_name': release.REPO}}}
        with patch.object(release, 'api', side_effect=[{'workflow_runs': [workflow]}, pr]):
            self.assertTrue(release.approved(PR, SHA))
        for change in ({'state': 'closed'}, {'base': {'ref': 'test'}}, {'head': {**pr['head'], 'sha': OLD}}):
            with patch.object(release, 'api', side_effect=[{'workflow_runs': [workflow]}, {**pr, **change}]):
                self.assertFalse(release.approved(PR, SHA))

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
        with patch.object(release, 'approved', side_effect=[False, True]), patch.object(release, 'deploy') as deploy:
            release.poll()
            deploy.assert_not_called()
            self.heads.return_value[release.MAIN] = 'c' * 40
            release.poll()
            deploy.assert_called_once_with(release.MAIN, 'c' * 40)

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
