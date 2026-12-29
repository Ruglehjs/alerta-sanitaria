"""Separar metales, llamadas de nota, resultados censurados y valores pendientes."""
import hashlib
import json
from pathlib import Path
import unittest

from scripts.dga_28 import REPORTS_29, exclusion, extract, page_keys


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

    def test_copper_moves_to_page_two_only_in_428(self):
        self.assertEqual(page_keys('428-26')[1][-2:], ['Cu', 'Cu-d'])
        self.assertEqual(page_keys('431-26')[2][:2], ['Cu', 'Cu-d'])
        self.assertNotIn('turbiedad', page_keys('433-26')[0])
        self.assertEqual(exclusion('428-26', 'Hg', '*', 0.001), 'Suspendido')
        self.assertEqual(exclusion('431-26', 'Hg', '**', 0.001), 'Suspendido')
        self.assertEqual(exclusion('439-26', 'As', '*', 0.001), 'En proceso')
        self.assertIsNone(exclusion('440-26', 'Pb', '0,006', 0.006))

    def test_all_718_cells_match_the_independent_pdf_check(self):
        # Huellas del cotejo independiente, incluidos signos y asteriscos.
        expected = [
            (108, 39, '7f4310d75899bf891f7204bd045caf4fd2f93df70295ed64c7e49076846bf2d0'),
            (96, 26, '7d2ce5b78acaa40339dedbbfaccd783bf9886d807a6ac4a525f7e4523980a65e'),
            (32, 10, '153fe6a7eeff5900bf9dcee56cff0487f485c03f903a2636625016d708c3b5f7'),
            (62, 20, 'b0346b08f184a6530b9f3b5bbc7809a9501c68b7de1ed9599cf43bfb14cd7e56'),
            (160, 45, 'c465f2470db3113205abc9f8aaf05fe9a0150b48a99cc416c5e2842e6eed2111'),
            (128, 44, '70e54db1a08ecc3d890cbb3a462046d5554290b2f310f867970e74c3aaed3981'),
        ]
        path = Path(__file__).resolve().parents[1] / 'public/data/dga-2026-12-29.json'
        data = json.loads(path.read_bytes())
        self.assertEqual(data['generated'], '2026-12-29T21:32:20+00:00')
        for report, key, (size, censored, digest) in zip(data['reports'], REPORTS_29, expected, strict=True):
            control, count, checked, pdf = REPORTS_29[key]
            self.assertEqual(report['report'], key.replace('-', '/'))
            self.assertEqual((report['control'], report['checkedAt'], report['sha256']), (control, checked, pdf))
            self.assertIsNone(report['published'])
            self.assertEqual(len(report['samples']), count)
            page = {col: i for i, cols in enumerate(page_keys(key), 1) for col in cols}
            cells = []
            for sample in report['samples']:
                for value in sample['values'].values():
                    col, raw = value['column'], value['raw']
                    param = report['parameters'][col]
                    self.assertEqual(param['page'], page[col])
                    self.assertTrue(param['unit'])
                    self.assertIsNone(exclusion(key, col, raw, param['ld']))
                    cells.append((sample['number'], col, raw))
            self.assertEqual(len(cells), size)
            self.assertEqual(sum(raw.startswith('<') for _, _, raw in cells), censored)
            for entry in report['excluded']:
                col, raw = entry['column'], entry['raw']
                self.assertEqual(entry['page'], page[col])
                self.assertEqual(entry['reason'], exclusion(key, col, raw, None))
                cells.append((entry['number'], col, raw))
            self.assertEqual(len(set((n, col) for n, col, _ in cells)), count * len(page))
            lines = sorted(f'{n}|{col}|{raw}' for n, col, raw in cells)
            self.assertEqual(hashlib.sha256('\n'.join(lines).encode()).hexdigest(), digest)
