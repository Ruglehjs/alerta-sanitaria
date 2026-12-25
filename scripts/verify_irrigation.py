"""Check the transcription against the original ACHIPIA tables, without any network access."""
import argparse
import hashlib
import json
from pathlib import Path
import re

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


def row_text(text):
    """Las referencias entre paréntesis y la separación del operador no son resultados."""
    return re.sub(r" \((?:cumple|[0-9,]+×)\)", "", text).replace("< ", "<")


def page_text(reader, page):
    return " ".join(reader.pages[page - 1].extract_text().split())


def complements(reader, campaign):
    """Extrae solo magnitudes cuya fracción se comprobó en la misma toma."""
    def field(page, pattern):
        text = row_text(page_text(reader, page))
        match = re.search(pattern, text)
        if not match:
            raise ValueError(f"{campaign} · revisar la página {page}")
        return match.groups()

    if campaign == "C24":
        total, bound = field(10, r"Las Mercedes el aluminio total es ([\d,]+) mg/L .*?"
                                 r"Mallarauco el aluminio total .*?\((<[\d,]+) mg/L\)")
        mn, cu = field(12, r"manganeso de la bocatoma .*?disuelto \(([\d,]+) de .*?"
                           r"cobre disuelto \(([\d,]+) mg/L\)")
        return {("BC7", "Al"): (10, total), ("MAL", "Al"): (10, bound),
                ("BC7", "CuD"): (12, cu), ("BC7", "MnD"): (12, mn)}

    # La página 10 distingue la primera toma del 22, la vespertina y la del 23.
    copper = field(10, r"cobre disuelto de Las Mercedes .*? \(22-12, 05:25\) a "
                       r"([\d,]+) mg/L \(22-12, 17:15\) y ([\d,]+) mg/L \(23-12, 05:15\)")
    manganese = field(10, r"manganeso disuelto sigue el mismo patrón: [\d,]+, "
                          r"([\d,]+) y ([\d,]+) mg/L")
    index = 0 if campaign == "C25" else 1
    result = {("BC7", "CuD"): (10, copper[index]), ("BC7", "MnD"): (10, manganese[index])}
    if campaign == "C26":
        zinc, soluble = field(10, r"Zinc ([\d,]+) ([\d,]+) \d+ %")
        cd, = field(10, r"Cadmio [\d,]+ ([\d,]+) \d+ %")
        ph, = field(10, r"El 23 de diciembre, en Las Mercedes, .*?a pH ([\d,]+)")
        result.update({("BC7", "Zn"): (10, zinc), ("BC7", "ZnD"): (10, soluble),
                       ("BC7", "CdD"): (10, cd), ("BC7", "pH"): (10, ph)})
    return result


def verify_round(data, reader):
    """Cotejar día, hora, resultados de la fila y página de los complementos."""
    key = data["campaign"]
    columns = ["Mn", "Cu", "Cd", "SO4"]
    columns += ["CE", "pH"] if key == "C24" else ["Al", "Fe", "CE"]
    # La minuta 13 (p. 13) y la 14 (p. 9) ponen estas conductividades en duda.
    excluded = {
        "C24": {"BC7": "1.220", "EBA": "1.239", "MAL": "2.028", "LAG": "1.312"},
        "C25": {"MAL": "870"}, "C26": {},
    }[key]
    expected = {
        "C24": ("2026-12-22", "Mañana", 24),
        "C25": ("2026-12-22", "Tarde", 29),
        "C26": ("2026-12-23", "Mañana", 27),
    }[key]
    if (data["day"], data["slot"]) != expected[:2]:
        raise ValueError(f"{key} · fecha o turno incorrectos")
    sites = {"BC7", "LAG", "MAL"} if key == "C26" else {"BC7", "EBA", "LAG", "MAL"}
    codes = [p["code"] for p in data["parameters"]]
    if len(set(codes)) != len(codes):
        raise ValueError(f"{key} · parámetros repetidos")
    extra = complements(reader, key)
    count = 0
    for site in data["sites"]:
        code = site["code"]
        sites.remove(code)
        sample, = site["samples"]
        page = sample["page"]
        values = dict(zip(codes, sample["values"], strict=True))
        if code in excluded:
            if values.get("CE") is not None:
                raise ValueError(f"{key} · conductividad en revisión en {code}")
            values["CE"] = excluded[code]
        table = row_text(page_text(reader, page))
        if key == "C25":
            table = table.split("22-12 tarde ")[1].split("23-12 mañana ")[0]
        elif key == "C26":
            table = table.split("23-12 mañana ")[1]
            if "Esperanza Bajo (05:43) canal seco" not in table:
                raise ValueError("Revisar Esperanza Bajo el 23 de diciembre")
        # La primera tabla añade el identificador de la bocatoma en esta fila.
        name = site["name"] + (", BC7" if key == "C24" and code == "BC7" else "")
        row = f'{name} ({sample["time"]}) ' + " ".join(values[c] for c in columns)
        if row + " " not in table + " ":
            raise ValueError(f"{key} · {code} no coincide con la página {page}")
        for p, value in zip(data["parameters"], sample["values"], strict=True):
            if value is None:
                continue
            count += 1
            if p["code"] in columns:
                if "page" in p:
                    raise ValueError(f"{key} · página de la tabla modificada")
                continue
            if extra.pop((code, p["code"]), None) != (p["page"], value):
                raise ValueError(f"{key} · falta {p['code']} en la página {p['page']}")
    if extra or sites or count != expected[2]:
        raise ValueError(f"{key} · faltan sitios o cambió el número de resultados")
    return count


def verify_later(folder, files, pdfs):
    by_digest = {hashlib.sha256(path.read_bytes()).hexdigest(): path for path in pdfs}
    for name in files:
        data = json.loads((folder / name).read_text(encoding="utf-8"))
        path = by_digest.get(data["source"]["sha256"])
        if not path:
            raise ValueError(f"{name} · falta el PDF con la huella cotejada")
        count = verify_round(data, PdfReader(path))
        print(f'{data["campaign"]} verificada · {count} lecturas')


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("first", type=Path, help="Minuta 12 de ACHIPIA")
    parser.add_argument("later", type=Path, nargs="*", help="Minutas 13 y 14 del 23 de diciembre")
    args = parser.parse_args()
    folder = Path(__file__).resolve().parents[1] / "public/data"
    first = json.loads((folder / "riego.json").read_text(encoding="utf-8"))
    verify(args.first, first)
    if args.later:
        verify_later(folder, first["additional"], args.later)
