"""Generate both public SISS files from the reviewed workbook. Omit addresses and IDs."""
import hashlib
import json
import re
import sys
from datetime import datetime
from io import BytesIO
from pathlib import Path

import openpyxl

SOURCE = 'https://www.siss.gob.cl/589/articles-24075_Tabla.xlsx?ts=1797945296'
DIGEST = 'b7d437eef4691e6f616c66fa99842c337a047691c8005d0e28edc17ef0d7f7e3'
PUBLISHED = '2026-12-22'
TOWNS = {'LCON': 'Las Condes', 'LBAR': 'Lo Barnechea', 'VITA': 'Vitacura'}
# Counts and reference lines in the companion SISS charts, pages 1–3.
METALS = {
    'Manganeso total (Mn)': ('mn', 248, 246, 0.078, 0.10),
    'Arsénico total (As)': ('as', 235, 6, 0.00752, 0.01),
    'Cobre total (Cu)': ('cu', 186, 2, 0.147, 2),
}


def convert(content):
    if hashlib.sha256(content).hexdigest() != DIGEST:
        raise ValueError('SISS workbook changed. Review it before importing.')
    sheet = openpyxl.load_workbook(BytesIO(content), read_only=True, data_only=True)['Hoja1']
    readings, ids = [], set()
    dates = set()
    for i, row in enumerate(sheet.values, 1):
        if i == 1:
            assert row[0] == 'NRO_MUESTRA' and row[2] == 'FECHA_MUESTREO'
            assert row[5:] == ('COMUNA', 'COMPONENTE', 'RESULTADO', 'UNIDAD')
            continue
        sample, _, at, _, _, town, component, value, unit = row
        assert sample and town in TOWNS and isinstance(at, datetime)
        ids.add(sample)
        dates.add(at.date().isoformat())
        if component not in METALS:
            continue
        assert unit == 'mg/L' and at.second == 0
        v = str(value).replace(',', '.')
        assert re.fullmatch(r'<?\d+(?:\.\d+)?', v)
        readings.append(dict(town=TOWNS[town], date=at.isoformat(timespec='minutes'),
                             metal=METALS[component][0], op='<' if v.startswith('<') else '=',
                             value=float(v.lstrip('<')), row=i))

    assert (i - 1, len(ids), min(dates), max(dates)) == (2402, 556, '2026-11-01', '2026-12-21')
    stats = {}
    for component, (key, count, below, highest, reference) in METALS.items():
        rows = [r for r in readings if r['metal'] == key]
        values = [r['value'] for r in rows if r['op'] == '=']
        assert (len(rows), len(rows) - len(values), max(values)) == (count, below, highest)
        assert max(r['date'][:10] for r in rows) == max(dates)
        stats[key] = dict(nombre=component.split(' (')[0], resultados=len(rows),
                          conSignoMenor=len(rows) - len(values), maximoCuantificado=max(values),
                          referencia=reference)
    detail = dict(source=SOURCE, published=PUBLISHED, sheet=sheet.title, unit='mg/L',
                  timeZone='America/Santiago', method=None,
                  readings=sorted(readings, key=lambda r: r['date'], reverse=True))
    summary = dict(fuente=SOURCE, hoja=sheet.title, publicacion=PUBLISHED,
                   comunas=list(TOWNS.values()), inicio=min(dates), soloTerreno=None,
                   resultados=i - 1, muestras=len(ids), ultimoMuestreoMetales=max(dates),
                   unidad='mg/L', metales=stats)
    return detail, summary


if __name__ == '__main__':
    path = Path(sys.argv[1] if len(sys.argv) > 1 else '.cache/research/tabla.xlsx')
    data, report = convert(path.read_bytes())
    public = Path('public/data')
    (public / 'potable.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
    (public / 'resumen-potable.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
