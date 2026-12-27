"""Pull tested commits from public GitHub. Install this file outside the checkout."""
from enum import Enum
import fcntl
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from urllib.request import Request, urlopen

REPO = 'Ruglehjs/alerta-sanitaria'
REMOTE = f'https://github.com/{REPO}.git'
PROJECT = 'alerta-sanitaria'
ROOT = Path('/opt') / PROJECT
RUNTIME = ROOT / 'runtime'
HOME = Path('/var/lib') / PROJECT
STATE = HOME / 'state'
RELEASES = HOME / 'releases'
ACTIVE = RELEASES / 'current'
MAIN = 'refs/heads/main'
AGENT = 'AlertaSanitaria/1.0 (+https://alertasanitaria.cl/)'


def require(valid, message):
    if not valid:
        raise ValueError(message)


def write(path, obj):
    staged = path.with_suffix('.new')
    staged.write_text(json.dumps(obj) + '\n')
    staged.replace(path)


def git(*args, cwd=None):
    env = {'PATH': '/usr/bin:/bin', 'HOME': '/nonexistent', 'GIT_TERMINAL_PROMPT': '0'}
    # A clean fetch includes the site's images and can take several minutes.
    timeout = 360 if args[0] == 'fetch' else 90
    return subprocess.check_output(['git', *args], env=env, cwd=cwd, text=True, timeout=timeout).strip()


def heads():
    refs = git('ls-remote', '--refs', REMOTE, MAIN, 'refs/pull/*/head')
    found = {}
    for item in refs.splitlines():
        sha, ref = item.split()
        if ref == MAIN or re.fullmatch(r'refs/pull/[1-9][0-9]*/head', ref):
            require(re.fullmatch('[0-9a-f]{40}', sha), 'SHA inválido')
            found[ref] = sha
    require(MAIN in found, 'Falta main')
    return found


class Validation(Enum):
    PENDING = 'pendiente'
    RUNNING = 'en curso'
    PASSED = 'aprobada'
    FAILED = 'fallida'
    CLOSED = 'cerrada'


def api(endpoint):
    # Public responses can outlive a whole build, even with Cache-Control: no-cache.
    # Vary only pending lookups, in 10-second buckets. Idle ticks never call REST.
    separator = '&' if '?' in endpoint else '?'
    url = f'https://api.github.com/repos/{REPO}/{endpoint}{separator}ts={int(time.time()) // 10}'
    req = Request(url, headers={'User-Agent': AGENT, 'Accept': 'application/vnd.github+json',
                                'Cache-Control': 'no-cache'})
    with urlopen(req, timeout=20) as response:
        return json.load(response)


def validation(ref, sha):
    """Check the actual branch, event and head, never the candidate workflow's output."""
    runs = api(f'actions/workflows/pages.yml/runs?head_sha={sha}&per_page=30')['workflow_runs']
    for run in runs:
        if run['head_sha'] != sha or run['repository']['full_name'] != REPO:
            continue
        source = (run['head_repository'] or {}).get('full_name')
        if ref == MAIN:
            if (run['event'] not in ('push', 'workflow_dispatch') or
                    run['head_branch'] != 'main' or source != REPO):
                continue
        else:
            if run['event'] != 'pull_request':
                continue
            number = int(ref.split('/')[2])
            if run['pull_requests'] and not any(pr['number'] == number for pr in run['pull_requests']):
                continue
            if run['status'] != 'completed':
                return Validation.PENDING
            pr = api(f'pulls/{number}')
            if pr['state'] == 'closed':
                return Validation.CLOSED
            if (pr['state'] != 'open' or pr['base']['ref'] != 'main' or pr['head']['sha'] != sha
                    or pr['head']['ref'] != run['head_branch'] or not source
                    or (pr['head']['repo'] or {}).get('full_name') != source):
                continue
        if run['status'] == 'completed':
            return Validation.PASSED if run['conclusion'] == 'success' else Validation.FAILED
        if run['status'] == 'in_progress' and run['event'] == 'push':
            return Validation.RUNNING
        return Validation.PENDING
    return Validation.PENDING


def ready_to_promote(sha):
    # The isolated build can finish seconds before Actions. Keep it briefly instead
    # of installing and compiling it all over again. A failed run is terminal.
    for delay in (0, 12, 15, 20, 25, 30, 30, 30, 30):
        if delay:
            time.sleep(delay)
        if heads().get(MAIN) != sha:
            print('Cambio sustituido en main', sha, flush=True)
            return False
        status = validation(MAIN, sha)
        print('Validación final', status.value, sha, flush=True)
        if status in (Validation.PASSED, Validation.FAILED):
            return status is Validation.PASSED
    return False


FETCH = ('fetch', '-q', '--depth=1', '--no-tags', '--no-recurse-submodules')


def checkout(folder, ref, sha):
    # The bare cache never enters the sandbox. Only the trusted main ref can
    # update it. A preview negotiates its own fetch in a disposable repository.
    start = time.monotonic()
    cache = HOME / 'git-main'
    if ref == MAIN:
        if not cache.exists():
            git('init', '-q', '--bare', '--initial-branch=main', str(cache))
            git('config', 'gc.autoDetach', 'false', cwd=cache)
        git(*FETCH, REMOTE, f'+{MAIN}:{MAIN}', cwd=cache)
    git('init', '-q', '--initial-branch=main', cwd=folder)
    if (cache / 'HEAD').is_file():
        git(*FETCH, str(cache), f'+{MAIN}:refs/remotes/cache/main', cwd=folder)
    if ref != MAIN:
        git(*FETCH, REMOTE, ref, cwd=folder)
    require(git('rev-parse', 'FETCH_HEAD', cwd=folder) == sha, 'La rama avanzó durante la descarga')
    entries = git('ls-tree', '-r', 'FETCH_HEAD', cwd=folder).splitlines()
    require(all(row.startswith(('100644 blob ', '100755 blob ')) for row in entries),
            'No se admiten enlaces ni submódulos')
    git('checkout', '-q', '--detach', 'FETCH_HEAD', cwd=folder)
    shutil.rmtree(folder / '.git')
    print('Código preparado', ref, sha, f'{time.monotonic() - start:.1f}s', flush=True)


def sandbox(folder, command, *, install=False):
    # No credentials, public ports, server state or writable host paths except the scratch tree.
    args = [
        RUNTIME / 'sandbox/usr/bin/bwrap', '--die-with-parent', '--unshare-all',
        '--unshare-user', '--disable-userns', '--new-session', '--cap-drop', 'ALL',
        '--ro-bind', '/usr', '/usr', '--symlink', 'usr/bin', '/bin',
        '--symlink', 'usr/lib', '/lib', '--symlink', 'usr/lib64', '/lib64',
        '--ro-bind', RUNTIME / 'node_modules/node-linux-x64/bin', '/node',
        '--proc', '/proc', '--dev', '/dev', '--tmpfs', '/tmp',
        '--bind', folder, '/app', '--chdir', '/app',
    ]
    if install:
        # Never share a writable cache between a PR manifest and production.
        cache = HOME / 'npm-cache' if (
            (folder / 'package-lock.json').read_bytes() == (current() / 'package-lock.json').read_bytes()
            and (folder / 'package.json').read_bytes() == (current() / 'package.json').read_bytes()
        ) else folder / 'cache'
        cache.mkdir(exist_ok=True)
        args += ['--share-net', '--bind', cache, '/tmp/.npm',
                 '--ro-bind', '/etc/ssl/certs', '/etc/ssl/certs',
                 '--ro-bind', '/etc/resolv.conf', '/etc/resolv.conf']
    else:
        # The offline build needs only the loopback name for Vite middleware.
        # Use a private one-line hosts file. Do not expose host DNS or network.
        args += ['--ro-bind', RUNTIME / 'hosts-build', '/etc/hosts',
                 '--ro-bind', RUNTIME / 'python', '/venv',
                 '--ro-bind', folder.parent / 'public-data', '/data', '--setenv', 'ALERTA_DATA', '/data']
    subprocess.run([*args, *command], check=True, timeout=240, stdin=subprocess.DEVNULL,
                   env={'HOME': '/tmp', 'PATH': '/node:/usr/bin:/bin', 'CI': 'true'})


def build(app):
    # Only the two manifests enter the networked step. No hooks or repository .npmrc.
    deps = app.parent / 'deps'
    deps.mkdir()
    for name in ('package.json', 'package-lock.json'):
        shutil.copyfile(app / name, deps / name)
    lock = json.loads((deps / 'package-lock.json').read_bytes())
    require(lock['lockfileVersion'] == 3, 'Se requiere package-lock v3')
    for name, entry in lock['packages'].items():
        if name and not (entry.get('inBundle') and not entry.get('resolved')):
            require(entry.get('resolved', '').startswith('https://registry.npmjs.org/')
                    and entry.get('integrity', '').startswith('sha512-'), 'Dependencia sin verificar')
    install = ['npm', 'ci', '--ignore-scripts', '--no-audit', '--no-fund', '--prefer-offline', '--maxsockets=8']
    try:
        sandbox(deps, install, install=True)
    except subprocess.CalledProcessError:
        time.sleep(5)
        sandbox(deps, install, install=True)
    (deps / 'node_modules').rename(app / 'node_modules')
    snapshot = app.parent / 'public-data'
    snapshot.mkdir()
    with (STATE / 'lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_SH)
        for name in ('revision.json', 'snapshot.json', 'mediciones.csv'):
            shutil.copyfile(STATE / 'data' / name, snapshot / name)
    sandbox(app, ['/venv/bin/python', '-m', 'unittest', 'discover', '-s', 'tests'])
    sandbox(app, ['npm', 'run', 'build:pages'])


def prepare_preview(source, dest, trusted, sha):
    """Publish only static output. Keep privileged Wrangler away from PR-controlled config."""
    require(source.resolve(strict=True) == source and source.is_dir(), 'Salida de vista previa inválida')
    dest.mkdir()
    controls = {'_worker.js', '_routes.json', '_headers', '_redirects'}
    total = 0
    for parent, folders, files in os.walk(source):
        for name in folders + files:
            path = Path(parent) / name
            require(re.fullmatch(r'[a-zA-Z0-9_-][a-zA-Z0-9_.-]*', name) and not path.is_symlink(),
                    'Ruta no admitida en la vista previa')
            if name in folders:
                continue
            relative = path.relative_to(source)
            if str(relative) in controls:
                continue
            require(path.is_file() and (path.suffix in {
                '.svg', '.webp', '.jpg', '.json', '.csv', '.woff2', '.css', '.js', '.html', '.xml', '.txt'
            } or str(relative) == 'api/revisar'), 'Archivo no admitido en la vista previa')
            total += path.stat().st_size
            require(total <= 100 * 1024 * 1024, 'Vista previa demasiado grande')
            target = dest / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(path, target)
    require((dest / 'index.html').is_file(), 'Falta la portada')
    for name in controls:
        shutil.copyfile(trusted / name, dest / name)
    (dest / 'robots.txt').write_text('User-agent: *\nDisallow: /\n')
    write(dest / 'despliegue.json', {'sha': sha})


def preview(app, branch, sha):
    require(re.fullmatch(r'pr-[1-9][0-9]*|ensayo', branch), 'Rama de vista previa inválida')
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        prepare_preview(app / '.pages/site/dist', work / 'dist', HOME / 'site/dist', sha)
        write(work / 'wrangler.json', {
            'name': PROJECT, 'pages_build_output_dir': './dist', 'compatibility_date': '2026-12-01',
            'env': {'preview': {'kv_namespaces': []}},
        })
        subprocess.run(['wrangler', 'pages', 'deploy', 'dist', '--project-name', PROJECT,
                        '--branch', branch, '--commit-hash', sha, '--no-bundle'],
                       cwd=work, check=True, timeout=300)
    url = f'https://{branch}.{PROJECT}.pages.dev/despliegue.json?v={sha}'
    for delay in (0, 5, 15, 30, 60):
        time.sleep(delay)
        try:
            with urlopen(Request(url, headers={'User-Agent': AGENT}), timeout=20) as response:
                require(json.load(response)['sha'] == sha, 'Vista previa desactualizada')
            return
        except (OSError, ValueError, KeyError):
            if delay == 60:
                raise


def current():
    if not ACTIVE.is_symlink():
        return ROOT / 'app'  # Bootstrap before the first successful Git release.
    path = ACTIVE.resolve(strict=True)
    require(path.parent == RELEASES and re.fullmatch('[a-f0-9]{40}', path.name),
            'Versión activa inválida')
    return path


def publish(path, *, refresh=False):
    env = dict(os.environ)
    if path.parent == RELEASES:
        env['ALERTA_COMMIT'] = path.name
    args = [sys.executable, '-m', 'worker.pages']
    if not refresh:
        args.append('--existing')
    subprocess.run(args, env=env, cwd=path, check=True, timeout=1200)


def promote(app, sha):
    # Copy the complete site outside /tmp. An incomplete release is never active.
    RELEASES.mkdir(exist_ok=True)
    candidate = RELEASES / sha
    with (STATE / 'deploy.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        previous = current()
        if candidate == previous:
            return
        if candidate.exists():
            shutil.rmtree(candidate)
        shutil.copytree(app, candidate, symlinks=True)
        require(heads()[MAIN] == sha, 'Ya hay otro commit en main')
        # No Git checkout can substitute the live data when publishing.
        require((STATE / 'data/revision.json').is_file(), 'Faltan las mediciones de Linux')
        publish(candidate)
        staged = RELEASES / '.next'
        staged.unlink(missing_ok=True)
        staged.symlink_to(sha)
        staged.replace(ACTIVE)
        for old in RELEASES.iterdir():
            if old not in (candidate, previous) and re.fullmatch('[0-9a-f]{40}', old.name):
                shutil.rmtree(old)


def refresh():
    # Resolve current *after* locking, even when a six-hour review overlaps a push.
    with (STATE / 'deploy.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        publish(current(), refresh=True)


def deploy(ref, sha, *, rehearsal=False):
    with tempfile.TemporaryDirectory() as tmp:
        app = Path(tmp) / 'app'
        app.mkdir()
        checkout(app, ref, sha)
        build(app)
        if rehearsal:
            preview(app, 'ensayo', sha)
        elif ref == MAIN:
            if not ready_to_promote(sha):
                return False
            promote(app, sha)
        else:
            number = ref.split('/')[2]
            pr = api(f'pulls/{number}')
            if pr['state'] != 'open' or pr['head']['sha'] != sha or pr['base']['ref'] != 'main':
                print('Vista previa sustituida o cerrada', ref, sha, flush=True)
                return False
            preview(app, 'pr-' + number, sha)
    return True


def poll():
    path = STATE / 'git.json'
    records = json.loads(path.read_text()) if path.exists() else {}
    refs = heads()
    # Reserve exponential backoff for failures and long-running or unapproved runs.
    records = {ref: row for ref, row in records.items() if refs.get(ref) == row['sha']}
    for ref in sorted(refs, key=lambda r: (r != MAIN, r)):
        sha = refs[ref]
        if ref == MAIN and current().name == sha:
            continue
        row = records.setdefault(ref, {'sha': sha, 'attempts': 0})
        if row.get('deployed') or time.time() < row.get('retry', 0):
            continue
        delays = (40, 85, 180, 600, 1800, 7200)
        row['retry'] = time.time() + delays[min(row['attempts'], len(delays) - 1)]
        row['attempts'] += 1
        write(path, records)
        status = validation(ref, sha)
        print('Validación', status.value, ref, sha, flush=True)
        # Only a matching push to the trusted main branch can overlap its build
        # with CI. Forks and PRs still require a green run before any checkout.
        start_early = ref == MAIN and status is Validation.RUNNING and not row.get('prepared')
        if status is not Validation.PASSED and not start_early:
            if status is Validation.CLOSED:
                row['retry'] = time.time() + delays[-1]
                write(path, records)
            elif status in (Validation.PENDING, Validation.RUNNING) and row['attempts'] <= 8:
                # A normal CI run can last longer than the first four ticks.
                # Avoid jumping straight to a 30-minute backoff during validation.
                row['retry'] = time.time() + (25 if row['attempts'] <= 4 else 75)
                write(path, records)
            continue
        if start_early:
            row['prepared'] = True
            write(path, records)
        print('Compilando en aislamiento', ref, sha, flush=True)
        if not deploy(ref, sha):
            continue
        row['deployed'] = True
        write(path, records)
        print('Publicación verificada', ref, sha, flush=True)
        break


if __name__ == '__main__':
    require(os.getenv('ALERTA_PAGES_PROJECT') == PROJECT and Path.home() == HOME,
            'Ejecutar con el servicio de Alerta Sanitaria')
    if sys.argv[1:] == ['ensayo']:
        deploy(MAIN, heads()[MAIN], rehearsal=True)
    elif sys.argv[1:] == ['refresh']:
        refresh()
    elif not sys.argv[1:]:
        poll()
    else:
        raise SystemExit('Uso: autodeploy.py [ensayo|refresh]')
