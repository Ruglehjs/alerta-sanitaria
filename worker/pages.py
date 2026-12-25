"""Publish one validated review to Pages. The server never handles public requests."""
import argparse
import fcntl
import hashlib
import json
import logging
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, build_opener

from worker import edition
from worker.originals import snifa_reader
from worker.refresh import (
    BASE, FILES, PUBLIC, LocalOnly, atomic, check, encode, event, failure, fetch, run, save, to_csv, validate,
)

PROJECT = 'alerta-sanitaria'
SITE = 'https://alerta-sanitaria.pages.dev'
ORIGIN = build_opener(LocalOnly)


def checked(directory):
    raw = (directory / FILES[0]).read_bytes()
    snap = json.loads(raw)
    validate(snap)
    revision = json.loads((directory / FILES[2]).read_bytes())
    check(hashlib.sha256(raw).hexdigest() == revision['version'], 'corrupt snapshot')
    check(encode(snap) == raw, 'unexpected format')
    check((directory / FILES[1]).read_bytes() == to_csv(snap), 'inconsistent CSV')
    stamp = datetime.fromisoformat(revision['checkedAt'])
    check(stamp <= datetime.now(timezone.utc), 'invalid revision time')
    return snap, revision


def probe_file(receipt):
    probe = receipt['probe']
    check(re.fullmatch(r'series/[a-f0-9]{64}\.json', probe), 'invalid probe')
    return probe


def verify(dist):
    files = ['data/revision.json', 'data/snapshot.json', 'data/mediciones.csv', 'api/revisar', 'index.html']
    if (dist / 'despliegue.json').exists():
        files.append('despliegue.json')
    if (dist / 'series/edicion.json').exists():
        files.extend(['series/edicion.json', 'mediciones', 'rios'])
        files.append(probe_file(json.loads((dist / 'series/edicion.json').read_bytes())))
    for name in files:
        expected = (dist / (name + '.html' if name in ('mediciones', 'rios') else name)).read_bytes()
        url = SITE + '/' + ('' if name == 'index.html' else name)
        request = Request(url, headers={
            'User-Agent': 'AlertaSanitaria/1.0 (+https://alertasanitaria.cl/)',
            'Accept-Encoding': 'identity', 'Cache-Control': 'no-cache',
        })
        with ORIGIN.open(request, timeout=30) as response:
            check(response.status == 200 and response.read(len(expected) + 1) == expected, name)


def render(data, stage, sha, revision):
    path = stage / 'edition.json'
    candidate = edition.prepare(sha, revision, path)
    # Only Wrangler inherits the publisher's credentials. Keep the database
    # response outside dist and remove it before preparing the upload.
    env = {key: os.environ[key] for key in ('PATH', 'LANG', 'LC_ALL', 'TZ') if key in os.environ}
    env.update(HOME=str(stage), NODE_ENV='production', ALERTA_COMMIT=sha,
               ALERTA_DATA=str(data), ALERTA_WORK=str(stage), ALERTA_POSTGRES=str(path))
    for command in (['node', 'scripts/pages.mjs'], ['node', '--test', 'tests/pages.mjs']):
        subprocess.run(command, cwd=BASE, env=env, stdin=subprocess.DEVNULL, check=True, timeout=150)
    path.unlink()
    dist = stage / 'dist'
    check(not dist.is_symlink() and (dist / '_routes.json').is_file(), 'invalid Pages directory')
    check(checked(dist / 'data')[1] == revision, 'stale build')
    check('https://alertasanitaria.cl/' in (dist / 'index.html').read_text(), 'canonical domain')
    receipt = json.loads((dist / 'series/edicion.json').read_bytes())
    check(receipt['edition'] == candidate and receipt['commit'] == sha
          and receipt['version'] == revision['version'] and receipt['engine'] == 'postgresql'
          and receipt['checkedAt'] == revision['checkedAt'],
          'unverified database publication')
    probe = dist / probe_file(receipt)
    check(hashlib.sha256(probe.read_bytes()).hexdigest() == probe.stem, 'inconsistent page')
    atomic(dist / 'despliegue.json', encode({'sha': sha}))
    return candidate


def upload(stage, sha):
    dist = stage / 'dist'
    command = ['wrangler', 'pages', 'deploy', 'dist', '--project-name', PROJECT,
               '--branch', 'main', '--commit-hash', sha]
    subprocess.run(command, cwd=stage, check=True, timeout=300)
    # A POP may still return the preceding deployment briefly after upload.
    for delay in (0, 4, 12, 30, 60):
        time.sleep(delay)
        try:
            verify(dist)
            break
        except (OSError, ValueError):
            if delay == 60:
                raise


def activate(stage, work, state, revision):
    # The caller holds the publication lock. Keep the previous files on the
    # same filesystem, outside the staging directory in case recovery fails.
    previous = Path(tempfile.mkdtemp(dir=work, prefix='verified-'))
    installed = []
    try:
        for name in ('wrangler.json', 'dist'):
            target = work / name
            if target.exists():
                target.replace(previous / name)
            (stage / name).replace(target)
            installed.append(name)
        atomic(state / 'published.json', encode(revision))
    except BaseException:
        for name in reversed(installed):
            (work / name).replace(stage / name)
        for name in ('wrangler.json', 'dist'):
            if (previous / name).exists():
                (previous / name).replace(work / name)
        previous.rmdir()
        raise
    shutil.rmtree(previous, ignore_errors=True)


def publish(data, work, state):
    _, revision = checked(data)
    config = json.loads((BASE / 'cloudflare/wrangler.json').read_text())
    check(config['name'] == PROJECT and config['pages_build_output_dir'] == './dist', 'project mismatch')
    sha = os.getenv('ALERTA_COMMIT', '')
    work.mkdir(exist_ok=True, parents=True)
    dist = work / 'dist'
    settings = work / 'wrangler.json'
    check(not work.is_symlink() and not settings.is_symlink()
          and (not settings.exists() or settings.is_file())
          and not dist.is_symlink() and (not dist.exists() or (dist / '_routes.json').is_file()),
          'unexpected Pages output directory')
    with tempfile.TemporaryDirectory(dir=work, prefix='pending-', ignore_cleanup_errors=True) as tmp:
        stage = Path(tmp)
        candidate = render(data, stage, sha, revision)
        output_config = stage / 'wrangler.json'
        check(not output_config.is_symlink() and json.loads(output_config.read_text()) == config,
              'project config changed')
        upload(stage, sha)
        activate(stage, work, state, revision)
    event('pages_verified', sha=sha, edition=candidate, **revision)
    try:
        edition.confirm(sha, revision, candidate)
        event('database_confirmed', sha=sha, edition=candidate)
    except Exception as error:
        # The upload is already live. Allow promote() to advance the symlink.
        # The existing independent six-hour mirror repeats this verification.
        failure('database_confirmation_pending', error)


def cycle(home, *, existing=False):
    state = home / 'state'
    data = state / 'data'
    data.mkdir(exist_ok=True, parents=True)
    with (state / 'lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        if not any((data / f).exists() for f in FILES):
            check(not existing, 'refusing to replace live data with a repository snapshot')
            snap, revision = checked(PUBLIC)
            save(snap, data, state, revision['checkedAt'])
        if not existing:
            run(data, state, get=snifa_reader(state / "originales", fetch))
        publish(data, home / 'site', state)


if __name__ == '__main__':
    logging.disable(logging.CRITICAL)
    parser = argparse.ArgumentParser()
    parser.add_argument('--existing', action='store_true', help='Publish a code update without changing review time')
    args = parser.parse_args()
    try:
        check(os.environ.get('ALERTA_PAGES_PROJECT') == PROJECT, 'explicit target required')
        cycle(Path.home(), existing=args.existing)
    except Exception as error:
        failure('pages_failed', error)
        sys.exit(1)
