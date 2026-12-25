"""Persist a verified release. No publisher credentials."""
import argparse
import base64
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
from datetime import UTC, datetime
from decimal import Decimal
from pathlib import Path

if __package__:
    from .verify import verify_sources
else:
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from verify import verify_sources

ROOT = Path(__file__).resolve().parent
PSQL = ("docker", "exec", "-i", "--user", "postgres", "alerta-sanitaria-db",
        "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-d", "alerta")


def require(ok, message):
    if not ok:
        raise ValueError(message)


def digest(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def compare_sources(catalog, files):
    with tempfile.TemporaryDirectory() as tmp:
        archive = Path(tmp)
        for name, contents in files.items():
            if name.startswith("data/archivo/"):
                require(re.fullmatch(r"data/archivo/[A-Za-z0-9_-]+\.json", name), "Invalid filename")
                (archive / Path(name).name).write_bytes(contents.encode("utf-8"))
        return verify_sources(catalog, files["data/mediciones.csv"].encode("utf-8"), archive)


def prepare(data):
    revision, files = data["revision"], data["files"]
    require(re.fullmatch("[a-f0-9]{40}", data["commit"]), "Missing release")
    require(datetime.fromisoformat(revision["checkedAt"]) <= datetime.now(UTC), "Future review")
    require(digest(files["data/snapshot.json"]) == revision["version"], "Wrong snapshot version")
    catalog = json.loads(data["catalog"], parse_float=Decimal)
    require(set(catalog) == {"studies", "events", "reports"} and all(catalog.values()), "Invalid catalog")
    compare_sources(catalog, files)
    objects = {digest(body): body for body in files.values()}
    manifest = {path: digest(body) for path, body in files.items()}
    snapshots = {revision["version"]: manifest["data/mediciones.csv"]}
    history = {}
    for key, original in data["history"].items():
        history[key] = json.loads(original["revision.json"])
        csv = digest(original["mediciones.csv"])
        require(history[key]["version"] == key == digest(original["snapshot.json"]) and
                snapshots.setdefault(key, csv) == csv, "History mismatch")
        objects[key] = original["snapshot.json"]
        objects[csv] = original["mediciones.csv"]
    # checkedAt belongs to a review, not the content identity.
    identity = dict(commit=data["commit"], files=manifest, catalogHash=digest(data["catalog"]))
    edition = digest(json.dumps(identity, sort_keys=True))
    if data.get("receipt") is not None:
        receipt = data["receipt"]
        require(receipt["edition"] == edition
                and receipt["readings"] == sum(len(s["points"]) for s in catalog["studies"])
                and receipt["riverReadings"] == len(json.loads(files["src/rios/muestras.json"]))
                and receipt.get("riverNews", 0) == (
                    len(json.loads(files.get("src/rios/noticias.json", "[]")))
                    + sum(1 for row in catalog["reports"] if len(row) > 6 and row[6] != "mapocho"))
                and receipt["rivers"] == len(json.loads(files["src/rios/casos.json"])),
                "The active edition is not the verified database release")
    return dict(**identity, edition=edition, revision=revision, objects=objects, snapshots=snapshots,
                catalog=data["catalog"], history=history)


def transaction(package, *, preview=None):
    # Base64 confines application data to one COPY record. Never interpret data as SQL or psql.
    record = base64.b64encode(json.dumps(package, ensure_ascii=False).encode("utf-8"))
    # Expose candidate rows only to this transaction. The public pointer never
    # moves during rendering or on a failed upload.
    finish = b"COMMIT;" if preview is None else preview + b"\nROLLBACK;"
    return (b"BEGIN; SET LOCAL ROLE mirror_writer; SET LOCAL statement_timeout='90s';\n"
            b"CREATE TEMP TABLE input(payload text) ON COMMIT DROP;\nCOPY input FROM STDIN;\n"
            + record + b"\n\\.\n" + (ROOT / "import.sql").read_bytes() + b"\n" + finish + b"\n")


READBACK = b"""
SET ROLE mirror_writer;
SELECT jsonb_build_object('edition', c.edition, 'catalog', (SELECT catalog FROM active_catalog),
    'checkedAt', c.checked_at, 'commit', c.commit_sha, 'version', c.version,
    'files', (SELECT jsonb_object_agg(path, body) FROM documents JOIN objects USING (hash)
              WHERE edition = c.edition),
    'cuts', (SELECT count(*) FROM snapshots),
    'reviews', (SELECT count(*) FROM reviews),
    'readings', (SELECT count(*) FROM current_readings),
    'thresholds', (SELECT count(*) FROM current_readings WHERE threshold IS NOT NULL),
    'untimed', (SELECT count(*) FROM current_readings WHERE local_time IS NULL))
FROM current_edition c;
"""


def compare(data, edition, result):
    catalog = result.pop("catalog")
    files = result.pop("files")
    require(result["edition"] == edition and result["commit"] == data["commit"]
            and result["version"] == data["revision"]["version"]
            and datetime.fromisoformat(result["checkedAt"]) == datetime.fromisoformat(data["revision"]["checkedAt"]),
            "Database has a different edition")
    require(catalog == json.loads(data["catalog"], parse_float=Decimal), "Catalog differs after import")
    require(files == data["files"], "Files differ after import")
    result.update(compare_sources(catalog, files))
    require(sum(len(s["points"]) for s in catalog["studies"]) == result["readings"], "Count mismatch")
    result.update(studies=len(catalog["studies"]), events=len(catalog["events"]),
                  reports=len(catalog["reports"]), documents=len(files),
                  csv=digest(files["data/mediciones.csv"]))
    return result


def run(history=False, check=False):
    args = ["runuser", "-u", "alerta-sanitaria", "--", "/usr/bin/python3", "-I", ROOT / "collect.py"]
    if history:
        args.append("--history")
    data = json.loads(subprocess.check_output(args, timeout=135, stdin=subprocess.DEVNULL))
    package = prepare(data)
    if not check:
        subprocess.run(PSQL, input=transaction(package), check=True, timeout=150)
    raw = subprocess.check_output(PSQL, input=READBACK, timeout=90)
    return compare(data, package["edition"], json.loads(raw, parse_float=Decimal))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--history", action="store_true", help="Also retain pre-migration snapshot/CSV pairs")
    mode.add_argument("--check", action="store_true", help="Read-only comparison against the release")
    options = parser.parse_args()
    os.umask(0o077)
    print(json.dumps(run(options.history, options.check), sort_keys=True))
