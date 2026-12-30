"""El tablero es una fuente de consulta. Sus claves no son certificados."""
from decimal import Decimal
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from worker import deis

from scripts.cotejo_deis import COLUMNS, START, compare_433, event_rows, summary, turbidity_423


class DeisTests(unittest.TestCase):
    def setUp(self):
        self.data = {
            'event': '2026-11-25', 'dic': [[k] for k in COLUMNS],
            'M': [['DGA', 'a', 'p', 'RM', None, 'Lugar', '2026-11-24'],
                  ['DGA', 'b', 'p', 'RM', None, 'Lugar', '2026-11-25']],
            'S': [['Metal', f, 'mg/L', 'Superficial / riego', None, None, 1]
                  for f in ('total', 'disuelta', 'no especificada')],
            'E': ['cuantificado', 'bajo el límite', 'sobre el límite'],
            'R': [[0, 0, 0, 7, None], [1, 0, 1, None, 0.02],
                  [1, 1, 0, 0, None], [1, 2, 2, None, 5]],
        }

    def read(self):
        return event_rows('<script>' + START + json.dumps(self.data) + ';throw Error()</script>')

    def test_automatic_summary_keeps_only_counts_and_uses_sampling_dates(self):
        self.data['M'][0][0] = 'SEREMI'
        self.data['M'][0][-1] = '2026-11-26'
        raw = (START + json.dumps(self.data)).encode()
        first, second = '2026-11-27T00:00:00Z', '2026-11-27T06:00:00Z'
        with TemporaryDirectory() as temp, patch.object(deis, 'download') as get, \
                patch.object(deis.refresh, 'now') as now:
            folder = Path(temp)
            get.return_value, now.return_value = raw, first
            deis.review(folder)
            result = deis.previous(folder)
            self.assertEqual((result['samples'], result['results'], result['below']), (2, 4, 1))
            self.assertEqual((result['dga'], result['seremi']), (3, 1))
            self.assertEqual((result['lastDga'], result['lastSeremi']), ('2026-11-25', '2026-11-26'))
            self.assertNotIn('Lugar', str(result))
            now.return_value = second
            deis.review(folder)
            last = deis.previous(folder)
            self.assertEqual(last, dict(result, checkedAt=second))
            self.assertEqual(len(list((folder / 'originales').glob('*.capture'))), 1)
            now.return_value = '2026-11-28T00:00:00Z'
            self.data['R'].pop()
            get.return_value = (START + json.dumps(self.data)).encode()
            deis.review(folder)
            self.assertEqual(deis.previous(folder), last)
            for error in (b'incomplete', TimeoutError(), raw.replace(b'SEREMI', b'other')):
                get.side_effect = [error]
                deis.review(folder)
                self.assertEqual(deis.previous(folder), last)

    def test_inclusive_cut_and_analytical_limits(self):
        cut, total, rows = self.read()
        self.assertEqual((cut.isoformat(), total), ('2026-11-25', 4))
        self.assertEqual(summary(rows)['muestras'], 1)
        self.assertEqual([(i, s[1], sign, n) for i, _, s, sign, n in rows],
                         [(1, 'total', '<', Decimal('0.02')), (2, 'disuelta', '=', 0),
                          (3, 'no especificada', '>', 5)])

    def test_ambiguous_or_invalid_rows_require_review(self):
        for row in [[1, 1, 0, 0, None], [-1, 1, 0, 1, None], [1, 0, 1, 0, 0.02],
                    [1, 0, 1, None, None], [1, 0, 0, None, 1], [1, 0, 3, 0, None]]:
            with self.subTest(row=row), self.assertRaises(ValueError):
                self.data['R'][1] = row
                self.read()
        with self.assertRaisesRegex(ValueError, 'diccionario'):
            self.data['dic'].pop()
            self.read()

    def test_turbidity_is_reported_separately_without_rescaling(self):
        m = ['DGA', 'DGA-M14991', 'DGA-P082', 'Metropolitana', 'Lo Barnechea',
             'Río Mapocho en Los Almendros', '2026-12-17']
        s = ['Turbiedad', 'no aplica', 'NTU', 'Superficial / riego', None, None, None]
        row = (254397, m, s, '=', Decimal('86.46'))
        self.assertEqual(turbidity_423([row]), (254397, m[1], Decimal('86.46'), Decimal('8646.0')))
        with self.assertRaises(ValueError):
            turbidity_423([row, row])

    def test_comparison_requires_water_date_site_fraction_unit_sign_and_value(self):
        day = '2026-12-22'
        m = ['DGA', 'DGA-M15007', 'DGA-P184', 'Valparaíso', None, 'Río Maipo en Cabimbao', day]
        s = ['Manganeso', 'disuelta', 'mg/L', 'Superficial / riego', 'NCh 1333', None, 0.2]
        report = {'samples': [{'day': day, 'station': 'P CABIMBAO (ESTACION DGA RIO MAIPO EN CABIMBAO)',
                               'values': {'mnd': {'column': 'Mn-d', 'raw': '0,454'}}}],
                  'parameters': {'Mn-d': {'unit': 'mg/L'}}}
        row = [0, m, s, '=', Decimal('0.454')]
        self.assertEqual(list(compare_433([row], report)), [('DGA-P184', 1, 0, 0)])
        for index, field, value in [(1, 0, 'SEREMI'), (1, 2, 'otro'), (1, 6, '2026-12-21'),
                                    (2, 1, 'total'), (2, 2, 'µg/L'), (2, 3, 'Agua potable'),
                                    (3, None, '<'), (4, None, Decimal('0.455'))]:
            changed = [0, m.copy(), s.copy(), *row[3:]]
            if field is None:
                changed[index] = value
            else:
                changed[index][field] = value
            with self.subTest(value=value), self.assertRaises(ValueError):
                list(compare_433([changed], report))
        with self.assertRaises(ValueError):
            list(compare_433([row, row], report))
