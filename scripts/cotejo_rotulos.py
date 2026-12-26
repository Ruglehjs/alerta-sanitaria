"""Reproduce el cotejo documental de la DGA del 10 de diciembre. No altera las series."""
from hashlib import sha256
import json
from pathlib import Path
import re
import sys
from urllib.parse import quote

from pypdf import PdfReader

BASE = 'https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/'
HASHES = {
    '412-A-26': 'e8a2993b87bdaf6c3c8f0c32b5e6ae638ba78265742b1548bce26df3732353ba',
    '412-26': '51982c7deaaa2bb21c22af7f007bd912c0bf052a5bba52ef0f6eeb458544243f',
}
# Correspondencias revisadas uno a uno en la pág. 1 de estos dos documentos.
SITES = [
    ('San Francisco', '05721002-8', '10:30'),
    ('Yerba Loca', '05721001-k', '10:50'),
    ('Molina', '05720001-4', '09:55'),
]


def only(items):
    result, = items
    return result


def row(lines, number):
    return only(s for s in lines if s.startswith(f'{number} '))


def checked(folder, reports, code):
    report = only(r for r in reports if r['id'] == code)
    pdf = folder / (code + '.pdf')
    digest = sha256(pdf.read_bytes()).hexdigest()
    if digest != HASHES[code]:
        raise ValueError(f'Cambiaron los bytes de {code}. Cotejar de nuevo antes de publicar.')
    if report['archivo'] != f'api/informes/Informe de ensayo {code}.pdf':
        raise ValueError('Cambió la ruta del documento')
    pages = [[' '.join(line.split()) for line in p.extract_text(extraction_mode='layout').splitlines()]
             for p in PdfReader(pdf).pages]
    for field in ('numero', 'fechaEmision', 'procedencia'):
        if report[field].replace(' ', '') not in ''.join(pages[0]).replace(' ', ''):
            raise ValueError(f'No coincide {field} en {code}')
    doc = dict(informe=report['numero'], emitido=report['fechaEmision'],
               procedencia=report['procedencia'], sha256=digest, url=BASE + quote(report['archivo']))
    samples = {}
    for index, station in enumerate(report['estaciones']):
        number = station['n']
        line = row(pages[0], number)
        label = ' '.join(f"{number} {station['nombre']} {station['codigo']}".split())
        name, fields = line.split('10-12-2026')
        time = fields.split()[0].zfill(5)
        if (name.strip() != label or station['fecha'] != '10-12-2026'
                or time != station['hora'].zfill(5) or number in samples):
            raise ValueError(f'Revisar estación, día u hora en {code}, fila {number}')
        if number not in (1, 2, 3):
            continue
        samples[number] = dict(time=time, station=station['nombre'], bna=station['codigo'])
        columns = [(2, 'Ni', 3, 'As Fe Ni Ni Disuelto Pb')] if code == '412-26' else [
            (3, 'Mn', 7, 'Fe Fe Disuelto Mn Mn Disuelto Mo'),
            (4, 'Ni', 1, 'N° Ni Ni Disuelto Pb'),
        ]
        for page, metal, start, heading in columns:
            lines = pages[page - 1]
            only(line for line in lines if heading in line)
            cells = row(lines, number).replace('< ', '<').split()
            for offset, suffix in enumerate(('', '-d')):
                key = metal + suffix
                param = only(p for p in report['parametros'] if p['clave'] == key)
                value = cells[start + offset]
                if (param['unidad'] != 'mg/L' or param['metodo'].replace(' ', '') != 'SM3120B'
                        or param['rotulo'] != metal + (' Disuelto' if suffix else '')
                        or value != param['valores'][index].replace(' ', '')
                        or not re.fullmatch(r'<?\d+,\d+', value)):
                    raise ValueError(f'Revisar {key} en {code}, pág. {page}, fila {number}')
                samples[number][key] = value
    return doc, samples


def check(folder):
    lab = json.loads((folder / 'lab.json').read_bytes())
    follow, a = checked(folder, lab['informes'], '412-A-26')
    obs, b = checked(folder, lab['informes'], '412-26')
    rows = []
    for i, (place, code, time) in enumerate(SITES, 1):
        if a[i]['time'] != time or b[i]['time'] != time or b[i]['bna'] != code:
            raise ValueError(f'Punto u hora inesperados en la fila {i}')
        for suffix in ('', '-d'):
            if a[i]['Mn'+suffix] != b[i]['Ni'+suffix] or a[i]['Ni'+suffix] == b[i]['Ni'+suffix]:
                raise ValueError('Cambió la coincidencia entre columnas')
        rows.append(dict(numero=i, lugar=place, hora=time, codigo=code, punto=a[i]['station'],
                         observacion=b[i]['station'], mn=a[i]['Mn'], mnDisuelto=a[i]['Mn-d'],
                         ni=a[i]['Ni'], niDisuelto=a[i]['Ni-d'], niObservacion=b[i]['Ni'],
                         niDisueltoObservacion=b[i]['Ni-d']))
    return dict(fecha='2026-12-10', unidad='mg/L', metodo='SM 3120 B', seguimiento=follow,
                observacion=obs, filas=rows)


if __name__ == '__main__':
    print(json.dumps(check(Path(sys.argv[1])), ensure_ascii=False, indent=2))
