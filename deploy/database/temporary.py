"""Rebuild the public edition on a private Unix socket, without the Linux archive."""
import os
import subprocess
import tempfile
from contextlib import contextmanager
from pathlib import Path

from . import collect, mirror, query


@contextmanager
def cluster():
    if os.geteuid() == 0:
        raise ValueError('Ejecuta la preparación con tu usuario normal')
    # Keep the socket name short on macOS. Never inherit PGHOST, PGDATA, etc.
    with tempfile.TemporaryDirectory(prefix='alerta-pg-', dir='/tmp') as folder:
        home = Path(folder)
        env = {'PATH': os.environ['PATH'], 'HOME': folder, 'LC_ALL': 'C'}
        db = home / 'pgdata'
        subprocess.run(['initdb', '-D', db, '-N', '--no-locale', '-E', 'UTF8',
                        '--auth-local=peer', '--auth-host=reject'], check=True,
                       env=env, stdout=subprocess.DEVNULL, timeout=60)
        with (db / 'postgresql.conf').open('a') as out:
            out.write(f"\nlisten_addresses = ''\nunix_socket_directories = '{home}'\n")
        ctl = ['pg_ctl', '-D', db, '-w', '-t', '30']
        subprocess.run([*ctl, '-l', home / 'log', 'start'], env=env,
                       check=True, stdout=subprocess.DEVNULL)
        try:
            psql = ['psql', '-XqAtw', '-v', 'ON_ERROR_STOP=1', '-h', folder, '-d']
            subprocess.run([*psql, 'postgres'], input=b'CREATE DATABASE alerta;', env=env,
                           check=True, timeout=30)
            for name in ('permissions.sql', 'schema.sql', '002_publication.sql',
                         '003_evidence.sql', '004_review.sql', '005_rivers.sql'):
                subprocess.run([*psql, 'alerta'], input=(mirror.ROOT / name).read_bytes(),
                               env=env, check=True, timeout=90)
            yield home, env
        finally:
            subprocess.run([*ctl, '-m', 'fast', 'stop'], env=env,
                           check=True, stdout=subprocess.DEVNULL)


def prepare(app, data, sha, revision, path):
    catalog = subprocess.check_output(['node', 'scripts/export-database.mjs', '--editorial',
                                       data / 'snapshot.json'], cwd=app, timeout=60).decode().strip()
    source = dict(commit=sha, revision=revision, catalog=catalog, history={},
                  files=collect.source_files(app, data))
    package = mirror.prepare(source)
    with cluster() as (home, env):
        sql = mirror.transaction(package, preview=mirror.READBACK + query.PAGES)
        result = subprocess.check_output(['psql', '-XqAtw', '-v', 'ON_ERROR_STOP=1',
                                          '-h', home, '-d', 'alerta'], input=sql,
                                         env=env, timeout=150)
        path.write_bytes(query.validate(source, package, result))
    return package['edition']
