"""Mallas del sector Los Bronces. Ejecutar después de preparar relieve.f32.

    python assets/territorio/mina.py qa/recorrido

Se trabaja en UTM 19S para medir y extruir. El JSON de intercambio lleva ternas
lon, lat, elevación (EGM2008), índices de triángulos antihorarios desde fuera
y colores sRGB. Las cotas de cubierta, anchos de línea y materiales son recursos
de representación. Los ceros del KMZ no se interpretan como elevaciones.
"""

import argparse
import json
from itertools import pairwise
from pathlib import Path

import numpy as np
import shapely
from pyproj import Transformer
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import split

from cauces import COPYRIGHT, CREDIT, DATE, LICENCE, osm
from relieve import CREDIT as DEM_CREDIT, LICENCE as DEM_LICENCE
from satelite import SCENE

HERE = Path(__file__).resolve().parent
FOOTPRINTS = json.loads((HERE / 'mina-huellas.json').read_text())
ANNEX = json.loads((HERE / 'mina-anexos.json').read_text())
PROJECT = Transformer.from_crs(4326, 32719, always_xy=True).transform
WGS84 = Transformer.from_crs(32719, 4326, always_xy=True).transform
ROADS_BRONCES = [26481648, 26481658, 26481672, 26481684, 26481718, 474853845,
                 474853933, 474853939, 474853964, 474854249, 474854357, 804131009]
ROADS_CONFLUENCIA = [1022648543, 1022648544, 1022648545, 1022648546]
AREAS = [1264484622, 1264484623, 1264484624, 1264484625, 48158097, 474884772, 1264484626]
APPROX = 'Las alturas, los acabados y los anchos de trazo son ilustrativos.'
SNIFA = 'https://snifa.sma.gob.cl/General/Descargar/'
SOURCES = {
    'kmz': {
        'name': 'Anglo American Sur, respuesta al acta de inspección del 26 de noviembre de 2026',
        'url': FOOTPRINTS['source'], 'file': FOOTPRINTS['sourceFile'],
        'sha256': FOOTPRINTS['sha256'],
        'license': 'Expediente público SMA. Se usan coordenadas de referencia. Sin licencia abierta declarada.',
    },
    'kmz3': {
        'name': 'Anglo American Sur, respuesta al acta del 1 de diciembre de 2026, '
                'tabla 1 pp. 2–3 y punto 2 p. 7. KMZ del 10 de diciembre según el nombre del archivo.',
        'url': ANNEX['source'], 'file': ANNEX['sourceFile'], 'sha256': ANNEX['sha256'],
        'license': 'Expediente público SMA. Se usan coordenadas de referencia. Sin licencia abierta declarada.',
    },
    'sma': {
        'name': 'SMA, DFZ-2026-3207-XIII-RCA, PDF pp. 23, 26–27, 44–47 y 49',
        'url': SNIFA + '1104458097#page=26',
        'license': 'Expediente público SMA. Fotos consultadas como referencia, sin reproducirlas.',
    },
    'anglo': {
        'name': 'Anglo American Sur, respuesta a la SMA del 24 de diciembre de 2026, PDF pp. 3–4',
        'url': SNIFA + '2071300009426#page=3',
        'license': 'Expediente público SMA. Referencia documental de las instalaciones.',
    },
    'dem': {
        'name': 'Copernicus DEM GLO-30, S34 W071, elevaciones EGM2008',
        'url': 'https://registry.opendata.aws/copernicus-dem/',
        'license': DEM_LICENCE, 'attribution': DEM_CREDIT,
    },
    'sentinel': {
        'name': f'Copernicus Sentinel-2, {SCENE}, 28 de noviembre de 2026, píxel de 10 m',
        'url': 'https://earth-search.aws.element84.com/v1/collections/sentinel-2-c1-l2a/items/' + SCENE,
        'license': 'Contains modified Copernicus Sentinel data 2026.',
    },
    'osm': {
        'name': CREDIT, 'url': COPYRIGHT, 'date': DATE, 'license': LICENCE,
    },
    'microsoft': {
        'name': 'Microsoft Global ML Building Footprints, Chile 210231031, 23 de febrero de 2026',
        'url': 'https://github.com/microsoft/GlobalMLBuildingFootprints',
        'license': 'CDLA Permissive 2.0', 'terms': (HERE / 'mina-cdla.txt').read_text(),
    },
}


class Ground:
    """Interpolación bilineal de los nodos del modelo digital de superficie."""

    def __init__(self, folder):
        info = json.loads((folder / 'relieve.json').read_text())
        self.z = np.fromfile(folder / 'relieve.f32', dtype=info['dtype']).reshape(info['height'], info['width'])
        self.west, self.north, self.step = info['west'], info['north'], info['step']

    def __call__(self, x, y):
        lon, lat = WGS84(x, y)
        u, v = (lon-self.west)/self.step, (self.north-lat)/self.step
        i, j = int(u), int(v)
        if not (0 <= i < self.z.shape[1]-1 and 0 <= j < self.z.shape[0]-1):
            raise ValueError('La instalación está fuera de la grilla del relieve')
        a, b = u-i, v-j
        row1 = (1-a)*self.z[j, i] + a*self.z[j, i+1]
        row2 = (1-a)*self.z[j+1, i] + a*self.z[j+1, i+1]
        return float(row1*(1-b)+row2*b)

    def range(self, polygon):
        # El GLO-30 incluye edificios. Ajustamos la cota de base a toda la
        # huella para evitar fachadas suspendidas en las laderas.
        outline = polygon.exterior.segmentize(10)
        z = [self(*p) for p in outline.coords] + [self(*polygon.centroid.coords[0])]
        return min(z), float(np.median(z)), max(z)


class Group:
    """Agrupa triángulos por material y reutiliza vértices dentro de cada color."""

    def __init__(self, terrain, key, name, sources, note, **refs):
        self.terrain = terrain
        self.meta = dict(id=key, name=name, sources=[*sources, 'dem'], note=note, **refs)
        self.materials = {}

    def triangle(self, color, a, b, c):
        points, faces = self.materials.setdefault(color, ({}, []))
        face = []
        for e, n, z in (a, b, c):
            lon, lat = WGS84(e, n)
            p = (round(lon, 6), round(lat, 6), round(float(z), 1))
            face.append(points.setdefault(p, len(points)))
        if len(set(face)) == 3:
            faces.extend(face)

    def export(self):
        meshes = []
        for color, (points, indices) in self.materials.items():
            if indices:
                meshes.append(dict(color=color, vertices=[n for p in points for n in p], indices=indices))
        if not meshes:
            raise ValueError('Grupo sin triángulos ' + self.meta['id'])
        return dict(**self.meta, meshes=meshes)

    def top(self, polygon, z, color):
        """Teselación restringida para mantener las concavidades y los huecos."""
        for piece in shapely.constrained_delaunay_triangles(polygon).geoms:
            corners = shapely.orient_polygons(piece).exterior.coords[:-1]
            self.triangle(color, *((x, y, z(x, y) if callable(z) else z) for x, y in corners))

    def walls(self, polygon, low, high, color):
        polygon = shapely.orient_polygons(polygon)
        for ring in (polygon.exterior, *polygon.interiors):
            for a, b in pairwise(ring.coords):
                p = (*a, low(*a) if callable(low) else low)
                q = (*b, low(*b) if callable(low) else low)
                r = (*b, high(*b) if callable(high) else high)
                s = (*a, high(*a) if callable(high) else high)
                self.triangle(color, p, q, r)
                self.triangle(color, p, r, s)

    def slab(self, polygon, bottom, top, side, lid):
        self.walls(polygon, bottom, top, side)
        self.top(polygon, top, lid)

    def shed(self, polygon, height, roof, facade, pitch=0):
        low, median, high = self.terrain.range(polygon)
        eave = max(median + height, high + 2)
        if pitch == 0:
            self.slab(polygon, low-3, eave, facade, roof)
            return
        # Cumbrera esquemática siguiendo el eje largo de la propia cubierta.
        rectangle = np.array(polygon.minimum_rotated_rectangle.exterior.coords)
        vectors = np.diff(rectangle, axis=0)
        lengths = np.linalg.norm(vectors, axis=1)
        axis = vectors[lengths.argmax()] / lengths.max()
        normal = np.array([-axis[1], axis[0]])
        center = rectangle[:-1].mean(axis=0)
        ridge = LineString([center-axis*lengths.max(), center+axis*lengths.max()])

        def surface(x, y):
            distance = abs(np.dot([x, y]-center, normal))
            return eave + pitch*max(0, 1-2*distance/lengths.min())

        self.walls(polygon, low-4, eave, facade)
        for part in split(polygon, ridge).geoms:
            self.top(part, surface, roof)
            for a, b in pairwise(shapely.orient_polygons(part).exterior.coords):
                if ridge.distance(Point(a)) < .01 and ridge.distance(Point(b)) < .01:
                    continue
                if surface(*a) > eave+.05 or surface(*b) > eave+.05:
                    self.triangle(roof, (*a, eave), (*b, eave), (*b, surface(*b)))
                    self.triangle(roof, (*a, eave), (*b, surface(*b)), (*a, surface(*a)))

    def tank(self, e, n, radius, shade):
        """Vaso cilíndrico aproximado a partir de la huella circular visible."""
        segments = 5 if radius > 30 else 4
        outline = Point(e, n).buffer(radius, quad_segs=segments)
        inner = Point(e, n).buffer(radius-1.8, quad_segs=segments)
        low, median, high = self.terrain.range(outline)
        lip = max(median+6, high+2)
        self.walls(outline, low-3, lip-.8, '#8a918a')
        self.slab(outline.difference(inner), lip-.8, lip, '#aaa890', '#e3d7b4')
        self.top(inner, lip-.75, shade)

    def thickener(self, vessel, platform, shade):
        # En el KMZ la pasarela ya está descontada de la huella del vaso.
        # El borde sólo sigue el perímetro exterior, sin cruzar la pasarela.
        low, median, high = self.terrain.range(vessel)
        lip = max(median+6, high+2)
        inside = vessel.convex_hull.buffer(-1.35)
        self.walls(vessel, low-3, lip-.7, '#85908e')
        self.top(vessel.intersection(inside), lip-.7, shade)
        self.slab(vessel.difference(inside), lip-.7, lip, '#a6a68e', '#e4d7b3')
        self.slab(platform, lip-.7, lip+1.45, '#486874', '#e6bc63')

    def pool(self, polygon, shade, border):
        """Recinto y reborde. El interior es simbólico y no codifica el nivel."""
        low, median, high = self.terrain.range(polygon)
        top = max(median+2, high+1.2)
        inner = polygon.buffer(-border, join_style='mitre').simplify(.8)
        self.walls(polygon, low-3, top-.8, '#9d8f76')
        self.top(polygon.difference(inner), top, '#c9bda5')
        self.walls(polygon.difference(inner), top-.8, top, '#ac9c83')
        self.top(inner, top-.8, shade)

    def trace(self, line, width, color, tolerance=1.8):
        """Cinta sobre el relieve, con subdivisión en los cambios de pendiente."""
        curve = line.simplify(tolerance)
        xy = np.array(curve.segmentize(42).coords)
        delta = np.diff(xy, axis=0)
        d = delta/np.linalg.norm(delta, axis=1)[:, None]
        tangent = np.vstack([d[0], d[:-1]+d[1:], d[-1]])
        if line.is_ring:
            tangent[0] = tangent[-1] = d[0]+d[-1]
        tangent /= np.linalg.norm(tangent, axis=1)[:, None]
        side = np.stack([-tangent[:, 1], tangent[:, 0]], axis=1)*width/2

        def edge(a, b, c, d):
            p, q, r, s = [(*pt, self.terrain(*pt)+2.1) for pt in (a, b, c, d)]
            ab, dc = (a+b)*.5, (d+c)*.5
            error = max(abs(self.terrain(*ab)+2.1-(p[2]+q[2])*.5),
                        abs(self.terrain(*dc)+2.1-(s[2]+r[2])*.5))
            if error > .9 and np.linalg.norm(a-b) > 12:
                edge(a, ab, dc, d)
                edge(ab, b, c, dc)
                return
            self.triangle(color, p, q, r)
            self.triangle(color, p, r, s)

        for (a, d), (b, c) in pairwise(zip(xy-side, xy+side)):
            edge(a, b, c, d)


def footprint(coords):
    return Polygon([PROJECT(*p) for p in coords])


def san_francisco(ground):
    """Obras informadas por el titular a la SMA. Cada ID conserva su traza."""
    names = {
        'catodos': 'Planta de cátodos San Francisco', 'camara': 'Cámara de captación',
        'piscina-proceso': 'Piscina de agua de proceso', 'piscina-pls-3': 'Piscina PLS 3',
        'piscina-pls-2': 'Piscina PLS 2', 'muro': 'Muro Cut Off 2800',
        'trampa-piedras': 'Trampa de piedras',
    }
    for key, entry in FOOTPRINTS['areas'].items():
        polygon = footprint(entry['ring']).simplify(.18)
        group = Group(ground, key, names[key], ['kmz', 'sma'],
                      'Huella entregada a la SMA. El volumen es aproximado. No representa un derrame.',
                      ref=entry['ref'])
        if key == 'catodos':
            group.shed(polygon, 17, '#d1dadc', '#4d718c', pitch=3.4)
        elif key == 'camara':
            base, median, high = ground.range(polygon)
            group.slab(polygon, base-3, max(high+3, median+8), '#afa895', '#d8d3bc')
        elif key == 'muro':
            # El terraplén sube en el extremo norte. El coronamiento central
            # mantiene una cota mínima sin extruir una torre sobre el talud.
            base, median, _ = ground.range(polygon)

            def top(x, y):
                return max(median+4, ground(x, y)+1.4)

            polygon = polygon.segmentize(10)
            group.walls(polygon, base-3, top, '#ac4a35')
            # Pasarela con baranda amarilla, visible en fotos 2 y 4 de la SMA.
            inner = polygon.buffer(-.37, join_style='mitre').simplify(.14).segmentize(10)
            group.top(inner, top, '#a3a594')
            group.slab(polygon.difference(inner), top, lambda x, y: top(x, y)+1.05,
                       '#cd9941', '#e9bf5a')
        elif key == 'trampa-piedras':
            group.pool(polygon, '#afaa93', 3.8)
        else:
            group.pool(polygon, '#415d61' if key == 'piscina-proceso' else '#344a52', 3.5)
        yield group


def annex_rings(number):
    entry = ANNEX['areas'][f'ID_{number:05}']
    return [footprint(ring) for ring in entry['rings']]


def works(ground):
    """Huellas del Anexo 3 sin duplicar los seis recintos repetidos del Anexo 2."""
    def prepare(key, label, refs, note, *sources):
        return Group(ground, key, label, ['kmz3', *sources], note,
                     refs=[f'ID_{i:05}' for i in refs])

    def area(number, tolerance=.1):
        polygon, = annex_rings(number)
        return polygon.simplify(tolerance)

    group = prepare('neutralizacion', 'Planta de neutralización', [26],
                    'Dos polígonos informados por la empresa. El punto de inspección de la SMA '
                    'en el acceso (E 375339, N 6328598, UTM 19S) es distinto de la huella. '
                    'No fija una salida de agua ni el centro de un estanque.', 'sma')
    for ring in annex_rings(26):
        # El recinto incluye vías de conducción del proceso y desniveles.
        # Una cubierta horizontal taparía parte del clarificador en la ladera.
        polygon = ring.simplify(.08).segmentize(9)
        low, _, _ = ground.range(polygon)
        group.slab(polygon, low-3, lambda x, y: ground(x, y)+5.5, '#718689', '#c3cec0')
    yield group

    for key, name, number, shade in [
        ('clarificador', 'Clarificador y pasarela', 19, '#88a9a2'),
        ('espesador', 'Espesador y pasarela', 17, '#567d7d'),
    ]:
        group = prepare(key, name, [number, number+1],
                        'El KMZ separa el vaso y la pasarela. El color interior es ilustrativo, '
                        'sin indicar composición ni nivel de líquido.')
        group.thickener(area(number, .17), area(number+1, .105), shade)
        yield group

    group = prepare('lechada-de-cal', 'Almacenamiento de lechada de cal', [27],
                    'Contorno de la empresa. La altura es ilustrativa.')
    group.shed(area(27, .055), 11, '#ecd6a6', '#a39c89')
    yield group

    pools = [12, 22, 23]
    group = prepare('piscinas', 'Piscinas auxiliares', pools,
                    'Recintos del KMZ. Se representan los bordes, sin indicar el nivel de líquido.')
    for number in pools:
        group.pool(area(number), '#48606b', 1.8)
    yield group

    # Se preserva el nombre y el identificador de cada instalación en el
    # extracto. Las siluetas de las áreas de estanques no precisan cuántos hay.
    halls = {0: 6, 1: 7, 3: 9, 4: 11, 5: 4.5, 6: 6, 8: 2, 9: 2, 10: 4, 11: 5,
             13: 4, 14: 4, 15: 4, 16: 7, 21: 8, 43: 7, 44: 6, 45: 4}
    group = prepare('obras-san-francisco', 'Obras auxiliares de San Francisco', halls,
                    'Edificios y recintos del KMZ. Las alturas y cubiertas son esquemáticas. '
                    'Las áreas de estanques y transformadores se dibujan como bases.')
    for number, height in halls.items():
        color = '#507893' if number == 4 else '#d0c9ad' if height >= 5 else '#99a29a'
        group.shed(area(number, .05), height, color, '#73868b', 2 if number == 4 else 0)
    yield group


def industrial(ground):
    # Las filas se cuentan desde 1 en la tesela .geojsonl original. El conjunto
    # de detecciones se filtró contrastando las cubiertas con las bandas RGB.
    buildings = {int(k): footprint(v).simplify(1.45) for k, v in FOOTPRINTS['lines'].items()}
    rows = [10100, 60691, 223744, 295407, 300459, 341217, 418096, 596964, 739865,
            795895, 816370, 862854]
    group = Group(ground, 'confluencia', 'Planta de molienda Confluencia',
                  ['anglo', 'osm', 'microsoft', 'sentinel'],
                  'Edificios detectados por Microsoft y cotejados con Sentinel-2. '
                  'Nave este y estanques trazados a partir de los píxeles de 10 m.',
                  ways=[1264484624], lines=rows)
    for row in rows:
        large = row == 223744
        group.shed(buildings[row], 23 if large else 10, '#d0ddd8' if large else '#bad3cc',
                   '#759392', 4 if large else 0)
    group.shed(Polygon([(376575, 6329430), (376645, 6329500), (376700, 6329455),
                        (376630, 6329375)]), 17, '#96d2c4', '#698f91', 5)
    for x, y in [(376105, 6329310), (376205, 6329290)]:
        group.tank(x, y, 46, '#254a51')
    yield group

    group = Group(ground, 'bronces', 'Planta de molienda Los Bronces',
                  ['anglo', 'osm', 'sentinel'],
                  'Trazado de las cubiertas y los dos vasos circulares visibles en Sentinel-2. '
                  'Los bordes tienen la incertidumbre de la imagen de 10 m.', ways=[1264484623])
    # Esquinas en UTM 19S digitalizadas en la escena identificada en SOURCES.
    roofs = [
        ([(379820, 6331680), (379880, 6331665), (379870, 6331615), (379810, 6331630)], '#545f88', 17),
        ([(379880, 6331665), (380065, 6331620), (380050, 6331570), (379870, 6331615)], '#d0c3a4', 16),
        ([(380035, 6331740), (380110, 6331730), (380105, 6331690), (380030, 6331700)], '#62718b', 12),
        ([(379950, 6331800), (380035, 6331870), (380065, 6331835), (379980, 6331765)], '#7d8782', 16),
        ([(379845, 6332000), (379905, 6332025), (379910, 6332005), (379850, 6331980)], '#a7c6b6', 9),
        ([(380300, 6331840), (380325, 6331840), (380325, 6331790), (380300, 6331790)], '#7f94a3', 9),
    ]
    for ring, color, height in roofs:
        group.shed(Polygon(ring), height, color, '#777f82', 3.2)
    group.tank(379870, 6331760, 44, '#2b5259')
    group.tank(379835, 6331845, 22, '#365951')
    yield group


def context(ground, folder):
    requested = [*AREAS, *ROADS_BRONCES, *ROADS_CONFLUENCIA, 313857375]
    ways = osm(folder / 'vias-mina.json', requested)

    def line(way):
        return LineString([PROJECT(pt['lon'], pt['lat']) for pt in ways[way]['geometry']])

    group = Group(ground, 'rajo', 'Rajo Los Bronces', ['osm', 'anglo'],
                  'Contorno de referencia, sin reconstrucción de las terrazas de extracción.', ways=[1264484622])
    group.trace(line(1264484622), 7.5, '#d6b38a')
    yield group

    for key, name, ids, color in [
        ('embalse', 'Embalse Los Bronces', [38], '#8aafa8'),
        ('perez-caldera', 'Tranques Pérez Caldera 1 y 2 y Los Piches', [36, 35, 37], '#a9b6a7'),
    ]:
        group = Group(ground, key, name, ['kmz3'],
                      'Perímetros de la empresa. No indican el nivel de agua, un daño ni una ruta.',
                      refs=[f'ID_{i:05}' for i in ids])
        drawn = []
        for number in ids:
            ring, = annex_rings(number)
            # Los Piches comparte los bordes norte y sur con los dos tranques.
            outline = ring.exterior
            for previous in drawn:
                outline = shapely.line_merge(outline.difference(previous))
            for path in shapely.get_parts(outline):
                group.trace(path, 5.8, color)
            drawn.append(ring.exterior)
        yield group

    roads = [*ROADS_BRONCES, *ROADS_CONFLUENCIA, 313857375]
    group = Group(ground, 'caminos', 'Caminos internos de servicio',
                  ['osm', 'kmz'], 'Vías privadas, sin indicar el recorrido de un líquido. Se omiten los túneles.',
                  ways=roads, refs=[entry['ref'] or entry['name'] for entry in ANNEX['roads']])
    for way in roads:
        if ways[way]['tags'].get('tunnel'):
            raise ValueError('Túnel en la selección de superficie')
        road = line(way)
        if way == 313857375:
            road = road.intersection(box(375000, 6328000, 375800, 6328950))
        group.trace(road, 8.2, '#c7b495')
    for entry in ANNEX['roads']:
        road = LineString([PROJECT(*p) for p in entry['points']])
        group.trace(road, 5.3, '#c7b495', tolerance=.2)
    yield group


def build(folder):
    out = folder / 'mina'
    out.mkdir(parents=True, exist_ok=True)
    terrain = Ground(folder / 'relieve')
    groups = [*san_francisco(terrain), *works(terrain), *industrial(terrain), *context(terrain, out)]
    data = dict(crs='EPSG:4326', vertical='EGM2008', note=APPROX, sources=SOURCES,
                groups=[group.export() for group in groups])
    target = out / 'mina.json'
    target.write_text(json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(',', ':')))
    print(target, target.stat().st_size, 'bytes')
    for group in data['groups']:
        print(group['id'], sum(len(m['indices'])//3 for m in group['meshes']), 'triángulos')


def blender_inputs(folder):
    """Recorte independiente para el .blend. La página sólo necesita mina.json."""
    from PIL import Image
    from satelite import reflectance

    out = folder / 'mina'
    dem = Ground(folder / 'relieve')
    west, south, east, north = bounds = (-70.39, -33.25, -70.22, -33.09)
    x0, x1 = [round((value-dem.west)/dem.step) for value in (west, east)]
    y0, y1 = [round((dem.north-value)/dem.step) for value in (north, south)]
    np.save(out / 'terreno.npy', dem.z[y0:y1+1, x0:x1+1])
    (out / 'limites.json').write_text(json.dumps(bounds))
    image = reflectance(folder / 'imagen', bounds, 1600, 1780)
    Image.fromarray(image).save(out / 'suelo.png')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('--blender', action='store_true', help='Prepara además el recorte para Blender')
    args = parser.parse_args()
    build(args.folder)
    if args.blender:
        blender_inputs(args.folder)
