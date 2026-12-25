"""Cola privada de originales. No forma parte de la carpeta publicada o del snapshot."""
import hashlib
import json
import os
import tempfile
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import urldefrag, urlsplit

MAX_BYTES = 96 * 1024 * 1024


def retain(folder: Path, url: str, raw: bytes, kind: str, *, rivers=(), origin='consulta', at=None):
    """Una entrega atómica por observación. Nunca se guarda una cabecera HTTP ni una cookie."""
    url = urldefrag(url).url
    parts = urlsplit(url)
    if (not 0 < len(raw) <= MAX_BYTES or parts.scheme != 'https' or not parts.hostname
            or parts.username is not None or len(url) > 1600):
        raise ValueError('Origen o tamaño no admitido')
    record = dict(url=url, kind=kind, rivers=sorted(set(rivers)), origin=origin,
                  observed=at or datetime.now(UTC).isoformat(timespec='microseconds'),
                  sha256=hashlib.sha256(raw).hexdigest(), size=len(raw))
    header = json.dumps(record, sort_keys=True, separators=(',', ':')).encode() + b'\n'
    if len(header) > 8192:
        raise ValueError('Referencia demasiado extensa')
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    name = hashlib.sha256(header).hexdigest() + '.capture'
    with tempfile.NamedTemporaryFile(dir=folder, delete=False) as out:
        tmp = Path(out.name)
        try:
            out.write(header)
            out.write(raw)
            out.flush()
            os.fsync(out.fileno())
            os.replace(tmp, folder / name)
        finally:
            tmp.unlink(missing_ok=True)
    return record


def snifa_reader(folder, download):
    def read(document=None):
        raw = download(document)
        kind = 'indice' if document is None else 'pdf' if document.startswith('20713') else 'zip'
        path = 'General/Descargar/' + document if document else 'MedidaProvisional/Ficha/536'
        retain(folder, 'https://snifa.sma.gob.cl/' + path, raw, kind, rivers=['mapocho'])
        return raw
    return read


def retain_review(folder: Path, origin, content, *, at=None):
    """La revisión interna carece de URL pública. Nunca puede activar una publicación."""
    if origin not in ('edicion-local', 'monitor', 'cotejo') or not isinstance(content, dict):
        raise ValueError('Revisión no válida')
    body = json.dumps(dict(origin=origin, content=content,
                           observed=at or datetime.now(UTC).isoformat(timespec='microseconds')),
                      ensure_ascii=False, allow_nan=False, separators=(',', ':')).encode()
    if len(body) > 24 * 1024 * 1024:
        raise ValueError('Revisión demasiado extensa')
    key = hashlib.sha256(body).hexdigest()
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=folder, delete=False) as out:
        tmp = Path(out.name)
        try:
            out.write(body)
            out.flush()
            os.fsync(out.fileno())
            os.replace(tmp, folder / (key + '.review'))
        finally:
            tmp.unlink(missing_ok=True)
    return key
