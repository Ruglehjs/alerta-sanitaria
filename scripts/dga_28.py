"""Cotejo sin red de los dos preliminares del catálogo DGA del 28 de diciembre."""
import argparse
import hashlib
import json
from datetime import datetime
from pathlib import Path
import re
from urllib.parse import quote

from pypdf import PdfReader

BASE = "https://sniaqa.mop.gob.cl/informes-laboratorio-ambiental/"
REPORTS = {
    "429-26": ("20261311", 5, "2026-12-28T13:14:07-03:00",
               "cc418a65ff171b8300c58f5eda3b29862b1eef6b08774825fafcb1a51c6e42e8"),
    "430-26": ("20261312", 2, "2026-12-28T13:14:11-03:00",
               "ce709747dd9e097dd86a6a2e4f2c916b42fcbb0ea11b96b324b614e65a544e0b"),
}
# El orden del PDF difiere del orden en que el visor agrupa las fracciones.
PAGES = [
    "temperatura ph conductividad od od-sat turbiedad alcalinidad Ca+2 K+ Mg+2 Na+",
    "Al Al-d As~sm-3120b As-d~sm-3120b Cd Cd-d Co Co-d Cr Cr-d",
    "Cu Cu-d As As-d Fe Fe-d Mn Mn-d Mo Mo-d Ni Ni-d",
    "Pb Pb-d Zn Zn-d Hg Se Cl- SO4-2",
]
OMIT_430 = {"turbiedad", "alcalinidad", "As~sm-3120b", "As-d~sm-3120b"}
CODES = {"temperatura": "temp", "conductividad": "ce", "od-sat": "sat",
         "turbiedad": "turb", "Ca+2": "ca", "K+": "k", "Mg+2": "mg", "Na+": "na",
         "Cl-": "cl", "SO4-2": "so4", "As~sm-3120b": "as", "As-d~sm-3120b": "asdicp"}
MARKS = {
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


def extract(item, pdf):
    report = item["id"]
    control, count, checked, digest = REPORTS[report]
    check(hashlib.sha256(pdf.read_bytes()).hexdigest() == digest, f"PDF {report}")
    pages = [[" ".join(line.split()) for line in p.extract_text(extraction_mode="layout").splitlines()]
             for p in PdfReader(pdf).pages]
    check(len(pages) == 5 and "INFORME PRELIMINAR" in pages[4] and "#" + control in pages[4],
          f"estado de {report}")
    for field in ("numero", "procedencia", "fechaEmision"):
        check(item[field] in " ".join(pages[0]), f"{report} {field}")
    check(item["procedencia"] == "RM-DERRAME LOS BRONCES SEG.", "campaña")
    sites = item["estaciones"]
    check([s["n"] for s in sites] == list(range(1, count + 1)), "números de muestra")
    by_key = {p["clave"]: p for p in item["parametros"]}
    columns = [list(filter(lambda k: report != "430-26" or k not in OMIT_430, row.split()))
               for row in PAGES]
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
    check(digest == "f6a93c71cc3462d08da5d7fb9fddeaf60c065b18104eeaa6f4141b70fd10f397",
          "edición del catálogo del 28")
    data = json.loads(index.read_bytes())
    reports = []
    for key, pdf in zip(REPORTS, pdfs, strict=True):
        item, = [r for r in data["informes"] if r["id"] == key]
        reports.append(extract(item, pdf))
    return {"index": BASE + "api/datos/informes.json", "generated": data["generado"],
            "checkedAt": "2026-12-28T13:13:22-03:00", "indexSha256": digest,
            "matrix": "Agua superficial", "status": "Preliminar", "timeZone": "America/Santiago",
            "reports": reports}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("catalog", type=Path)
    parser.add_argument("pdfs", nargs=2, type=Path, help="Informes 429/26 y 430/26 en ese orden")
    args = parser.parse_args()
    print(json.dumps(parse(args.catalog, args.pdfs), ensure_ascii=False, indent=2))
