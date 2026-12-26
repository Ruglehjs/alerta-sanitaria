"""Manual Mac fallback. No daemon, automatic promotion, Git writes or private database."""
import argparse
import fcntl
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tarfile
import tempfile
from functools import partial
from pathlib import Path

from deploy import autodeploy
from deploy.database import temporary
from deploy.editorial import manual
from worker import pages, refresh
from worker.refresh import BASE, FILES, check

STATE = BASE / '.cache/contingencia'
WRANGLER = ('npm', 'exec', '--offline', '--yes', '--package=wrangler@4.176.2', '--', 'wrangler')


def read(path):
    return json.loads(path.read_bytes())


def write(path, value):
    refresh.atomic(path, refresh.encode(value))


def review(root, *, focused=False):
    """Never overwrite public/data. Keep each attempt distinct, including failed reads."""
    report = {'inicio': refresh.now()}
    folder = Path(tempfile.mkdtemp(prefix='consulta-', dir=root))
    report['carpeta'] = folder.name
    data = folder / 'data'
    data.mkdir()
    errors = {}
    try:
        live, _ = pages.live_cut(data)
        sma = manual.daily(folder, data)
        _, revision = pages.checked(data)
        report['sma'] = dict(sma, **revision, cambio=revision['version'] != live['version'],
                             edicionBase=live['edition'])
        print('SMA', report['sma']['ultimaMuestra'], 'cambio:', report['sma']['cambio'],
              'versión:', revision['version'], flush=True)
    except Exception as error:
        errors['sma'] = str(error)[:250]
    try:
        prior = root / 'dga.json'
        result = manual.dga(folder, read(prior)['informes'] if prior.exists() else {})
        write(prior, result)
        report['dga'] = result
        print('DGA', len(result['informes']), 'informes. Última toma:', result['ultimaMuestra'],
              'última emisión:', result['ultimaEmision'], flush=True)
        print('Primera consulta local.' if result['primeraConsulta'] else
              f"Nuevos desde la consulta anterior: {len(result['nuevos'])}.",
              'Modificados:', len(result['modificados']), 'ausentes:', len(result['ausentes']),
              'pendientes de cotejo:', len(result['pendientes']), flush=True)
    except Exception as error:
        errors['dga'] = str(error)[:250]
    if not focused:
        try:
            report['otras'] = manual.other_sources(root, data)
            other = report['otras']
            for name, row in other['siss']['archivos'].items():
                print('SISS · Aguas Cordillera', name, row['estado'])
            print('Otras fuentes:', other['consultadas'], 'consultas correctas,',
                  len(other['fallos']), 'fallos. Los hallazgos requieren revisión.')
        except Exception as error:
            errors['otras'] = str(error)[:250]
    report.update(fin=refresh.now(), errores=errors)
    write(folder / 'informe.json', report)
    write(root / 'informe.json', report)
    print('Informe privado:', folder / 'informe.json')
    check(not errors, 'Revisión incompleta: ' + str(errors))


def select_data(root, data, live, version):
    if not version:
        return
    report = read(root / 'informe.json')
    source = root / report['carpeta']
    check(source.resolve().parent == root.resolve() and source.name.startswith('consulta-')
          and not source.is_symlink() and report == read(source / 'informe.json'),
          'Carpeta de revisión ajena')
    sma = report.get('sma', {})
    check('sma' not in report['errores'] and sma.get('edicionBase') == live['edition']
          and sma.get('version') == version, 'La consulta no corresponde a la versión solicitada')
    for name in FILES:
        shutil.copyfile(source / 'data' / name, data / name)
    _, revision = pages.checked(data)
    check(all(revision[k] == sma[k] for k in ('version', 'checkedAt')), 'Consulta modificada')


def fingerprint(stage):
    items = {}
    for path in sorted(stage.rglob('*')):
        check(not path.is_symlink(), 'No se permiten enlaces en la publicación')
        if path.is_dir():
            continue
        name = path.relative_to(stage).as_posix()
        check(path.is_file() and (name == 'wrangler.json' or name.startswith('dist/')),
              'Archivo fuera de la publicación')
        items[name] = hashlib.sha256(path.read_bytes()).hexdigest()
    return hashlib.sha256(refresh.encode(items)).hexdigest()


def build(sha, data):
    """Run only inside a fresh git archive with an isolated HOME."""
    def run(*command):
        subprocess.run(command, cwd=BASE, check=True, timeout=720, stdin=subprocess.DEVNULL)
    run('npm', 'ci', '--ignore-scripts', '--no-audit', '--no-fund', '--prefer-offline')
    run(sys.executable, '-m', 'unittest', 'discover', '-s', 'tests')
    run('npm', 'run', 'lint')
    run('npm', 'run', 'build:pages')
    stage = BASE / '.pages/site'
    _, revision = pages.checked(data)
    pages.render(data, stage, sha, revision, prepare=partial(temporary.prepare, BASE, data))
    run('npm', 'run', 'qa:local')


def head():
    return subprocess.check_output(['git', 'rev-parse', '--verify', 'HEAD'], cwd=BASE, text=True).strip()


def prepare(root, version=None):
    sha = head()
    print('Se usará únicamente el commit local', sha, flush=True)
    with tempfile.TemporaryDirectory(prefix='alerta-preparar-') as tmp:
        work = Path(tmp)
        app, data = work / 'app', work / 'data'
        app.mkdir()
        data.mkdir()
        live, _ = pages.live_cut(data)
        select_data(root, data, live, version)
        with tempfile.TemporaryFile() as archive:
            subprocess.run(['git', 'archive', '--format=tar', sha], cwd=BASE, stdout=archive, check=True)
            archive.seek(0)
            with tarfile.open(fileobj=archive) as tree:
                check(all(m.isfile() or m.isdir() for m in tree), 'El commit contiene enlaces')
                tree.extractall(app, filter='data')
        env = {'PATH': os.environ['PATH'], 'HOME': str(work), 'CI': 'true', 'LANG': 'en_US.UTF-8',
               'ALERTA_DATA': str(data), 'PYTHONDONTWRITEBYTECODE': '1'}
        subprocess.run([sys.executable, '-c',
                        'from deploy.contingencia import build, Path, sys; build(sys.argv[1], Path(sys.argv[2]))',
                        sha, str(data)], cwd=app, env=env, check=True, stdin=subprocess.DEVNULL)
        stage = app / '.pages/site'
        check(read(stage / 'wrangler.json') == read(app / 'cloudflare/wrangler.json'), 'Configuración alterada')
        receipt = read(stage / 'dist/series/edicion.json')
        check(head() == sha and read(stage / 'dist/despliegue.json') == {'sha': sha}
              and receipt['commit'] == sha, 'Cambió el commit durante la preparación')
        destination = Path(tempfile.mkdtemp(prefix='sitio-', dir=root))
        shutil.copytree(stage, destination / 'site')
        manifest = dict(sha=sha, base=live, receipt=receipt, folder=destination.name,
                        fingerprint=fingerprint(destination / 'site'))
        write(root / 'preparada.json', manifest)
        print('Preparada sin publicar:', sha, receipt['edition'], receipt['checkedAt'])


def publish(root):
    manifest = read(root / 'preparada.json')
    sha = head()
    check(manifest['sha'] == sha, 'La versión preparada no coincide con HEAD')
    path = root / manifest['folder']
    check(path.resolve().parent == root.resolve() and path.name.startswith('sitio-') and not path.is_symlink(),
          'Carpeta de publicación ajena')
    stage = path / 'site'
    check(not stage.is_symlink() and fingerprint(stage) == manifest['fingerprint'], 'Archivos modificados')
    config = read(stage / 'wrangler.json')
    check(config['name'] == pages.PROJECT and config['pages_build_output_dir'] == './dist'
          and config == read(BASE / 'cloudflare/wrangler.json'), 'Proyecto de Cloudflare incorrecto')
    check(read(stage / 'dist/despliegue.json') == {'sha': sha}
          and read(stage / 'dist/series/edicion.json') == manifest['receipt'], 'Comprobante alterado')
    check(autodeploy.validation(autodeploy.MAIN, sha) is autodeploy.Validation.PASSED,
          'GitHub aún no ha aprobado este commit de main')
    # Only copy the sealed assets and Pages configuration to the Wrangler directory.
    with tempfile.TemporaryDirectory(prefix='alerta-publicar-') as tmp:
        isolated = Path(tmp) / 'site'
        shutil.copytree(stage, isolated)
        check(fingerprint(isolated) == manifest['fingerprint'], 'Copia inconsistente')
        pages.upload(isolated, sha, expected=manifest['base'], wrangler=WRANGLER)
    write(path / 'publicada.json', dict(manifest, verifiedAt=refresh.now()))
    subprocess.run(['node', '--test', 'tests/published.mjs'], cwd=BASE, check=True, timeout=180,
                   env={'PATH': os.environ['PATH'], 'PAGES_TEST': '1', 'PREVIEW_URL': pages.DOMAIN + '/'})
    print('Publicación verificada:', sha, manifest['receipt']['edition'])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='action', required=True)
    commands.add_parser('revisar').add_argument('--solo-sma-dga', action='store_true')
    commands.add_parser('preparar').add_argument('--revision', help='Huella de la revisión SMA cotejada')
    commands.add_parser('publicar')
    args = parser.parse_args()
    os.umask(0o077)
    STATE.mkdir(exist_ok=True, parents=True, mode=0o700)
    with (STATE / 'lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        if args.action == 'revisar':
            review(STATE, focused=args.solo_sma_dga)
        elif args.action == 'preparar':
            prepare(STATE, args.revision)
        else:
            publish(STATE)


if __name__ == '__main__':
    main()
