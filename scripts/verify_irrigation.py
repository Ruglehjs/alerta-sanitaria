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


def verify_extract(data, minute15, minute12):
    """Cotejar solo cifras expresas de las rondas. No reconstruir series desde figuras."""
    key = data["campaign"]

    def match(reader, page, pattern):
        found = re.search(pattern, page_text(reader, page))
        if not found:
            raise ValueError(f"{key} · revisar el original, página {page}")
        return found.groups()

    match(minute15, 1, r"Minuta Técnica N°15: .*?26 de diciembre de 2026")
    match(minute15, 9, r"Figura 1\. Manganeso y cadmio totales en la bocatoma de Las Mercedes")
    if key == "C20":
        match(minute12, 15, r"Anam20m BC7, 20 de diciembre 06:15")
        match(minute12, 16, r"BC7 20-dic 17:40")
        for slot in ("mañana", "tarde"):
            match(minute12, 35, "C20 ANAM, 20 de diciembre " + slot)
        mn, = match(minute15, 9, r"manganeso total en Las Mercedes .*? ([\d,]+) mg/L el 20 de diciembre a las 06:15,")
        cd, = match(minute15, 6, r"cadmio ([\d,]+) mg/L el 20 de diciembre a las 06:15,")
        evening, = match(minute12, 2, r"cadmio total de la bocatoma del 20 de diciembre a las 17:40, "
                                       r".*?la medición resultó ([\d,]+) mg/L")
        site = ("Las Mercedes", "BC7", "Serie histórica BC7")
        metadata = ("2026-12-20", None, "Cerradas")
        codes = ["Mn", "Cd"]
        expected = [("06:15", 9, 15, [mn, cd]), ("17:40", 2, 12, [None, evening])]
    else:
        match(minute15, 6, r"C38 25 dic, mañana 14 266")
        match(minute15, 7, r"C39 25 dic, tarde 14 123 Carga parcial: faltan arsénico, cadmio, cobre, plomo y zinc")
        match(minute15, 28, r"bocatoma de Las Mercedes del 25 de diciembre a las 05:40, analizada por ANAM")
        mn, cu, cd = match(minute15, 8, r"bocatoma de Las Mercedes: la mañana del 25 de diciembre a las 05:40, "
                           r".*?manganeso total es ([\d,]+) mg/L, el cobre ([\d,]+) mg/L y el cadmio ([\d,]+) mg/L")
        match(minute15, 9, r"manganeso total en Las Mercedes .*?" + re.escape(mn) +
                      r" y ([\d,]+) mg/L en las jornadas sucesivas hasta la tarde del 25\.")
        site = ("Bocatoma Las Mercedes", None, "Bocatoma")
        metadata = ("2026-12-25", "Mañana", "Abiertas por supuesto del modelo. Hora de apertura sin confirmar")
        codes = ["Mn", "Cux", "Cd"]
        expected = [("05:40", 8, 15, [mn, cu, cd])]

    point, = data["sites"]
    if (point["name"], point["code"], point["pointType"]) != site:
        raise ValueError(f"{key} · revisar el tipo de punto")
    if ((data["day"], data.get("slot"), data["gatesCalendar"]) != metadata
            or data["matrix"] != "Agua de riego" or data["timeZone"] != "America/Santiago"
            or data["laboratory"] != "Análisis Ambientales S.A. (ANAM)"):
        raise ValueError(f"{key} · revisar campaña, laboratorio y calendario")
    if [(p["code"], p["unit"]) for p in data["parameters"]] != [(c, "mg/L") for c in codes]:
        raise ValueError(f"{key} · revisar las fracciones y unidades")
    for sample, (time, page, number, values) in zip(point["samples"], expected, strict=True):
        source = sample.get("source", data["source"])
        if ((sample["time"], sample["page"], sample["values"]) != (time, page, values)
                or not source["title"].endswith(str(number))
                or source["dated"] != ("2026-12-26" if number == 15 else "2026-12-22")):
            raise ValueError(f"{key} · revisar la muestra y su fuente en la página {page}")
    return sum(value is not None for *_, values in expected for value in values)


def verify_revision(data, reader, first_edition=None):
    """Comprobar los tres anclajes consecutivos, sin estimaciones de figuras."""
    key = data["campaign"]
    sequence = {"C39": (25, "Tarde", "", 14, 266), "C40": (26, "Mañana", "", 16, 304),
                "C41": (26, "Tarde", "17:00", 16, 304)}
    day, slot, time, points, rows = sequence[key]
    for page, text in [
        (1, "27 de diciembre de 2026"),
        (7, f"{key} {day} dic, {slot.lower()} {points} {rows}"),
        (7, "Completa tras la entrega del laboratorio del 27 de diciembre; compuertas abiertas"),
        (8, "C19 y C20 del 19 y 20 de diciembre"),
        (8, "se las trata como abiertas por supuesto"),
        (9, "bocatoma de Las Mercedes: la tarde del 26 de diciembre a las 17:00"),
        (10, "Figura 1. Manganeso y cadmio totales en la bocatoma de Las Mercedes"),
        (31, "bocatoma de Las Mercedes del 26 de diciembre a las 17:00, analizada por ANAM"),
    ]:
        if text not in page_text(reader, page):
            raise ValueError(f"{key} · revisar el original, página {page}")
    table = re.search(
        r"anclajes sucesivos son: manganeso ([\d,]+), ([\d,]+) y ([\d,]+) mg/L; "
        r"cobre ([\d,]+), ([\d,]+) y ([\d,]+); cadmio ([\d,]+), ([\d,]+) y ([\d,]+) "
        r"\(tarde del 25 y mañana y tarde del 26 de diciembre\)", page_text(reader, 9))
    if not table:
        raise ValueError("Revisar orden y fracciones de los anclajes")
    expected = list(table.groups()[list(sequence).index(key)::3])
    if key == "C39":
        # El resumen redondea 0,230 a 0,23. La serie y la primera edición dan tres decimales.
        if (expected[0] != "0,23" or "0,312, 0,230, 0,231" not in page_text(reader, 9)
                or "0,312 y 0,230 mg/L" not in page_text(first_edition, 9)
                or "C39 25 dic, tarde 14 123" not in page_text(first_edition, 7)):
            raise ValueError("Revisar continuidad de C39")
        expected[0] = "0,230"
    point, = data["sites"]
    sample, = point["samples"]
    if ((point["name"], point["pointType"], point["code"]) != ("Bocatoma Las Mercedes", "Bocatoma", None)
            or (data["day"], data["slot"], sample["time"]) != (f"2026-12-{day}", slot, time)
            or data["matrix"] != "Agua de riego" or data["timeZone"] != "America/Santiago"
            or data["laboratory"] != "Análisis Ambientales S.A. (ANAM)" or data["gatesCalendar"] != "Abiertas"
            or data["source"]["dated"] != "2026-12-27" or data["source"]["published"] is not None
            or sample["values"] != expected or sample["page"] != 9
            or [(p["code"], p["unit"]) for p in data["parameters"]] != [(k, "mg/L") for k in ("Mn", "Cux", "Cd")]):
        raise ValueError(f"{key} · revisar punto, turno, fuente, fracciones y cifras")
    return len(expected)


def verify_later(folder, files, pdfs):
    by_digest = {hashlib.sha256(path.read_bytes()).hexdigest(): path for path in pdfs}

    def original(source):
        path = by_digest.get(source["sha256"])
        if not path:
            raise ValueError(f'{source["title"]} · falta el PDF con la huella cotejada')
        return PdfReader(path)

    if len(files) != len(set(files)) or set(files) != {p.name for p in folder.glob("riego-*.json")}:
        raise ValueError("Hay campañas repetidas o fuera del índice")
    first = json.loads((folder / "riego.json").read_text(encoding="utf-8"))
    for name in files:
        data = json.loads((folder / name).read_text(encoding="utf-8"))
        key = data["campaign"]
        if name != f'riego-{data["day"]}-{key.lower()}.json':
            raise ValueError(f"{name} · fecha o campaña distinta del índice")
        reader = original(data["source"])
        if key in {"C39", "C40", "C41"}:
            initial = original(data["parameters"][0]["source"]) if key == "C39" else None
            count = verify_revision(data, reader, initial)
        elif key in {"C20", "C38"}:
            if key == "C20":
                source = data["sites"][0]["samples"][1]["source"]
                if any(source[k] != first["source"][k] for k in ("pdf", "sha256", "dated")):
                    raise ValueError("C20 · revisar la minuta de la tarde")
            count = verify_extract(data, reader, original(first["source"]))
        else:
            count = verify_round(data, reader)
        print(f"{key} verificada · {count}", "lectura" if count == 1 else "lecturas")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("first", type=Path, help="Minuta 12 de ACHIPIA")
    parser.add_argument("later", type=Path, nargs="*", help="Minutas 13, 14 y ambas versiones de la 15 de ACHIPIA")
    args = parser.parse_args()
    folder = Path(__file__).resolve().parents[1] / "public/data"
    first = json.loads((folder / "riego.json").read_text(encoding="utf-8"))
    verify(args.first, first)
    if args.later:
        verify_later(folder, first["additional"], [args.first, *args.later])
