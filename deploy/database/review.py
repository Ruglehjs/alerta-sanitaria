"""Crear una copia privada del catálogo y de los datos de una revisión local."""
import argparse
import base64
import hashlib
import json
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
if not __package__:
    sys.path.insert(0, str(REPO))
from worker.originals import retain_review


def package(catalog, base):
    if not re.fullmatch('[a-f0-9]{40}', base):
        raise ValueError('Se requiere la versión de origen')
    # Solo insumos editoriales y datos públicos. Nada de la configuración del equipo.
    files = {}
    for name in ('src/rios', 'src/explorer/data', 'public/data'):
        for source in sorted((REPO / name).rglob('*.json')):
            if source.is_symlink() or not source.is_file():
                raise ValueError('Archivo inesperado')
            raw = source.read_bytes()
            json.loads(raw)
            files[source.relative_to(REPO).as_posix()] = raw.decode()
    for name in ('public/data/mediciones.csv', 'src/reports.ts', 'src/events.ts', 'src/sources.ts',
                 'src/portraits.tsx', 'src/riverPhotos.json', 'deploy/editorial/sources.json',
                 'docs/rios.md', 'docs/fuentes.md', 'docs/mediciones-rios.md', 'docs/investigacion-rios.md',
                 'docs/referencias-riego.md', 'docs/retratos.md', 'src/rios/measurements.ts',
                 'src/data.ts', 'src/irrigation.ts', 'src/explorer/catalog.ts',
                 'src/explorer/verdict.ts', 'src/explorer/model.ts'):
        files[name] = (REPO / name).read_bytes().decode()
    raw = Path(catalog).read_text()
    if set(json.loads(raw)) != {'events', 'reports', 'studies'}:
        raise ValueError('Catálogo inesperado')
    files['catalog.json'] = raw
    manifest = {name: hashlib.sha256(body.encode()).hexdigest() for name, body in files.items()}
    photos = {}
    for path in sorted((REPO / 'public/photos').iterdir()):
        if path.suffix not in {'.jpg', '.webp', '.png'}:
            continue
        if path.is_symlink() or not path.is_file():
            raise ValueError('Fotografía inesperada')
        name = path.relative_to(REPO).as_posix()
        picture = path.read_bytes()
        photos[name] = base64.b64encode(picture).decode('ascii')
        manifest[name] = hashlib.sha256(picture).hexdigest()
    return dict(base=base, files=files, photos=photos, sha256=manifest)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('catalog', type=Path)
    parser.add_argument('base')
    parser.add_argument('queue', type=Path)
    args = parser.parse_args()
    print(retain_review(args.queue, 'edicion-local', package(args.catalog, args.base)))
