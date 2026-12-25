"""The local publication bridge only accepts fixed identifiers and actions."""
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from deploy.database import query
from worker import edition


class EditionBridgeTest(unittest.TestCase):
    def setUp(self):
        self.msg = dict(action="prepare", sha="0"*40, version="a"*64)
        self.revision = dict(version=self.msg["version"], checkedAt="2026-12-25T00:00:00Z")

    def test_socket_never_accepts_commands_or_paths(self):
        confirm = dict(self.msg, action="confirm", edition="f"*64)
        for valid in (self.msg, confirm):
            self.assertEqual(query.request(json.dumps(valid).encode()), valid)
        for invalid in (dict(self.msg, action="refresh"), dict(self.msg, sha="../../other"),
                        dict(self.msg, version="0"), dict(self.msg, command="other"),
                        dict(self.msg, action="confirm"), dict(confirm, edition="?"),
                        dict(self.msg, sha="a"*540)):
            with self.subTest(invalid=invalid), self.assertRaises((ValueError, KeyError)):
                query.request(json.dumps(invalid).encode())

    def test_reject_other_version_before_writing(self):
        release = dict(edition="3"*64, commit=self.msg["sha"], **self.revision)
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)/"input.json"
            for key in ("commit", "version", "checkedAt", "edition"):
                response = dict(release={**release, key: "different"}, selection=dict(pages=[1]))
                with patch.object(edition, "exchange", return_value=json.dumps(response).encode()):
                    with self.subTest(key=key), self.assertRaises(ValueError):
                        edition.prepare(self.msg["sha"], self.revision, path)
                    self.assertFalse(path.exists())

    def test_confirmation_must_identify_the_generated_content(self):
        with patch.object(edition, "exchange", return_value=b'{"confirmed":"other"}'):
            with self.assertRaises(ValueError):
                edition.confirm(self.msg["sha"], self.revision, "a"*64)
