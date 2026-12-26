"""Cotejo independiente de las lecturas de terreno. Solo lee anexos públicos verificados.

Uso en Linux: python scripts/cotejo_terreno.py DIR_CON_ZIPS src/aportes/edicion.json
Se esperan los anexos 9.zip a 23.zip. El resultado por stdout no modifica la serie.
"""
from collections import defaultdict
from datetime import date, datetime
from decimal import Decimal
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import sys
from zipfile import ZipFile

from openpyxl import load_workbook
from pypdf import PdfReader

SITES = {'SF-VTO': '9-12', 'SF-PMS': '9-87', 'SF-AYL': '9-22', 'YL-ASF': '9-23', 'RM-LA': '9-28'}
PLAN = {'SF-PMS', 'SF-AYL', 'RM-LA'}
FIELD = 'Parámetros de Terreno'
LAB = 'Parámetros de Laboratorio'
PH = 'Potencial de Hidrógeno'
REDOX = 'Potencial Redox'
PARAMETERS = [
    ('Conductividad Eléctrica', 'uS/cm'), ('Oxígeno Disuelto', 'mg/L'),
    (PH, 'unidad pH'), (REDOX, 'mV'), ('Sólidos Disueltos Totales', 'mg/L'), ('Temperatura', '°C'),
]
HEADER = ('PuntoMonitoreo ProfundidadMuestra TipoMuestra Parametro ParametroId Valor ValorTipo '
          'Fecha Grupo UnidadMedida IdETFAMedicion IdETFAMuestreo IdETFAAnalisis Observaciones').split()
SUPPLEMENT = 'FormatoSMA_Agua superficial2026_complementaria.xlsx'


def check(ok, label):
    if not ok:
        raise ValueError(f'Revisar antes de publicar. {label}')


def only(items):
    item, = items
    return item


def member(archive, name, limit=6):
    entry = only(e for e in archive.infolist() if e.filename == name)
    check(0 < entry.file_size <= limit * 1024**2 and not entry.flag_bits & 1, name)
    return archive.read(entry)


def annex(folder, meta):
    path = folder / (str(int(meta['day'][-2:])) + '.zip')
    check(path.stat().st_size <= 72 * 1024**2, meta['day'])
    data = path.read_bytes()
    check(sha256(data).hexdigest() == meta['sha256'], meta['day'] + ' SHA-256')
    if meta['day'] == '2026-12-14':
        with ZipFile(BytesIO(data)) as outer:
            data = member(outer, 'Reporte 14-12-2026/13. Reporte_14-12-2026.zip', 24)
    return ZipFile(BytesIO(data))


def readings(data, daily=None):
    # Las fórmulas de validación de la columna E no intervienen en el cruce.
    # Los valores se leen directamente de F, sin ejecutar ni aceptar fórmulas.
    work = load_workbook(BytesIO(data), read_only=True, keep_links=False, data_only=False)
    result = defaultdict(list)
    try:
        rows = work['DatosMonitoreo'].iter_rows(max_col=14, values_only=True)
        check(list(next(rows)) == HEADER, 'Encabezado de DatosMonitoreo')
        for i, row in enumerate(rows, 2):
            site, _, kind, param, _, value, sign, stamp, group, unit = row[:10]
            if site not in SITES:
                continue
            check(isinstance(stamp, datetime), f'H{i}')
            day = stamp.date().isoformat()
            if daily is None and not '2026-12-09' <= day <= '2026-12-23':
                continue
            check(daily is None or day == daily, day)
            check(not stamp.second and not stamp.microsecond and kind == 'Puntual', f'H{i}')
            check(re.fullmatch(r'\d{5}-1/2026(?:\.0)?', row[13]), f'N{i}')
            check(type(value) in (int, float) and sign in ('Igual', 'Menor a', 'Mayor a'), f'F{i}')
            key = (day, site, stamp.strftime('%H:%M'), row[13])
            result[key].append((param, group, unit, sign, Decimal(str(value)), i))
    finally:
        work.close()
    return result


def get(rows, param, group, unit):
    _, _, _, sign, value, index = only(row for row in rows if row[:3] == (param, group, unit))
    check(sign == 'Igual' and value.is_finite(), f'F{index}')
    return value, index


def lines(page):
    text = page.extract_text().translate(str.maketrans('‐−﴾﴿', '--()'))
    text = re.sub(r'\(\s+', '(', text)
    return [' '.join(re.sub(r'\s*\)\s*', ') ', line).split()) for line in text.splitlines()]


def field_report(archive, folder, site, sample, local_day, time):
    key = f'({SITES[site]}) {site}'
    cert = 'Informe de Análisis - EFTA - ' + sample.replace('/', '-').replace('.', '_') + '.pdf'
    page = PdfReader(BytesIO(member(archive, folder + cert))).pages[0]
    text = '\n'.join(lines(page))
    check('Nº Muestra: ' + sample + ' - ' + key in text and 'Agua Superficial' in text, sample)
    lab = only(re.findall(r'(?m)^pH (\d+,\d+) UpH ', text))
    code = only(re.findall(r'Actividad Terreno: (?:E-)?(IAT\d+)/2026', text))
    filename = only(n for n in archive.namelist() if n.startswith(folder + 'Informe_E-' + code + '_')
                    and n.endswith('.pdf'))
    report = PdfReader(BytesIO(member(archive, filename)))
    row = ' '.join(filter(None, lines(report.pages[2])))
    pattern = r' (\d{5}-1/2026\.?0) ' + local_day + r' (\d\d:\d\d) ' + local_day + r' (\d\d:\d\d)'
    matches = re.findall(re.escape(key) + pattern, row)
    check(len(matches) == 1, sample + ' muestreo en ' + code)
    identifier, start, end = matches[0]
    # Las cinco actas del 13 presentan "20260" sin punto en la capa de texto.
    # Exigir también estación, fecha, certificado y vínculo explícito con el acta.
    check(identifier == sample or (local_day == '13-12-2026' and identifier == sample.replace('.', '')), sample)
    check(f'Fecha y hora de Muestreo: {local_day} {start}' in text, sample)
    data = lines(report.pages[3])
    check(any('Conductividad µS/cm Oxígeno Disuelto mg/L pH UpH Potencial Redox mV' in l for l in data)
          and any('Sólidos Disueltos Totales mg/L Temperatura °C' in l for l in data), code)
    prefix = '1 ' + key + ' ' + local_day + ' '
    first, second = [l[len(prefix):].split() for l in data if l.startswith(prefix)
                     and re.fullmatch(r'\d\d:\d\d [-\d, ]+', l[len(prefix):])]
    check(len(first) == 5 and len(second) == 3 and first[0] == second[0] and start <= first[0] <= end, code)
    values = [Decimal(s.replace(',', '.')) for s in first[1:] + second[1:]]
    return dict(acta='E-' + code, inicio=start, fin=end, lectura=first[0], horaPlanilla=time,
                muestra=sample, punto=site), values, lab


def compare(folder, manifest):
    sources = manifest['sma']
    check([s['day'] for s in sources] == [f'2026-12-{d:02d}' for d in range(9, 24)], 'Período incompleto')
    observed, differences, hours = {}, [], []
    for meta in sources:
        day = meta['day']
        stamp = date.fromisoformat(day)
        with annex(folder, meta) as z:
            book = only(n for n in z.namelist() if n.endswith(stamp.strftime('/3.3 Calidad Agua Superficial SF_%m%d.xlsx')))
            base = book[:book.rindex('/') + 1]
            daily = readings(member(z, book), day)
            check(len(daily) == len(SITES) and {k[1] for k in daily} == set(SITES), day)
            if day == '2026-12-17':
                extra = readings(member(z, base + SUPPLEMENT))
            for key, rows in sorted(daily.items()):
                _, site, time, sample = key
                check(len(rows) == 14 and not any('sulfat' in row[0].lower() for row in rows), sample)
                observed[key] = rows
                record, actual, lab = field_report(z, base, site, sample, stamp.strftime('%d-%m-%Y'), time)
                record['fecha'] = day
                if record['inicio'] != time:
                    hours.append(record)
                value, _ = get(rows, PH, LAB, 'unidad pH')
                check(value == Decimal(lab.replace(',', '.')), sample + ' pH de laboratorio')
                for (name, unit), measured in zip(PARAMETERS, actual, strict=True):
                    value, row = get(rows, name, FIELD, unit)
                    if value == measured:
                        continue
                    key_name = {PH: 'pH', REDOX: 'redox'}[name]
                    differences.append(dict(**record, parametro=key_name, fila=row, diaria=str(value),
                                            terreno=str(measured), phLaboratorio=lab.replace(',', '.')))
    check(len({k[3] for k in observed}) == 75, 'Identificadores duplicados')
    same, sulfate = {}, []
    for key, rows in sorted(extra.items()):
        day, site, time, sample = key
        daily_key = only(k for k in observed if k[:3] == key[:3])
        if sample == daily_key[3].removesuffix('.0'):
            check(len(rows) == 14 and daily_key not in same, sample)
            same[daily_key] = rows
        else:
            check(len(rows) == 73 and day <= '2026-12-12', sample)
            _, row = get(rows, 'Sulfato', 'Aniones Mayoritarios', 'mg/L')
            sulfate.append((day, site, row))
    check(len(same) == 35 and len(sulfate) == len(set(r[:2] for r in sulfate)) == 20, 'Complementaria')
    for d in differences:
        linked = same[d['fecha'], d['punto'], d['horaPlanilla'], d['muestra']]
        param, unit = PARAMETERS[2 if d['parametro'] == 'pH' else 3]
        value, row = get(linked, param, FIELD, unit)
        d.update(complementaria=str(value), filaComplementaria=row)
    return dict(desde=sources[0]['day'], hasta=sources[-1]['day'], tomas=len(observed),
                lecturas=len(observed) * len(PARAMETERS), plan=sum(k[1] in PLAN for k in observed),
                sulfatosPlan=sum(site in PLAN for _, site, _ in sulfate),
                diferencias=differences, horas=hours)


if __name__ == '__main__':
    result = compare(Path(sys.argv[1]), json.loads(Path(sys.argv[2]).read_bytes()))
    print(json.dumps(result, ensure_ascii=False, indent=2))
