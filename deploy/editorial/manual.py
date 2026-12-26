"""Manual source checks. Keep originals, errors and candidates out of the website."""
import hashlib
import json
import re
import ssl
import subprocess
import sys
import time
from datetime import UTC, datetime, timedelta
from email.utils import parsedate_to_datetime
from functools import cache
from html import unescape
from html.parser import HTMLParser
from urllib.error import HTTPError
from urllib.parse import urldefrag, urljoin, urlsplit, quote
from urllib.request import HTTPSHandler, Request, build_opener
from urllib.robotparser import RobotFileParser

from deploy.editorial import registry, river_watch as watch
from scripts import potable
from worker import originals, refresh
from worker.refresh import BASE, LocalOnly, MB, check

USER_AGENT = 'AlertaSanitariaMonitor/1.0 (+https://alertasanitaria.cl/contacto)'
DGA = watch.DGA + 'api/datos/informes.json'
SOURCES = {**watch.CONFIG['listings'],
           'ACHIPIA': 'https://www.achipia.gob.cl/evaluacion-de-riesgos-durante-la-crisis-de-los-bronces/',
           'SISS': 'https://www.siss.gob.cl/589/w3-article-24075.html'}


@cache
def tls():
    ctx = ssl.create_default_context()
    if sys.platform == 'darwin':
        # The public DGA portal uses a chain trusted by macOS but not every Python bundle.
        roots = subprocess.check_output(['/usr/bin/security', 'find-certificate', '-a', '-p',
                                         '/System/Library/Keychains/SystemRootCertificates.keychain'])
        ctx.load_verify_locations(cadata=roots.decode())
    return ctx


def listing_opener(host):
    return build_opener(LocalOnly, HTTPSHandler(context=tls()))


def robots(client, origin):
    url = origin + '/robots.txt'
    parser = RobotFileParser(url)
    try:
        with client.open(Request(url, headers={'User-Agent': USER_AGENT}), timeout=12) as response:
            raw = response.read(512 * 1024 + 1)
        check(len(raw) <= 512 * 1024 and b'<html' not in raw[:1024].lower(), 'robots.txt')
        parser.parse(raw.decode('utf-8-sig').splitlines())
    except HTTPError as error:
        error.close()
        if error.code not in (404, 410):
            raise
        parser.parse([])
    return parser


def retry_at(value):
    now = datetime.now(UTC)
    try:
        target = now + timedelta(seconds=int(value)) if value.isdigit() else parsedate_to_datetime(value)
        return max(now, target).isoformat()
    except (AttributeError, TypeError, ValueError, OverflowError):
        return (now + timedelta(hours=6)).isoformat()


def reader(url, holds):
    return watch.PublicReader(sys.modules[__name__], urlsplit(url).netloc, holds,
                              time.monotonic() + 180)


def daily(folder, data):
    get = originals.snifa_reader(folder / 'originales', refresh.fetch)
    listing = get()
    refresh.run(data, folder, get=lambda doc=None: get(doc) if doc else listing)
    latest = max(refresh.discover(listing))
    letters = []
    for fields, links, valid in refresh.listing_rows(unescape(listing.decode())):
        if not valid or fields.get('Tipo Documento') != 'presentación-reporte titular':
            continue
        day = datetime.strptime(fields['Fecha'], '%d-%m-%Y').date()
        if day > latest and re.fullmatch(r'20713[0-9]{8}', links[0]):
            letters.append(dict(fecha=day.isoformat(), documento=links[0], fila=fields.get('#'),
                                nombre=fields['Nombre Documento']))
    for item in letters[-8:]:
        body = get(item['documento'])
        check(body.startswith(b'%PDF-'), 'Carta sin PDF')
        item['sha256'] = hashlib.sha256(body).hexdigest()
    return dict(ultimaMuestra=latest.isoformat(), cartasPosteriores=letters)


def reports(raw):
    result = {}
    items = json.loads(raw)['informes']
    check(0 < len(items) <= 1000, 'Catálogo DGA vacío o demasiado grande')
    for row in items:
        name = row['archivo']
        check(re.fullmatch(r'api/informes/[^/?#\\]{1,160}\.pdf', name, re.I), 'Ruta DGA inválida')
        url = watch.DGA + quote(name)
        check(url not in result, 'PDF DGA duplicado')
        dates = sorted({datetime.strptime(s['fecha'], '%d-%m-%Y').date().isoformat()
                        for s in row['estaciones']})
        check(dates, 'Informe sin estación')
        issued = datetime.strptime(row['fechaEmision'], '%d-%m-%Y').date().isoformat()
        result[url] = dict(informe=row['id'], emision=issued, muestras=dates,
                           ficha=hashlib.sha256(json.dumps(row, sort_keys=True).encode()).hexdigest())
    return result


def dga(folder, previous):
    read = reader(DGA, {})
    raw, _ = read(DGA, 12 * MB)
    records = reports(raw)
    originals.retain(folder / 'originales', DGA, raw, 'json')
    sources = BASE / 'src/explorer/data'
    files = [BASE / 'public/data/dga.json', sources / 'dga-2026-12-22.json',
             sources / 'laboratorio-mapocho-2026.json']
    known = {}
    for path in files:
        group = json.loads(path.read_bytes())
        for item in group if isinstance(group, list) else group['reports']:
            known[item['pdf']] = item['sha256']
    # Check even a replacement at an unchanged URL. The station name alone can
    # omit spill reports, so use the complete list, not a river keyword filter.
    for url, item in sorted(records.items(), key=lambda pair: pair[1]['emision'], reverse=True)[:50]:
        prior = previous.get(url, {})
        data, _ = read(url, 32 * MB)
        watch.validate(data, 'pdf', url)
        digest = hashlib.sha256(data).hexdigest()
        if prior.get('sha256') != digest:
            originals.retain(folder / 'originales', url, data, 'pdf')
        item.update(sha256=digest, coincideConHuella=known.get(url) == digest,
                    cambio=(url in known and known[url] != digest) or
                    (bool(prior) and (prior.get('sha256') != digest or prior['ficha'] != item['ficha'])))
    return dict(consulta=refresh.now(), informes=records, primeraConsulta=not previous,
                ultimaMuestra=max(day for record in records.values() for day in record['muestras']),
                ultimaEmision=max(record['emision'] for record in records.values()),
                nuevos=sorted(records.keys() - previous.keys()) if previous else [],
                modificados=[url for url, item in records.items() if item.get('cambio')],
                ausentes=sorted((known.keys() | previous.keys()) - records.keys()),
                pendientes=[url for url, item in records.items() if not item.get('coincideConHuella') or item.get('cambio')])


class Links(HTMLParser):
    def __init__(self, url, documents):
        super().__init__()
        self.url, self.documents, self.links, self.link = url, documents, {}, None

    def parse(self, body):
        self.feed(body.decode('utf8', 'replace'))
        self.close()
        return self.links

    def handle_starttag(self, tag, attrs):
        if tag == 'a':
            self.link = urldefrag(urljoin(self.url, dict(attrs).get('href') or '')).url
            self.title = []

    def handle_data(self, data):
        if self.link:
            self.title.append(data)

    def handle_endtag(self, tag):
        if tag != 'a' or not self.link:
            return
        link, self.link = self.link, None
        if not watch.known_url(link, urlsplit(self.url).netloc):
            return
        title = ' '.join(' '.join(self.title).split())[:250]
        if watch.rivers(title + ' ' + urlsplit(link).path) or (
                self.documents and urlsplit(link).path.lower().endswith(('.pdf', '.xlsx'))):
            self.links[quote(link, safe=':/?&=%+-._~')] = {'title': title}


def drinking_water(result):
    """Compare both attachments with the reviewed edition, even at an unchanged URL."""
    index = result['sources']['SISS']
    docs = {}
    for file, digest in [('DatosAA.xlsx', potable.DIGEST), ('GraficosAA.pdf', potable.CHART_DIGEST)]:
        candidates = [url for url in index['listed'] if urlsplit(url).path.endswith('_' + file)]
        item = {'estado': 'sin verificar'}
        if index['status'] == 'ok' and len(candidates) == 1 and candidates[0] in result['checked']:
            url = candidates[0]
            row = result['checks'][url]
            item = dict(url=url, sha256=row['sha256'], consulta=row['successAt'],
                        estado='coincide' if row['sha256'] == digest else 'requiere cotejo')
        docs[file] = item
    return dict(publicacionCotejada=potable.PUBLISHED, archivos=docs)


def other_sources(folder, data):
    old = folder / 'fuentes.json'
    previous = json.loads(old.read_bytes()) if old.exists() else {}
    # Older entries may use a literal degree sign in the ACHIPIA file name.
    if 'backlog' in previous:
        previous['backlog'] = {quote(url, safe=':/?&=%+-._~'): item
                               for url, item in previous['backlog'].items()}
    index = folder / 'catalogo.json'
    index.write_bytes(subprocess.check_output(['node', 'scripts/export-database.mjs', '--editorial',
                                               data / 'snapshot.json'], timeout=60))
    refs = registry.registry(index)
    state = {'sources': {}, 'hosts': previous.get('hosts', {})}
    attachments = {}
    for name, url in SOURCES.items():
        before = previous.get('sources', {}).get(name, {})
        row = watch.fetch_one(url, 'html', [], before, reader(url, state['hosts']), folder / 'originales',
                              links=Links(url, name in ('SISS', 'ACHIPIA')).parse)
        row['listed'] = sorted(row.get('links', {}))
        state['sources'][name] = dict(row, url=url)
        if name in ('SISS', 'ACHIPIA') and row['status'] == 'ok':
            for link in row['listed'][:24]:
                ext = urlsplit(link).path.lower().rsplit('.', 1)[-1]
                if ext in ('pdf', 'xlsx'):
                    attachments[link] = (ext, ['mapocho'])
    result = watch.monitor(sys.modules[__name__], folder, state, refs, previous, exclude={DGA}, extra=attachments)
    result.update(state)
    for name, row in state['sources'].items():
        if row['status'] != 'ok':
            result['failed'].append(row['url'])
            continue
        before = previous.get('sources', {}).get(name, {})
        for url in row['listed']:
            if url not in before.get('links', {}):
                result['updates'].append(dict(url=url, source=name, baseline=not before, **row['links'][url]))
    originals.retain_review(folder / 'originales', 'monitor', result)
    refresh.atomic(old, refresh.encode(result))
    return dict(consultadas=len(result['checked']) + sum(r['status'] == 'ok' for r in state['sources'].values()),
                fallos=result['failed'], cambios=result['updates'], enEspera=result['queued'],
                siss=drinking_water(result))
