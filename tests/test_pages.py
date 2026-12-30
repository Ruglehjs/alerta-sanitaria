import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from urllib.error import HTTPError, URLError
from pathlib import Path
from unittest.mock import patch

from worker import pages
from worker.refresh import PUBLIC, save


class Pages(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        self.state = self.home / 'state'
        self.data = self.state / 'data'
        self.data.mkdir(parents=True)
        snap, self.revision = pages.checked(PUBLIC)
        save(snap, self.data, self.state, self.revision['checkedAt'])

    def test_database_can_check_the_cut_without_the_audit_scripts(self):
        # El puente de PostgreSQL monta worker y los datos, sin los scripts de cotejo.
        (self.home / 'worker').mkdir()
        for module in Path(pages.__file__).parent.glob('*.py'):
            shutil.copyfile(module, self.home / 'worker' / module.name)
        (self.home / 'public').mkdir()
        (self.home / 'public/data').symlink_to(PUBLIC, target_is_directory=True)
        subprocess.run([sys.executable, '-I', '-B', '-c',
                        "import sys; sys.path.insert(0, '.'); from pathlib import Path; "
                        "from worker.pages import checked; checked(Path('state/data'))"],
                       cwd=self.home, check=True)

    def test_deploy_existing_preserves_clock_and_current_data(self):
        with patch.object(pages, 'run') as fetch, patch.object(pages, 'publish') as publish, \
                patch.object(pages, 'live_cut', return_value=(self.revision, None)):
            pages.cycle(self.home, existing=True)
            fetch.assert_not_called()
            publish.assert_called_once_with(self.data, self.home / 'site', self.state)
        self.assertEqual(pages.checked(self.data)[1], self.revision)

    def test_inconsistent_csv_never_triggers_upload(self):
        csv = self.data / 'mediciones.csv'
        csv.write_bytes(csv.read_bytes().replace(b'fecha_utc', b'fecha_XXX'))
        with patch('subprocess.run') as command, self.assertRaises(ValueError):
            pages.cycle(self.home, existing=True)
        command.assert_not_called()

    def test_failed_source_never_publishes_or_changes_timestamp(self):
        with patch.object(pages, 'run', side_effect=TimeoutError), patch.object(pages, 'publish') as publish:
            with self.assertRaises(TimeoutError):
                pages.cycle(self.home)
            publish.assert_not_called()
        self.assertEqual(pages.checked(self.data)[1], self.revision)

    def test_offline_source_defers_the_turn_without_upload_or_fresh_timestamp(self):
        for error in [URLError(TimeoutError()), HTTPError('https://snifa.sma.gob.cl/', 404, '', {}, None)]:
            with self.subTest(error=error), patch.object(pages, 'fetch', side_effect=error), \
                    patch.object(pages.deis, 'review') as review, patch.object(pages, 'publish') as publish:
                pages.cycle(self.home)
                review.assert_called_once_with(self.state)
                publish.assert_not_called()
                self.assertEqual(pages.checked(self.data)[1], self.revision)

    def test_invalid_source_does_not_pass_as_a_network_timeout(self):
        for error in (URLError('certificate error'), ValueError('invalid zip')):
            with patch.object(pages, 'fetch', side_effect=error), patch.object(pages, 'publish') as publish:
                with self.assertRaises(type(error)):
                    pages.cycle(self.home)
                publish.assert_not_called()

    def test_secondary_source_can_fail_independently_of_snifa(self):
        with patch.object(pages, 'run'), patch.object(pages.deis, 'download', side_effect=TimeoutError()), \
                patch.object(pages, 'publish') as publish:
            pages.cycle(self.home)
            publish.assert_called_once()
            self.assertIsNone(pages.deis.previous(self.state))

    def test_parallel_verification_still_rejects_an_inconsistent_csv(self):
        dist = self.home / 'dist'
        shutil.copytree(self.data, dist / 'data')
        (dist / 'api').mkdir()
        (dist / 'api/revisar').write_bytes(b'api')
        (dist / 'index.html').write_bytes(b'html')

        def read(site, name, limit):
            return b'wrong' if name.endswith('.csv') else (dist / (name or 'index.html')).read_bytes()

        with patch.object(pages, 'public_file', side_effect=read):
            with self.assertRaisesRegex(ValueError, 'mediciones.csv'):
                pages.verify(dist)

    def test_mixed_versions_are_rejected(self):
        revision = {**self.revision, 'version': '0' * 64}
        (self.data / 'revision.json').write_text(json.dumps(revision))
        with self.assertRaises(ValueError):
            pages.checked(self.data)

    def test_no_remote_confirmation_on_previous_release(self):
        with patch.object(pages.ORIGIN, 'open') as open_url:
            response = open_url.return_value.__enter__.return_value
            response.status = 200
            response.read.return_value = b'{}'
            with self.assertRaises(ValueError):
                pages.verify(self.state)
            req = open_url.call_args.args[0]
            self.assertEqual(req.full_url, pages.SITE + '/data/revision.json')
            self.assertIn('AlertaSanitaria', req.get_header('User-agent'))

    def test_only_the_cloudflare_beacon_can_differ_on_the_custom_domain(self):
        config = json.dumps(dict(version='2024.11.0', token='1' * 32, r=1, spa=2), separators=(',', ':'))
        beacon = (
            '<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js/v'
            + 'a' * 45 + '" integrity="sha512-' + 'A' * 86 + '==" '
            + f"data-cf-beacon='{config}' " + 'crossorigin="anonymous"></script>\n'
        ).encode()
        original = b'<body>24 dic 2026</body>\n'
        public = original.replace(b'</body>', beacon + b'</body>')
        for name in pages.HTML_CHECKS:
            self.assertTrue(pages.matches_public(pages.DOMAIN, name, original, original))
            self.assertTrue(pages.matches_public(pages.DOMAIN, name, original, public))
            self.assertFalse(pages.matches_public(pages.SITE, name, original, public))
            for changed in (public.replace(b'24 dic', b'23 dic'), beacon + original,
                            public.replace(beacon, beacon * 2),
                            public.replace(b'insights.com', b'insights.invalid'),
                            public.replace(b'</script>', b'alert(1)</script>'),
                            public.replace(b'type="module"', b'type="module" onload="other()"')):
                self.assertFalse(pages.matches_public(pages.DOMAIN, name, original, changed))
        self.assertFalse(pages.matches_public(pages.DOMAIN, 'data/snapshot.json', original, public))


class Publication(unittest.TestCase):
    """Simulate the bridge, render and upload. No network or production credentials."""

    sha = 'a' * 40
    candidate = 'b' * 64

    def setUp(self):
        self.home = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.state = self.home / 'state'
        self.data = self.state / 'data'
        self.data.mkdir(parents=True)
        snap, self.revision = pages.checked(PUBLIC)
        save(snap, self.data, self.state, self.revision['checkedAt'])
        self.site = self.home / 'site'
        self.dist = self.site / 'dist'
        self.dist.mkdir(parents=True)
        (self.dist / '_routes.json').write_text('previous routes')
        (self.site / 'wrangler.json').write_text('previous settings')
        (self.state / 'published.json').write_text('previous review')
        self.probe = 'series/' + hashlib.sha256(b'[]').hexdigest() + '.json'
        self.receipt = dict(engine='postgresql', commit=self.sha, edition=self.candidate,
                            probe=self.probe, **self.revision)
        self.enterContext(patch.object(pages, 'live_cut', return_value=(self.receipt, snap)))
        self.enterContext(patch.dict(os.environ, {'ALERTA_COMMIT': self.sha, 'UPLOAD_ONLY': 'test'},
                                     clear=True))
        self.enterContext(patch.object(pages.time, 'sleep'))
        self.enterContext(patch.object(pages, 'event'))
        self.failure = self.enterContext(patch.object(pages, 'failure'))
        self.prepare = self.enterContext(patch.object(pages.edition, 'prepare', side_effect=self._prepare))
        self.confirm = self.enterContext(patch.object(pages.edition, 'confirm'))
        self.verify = self.enterContext(patch.object(pages, 'verify', side_effect=self._verify))
        self.command = self.enterContext(patch.object(pages.subprocess, 'run', side_effect=self._run))
        self.stop = None

    def _prepare(self, sha, revision, path):
        self.assertEqual((sha, revision), (self.sha, self.revision))
        self.assertEqual(path.parent.parent, self.site)
        self.assertEqual(path.parent.stat().st_mode & 0o077, 0)
        path.write_bytes(b'private bridge response')
        return self.candidate

    def _unchanged(self):
        self.assertEqual((self.dist / '_routes.json').read_text(), 'previous routes')
        self.assertEqual((self.site / 'wrangler.json').read_text(), 'previous settings')
        self.assertEqual((self.state / 'published.json').read_text(), 'previous review')
        self.confirm.assert_not_called()

    def _run(self, args, *, cwd, **kwargs):
        self._unchanged()
        if args[0] == 'node':
            env = kwargs['env']
            self.assertNotIn('UPLOAD_ONLY', env)
            self.assertEqual(env['ALERTA_COMMIT'], self.sha)
            self.assertEqual(env['ALERTA_DATA'], str(self.data))
            stage = Path(env['ALERTA_WORK'])
            self.assertEqual(stage.parent, self.site)
            self.assertEqual(Path(env['HOME']), stage)
            self.assertEqual(Path(env['ALERTA_POSTGRES']).read_bytes(), b'private bridge response')
            if args[1] == '--test':
                if self.stop == 'test':
                    raise subprocess.CalledProcessError(1, args)
                return
            dist = stage / 'dist'
            shutil.copytree(self.data, dist / 'data')
            shutil.copyfile(pages.BASE / 'cloudflare/wrangler.json', stage / 'wrangler.json')
            (dist / '_routes.json').write_text('new routes')
            (dist / 'index.html').write_text('https://alertasanitaria.cl/')
            (dist / 'series').mkdir()
            (dist / 'series/edicion.json').write_text(json.dumps(self.receipt))
            (dist / self.probe).write_bytes(b'bad' if self.stop == 'probe' else b'[]')
            return
        self.assertEqual(args[:4], ['wrangler', 'pages', 'deploy', 'dist'])
        self.assertEqual(args[-2:], ['--commit-hash', self.sha])
        self.assertEqual(cwd.parent, self.site)
        self.assertNotIn('env', kwargs)
        self.assertFalse((cwd / 'edition.json').exists())
        self.assertEqual(json.loads((cwd / 'dist/despliegue.json').read_bytes()), {'sha': self.sha})
        self.assertEqual(json.loads((cwd / 'dist/series/edicion.json').read_bytes()), self.receipt)
        if self.stop == 'upload':
            raise subprocess.CalledProcessError(1, args)

    def _verify(self, dist):
        self._unchanged()
        self.assertEqual((dist / '_routes.json').read_text(), 'new routes')
        if self.stop == 'verify':
            raise ValueError('Other publication')

    def publish(self):
        try:
            pages.publish(self.data, self.site, self.state)
        finally:
            self.assertEqual(sorted(p.name for p in self.site.iterdir()), ['dist', 'wrangler.json'])

    def test_failed_prepare_or_checks_never_start_upload(self):
        self.prepare.side_effect = ConnectionError('unavailable')
        with self.assertRaises(ConnectionError):
            self.publish()
        self.command.assert_not_called()
        self.prepare.side_effect = self._prepare
        self.stop = 'test'
        with self.assertRaises(subprocess.CalledProcessError):
            self.publish()
        self.assertEqual([call.args[0][0] for call in self.command.call_args_list], ['node', 'node'])
        self._unchanged()

    def test_mixed_receipt_or_wrong_probe_stops_before_upload(self):
        original = self.receipt
        for key in ('edition', 'version', 'commit', 'checkedAt', 'engine', 'probe'):
            with self.subTest(key):
                self.receipt = dict(original)
                if key == 'probe':
                    self.stop = 'probe'
                else:
                    self.receipt[key] = 'other'
                with self.assertRaises(ValueError):
                    self.publish()
                self._unchanged()
                self.assertTrue(all(c.args[0][0] == 'node' for c in self.command.call_args_list))

    def test_failed_upload_or_remote_check_preserves_verified_copy(self):
        for step, error in (('upload', subprocess.CalledProcessError), ('verify', ValueError)):
            with self.subTest(step):
                self.stop = step
                with self.assertRaises(error):
                    self.publish()
                self._unchanged()
        self.assertEqual(self.verify.call_count, 5)

    def test_local_commit_failure_rolls_back_both_files(self):
        original = pages.atomic

        def fail_write(path, data):
            if path == self.state / 'published.json':
                raise OSError('write failed')
            original(path, data)

        with patch.object(pages, 'atomic', side_effect=fail_write), self.assertRaises(OSError):
            self.publish()
        self._unchanged()

    def test_failed_confirmation_keeps_verified_site_for_the_mirror(self):
        self.confirm.side_effect = TimeoutError('pending')
        self.publish()
        self.confirm.assert_called_once_with(self.sha, self.revision, self.candidate)
        self.failure.assert_called_once_with('database_confirmation_pending', self.confirm.side_effect)
        self.assertEqual((self.dist / '_routes.json').read_text(), 'new routes')
        self.assertEqual(json.loads((self.site / 'wrangler.json').read_text())['name'], pages.PROJECT)
        self.assertEqual(json.loads((self.state / 'published.json').read_bytes()), self.revision)

    def test_confirmation_observes_verified_files_and_revision(self):
        def confirm(*args):
            self.verify.assert_called_once()
            self.assertEqual(json.loads((self.dist / 'series/edicion.json').read_bytes()), self.receipt)
            self.assertEqual(json.loads((self.state / 'published.json').read_bytes()), self.revision)
            self.assertEqual(json.loads((self.dist / 'despliegue.json').read_bytes()), {'sha': self.sha})

        self.confirm.side_effect = confirm
        self.publish()
        self.confirm.assert_called_once_with(self.sha, self.revision, self.candidate)
        self.failure.assert_not_called()
