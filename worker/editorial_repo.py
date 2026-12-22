"""Read a fresh, disposable Git snapshot. Never execute repository code during research."""
import os
import re
import subprocess
from tempfile import TemporaryDirectory

REPO = "https://github.com/Ruglehjs/alerta-sanitaria.git"
MAIN = "refs/heads/main"


def snapshot(*, pending=False):
    with TemporaryDirectory() as tmp:
        def git(*args):
            return subprocess.check_output(["git", *args], cwd=tmp, timeout=75, text=True,
                                           env={**os.environ, "GIT_TERMINAL_PROMPT": "0"})

        git("init", "-q", "--bare")
        refs = [f"{MAIN}:{MAIN}"]
        if pending:
            refs.append("refs/heads/noticias/*:refs/heads/noticias/*")
        git("fetch", "-q", "--no-tags", "--depth=1", REPO, *refs)
        sha = git("rev-parse", "--verify", MAIN).strip()
        reports = git("show", sha + ":src/reports.ts")
        if "const reports = [\n" not in reports:
            raise ValueError("cambió la estructura de Noticias en main")
        if not pending:
            events = git("show", sha + ":src/events.ts")
            sources = git("show", sha + ":src/sources.ts")
            return {"main": sha, "noticias": reports.split("export const categories")[0][:20000],
                    "hitos": re.findall(r"^    title: (.+)", events, re.M)[-20:],
                    "referencias": sources[:6000]}

        heads = git("for-each-ref", "--sort=-committerdate", "--format=%(refname)", "refs/heads/noticias").splitlines()
        rows = {}
        for ref in [MAIN, *heads[:12]]:
            text = reports if ref == MAIN else git("show", ref + ":src/reports.ts")
            for row in text.split("  [\n")[1:]:
                rows.setdefault(row.split("  ],")[0].strip()[:750], None)
        return {"main": sha, "rows": list(rows)[:120]}
