"""Daily PostgreSQL dump with a mandatory restore drill. Run under the importer lock."""
import argparse
import hashlib
import json
import os
import re
import secrets
import subprocess
import tempfile
from datetime import UTC, datetime, timedelta
from pathlib import Path


BACKUPS = Path('/var/backups/alerta-sanitaria-db')
DATABASE = 'alerta'
EXEC = ('docker', 'exec', '-i', '--user', 'postgres', 'alerta-sanitaria-db')
STAMP = 'alerta-%Y%m%dT%H%M%S%fZ.dump'
VIEWS = {'current_edition', 'current_readings', 'active_catalog', 'current_reports',
         'current_events', 'current_series_pages', 'current_rivers',
         'current_river_events', 'current_river_samples'}


def pg(command, *args, **kwargs):
    return subprocess.run([*EXEC, command, '-U', 'postgres', *args], check=True, **kwargs)


# Hash every row before sorting. Duplicates count, physical row order does not.
# pg_restore resets a sequence's internal WAL counter, not its application state.
INVENTORY = r"""
SET TIME ZONE 'UTC';
SELECT format($query$
    SELECT json_build_array(%L, count(*), encode(sha256(coalesce(
        string_agg(h, ''::bytea ORDER BY h), ''::bytea)), 'hex'))
    FROM (SELECT sha256(convert_to(row_to_json(r)::text, 'UTF8')) AS h
          FROM (SELECT %s FROM public.%I) AS r) AS hashes
$query$, relname, CASE WHEN relkind = 'S' THEN 'last_value, is_called' ELSE '*' END, relname)
FROM pg_class WHERE relnamespace = 'public'::regnamespace
AND (relkind IN ('r','S','m') OR (relkind = 'v' AND (:all_views OR relname = 'current_readings')))
ORDER BY relname
\gexec
"""


def inventory(database, *, legacy=False):
    result = pg('psql', '-XqAt', '-v', 'ON_ERROR_STOP=1',
                '-v', 'all_views=false' if legacy else 'all_views=true', '-d', database,
                input=INVENTORY.encode(), stdout=subprocess.PIPE)
    rows = {name: [count, digest] for name, count, digest in
            (json.loads(line) for line in result.stdout.splitlines())}
    if len(rows) < 2 or not rows.get('current_readings', [0])[0]:
        raise ValueError('No hay lecturas actuales que respaldar')
    if not legacy and (not VIEWS.issubset(rows) or not rows['current_series_pages'][0]):
        raise ValueError('Faltan vistas de publicación o páginas de mediciones')
    return rows


def manifest(dump):
    return dump.with_suffix('.dump.json')


def verify(dump):
    """Use the original inventory, even when the live database has since changed."""
    data = json.loads(manifest(dump).read_bytes())
    version = data.get('format', 1)
    if version not in (1, 2):
        raise ValueError('Versión de respaldo desconocida')
    with dump.open('rb') as stream:
        if (data['dump'] != dump.name or data['bytes'] != dump.stat().st_size
                or hashlib.file_digest(stream, 'sha256').hexdigest() != data['sha256']):
            raise ValueError('El respaldo no coincide con el manifiesto')
        stream.seek(0)
        scratch = 'alerta_restore_' + secrets.token_hex(12)
        pg('createdb', '-T', 'template0', scratch)
        try:
            pg('pg_restore', '--exit-on-error', '--single-transaction', '-d', scratch, stdin=stream)
            if inventory(scratch, legacy=version == 1) != data['inventory']:
                raise ValueError('La restauración difiere del contenido respaldado')
        finally:
            pg('dropdb', scratch)
    data['current_readings'] = data['inventory']['current_readings'][0]
    data['relations'] = len(data.pop('inventory'))
    return dict(data, restored=True)


def rotate(now):
    cutoff = (now - timedelta(days=14)).strftime(STAMP)
    for path in BACKUPS.glob('alerta-*.dump'):
        if (re.fullmatch(r'alerta-[0-9]{8}T[0-9]{12}Z\.dump', path.name)
                and path.name < cutoff and manifest(path).is_file()):
            path.unlink()
            manifest(path).unlink()


def create():
    now = datetime.now(UTC)
    # Never replace a good archive or prune older copies after a failed drill.
    with tempfile.TemporaryDirectory(dir=BACKUPS) as tmp:
        dump = Path(tmp) / now.strftime(STAMP)
        original = inventory(DATABASE)
        with dump.open('xb') as stream:
            pg('pg_dump', '-Fc', '-d', DATABASE, stdout=stream)
            os.fsync(stream.fileno())
        with dump.open('rb') as stream:
            sha = hashlib.file_digest(stream, 'sha256').hexdigest()
        metadata = dict(format=2, dump=dump.name, created=now.isoformat(), sha256=sha,
                        bytes=dump.stat().st_size, inventory=original)
        with manifest(dump).open('x') as out:
            json.dump(metadata, out, sort_keys=True)
            out.flush()
            os.fsync(out.fileno())
        summary = verify(dump)
        final = BACKUPS / dump.name
        manifest(dump).rename(manifest(final))
        dump.rename(final)
        directory = os.open(BACKUPS, os.O_DIRECTORY)
        try:
            os.fsync(directory)
        finally:
            os.close(directory)
    rotate(now)
    return summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verify', type=Path, metavar='NOMBRE.dump')
    args = parser.parse_args()
    os.umask(0o077)
    BACKUPS.mkdir(mode=0o700, exist_ok=True)
    if BACKUPS.is_symlink() or BACKUPS.stat().st_uid != 0 or BACKUPS.stat().st_mode & 0o077:
        raise PermissionError('Se necesita un directorio privado de root')
    if args.verify:
        dump = BACKUPS / args.verify
        if (dump.parent != BACKUPS or dump.suffix != '.dump'
                or any(not p.is_file() or p.is_symlink() or p.stat().st_uid != 0
                       or p.stat().st_mode & 0o077 for p in (dump, manifest(dump)))):
            raise ValueError('Respaldo inválido')
        summary = verify(dump)
    else:
        summary = create()
    print(json.dumps(summary, sort_keys=True))


if __name__ == '__main__':
    main()
