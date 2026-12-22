import json
import tempfile
import unittest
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

    def test_deploy_existing_preserves_clock_and_current_data(self):
        with patch.object(pages, 'run') as fetch, patch.object(pages, 'publish') as publish:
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
