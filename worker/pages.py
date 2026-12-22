"""Publish one validated review to Pages. The server never handles public requests."""
import argparse
import fcntl
import hashlib
import json
import logging
import os
import re
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, build_opener

from worker.refresh import (
    BASE, FILES, PUBLIC, LocalOnly, atomic, check, encode, event, run, save, to_csv, validate,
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


def verify(dist):
    files = ['data/revision.json', 'data/snapshot.json', 'data/mediciones.csv', 'api/revisar', 'index.html']
    if (dist / 'despliegue.json').exists():
        files.append('despliegue.json')
    for name in files:
        expected = (dist / name).read_bytes()
        url = SITE + '/' + ('' if name == 'index.html' else name)
        request = Request(url, headers={
            'User-Agent': 'AlertaSanitaria/1.0 (+https://alertasanitaria.cl/)',
            'Accept-Encoding': 'identity', 'Cache-Control': 'no-cache',
        })
        with ORIGIN.open(request, timeout=30) as response:
            check(response.status == 200 and response.read(len(expected) + 1) == expected, name)


def publish(data, work, state):
    _, revision = checked(data)
    config = json.loads((BASE / 'cloudflare/wrangler.json').read_text())
    check(config['name'] == PROJECT and config['pages_build_output_dir'] == './dist', 'project mismatch')
    env = dict(os.environ, ALERTA_DATA=str(data), ALERTA_WORK=str(work), NODE_ENV='production')
    for command in (['node', 'scripts/pages.mjs'], ['node', '--test', 'tests/pages.mjs']):
        subprocess.run(command, cwd=BASE, env=env, check=True, timeout=150)
    dist = work / 'dist'
    check(checked(dist / 'data')[1] == revision, 'stale build')
    check('https://alertasanitaria.cl/' in (dist / 'index.html').read_text(), 'canonical domain')
    command = ['wrangler', 'pages', 'deploy', 'dist', '--project-name', PROJECT, '--branch', 'main']
    sha = os.getenv('ALERTA_COMMIT')
    if sha:
        check(re.fullmatch('[a-f0-9]{40}', sha), 'invalid commit')
        atomic(dist / 'despliegue.json', encode({'sha': sha}))
        command.extend(['--commit-hash', sha])
    subprocess.run(command, cwd=work, env=env, check=True, timeout=300)
    # A POP may still return the preceding deployment briefly after upload.
    for delay in (0, 4, 12, 30, 60):
        time.sleep(delay)
        try:
            verify(dist)
            break
        except (OSError, ValueError):
            if delay == 60:
                raise
    atomic(state / 'published.json', encode(revision))
    event('pages_verified', sha=sha, **revision)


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
            run(data, state)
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
        frame = sys.exc_info()[2]
        while frame.tb_next:
            frame = frame.tb_next
        event('pages_failed', kind=type(error).__name__, stage=frame.tb_frame.f_code.co_name, line=frame.tb_lineno)
        sys.exit(1)
