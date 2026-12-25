import json
import subprocess
import tempfile
import unittest
from datetime import UTC, datetime, timedelta
from pathlib import Path
from unittest.mock import patch

from deploy.database import backup


class BackupTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.enterContext(patch.object(backup, 'BACKUPS', self.root))
        self.commands = []
        self.source = b'["readings",2,"first"]\n["current_readings",1,"current"]\n'
        self.legacy = self.source
        self.source += b''.join((json.dumps([name, 1, 'ok']) + '\n').encode()
                                for name in sorted(backup.VIEWS - {'current_readings'}))
        self.restored = self.source

        def pg(name, *args, **kwargs):
            self.commands.append((name, args))
            if name == 'psql':
                result = self.source if args[-1] == 'alerta' else self.restored
                return subprocess.CompletedProcess(args, 0, stdout=result)
            if name == 'pg_dump':
                kwargs['stdout'].write(b'PGDMP payload')
            if name == 'pg_restore':
                self.assertEqual(kwargs['stdin'].read(), b'PGDMP payload')

        self.enterContext(patch.object(backup, 'pg', pg))

    def test_historical_inventory_survives_changes_to_live_database(self):
        summary = backup.create()
        self.assertEqual(summary['current_readings'], 1)
        self.assertTrue(summary['restored'])
        self.commands.clear()
        self.source = b''
        self.assertEqual(backup.verify(self.root / summary['dump']), summary)
        self.assertEqual([name for name, _ in self.commands], ['createdb', 'pg_restore', 'psql', 'dropdb'])
        target = self.commands[0][1][-1]
        self.assertRegex(target, '^alerta_restore_[a-f0-9]{24}$')
        self.assertTrue(all(args[-1] == target for _, args in self.commands))

    def test_failed_drill_cleans_only_scratch_and_keeps_old_copies(self):
        old = self.root / (datetime.now(UTC) - timedelta(days=15)).strftime(backup.STAMP)
        old.touch()
        backup.manifest(old).touch()
        self.restored = self.source.replace(b'first', b'wrong')
        with self.assertRaisesRegex(ValueError, 'difiere'):
            backup.create()
        self.assertEqual(self.commands[-1], ('dropdb', (self.commands[2][1][-1],)))
        self.assertEqual(set(self.root.iterdir()), {old, backup.manifest(old)})
        self.restored = self.source
        backup.create()
        self.assertFalse(old.exists())
        self.assertFalse(backup.manifest(old).exists())

    def test_corruption_is_caught_before_any_database_access(self):
        dump = self.root / backup.create()['dump']
        dump.write_bytes(b'PGDMP invalid')
        self.commands.clear()
        with self.assertRaisesRegex(ValueError, 'manifiesto'):
            backup.verify(dump)
        self.assertEqual(self.commands, [])

    def test_failed_create_does_not_drop_an_existing_database(self):
        dump = self.root / backup.create()['dump']
        failure = subprocess.CalledProcessError(1, 'createdb')
        with patch.object(backup, 'pg', side_effect=failure) as pg:
            with self.assertRaises(subprocess.CalledProcessError):
                backup.verify(dump)
            self.assertEqual(pg.call_count, 1)
            self.assertEqual(pg.call_args.args[0], 'createdb')

    def test_restored_publication_views_are_required_and_hashed(self):
        self.restored = self.restored.replace(b'current_river_events', b'missing')
        with self.assertRaisesRegex(ValueError, 'vistas'):
            backup.create()
        self.restored = self.source.replace(b'current_series_pages", 1, "ok', b'current_series_pages", 2, "wrong')
        with self.assertRaisesRegex(ValueError, 'difiere'):
            backup.create()

    def test_prior_manifests_can_still_be_verified(self):
        dump = self.root / backup.create()['dump']
        path = backup.manifest(dump)
        manifest = json.loads(path.read_bytes())
        del manifest['format']
        manifest['inventory'] = {k: v for k, v in manifest['inventory'].items()
                                 if k in ('readings', 'current_readings')}
        path.write_text(json.dumps(manifest))
        self.restored = self.legacy
        self.assertTrue(backup.verify(dump)['restored'])
        self.assertIn('all_views=false', self.commands[-2][1])

    def test_empty_view_cannot_produce_a_backup(self):
        self.source = self.source.replace(b',1,', b',0,')
        with self.assertRaisesRegex(ValueError, 'lecturas'):
            backup.create()
        self.assertEqual(list(self.root.iterdir()), [])
