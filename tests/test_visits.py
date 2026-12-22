import json
import tempfile
import unittest
from datetime import date, datetime
from pathlib import Path
from unittest.mock import patch

from deploy import visits


class Visits(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        self.summary = self.home / 'summary.json'
        self.history = self.home / 'daily.json'

    def update(self, timestamp, rows):
        with patch.object(visits, 'fetch', return_value=rows) as fetch:
            visits.sync(self.home, 'test-only', datetime.fromisoformat(timestamp))
        return json.loads(self.summary.read_text()), fetch.call_args.args[1]

    def test_local_day_rolling_week_and_idempotent_recovery(self):
        old = {'day': '2026-12-15', 'visits': 6}
        summary, start = self.update('2026-12-16T02:59:59Z', [old])
        self.assertEqual(start, date.min)
        self.assertEqual(summary['day'], old['day'])
        self.assertEqual(summary['today'], 6)
        new = [{'day': '2026-12-16', 'visits': 3}, {'day': '2026-12-22', 'visits': 9}]
        summary, start = self.update('2026-12-22T09:00:00Z', [old, *new])
        self.assertEqual(start, date(2026, 12, 14))
        self.assertEqual(summary['since'], old['day'])
        self.assertEqual((summary['today'], summary['last7'], summary['total']), (9, 12, 18))
        again, start = self.update('2026-12-22T09:00:00Z', [new[-1]])
        self.assertEqual(start, date(2026, 12, 21))
        self.assertEqual(again, summary)
        summary, _ = self.update('2026-12-23T03:00:00Z', [{**new[-1], 'visits': 10}])
        self.assertEqual((summary['today'], summary['last7'], summary['total']), (0, 10, 19))
        self.assertEqual(json.loads(self.history.read_text())['2026-12-22'], 10)
        self.assertNotIn('test-only', self.summary.read_text())

    def test_unavailable_or_invalid_counter_preserves_previous_files(self):
        now = '2026-07-01T03:55:00Z'
        row = {'day': '2026-06-30', 'visits': 2}
        summary, _ = self.update(now, [row])
        self.assertEqual(summary['day'], '2026-06-30')
        before = self.history.read_bytes(), self.summary.read_bytes()
        for invalid in [None, [], [row, row], [{**row, 'visits': -1}],
                        [{**row, 'visits': True}], [{**row, 'day': '2026-07-01'}]]:
            with self.subTest(invalid), self.assertRaises(ValueError):
                self.update(now, invalid)
        with patch.object(visits, 'fetch', side_effect=TimeoutError), self.assertRaises(TimeoutError):
            visits.sync(self.home, 'test-only', datetime.fromisoformat(now))
        self.assertEqual((self.history.read_bytes(), self.summary.read_bytes()), before)

    def test_token_in_header_only_and_no_redirects(self):
        with patch.object(visits, 'build_opener') as opener:
            response = opener.return_value.open.return_value.__enter__.return_value
            response.status = 200
            response.headers.get_content_type.return_value = 'application/json'
            response.read.return_value = b'{"days":[]}'
            self.assertEqual(visits.fetch('test-token', date(2026, 12, 22)), [])
            request = opener.return_value.open.call_args.args[0]
            self.assertEqual(request.full_url, 'https://alertasanitaria.cl/api/visitas?from=2026-12-22')
            self.assertEqual(request.get_header('Authorization'), 'Bearer test-token')
            self.assertIsNone(opener.call_args.args[0].redirect_request(request, None, 302, '', {}, ''))
