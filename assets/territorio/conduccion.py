"""Extrae dos ejes independientes de los anexos del expediente SMA.

No se unen los vértices a otros cauces, estaciones ni obras. La primera
polilínea corresponde al eje histórico IGM y la segunda a la conducción
informada por la empresa en diciembre. Nunca representan una superficie.
"""

import argparse
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
from xml.etree import ElementTree
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]
SOURCE = 'https://snifa.sma.gob.cl/General/Descargar/1107458100#page=1'
SPECS = [
    ('disputada', 2, 'Estero de La Disputada - Involucrado', 119,
     '30316fc3a77193e543840f7fec5aec6b3c9cb4a9d21aafe902697e9ceaa128f0',
     'Eje de la quebrada. Carta E052 IGM, E052_hidro_a, 2017. KMZ del punto 2.'),
    ('conduccion', 3, 'Línea descarga', 187,
     '53e4c690ba2d836ab970b9c22d5b8d732a3da65d5085c30d583972b5535a18a8',
     'Plano del 10 dic 2026. Respuesta al acta del 1 dic, pp. 2, 4 a 7. '
     'Bypass habilitado el 2 dic. No fija el trazado inicial del 27 nov.'),
]


def extract(path, spec):
    key, archive, name, count, digest, note = spec
    if path.suffix.lower() == '.zip':
        with ZipFile(path) as z:
            (raw,) = (z.read(i) for i in z.namelist() if i.lower().endswith('.kmz')
                      and sha256(z.read(i)).hexdigest() == digest)
    else:
        raw = path.read_bytes()
    if sha256(raw).hexdigest() != digest:
        raise ValueError('No coincide el KMZ del anexo ' + str(archive))
    with ZipFile(BytesIO(raw)) as kmz:
        source = kmz.read('doc.kml')
    # El segundo plano declara xsi:schemaLocation sin declarar el prefijo.
    if b'xmlns:xsi=' not in source:
        source = source.replace(b'<kml ', b'<kml xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" ', 1)
    xml = ElementTree.fromstring(source)
    (line,) = [p for p in xml.findall('.//{*}Placemark') if p.findtext('{*}name') == name]
    coords = line.findtext('.//{*}LineString/{*}coordinates')
    points = [[float(v) for v in p.split(',')[:2]] for p in coords.split()]
    assert len(points) == count
    return {'course': key, 'name': name, 'role': key, 'archive': archive, 'sha256': digest,
            'note': note, 'points': points}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('anexos', type=Path, nargs=2, help='Anexos 2 y 3 como ZIP o sus respectivos KMZ')
    args = parser.parse_args()
    result = {'source': SOURCE, 'order': 'lon,lat', 'crs': 'EPSG:4326',
              'lines': [extract(path, spec) for path, spec in zip(args.anexos, SPECS)]}
    (ROOT / 'public/territorio/obras.json').write_text(
        json.dumps(result, ensure_ascii=False, separators=(',', ':'))+'\n')
