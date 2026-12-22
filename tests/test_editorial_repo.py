import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from worker import editorial_check, editorial_repo, editorial_review


class TestEditorialRepo(unittest.TestCase):
    def test_new_main_reaches_first_prompt_before_any_public_lookup(self):
        with tempfile.TemporaryDirectory() as directory:
            repo = Path(directory) / "remote"
            root = Path(directory) / "state"
            root.mkdir()
            (repo / "src").mkdir(parents=True)

            def git(*args):
                return subprocess.check_output(["git", *args], cwd=repo, text=True).strip()

            git("init", "-q", "-b", "main")
            (repo / "src/sources.ts").write_text("export const ref = 'https://example.org/'")
            (repo / "src/events.ts").write_text("    title: 'Cambio local',")
            state = {"sources": {}, "ok": 1, "total": 1, "status": "ok",
                     "publicEdition": {"status": "ok", "lastNewsTitle": "Versión anterior"}}
            event = json.dumps({"type": "item.completed", "item": {
                "type": "web_search", "action": {"type": "search"}}})
            empty = {"coverage": "Prueba", "pending": "", "failures": "", "proposals": []}
            with (patch.object(editorial_repo, "REPO", str(repo)),
                  patch.object(editorial_review.editorial, "scan", return_value=state) as scan,
                  patch.object(editorial_review.codex, "execute", return_value=(event, empty)) as execute):
                for title in ("Primera edición", "Cambio del Mac"):
                    (repo / "src/reports.ts").write_text("const reports = [\n  [\n    '" + title + "',\n  ],\n]")
                    git("add", "src")
                    git("-c", "user.name=Test", "-c", "user.email=test@example.org", "commit", "-qm", title)
                    head = git("rev-parse", "HEAD")

                    def assert_synced(_):
                        attempt = json.loads((root / "intento.json").read_text())
                        self.assertEqual(attempt["main"], head)
                        self.assertTrue(attempt["syncedAt"])
                        return state

                    scan.side_effect = assert_synced
                    self.assertEqual(editorial_review.run(root), 0)
                    self.assertIn(title, execute.call_args.args[2])
                    self.assertEqual(json.loads((root / "revision.json").read_text())["main"], head)
                    self.assertEqual(editorial_repo.snapshot(pending=True)["main"], head)

    def test_fetch_failure_preserves_last_review_without_contacts(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            last = root / "revision.json"
            last.write_text('{"reviewedAt":"2026-12-22T12:00:00+00:00"}')
            before = last.read_bytes()
            with (patch.object(editorial_repo, "snapshot", side_effect=subprocess.CalledProcessError(1, "git")),
                  patch.object(editorial_review.editorial, "scan") as scan,
                  patch.object(editorial_review.codex, "execute") as execute):
                self.assertEqual(editorial_review.run(root), 1)
                scan.assert_not_called()
                execute.assert_not_called()
            self.assertEqual(last.read_bytes(), before)
            self.assertEqual(json.loads((root / "intento.json").read_text())["status"], "fallo")

    def test_changed_base_blocks_delivery(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "revision.json").write_text(json.dumps({
                "reviewedAt": "2026-12-22T12:00:00+00:00", "main": "a" * 40, "proposals": [{}]}))
            with (patch.object(editorial_repo, "snapshot", return_value={"main": "b" * 40}),
                  patch.object(editorial_check.codex, "execute") as execute):
                with self.assertRaisesRegex(ValueError, "main cambió"):
                    editorial_check.run(root)
                execute.assert_not_called()
            self.assertFalse((root / "entrega.json").exists())
