"""Scheduled GitHub-hosted Linux job. Requests a short-lived identity only when publishing."""
import base64
import gzip
import hashlib
import json
import logging
import os
import signal
import sys
from urllib.parse import urlsplit, urlencode
from urllib.request import Request, build_opener
from worker.refresh import LocalOnly, PUBLIC, STATE, FILES, atomic, check, encode, event, run, validate, to_csv
from worker.extract import MB

SITE = 'https://alerta-sanitaria.netlify.app'
PUBLISH = SITE+'/api/revisar'
ORIGIN = build_opener(LocalOnly)


def load(url, limit, **kwargs):
    with ORIGIN.open(Request(url, **kwargs), timeout=40) as res:
        data = res.read(limit+1)
        check(res.status == 200 and 0 < len(data) <= limit, 'http')
        return data


def token():
    url = os.environ['ACTIONS_ID_TOKEN_REQUEST_URL']
    parsed = urlsplit(url)
    check(parsed.scheme == 'https' and parsed.hostname.endswith('.actions.githubusercontent.com'), 'issuer')
    result = load(url+'&'+urlencode({'audience': PUBLISH}), 32768,
                  headers={'Authorization':'Bearer '+os.environ['ACTIONS_ID_TOKEN_REQUEST_TOKEN']})
    return json.loads(result)['value']


def current():
    package = json.loads(load(PUBLISH, 5*MB))
    raw = package['snapshot']
    revision = package['revision']
    check(hashlib.sha256(raw.encode()).hexdigest() == revision['version'], 'published hash')
    snap = json.loads(raw)
    validate(snap)
    check(encode(snap) == raw.encode(), 'format')
    return snap, revision


def sync():
    snap, revision = current()
    atomic(PUBLIC/FILES[0], encode(snap))
    atomic(PUBLIC/FILES[2], encode(revision))
    atomic(PUBLIC/FILES[1], to_csv(snap))
    version = run()
    body = {k:(PUBLIC/f).read_text() if k!='csv' else (PUBLIC/f).read_bytes().decode()
            for k,f in zip(('snapshot','csv','revision'),FILES)}
    body['revision'] = json.loads(body['revision'])
    compressed = base64.b64encode(gzip.compress(json.dumps(body, ensure_ascii=False).encode()))
    check(len(compressed) < 4*MB, 'upload size')
    reply = json.loads(load(PUBLISH, 4096, data=compressed, headers={
        'Content-Type':'text/plain', 'Authorization':'Bearer '+token()}))
    check(reply['version'] == version, 'receipt')
    _, live = current()
    check(live == body['revision'], 'verification')
    event('verified', version=version, checkedAt=live['checkedAt'], nextCron='17 */6 * * *')


if __name__ == '__main__':
    logging.disable(logging.CRITICAL)
    signal.alarm(830)
    STATE.mkdir(exist_ok=True)
    try:
        sync()
    except Exception as exc:
        tb = sys.exc_info()[2]
        while tb.tb_next:
            tb = tb.tb_next
        event('failed', kind=type(exc).__name__, stage=tb.tb_frame.f_code.co_name, line=tb.tb_lineno,
              status=getattr(exc,'code',None))
        sys.exit(1)
