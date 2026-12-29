"""Sombra de las obras sobre el terreno que usa el visor, en coordenadas locales.

    python assets/territorio/sombras.py
    python assets/territorio/sombras.py --check

Trabaja sólo con los activos publicados. No altera las fuentes geográficas.
Una máscara vale cero al sol y uno en la oclusión máxima. Las sombras son
ilustrativas y no representan una hora ni las condiciones de una inspección.
"""

import argparse
from io import BytesIO
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / 'public' / 'territorio'
BBOX = (-70.33875, -33.17965, -70.32150, -33.16575)
SIZE = 2048
SUN = (-.59, .43, .65)
# Los ejes del raster apuntan al este y al sur. La sombra se aleja del sol.
RAY = np.array([-SUN[0], SUN[1]]) / SUN[2]
SITES = (
    ('catodos', 'camara', 'piscina-proceso', 'piscina-pls-3', 'piscina-pls-2',
     'muro', 'trampa-piedras', 'neutralizacion', 'clarificador', 'espesador',
     'lechada-de-cal', 'piscinas', 'obras-san-francisco'),
    ('confluencia',),
)


def read(name):
    return json.loads((ASSETS / (name + '.json')).read_bytes())


class Terrain:
    """Mismo plano local y mismos nodos de elevación que Region y el visor."""

    def __init__(self):
        region = read('mapocho')
        w, s, e, n = region['bounds']
        lat = np.deg2rad((n+s) / 2)
        self.metres = np.array([111412.84*np.cos(lat) - 93.5*np.cos(3*lat),
                                -(111132.92 - 559.82*np.cos(2*lat))])
        self.origin = np.array([BBOX[0], BBOX[3]])
        self.step = (np.array([BBOX[2], BBOX[1]])-self.origin)*self.metres/SIZE
        offset = next(t['origin'] for t in region['tiles'] if t['id'] == 'bronces')
        nodes = np.array([region['width']-1, region['height']-1])
        self.scale = nodes / np.array([e-w, s-n])
        self.node = (self.origin - [w, n])*self.scale - offset
        rgb = np.asarray(Image.open(ASSETS / 'bronces-altitud.webp'), dtype=np.float32)
        self.z = 256*rgb[:, :, 0] + rgb[:, :, 1] - 512

    def triangles(self, groups, site):
        result = []
        for key in site:
            for mesh in groups[key]['meshes']:
                points = np.array(mesh['vertices']).reshape(-1, 3)
                points[:, :2] = (points[:, :2]-self.origin)*self.metres
                result.append(points[np.array(mesh['indices']).reshape(-1, 3)])
        return np.concatenate(result)

    def height(self, x, y):
        u = self.node[0] + x * (self.scale[0] / self.metres[0])
        v = self.node[1] + y * (self.scale[1] / self.metres[1])
        if min(u.min(), v.min()) < 0 or u.max() >= self.z.shape[1]-1 or v.max() >= self.z.shape[0]-1:
            raise ValueError('La sombra queda fuera del recorte de altura de Los Bronces')
        return ndimage.map_coordinates(self.z, (v, u), order=1)


def zbuffer(triangles, origin, step, shape):
    """Rasteriza los triángulos con profundidad máxima en la vista ortográfica."""
    depth = np.full(shape, -np.inf, dtype=np.float32)
    p = np.copy(triangles)
    p[:, :, :2] = (p[:, :, :2]-origin)/step - .5
    for tri in p:
        (x, y, z), (ax, ay, az), (bx, by, bz) = tri[0], tri[1]-tri[0], tri[2]-tri[0]
        det = ax*by-ay*bx
        if abs(det) < 1.e-7:
            continue
        left, top = np.maximum(np.ceil(tri[:, :2].min(axis=0)), 0).astype(int)
        right, bottom = np.minimum(np.floor(tri[:, :2].max(axis=0))+1, shape[::-1]).astype(int)
        if left >= right or top >= bottom:
            continue
        dx = np.arange(left, right)[None, :]-x
        dy = np.arange(top, bottom)[:, None]-y
        u = (dx*by-dy*bx)/det
        v = (dy*ax-dx*ay)/det
        valid = (u >= -1.e-7) & (v >= -1.e-7) & (u+v <= 1.0000001)
        tile = depth[top:bottom, left:right]
        np.maximum(tile, z+u*az+v*bz, where=valid, out=tile)
    return depth


def shadow(terrain, triangles):
    """Proyecta desde la luz sobre el DEM con cuatro submuestras por píxel."""
    low, high = triangles.min(axis=(0, 1)), triangles.max(axis=(0, 1))
    if np.any(low[:2] <= 0) or np.any(high[:2] >= SIZE*terrain.step):
        raise ValueError('Hay edificios fuera del encuadre de las sombras')
    first = np.maximum(0, np.floor((low[:2]-24)/terrain.step)).astype(int)
    last = np.minimum(SIZE, np.ceil((high[:2]+92)/terrain.step)).astype(int)
    origin = first*terrain.step
    step = terrain.step/2
    width, height = (last-first)*2
    roof = zbuffer(triangles, origin, step, (height, width))
    # En el sistema de la luz los puntos de cada rayo comparten X e Y.
    # El valor Z permite descartar caras enterradas o detrás de la superficie.
    projected = np.copy(triangles)
    projected[:, :, :2] += (triangles[:, :, 2:]-low[2])*RAY
    lo = projected[:, :, :2].min(axis=(0, 1))-step
    span = projected[:, :, :2].max(axis=(0, 1))-lo
    size = tuple(np.ceil(span/step+1).astype(int)[::-1])
    light = zbuffer(projected, lo, step, size)
    cast = np.zeros_like(roof, dtype=bool)
    foot = np.zeros_like(cast)
    # Acotar la memoria de las coordenadas temporales.
    for row in range(0, height, 128):
        stripe = slice(row, min(row+128, height))
        y, x = np.mgrid[stripe, 0:width]
        x = origin[0]+(x+.5)*step[0]
        y = origin[1]+(y+.5)*step[1]
        z = terrain.height(x, y)
        u = (x + (z-low[2])*RAY[0]-lo[0])/step[0] - .5
        v = (y + (z-low[2])*RAY[1]-lo[1])/step[1] - .5
        above = ndimage.map_coordinates(light, (v, u), order=0, cval=-np.inf) - z
        cast[stripe] = (above > .06) & (above < 76)
        foot[stripe] = roof[stripe] > z
    # Descartar proyecciones aisladas en laderas distantes.
    cast = ndimage.binary_propagation(foot, mask=cast | foot, structure=np.ones((3, 3), bool))

    def downsample(field):
        return field.reshape(height//2, 2, width//2, 2).mean(axis=(1, 3), dtype=np.float32)

    def blur(field, metres):
        return ndimage.gaussian_filter(field, metres/terrain.step[::-1], mode='constant')

    contact = downsample(foot)
    direct = downsample(cast)
    # Penumbra más ancha lejos de la base y oclusión ambiental en su unión
    # con el suelo. La oclusión se deriva de la cobertura de las caras.
    distance, nearest = ndimage.distance_transform_edt(
        contact == 0, sampling=terrain.step[::-1], return_indices=True)
    amount = np.clip(distance/16, 0, 1).astype(np.float32)
    edge = (1-amount)*blur(direct, .56) + amount*blur(direct, 1.45)
    ambient = .43*blur(contact, 1.8) + .19*blur(contact, 5.0)
    mask = np.clip(.76*edge + ambient, 0, 1)
    # Cada sombra visible debe tocar una obra. La proyección del conjunto
    # tiene que alejarse de la fuente de luz, incluso después del filtrado.
    labels, total = ndimage.label(mask >= .38, np.ones((3, 3)))
    attached = np.unique(labels[(labels > 0) & (contact > .5)])
    if not total or total != len(attached) or np.mean(mask[contact > .9]) < .8:
        raise ValueError('Sombra aislada o desplazada de la base')
    y, x = np.nonzero((mask > .5) & (contact == 0))
    dx = (x-nearest[1, y, x])*terrain.step[0]
    dy = (y-nearest[0, y, x])*terrain.step[1]
    if not x.size or np.mean(dx*RAY[0]+dy*RAY[1] > 0) < .65:
        raise ValueError('Revisar la orientación de la luz y el orden de las filas')
    return (slice(first[1], last[1]), slice(first[0], last[0])), mask


def make():
    groups = {g['id']: g for g in read('mina')['groups']}
    terrain = Terrain()
    mask = np.zeros((SIZE, SIZE), dtype=np.float32)
    for site in SITES:
        bounds, part = shadow(terrain, terrain.triangles(groups, site))
        np.maximum(mask[bounds], part, out=mask[bounds])
    # 64 tonos y WebP sin pérdida conservan las transiciones de la penumbra.
    raster = np.rint(np.rint(mask*63)*(255/63)).astype(np.uint8)
    if np.any(raster[[0,-1], :]) or np.any(raster[:, [0,-1]]):
        raise ValueError('Sombra cortada en un borde de la textura')
    buf = BytesIO()
    Image.fromarray(raster).save(buf, format='WEBP', lossless=True, method=6)
    info = dict(bounds=BBOX, width=SIZE, height=SIZE, crs='EPSG:4326', northUp=True,
                channel='r', units='0 = luz, 1 = oclusión máxima', sun=SUN,
                sources=['mina.json', 'bronces-altitud.webp', 'mapocho.json'])
    files = {'sombras.webp': buf.getvalue(),
             'sombras.json': (json.dumps(info, ensure_ascii=False, indent=2)+'\n').encode()}
    print({name: len(data) for name, data in files.items()})
    if sum(map(len, files.values())) >= 100000:
        raise ValueError('Las sombras exceden el presupuesto')
    if not np.array_equal(raster, np.asarray(Image.open(buf))[:, :, 0]):
        raise ValueError('El canal rojo cambió durante la compresión')
    return files


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Compara los activos sin escribir')
    args = parser.parse_args()
    for filename, payload in make().items():
        path = ASSETS / filename
        if args.check:
            # Versiones distintas de libwebp pueden comprimir igual contenido
            # con bytes diferentes. Lo que consume el shader es el canal R.
            if filename.endswith('.webp'):
                saved = np.asarray(Image.open(path))[:, :, 0]
                generated = np.asarray(Image.open(BytesIO(payload)))[:, :, 0]
                same = np.array_equal(saved, generated)
            else:
                same = json.loads(path.read_bytes()) == json.loads(payload)
            if not same:
                raise ValueError('Actualizar ' + filename)
        else:
            path.write_bytes(payload)
