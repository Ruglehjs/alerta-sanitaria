"""Separar metales, llamadas de nota, resultados censurados y valores pendientes."""
import json
from pathlib import Path
import unittest

from scripts.dga_28 import exclusion, extract


class PreliminaryDgaTests(unittest.TestCase):
    def test_markers_depend_on_the_report(self):
        self.assertEqual(exclusion('429-26', 'As', '**', 0.001), 'Ver ICP-OES')
        self.assertEqual(exclusion('430-26', 'Hg', '**', 0.001), 'Suspendido')
        self.assertEqual(exclusion('430-26', 'As', '*', 0.001), 'En proceso')
        self.assertEqual(exclusion('429-26', 'alcalinidad', '0,0', None), 'Falta unidad')

    def test_ld_is_never_an_imputed_concentration(self):
        self.assertIsNone(exclusion('429-26', 'Mn-d', '<0,007', 0.007))
        self.assertIsNone(exclusion('429-26', 'Co', '0,007', 0.007))
        self.assertIn('Inferior', exclusion('429-26', 'Co', '0,002', 0.007))
        for raw in ('', '0.007', '*****', 'Sin dato', 'ND'):
            with self.assertRaises(ValueError):
                exclusion('429-26', 'Co', raw, 0.007)

    def test_only_verified_reports(self):
        with self.assertRaisesRegex(ValueError, 'PDF'):
            extract({'id': '429-26'}, Path(__file__))

    def test_each_cell_is_accounted_for_once(self):
        path = Path(__file__).resolve().parents[1] / 'public/data/dga-2026-12-28.json'
        data = json.loads(path.read_text())
        self.assertEqual(data['generated'], '2026-12-28T16:12:47+00:00')
        for r, (count, columns, included, censored) in zip(
                data['reports'], [(5, 41, 179, 28), (2, 37, 62, 29)], strict=True):
            self.assertIsNone(r['published'])
            self.assertEqual(len(r['samples']), count)
            values = [(s['number'], v['column'], v['raw']) for s in r['samples'] for v in s['values'].values()]
            self.assertEqual(len(values), included)
            self.assertEqual(sum(v.startswith('<') for _, _, v in values), censored)
            self.assertEqual(len(r['excluded']), count * columns - included)
            cells = [(n, k) for n, k, _ in values] + [(e['number'], e['column']) for e in r['excluded']]
            self.assertEqual(len(set(cells)), count * columns)
            for _, k, raw in values:
                p = r['parameters'][k]
                self.assertIsNone(exclusion(r['report'].replace('/', '-'), k, raw, p['ld']))
                self.assertTrue(p['unit'])
