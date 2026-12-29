"""Cotejo sin red de los preliminares de la DGA del 28 y 29 de diciembre."""
import argparse
import hashlib
import json
from datetime import datetime
from pathlib import Path
import re
from urllib.parse import quote

from pypdf import PdfReader

BASE = "https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/"
REPORTS_28 = {
    "429-26": ("20261311", 5, "2026-12-28T13:14:07-03:00",
               "cc418a65ff171b8300c58f5eda3b29862b1eef6b08774825fafcb1a51c6e42e8"),
    "430-26": ("20261312", 2, "2026-12-28T13:14:11-03:00",
               "ce709747dd9e097dd86a6a2e4f2c916b42fcbb0ea11b96b324b614e65a544e0b"),
}
REPORTS_29 = {
    "428-26": ("20261310", 3, "2026-12-29T19:14:43-03:00",
               "67df40cb24df2a9888536441a7b5e0dc80bfd4efd2f3e7041dd73c481d4d155a"),
    "431-26": ("20261311", 3, "2026-12-29T19:14:51-03:00",
               "3ea2f0f4963a29a6c47967f88db41b095e625db32e3a117ff52844443539dfc2"),
    "432-26": ("20261313", 1, "2026-12-29T19:14:56-03:00",
               "75eae2d1dfa153df901c59c170415510afb1da1e2020191d8bfb25e79f7b1c01"),
    "433-26": ("20261313", 2, "2026-12-29T19:15:03-03:00",
               "81cff935880c1a39bdb0a0b21b3bf54256c5e33da68ec17bd0854c2a2ec33ce9"),
    "439-26": ("20261313", 5, "2026-12-29T19:15:07-03:00",
               "8ca195b5182a1353a633be36bff2be6bb22853205765d16457aa9d47c495d7e0"),
    "440-26": ("20261313", 4, "2026-12-29T19:15:10-03:00",
               "d2aedfc7d693126de4ac70d5cb814ac4b88a954a06c24f0ad8a4686c0b067efd"),
}
CATALOGS = {
    "f6a93c71cc3462d08da5d7fb9fddeaf60c065b18104eeaa6f4141b70fd10f397":
        ("2026-12-28T13:13:22-03:00", REPORTS_28),
    "981eef6689c9785f200cb61721dd3d75f3b26b4fecf949a5f944d48427d398b3":
        ("2026-12-29T19:14:17-03:00", REPORTS_29),
}
REPORTS = {**REPORTS_28, **REPORTS_29}
# El orden del PDF difiere del orden en que el visor agrupa las fracciones.
PAGES = [
    "temperatura ph conductividad od od-sat turbiedad alcalinidad Ca+2 K+ Mg+2 Na+",
    "Al Al-d As~sm-3120b As-d~sm-3120b Cd Cd-d Co Co-d Cr Cr-d",
    "Cu Cu-d As As-d Fe Fe-d Mn Mn-d Mo Mo-d Ni Ni-d",
    "Pb Pb-d Zn Zn-d Hg Se Cl- SO4-2",
]
ICP_AS = {"As~sm-3120b", "As-d~sm-3120b"}
OMITTED = {
    "428-26": ICP_AS,
    "430-26": ICP_AS | {"turbiedad", "alcalinidad"},
    "431-26": ICP_AS,
    "432-26": ICP_AS,
    "433-26": ICP_AS | {"turbiedad"},
}
CODES = {"temperatura": "temp", "conductividad": "ce", "od-sat": "sat",
         "turbiedad": "turb", "Ca+2": "ca", "K+": "k", "Mg+2": "mg", "Na+": "na",
         "Cl-": "cl", "SO4-2": "so4", "As~sm-3120b": "as", "As-d~sm-3120b": "asdicp"}
MARKS = {
    "428-26": {"*": "Suspendido", "**": "Pendiente"},
    "431-26": {"*": "Pendiente", "**": "Suspendido"},
    "432-26": {"*": "Pendiente", "**": "Suspendido"},
    "433-26": {"*": "Pendiente", "**": "Suspendido"},
    "439-26": {"*": "En proceso", "**": "Suspendido"},
    "440-26": {"*": "En proceso", "**": "Suspendido"},
    "429-26": {"*": "Ver EAA", "**": "Ver ICP-OES", "***": "Suspendido", "****": "Pendiente"},
    "430-26": {"*": "En proceso", "**": "Suspendido"},
}


def iso(value):
    return datetime.strptime(value, "%d-%m-%Y").date().isoformat()


def check(condition, detail):
    if not condition:
        raise ValueError(f"DGA · revisar {detail}")


def exclusion(report, key, raw, ld):
    if raw in MARKS[report]:
        return MARKS[report][raw]
    if key == "alcalinidad":
        return "Falta unidad"
    check(re.fullmatch(r"<?\d+(?:,\d+)?", raw), f"magnitud {key} {raw}")
    if ld is not None and not raw.startswith("<") and float(raw.replace(",", ".")) < ld:
        return "Inferior al LD sin signo menor que"


def page_keys(report):
    fields = [[k for k in row.split() if k not in OMITTED.get(report, set())] for row in PAGES]
    if report == "428-26":
        # En este informe el cobre cierra la segunda página.
        fields[1].extend(fields[2][:2])
        fields[2] = fields[2][2:]
    return fields


def extract(item, pdf):
    report = item["id"]
    control, count, checked, digest = REPORTS[report]
    check(hashlib.sha256(pdf.read_bytes()).hexdigest() == digest, f"PDF {report}")
    pages = [[" ".join(line.split()) for line in p.extract_text(extraction_mode="layout").splitlines()]
             for p in PdfReader(pdf).pages]
    check(len(pages) == 5 and "INFORME PRELIMINAR" in (s.upper() for s in pages[4]) and "#" + control in pages[4],
          f"estado de {report}")
    for field in ("numero", "procedencia", "fechaIngreso", "fechaEmision"):
        check(item[field] in " ".join(pages[0]), f"{report} {field}")
    check(item["procedencia"] == "RM-DERRAME LOS BRONCES SEG.", "campaña")
    if report in REPORTS_29:
        # El 432, el 433 y el 440 tienen la cabecera de la p. 3 sin completar.
        # Se valida la foliación, el resto de las cabeceras y cada fila con el catálogo.
        for page, lines in enumerate(pages, 1):
            if page != 3 or report not in {"432-26", "433-26", "440-26"}:
                check(item["numero"] in " ".join(lines), f"cabecera {report} p. {page}")
            check(any(f"{page} de 5" in line.lower() for line in lines), f"folio {report} p. {page}")
        for note in item["observaciones"]:
            label = note["simbolo"] + " " + note["texto"]
            check(label in pages[4], f"leyenda {report} {label}")
    sites = item["estaciones"]
    check([s["n"] for s in sites] == list(range(1, count + 1)), "números de muestra")
    by_key = {p["clave"]: p for p in item["parametros"]}
    columns = page_keys(report)
    check(set(by_key) == set(sum(columns, [])) and len(by_key) == len(item["parametros"]), "columnas")
    samples = [{"number": s["n"], "station": s["nombre"], "day": iso(s["fecha"]),
                "time": s["hora"], "values": {}} for s in sites]
    parameters, excluded = {}, []
    for page, keys in enumerate(columns, 1):
        for station, sample in zip(sites, samples, strict=True):
            n = station["n"]
            prefix = f"{n} "
            if page == 1:
                prefix += "{nombre} {fecha} {hora} ".format(**station)
            line, = [row for row in pages[page - 1] if row.startswith(prefix)]
            cells = line.removeprefix(prefix).replace("< ", "<").split()
            for key, raw in zip(keys, cells, strict=True):
                p = by_key[key]
                check(len(p["valores"]) == count and p["valores"][n - 1].replace(" ", "") == raw,
                      f"{report} p. {page} M{n} {key}")
                if page > 1 and key not in {"Cl-", "SO4-2"}:
                    fraction = "disueltos" if "-d" in key else "totales"
                    check(p["grupo"] == "Metales y metaloides " + fraction, f"fracción {key}")
                ld = float(p["ld"].removesuffix(" mg/L").replace(",", ".")) if p["ld"] else None
                reason = exclusion(report, key, raw, ld)
                if reason:
                    excluded.append({"number": n, "page": page, "column": key, "raw": raw, "reason": reason})
                    continue
                code = CODES.get(key, key.lower().replace("-", ""))
                check(code not in sample["values"], f"duplicado {report} M{n} {code}")
                sample["values"][code] = {"raw": raw, "column": key}
                parameters[key] = {"page": page, "unit": p["unidad"], "group": p["grupo"],
                                   "method": p["metodo"] or None, "ld": ld,
                                   "start": p["inicio"] or None, "end": p["fin"] or None}
    return {"report": item["numero"], "control": control, "issued": iso(item["fechaEmision"]),
            "published": None, "checkedAt": checked, "pdf": BASE + quote(item["archivo"]),
            "sha256": digest, "parameters": parameters, "samples": samples, "excluded": excluded}


def parse(index, pdfs):
    digest = hashlib.sha256(index.read_bytes()).hexdigest()
    check(digest in CATALOGS, "edición del catálogo")
    checked, selection = CATALOGS[digest]
    data = json.loads(index.read_bytes())
    reports = []
    for key, pdf in zip(selection, pdfs, strict=True):
        item, = [r for r in data["informes"] if r["id"] == key]
        reports.append(extract(item, pdf))
    return {"index": BASE + "api/datos/informes.json", "generated": data["generado"],
            "checkedAt": checked, "indexSha256": digest,
            "matrix": "Agua superficial", "status": "Preliminar", "timeZone": "America/Santiago",
            "reports": reports}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("catalog", type=Path)
    parser.add_argument("pdfs", nargs="+", type=Path, help="PDF de ese corte en orden de número de informe")
    args = parser.parse_args()
    print(json.dumps(parse(args.catalog, args.pdfs), ensure_ascii=False, indent=2))
