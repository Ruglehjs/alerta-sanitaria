"""Publish one validated review to Pages. The server never handles public requests."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import fcntl
import hashlib
import json
import logging
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, build_opener

from worker import deis, edition, refresh
from worker.originals import snifa_reader
from worker.refresh import (
    BASE, FILES, PUBLIC, LocalOnly, atomic, check, encode, event, failure, fetch, run, save, to_csv, validate,
)

PROJECT = 'alerta-sanitaria'
SITE = 'https://alerta-sanitaria.pages.dev'
DOMAIN = 'https://alertasanitaria.cl'
HTML_CHECKS = ('index.html', 'mediciones', 'rios')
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


def public_file(site, name, limit):
    request = Request(site + '/' + name, headers={
        'User-Agent': 'AlertaSanitaria/1.0 (+https://alertasanitaria.cl/)',
        'Accept-Encoding': 'identity', 'Cache-Control': 'no-cache',
    })
    with ORIGIN.open(request, timeout=30) as response:
        body = response.read(limit + 1)
        check(response.status == 200 and 0 < len(body) <= limit, name or 'index.html')
        return body


def live_cut(directory, site=SITE):
    """A code release must start from the verified public cut, never the Git fixture."""
    receipt = json.loads(public_file(site, 'series/edicion.json', 16384))
    for name in FILES:
        (directory / name).write_bytes(public_file(site, 'data/' + name, 12 * 1024 * 1024))
    snapshot, revision = checked(directory)
    deployed = json.loads(public_file(site, 'despliegue.json', 1024))
    check(receipt['engine'] == 'postgresql' and re.fullmatch('[0-9a-f]{64}', receipt['edition'])
          and re.fullmatch('[0-9a-f]{40}', receipt['commit']) and deployed == {'sha': receipt['commit']}
          and all(receipt[k] == revision[k] for k in ('version', 'checkedAt')), 'mixed live release')
    check(receipt == json.loads(public_file(site, 'series/edicion.json', 16384)),
          'La edición cambió durante la descarga')
    return receipt, snapshot


def check_promotion(live, old, sha, snapshot, revision, expected=None):
    if expected is not None:
        check(live == expected, 'La publicación cambió durante la preparación')
    before = datetime.fromisoformat(live['checkedAt'])
    after = datetime.fromisoformat(revision['checkedAt'])
    check(after >= before and (after != before or live['version'] == revision['version']),
          'La edición pública tiene una revisión posterior o distinta')
    # A later clock alone cannot prove that a recovered server has caught up.
    previous = {b['day']: (b['document'], b.get('letter')) for b in old['batches']}
    candidate = {b['day']: (b['document'], b.get('letter')) for b in snapshot['batches']}
    check(previous.items() <= candidate.items(), 'Faltan anexos publicados o cambiaron de identificador')
    if expected is not None or live['commit'] != sha:
        from deploy import autodeploy
        check(autodeploy.heads()[autodeploy.MAIN] == sha, 'Otro commit está activo en main')


def resume(data, state):
    """Linux can recover an existing review without dating it as a new poll."""
    local, revision = checked(data)
    with tempfile.TemporaryDirectory() as tmp:
        live, public = live_cut(Path(tmp))
    if datetime.fromisoformat(live['checkedAt']) <= datetime.fromisoformat(revision['checkedAt']):
        return
    if live['version'] != revision['version']:
        # Never import measurements from a website into the primary archive.
        # Rebuild them from the original annexes and require an exact match.
        get = snifa_reader(state / 'originales', fetch)
        restored = refresh.update(local, refresh.discover(get()), get, full=True)
        check(restored == public, 'La SMA no reproduce la edición publicada durante la contingencia')
        save(local, data, state, revision['checkedAt'])
        local = restored
    save(local, data, state, live['checkedAt'])
    event('review_restored', commit=live['commit'], version=live['version'], checkedAt=live['checkedAt'])


def matches_public(site, name, expected, received):
    if received == expected:
        return True
    if site != DOMAIN or name not in HTML_CHECKS:
        return False
    # Cloudflare Web Analytics inserts one script immediately before </body>
    # on the custom domain. Compare every other byte, including the data and
    # scripts rendered by the application. Reject any other insertion.
    start = expected.rfind(b'</body>')
    end = start + len(received) - len(expected)
    if start < 0 or end <= start or received[:start] + received[end:] != expected:
        return False
    return re.fullmatch(
        br'<script type="module" src="https://static\.cloudflareinsights\.com/beacon\.min\.js/v[0-9a-f]{32,64}" '
        br"""integrity="sha512-[A-Za-z0-9+/]{86}==" data-cf-beacon='"""
        br"""\{"version":"\d+\.\d+\.\d+","token":"[a-f0-9]{32}","r":1,"spa":2\}' """
        br'crossorigin="anonymous"></script>\n',
        received[start:end],
    ) is not None


def verify(dist, site=SITE):
    files = ['data/revision.json', 'data/snapshot.json', 'data/mediciones.csv', 'api/revisar', 'index.html']
    if (dist / 'despliegue.json').exists():
        files.append('despliegue.json')
    if (dist / 'series/edicion.json').exists():
        files.extend(['series/edicion.json', 'mediciones', 'rios'])
        files.append(probe_file(json.loads((dist / 'series/edicion.json').read_bytes())))

    def verify_file(name):
        expected = (dist / (name + '.html' if name in ('mediciones', 'rios') else name)).read_bytes()
        path = '' if name == 'index.html' else name
        allowance = 1024 if site == DOMAIN and name in HTML_CHECKS else 0
        received = public_file(site, path, len(expected) + allowance)
        check(matches_public(site, name, expected, received), name)

    # Primero confirmar el corte. Si sigue en caché, no pedir todos los archivos.
    verify_file(files[0])
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(verify_file, files[1:]))


def render(data, stage, sha, revision, *, prepare=None):
    path = stage / 'edition.json'
    candidate = (prepare or edition.prepare)(sha, revision, path)
    # Only Wrangler inherits the publisher's credentials. Keep the database
    # response outside dist and remove it before preparing the upload.
    env = {key: os.environ[key] for key in ('PATH', 'LANG', 'LC_ALL', 'TZ') if key in os.environ}
    env.update(HOME=str(stage), NODE_ENV='production', ALERTA_COMMIT=sha,
               ALERTA_DATA=str(data), ALERTA_WORK=str(stage), ALERTA_POSTGRES=str(path))
    report = deis.previous(data.parent)
    if report:
        env['ALERTA_DEIS'] = json.dumps(report)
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


def upload(stage, sha, *, expected=None, wrangler=('wrangler',)):
    dist = stage / 'dist'
    with tempfile.TemporaryDirectory() as tmp:
        live, old = live_cut(Path(tmp))
        check_promotion(live, old, sha, *checked(dist / 'data'), expected)
    command = [*wrangler, 'pages', 'deploy', 'dist', '--project-name', PROJECT,
               '--branch', 'main', '--commit-hash', sha]
    subprocess.run(command, cwd=stage, check=True, timeout=300)
    # A POP may still return the preceding deployment briefly after upload.
    for delay in (0, 4, 12, 30, 60):
        time.sleep(delay)
        try:
            verify(dist)
            if expected is not None:
                verify(dist, DOMAIN)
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


class SourceUnavailable(Exception):
    pass


def scheduled_fetch(document=None):
    # Solo se aplazan fallos de transporte al leer SNIFA. Mantener como errores
    # los certificados TLS inválidos, los cambios de formato y las descargas truncadas.
    try:
        return fetch(document)
    except (URLError, TimeoutError, ConnectionError) as exc:
        if isinstance(exc, HTTPError):
            if exc.code not in (404, 408, 410, 429, 500, 502, 503, 504):
                raise
            exc.close()
        elif not isinstance(getattr(exc, 'reason', exc), (TimeoutError, ConnectionError, socket.gaierror)):
            raise
        event('snifa_deferred', document=document, kind=type(getattr(exc, 'reason', exc)).__name__,
              status=getattr(exc, 'code', None))
        raise SourceUnavailable from exc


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
        if existing:
            resume(data, state)
        else:
            try:
                run(data, state, get=snifa_reader(state / "originales", scheduled_fetch))
            except SourceUnavailable:
                deis.review(state)
                return
            deis.review(state)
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
