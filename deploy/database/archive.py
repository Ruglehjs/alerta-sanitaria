"""Consume copias de los recolectores sin red. No interpreta ni ejecuta los adjuntos."""
import argparse
import base64
import hashlib
import json
import os
import re
import stat
import subprocess
import tempfile
from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import urlsplit


PSQL = ('docker', 'exec', '-i', '--user', 'postgres', 'alerta-sanitaria-db',
        'psql', '-XqAt', '-v', 'ON_ERROR_STOP=1', '-d', 'alerta')
QUEUES = (Path('/var/lib/alerta-sanitaria/state/originales'),
          Path('/var/lib/private/alerta-sanitaria-editorial/originales'))
CHUNK = 512 * 1024
MAX_BYTES = 96 * 1024 * 1024
HASH = re.compile('[0-9a-f]{64}')
START = b"""BEGIN;
SET LOCAL statement_timeout = '120s';
CREATE TEMP TABLE metadata(payload text) ON COMMIT DROP;
COPY metadata FROM STDIN;
"""
CHUNKS = b"""\\.
CREATE TEMP TABLE incoming(part int, encoded text) ON COMMIT DROP;
COPY incoming FROM STDIN;
"""
FINISH = b"""\\.
DO $archive$
DECLARE
    m jsonb := (SELECT convert_from(decode(payload,'base64'),'UTF8')::jsonb FROM metadata);
    h text := m->>'sha256';
    n integer := (m->>'size')::integer;
BEGIN
    INSERT INTO source_files(sha256, size_bytes) VALUES (h,n) ON CONFLICT DO NOTHING;
    IF FOUND THEN
        INSERT INTO source_chunks
            SELECT h, part, bytes, sha256(bytes)
            FROM (SELECT part, decode(encoded,'base64') AS bytes FROM incoming) AS upload;
    END IF;
    IF NOT EXISTS (SELECT FROM source_files WHERE sha256=h AND size_bytes=n)
       OR (SELECT sum(octet_length(body)) FROM source_chunks WHERE sha256=h) IS DISTINCT FROM n::bigint
       OR (SELECT array_agg(checksum ORDER BY part) FROM source_chunks WHERE sha256=h)
           IS DISTINCT FROM (SELECT array_agg(sha256(decode(encoded,'base64')) ORDER BY part) FROM incoming)
    THEN RAISE EXCEPTION 'El original no coincide con los bloques guardados'; END IF;
    INSERT INTO source_captures
        SELECT m->>'capture', m->>'url', (m->>'observed')::timestamptz, m->>'kind',
               ARRAY(SELECT jsonb_array_elements_text(m->'rivers')), m->>'origin', h
        ON CONFLICT (capture) DO NOTHING;
END;
$archive$;
COMMIT;
"""


def require(ok, message):
    if not ok:
        raise ValueError(message)


def packet(stream, name, output):
    """Valida el archivo completo antes de abrir psql. Solo se transmite COPY en base64."""
    header = stream.readline(8193)
    capture = hashlib.sha256(header).hexdigest()
    require(len(header) <= 8192 and name == capture + '.capture', 'Cabecera alterada')
    m = json.loads(header)
    require(set(m) == {'url', 'sha256', 'observed', 'size', 'kind', 'rivers', 'origin'},
            'Campos desconocidos')
    url = urlsplit(m['url'])
    require(url.scheme == 'https' and url.hostname and not url.fragment and url.username is None
            and len(m['url']) <= 1600 and not re.search(r'[\x00-\x20]', m['url']), 'URL inválida')
    require(type(m['size']) is int and 0 < m['size'] <= MAX_BYTES and HASH.fullmatch(m['sha256']),
            'Tamaño o huella inválida')
    require(isinstance(m['rivers'], list) and len(m['rivers']) <= 100
            and all(re.fullmatch('[a-z][a-z0-9-]{0,59}', s) for s in m['rivers']), 'Río inválido')
    observed = datetime.fromisoformat(m['observed'])
    require(observed.tzinfo is not None and observed <= datetime.now(UTC), 'Hora de captura inválida')
    output.write(START)
    output.write(base64.b64encode(json.dumps(dict(m, capture=capture)).encode()) + b'\n')
    output.write(CHUNKS)
    digest = hashlib.sha256()
    remaining = m['size']
    part = 0
    while remaining:
        block = stream.read(min(CHUNK, remaining))
        require(len(block) == min(CHUNK, remaining), 'Archivo incompleto')
        digest.update(block)
        remaining -= len(block)
        output.write(str(part).encode() + b'\t' + base64.b64encode(block) + b'\n')
        part += 1
    require(not stream.read(1) and digest.hexdigest() == m['sha256'], 'Original alterado')
    output.write(FINISH)
    output.seek(0)
    return m


def review_packet(source, name, output):
    raw = source.read(24 * 1024 * 1024 + 1)
    key = hashlib.sha256(raw).hexdigest()
    require(len(raw) <= 24 * 1024 * 1024 and name == key + '.review', 'Revisión alterada')
    data = json.loads(raw)
    require(isinstance(data, dict) and set(data) == {'origin', 'observed', 'content'}
            and data['origin'] in ('edicion-local', 'monitor', 'cotejo')
            and isinstance(data['content'], dict), 'Revisión inválida')
    stamp = datetime.fromisoformat(data['observed'])
    require(stamp.tzinfo is not None and stamp <= datetime.now(UTC), 'Fecha inválida')
    output.write(START)
    output.write(base64.b64encode(raw))
    output.write(br"""
\.
WITH reviewed AS (SELECT convert_from(decode(payload, 'base64'), 'UTF8') AS body FROM metadata)
INSERT INTO private_reviews(sha256, origin, observed_at, body)
SELECT encode(sha256(convert_to(body, 'UTF8')), 'hex'), body::jsonb->>'origin',
       (body::jsonb->>'observed')::timestamptz, body FROM reviewed
ON CONFLICT DO NOTHING;
COMMIT;
""")
    output.seek(0)
    return {'size': len(raw)}


@contextmanager
def open_queue(folder):
    # El recolector no puede indicar una ruta al proceso de administración.
    fd = os.open('/', os.O_RDONLY | os.O_DIRECTORY)
    try:
        for part in folder.absolute().parts[1:]:
            child = os.open(part, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=fd)
            os.close(fd)
            fd = child
        yield fd
    finally:
        os.close(fd)


def consume(folder):
    count = size = failures = 0
    with open_queue(folder) as fd:
        for name in sorted(os.listdir(fd)):
            if not re.fullmatch(r'[0-9a-f]{64}\.(?:capture|review)', name):
                continue
            try:
                flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
                with os.fdopen(os.open(name, flags, dir_fd=fd), 'rb') as source:
                    saved = os.fstat(source.fileno())
                    require(stat.S_ISREG(saved.st_mode) and saved.st_nlink == 1
                            and saved.st_size <= MAX_BYTES + 8192, 'Archivo inesperado')
                    with tempfile.TemporaryFile() as copy:
                        reader = review_packet if name.endswith('.review') else packet
                        m = reader(source, name, copy)
                        subprocess.run(PSQL, stdin=copy, check=True, timeout=180)
                    require(os.path.samestat(saved, os.stat(name, dir_fd=fd, follow_symlinks=False)),
                            'Entrega reemplazada')
                    os.unlink(name, dir_fd=fd)
                    count += 1
                    size += m['size']
            except (OSError, TypeError, ValueError, RecursionError, subprocess.SubprocessError) as exc:
                print(json.dumps({'pendiente': name, 'error': type(exc).__name__}), flush=True)
                failures += 1
    return {'capturas': count, 'bytes': size, 'pendientes': failures}


def recover(key, dest):
    """Reconstruye bytes binarios sin concatenar ZIP completos en la memoria del servidor."""
    require(HASH.fullmatch(key), 'Huella no válida')
    query = ("SELECT replace(encode(body,'base64'),chr(10),'') FROM source_chunks "
             f"WHERE sha256='{key}' ORDER BY part")
    digest = hashlib.sha256()
    with subprocess.Popen([*PSQL, '-c', query], stdout=subprocess.PIPE, stdin=subprocess.DEVNULL) as proc:
        for line in proc.stdout:
            chunk = base64.b64decode(line.rstrip(), validate=True)
            dest.write(chunk)
            digest.update(chunk)
        require(proc.wait() == 0 and dest.tell() and digest.hexdigest() == key,
                'No existe una copia íntegra de ese archivo')
    return dest.tell()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--consume', type=Path)
    mode.add_argument('--export', dest='key', metavar='SHA256')
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    os.umask(0o077)
    if args.key:
        if not args.output:
            parser.error('Se necesita --output para recuperar un archivo')
        with tempfile.NamedTemporaryFile(dir=args.output.parent) as tmp:
            size = recover(args.key, tmp)
            tmp.flush()
            os.fsync(tmp.fileno())
            os.link(tmp.name, args.output)  # No sobrescribe ni sigue un destino existente.
        print(json.dumps({'bytes': size, 'sha256': args.key}))
        return
    failed = False
    for folder in ([args.consume] if args.consume else QUEUES):
        if args.consume is None and not folder.exists():
            continue
        result = consume(folder)
        print(json.dumps(result))
        failed |= bool(result['pendientes'])
    if failed:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
