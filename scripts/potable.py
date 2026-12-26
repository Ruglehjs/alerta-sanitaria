"""Generate both public SISS files from the reviewed workbook. Omit addresses and IDs."""
import argparse
import hashlib
import json
import re
from collections import defaultdict, deque
from datetime import datetime
from io import BytesIO
from pathlib import Path

SOURCE = 'https://www.siss.gob.cl/589/articles-24075_DatosAA.xlsx?ts=1798297465'
DIGEST = 'f098209b3401f5b25c5e6dc0ece86024a39554304d6a267b16d512470235f183'
CHART_DIGEST = 'b86c33440e0386fd143c0314047b80f6bf621f50b72c6481b312cb6873ef9339'
PUBLISHED = '2026-12-26'
PREVIOUS_JSON = '902e08a13e93243cf90fb8892a901ab69c83efd94dc9158f0217f9533b72a614'
TOWNS = {'LCON': 'Las Condes', 'LBAR': 'Lo Barnechea', 'VITA': 'Vitacura'}
# Counts and reference lines in the companion SISS charts, pages 1–3.
METALS = {
    'Manganeso total (Mn)': ('mn', 284, 282, 0.078, 0.10),
    'Arsénico total (As)': ('as', 270, 7, 0.0083, 0.01),
    'Cobre total (Cu)': ('cu', 221, 2, 0.147, 2),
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

    assert (results, len(ids), min(dates), max(dates)) == (2743, 612, '2026-11-01', '2026-12-25')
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
        raise ValueError('Se requiere el detalle anónimo de la edición del 25 de diciembre.')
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
    parser.add_argument('workbook', type=Path, help='Libro de la SISS del 26 de diciembre')
    parser.add_argument('previous', nargs='?', type=Path, help='Detalle JSON del 25 para conservar los enlaces')
    args = parser.parse_args()
    data, report = convert(args.workbook.read_bytes())
    public = Path('public/data')
    if args.previous:
        mapping = previous_rows(args.previous.read_bytes(), data)
        Path('src/explorer/data/red-filas-2026-12-25.json').write_text(
            json.dumps(mapping, sort_keys=True, separators=(',', ':')) + '\n')
    (public / 'potable.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
    (public / 'resumen-potable.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
