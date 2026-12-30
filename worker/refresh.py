"""One bounded review of MP-016-2026. No URLs are supplied by downloads."""
import argparse
import csv
import fcntl
import hashlib
import io
import json
import logging
import os
import re
import signal
import sys
import tempfile
import time
from datetime import date, datetime, timezone
from html import unescape
from pathlib import Path
from typing import NamedTuple
from urllib.error import HTTPError, URLError
from urllib.request import build_opener, HTTPRedirectHandler, Request

from jsonschema import Draft7Validator, FormatChecker
from worker.extract import check, CHILE, extract, MB, MONTHS, PARAMETERS, STATIONS

BASE = Path(__file__).resolve().parents[1]
PUBLIC = BASE / "public/data"
STATE = BASE / "worker/state"
HOST = "https://snifa.sma.gob.cl"
INDEX = "/MedidaProvisional/Ficha/536"
DOWNLOAD = "/General/Descargar/"
FIRST = date(2026, 12, 9)
FULL_LIMIT = 15
SCHEMA = Draft7Validator(json.loads((PUBLIC / "schema.json").read_text()), format_checker=FormatChecker())
FILES = ("snapshot.json", "mediciones.csv", "revision.json")


def now():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def event(name, **fields):
    print(json.dumps(dict(at=now(), event=name, **fields)), flush=True)


def failure(name, error):
    # Report the failing check's call site without logging external document contents.
    frame = error.__traceback__
    while frame.tb_next and frame.tb_next.tb_frame.f_code is not check.__code__:
        frame = frame.tb_next
    event(name, kind=type(error).__name__, stage=frame.tb_frame.f_code.co_name, line=frame.tb_lineno)


class LocalOnly(HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise ValueError("redirect")


def fetch(document=None):
    check(document is None or re.fullmatch("207(?:12|13|14|21)[0-9]{8}", document), "document")
    path = DOWNLOAD+document if document else INDEX
    # El índice es pequeño. Conserva un plazo mayor para las cartas y los ZIP.
    timeout = 40 if document else 8
    if not document:
        limit, types = 2*MB, ("text/html",)
    elif document.startswith("20713"):
        limit, types = 5*MB, ("application/pdf",)
    else:
        limit, types = 72*MB, ("application/x-zip-compressed", "application/zip")
        # Large annexes can exceed 40 seconds of inactivity on SNIFA.
        timeout = 120

    def download():
        req = Request(HOST+path, headers={"User-Agent": "MedicionAgua/1.0", "Accept-Encoding": "identity"})
        with build_opener(LocalOnly).open(req, timeout=timeout) as response:
            length = int(response.headers.get("Content-Length", "0"))
            check(response.status == 200 and response.headers.get_content_type() in types
                  and 0 <= length <= limit, "http headers")
            data = response.read(limit+1)
            check(0 < len(data) <= limit and (not length or len(data) == length), "http length")
            return data

    # Only retry an interrupted public GET. Discard all partial bytes and
    # apply the same checks to a fresh response. Never retry a publication.
    try:
        return download()
    except (TimeoutError, ConnectionResetError, URLError) as error:
        cause = getattr(error, "reason", error)
        if isinstance(error, HTTPError) or not isinstance(cause, (TimeoutError, ConnectionResetError)):
            raise
        event("retry_download", document=document, kind=type(cause).__name__, timeout=timeout)
    time.sleep(10 if document else 1)
    return download()


# Before SNIFA introduced Presentación-Anexos these seven reviewed ZIPs
# shared a generic class with unrelated filings. Never infer new ones from it.
LEGACY = {
    "2072100009374": 9, "2072100009375": 10, "2072100009384": 11,
    "2072100009379": 12, "2072100009386": 13, "2072100009387": 14,
    "2072100009389": 15,
}
ANNEX_DATE = re.compile(
    r"\b(\d{1,2}) (?:de )?(" + "|".join(MONTHS) + r")(?: (?:del? )?(\d{4}))?\b"
)


def annex_day(name, published):
    # Require one unambiguous date, regardless of the wording around it.
    matches = list(ANNEX_DATE.finditer(name))
    # An explicit annex number is harmless. A second day (even "21 y 22") is not.
    rest = ANNEX_DATE.sub("", name)
    rest = re.sub(r"\banexo (?:n[°º] ?)?\d+ *:", "", rest)
    check(len(matches) == 1 and not re.search(r"\d", rest), "review annex date")
    number, month_name, year = matches[0].groups()
    month = MONTHS.index(month_name)+1
    return date(int(year) if year else published.year - int(month > published.month), month, int(number))


def listing_rows(html):
    for block in html.split("<tr>")[1:]:
        row = block.split("</tr>")[0]
        cells = re.findall(r'<td data-label="([^"]+)"[^>]*>([^<]*)</td>', row)
        fields = {k: " ".join(v.casefold().split()) for k, v in cells}
        links = re.findall(r'href="/General/Descargar/([^"]*)"', row)
        yield fields, links, len(fields) == len(cells) and len(links) == 1


class Filing(NamedTuple):
    published: date
    document: str
    letter: str | None = None


def discover(data):
    html = unescape(data.decode("utf-8"))
    check("Expediente: MP-016-2026" in html, "case")
    candidates, documents = {}, {}
    today = datetime.now(CHILE).date()
    rows = list(listing_rows(html))
    # SNIFA also labels attachments to information requests as Presentación-Anexos.
    # Match the typed parent by full title and filing date, independent of row order.
    responses = {
        (fields["Fecha"], "anexos " + fields["Nombre Documento"])
        for fields, links, valid in rows
        if valid and fields.get("Tipo Documento") == "presentación-respuesta a requerimiento de información"
        and fields.get("Fecha") and fields.get("Nombre Documento") and re.fullmatch("20711[0-9]{8}", links[0])
    }
    # A generic attachment must have a unique matching daily cover letter.
    # Join on the complete title and filing date, never on adjacent row numbers.
    letters = {}
    for fields, links, valid in rows:
        if fields.get("Tipo Documento") == "presentación-reporte titular":
            key = (fields.get("Fecha"), "anexos " + fields.get("Nombre Documento", ""))
            letters.setdefault(key, set()).add(links[0] if valid else None)
    for fields, links, valid in rows:
        kind = fields.get("Tipo Documento")
        name = fields.get("Nombre Documento", "")
        letter = None
        if kind == "presentación-otros":
            if not re.fullmatch(r"anexos carta anglo american sur s\.? ?a\.? " + ANNEX_DATE.pattern, name):
                continue
            key = (fields.get("Fecha"), name)
            parents = letters.get(key, set())
            check(len(parents) == 1 and key not in responses, "ambiguous daily letter")
            letter, = parents
            check(letter and re.fullmatch("20713[0-9]{8}", letter), "daily letter id")
        elif kind != "presentación-anexos" and not (kind == "otros-otros" and any(d in LEGACY for d in links)):
            continue
        check(valid, "ambiguous annex row")
        doc = links[0]
        published = datetime.strptime(fields["Fecha"], "%d-%m-%Y").date()
        if kind == "otros-otros":
            day = date(2026, 12, LEGACY[doc])
            if re.search(r"\d", name):
                check(annex_day(name, published) == day, "conflicting historical date")
        else:
            check(re.fullmatch("20714[0-9]{8}" if letter else "20712[0-9]{8}", doc), "annex id")
            if (fields["Fecha"], name) in responses:
                event("response_attachment", document=doc)
                continue
            day = annex_day(name, published)
        check(FIRST <= day <= published <= today, "annex date")
        check(documents.setdefault(doc, day) == day, "conflicting dates")
        filing = Filing(published, doc, letter)
        check(candidates.setdefault(day, filing) == filing, "ambiguous correction")
    check(candidates and len(candidates) <= 730, "empty listing")
    return candidates


def validate(snapshot):
    SCHEMA.validate(snapshot)
    seen, docs = set(), set()
    last = ""
    for batch in snapshot["batches"]:
        day = batch["day"]
        check(last < day <= batch["published"] <= datetime.now(CHILE).date().isoformat()
              and batch["document"] not in docs, "batch order")
        docs.add(batch["document"])
        if "letter" in batch:
            check(batch["letter"] not in docs, "duplicate letter")
            docs.add(batch["letter"])
        last = day
        check([s["station"] for s in batch["samples"]] == list(STATIONS), "station order")
        for sample in batch["samples"]:
            check(sample["sample"] not in seen and all(
                datetime.fromisoformat(sample[k]).astimezone(CHILE).date().isoformat() == day
                for k in ("sampledAt", "sheetAt")), "duplicate or date")
            seen.add(sample["sample"])
            check((sample["sampledAt"] != sample["sheetAt"]) == bool(sample["fieldReport"]), "time discrepancy")
            for r in sample["results"].values():
                check(r["ld"] <= r["lq"] and (r["lq"] == r["value"] if r["op"] == "<"
                      else r["lq"] <= r["value"]), "limits")


def update(old, candidates, download=fetch, full=False):
    prev = {b["day"]: b for b in old["batches"]} if old else {}
    check(set(prev).issubset(d.isoformat() for d in candidates), "listing shrank")
    batches = []
    count = 0
    for day, (published, doc, letter) in sorted(candidates.items()):
        current = prev.get(day.isoformat())
        check(not current or (current["document"] == doc and current.get("letter") == letter),
              "review replacement annex")
        if current and current["published"] == published.isoformat() and day < max(candidates) and not full:
            batches.append(current)
            continue
        count += 1
        check(count <= (FULL_LIMIT if full or not old else 8), "download budget")
        event("checking", document=doc, letter=letter)
        data = download(doc)
        digest = hashlib.sha256(data).hexdigest()
        if current and not letter and current["sha256"] == digest and current["published"] == published.isoformat() and not full:
            batches.append(current)
            continue
        check(not current or published.isoformat() >= current["published"], "revision order")
        batch = dict(day=day.isoformat(), published=published.isoformat(), document=doc,
                     sha256=digest, samples=extract(data, day, download(letter) if letter else None))
        if letter:
            batch["letter"] = letter
        if current and current != batch:
            event("correction", date=batch["day"], document=doc, replaces=current["document"])
        batches.append(batch)
    result = dict(version=1, case="MP-016-2026", matrix="Agua superficial cruda",
                  method="DI-212 v2 · ICP-MS", lab="ETFA 017-01", unit="mg/L", batches=batches)
    validate(result)
    return result


def to_csv(snap):
    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow("fecha_utc,fecha_chile,fecha_planilla_utc,informe_terreno,publicacion,estacion,muestra,matriz,parametro,operador,valor_o_limite,unidad,LD,LQ,metodo,laboratorio,expediente,anexo,hoja,fila,zip,sha256".split(","))
    for b in snap["batches"]:
        for s in b["samples"]:
            for name, (_, key) in PARAMETERS.items():
                r = s["results"][key]
                local = datetime.fromisoformat(s["sampledAt"]).astimezone(CHILE)
                writer.writerow([s["sampledAt"], local.isoformat(), s["sheetAt"], s["fieldReport"],
                    b["published"], s["station"], s["sample"], snap["matrix"], name, r["op"],
                    r["value"], snap["unit"], r["ld"], r["lq"], snap["method"], snap["lab"],
                    snap["case"], "2 / 3.3", "DatosMonitoreo", r["row"], HOST+DOWNLOAD+b["document"], b["sha256"]])
    return out.getvalue().encode()


def encode(obj):
    return (json.dumps(obj, ensure_ascii=False, indent=2, allow_nan=False)+"\n").encode()


def atomic(path, value):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        tmp.write(value)
        tmp.flush()
        os.fsync(tmp.fileno())
    os.chmod(tmp.name, 0o644)
    os.replace(tmp.name, path)


def save(snap, root, state, reviewed):
    raw = encode(snap)
    version = hashlib.sha256(raw).hexdigest()
    revision = dict(checkedAt=reviewed, version=version)
    contents = [raw, to_csv(snap), encode(revision)]
    # Immutable history outside the web root. Commit the pointer last.
    directory = state / "history" / version
    directory.mkdir(exist_ok=True, parents=True)
    for name, data in zip(FILES, contents):
        if not (directory/name).exists():
            atomic(directory/name, data)
        if not (root/name).exists() or (root/name).read_bytes() != data:
            atomic(root/name, data)
    return version


def run(root=PUBLIC, state=STATE, get=fetch, full=False, rollback=None):
    snapshot = root/"snapshot.json"
    old = json.loads(snapshot.read_bytes()) if snapshot.exists() else None
    if rollback:
        check(re.fullmatch("[a-f0-9]{64}", rollback), "version")
        path = state/"history"/rollback
        raw = (path/"snapshot.json").read_bytes()
        check(hashlib.sha256(raw).hexdigest() == rollback, "version mismatch")
        new = json.loads(raw)
        validate(new)
        stamp = json.loads((path/"revision.json").read_bytes())["checkedAt"]
    else:
        if old:
            validate(old)
        new = update(old, discover(get()), get, full)
        stamp = now()
    if old and old != new and not rollback:
        previous = root/"revision.json"
        check(previous.exists(), "previous revision")
        previous_stamp = json.loads(previous.read_text())["checkedAt"]
        original = hashlib.sha256(encode(old)).hexdigest()
        if not (state/"history"/original/"revision.json").exists():
            save(old, root, state, previous_stamp)
    version = save(new, root, state, stamp)
    event("rollback" if rollback else "reviewed", changed=new != old, version=version, days=len(new["batches"]))
    return version


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--full", action="store_true", help=f"Recheck up to {FULL_LIMIT} archives")
    parser.add_argument("--rollback", metavar="VERSION")
    targets = parser.add_mutually_exclusive_group()
    targets.add_argument("--publish", action="store_true")
    targets.add_argument("--local-preview", action="store_true", help="Pinned draft only, via authorized local Netlify CLI")
    args = parser.parse_args()
    STATE.mkdir(exist_ok=True)
    with (STATE/"lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        signal.alarm(900)
        version = run(full=args.full, rollback=args.rollback)
        if args.publish or args.local_preview:
            from worker.publish import publish
            publish(version, local_preview=args.local_preview)


if __name__ == "__main__":
    logging.disable(logging.CRITICAL)
    try:
        main()
    except Exception as err:
        failure("failed", err)
        sys.exit(1)
