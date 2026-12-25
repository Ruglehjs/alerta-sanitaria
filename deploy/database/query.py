"""One request over a private Unix socket. All SQL and executables come from /opt."""
import json
import os
import re
import subprocess
import sys
from decimal import Decimal
from pathlib import Path

if __package__:
    from . import mirror
else:
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import mirror

PAGES = b"""
SELECT jsonb_build_object(
    'pages', (SELECT jsonb_agg(to_jsonb(s) ORDER BY study, site, parameter, page)
              FROM current_series_pages s),
    'cases', coalesce((SELECT jsonb_agg(body ORDER BY position) FROM current_rivers), '[]'),
    'news', coalesce((SELECT jsonb_agg(body ORDER BY position) FROM current_river_news), '[]'),
    'samples', coalesce((SELECT jsonb_agg(body ORDER BY position) FROM current_river_samples), '[]')
);
"""


def request(raw):
    if len(raw) > 512:
        raise ValueError("Unexpected request size")
    data = json.loads(raw)
    fields = {"action", "sha", "version"}
    confirm = data["action"] == "confirm"
    if confirm:
        fields.add("edition")
    if (set(data) != fields or data["action"] not in ("prepare", "confirm")
            or not re.fullmatch("[0-9a-f]{40}", data["sha"])
            or not re.fullmatch("[0-9a-f]{64}", data["version"])
            or (confirm and not re.fullmatch("[0-9a-f]{64}", data["edition"]))):
        raise ValueError("Invalid release identifier")
    return data


def validate(data, package, output):
    # psql emits one JSON value per line. Preserve exact decimal digits for Node.
    edition, pages = output.rstrip(b"\n").split(b"\n")
    result = json.loads(edition, parse_float=Decimal)
    mirror.compare(data, package["edition"], result)
    selection = json.loads(pages, parse_float=Decimal)
    for name, field in (("casos", "cases"), ("muestras", "samples"), ("noticias", "news")):
        body = data["files"].get("src/rios/" + name + ".json", "[]")
        mirror.require(selection[field] == json.loads(body, parse_float=Decimal),
                       "National records differ after import")
    mirror.require(all(0 < len(page["positions"]) <= 25 for page in selection["pages"])
                   and sum(len(page["positions"]) for page in selection["pages"]) == result["readings"],
                   "Incorrect page inventory")
    return b'{"release":' + edition + b',"selection":' + pages + b'}\n'


def query(info):
    confirm = info["action"] == "confirm"
    command = ["runuser", "-u", "alerta-sanitaria", "--", "/usr/bin/python3", "-I", "-B",
               mirror.ROOT / "collect.py", "--confirm" if confirm else "--prepare", info["sha"]]
    data = json.loads(subprocess.check_output(command, timeout=135, stdin=subprocess.DEVNULL))
    package = mirror.prepare(data)
    mirror.require(data["commit"] == info["sha"] and data["revision"]["version"] == info["version"],
                   "Unexpected release")
    if confirm:
        mirror.require(package["edition"] == info["edition"], "Edition changed after upload")
        subprocess.run(mirror.PSQL, input=mirror.transaction(package), stdout=subprocess.DEVNULL,
                       check=True, timeout=150)
        return json.dumps({"confirmed": package["edition"]}).encode()
    preview = mirror.transaction(package, preview=mirror.READBACK + PAGES)
    output = subprocess.check_output(mirror.PSQL, input=preview, timeout=150)
    return validate(data, package, output)


if __name__ == "__main__":
    os.umask(0o077)
    # Input is the bounded identifier only. Never accept paths, SQL, credentials,
    # arbitrary file contents, or a command from the publisher.
    info = request(sys.stdin.buffer.read(513))
    sys.stdout.buffer.write(query(info))
