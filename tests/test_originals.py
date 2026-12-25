"""Las capturas no alteran la publicación ni tratan los bytes de terceros como SQL."""
import hashlib
import io
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from deploy.database import archive, recover_review
from worker.originals import retain, retain_review, snifa_reader


class OriginalTests(unittest.TestCase):
    def setUp(self):
        self.queue = Path(self.enterContext(tempfile.TemporaryDirectory())).resolve()
        self.data = b"PK\x03\x04" + b"\n\\.\n" * 140000
        self.url = "https://dga.mop.gob.cl/campana.zip"

    def test_private_snapshots_and_types(self):
        read = snifa_reader(self.queue, lambda doc: self.data)
        for doc in [None, "2071300009424", "2071400009425"]:
            self.assertEqual(read(doc), self.data)
        kinds = set()
        for f in self.queue.iterdir():
            with f.open("rb") as stream:
                copy = io.BytesIO()
                m = archive.packet(stream, f.name, copy)
                kinds.add(m["kind"])
                self.assertNotIn(self.data, copy.getvalue())
                self.assertEqual(m["sha256"], hashlib.sha256(self.data).hexdigest())
                self.assertEqual(f.stat().st_mode & 0o777, 0o600)
        self.assertEqual(kinds, {"indice", "pdf", "zip"})

    def test_changed_link_different_versions_and_no_truncation(self):
        for body in (b"primera", b"segunda"):
            retain(self.queue, self.url + "#page=3", body, "zip")
        first, second = self.queue.iterdir()
        for data in (first.read_bytes()[:-1], first.read_bytes() + b'1', second.read_bytes()):
            with self.assertRaises(ValueError):
                archive.packet(io.BytesIO(data), first.name, io.BytesIO())
        with patch.object(archive.subprocess, "run", side_effect=OSError):
            self.assertEqual(archive.consume(self.queue)["pendientes"], 2)
        self.assertTrue(first.exists() and second.exists())

    def test_refuses_links_and_unexpected_data(self):
        with self.assertRaises(ValueError):
            retain(self.queue, "https://user@example.org", b"secret", "zip")
        with self.assertRaises(ValueError):
            retain(self.queue, self.url, b"", "zip")
        target = self.queue / "original"
        target.write_bytes(b"no tocar")
        (self.queue / ("a"*64 + ".capture")).symlink_to(target)
        with patch.object(archive.subprocess, "run") as run:
            self.assertEqual(archive.consume(self.queue)["pendientes"], 1)
            run.assert_not_called()
        self.assertEqual(target.read_bytes(), b"no tocar")
        with self.assertRaises(ValueError):
            archive.recover("otro", io.BytesIO())

    def test_private_notes_never_overwrite_a_public_document(self):
        key = retain_review(self.queue, 'monitor', {'url': self.url, 'estado': 'fallo'})
        name = key + '.review'
        body = (self.queue / name).read_bytes()
        with self.assertRaises(ValueError):
            archive.review_packet(io.BytesIO(body + b' '), name, io.BytesIO())
        with self.assertRaises(ValueError):
            retain_review(self.queue, 'publicacion', {})

    def test_verified_restore_rejects_an_incomplete_inventory_or_bad_path(self):
        files = {'docs/rios.md':'Archivo de revisión'}
        hashes = {name:hashlib.sha256(value.encode()).hexdigest() for name,value in files.items()}
        content = dict(base='a'*40, files=files, photos={},sha256=hashes)
        self.assertEqual(recover_review.decode(content)['docs/rios.md'].decode(),files['docs/rios.md'])
        with self.assertRaises(ValueError):
            recover_review.decode(dict(content,sha256={}))
        with self.assertRaises(ValueError):
            recover_review.decode(dict(content,files={'docs/rios.md':'otro'}))
        for name in ['../copia.md','/docs/rios.md','src/../../datos.json','docs/tarea.sh']:
            with self.assertRaises(ValueError):
                recover_review.decode(dict(content,files={name:files['docs/rios.md']},
                                           sha256={name:hashes['docs/rios.md']}))
