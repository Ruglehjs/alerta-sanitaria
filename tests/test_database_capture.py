"""Exercise the publication barrier without running a publisher, Node or Docker."""
import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from deploy.database import collect


class PublishedEditionTest(unittest.TestCase):
    def setUp(self):
        self.home = Path(self.enterContext(tempfile.TemporaryDirectory())).resolve()
        self.state = self.home / "state"
        self.dist = self.home / "site/dist"
        self.source = self.home / "releases" / ("a" * 40)
        self.enterContext(patch.object(collect, "HOME", self.home))
        self.enterContext(patch.object(collect, "STATE", self.state))
        self.command = self.enterContext(patch.object(collect, "sandbox", return_value=b"{}"))
        for folder in (self.state / "data", self.dist / "data",
                       self.source / "src/components", self.source / "public/data"):
            folder.mkdir(parents=True)
        (self.home / "releases/current").symlink_to(self.source.name)
        (self.dist / "despliegue.json").write_text(json.dumps({"sha": self.source.name}))
        for name in ("deploy.lock", "lock"):
            (self.state / name).touch()
        revision = '{"checkedAt":"2026-12-25T06:17:34Z","version":"example"}'
        (self.state / "published.json").write_text(revision)
        for parent in (self.state, self.dist):
            (parent / "data/revision.json").write_text(revision)
            (parent / "data/snapshot.json").write_text("{}")
            (parent / "data/mediciones.csv").write_bytes(b"columns\r\nvalues\r\n")
        for parent in (self.source / "public", self.dist):
            (parent / "data/riego.json").write_text("{}")
        for name in ("FoodStudy.tsx", "MapochoReport.tsx", "StudyNotes.tsx"):
            (self.source / "src/components" / name).write_text("public source")

    def test_consistent_bytes_and_checked_at(self):
        data = collect.capture()
        self.assertEqual(data["files"]["data/mediciones.csv"], "columns\r\nvalues\r\n")
        self.assertNotIn("data/revision.json", data["files"])
        self.assertEqual(data["revision"]["checkedAt"], "2026-12-25T06:17:34Z")

    def test_reject_mixed_or_not_yet_verified_release(self):
        for path in (self.state / "published.json", self.state / "data/mediciones.csv",
                     self.dist / "data/riego.json", self.dist / "despliegue.json"):
            with self.subTest(path=path.name):
                saved = path.read_bytes()
                path.write_text('{"sha":"other"}')
                with self.assertRaises(ValueError):
                    collect.capture()
                path.write_bytes(saved)

    def test_staging_requires_a_release_but_never_publishes_it(self):
        (self.state / "published.json").unlink()
        with self.assertRaises(ValueError):
            collect.candidate("../releases/" + self.source.name)
        result = collect.candidate(self.source.name)
        self.assertEqual(result["commit"], self.source.name)
        self.assertIsNone(result["receipt"])
        self.assertFalse((self.state / "published.json").exists())

    def test_new_release_requires_a_matching_receipt_and_probe(self):
        (self.source / "worker").mkdir()
        (self.source / "worker/edition.py").touch()
        (self.dist / "series").mkdir()
        probe = "series/" + hashlib.sha256(b"[]").hexdigest() + ".json"
        receipt = dict(json.loads((self.state / "published.json").read_bytes()),
                       engine="postgresql", commit=self.source.name, edition="1" * 64, probe=probe)
        path = self.dist / "series/edicion.json"
        (self.dist / probe).write_text("[]")
        path.write_text(json.dumps(receipt))
        self.assertEqual(collect.capture()["receipt"], receipt)
        for field in ("engine", "commit", "version", "edition", "checkedAt", "probe"):
            with self.subTest(field=field), self.assertRaises(ValueError):
                path.write_text(json.dumps({**receipt, field: "wrong"}))
                collect.capture()
        path.write_text(json.dumps(receipt))
        (self.dist / probe).write_text("[1]")
        with self.assertRaises(ValueError):
            collect.capture()

    def test_do_not_wait_on_busy_publisher(self):
        for name in ("deploy.lock", "lock"):
            with self.subTest(name=name), (self.state / name).open("ab") as lock:
                collect.fcntl.flock(lock, collect.fcntl.LOCK_EX)
                with self.assertRaises(BlockingIOError):
                    collect.capture()
        self.command.assert_not_called()
