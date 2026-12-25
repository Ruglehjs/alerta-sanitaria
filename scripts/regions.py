"""Build src/rios/regiones.json for an SVG viewBox of 0 0 150 630.

Natural Earth 1:10m Admin 1 – States, Provinces v5.1.1, public domain.
https://www.naturalearthdata.com/about/terms-of-use/
https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/

Reproduce with pyshp 3.2.0 and Shapely 2.2.0 (GEOS 3.14.1).
From the project root, download the archive and run this script.

    mkdir -p .cache
    curl -fL https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_admin_1_states_provinces.zip -o .cache/regions.zip
    python scripts/regions.py .cache/regions.zip

Generalized locator only. Excludes remote Pacific islands and Antarctica.
"""
from hashlib import sha256
import json
import math
from pathlib import Path
import sys

import shapefile
import shapely
from shapely.affinity import affine_transform
from shapely.geometry import MultiPolygon, shape


DIGEST = 'efc59726337323058f9446210adc96673179cd344e053666ee3d28cb58ba2b05'
NAMES = {
    'CL-AP': 'Arica y Parinacota', 'CL-TA': 'Tarapacá',
    'CL-AN': 'Antofagasta', 'CL-AT': 'Atacama', 'CL-CO': 'Coquimbo',
    'CL-VS': 'Valparaíso', 'CL-RM': 'Metropolitana', 'CL-LI': 'O’Higgins',
    'CL-ML': 'Maule', 'CL-NB': 'Ñuble', 'CL-BI': 'Biobío',
    'CL-AR': 'La Araucanía', 'CL-LR': 'Los Ríos', 'CL-LL': 'Los Lagos',
    'CL-AI': 'Aysén', 'CL-MA': 'Magallanes',
}


def regions(archive):
    if sha256(archive.read_bytes()).hexdigest() != DIGEST:
        raise ValueError('Expected Natural Earth Admin 1 v5.1.1. Review the new archive first.')
    result = {}
    with shapefile.Reader(str(archive)) as reader:
        for record in reader.iterRecords(fields=['adm0_a3', 'iso_3166_2']):
            if record['adm0_a3'] != 'CHL':
                continue
            geometry = shape(reader.shape(record.oid).__geo_interface__)
            result[record['iso_3166_2']] = MultiPolygon([
                p for p in shapely.get_parts(geometry)
                if p.bounds[0] > -77 and p.bounds[1] > -57
            ])
    if result.keys() != NAMES.keys():
        raise ValueError('Expected the 16 Chilean regions, including Ñuble.')
    return [result[code] for code in NAMES]


def project(polygons):
    # Equirectangular, with the standard parallel at the midpoint of the extent.
    west, south, east, north = shapely.total_bounds(polygons)
    lon, lat = (west + east) / 2, (south + north) / 2
    sy = 620 / (north - south)
    sx = sy * math.cos(math.radians(lat))
    matrix = [sx, 0, 0, -sy, 75 - lon * sx, 315 + lat * sy]
    projected = [affine_transform(p, matrix) for p in polygons]
    # Simplify shared edges once. Round afterwards to keep narrow fjords open.
    paths = shapely.set_precision(shapely.coverage_simplify(projected, 0.47), 0.1)
    if not all(shapely.is_valid(paths)) or not shapely.coverage_is_valid(paths):
        raise ValueError('Regions overlap or have mismatched edges.')
    left, top, right, bottom = shapely.total_bounds(paths)
    if not (0 <= left < right <= 150 and 0 <= top < bottom <= 630):
        raise ValueError('The projected map does not fit its viewBox.')
    land = shapely.get_parts(shapely.union_all(paths))
    original_land = shapely.get_parts(shapely.union_all(projected))
    if len(land) != len(original_land) or any(p.interiors for p in land):
        raise ValueError('Unexpected island count or gap in the mainland.')
    return paths


def number(value):
    text = f'{value:.1f}'.removesuffix('.0')
    return text.replace('0.', '.') if abs(value) < 1 else text


def path(polygon):
    # Relative line segments keep the whole locator below 30 kB.
    if polygon.interiors:
        raise ValueError('The locator expects polygons without interior rings.')
    points = list(polygon.exterior.coords)[:-1]
    x, y = points[0]
    offsets = [
        number(delta)
        for (x0, y0), (x1, y1) in zip(points, points[1:])
        for delta in (x1 - x0, y1 - y0)
    ]
    return f'M{number(x)} {number(y)}l' + ' '.join(offsets).replace(' -', '-') + 'Z'


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('python scripts/regions.py .cache/regions.zip')
    paths = project(regions(Path(sys.argv[1])))
    result = {
        name: ''.join(path(p) for p in shapely.get_parts(g))
        for name, g in zip(NAMES.values(), paths, strict=True)
    }
    data = json.dumps(result, ensure_ascii=False, indent=2) + '\n'
    if len(data.encode()) >= 30_000:
        raise ValueError('The locator exceeds its 30 kB size budget.')
    Path('src/rios/regiones.json').write_text(data, encoding='utf-8')
