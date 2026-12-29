"""Prepara las capas locales del recorrido a partir de rasters públicos.

El primer y el último nodo de la cuadrícula definen sus límites. Las elevaciones
del modelo de superficie están en metros sobre el geoide EGM2008.
"""
import argparse
import json
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image

from satelite import reflectance

ROOT = Path(__file__).resolve().parents[2]
DEST = ROOT / 'public' / 'territorio'
BOUNDS = (-70.63, -33.49, -70.11, -33.01)
SCENES = [
    ('cordillera', BOUNDS, 816, 912, 78),
    ('bronces', (-70.384, -33.220, -70.217, -33.087), 1568, 1472, 86),
    ('francisco', (-70.422, -33.368, -70.285, -33.196), 1280, 1920, 85),
    ('mapocho', (-70.530, -33.426, -70.345, -33.317), 1728, 1216, 87),
]


def convert(source, dest, lossless=False, quality=85):
    settings = ['-lossless', '-exact', '-z', '8'] if lossless else ['-q', str(quality), '-sharp_yuv', '-m', '6']
    subprocess.run(['cwebp', '-quiet', *settings, str(source), '-o', str(dest)], check=True)
    print(dest.name, dest.stat().st_size, flush=True)


def geometry(heights, work, name):
    # R y G forman una cota métrica de 16 bits (sin pérdida ni canal alfa).
    # El visor decodifica cada cota antes de interpolar la superficie.
    grid = np.clip(np.rint(heights + 512), 0, 65535).astype(np.uint16)
    encoded = np.zeros((*grid.shape, 3), dtype=np.uint8)
    encoded[:, :, 0] = grid >> 8
    encoded[:, :, 1] = grid & 255
    path = work / (name + '.png')
    Image.fromarray(encoded).save(path)
    output = DEST / (name + '.webp')
    convert(path, output, lossless=True)
    if not np.array_equal(np.array(Image.open(output)), encoded):
        raise ValueError('Se alteraron cotas durante la compresión')


def cordillera(folder):
    work = folder / 'capas'
    work.mkdir(exist_ok=True)
    DEST.mkdir(exist_ok=True)
    dem = folder / 'relieve'
    info = json.loads((dem / 'relieve.json').read_text())
    z = np.fromfile(dem / 'relieve.f32', dtype='<f4').reshape(info['height'], info['width'])
    w, s, e, n = BOUNDS
    x0, y0 = round((w-info['west'])/info['step']), round((info['north']-n)/info['step'])
    x1, y1 = round((e-info['west'])/info['step']), round((info['north']-s)/info['step'])
    crop = z[y0:y1+1, x0:x1+1]
    np.save(work / 'dem.npy', crop)
    geometry(crop[::6, ::6], work, 'panorama')
    tiles = []
    for name, bbox, width, height, quality in SCENES:
        tile = {'id': name, 'bounds': bbox}
        if name != 'cordillera':
            # El detalle de altura lleva un margen alrededor de cada fotografía.
            # Expresar sus límites como nodos enteros evita desplazar el registro.
            offset_x = round((bbox[0]-w)/info['step']) - 24
            offset_y = round((n-bbox[3])/info['step']) - 24
            end_x = round((bbox[2]-w)/info['step']) + 24
            end_y = round((n-bbox[1])/info['step']) + 24
            patch = crop[offset_y:end_y+1, offset_x:end_x+1]
            geometry(patch, work, name + '-altitud')
            tile['origin'] = [offset_x, offset_y]
        tiles.append(tile)
        data = reflectance(folder / 'imagen', bbox, width, height)
        target = work / (name+'.png')
        Image.fromarray(data).save(target)
        convert(target, DEST / (name+'.webp'), quality=quality)
    meta = {
        'bounds': BOUNDS, 'width': crop.shape[1], 'height': crop.shape[0],
        'heightMap': 'panorama', 'tiles': tiles,
        'date': '2026-11-28',
        'source': 'https://earth-search.aws.element84.com/v1/collections/sentinel-2-c1-l2a/items/S2C_T19HCD_20261128T144108_L2A'
    }
    (DEST / 'mapocho.json').write_text(json.dumps(meta, indent=2) + '\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('folder', type=Path)
    parser.add_argument('--blender', action='store_true', help='Textura para Blender, fuera de public')
    args = parser.parse_args()
    if args.blender:
        rgb = reflectance(args.folder / 'imagen', BOUNDS, 4832, 5328)
        Image.fromarray(rgb).save(args.folder / 'capas' / 'sentinel.png')
    else:
        cordillera(args.folder)
