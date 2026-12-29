import json
import unittest

from worker.editorial_codex_probe import verify


class TestCodexProbe(unittest.TestCase):
    def setUp(self):
        self.result = {
            'source': 'https://www.cde.cl/cde-presenta-querella-criminal-contra-gerentes-de-anglo-american/',
            'date': '2026-12-22',
            'finding': 'El CDE informó que presentó una querella.',
        }
        self.events = json.dumps({'type': 'item.completed', 'item': {'type': 'web_search', 'action': {'type': 'search'}}})

    def test_requires_recorded_completed_native_search_and_direct_source(self):
        verify(self.events, self.result)
        with self.assertRaises(ValueError):
            verify('{"type":"item.started","item":{"type":"web_search"}}', self.result)
        with self.assertRaises(ValueError):
            verify(self.events, {**self.result, 'source': 'https://cde.cl.example.com/querella-anglo-american/'})
        with self.assertRaises(ValueError):
            verify(self.events, {**self.result, 'date': '2026-12-21'})
