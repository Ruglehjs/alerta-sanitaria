"""Auditoría local del tablero Minsal/DEIS. No ejecuta JS ni importa resultados.

python scripts/cotejo_deis.py /ruta/al/tablero.html
"""
from collections import Counter
from datetime import date
from decimal import Decimal
from hashlib import sha256
import json
from pathlib import Path
import sys

START = 'const {M:M0,S:S0,E:E0,R,readme,dic,file,event:cut}='
COLUMNS = ('institucion muestra_id punto_id region comuna punto fecha_muestra tipo_agua '
           'parametro fraccion estado valor limite unidad norma norma_min norma_max periodo').split()
SIGNS = {'cuantificado': '=', 'bajo el límite': '<', 'sobre el límite': '>'}


def check(ok, message):
    if not ok:
        raise ValueError(message)


def event_rows(html):
    """Cada fila conserva el índice de R, la muestra, la serie, el signo y la cifra."""
    check(html.count(START) == 1, 'Cambió el formato del tablero')
    data, _ = json.JSONDecoder(parse_float=Decimal).raw_decode(html.split(START)[1].lstrip())
    check([c[0] for c in data['dic']] == COLUMNS, 'Revisar el diccionario del CSV')
    cut = date.fromisoformat(data['event'])
    samples, series, states = data['M'], data['S'], data['E']
    check(all(len(m) == 7 for m in samples) and all(len(s) == 7 for s in series), 'Esquema')
    check(len({(m[0], m[1]) for m in samples}) == len(samples), 'Muestra repetida')
    dates = [date.fromisoformat(m[6]) for m in samples]
    seen = set()
    rows = []
    for i, (a, b, c, value, limit) in enumerate(data['R']):
        check(all(type(k) is int and 0 <= k < len(table)
                  for k, table in ((a, samples), (b, series), (c, states))), f'Índice en R[{i}]')
        if dates[a] < cut:
            continue
        m, s = samples[a], series[b]
        key = (a, *s[:4])
        check(key not in seen, f'Revisar posible réplica en R[{i}]')
        seen.add(key)
        sign = SIGNS.get(states[c])
        check(sign and ((value is not None, limit is not None) == (sign == '=', sign != '=')),
              f'Estado, valor o límite en R[{i}]')
        number = value if sign == '=' else limit
        check(type(number) in (int, Decimal) and Decimal(number).is_finite(), f'Cifra en R[{i}]')
        rows.append((i, m, s, sign, number))
    check(rows, 'No hay datos en el período')
    return cut, len(data['R']), rows


def summary(rows):
    days = [m[6] for _, m, *_ in rows]
    return dict(resultados=len(rows), desde=min(days), hasta=max(days),
                muestras=len({(m[0], m[1]) for _, m, *_ in rows}),
                puntos_por_institucion=len({(m[0], m[2]) for _, m, *_ in rows}),
                regiones=dict(Counter(m[3] for _, m, *_ in rows)),
                aguas=dict(Counter(s[3] for _, _, s, *_ in rows)),
                signos=dict(Counter(sign for _, _, _, sign, _ in rows)))


# Candidatos del 22 de diciembre. La hora y el número de laboratorio solo constan en el PDF.
SITES = {
    'P CABIMBAO (ESTACION DGA RIO MAIPO EN CABIMBAO)': ('DGA-P184', 'Río Maipo en Cabimbao'),
    'P PUENTE(PUENTE LO GALLARDO)': ('DGA-P358', 'Río Maipo en Puente Lo Gallardo'),
}
METALS = {'Al': 'Aluminio', 'Cd': 'Cadmio', 'Co': 'Cobalto', 'Cr': 'Cromo', 'Cu': 'Cobre',
          'Fe': 'Hierro', 'Mn': 'Manganeso', 'Mo': 'Molibdeno', 'Ni': 'Níquel',
          'Pb': 'Plomo', 'Zn': 'Zinc'}
IONS = {'Ca+2': 'Calcio', 'K+': 'Potasio', 'Mg+2': 'Magnesio', 'Na+': 'Sodio'}
FIELD = {'temperatura': 'Temperatura', 'ph': 'pH', 'conductividad': 'Conductividad',
         'od': 'Oxígeno disuelto', 'od-sat': 'Saturación de oxígeno'}


def parameter(column, unit):
    # Solo concordancia numérica. DEIS omite la condición de 25 °C y rotula los iones como totales.
    if column in FIELD:
        units = {'a 25 °C': 'unidad de pH', 'µS/cm a 25 °C': 'µS/cm', '% Sat': '%'}
        return FIELD[column], 'no aplica', units.get(unit, unit)
    if column in IONS:
        return IONS[column], 'total', unit
    return METALS[column.removesuffix('-d')], 'disuelta' if column.endswith('-d') else 'total', unit


def compare_433(rows, report):
    for sample in report['samples']:
        site = SITES[sample['station']]
        candidates = [(i, m[1], tuple(s[:3]), sign, n) for i, m, s, sign, n in rows
                      if m[0] == 'DGA' and m[6] == sample['day'] and (m[2], m[5]) == site
                      and s[3] == 'Superficial / riego']
        check(len({r[1] for r in candidates}) == 1, f'Muestra ambigua o ausente en {site}')
        matched = {}
        for cell in sample['values'].values():
            column, raw = cell['column'], cell['raw']
            key = parameter(column, report['parameters'][column]['unit'])
            matches = [r for r in candidates if r[2] == key]
            check(len(matches) == 1, f'Falta o se repite {key} en {site}')
            i, _, _, sign, number = matches[0]
            expected = raw[0] if raw[0] in '<>' else '='
            check((sign, number) == (expected, Decimal(raw.lstrip('<>').replace(',', '.'))),
                  f'Diferencia en R[{i}], {key}')
            check(i not in matched, f'Valor reutilizado en R[{i}]')
            matched[i] = sign
        yield site[0], len(matched), list(matched.values()).count('<'), len(candidates) - len(matched)


def turbidity_423(rows):
    path = Path(__file__).resolve().parents[1] / 'src/explorer/data/laboratorio-mapocho-2026.json'
    data = json.loads(path.read_bytes())
    report, = (r for r in data['reports'] if r['report'] == '423/26')
    sample, = (s for s in report['samples'] if s['site'] == 'RM-LA')
    param = data['parameters']['turb']
    field = [param['column'], 'no aplica', param['unit'], 'Superficial / riego']
    found = [(i, m[1], value) for i, m, s, sign, value in rows
             if m[0] == 'DGA' and m[2] == 'DGA-P082' and m[6] == sample['day']
             and m[5] == 'Río Mapocho en Los Almendros' and s[:4] == field and sign == '=']
    check(len(found) == 1, 'Revisar turbiedad de Los Almendros')
    i, sample_id, value = found[0]
    original = Decimal(sample['pages'][0]['turb'].replace(',', '.'))
    return i, sample_id, value, original


if __name__ == '__main__':
    original = Path(sys.argv[1]).read_bytes()
    cut, total, rows = event_rows(original.decode('utf-8-sig'))
    print('SHA-256', sha256(original).hexdigest(), 'Histórico', total, 'Corte', cut)
    print('Conjunto', summary(rows))
    i, sample_id, value, original = turbidity_423(rows)
    print(f'Turbiedad en Los Almendros. DEIS R[{i}] {sample_id}: {value} NTU. '
          f'DGA 423/26 p. 1: {original} NTU.')
    for agency in sorted({m[0] for _, m, *_ in rows}):
        print(agency, summary([r for r in rows if r[1][0] == agency]))
    path = Path(__file__).resolve().parents[1] / 'public/data/dga-2026-12-29.json'
    report, = (r for r in json.loads(path.read_bytes())['reports'] if r['report'] == '433/26')
    for site, count, below, rest in compare_433(rows, report):
        print(site, 'Coincidencias numéricas', count, 'con <', below, 'sin cotejar', rest)
