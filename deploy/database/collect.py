"""Capture the verified Pages edition without access to Docker. Run as alerta-sanitaria."""
import fcntl
import hashlib
import json
import os
import re
import subprocess
import sys
from pathlib import Path

HOME = Path("/var/lib/alerta-sanitaria")
STATE = HOME / "state"
RUNTIME = Path("/opt/alerta-sanitaria/runtime")
EXPORT = Path(__file__).with_name("export-database.mjs")
TRIO = ("snapshot.json", "mediciones.csv", "revision.json")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read(path):
    require(path.is_file() and not path.is_symlink(), "Unexpected input file")
    return path.read_bytes().decode("utf-8")  # Keep the CSV's CRLF intact.


def sandbox(app, *command, folder=None):
    # The deployed code must never inherit the SSH environment, host network,
    # publisher credentials, host filesystem or the Docker socket.
    args = [RUNTIME / "sandbox/usr/bin/bwrap", "--die-with-parent", "--unshare-all",
            "--unshare-user", "--disable-userns", "--new-session", "--cap-drop", "ALL",
            "--ro-bind", "/usr", "/usr", "--symlink", "usr/bin", "/bin",
            "--symlink", "usr/lib", "/lib", "--symlink", "usr/lib64", "/lib64",
            "--proc", "/proc", "--dev", "/dev", "--tmpfs", "/tmp",
            "--ro-bind", RUNTIME / "node_modules/node-linux-x64/bin", "/node",
            "--ro-bind", RUNTIME / "python", "/venv",
            "--ro-bind", folder or STATE / "data", "/data"]
    for name in ("node_modules", "package.json", "worker", "public/data", "src"):
        args.extend(["--ro-bind", app / name, "/app/" + name])
    args += ["--ro-bind", EXPORT, "/app/scripts/export-database.mjs", "--chdir", "/app"]
    return subprocess.check_output([*args, *command], stdin=subprocess.DEVNULL, timeout=60,
                                   env={"PATH": "/node:/usr/bin:/bin", "HOME": "/tmp",
                                        "PYTHONDONTWRITEBYTECODE": "1", "CI": "true"})


def check_files(app, folder):
    sandbox(app, "/venv/bin/python", "-c",
            "from pathlib import Path; from worker.pages import checked; checked(Path('/data'))",
            folder=folder)


def capture(include_history=False):
    releases = HOME / "releases"
    # Same acquisition order as autodeploy.promote and worker.pages.cycle.
    with (STATE / "deploy.lock").open("rb") as deploy, (STATE / "lock").open("rb") as review:
        for lock in (deploy, review):
            fcntl.flock(lock, fcntl.LOCK_SH | fcntl.LOCK_NB)
        app = (releases / "current").resolve(strict=True)
        require(app.parent == releases and re.fullmatch("[0-9a-f]{40}", app.name),
                "Invalid current release")
        data = candidate(app.name, confirmed=True)
        history = {}
        if include_history:
            for folder in sorted((STATE / "history").iterdir()):
                require(re.fullmatch("[0-9a-f]{64}", folder.name) and not folder.is_symlink(),
                        "Unexpected history directory")
                check_files(app, folder)
                original = {key: read(folder / key) for key in TRIO}
                require(json.loads(original["revision.json"])["version"] == folder.name and
                        hashlib.sha256(original["snapshot.json"].encode()).hexdigest() == folder.name,
                        "Inconsistent historical snapshot")
                history[folder.name] = original
        return dict(data, history=history)


def candidate(sha, *, confirmed=False):
    """The publisher already holds both locks. Read only a specific release."""
    require(re.fullmatch(r"[0-9a-f]{40}", sha), "Invalid release")
    app = HOME / "releases" / sha
    require(app.resolve(strict=True) == app and app.is_dir(), "Unexpected release path")
    dist = HOME / "site/dist"
    data = STATE / "data"
    revision = json.loads(read(data / "revision.json"))
    receipt = None
    if confirmed:
        if (app / "worker/edition.py").exists():
            receipt = json.loads(read(dist / "series/edicion.json"))
            require(receipt["engine"] == "postgresql" and receipt["commit"] == sha
                    and receipt["version"] == revision["version"]
                    and receipt["checkedAt"] == revision["checkedAt"]
                    and re.fullmatch(r"[a-f0-9]{64}", receipt["edition"]),
                    "Receipt does not match the published edition")
            path = receipt["probe"]
            require(re.fullmatch(r"series/[a-f0-9]{64}\.json", path)
                    and hashlib.sha256(read(dist / path).encode()).hexdigest() == Path(path).stem,
                    "Inconsistent published page")
        require(json.loads(read(dist / "despliegue.json")) == {"sha": sha},
                "Deployment does not match the release")
        require(revision == json.loads(read(STATE / "published.json")),
                "The publisher has not verified this revision")
        for name in TRIO:
            require(read(dist / "data" / name) == read(data / name),
                    "Published and collected data differ")
    check_files(app, data)
    catalog = sandbox(app, "/node/node", "scripts/export-database.mjs", "--editorial",
                      "/data/snapshot.json").decode("utf-8").strip()
    files = source_files(app, data, dist if confirmed else None)
    return dict(commit=sha, revision=revision, catalog=catalog, files=files, history={}, receipt=receipt)


def source_files(app, data, dist=None):
    """Same public inputs in the Linux capture and the offline publisher."""
    files = {"data/" + name: read(data / name) for name in TRIO[:2]}
    sources = app / "public"
    for path in sorted((sources / "data").rglob("*.json")):
        name = path.relative_to(sources).as_posix()
        if name not in ("data/revision.json", "data/snapshot.json"):
            files[name] = read(path)
            if dist is not None:
                require(files[name] == read(dist / name), "Stale auxiliary source")
    if dist is not None:
        published = {p.relative_to(dist).as_posix() for p in (dist / "data").rglob("*.json")}
        require(published == {k for k in files if k.endswith(".json")} | {"data/revision.json"},
                "Unexpected published source")
    for folder in ("src/explorer/data", "src/rios"):
        for path in sorted((app / folder).glob("*.json")):
            files[path.relative_to(app).as_posix()] = read(path)
    for name in ("FoodStudy.tsx", "StudyNotes.tsx", "MapochoReport.tsx"):
        key = "src/components/" + name
        files[key] = read(app / key)
    return files


if __name__ == "__main__":
    require(os.getuid() != 0, "Refusing to evaluate application code as root")
    if len(sys.argv) == 3 and sys.argv[1] in ("--prepare", "--confirm"):
        captured = candidate(sys.argv[2], confirmed=sys.argv[1] == "--confirm")
    else:
        captured = capture("--history" in sys.argv)
    json.dump(captured, sys.stdout, ensure_ascii=False)
