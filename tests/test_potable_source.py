"""Cotejo opcional directamente en el XML de los dos libros, independiente de openpyxl."""
import hashlib
import json
import os
import unittest
from collections import Counter
from datetime import datetime, timedelta
from decimal import Decimal
from pathlib import Path
from zipfile import ZipFile

from defusedxml import ElementTree

ROOT = Path(__file__).resolve().parents[1]
METALS = {'Manganeso total (Mn)': 'mn', 'Arsénico total (As)': 'as', 'Cobre total (Cu)': 'cu'}
TOWNS = {'LCON': 'Las Condes', 'VITA': 'Vitacura', 'LBAR': 'Lo Barnechea'}


def workbook(path, digest):
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError('El libro de la SISS no corresponde a la edición cotejada')
    with ZipFile(path) as archive:
        strings = [''.join(item.itertext()) for item in
                   ElementTree.fromstring(archive.read('xl/sharedStrings.xml'))]
        sheet = ElementTree.fromstring(archive.read('xl/worksheets/sheet1.xml'))
    results = {}
    for row in sheet.iterfind('.//{*}row'):
        i = int(row.attrib['r'])
        fields = {}
        for cell in row.iterfind('{*}c'):
            col = cell.attrib['r'][0]
            value = cell.findtext('{*}v')
            if value and col in 'ACFGHI':
                fields[col] = strings[int(value)] if cell.get('t') == 's' else value
        if i == 1 or not fields:
            continue
        # Las columnas de domicilio nunca se exportan. El identificador
        # solo sirve para distinguir tomas simultáneas en este cruce local.
        at = datetime(1899, 12, 30) + timedelta(seconds=round(Decimal(fields['C']) * 86400))
        results[i] = (fields['A'], at, fields['F'], fields['G'], fields['H'], fields['I'])
    return results


@unittest.skipUnless(os.getenv('SISS_XLSX') and os.getenv('SISS_PREVIOUS_XLSX'),
                     'Requiere los originales privados de la SISS del 25 y del 24')
class PotableSource(unittest.TestCase):
    def test_originals_reconcile_with_all_anonymous_rows_and_links(self):
        old = workbook(Path(os.environ['SISS_PREVIOUS_XLSX']),
                       '46df8dd2a529c5c2c889c9e0dfee1a2bcef64da01be63159e36c8b9a8f628d73')
        new = workbook(Path(os.environ['SISS_XLSX']),
                       '38cf5a8c5ba8edae0291ee201aee2cbe309f09131ae8ca89dd19f7e036aa780f')
        self.assertEqual((len(old), len(new), len({r[0] for r in new.values()})), (2563, 2638, 591))
        self.assertFalse(Counter(old.values()) - Counter(new.values()))
        extra = Counter(new.values()) - Counter(old.values())
        self.assertEqual(extra.total(), 75)
        self.assertEqual(Counter((r[1].date().isoformat(), METALS[r[3]]) for r in extra.elements()
                                 if r[3] in METALS),
                         {('2026-12-22', 'mn'): 2, ('2026-12-23', 'mn'): 3, ('2026-12-24', 'mn'): 7,
                          ('2026-12-24', 'as'): 7, ('2026-12-24', 'cu'): 7})
        rows = json.loads((ROOT / 'src/explorer/data/red-filas-2026-12-24.json').read_bytes())
        self.assertEqual({int(i) for i in rows}, {i for i, row in old.items() if row[3] in METALS})
        self.assertTrue(all(old[int(i)] == new[j] for i, j in rows.items()))
        expected = {}
        for i, (_, at, town, metal, raw, unit) in new.items():
            if metal not in METALS:
                continue
            self.assertEqual(unit, 'mg/L')
            self.assertEqual(at.second, 0)
            expected[i] = dict(row=i, town=TOWNS[town], date=at.isoformat(timespec='minutes'),
                               metal=METALS[metal], op='<' if raw.startswith('<') else '=',
                               value=float(raw.removeprefix('<').replace(',', '.')))
        public = json.loads((ROOT / 'public/data/potable.json').read_bytes())
        self.assertEqual(len(expected), len(public['readings']))
        for row in public['readings']:
            self.assertEqual(expected.pop(row['row']), row)
        self.assertFalse(expected)
