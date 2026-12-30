"""Consulta de solo lectura en el turno de la SMA. Nunca importa mediciones."""
import hashlib
from http.client import HTTPException
import json
from datetime import date, datetime, timezone
from urllib.request import Request, build_opener

from worker import refresh
from worker.originals import retain

URL = 'https://repositoriodeis.minsal.cl/Publicaciones/vigilancia_calidad_de_aguas.html'
LIMIT = 16 * 1024 * 1024
CUT = '2026-11-25'
COUNTS = {'historical', 'results', 'samples', 'below', 'dga', 'seremi'}


def download():
    request = Request(URL, headers={'User-Agent': 'AlertaSanitaria/1.0 (+https://alertasanitaria.cl/)',
                                   'Accept-Encoding': 'identity'})
    with build_opener(refresh.LocalOnly).open(request, timeout=8) as response:
        size = int(response.headers.get('Content-Length', 0))
        refresh.check(response.status == 200 and response.headers.get_content_type() == 'text/html'
                      and 0 <= size <= LIMIT, 'Cabecera DEIS')
        raw = response.read(LIMIT + 1)
        refresh.check(0 < len(raw) <= LIMIT and (not size or size == len(raw)), 'Descarga DEIS')
        return raw


def validate(report):
    # Solo cifras y fechas. No pasar al sitio filas, nombres, texto ni identificadores externos.
    refresh.check(set(report) == COUNTS | {'checkedAt', 'lastDga', 'lastSeremi', 'sha256'},
                  'Campos DEIS')
    stamp = datetime.fromisoformat(report['checkedAt'])
    refresh.check(stamp <= datetime.now(timezone.utc) and len(bytes.fromhex(report['sha256'])) == 32,
                  'Consulta DEIS')
    for name in ('lastDga', 'lastSeremi'):
        day = date.fromisoformat(report[name])
        refresh.check(date.fromisoformat(CUT) <= day <= stamp.astimezone(refresh.CHILE).date()
                      and day.isoformat() == report[name], 'Fecha DEIS')
    refresh.check(all(type(report[k]) is int and report[k] >= 0 for k in COUNTS)
                  and 0 < report['samples'] <= report['results'] <= report['historical']
                  and report['dga'] + report['seremi'] == report['results']
                  and min(report['dga'], report['seremi']) > 0 and report['below'] <= report['results'],
                  'Recuentos DEIS')
    return report


def summarize(raw, checked_at):
    # Solo el turno de consulta necesita el lector. El validador de PostgreSQL
    # comprueba el corte en un entorno sin los scripts de auditoría.
    from scripts.cotejo_deis import event_rows

    cut, total, rows = event_rows(raw.decode('utf-8-sig'))
    refresh.check(cut.isoformat() == CUT, 'Cambió el inicio del seguimiento DEIS')
    days = {'DGA': [], 'SEREMI': []}
    samples = set()
    for _, m, _, _, _ in rows:
        refresh.check(m[0] in days and isinstance(m[1], str) and m[1].strip(), 'Muestra DEIS')
        days[m[0]].append(m[6])
        samples.add((m[0], m[1]))
    return validate(dict(checkedAt=checked_at, sha256=hashlib.sha256(raw).hexdigest(),
                         historical=total, results=len(rows), samples=len(samples),
                         below=sum(sign == '<' for _, _, _, sign, _ in rows),
                         dga=len(days['DGA']), lastDga=max(days['DGA']),
                         seremi=len(days['SEREMI']), lastSeremi=max(days['SEREMI'])))


def previous(state):
    path = state / 'deis.json'
    if not path.exists():
        return None
    try:
        return validate(json.loads(path.read_bytes()))
    except (ValueError, TypeError, KeyError, OSError, OverflowError) as exc:
        refresh.failure('deis_cache_invalid', exc)
        return None


def review(state):
    try:
        raw = download()
        report = summarize(raw, refresh.now())
        old = previous(state)
        changed = not old or report['sha256'] != old['sha256']
        if changed:
            retain(state / 'originales', URL, raw, 'html', rivers=['mapocho', 'maipo'],
                   at=report['checkedAt'])
        if old and any(report[k] < old[k] for k in ('historical', 'results', 'lastDga', 'lastSeremi')):
            refresh.event('deis_review_required', sha256=report['sha256'])
            return
        refresh.atomic(state / 'deis.json', refresh.encode(report))
        refresh.event('deis_checked', changed=changed, **report)
    except (OSError, HTTPException, ValueError, KeyError, TypeError, IndexError,
            OverflowError, RecursionError) as exc:
        # Fuente complementaria. Un fallo nunca cambia su fecha ni impide revisar la SMA.
        refresh.failure('deis_deferred', exc)
