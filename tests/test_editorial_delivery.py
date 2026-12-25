import json
import unittest
from datetime import date

from worker.editorial_check import checked
from worker.editorial_build import render

DAY = date(2026, 12, 22)
SOURCE = "const editionDate = '2026-12-21'\nconst reports = [\n]\n"
STORY = {"published": DAY.isoformat(), "source": "CDE", "headline": 'Anuncio de "Los Bronces"',
         "url": "https://www.cde.cl/anuncio/", "summary": "El CDE informó de su solicitud.", "category": "Oficial"}


class TestEditorialDelivery(unittest.TestCase):
    def test_requires_independent_decision_and_original(self):
        event = json.dumps({"type": "item.completed", "item": {
            "type": "web_search", "action": {"type": "open_page", "url": STORY["url"]}}})
        self.assertEqual(checked([STORY], event, {"accepted": [0]}), [STORY])
        self.assertEqual(checked([STORY], event, {"accepted": []}), [])
        self.assertEqual(checked([STORY], "", {"accepted": [0]}), [])
        self.assertEqual(checked([STORY], event.replace("open_page", "search"), {"accepted": [0]}), [])

    def test_quotes_are_data_and_old_news_survives(self):
        value = render(SOURCE, [STORY], DAY)
        self.assertIn(json.dumps(STORY["headline"]), value)
        self.assertIn("const editionDate = '2026-12-22'", value)
        with self.assertRaises(ValueError):
            render(value, [STORY], DAY)
        for field in ({"published": "2026-12-23"}, {"url": "file:///etc/passwd"},
                      {"headline": "<script>"}, {"summary": "x\ny"}):
            with self.assertRaises(ValueError):
                render(SOURCE, [{**STORY, **field}], DAY)
