import json
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

from worker import editorial_review as review

URL = "https://www.cde.cl/noticia/"
EVENT = json.dumps({"type": "item.completed", "item": {
    "type": "web_search", "action": {"type": "search"}, "results": [{"url": URL}]}})
STATE = {"status": "ok", "sources": {}, "publicEdition": {"status": "ok"}, "ok": 12, "total": 12}
EMPTY = {"coverage": "CDE", "failures": "", "pending": "", "proposals": []}
NEWS = {"headline": "Anuncio", "summary": "El Consejo anunció una querella.", "url": URL,
        "published": "2025-12-22", "category": "Oficial", "source": "CDE"}


class TestReview(unittest.TestCase):
    def test_evidence_dates_and_duplicates(self):
        result = {**EMPTY, "proposals": [
            {**NEWS, "url": URL + "sin-evidencia"}, {**NEWS, "published": "2026-12-23"},
            NEWS, {**NEWS, "url": URL + "?utm_source=example"}]}
        review.validate(EVENT, result, STATE, date(2026, 12, 22))
        self.assertEqual(result["proposals"], [NEWS])
        self.assertIn("Sin enlace", result["failures"])
        self.assertIn("inválidos", result["failures"])

    @patch.object(review.editorial_repo, "snapshot", return_value={"main": "a" * 40})
    @patch.object(review.editorial, "scan", return_value=STATE)
    @patch.object(review.codex, "execute")
    def test_no_news_and_failure_preserve_drafts_and_last_review(self, execute, scan, snapshot):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            execute.side_effect = [(EVENT, {**EMPTY, "proposals": [NEWS]}), (EVENT, EMPTY), ("", EMPTY)]
            self.assertEqual(review.run(root), 0)
            self.assertEqual(execute.call_args.args[1], "gpt-6.3-astra")
            self.assertEqual(review.run(root), 0)
            last = (root / "revision.json").read_bytes()
            self.assertEqual(json.loads(last)["proposals"], [])
            self.assertEqual(review.run(root), 1)
            self.assertEqual((root / "revision.json").read_bytes(), last)
            self.assertEqual(json.loads((root / "intento.json").read_text())["status"], "fallo")
            self.assertEqual(snapshot.call_count, 3)
            self.assertEqual(len(list((root / "propuestas").glob("*.json"))), 1)
