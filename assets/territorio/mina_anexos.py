"""Extrae los contornos de San Francisco desde los dos KMZ públicos de la SMA.

    python assets/territorio/mina_anexos.py <kmz_del_anexo_2> <kmz_del_anexo_3>

Los nombres del expediente y las sumas de los KMZ se conservan con las huellas.
El resultado se incluye en el repositorio para regenerar la malla sin descargar
los anexos completos. No se importan fotografías, estilos ni modelos de terceros.
"""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import xml.etree.ElementTree as ET
from zipfile import ZipFile


HERE = Path(__file__).resolve().parent
KMZ_A = '30316fc3a77193e543840f7fec5aec6b3c9cb4a9d21aafe902697e9ceaa128f0'
KMZ_B = '53e4c690ba2d836ab970b9c22d5b8d732a3da65d5085c30d583972b5535a18a8'
# Las seis obras repetidas se conservan con sus identificadores del primer KMZ.
# Se excluyen ductos, el depósito de estériles, Las Tórtolas y una línea de
# inyección parcialmente superpuesta al muro. El mapa no entrega cotas de obra.
SELECTED = {0, 1, 3, 4, 5, 6, *range(8, 24), 26, 27, 35, 36, 37, 38, 43, 44, 45}


def places(path, expected):
    if sha256(path.read_bytes()).hexdigest() != expected:
        raise ValueError(f'El KMZ no corresponde a la fuente cotejada: {path}')
    with ZipFile(path) as archive:
        raw = archive.read('doc.kml')
    # El segundo archivo usa xsi:schemaLocation sin declarar su prefijo.
    tree = ET.fromstring(raw.replace(b'xsi:schemaLocation', b'schemaLocation'))
    for item in tree.iter():
        item.tag = item.tag.rsplit('}', 1)[-1]
    return tree.findall('.//Placemark')


def positions(element, closed=False):
    pairs = []
    for pt in element.findtext('.//coordinates').split():
        lon, lat, *_ = pt.split(',')
        pairs.append([round(float(lon), 7), round(float(lat), 7)])
    if closed:
        if pairs[0] != pairs[-1]:
            raise ValueError('El contorno del KMZ no está cerrado')
        pairs.pop()
    return pairs


def extract(first, second):
    original = json.loads((HERE / 'mina-huellas.json').read_text())
    initial, later = places(first, KMZ_A), places(second, KMZ_B)
    # Contrastar las siete huellas originales y las seis que se vuelven a
    # entregar en diciembre. La trampa de piedras sólo figura en el primer KMZ.
    repeats = {'catodos': 2, 'camara': 7, 'piscina-proceso': 28,
               'piscina-pls-3': 25, 'piscina-pls-2': 24, 'muro': 39}
    for places_list, refs in [
        (initial, {key: info['ref'] for key, info in original['areas'].items()}),
        (later, {key: f'ID_{i:05}' for key, i in repeats.items()}),
    ]:
        by_id = {p.get('id'): p for p in places_list}
        for key, ref in refs.items():
            ring = positions(by_id[ref].find('.//outerBoundaryIs'), closed=True)
            if ring != original['areas'][key]['ring']:
                raise ValueError(f'La huella de {key} difiere de {ref}')

    roads = []
    for item in initial:
        name = item.findtext('name')
        if item.get('id') in ('ID_60005', 'ID_60014') or name == 'Caminino interior involucrado':
            roads.append(dict(ref=item.get('id'), name=name, points=positions(item.find('.//LineString'))))
    areas = {}
    for item in later:
        ref = item.get('id')
        if not ref or int(ref.removeprefix('ID_')) not in SELECTED:
            continue
        if item.findall('.//innerBoundaryIs'):
            raise ValueError(f'Hueco inesperado en {ref}')
        rings = [positions(r, closed=True) for r in item.findall('.//outerBoundaryIs')]
        if len(rings) != (2 if ref == 'ID_00026' else 1):
            raise ValueError(f'Revisar las partes de {ref}')
        areas[ref] = dict(name=item.findtext('name'), rings=rings)
    if len(roads) != 3 or len(areas) != len(SELECTED):
        raise ValueError('Revisar selección de caminos e instalaciones')
    data = dict(
        crs='EPSG:4326',
        source='https://snifa.sma.gob.cl/General/Descargar/1107458100#page=1',
        sourceFile='Anexo 3.zip / Respuesta acta de inspección 01-12-2026/Respuesta Acta SMA 01-12-2026/'
                   'Anexos/Punto 2/2026-12-10_OIAS_SOLICITADAS_SMA_SF_.kmz',
        sha256=KMZ_B, areas=areas, roadsSource='Anexo 2.zip, carpeta Red Vial',
        roadsSHA256=KMZ_A, roads=roads,
    )
    # Una entrada por instalación. Los anillos retienen el orden del archivo.
    def encode(value):
        return json.dumps(value, ensure_ascii=False, separators=(',', ':'))

    lines = []
    for key, value in data.items():
        if key == 'areas':
            rows = [f'    "{ref}": {encode(area)}' for ref, area in value.items()]
            text = '{\n' + ',\n'.join(rows) + '\n  }'
        elif key == 'roads':
            text = '[\n' + ',\n'.join('    ' + encode(r) for r in value) + '\n  ]'
        else:
            text = encode(value)
        lines.append(f'  "{key}": {text}')
    (HERE / 'mina-anexos.json').write_text('{\n' + ',\n'.join(lines) + '\n}\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('anexo2', type=Path)
    parser.add_argument('anexo3', type=Path)
    args = parser.parse_args()
    extract(args.anexo2, args.anexo3)
