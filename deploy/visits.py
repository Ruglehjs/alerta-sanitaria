"""Mirror daily totals on Linux. Only the small summary is read over SSH."""
import json
import os
from datetime import date, datetime, timedelta
from pathlib import Path
from urllib.request import HTTPRedirectHandler, Request, build_opener
from zoneinfo import ZoneInfo

SANTIAGO = ZoneInfo('America/Santiago')
URL = 'https://alertasanitaria.cl/api/visitas'


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None  # Never forward the read token to another location.


def fetch(token, start):
    request = Request(f'{URL}?from={start}', headers={
        'Authorization': 'Bearer ' + token,
        'User-Agent': 'AlertaSanitaria/1.0',
        'Cache-Control': 'no-cache',
    })
    with build_opener(NoRedirect).open(request, timeout=12) as response:
        if response.status != 200 or response.headers.get_content_type() != 'application/json':
            raise ValueError('Respuesta inesperada del contador')
        return json.loads(response.read(1_000_000))['days']


def save(path, data):
    staged = path.with_suffix('.new')
    staged.write_text(json.dumps(data, separators=(',', ':')) + '\n')
    staged.replace(path)


def sync(directory, token, now):
    today = now.astimezone(SANTIAGO).date()
    path = directory / 'daily.json'
    history = json.loads(path.read_text()) if path.exists() else {}
    # Reconcile the last boundary, including all days missed during an outage.
    start = date.fromisoformat(max(history)) - timedelta(days=1) if history else date.min
    rows = fetch(token, start)
    if not isinstance(rows, list):
        raise ValueError('Se esperaba una lista de días')
    updates = {}
    for row in rows:
        day, visits = row['day'], row['visits']
        stamp = date.fromisoformat(day)
        if (stamp.isoformat() != day or not start <= stamp <= today or day in updates
                or type(visits) is not int or visits < 0):
            raise ValueError('Totales diarios inválidos')
        updates[day] = visits
    if any(day >= start.isoformat() and count and day not in updates for day, count in history.items()):
        raise ValueError('El contador omitió días ya registrados')
    # Upsert absolute numbers, so a retry can never double-count a visit.
    history.update(updates)
    history.setdefault(today.isoformat(), 0)
    week_start = (today - timedelta(days=6)).isoformat()
    summary = {
        'updatedAt': now.isoformat(timespec='seconds'),
        'since': min(history),
        'day': today.isoformat(),
        'today': history[today.isoformat()],
        'last7': sum(n for day, n in history.items() if day >= week_start),
        'total': sum(history.values()),
    }
    save(path, history)
    save(directory / 'summary.json', summary)


if __name__ == '__main__':
    secret = (Path(os.environ['CREDENTIALS_DIRECTORY']) / 'visitas-read').read_text().strip()
    if not secret:
        raise SystemExit('Falta la credencial de lectura')
    sync(Path(os.environ['STATE_DIRECTORY']), secret, datetime.now(SANTIAGO))
