"""Exporta los fotogramas de respaldo para la web. Solo se muestra el activo."""

import argparse
import json
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from capas import convert, ROOT, DEST

parser = argparse.ArgumentParser()
parser.add_argument('origen', type=Path, help='Carpeta de fotogramas de Blender')
base = parser.parse_args().origen
folder = DEST / 'vistas'
folder.mkdir(exist_ok=True)


def export(name):
    convert(base / (name + '.png'), folder / (name + '.webp'), quality=85 if name == 'bronces' else 78)


with ThreadPoolExecutor(max_workers=3) as pool:
    list(pool.map(export, json.loads((ROOT / 'src' / 'recorrido' / 'encuadres.json').read_text())))
