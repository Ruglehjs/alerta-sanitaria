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
from datetime import date, datetime, timezone
from html import unescape
from pathlib import Path
from urllib.request import build_opener, HTTPRedirectHandler, Request

from jsonschema import Draft7Validator, FormatChecker
from worker.extract import check, CHILE, extract, MB, PARAMETERS, STATIONS

BASE = Path(__file__).resolve().parents[1]
PUBLIC = BASE / "public/data"
STATE = BASE / "worker/state"
HOST = "https://snifa.sma.gob.cl"
INDEX = "/MedidaProvisional/Ficha/536"
DOWNLOAD = "/General/Descargar/"
FIRST = date(2026, 12, 9)
MONTHS = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()
SCHEMA = Draft7Validator(json.loads((PUBLIC / "schema.json").read_text()), format_checker=FormatChecker())
FILES = ("snapshot.json", "mediciones.csv", "revision.json")


def now():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def event(name, **fields):
    print(json.dumps(dict(at=now(), event=name, **fields)), flush=True)


class LocalOnly(HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise ValueError("redirect")


def fetch(document=None):
    check(document is None or re.fullmatch("207(?:12|21)[0-9]{8}", document), "document")
    path = DOWNLOAD+document if document else INDEX
    limit = (72 if document else 2)*MB
    types = ("application/x-zip-compressed", "application/zip") if document else ("text/html",)
    req = Request(HOST+path, headers={"User-Agent": "MedicionAgua/1.0", "Accept-Encoding": "identity"})
    with build_opener(LocalOnly).open(req, timeout=40) as response:
        length = int(response.headers.get("Content-Length", "0"))
        check(response.status == 200 and response.headers.get_content_type() in types
              and 0 <= length <= limit, "http headers")
        data = response.read(limit+1)
        check(0 < len(data) <= limit and (not length or len(data) == length), "http length")
        return data


def discover(data):
    html = unescape(data.decode("utf-8"))
    check("Expediente: MP-016-2026" in html, "case")
    candidates = {}
    today = datetime.now(CHILE).date()
    for block in html.split("<tr>")[1:]:
        row = block.split("</tr>")[0]
        fields = dict(re.findall(r'<td data-label="([^"]+)"[^>]*>([^<]*)</td>', row))
        name = fields.get("Nombre Documento", "").strip().lower()
        if not name:
            continue
        published = datetime.strptime(fields["Fecha"].strip(), "%d-%m-%Y").date()
        if published < FIRST:
            continue
        link = re.search(r'href="/General/Descargar/(\d{13})"', row)
        check(link, "missing link")
        doc = link[1]
        if doc == "2072100009374":  # Generic annex title, date checked in every certificate.
            day = FIRST
        elif doc == "2072100009387":
            day = date(2026, 12, 14)
        else:
            if not fields.get("Tipo Documento", "").endswith("-Anexos") and not name.startswith("adjunto informe"):
                continue
            m = re.fullmatch(r"adjunto informe carta (\d{1,2}) de ([a-z]+)", name)
            check(m and m[2] in MONTHS, "review annex title")
            month = MONTHS.index(m[2])+1
            day = date(published.year - int(month > published.month), month, int(m[1]))
        check(FIRST <= day <= published <= today and re.fullmatch("207(?:12|21)[0-9]{8}", doc), "date or id")
        previous = candidates.get(day)
        check(not previous or previous == (published, doc) or previous[0] < published, "ambiguous correction")
        candidates[day] = (published, doc)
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
    for day, (published, doc) in sorted(candidates.items()):
        current = prev.get(day.isoformat())
        if current and current["document"] == doc and current["published"] == published.isoformat() and day < max(candidates) and not full:
            batches.append(current)
            continue
        count += 1
        check(count <= (14 if full or not old else 8), "download budget")
        event("checking", document=doc)
        data = download(doc)
        digest = hashlib.sha256(data).hexdigest()
        if current and current["sha256"] == digest and current["document"] == doc and current["published"] == published.isoformat() and not full:
            batches.append(current)
            continue
        check(not current or published.isoformat() >= current["published"], "revision order")
        batch = dict(day=day.isoformat(), published=published.isoformat(), document=doc,
                     sha256=digest, samples=extract(data, day))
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
    parser.add_argument("--full", action="store_true", help="Recheck up to 14 archives")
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
        # External exception messages may include attached document contents.
        tb = sys.exc_info()[2]
        while tb.tb_next:
            tb = tb.tb_next
        event("failed", kind=type(err).__name__, stage=tb.tb_frame.f_code.co_name, line=tb.tb_lineno)
        sys.exit(1)
