import json
import unittest
from unittest.mock import patch
from worker import editorial_signoff as signoff


class TestApproval(unittest.TestCase):
    @patch.object(signoff.codex, "execute")
    def test_no_approval_without_original_and_positive_verdict(self, execute):
        url = "https://www.cde.cl/comunicado/"
        event = json.dumps({"type": "item.completed", "item": {
            "type": "web_search", "action": {"type": "open_page", "url": url}}})
        for events, approval, expected in [(event, True, True), (event, False, False), ("", True, False)]:
            execute.return_value = events, {"approve": approval, "reason": "veredicto"}
            result, _ = signoff.decide("diff", stories=[{"url": url}])
            self.assertEqual(result, expected)
            self.assertEqual(execute.call_args.args[1], "gpt-6.3-astra")
