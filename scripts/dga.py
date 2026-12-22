"""Check the public DGA laboratory export against the corresponding local PDFs."""
from datetime import datetime
from hashlib import sha256
import json
from pathlib import Path
import re
import sys
from urllib.parse import quote

from pypdf import PdfReader

PORTAL = 'https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/'
# Report layouts are reviewed individually before adding an ID here.
REPORTS = ('391-26', '397-26', '405-26', '407-26', '408-26', '411-A-26', '412-A-26')
PARAMETERS = ('Mn', 'Mn-d', 'Cu', 'Cu-d', 'Cd', 'As', 'Fe', 'Mo', 'ph')


def iso(day):
    return datetime.strptime(day, '%d-%m-%Y').date().isoformat()


def read_report(folder, item):
    code = item['id']
    pdf = folder / (code + '.pdf')
    pages = [page.extract_text() for page in PdfReader(pdf).pages]
    assert item['fechaEmision'] in pages[0] and item['numero'] in pages[0].replace(' ', '')
    assert item['archivo'] == f'api/informes/Informe de ensayo {code}.pdf'
    params = {p['clave']: p for p in item['parametros'] if p['clave'] in PARAMETERS}
    for key in PARAMETERS:
        p = params[key]
        assert p['unidad'] == ('a 25 °C' if key == 'ph' else 'mg/L')
        assert p.get('metodo', '').replace(' ', '') == (
            '' if key == 'ph' else 'LADGA-ITM-17' if key == 'As' else 'SM3120B')
        assert len(p['valores']) == len(item['estaciones'])
    samples = []
    for index, m in enumerate(item['estaciones']):
        number = m['n']
        assert number == index + 1
        rows = [next(line for line in page.splitlines() if line.startswith(f'{number} '))
                for page in pages[:4]]
        station, fields = rows[0].split(m['fecha'])
        assert station.strip() == f"{number} {m['nombre']}"
        time, _, ph = fields.split()[:3]
        assert time.zfill(5) == m['hora'].zfill(5)
        # The final six columns of p. 2 start at Cd. The first report moves Mo to p. 4.
        _, cd, results, other = [row.replace('< ', '<').split()[1:] for row in rows]
        cells = [results[6], results[7], results[0], results[1], cd[-6], results[2],
                 results[4], other[0] if code == '391-26' else results[8], ph]
        values = {}
        for key, raw in zip(PARAMETERS, cells, strict=True):
            assert params[key]['valores'][index].replace(' ', '') == raw, (code, number, key)
            if raw in ('**', '***'):
                assert key == 'As' and (code, raw) in [('397-26', '***'), ('407-26', '**')]
                values[key] = None  # symbol in place of a concentration
            else:
                assert re.fullmatch(r'<?\d+,\d+', raw)
                values[key] = raw
        samples.append(dict(number=number, station=m['nombre'], time=time.zfill(5), values=values))
    days = {iso(m['fecha']) for m in item['estaciones']}
    assert len(days) == 1
    return dict(report=item['numero'], day=days.pop(), issued=iso(item['fechaEmision']),
                pdf=PORTAL + quote(item['archivo']), sha256=sha256(pdf.read_bytes()).hexdigest(),
                samples=samples)


def convert(folder):
    data = json.loads((folder / 'lab.json').read_bytes())
    selected = {i['id']: i for i in data['informes'] if 'DERRAME' in i['procedencia']}
    if set(selected) != set(REPORTS):
        raise ValueError('DGA report list changed. Check the new PDFs.')
    reports = [read_report(folder, selected[code]) for code in REPORTS]
    return dict(source=PORTAL + 'api/datos/informes.json', generated=data['generado'],
                lab='Laboratorio Ambiental DGA', metalUnit='mg/L',
                methods={'metalsExceptAs': 'SM 3120 B', 'As': 'LADGA-ITM-17', 'ph': 'Terreno a 25 °C'},
                reports=sorted(reports, key=lambda r: r['day'], reverse=True))


if __name__ == '__main__':
    result = convert(Path(sys.argv[1]))
    Path('public/data/dga.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
