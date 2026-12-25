"""Prepare a consistent, paginated release through the local database bridge."""
import json
import re
import socket
from datetime import datetime
from pathlib import Path

from worker.refresh import check

ADDRESS = '/run/alerta-sanitaria-query.sock'
MAX_BYTES = 64 * 1024 * 1024


def exchange(message):
    with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as stream:
        stream.settimeout(370)
        stream.connect(ADDRESS)
        stream.sendall(json.dumps(message).encode())
        stream.shutdown(socket.SHUT_WR)
        with stream.makefile('rb') as source:
            response = source.read(MAX_BYTES + 1)
    check(0 < len(response) <= MAX_BYTES, 'invalid release size')
    return response


def prepare(sha, revision, path: Path):
    check(re.fullmatch('[a-f0-9]{40}', sha), 'invalid commit')
    message = dict(action='prepare', sha=sha, version=revision['version'])
    raw = exchange(message)
    result = json.loads(raw)
    release = result['release']
    check(re.fullmatch('[a-f0-9]{64}', release['edition']) and release['commit'] == sha
          and release['version'] == revision['version']
          and datetime.fromisoformat(release['checkedAt']) == datetime.fromisoformat(revision['checkedAt'])
          and result['selection']['pages'], 'PostgreSQL returned another edition')
    path.write_bytes(raw)
    return release['edition']


def confirm(sha, revision, edition):
    message = dict(action='confirm', sha=sha, version=revision['version'], edition=edition)
    check(json.loads(exchange(message)) == {'confirmed': edition}, 'database did not confirm release')
