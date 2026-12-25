"""Recupera los insumos verificados de una edición local en una carpeta nueva."""
import argparse
import base64
import hashlib
import json
import os
import re
import subprocess
from pathlib import Path

if __package__:
    from . import archive
else:
    import sys
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import archive

# Formatos que genera review.py. El contenido de terceros se guarda sin ejecutarlo.
FILE = re.compile(r"(?:catalog\.json|(?:src|docs|deploy/editorial|public/data)"
                  r"(?:/[A-Za-z0-9_-]+)+\.(?:json|csv|md|tsx?))")
PHOTO = re.compile(r"public/photos/[A-Za-z0-9_-]+\.(?:jpg|webp|png)")


def decode(content):
    files, photos = content["files"], content["photos"]
    checksums = content["sha256"]
    if (not re.fullmatch("[a-f0-9]{40}", content["base"]) or not files
            or set(files) & set(photos) or set(files) | set(photos) != set(checksums)):
        raise ValueError("Inventario inconsistente")
    restored = {}
    for name, checksum in checksums.items():
        if name in photos and PHOTO.fullmatch(name):
            data = base64.b64decode(photos[name], validate=True)
        elif name in files and FILE.fullmatch(name):
            data = files[name].encode("utf-8")
        else:
            raise ValueError("Ruta inesperada")
        if hashlib.sha256(data).hexdigest() != checksum:
            raise ValueError("La huella del archivo no coincide")
        restored[name] = data
    return restored


def restore(key, folder):
    if not archive.HASH.fullmatch(key):
        raise ValueError("Huella no válida")
    sql = ("SELECT replace(encode(convert_to(body,'UTF8'),'base64'),chr(10),'') "
           f"FROM private_reviews WHERE origin='edicion-local' AND sha256='{key}'")
    result = subprocess.run([*archive.PSQL, '-c', sql], check=True, capture_output=True, timeout=120)
    raw = base64.b64decode(result.stdout.strip(), validate=True)
    if not raw or hashlib.sha256(raw).hexdigest() != key:
        raise ValueError("No se encontró una edición íntegra")
    content = json.loads(raw)["content"]
    restored = decode(content)
    folder.mkdir(mode=0o700)
    for name, data in restored.items():
        path = folder / name
        path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        with path.open("xb") as f:
            f.write(data)
    return {"base": content["base"], "archivos": len(restored), "sha256": key}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sha256")
    parser.add_argument("folder", type=Path)
    args = parser.parse_args()
    os.umask(0o077)
    print(json.dumps(restore(args.sha256, args.folder)))
