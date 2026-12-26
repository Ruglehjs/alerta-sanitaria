"""Cotejo de los puntos adicionales, sin incorporarlos a la serie del recolector."""
import hashlib
import io
import json
import os
import re
import unittest
from datetime import datetime, timedelta
from pathlib import Path
from unittest.mock import patch

from pypdf import PdfReader

from worker import extract as annex
from worker.refresh import PUBLIC, fetch


@unittest.skipUnless(os.getenv("SNIFA_INTEGRATION"), "Requiere los anexos originales de la SMA")
class ImportantData(unittest.TestCase):
    def test_extra_molybdenum_pairs(self):
        points = json.loads(Path("src/datos/molibdeno.json").read_text())
        self.assertEqual(len({point["station"] for point in points}), 12)
        days = ("2026-12-20", "2026-12-21")
        for point in points:
            self.assertEqual(tuple(day["day"] for day in point["days"]), days)
        batches = json.loads((PUBLIC / "snapshot.json").read_bytes())["batches"]
        for index, day in enumerate(days):
            batch, = (batch for batch in batches if batch["day"] == day)
            path = Path(os.getenv("SNIFA_ARCHIVES", ".cache")) / batch["document"]
            data = path.read_bytes() if path.is_file() else fetch(batch["document"])
            self.assertEqual(hashlib.sha256(data).hexdigest(), batch["sha256"])
            with annex.archive(data) as z:
                sheet, = (n for n in z.namelist() if "3.3 Calidad" in n and n.endswith(".xlsx"))
                # Este filtro vive solo durante la lectura de las doce estaciones adicionales.
                names = tuple(p["site"] for p in points)
                with patch.object(annex, "STATIONS", names):
                    rows = {i: row for i, row in annex.monitoring_rows(annex.read(z, sheet))
                            if row["D"] == "Molibdeno Total"}
                self.assertEqual(len(rows), 12)
                report, = (n for n in z.namelist() if "Reporte diario MUT" in n and n.endswith(".pdf"))
                document = PdfReader(io.BytesIO(annex.read(z, report)))
                text = " ".join(" ".join(p.extract_text().split()) for p in document.pages[9:11])
                for point in points:
                    with self.subTest(day=day, station=point["station"]):
                        recorded = point["days"][index]
                        row = rows.pop(recorded["row"])
                        self.assertEqual((row["A"], row["N"]), (point["site"], recorded["sample"]))
                        time = datetime(1899, 12, 30) + timedelta(minutes=round(float(row["H"]) * 1440))
                        self.assertEqual(time.strftime("%Y-%m-%d %H:%M"), day + " " + recorded["time"])
                        suffix = recorded["sample"].replace("/", "-").replace(".", "_") + ".pdf"
                        name, = (n for n in z.namelist() if "Informe de Análisis" in n and n.endswith(suffix))
                        cert = PdfReader(io.BytesIO(annex.read(z, name))).pages[0].extract_text().replace("\xa0", " ")
                        self.assertIn(f'Muestra: {recorded["sample"]} - ({point["code"]})', cert)
                        self.assertIn(time.strftime("Fecha y hora de Muestreo: %d-%m-%Y %H:%M"), cert)
                        self.assertIn("Tipo de Servicio: Acreditado", cert)
                        key, result = annex.result(cert, row, recorded["row"])
                        self.assertEqual((key, result["ld"], result["lq"]), ("mo", 0.00001, 0.00002))
                        self.assertEqual(result["op"], "<" if recorded["result"].startswith("<") else "=")
                        self.assertEqual(result["value"], float(recorded["result"].lstrip("<").replace(",", ".")))
                        table = text.split(f'Tabla {recorded["table"]}. ')[1].split("Fuente:")[0]
                        stations = re.findall(r'([A-Za-z0-9-]+(?: Piches)?) \(9-\s*([0-9]+)\)', table)
                        col = stations.index((point["station"], point["code"][2:]))
                        values = table.split("Molibdeno mg/L ")[1].split()
                        self.assertEqual(values[col], recorded["result"])
                        self.assertEqual(re.findall(r'(\d{5})-\s*1/2026\.0', table)[col], recorded["sample"][:5])
                self.assertFalse(rows)
