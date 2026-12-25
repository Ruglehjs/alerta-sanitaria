"""ALERTA_POSTGRES_TEST=1 runs the mirror against an isolated local PostgreSQL."""
import json
import os
import shutil
import subprocess
import unittest
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from pathlib import Path
from tempfile import TemporaryDirectory

from deploy.database import mirror, query


ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"


@unittest.skipUnless(os.getenv("ALERTA_POSTGRES_TEST") == "1", "PostgreSQL local optativo")
class MirrorTransactionTest(unittest.TestCase):
    def setUp(self):
        if os.geteuid() == 0 or not all(shutil.which(cmd) for cmd in ("initdb", "pg_ctl", "psql")):
            self.skipTest("Se necesita PostgreSQL local y un usuario sin privilegios")
        # A short private directory keeps the Unix socket under the macOS path limit.
        self.work = Path(self.enterContext(TemporaryDirectory(prefix="alerta-pg-", dir="/tmp")))
        self.env = {"PATH": os.environ["PATH"], "HOME": str(self.work), "LC_ALL": "C"}
        cluster = self.work / "pgdata"
        subprocess.run(["initdb", "-D", cluster, "-N", "--no-locale", "-E", "UTF8",
                        "--auth-local=peer", "--auth-host=reject"], check=True,
                       env=self.env, stdout=subprocess.DEVNULL, timeout=60)
        with (cluster / "postgresql.conf").open("a") as out:
            out.write(f"\nlisten_addresses = ''\nunix_socket_directories = '{self.work}'\n")
        command = ["pg_ctl", "-D", cluster, "-w", "-t", "30"]
        subprocess.run([*command, "-l", self.work / "log", "start"], env=self.env,
                       check=True, stdout=subprocess.DEVNULL)
        self.addCleanup(subprocess.run, [*command, "-m", "fast", "stop"], env=self.env,
                        check=True, stdout=subprocess.DEVNULL)
        self.sql(b"CREATE DATABASE alerta;", db="postgres")
        for script in ("permissions.sql", "schema.sql", "002_publication.sql", "003_evidence.sql", "004_review.sql", "005_rivers.sql"):
            self.sql((mirror.ROOT / script).read_bytes())
        self.assertEqual(self.sql(b"SHOW listen_addresses;").strip(), b"")

    def sql(self, sql, *, db="alerta", error=None):
        # No inherited PG* variables, psql startup files or default socket paths.
        result = subprocess.run(["psql", "-XqAtw", "-v", "ON_ERROR_STOP=1", "-h", self.work,
                                 "-d", db], env=self.env, input=sql, capture_output=True, timeout=90)
        if error is None:
            self.assertEqual(result.returncode, 0, result.stderr[:500])
        else:
            self.assertNotEqual(result.returncode, 0)
            self.assertIn(error, result.stderr)
        return result.stdout

    def test_replay_reactivation_and_rollback(self):
        snapshot = PUBLIC / "data/snapshot.json"
        catalog = subprocess.check_output(
            ["node", ROOT / "scripts/export-database.mjs", "--editorial", snapshot],
            cwd=self.work, env=self.env, timeout=60,
        ).decode().strip()
        files = {path.relative_to(PUBLIC).as_posix(): path.read_bytes().decode()
                 for path in (snapshot, PUBLIC / "data/mediciones.csv",
                              *sorted((PUBLIC / "data/archivo").glob("*.json")))}
        timestamp = datetime.now(UTC).replace(microsecond=0) - timedelta(hours=1)
        revision = dict(checkedAt=timestamp.isoformat(), version=mirror.digest(files["data/snapshot.json"]))
        a = dict(commit="a" * 40, revision=revision, catalog=catalog, files=files, history={})
        b = dict(a, commit="b" * 40)

        def load(edition):
            package = mirror.prepare(edition)
            self.sql(mirror.transaction(package))
            restored = json.loads(self.sql(mirror.READBACK), parse_float=Decimal)
            return mirror.compare(edition, package["edition"], restored)

        first = load(a)
        self.assertEqual(first["reviews"], 1)
        self.assertGreater(first["thresholds"], 0)
        self.assertGreater(first["untimed"], 0)
        self.assertEqual(load(a), first)
        self.assertEqual(load(b)["reviews"], 2)
        self.assertEqual(load(a), dict(first, reviews=2))

        # A failed attempt must leave both the active pointer and the archive untouched.
        state = b"""
            SELECT edition, checked_at, imported_at, (SELECT count(*) FROM reviews),
                   (SELECT count(*) FROM editions), (SELECT count(*) FROM readings),
                   (SELECT count(*) FROM study_points), (SELECT count(*) FROM objects)
            FROM current_edition;
        """
        before = self.sql(state)
        rivers = dict(b, files=b["files"].copy())
        for name in ("casos", "muestras", "noticias"):
            src = ROOT / "src/rios" / (name + ".json")
            if src.exists():
                rivers["files"]["src/rios/" + src.name] = src.read_text()
        package = mirror.prepare(rivers)
        candidate = self.sql(mirror.transaction(package, preview=mirror.READBACK + query.PAGES))
        result = json.loads(query.validate(rivers, package, candidate))
        self.assertEqual(result["release"]["commit"], "b" * 40)
        self.assertEqual(self.sql(state), before, "A preview must never become active")
        # The SQL page boundaries must cover every original row exactly once.
        rows = {(p["study"], n) for p in result["selection"]["pages"] for n in p["positions"]}
        expected = {(s["id"], i + 1) for s in json.loads(catalog)["studies"]
                    for i in range(len(s["points"]))}
        self.assertEqual(rows, expected)
        self.assertTrue(any(page["page"] > 1 for page in result["selection"]["pages"]))
        sample = json.loads(catalog)
        sample.setdefault("reports", []).append(["2026-02-10","Oficial","DGA","Nota de prueba",
            "Ejemplo del Loa","https://example.org/loa","loa","2026-02-11","Página 2"])
        proposed = mirror.prepare(dict(rivers, commit="f"*40,
                                      catalog=json.dumps(sample, ensure_ascii=False)))
        row = self.sql(mirror.transaction(proposed, preview=b"""
            SELECT river, consulted, evidence FROM published_news_by_river
            WHERE source_url='https://example.org/loa';
        """))
        self.assertEqual(row, "loa|2026-02-11|Página 2\n".encode())
        self.assertEqual(self.sql(state), before)
        earlier = dict(revision, checkedAt=(timestamp - timedelta(hours=6)).isoformat())
        stale = mirror.prepare(dict(a, commit="c" * 40, revision=earlier))
        self.sql(mirror.transaction(stale), error=b"Inconsistent or stale edition")
        self.assertEqual(self.sql(state), before)

        broken = mirror.prepare(b)
        broken["objects"][revision["version"]] += "!"
        self.sql(mirror.transaction(broken), error=b"violates check constraint")
        self.assertEqual(self.sql(state), before)

        # Late corruption after validation. The SQL comparison runs after changing the pointer.
        changed = json.loads(catalog)
        changed["studies"][0]["points"][0]["method"] = "Dato alterado"
        for commit in (b["commit"], "d" * 40):
            # The second edition has no matching catalog in the database yet.
            with self.subTest(commit=commit):
                inconsistent = mirror.prepare(dict(a, commit=commit))
                inconsistent["catalog"] = json.dumps(changed)
                self.sql(mirror.transaction(inconsistent), error=b"Inconsistent or stale edition")
                self.assertEqual(self.sql(state), before)
        self.assertEqual(load(a), dict(first, reviews=2))

    def test_original_roundtrip_and_revisions(self):
        from deploy.database import archive, recover_review
        import hashlib
        from worker.originals import retain, retain_review
        from unittest.mock import patch
        import io
        queue = (self.work / "evidence").resolve()
        original = b"\0\\.\n" * 200000
        url = "https://dga.mop.gob.cl/ensayo.zip"
        first = retain(queue, url, original, "zip", rivers=["loa"])
        retain(queue, url, original, "zip", rivers=["loa"])
        second = retain(queue, url, b"correccion", "zip", rivers=["loa"])
        cli = ["psql", "-XqAtw", "-h", str(self.work), "-v", "ON_ERROR_STOP=1", "-d", "alerta"]
        note = retain_review(queue, 'cotejo', {'estado': 'pendiente', 'resultado': '<0,050'})
        with patch.object(archive, "PSQL", cli), patch.dict(os.environ, self.env, clear=True):
            self.assertEqual(archive.consume(queue)["capturas"], 4)
            self.assertEqual(list(queue.iterdir()), [])
            dest = io.BytesIO()
            self.assertEqual(archive.recover(first["sha256"], dest), len(original))
            self.assertEqual(dest.getvalue(), original)
        self.assertEqual(self.sql(b"SELECT sha256 FROM latest_private_reviews;").decode().strip(), note)
        self.assertEqual(self.sql(b"SELECT content->>'resultado' FROM latest_private_reviews;"), b"<0,050\n")
        self.sql(b"SET ROLE mirror_writer; SELECT * FROM latest_private_reviews;", error=b"permission denied")
        data = {"src/rios/"+name+".json":(ROOT/"src"/"rios"/(name+".json")).read_text()
                for name in ("casos","noticias","muestras")}
        missing = "https://sma.gob.cl/pendiente.pdf"
        data["catalog.json"] = json.dumps({
            "studies": [{"points": [{"url":url + "#page=1"}, {"url":url + "#page=2"}]}],
            "reports": [["2026-01-01","Oficial","SMA","Título","Resumen",missing]],
            "events": [
                {"refs":[["p1",url + "#page=1"],["p2",url + "#page=2"]]},
                {"refs":[["ficha",url],["anexo",missing],["local","/fuentes"]]},
                {"refs":[["local","/mediciones"]]},
            ],
        })
        draft = retain_review(queue, 'edicion-local', {"files":data, "photos":{}, "base":"a"*40,
                "sha256":{name: hashlib.sha256(text.encode()).hexdigest() for name,text in data.items()}})
        with patch.object(archive, "PSQL", cli), patch.dict(os.environ, self.env, clear=True):
            self.assertEqual(archive.consume(queue)["capturas"], 1)
            restored = self.work / "recuperada"
            self.assertEqual(recover_review.restore(draft,restored)["archivos"],len(data))
            for name, raw in data.items():
                self.assertEqual((restored/name).read_text(),raw)
            with self.assertRaises(FileExistsError):
                recover_review.restore(draft,restored)
        private = self.sql(b"SELECT kind,count(*) FROM private_river_records GROUP BY kind ORDER BY kind;")
        def count(key):
            return len(json.loads(data["src/rios/"+key+".json"]))
        events = sum(len(c["hitos"]) for c in json.loads(data["src/rios/casos.json"]))
        self.assertEqual(private.decode(),
                         f"hito|{events}\nmedicion|{count('muestras')}\nnoticia|{count('noticias')}\n")
        self.assertEqual(self.sql(b"SELECT DISTINCT sha256 FROM private_river_records;").decode().strip(), draft)
        self.sql(b"SET ROLE mirror_writer; SELECT * FROM private_river_records;", error=b"permission denied")
        coverage = (mirror.ROOT / "coverage.sql").read_bytes()
        report = self.sql(b"BEGIN READ ONLY;\n" + coverage + b"\nCOMMIT;").decode().splitlines()
        self.assertIn(f"{draft}|catalogo-general|medicion|2|2|0|0|0|{{}}", report)
        self.assertIn(f"{draft}|mapocho|noticia|1|0|0|1|0|{{{missing}}}", report)
        self.assertIn(f"{draft}|mapocho|hito|3|1|1|0|1|{{{missing}}}", report)
        self.sql(b"SET ROLE mirror_writer;\n" + coverage, error=b"permission denied")
        self.assertEqual(self.sql(b"SELECT count(*) FROM source_files;"), b"2\n")
        self.assertEqual(self.sql(b"SELECT count(*) FROM source_captures;"), b"3\n")
        self.assertEqual(self.sql(b"SELECT sha256 FROM last_source_copy;").decode().strip(), second["sha256"])
        self.assertEqual(self.sql(b"SELECT count(*) FROM current_edition;"), b"0\n")
        self.sql(b"SET ROLE mirror_writer; SELECT * FROM source_chunks;", error=b"permission denied")
