"""Collect public source links for editorial review. Never publish or download attachments."""

import json
import os
import re
import sys
import tempfile
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from urllib.robotparser import RobotFileParser
from zoneinfo import ZoneInfo

PUBLIC_NEWS = "https://alertasanitaria.cl/noticias"
YEAR = datetime.now(ZoneInfo("America/Santiago")).year
USER_AGENT = "AlertaSanitariaMonitor/1.0 (+https://alertasanitaria.cl/contacto)"
SOURCES = {
    "CDE": "https://www.cde.cl/",
    "SNIFA 536": "https://snifa.sma.gob.cl/MedidaProvisional/Ficha/536",
    "SNIFA 538": "https://snifa.sma.gob.cl/MedidaProvisional/Ficha/538",
    "SNIFA 4797": "https://snifa.sma.gob.cl/Sancionatorio/Ficha/4797",
    "SMA": "https://portal.sma.gob.cl/",
    "DGA": "https://dga.mop.gob.cl/category/noticias/",
    "SISS": "https://www.siss.gob.cl/589/w3-propertyname-727.html",
    "Minsal": "https://www.minsal.cl/",
    "SAG": "https://www.sag.gob.cl/",
    "Sernageomin": "https://www.sernageomin.cl/",
    "Gobierno de Santiago": "https://www.gobiernosantiago.cl/",
    "Anglo American": f"https://www.angloamerican.com/media/press-releases/{YEAR}",
}
MATCH = re.compile(r"mapocho|estero[\s\-_]+san[\s\-_]+francisco|los[\s\-_]+bronces|yerba[\s\-_]+loca|p[ée]rez[\s\-_]+caldera", re.I)
COMPANY = re.compile(r"anglo[\s\-_]+american", re.I)
MIB = 1024 * 1024


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


class Links(HTMLParser):
    def __init__(self, origin, snifa=False):
        super().__init__()
        self.origin, self.snifa = origin, snifa
        self.items = {}
        self.link = None
        self.row = None

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.row = []
        if tag == "a":
            href = dict(attrs).get("href") or ""
            self.link = (urljoin(self.origin, href), [])

    def handle_data(self, data):
        if self.link:
            self.link[1].append(data)
        if self.row is not None:
            self.row.append(data)

    def handle_endtag(self, tag):
        if tag == "tr":
            self.row = None
        if tag != "a" or not self.link:
            return
        href, parts = self.link
        self.link = None
        try:
            url = urlsplit(href)
            if (
                url.scheme != "https"
                or url.netloc != urlsplit(self.origin).netloc
                or len(href) > 450
                or href.split("#")[0] == self.origin
            ):
                return
        except ValueError:
            return
        label = " ".join(" ".join(parts).split())
        if self.snifa:
            if not re.fullmatch(r"/General/Descargar/\d+", url.path, re.I):
                return
            label = " ".join(" ".join(self.row or parts).split())
        else:
            text = label + " " + url.path
            if not MATCH.search(text) and not (
                not url.hostname.endswith("angloamerican.com") and COMPANY.search(text)
            ):
                return
        self.items[url._replace(fragment="").geturl()] = label[:260] or url.path[-140:]


def stamp():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def get(opener, url, limit, headers=None):
    request = Request(url, headers={"User-Agent": USER_AGENT, **(headers or {})})
    with opener.open(request, timeout=9) as response:
        body = response.read(limit + 1)
        if len(body) > limit:
            raise ValueError("respuesta demasiado grande")
        return body.decode(response.headers.get_content_charset() or "utf-8", "replace"), response.headers


def robots(opener, origin):
    url = origin + "/robots.txt"
    parser = RobotFileParser(url)
    try:
        body, _ = get(opener, url, 256 * 1024)
    except HTTPError as error:
        error.close()
        if error.code not in (404, 410):
            raise
        body = ""
    if re.search(r"<(?:html|!doctype)", body[:200], re.I):
        raise ValueError("robots.txt no es texto de reglas")
    parser.parse(body.splitlines())
    return parser


def retry_at(value):
    now = datetime.now(timezone.utc)
    if value and value.isdecimal() and len(value) <= 10:
        return (now + timedelta(seconds=int(value))).isoformat()
    if value:
        try:
            date = parsedate_to_datetime(value)
            if date.tzinfo:
                return date.astimezone(timezone.utc).isoformat()
        except (ValueError, OverflowError, TypeError):
            pass
    return (now + timedelta(hours=24)).isoformat()


def public_edition(opener):
    body, _ = get(opener, PUBLIC_NEWS, 2 * MIB)
    state = re.search(r'<script id="initial" type="application/json">([^<]+)</script>', body)
    if not state:
        raise ValueError("sin edición publicada legible")
    news = json.loads(state[1])["news"]
    newest = news["rows"][0]
    return {"editionDate": news["editionDate"], "lastNewsDate": newest[0],
            "recent": [[row[0], row[3], row[5]] for row in news["rows"]],
            "lastNewsTitle": newest[3], "lastNewsUrl": newest[5], "checkedAt": stamp()}


def scan(state):
    opener = build_opener(NoRedirect)
    rules = {}
    holds = state.get("hosts", {}).copy()
    previous = state.get("sources", {})
    started = stamp()
    sources = {}
    for name, url in SOURCES.items():
        site = urlsplit(url).netloc
        old = previous.get(name, {})
        if old.get("url") != url:
            old = {key: old[key] for key in ("links", "successAt") if key in old}
        row = {**old, "url": url, "attemptedAt": stamp(), "new": 0}
        try:
            if holds.get(site, "") > stamp():
                row.update(status="en espera", detail="hasta " + holds[site])
                continue
            if site not in rules:
                try:
                    rules[site] = robots(opener, "https://" + site)
                except (URLError, ValueError) as error:
                    rules[site] = error
            if isinstance(rules[site], Exception):
                raise rules[site]
            if not rules[site].can_fetch(USER_AGENT, url):
                row.update(status="bloqueado", detail="robots.txt")
                continue
            conditional = {}
            for header, key in (("If-None-Match", "etag"), ("If-Modified-Since", "modified")):
                if old.get(key):
                    conditional[header] = old[key]
            body, headers = get(opener, url, 3 * MIB, conditional)
            if headers.get_content_type() != "text/html" or len(body) < 300:
                raise ValueError("respuesta sin listado HTML")
            parser = Links(url, name.startswith("SNIFA "))
            parser.feed(body)
            if (name.startswith("SNIFA ") and not parser.items) or "<a " not in body.lower():
                raise ValueError("estructura sin enlaces esperados")
            items = old.get("links", {}).copy()
            cutoff = (datetime.now(timezone.utc) - timedelta(days=21)).isoformat(timespec="seconds")
            for link, title in parser.items.items():
                last = items.get(link)
                if last is None or last["title"] != title:
                    baseline = not old.get("successAt")
                    row["new"] += int(not baseline)
                    items[link] = {"title": title, "seenAt": stamp(), "baseline": baseline}
            recent = [(link, item) for link, item in items.items()
                      if item["seenAt"] >= cutoff or link in parser.items]
            row.update(status="ok", detail="", successAt=stamp(),
                       etag=headers.get("ETag"), modified=headers.get("Last-Modified"),
                       links=dict(sorted(recent, key=lambda pair: pair[1]["seenAt"], reverse=True)[:100]))
        except HTTPError as error:
            error.close()
            if error.code == 304 and old.get("successAt"):
                row.update(status="ok", detail="sin cambios (304)", successAt=stamp())
            else:
                row.update(status="bloqueado" if error.code in (401, 403, 429) else "fallo",
                           detail=f"HTTP {error.code}")
                if error.code in (401, 403, 429, 503):
                    holds[site] = retry_at(error.headers.get("Retry-After"))
        except (OSError, ValueError) as error:
            row.update(status="fallo", detail=type(error).__name__ + ": " + str(error)[:110])
        finally:
            sources[name] = row

    try:
        edition = {**public_edition(opener), "status": "ok"}
    except (OSError, ValueError, KeyError, IndexError, TypeError) as error:
        if isinstance(error, HTTPError):
            error.close()
        edition = {**state.get("publicEdition", {}), "status": "fallo", "detail": type(error).__name__}
    ok = sum(source["status"] == "ok" for source in sources.values())
    return {"startedAt": started, "finishedAt": stamp(), "ok": ok, "total": len(sources),
            "status": "ok" if ok == len(sources) else "parcial" if ok else "fallo",
            "lastCompleteAt": stamp() if ok == len(sources) else state.get("lastCompleteAt"),
            "sources": sources, "hosts": holds, "publicEdition": edition}


def save(path, state):
    tmp = None
    try:
        with tempfile.NamedTemporaryFile(dir=path.parent, mode="w", encoding="utf-8", delete=False) as out:
            tmp = Path(out.name)
            json.dump(state, out, ensure_ascii=False, indent=2)
            out.write("\n")
            out.flush()
            os.fsync(out.fileno())
        tmp.replace(path)
    finally:
        if tmp is not None:
            tmp.unlink(missing_ok=True)


def main(path):
    old = json.loads(path.read_text()) if path.exists() else {}
    state = scan(old)
    save(path, state)
    print(json.dumps({
        k: state[k] for k in ("finishedAt", "status", "ok", "total", "publicEdition")
    } | {"sources": {name: {k: row[k] for k in ("status", "new", "detail")}
                    for name, row in state["sources"].items()}}, ensure_ascii=False))
    return 0 if state["ok"] else 1


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1])))
