import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts.edicion_local import prepare
from worker import pages
from worker.refresh import PUBLIC


class EdicionLocal(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        self.files = {'data/' + name: (PUBLIC / name).read_bytes() for name in pages.FILES}
        commit = 'b' * 40
        receipt = dict(json.loads(self.files['data/revision.json']),
                       engine='postgresql', commit=commit, edition='c' * 64)
        self.files['series/edicion.json'] = json.dumps(receipt).encode()
        self.files['despliegue.json'] = json.dumps({'sha': commit}).encode()

    def download(self, site, name, limit):
        self.assertEqual(site, pages.DOMAIN)
        self.assertLessEqual(len(self.files[name]), limit)
        return self.files[name]

    def test_solo_guarda_los_tres_archivos_cotejados(self):
        with patch.object(pages, 'public_file', self.download):
            receipt, day = prepare(self.folder)
        self.assertEqual(set(pages.FILES), {p.name for p in self.folder.iterdir()})
        snap, revision = pages.checked(self.folder)
        self.assertEqual(day, snap['batches'][-1]['day'])
        self.assertEqual(revision['version'], receipt['version'])

    def test_error_en_descarga_conserva_la_edicion_anterior(self):
        previous = self.folder / 'revision.json'
        previous.write_bytes(b'anterior')
        self.files['data/mediciones.csv'] = b'csv incompleto'
        with patch.object(pages, 'public_file', self.download), self.assertRaisesRegex(ValueError, 'CSV'):
            prepare(self.folder)
        self.assertEqual(list(self.folder.iterdir()), [previous])
        self.assertEqual(previous.read_bytes(), b'anterior')
