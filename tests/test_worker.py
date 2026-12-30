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
from urllib.error import HTTPError, URLError

from jsonschema import ValidationError
from worker.extract import archive, extract, MB, result, verify_daily_report
from worker.refresh import Filing, discover, encode, failure, run, fetch, validate, PUBLIC, save, update, FILES, to_csv
from worker.schedule import next_run

SNAP = json.loads((PUBLIC/"snapshot.json").read_bytes())
CACHE = Path(os.getenv("SNIFA_ARCHIVES", ".cache"))


def index(batches):
    rows = ["Expediente: MP-016-2026"]

    def row(name, kind, day, document):
        rows.append(f'<tr><td data-label="Nombre Documento">{name}</td><td data-label="Tipo Documento">{kind}</td>'
                    f'<td data-label="Fecha" nowrap>{day}</td><a href="/General/Descargar/{document}"></a></tr>')

    for b in batches:
        day = date.fromisoformat(b["published"]).strftime("%d-%m-%Y")
        if b.get("letter"):
            title = "CARTA ANGLO AMERICAN SUR S.A " + b["day"][-2:] + " DE DICIEMBRE DE 2026"
            row(title, "Presentación-Reporte Titular", day, b["letter"])
            row("ANEXOS " + title, "Presentación-Otros", day, b["document"])
        else:
            name = b.get("name", "Adjunto informe carta "+b["day"][-2:]+" de diciembre")
            kind = b.get("kind", "Otros-Otros" if b["day"] <= "2026-12-15" else "Presentación-Anexos")
            row(name, kind, day, b["document"])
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
                opener.return_value.open.assert_called_once()

    @patch("worker.refresh.time.sleep")
    @patch("worker.refresh.build_opener")
    def test_slow_annex_restarts_from_scratch(self, opener, pause):
        doc = "2071400009425"
        broken = MagicMock()
        broken.__enter__.return_value = broken
        broken.status = 200
        broken.headers = Message()
        broken.headers["Content-Type"] = "application/zip"
        broken.read.side_effect = TimeoutError()
        fresh = io.BytesIO(b"complete")
        fresh.status = 200
        fresh.headers = broken.headers
        get = opener.return_value.open
        get.side_effect = [broken, fresh]
        self.assertEqual(fetch(doc), b"complete")
        broken.__exit__.assert_called_once()
        pause.assert_called_once_with(10)
        self.assertEqual(get.call_count, 2)
        for call in get.call_args_list:
            self.assertEqual(call.args[0].get_method(), "GET")
            self.assertEqual(call.args[0].full_url, "https://snifa.sma.gob.cl/General/Descargar/"+doc)
            self.assertEqual(call.kwargs["timeout"], 120)
        self.assertIsNot(get.call_args_list[0].args[0], get.call_args_list[1].args[0])

    @patch("worker.refresh.time.sleep")
    @patch("worker.refresh.build_opener")
    def test_download_retry_is_bounded_and_only_for_transport(self, opener, pause):
        get = opener.return_value.open
        for error, attempts in [(URLError(ConnectionResetError()), 2), (TimeoutError(), 2),
                                (URLError("certificate error"), 1),
                                (HTTPError("https://snifa.sma.gob.cl/", 429, "busy", {}, None), 1)]:
            with self.subTest(error=error):
                get.reset_mock()
                pause.reset_mock()
                get.side_effect = error
                with self.assertRaises(type(error)):
                    fetch("2071300009424")
                self.assertEqual(get.call_count, attempts)
                self.assertEqual(get.call_args.kwargs["timeout"], 40)
                self.assertEqual(pause.call_count, attempts-1)
                if isinstance(error, HTTPError):
                    error.close()

    @patch("worker.refresh.time.sleep")
    @patch("worker.refresh.build_opener")
    def test_small_index_has_one_short_retry(self, opener, pause):
        get = opener.return_value.open
        get.side_effect = URLError(TimeoutError())
        with self.assertRaises(URLError):
            fetch()
        self.assertEqual([c.kwargs["timeout"] for c in get.call_args_list], [8, 8])
        pause.assert_called_once_with(1)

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
        expected = {date.fromisoformat(r["day"]): Filing(date.fromisoformat(r["published"]), r["document"]) for r in rows}
        self.assertEqual(discover(index(letters+rows[::-1]+rows)), expected)
        self.assertEqual(discover(index([dict(rows[2], name="Anexo 2: AGUA  22 DICIEMBRE 2026 (titular)")])),
                         {date(2026,12,22): Filing(date(2026,12,22), rows[2]["document"])})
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
        self.assertEqual(discover(index([legacy])), {date(2026,12,14): Filing(date(2026,12,14), legacy["document"])})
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
            self.assertEqual(discover(index(rows)), {day: Filing(day, daily["document"])})
        with self.assertRaisesRegex(ValueError, "empty listing"):
            discover(index([response, attachment]))
        for changes in (dict(name="Otra carta"), dict(published="2026-12-22"),
                        dict(kind="Presentación-Reporte Titular"), dict(document="2071300009408")):
            with self.subTest(changes=changes), self.assertRaisesRegex(ValueError, "review annex date"):
                discover(index([daily, dict(response, **changes), attachment]))
        with self.assertRaisesRegex(ValueError, "ambiguous correction"):
            discover(index([response, attachment, daily, dict(daily, document="2071200009999")]))

    def test_other_attachment_requires_unique_daily_letter(self):
        day = date(2026,12,23)
        letter = dict(day=day.isoformat(), published=day.isoformat(), document="2071300009424",
                      kind="Presentación-Reporte Titular", name="CARTA ANGLO AMERICAN SUR S.A 23 DE DICIEMBRE DE 2026")
        annex = dict(letter, document="2071400009425", kind="Presentación-Otros", name="ANEXOS " + letter["name"])
        extra = dict(letter, document="2071300009426", published="2026-12-24",
                     name="CARTA ANGLO AMERICAN SUR S.A. 24 DE DICIEMBRE Complementa presentación de 21 de diciembre de 2026")
        others = [extra, dict(extra, document="2071400009427", kind="Presentación-Otros",
                              name="ANEXOS " + extra["name"]), dict(annex, name="Caudales internos 23 de diciembre")]
        expected = {day: Filing(day, "2071400009425", "2071300009424")}
        for rows in ([letter, annex], [annex, letter], [letter, annex, letter, annex]):
            self.assertEqual(discover(index(others + rows)), expected)
        for change in (dict(published="2026-12-24"), dict(name="CARTA ANGLO AMERICAN SUR S.A 22 DE DICIEMBRE DE 2026"),
                       dict(kind="Presentación-Respuesta a requerimiento de información"), dict(document="2071100009424")):
            with self.subTest(change=change), self.assertRaises(ValueError):
                discover(index([dict(letter, **change), annex]))
        for rows in ([letter], [annex], others, [letter, annex, dict(letter, document="2071300009999")],
                     [letter, annex, dict(annex, document="2071400009999")],
                     [letter, dict(annex, document="2071200009425")],
                     [letter, dict(annex, kind="Presentación-Anexos")]):
            with self.assertRaises(ValueError):
                discover(index(rows))

    def test_other_attachment_requires_two_matching_pdf_dates(self):
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as z:
            z.writestr("Reporte/Carta conductora.pdf", b"%PDF-cover")
            z.writestr("Reporte/Reporte diario.pdf", b"%PDF-report")
        letter = "Reporte diario 3291. Registros diarios correspondientes al día 23 de diciembre de 2026"
        report = "Reporte diario Res. Ex. SMA 3291/2026 Fecha: 23/12/2026"

        def verify(cover, title):
            with patch("worker.extract.PdfReader") as reader:
                reader.return_value.pages[0].extract_text.side_effect = [cover, title]
                verify_daily_report(archive(buf.getvalue()), "Reporte/Anexo 2/", date(2026,12,23), b"%PDF-cover")

        verify(letter, report)
        for cover, title in ((letter.replace("23", "22"), report), (letter, report.replace("23/", "24/")),
                             (letter, report.replace("3291", "3472")), (letter, report + " Fecha: 22/12/2026")):
            with self.subTest(cover=cover, title=title), self.assertRaises(ValueError):
                verify(cover, title)

    def test_other_attachment_preserves_history_and_provenance(self):
        history = {**SNAP, "batches": [b for b in SNAP["batches"] if b["day"] <= "2026-12-22"]}
        self.assertEqual(hashlib.sha256(encode(history)).hexdigest(),
                         "5702ecca05c1206626ca8b38df3a502fd7535d94ffd044ad69a454005fbfc41e")
        self.assertTrue((PUBLIC/"mediciones.csv").read_bytes().startswith(to_csv(history)))
        batch = next(b for b in SNAP["batches"] if b["day"] == "2026-12-23")
        self.assertEqual((batch["document"],batch["letter"]), ("2071400009425","2071300009424"))
        self.assertEqual(sum(len(s["results"]) for s in batch["samples"]), 35)
        for bad in ({k:v for k,v in batch.items() if k != "letter"}, dict(batch, letter=batch["document"]),
                    dict(batch, document="2071200009425")):
            with self.assertRaises(ValidationError):
                validate({**SNAP,"batches":[bad]})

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
        listing[date(2026,12,20)] = Filing(date(2026,12,22), "2071200009999")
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
          (22,"2071200009413","13:13","73681-1/2026.0",[3.3,3.12,5.58,.0044,.0032,.968]),
          (23,"2071400009425","14:35","74435-1/2026.0",[2.34,2.27,3.18,.003,.0024,.977])]:
            raw=self.file(doc)
            batch=next(b for b in SNAP["batches"] if b["document"]==doc)
            self.assertEqual(hashlib.sha256(raw).hexdigest(),batch["sha256"])
            samples=extract(raw,date(2026,12,day),self.file(batch["letter"]) if "letter" in batch else None)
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

    def test_other_attachment_content_and_replay(self):
        old = {**SNAP, "batches": [b for b in SNAP["batches"] if b["day"] <= "2026-12-22"]}
        current = {**SNAP, "batches": [b for b in SNAP["batches"] if b["day"] <= "2026-12-23"]}
        listing = discover(index(current["batches"]))
        self.assertEqual(update(old, listing, self.file), current)
        self.assertEqual(update(current, listing, self.file), current)
        def different_letter(doc):
            return b"%PDF-other" if doc.startswith("20713") else self.file(doc)
        for snapshot in (old, current):
            with self.assertRaisesRegex(ValueError, "different cover letter"):
                update(snapshot, listing, different_letter)

    def test_idempotent(self):
        sub={**SNAP,"batches":[b for b in SNAP["batches"] if b["day"] in ("2026-12-19","2026-12-20")]}
        listing=discover(index(sub["batches"]))
        self.assertEqual(update(sub,listing,self.file),sub)
        self.assertEqual(update(None,listing,self.file),sub)
