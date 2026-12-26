"""Generate both public SISS files from the reviewed workbook. Omit addresses and IDs."""
import argparse
import hashlib
import json
import re
from collections import defaultdict, deque
from datetime import datetime
from io import BytesIO
from pathlib import Path

SOURCE = 'https://www.siss.gob.cl/589/articles-24075_DatosAA.xlsx?ts=1798220376'
DIGEST = '38cf5a8c5ba8edae0291ee201aee2cbe309f09131ae8ca89dd19f7e036aa780f'
CHART_DIGEST = '8076ca6a952447eb4c75f2b9ded04c0caf1e828bc4f42bc700baa395047be6bd'
PUBLISHED = '2026-12-25'
PREVIOUS_JSON = '20f23406849882d5afe5a16ecb8df4938245d7c9d6336827d0ffe550f592871b'
TOWNS = {'LCON': 'Las Condes', 'LBAR': 'Lo Barnechea', 'VITA': 'Vitacura'}
# Counts and reference lines in the companion SISS charts, pages 1–3.
METALS = {
    'Manganeso total (Mn)': ('mn', 277, 275, 0.078, 0.10),
    'Arsénico total (As)': ('as', 263, 7, 0.00752, 0.01),
    'Cobre total (Cu)': ('cu', 214, 2, 0.147, 2),
}


def convert(content):
    import openpyxl

    if hashlib.sha256(content).hexdigest() != DIGEST:
        raise ValueError('SISS workbook changed. Review it before importing.')
    sheet = openpyxl.load_workbook(BytesIO(content), read_only=True, data_only=True)['Hoja1']
    readings, ids = [], set()
    dates = set()
    results = 0
    for i, row in enumerate(sheet.values, 1):
        if i == 1:
            assert row[0] == 'NRO_MUESTRA' and row[2] == 'FECHA_MUESTREO'
            assert row[5:] == ('COMUNA', 'COMPONENTE', 'RESULTADO', 'UNIDAD')
            continue
        # Excluir las filas de formato sin datos.
        if all(cell is None for cell in row):
            continue
        results += 1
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

    assert (results, len(ids), min(dates), max(dates)) == (2638, 591, '2026-11-01', '2026-12-24')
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
                   resultados=results, muestras=len(ids), ultimoMuestreoMetales=max(dates),
                   unidad='mg/L', metales=stats)
    return detail, summary


def previous_rows(previous, current):
    # La SISS reordenó la planilla. Una fecha puede tener muchas tomas
    # y varias filas pueden coincidir al minuto, incluso en la misma comuna.
    if hashlib.sha256(previous).hexdigest() != PREVIOUS_JSON:
        raise ValueError('Se requiere el detalle anónimo de la edición del 24 de diciembre.')
    def key(r):
        return r['town'], r['date'], r['metal'], r['op'], r['value']
    available = defaultdict(deque)
    for row in current['readings']:
        available[key(row)].append(row['row'])
    links = {}
    for old in json.loads(previous)['readings']:
        candidates = available[key(old)]
        if not candidates:
            raise ValueError('Falta un resultado anterior en la nueva edición de la SISS.')
        # Las lecturas indistinguibles se conservan en el orden del libro.
        # Esto identifica un resultado equivalente, no una dirección de red.
        links[old['row']] = candidates.popleft()
    return links


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('workbook', type=Path, help='Libro de la SISS del 25 de diciembre')
    parser.add_argument('previous', nargs='?', type=Path, help='Detalle JSON del 24 para conservar los enlaces')
    args = parser.parse_args()
    data, report = convert(args.workbook.read_bytes())
    public = Path('public/data')
    if args.previous:
        mapping = previous_rows(args.previous.read_bytes(), data)
        Path('src/explorer/data/red-filas-2026-12-24.json').write_text(
            json.dumps(mapping, sort_keys=True, separators=(',', ':')) + '\n')
    (public / 'potable.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
    (public / 'resumen-potable.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
