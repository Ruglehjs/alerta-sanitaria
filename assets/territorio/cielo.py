"""Precalcula cielo visible para el terreno. Véase cielo.md.

El canal R mide la fracción visible del hemisferio sobre el plano horizontal.
El origen es el nodo noroeste. Los centros de los píxeles extremos coinciden
con los límites del DEM. No cambia alturas ni proyecta sombras solares.
"""

import argparse
import json
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / 'qa' / 'recorrido'
PUBLIC = ROOT / 'public' / 'territorio'
SECTORS = (
    'mapocho',
    'aconcagua',
    'blanco',
    'choapa',
    'cruces',
    'damas',
    'estrecho',
    'la-ligua',
    'loa',
    'maipo',
)
RADII = (32, 64, 128, 256, 512, 1024)
AZIMUTHS = np.arange(16) * (2 * np.pi / 16)
QUALITY = 75


def surface(sector):
    meta = json.loads((PUBLIC / f'{sector}.json').read_bytes())
    w, s, e, n = meta['bounds']
    shape = (meta['height'], meta['width'])
    if sector == 'mapocho':
        z = np.load(WORK / 'capas' / 'dem.npy', allow_pickle=False)
        stride, overview = 3, 6
    else:
        z = np.fromfile(WORK / 'regiones' / f'{sector}.f32', dtype='<f4').reshape(shape)
        stride, overview = 2, 1
    if z.shape != shape or not np.isfinite(z).all() or any((size - 1) % stride for size in shape):
        raise ValueError(f'{sector} presenta huecos o dimensiones incompatibles')
    # Contrastar orden de filas, registro y unidades con las alturas del visor.
    with Image.open(PUBLIC / (meta['heightMap'] + '.webp')) as image:
        encoded = np.asarray(image, dtype=np.float32)
    if not np.array_equal(encoded[:, :, 0] * 256 + encoded[:, :, 1], np.rint(z[::overview, ::overview] + 512)):
        raise ValueError(f'El relieve de {sector} difiere de la versión del visor')
    # Usar el mismo plano local del visor. Un segundo de longitud tiene una
    # extensión distinta de uno de latitud y cambia de una región a otra.
    lat = np.deg2rad((s + n) / 2)
    dx = (111412.84 * np.cos(lat) - 93.5 * np.cos(3 * lat)) * (e - w) / (shape[1] - 1)
    dy = (111132.92 - 559.82 * np.cos(2 * lat)) * (n - s) / (shape[0] - 1)
    return z, stride, dx, dy


def visibility(z, stride, dx, dy):
    """Integra ángulo sólido por sectores de azimut, con el DEM sin reducir."""
    center = z[::stride, ::stride]
    blocked = np.zeros_like(center)
    for angle in AZIMUTHS:
        slope = np.zeros_like(center)
        for r in RADII:
            offset = (r * np.cos(angle) / dy, r * np.sin(angle) / dx)
            # El muestreo bilineal consulta nodos del DEM original. No se
            # prolonga artificialmente el último perfil más allá del recorte.
            sample = ndimage.affine_transform(
                z,
                (stride, stride),
                offset=offset,
                output_shape=center.shape,
                order=1,
                prefilter=False,
                mode='constant',
                cval=-np.inf,
            )
            np.maximum(slope, (sample - center) / r, out=slope)
        # sin(arctan(pendiente)) es la fracción de cielo oculta en ese sector.
        blocked += slope / np.sqrt(1 + slope * slope)
    return 1 - blocked / len(AZIMUTHS)


def regression():
    """Un plano horizontal deja ver todo el cielo. En una rampa se conoce el horizonte."""
    grid = np.zeros((17, 17), dtype='f4')
    if not np.all(visibility(grid, 2, 12, 20) == 1):
        raise ValueError('Un terreno plano debe tener cielo libre')
    grid[:] = 12 * np.arange(17)
    slopes = np.maximum(0, np.sin(AZIMUTHS))
    expected = 1 - np.sin(np.arctan(slopes)).mean()
    if abs(visibility(grid, 2, 12, 20)[4, 4] - expected) > 1e-5:
        raise ValueError('Falló la prueba del horizonte con pendiente conocida')


def decode(payload):
    with Image.open(BytesIO(payload)) as image:
        if image.format != 'WEBP' or image.mode != 'RGB':
            raise ValueError('Se requiere WebP sin transparencia')
        rgb = np.asarray(image)
    if np.any(np.ptp(rgb, axis=2) > 1):
        raise ValueError('La máscara debe ser gris')
    return rgb[:, :, 0]


def mip_bytes(width, height):
    """Bytes de un canal R8, incluidos los niveles reducidos hasta 1 × 1."""
    total = width * height
    while max(width, height) > 1:
        width, height = max(1, width // 2), max(1, height // 2)
        total += width * height
    return total


def make(sector, check):
    path = PUBLIC / ('cielo.webp' if sector == 'mapocho' else f'{sector}-cielo.webp')
    sky = ndimage.gaussian_filter(visibility(*surface(sector)), sigma=0.7)
    raster = np.rint(255 * sky).astype(np.uint8)
    buf = BytesIO()
    Image.fromarray(raster).save(buf, format='WEBP', quality=QUALITY, method=6)
    payload = buf.getvalue()
    gray = decode(payload)
    if check:
        saved = path.read_bytes()
        if not np.array_equal(decode(saved), gray):
            raise ValueError(f'Actualizar {path.name}. Revisar también la versión de libwebp')
        payload = saved
    height, width = gray.shape
    gpu = mip_bytes(width, height)
    error = np.abs(gray / 255 - sky)
    if error.mean() > 0.015 or np.percentile(error, 99) > 0.055:
        raise ValueError(f'Pérdida excesiva en {path.name}')
    if len(payload) > 53000 or gpu > 0.48 * 1024**2:
        raise ValueError(f'{path.name} excede el presupuesto')
    if not check:
        path.write_bytes(payload)
    q = np.percentile(gray / 255, (1, 5, 25, 50, 75, 95, 99))
    print(
        f'{path.name:22} {width}×{height}  {len(payload):5} B  R8 {gpu:6} B  '
        f'error medio {error.mean():.4f}  p1/5/25/50/75/95/99 {q.round(3)}'
    )


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--sector', choices=SECTORS, help='Generar o revisar solo este sector')
    parser.add_argument('--check', action='store_true', help='Validar en memoria sin escribir archivos')
    args = parser.parse_args()
    regression()
    for key in (args.sector,) if args.sector else SECTORS:
        make(key, args.check)
