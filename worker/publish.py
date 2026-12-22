"""Deploy only the checked static tree to this project's pinned site."""
import hashlib
import json
import os
import shutil
import subprocess
from tempfile import TemporaryDirectory
from pathlib import Path
from urllib.request import urlopen

from worker.extract import check

SITE = "4512bd70-f172-4548-83d2-974d4f1fa65d"
NAME = "alerta-sanitaria"


def publish(version, *, local_preview=False):
    from worker.refresh import BASE, PUBLIC, STATE, FILES, event, atomic
    if local_preview:
        check(json.loads((BASE/".netlify/state.json").read_text())["siteId"] == SITE, "wrong local project")
        mode = "preview"
    else:
        check(os.getenv("NETLIFY_SITE_ID") == SITE and os.getenv("NETLIFY_AUTH_TOKEN"), "worker credentials")
        mode = os.getenv("MEDICIONAGUA_TARGET")
    check(mode in ("production", "preview"), "target required")
    check((BASE/"dist/index.html").is_file(), "build required")
    with TemporaryDirectory() as tmp:
        stage = Path(tmp)/"site"
        shutil.copytree(BASE/"dist", stage)
        for f in FILES:
            shutil.copyfile(PUBLIC/f, stage/"data"/f)
        check(hashlib.sha256((stage/"data/snapshot.json").read_bytes()).hexdigest() == version, "snapshot changed")
        marker = STATE/("deployed-"+mode)
        # Skip identical builds within the same review slot. The revision clock
        # is the only change on a successful six-hour review without new data.
        digest = hashlib.sha256()
        for path in sorted(stage.rglob("*")):
            if not path.is_file():
                continue
            key = path.relative_to(stage).as_posix()
            check(key.startswith(("assets/", "photos/", "geo/", "data/")) or key in
                  ("index.html", "gota.svg", "aportes.html"), "unexpected file")
            digest.update(key.encode())
            if key != "data/revision.json":
                digest.update(hashlib.sha256(path.read_bytes()).digest())
        for src in (BASE / ".server", BASE / "netlify/functions"):
            check(src.is_dir(), "SSR build missing")
            for bundle in sorted(src.rglob("*")):
                if bundle.is_file():
                    digest.update(hashlib.sha256(bundle.read_bytes()).digest())
        from datetime import datetime
        checked = json.loads((stage/"data/revision.json").read_text())["checkedAt"]
        fingerprint = digest.hexdigest()+":"+str(int(datetime.fromisoformat(checked).timestamp()//21600))
        if marker.exists() and marker.read_text() == fingerprint:
            event("unchanged", target=mode)
            return
        cmd = ["netlify","deploy","--site",SITE,"--dir",str(stage),"--no-build","--json"]
        cmd += ["--prod"] if mode == "production" else ["--alias","revision"]
        result = subprocess.run(cmd, cwd=BASE, timeout=240, check=True, capture_output=True)
        response = json.loads(result.stdout)
        check(response["site_id"] == SITE, "site mismatch")
        host = ("revision--" if mode == "preview" else "")+NAME+".netlify.app"
        for item in ("index.html","data/snapshot.json","data/revision.json","data/mediciones.csv"):
            with urlopen("https://"+host+"/"+item, timeout=30) as remote:
                check(remote.read(10_000_000) == (stage/item).read_bytes(), "deployment mismatch")
        with urlopen("https://"+host+"/", timeout=30) as page:
            check(page.getheader("X-Alerta-Render") == "server" and checked.encode() in page.read(3000000), "SSR mismatch")
        atomic(marker, fingerprint.encode())
        event("verified", target=mode, version=version)
