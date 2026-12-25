"""Proyecta cauces y alturas en el mismo plano de scripts/regions.py.

Fuentes, atribuciones y reproducción en docs/mapa-rios.md. No forma parte del bot.
"""
from collections import defaultdict, deque
from itertools import pairwise
import json
import math
from pathlib import Path
import subprocess

import numpy as np
from shapely import LineString, MultiLineString
import tifffile

CACHE = Path('.cache/atlas')
# Centro y escalas de regions.project (Natural Earth 5.1.1, mapa 150 × 630).
LON, LAT = -71.066110806, -36.712546211
SX, SY = 12.939207505, 16.140824623
# Nodos inicial y final de cada tramo en OpenStreetMap, en sentido del flujo.
# El Blanco desemboca en el Juncal. El decreto 41 fija ahí el inicio del Aconcagua.
REACHES = {
    'loa': [(8526617062, 2371237392)],
    'estrecho': [(1255859557, 4165112241)],
    'choapa': [(12833743344, 3386968232)],
    'la-ligua': [(11572616976, 316373451)],
    'aconcagua': [(2379421429, 302179600)],
    'blanco': [(6710799834, 2379421429)],
    'mapocho': [(3197373895, 13228390749)],
    'maipo': [(7830566572, 6309869528), (6309828097, 13228390749, 8325972402)],
    'cruces': [(7639070982, 2176570512)],
    'damas': [(13403265999, 301013275)],
}


def course(edges, points, first, last):
    """Recorre solo aristas existentes y con su orden original. No cierra vacíos."""
    previous = {first: None}
    queue = deque([first])
    while queue and last not in previous:
        node = queue.popleft()
        for child in edges[node]:
            if child not in previous:
                previous[child] = node
                queue.append(child)
    if last not in previous:
        raise ValueError(f'Revisar el tramo {first}–{last} antes de actualizar.')
    route = []
    node = last
    while node is not None:
        route.append(points[node])
        node = previous[node]
    return LineString(route[::-1]).simplify(.018, preserve_topology=False)


def rivers():
    ways = json.loads((CACHE / 'verified.json').read_text())['elements']
    edges, points = defaultdict(list), {}
    for way in ways:
        if way['tags']['waterway'] not in ('river', 'stream'):
            raise ValueError(way['id'])
        for node, p in zip(way['nodes'], way['geometry'], strict=True):
            points[node] = (75 + (p['lon'] - LON) * SX, 315 - (p['lat'] - LAT) * SY)
        for a, b in pairwise(way['nodes']):
            edges[a].append(b)

    result = {}
    for name, reaches in REACHES.items():
        lines = []
        for reach in reaches:
            # Simplificar por separado a ambos lados de la confluencia para
            # conservar el nodo exacto donde se juntan el Mapocho y el Maipo.
            line = []
            for first, last in pairwise(reach):
                path = course(edges, points, first, last)
                line.extend(path.coords[1:] if line else path.coords)
            lines.append(LineString(line))
        # Flecha estática para quienes pausan o reducen el movimiento. Evitar
        # que el ángulo se calcule sobre un vacío si hay tramos desconectados.
        main = max(lines, key=lambda line: line.length)
        center = main.length / 2
        a, p, b = (main.interpolate(center + d) for d in (-.1, 0, .1))
        angle = math.degrees(math.atan2(b.y - a.y, b.x - a.x))
        result[name] = {
            'd': ''.join('M' + ' '.join(f'{x:.2f},{y:.2f}' for x, y in line.coords)
                         for line in lines),
            'bounds': [round(v, 2) for v in MultiLineString(lines).bounds],
            'arrow': [round(p.x, 2), round(p.y, 2), round(angle)],
        }
    Path('public/geo/cauces.json').write_text(json.dumps(result, indent=2) + '\n')


# Ventanas en el plano del atlas. La vista general se carga al entrar. Los
# cuatro recortes de más detalle se solicitan solo al acercarse a esa zona.
WINDOWS = {
    # (nivel, centro X, centro Y, ancho, alto, píxeles por unidad)
    'chile': (5, 75, 315, 1200, 780, 2),
    'loa': (7, 97, 74, 66, 80, 12),
    'estrecho': (9, 87, 194, 22, 23, 38),
    'centro': (8, 79, 253, 60, 80, 24),
    'sur': (8, 53, 368, 48, 60, 22),
}


def terrain(name, level, cx, cy, w, h, density):
    # Las teselas son alturas en metros. Se reproyectan una sola vez para
    # que el teléfono no tenga que pedir un mapa de terceros.
    width, height = w * density, h * density
    lon = LON + (np.arange(width) / density + cx - w / 2 - 75) / SX
    lat = LAT - (np.arange(height) / density + cy - h / 2 - 315) / SY
    x = (lon + 180) / 360 * 2 ** level * 512
    y = (1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) * 2 ** (level - 1) * 512

    def tiles(positions):
        return range(int(positions.min() // 512), int((positions.max() + 1) // 512) + 1)

    def tile(i, j):
        path = CACHE / f'tiles/{level}-{i}-{j}.tif'
        if not path.exists():
            path.parent.mkdir(parents=True, exist_ok=True)
            url = f'https://elevation-tiles-prod.s3.amazonaws.com/geotiff/{level}/{i}/{j}.tif'
            subprocess.run(['curl', '-fsSL', url, '-o', str(path)], check=True)
        return tifffile.imread(path)

    dem = np.block([[tile(i, j) for i in tiles(x)] for j in tiles(y)])
    z = dem[np.rint(y - tiles(y).start * 512).astype(int)[:, None],
            np.rint(x - tiles(x).start * 512).astype(int)].astype('float32')
    # Sombreado desde el noroeste y tinte hipsométrico. Un único canal de
    # luminancia permite reutilizar el relieve en ambos temas.
    dy, dx = np.gradient(z)
    normal = 570 / density
    light = (dx + dy + normal) / np.sqrt(dx * dx + dy * dy + normal ** 2)
    gray = np.where(z > 0, 100 + z / 62 + 59 * light, 48 + z / 210 + 14 * light)
    data = np.clip(gray, 0, 255).astype('uint8')
    # Desvanecer los bordes de los recortes para que se fundan con el mapa base.
    u = np.abs(np.linspace(-1, 1, width))
    v = np.abs(np.linspace(-1, 1, height))
    fade = np.clip((1 - np.maximum(u, v[:, None])) * 6, 0, 1) if level > 5 else 1
    rgba = np.empty((height, width, 4), dtype='uint8')
    rgba[:, :, :3] = data[:, :, None]
    rgba[:, :, 3] = 255 * fade
    header = f'P7\nWIDTH {width}\nHEIGHT {height}\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n'
    ppm = header.encode() + rgba.tobytes()
    subprocess.run(['cwebp', '-quiet', '-q', '63', '-m', '6', '-o',
                    f'public/geo/relieve-{name}.webp', '--', '-'], input=ppm, check=True)
    return dict(x=cx - w / 2, y=cy - h / 2, width=w, height=h)


if __name__ == '__main__':
    rivers()
    areas = {key: terrain(key, *args) for key, args in WINDOWS.items()}
    Path('src/rios/relieve.json').write_text(json.dumps(areas, indent=2) + '\n')
