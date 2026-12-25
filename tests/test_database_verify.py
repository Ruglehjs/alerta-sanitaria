import copy
import json
import unittest
from decimal import Decimal
from pathlib import Path
from tempfile import TemporaryDirectory

from deploy.database.verify import verify_sources


DOCUMENT = "2071200009393"
CSV = (
    "fecha_utc,fecha_chile,fecha_planilla_utc,informe_terreno,publicacion,estacion,muestra,"
    "matriz,parametro,operador,valor_o_limite,unidad,LD,LQ,metodo,laboratorio,expediente,"
    "anexo,hoja,fila,zip,sha256\r\n"
    "2026-12-17T13:48:00Z,2026-12-17T10:48:00-03:00,2026-12-17T13:26:00Z,acta.pdf,"
    "2026-12-17,RM-LA,diaria,Agua superficial cruda,Manganeso Disuelto,<,0.00018,mg/L,"
    "6e-05,0.00018,ICP-MS,ETFA 017-01,MP-016-2026,2 / 3.3,DatosMonitoreo,83,"
    f"https://snifa.sma.gob.cl/General/Descargar/{DOCUMENT},{'0' * 64}\r\n"
).encode()


class DatabaseVerify(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.archive = Path(temp.name)
        self.path = self.archive / "RM-LA-mn.json"
        history = dict(document=DOCUMENT, published="2026-12-17", sheet="DatosMonitoreo",
                       station="RM-LA", metal="mn", method=None, unit="mg/L", region="America/Santiago")
        history["readings"] = [
            dict(at="2026-12-08T10:38", lab="017-01", sample=sample, row=row, op="=", value=2.12)
            for sample, row in [("a", 83), ("b", 84)]
        ]
        self.path.write_text(json.dumps(history))
        base = dict(site="RM-LA", source="SNIFA · " + DOCUMENT, published="2026-12-17",
                    dateLabel="Publicado", url="https://snifa.sma.gob.cl/General/Descargar/" + DOCUMENT,
                    unit="mg/L")
        self.daily = dict(**base, study="sma", day="2026-12-17", time="10:48", row=83,
                          sample="diaria", parameter="mnd", parameterLabel="Manganeso disuelto",
                          value=None, raw="<0,00018", limit=0.00018, ld=0.00006, lq=0.00018,
                          method="ICP-MS", note="El certificado y el acta de terreno señalan las 10:48. "
                          "La planilla registra las 10:26.")
        self.historical = [
            dict(**base, study="arc017-01", day="2026-12-08", time="10:38", row=row,
                 sample=sample, parameter="mn", parameterLabel="Manganeso total", value=2.12,
                 limit=None, raw="2,12", method="Sin informar")
            for sample, row in [("b", 84), ("a", 83)]
        ]
        self.catalog = {"studies": [
            dict(id="sma", area="rio", mode="daily", points=[self.daily]),
            dict(id="arc017-01", area="rio", mode="spot", points=self.historical),
        ]}

    def test_same_time_distinct_samples_and_overlapping_workbook_rows(self):
        self.assertEqual(verify_sources(self.catalog, CSV, self.archive), {"sma": 1, "archive": 2})

    def test_daily_precision_sign_and_traceability(self):
        for change in (
            dict(value=0.00018, limit=None), dict(limit=Decimal("0.00018000000000000001")),
            dict(raw="0,00018"), dict(raw="<0,0018"), dict(ld=0.00001), dict(lq=0.00002),
            dict(parameter="mn"), dict(parameterLabel="Manganeso total"), dict(site="SF-PMS"),
            dict(time="10:26"), dict(note=None), dict(row=84), dict(sample="otra"),
            dict(day="2026-12-16"), dict(published="2026-12-18"), dict(unit="µg/L"),
            dict(url="otro"), dict(source="otra"), dict(method="otro"),
        ):
            with self.subTest(change=change), self.assertRaises(ValueError):
                catalog = copy.deepcopy(self.catalog)
                catalog["studies"][0]["points"][0].update(change)
                verify_sources(catalog, CSV, self.archive)

    def test_same_counts_but_duplicated_reading(self):
        self.historical[1] = self.historical[0]
        with self.assertRaisesRegex(ValueError, "duplicada"):
            verify_sources(self.catalog, CSV, self.archive)

    def test_missing_archive_row(self):
        self.historical.pop()
        with self.assertRaisesRegex(ValueError, "Faltan 1"):
            verify_sources(self.catalog, CSV, self.archive)

    def test_different_lab_and_duplicate_source(self):
        doc = json.loads(self.path.read_text())
        doc["readings"][0]["lab"] = "023-01"
        self.path.write_text(json.dumps(doc))
        with self.assertRaisesRegex(ValueError, "study"):
            verify_sources(self.catalog, CSV, self.archive)
        doc["readings"].append(doc["readings"][0])
        self.path.write_text(json.dumps(doc))
        with self.assertRaisesRegex(ValueError, "duplicado"):
            verify_sources(self.catalog, CSV, self.archive)

    def test_reject_inconsistent_csv_or_missing_history(self):
        for data in (CSV.replace(b"10:48", b"13:48"), CSV.replace(b",<,", b",>,"),
                     CSV.replace(b"acta.pdf", b""), CSV + CSV.splitlines(keepends=True)[1]):
            with self.subTest(data=data), self.assertRaises(ValueError):
                verify_sources(self.catalog, data, self.archive)
        self.path.unlink()
        with self.assertRaisesRegex(ValueError, "vacío"):
            verify_sources(self.catalog, CSV, self.archive)
