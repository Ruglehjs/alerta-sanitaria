"""Check the transcription against the original ACHIPIA tables, without any network access."""
import hashlib
import json
from pathlib import Path
import re
import sys

from pypdf import PdfReader


def verify(pdf, data):
    if hashlib.sha256(pdf.read_bytes()).hexdigest() != data["source"]["sha256"]:
        raise ValueError("El PDF no coincide con la minuta cotejada")
    reader = PdfReader(pdf)
    header = "Punto Hora " + " ".join(p["code"] for p in data["parameters"])
    if len(data["sites"]) != 4 or len(data["parameters"]) != 9:
        raise ValueError("Faltan estaciones o parámetros")
    for index, (page, end) in enumerate(((9, "Concentraciones en"), (10, "Mismas unidades"))):
        text = " ".join(reader.pages[page - 1].extract_text().split())
        table = text.split(header, 1)[1].split(end, 1)[0]
        # Los múltiplos de la NCh 1333 entre paréntesis no son lecturas.
        table = re.sub(r" \([0-9,]+×\)", "", table).replace("menor que ", "<")
        rows = []
        for site in data["sites"]:
            if len(site["samples"]) != 2:
                raise ValueError("Se esperan dos rondas por punto")
            sample = site["samples"][index]
            if sample["page"] != page or len(sample["values"]) != 9:
                raise ValueError("Página o cantidad de lecturas incorrecta")
            rows.append(f'{site["name"]} ({site["code"]}) {sample["time"]} ' + " ".join(sample["values"]))
        if " ".join(rows) != table.strip():
            raise ValueError(f"Hay diferencias con la tabla de la página {page}")
        print(f"Página {page} verificada · 4 muestras · 36 lecturas")


if __name__ == "__main__":
    dataset = Path(__file__).resolve().parents[1] / "public/data/riego.json"
    verify(Path(sys.argv[1]), json.loads(dataset.read_text(encoding="utf-8")))
