"""Build proposed news in a disposable checkout without login or GitHub credentials."""
import json
import os
import re
import subprocess
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo


def render(source, stories, day):
    if not 1 <= len(stories) <= 4:
        raise ValueError("cantidad de noticias")
    rows = []
    for item in stories:
        url = urlsplit(item["url"])
        if (url.scheme != "https" or not url.hostname or url.username or item["url"] in source
                or item["category"] not in {"Oficial", "Prensa", "Empresa"}
                or date.fromisoformat(item["published"]) > day):
            raise ValueError("noticia duplicada o inválida")
        fields = [item[k] for k in ("published", "category", "source", "headline", "summary", "url")]
        for field, limit in zip(fields, [10, 10, 100, 140, 420, 600]):
            if not field.strip() or len(field) > limit or re.search(r"[<>\x00-\x1f]", field):
                raise ValueError("texto fuera del formato editorial")
        rows.append("  [\n" + "".join("    " + json.dumps(f, ensure_ascii=False) + ",\n" for f in fields) + "  ],\n")
    marker = "const reports = [\n"
    if source.count(marker) != 1:
        raise ValueError("cambió la estructura de Noticias")
    source, n = re.subn(r"const editionDate = '[0-9-]+'", f"const editionDate = '{day}'", source)
    if n != 1:
        raise ValueError("fecha de edición no encontrada")
    return source.replace(marker, marker + "".join(rows))


def main():
    state = Path(os.environ["STATE_DIRECTORY"])
    data = json.loads((Path(os.environ["CREDENTIALS_DIRECTORY"]) / "entrega").read_text())
    meta, patch = state / "meta", state / "delta"
    meta.write_text("skip\n")
    patch.write_bytes(b"")
    if not data["stories"]:
        print("Sin novedades para entregar")
        return
    now = datetime.now(timezone.utc)
    if not timedelta() <= now - datetime.fromisoformat(data["reviewedAt"]) < timedelta(hours=2):
        raise ValueError("revisión caducada")
    with TemporaryDirectory() as directory:
        def command(*args, capture=False):
            return subprocess.run(args, cwd=directory, check=True,
                                  stdout=subprocess.PIPE if capture else None).stdout

        def git(*args):
            return command("git", *args, capture=True).decode().strip()

        git("clone", "-q", "--depth=1", "--branch", "main", "--single-branch",
            "https://github.com/Ruglehjs/alerta-sanitaria.git", ".")
        base = git("rev-parse", "HEAD")
        if base != data["main"]:
            raise ValueError("main cambió tras la revisión")
        path = Path(directory) / "src/reports.ts"
        path.write_text(render(path.read_text(), data["stories"], now.astimezone(ZoneInfo("America/Santiago")).date()))
        git("add", "--", "src/reports.ts")
        git("diff", "--cached", "--check")
        tree = git("write-tree")
        delta = command("git", "diff", "--cached", "--binary", capture=True)
        command("npm", "ci", "--ignore-scripts", "--no-audit", "--no-fund", "--prefer-offline")
        for test in ("lint", "build:pages", "qa:local"):
            command("npm", "run", test)
        git("diff", "--exit-code")
        if git("write-tree") != tree:
            raise ValueError("cambios durante las pruebas")
        patch.write_bytes(delta)
        meta.write_text(f"noticias/linux-{tree[:16]} {base} {base} {tree}\n")


if __name__ == "__main__":
    main()
