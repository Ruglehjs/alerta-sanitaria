import copy
import hashlib
import io
import json
import os
import unittest
import zipfile
from datetime import date, datetime
from email.message import Message
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch, MagicMock

from jsonschema import ValidationError
from worker.extract import archive, extract, MB, result
from worker.refresh import discover, encode, failure, run, fetch, validate, PUBLIC, save, update, FILES, to_csv
from worker.schedule import next_run

SNAP = json.loads((PUBLIC/"snapshot.json").read_bytes())
CACHE = Path(os.getenv("SNIFA_ARCHIVES", ".cache"))


def index(batches):
    rows = ["Expediente: MP-016-2026"]
    for b in batches:
        name = b.get("name", "Adjunto informe carta "+b["day"][-2:]+" de diciembre")
        kind = b.get("kind", "Otros-Otros" if b["day"] <= "2026-12-15" else "Presentación-Anexos")
        day = date.fromisoformat(b["published"]).strftime("%d-%m-%Y")
        rows.append(f'<tr><td data-label="Nombre Documento">{name}</td><td data-label="Tipo Documento">{kind}</td><td data-label="Fecha" nowrap>{day}</td><a href="/General/Descargar/{b["document"]}"></a></tr>')
    return ''.join(rows).encode()


class Worker(unittest.TestCase):
    def test_schema(self):
        validate(SNAP)
        self.assertEqual((PUBLIC/"mediciones.csv").read_bytes(), to_csv(SNAP))
        for key,value in [("unit","ppm"),("person","x"),("method","otro")]:
            with self.assertRaises(ValidationError):
                validate({**SNAP,key:value})

    def test_order_dup(self):
        for b in [SNAP["batches"][::-1],SNAP["batches"]*2]:
            with self.assertRaises(ValueError):
                validate({**SNAP,"batches":b})
        bad=copy.deepcopy(SNAP)
        bad["batches"][0]["samples"][0]["sample"]=bad["batches"][0]["samples"][1]["sample"]
        with self.assertRaises(ValueError):
            validate(bad)

    def test_invalid_archives(self):
        for name,body in [("../unsafe",b"x"),("a\\b",b"y"),("/etc/a",b"z"),("a",b"0"*MB)]:
            buf=io.BytesIO()
            with zipfile.ZipFile(buf,"w",compression=8) as z:
                z.writestr(name,body)
            with self.assertRaises(ValueError):
                archive(buf.getvalue())

    def test_competing_annex_workbooks(self):
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as z:
            for suffix in ("1221", "1222"):
                z.writestr("Anexo 2_Calidad Agua Superficial SF/3.3 Calidad Agua Superficial SF_"+suffix+".xlsx", b"x")
        with self.assertRaisesRegex(ValueError, "^annex$"):
            extract(buf.getvalue(), date(2026,12,22))

    def test_reject_mime_bytes_redirect(self):
        for status,kind,length in [(302,"text/html",1),(200,"text/plain",1),(200,"text/html",3*MB),(200,"text/html",50)]:
            resp=io.BytesIO(b"x")
            resp.status=status
            resp.headers=Message()
            resp.headers["Content-Type"]=kind
            resp.headers["Content-Length"]=str(length)
            with patch('worker.refresh.build_opener') as opener:
                opener.return_value.open.return_value=resp
                with self.assertRaises(ValueError):
                    fetch()

    def test_method_and_limits(self):
        row=dict(C="Puntual",D="Manganeso Total",E="88",F="0.0001",G="Menor a",J="mg/L",K="017-01",L="017-01",M="017-01")
        text="Manganeso total < 0,0001 mg/L 0,00004 0,0001 DI-212 versión 2, Metales totales y disueltos (ICP-MS)."
        _,read=result(text,row,5)
        self.assertEqual((read["op"],read["value"],read["ld"]),("<",0.0001,0.00004))
        for k,v in [("G","Igual"),("J","µg/L"),("F","0.1"),("E","87"),("M","000-00")]:
            with self.assertRaises(ValueError):
                result(text,{**row,k:v},5)
        with self.assertRaises(ValueError):
            result(text.replace("versión 2","versión 3"),row,5)

    def test_rollback_and_preservation(self):
        with TemporaryDirectory() as temp:
            root=Path(temp)
            state=root/"state"
            original=save(SNAP,root,state,"2026-12-22T00:00:00Z")
            before=[(root/f).read_bytes() for f in FILES]
            for get in [lambda d=None: b"unavailable",lambda d=None: index(SNAP["batches"]) if not d else b"truncated"]:
                with self.assertRaises(ValueError):
                    run(root,state,get)
                self.assertEqual([(root/f).read_bytes() for f in FILES],before)
            save({**SNAP,"batches":SNAP["batches"][:-1]},root,state,"2026-12-22T01:20:00Z")
            run(root,state,rollback=original)
            self.assertEqual([(root/f).read_bytes() for f in FILES],before)

    def test_listing(self):
        candidates=discover(index(SNAP["batches"]*2))
        self.assertEqual(len(candidates),len(SNAP["batches"]))
        with self.assertRaises(ValueError):
            update(SNAP,dict(list(candidates.items())[:-1]))
        self.assertEqual(discover(index(SNAP["batches"]).replace(b"Adjunto informe",b"Otro")),candidates)
        with self.assertRaises(ValueError):
            discover(index(SNAP["batches"]).replace(b"MP-016",b"MP-018"))

    def test_snifa_annex_titles_and_letters(self):
        rows = [
            dict(day="2026-12-20", published="2026-12-21", document="2071200009400"),
            dict(day="2026-12-21", published="2026-12-21", document="2071200009411",
                 name="Anexos carta 21 de diciembre de 2026"),
            dict(day="2026-12-22", published="2026-12-22", document="2071200009413",
                 name="Anexos carta del titular de fecha 22 de diciembre de 2026"),
        ]
        letters = [
            dict(rows[1], kind="Presentación-Reporte Titular", document="2071300009408"),
            dict(rows[1], kind="Presentación-Respuesta a requerimiento de información", document="2071100009409"),
            dict(rows[2], kind="Presentación-Reporte Titular", document="2071300009412", name="Adjunto informe carta 22 de diciembre"),
            dict(rows[2], kind="Otros-Otros", document="2072100009999"),
        ]
        expected = {date.fromisoformat(r["day"]): (date.fromisoformat(r["published"]), r["document"]) for r in rows}
        self.assertEqual(discover(index(letters+rows[::-1]+rows)), expected)
        self.assertEqual(discover(index([dict(rows[2], name="Anexo 2: AGUA  22 DICIEMBRE 2026 (titular)")])),
                         {date(2026,12,22): (date(2026,12,22), rows[2]["document"])})
        for name in ("", "Anexos", "21 y 22 de diciembre", "Anexo 21-22 de diciembre", "21 de diciembre al 22 de diciembre",
                     "22 de diciembre de 2025", "23 de diciembre", "32 de diciembre"):
            with self.subTest(name=name), self.assertRaises(ValueError):
                discover(index([rows[0],dict(rows[2], name=name)]))
        for conflict in (dict(rows[1], document="2071200009999", published="2026-12-22"),
                         dict(rows[2], document=rows[1]["document"]),dict(rows[1], document="2071300009408")):
            with self.assertRaises(ValueError):
                discover(index([rows[1],conflict]))
        with self.assertRaises(ValueError):
            discover(index(rows).replace(b"</a>", b'</a><a href="/General/Descargar/2071200009999"></a>'))

    def test_generic_class_requires_reviewed_id(self):
        legacy = dict(day="2026-12-14", published="2026-12-14", name="Reporte del titular", document="2072100009387")
        self.assertEqual(discover(index([legacy])), {date(2026,12,14): (date(2026,12,14), legacy["document"])})
        for change in (dict(document="2072100009999"), dict(name="Reporte del 13 de diciembre")):
            with self.assertRaises(ValueError):
                discover(index([dict(legacy, **change)]))

    def test_response_attachments_are_not_daily_monitoring(self):
        day = date(2026, 12, 21)
        daily = dict(day=day.isoformat(), published=day.isoformat(), document="2071200009411",
                     name="Anexos carta 21 de diciembre de 2026")
        title = ("CARTA ANGLO AMERICAN 21 DICIEMBRE. Entrega de información requerida "
                 "en el resuelvo cuarto, punto 1, de la Resolución Exenta N°3472")
        response = dict(daily, kind="Presentación-Respuesta a requerimiento de información",
                        document="2071100009409", name=title)
        attachment = dict(daily, document="2071200009415", name="Anexos " + title)
        for rows in ([daily, response, attachment], [attachment, response, daily]):
            self.assertEqual(discover(index(rows)), {day: (day, daily["document"])})
        with self.assertRaisesRegex(ValueError, "empty listing"):
            discover(index([response, attachment]))
        for changes in (dict(name="Otra carta"), dict(published="2026-12-22"),
                        dict(kind="Presentación-Reporte Titular"), dict(document="2071300009408")):
            with self.subTest(changes=changes), self.assertRaisesRegex(ValueError, "review annex date"):
                discover(index([daily, dict(response, **changes), attachment]))
        with self.assertRaisesRegex(ValueError, "ambiguous correction"):
            discover(index([response, attachment, daily, dict(daily, document="2071200009999")]))

    def test_failed_check_reports_the_parser_without_document_text(self):
        with patch("worker.refresh.event") as log:
            try:
                discover(index([dict(day="2026-12-21", published="2026-12-21",
                                     document="2071200009411", name="Título sin fecha")]))
            except ValueError as error:
                failure("pages_failed", error)
        log.assert_called_once()
        self.assertEqual(log.call_args.kwargs["stage"], "annex_day")
        self.assertEqual(set(log.call_args.kwargs), {"stage", "line", "kind"})

    def test_history_before_title_change(self):
        history = {**SNAP, "batches": [b for b in SNAP["batches"] if b["day"] <= "2026-12-20"]}
        self.assertEqual(hashlib.sha256(encode(history)).hexdigest(),
                         "db024ba94abfd034899c0844fe702f283bac4be2073e169fb372cb757934b2b6")
        self.assertTrue((PUBLIC/"mediciones.csv").read_bytes().startswith(to_csv(history)))
        listing = discover(index(history["batches"]))
        listing[date(2026,12,20)] = date(2026,12,22), "2071200009999"
        with self.assertRaisesRegex(ValueError, "review replacement"):
            update(history, listing, lambda doc: self.fail("unreviewed replacement"))

    def test_cron(self):
        timestamp=datetime.fromisoformat("2026-12-22T00:27:13Z").timestamp()
        wake=next_run(timestamp)
        self.assertEqual(wake,datetime.fromisoformat("2026-12-22T06:00:00Z").timestamp())
        self.assertEqual(next_run(wake)-wake,21600)

    def test_correction(self):
        old=copy.deepcopy(SNAP)
        b=old["batches"][-1]
        changed=b["samples"][0]["results"]["mn"]
        changed["value"]=1.2
        with patch("worker.refresh.extract",return_value=SNAP["batches"][-1]["samples"]):
            new=update(old,discover(index(SNAP["batches"])),lambda doc:b"replacement")
            self.assertEqual(len(new["batches"]),len(old["batches"]))
            self.assertEqual(new["batches"][-1]["samples"],SNAP["batches"][-1]["samples"])
            self.assertEqual(changed["value"],1.2)

    def test_no_publish_without_scope(self):
        from worker.publish import publish
        with patch.dict(os.environ, {"NETLIFY_SITE_ID":"wrong"}),patch("subprocess.run") as call:
            with self.assertRaises(ValueError):
                publish("version")
            call.assert_not_called()


@unittest.skipUnless(os.getenv("SNIFA_INTEGRATION"),"SNIFA_INTEGRATION=1 downloads official ZIPs or uses SNIFA_ARCHIVES")
class Official(unittest.TestCase):
    def file(self,doc):
        path=CACHE/doc
        return path.read_bytes() if path.is_file() else fetch(doc)

    def test_certified_archives(self):
        for day,doc,when,number,values in [
          (19,"2071200009398","13:44","72362-1/2026.0",[94.10,86.74,180,.087,.018,17.60]),
          (20,"2071200009400","13:06","72604-1/2026.0",[95.25,32.85,166,.138,.011,6.91]),
          (21,"2071200009411","13:59","73118-1/2026.0",[4.8,4.6,8.76,.0068,.0032,.002]),
          (22,"2071200009413","13:13","73681-1/2026.0",[3.3,3.12,5.58,.0044,.0032,.968])]:
            raw=self.file(doc)
            batch=next(b for b in SNAP["batches"] if b["document"]==doc)
            self.assertEqual(hashlib.sha256(raw).hexdigest(),batch["sha256"])
            samples=extract(raw,date(2026,12,day))
            self.assertEqual(samples,batch["samples"])
            point=samples[0]
            self.assertEqual((point["sample"],point["sampledAt"][11:16]),(number,when))
            self.assertEqual([point["results"][k]["value"] for k in ["mn","mnd","cu","cd","as","fe"]],values)

    def test_catch_up_and_repeat(self):
        history = {**SNAP, "batches": [b for b in SNAP["batches"] if b["day"] <= "2026-12-20"]}
        through22 = {**SNAP, "batches": [b for b in SNAP["batches"] if b["day"] <= "2026-12-22"]}
        listing = discover(index(through22["batches"]))
        new = update(history, listing, self.file)
        self.assertEqual(new, through22)
        self.assertEqual(update(new, listing, self.file), new)
        results = [r for b in new["batches"][12:] for s in b["samples"] for r in s["results"].values()]
        self.assertEqual((len(results), sum(r["op"] == "<" for r in results)), (70, 4))
        with self.assertRaisesRegex(ValueError, "annex date"):
            update(history, listing, lambda doc: self.file("2071200009413"))

    def test_idempotent(self):
        sub={**SNAP,"batches":[b for b in SNAP["batches"] if b["day"] in ("2026-12-19","2026-12-20")]}
        listing=discover(index(sub["batches"]))
        self.assertEqual(update(sub,listing,self.file),sub)
        self.assertEqual(update(None,listing,self.file),sub)
