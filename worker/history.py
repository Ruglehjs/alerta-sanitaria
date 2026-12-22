"""One-time import of the reviewed historical annex. Never used for daily updates."""
import hashlib
import json
import re
from datetime import datetime, timedelta
from decimal import Decimal
from worker.extract import archive, read, check, PARAMETERS, STATIONS, HEADER, one, fromstring
from worker.refresh import PUBLIC, fetch, atomic

DOC = "2071200009393"
SHEET = "FormatoSMA_Agua superficial2026_complementaria.xlsx"
DIGEST = "429a22fb899afb7e78e12ed13a93694bce6a47619b535fa170e2861470a5e8f3"


def parse(data):
    z = archive(data)
    content = read(z, one((n for n in z.namelist() if n.endswith("/Anexo 2_Calidad Agua Superficial SF/"+SHEET)), "annex"))
    check(hashlib.sha256(content).hexdigest() == DIGEST, "historical workbook changed")
    # Pinned file. Column E is a cached parameter lookup, never execute it.
    book = archive(content, workbook=True)
    shared = ["".join(t.text or "" for t in s.findall(".//{*}t"))
              for s in fromstring(read(book, "xl/sharedStrings.xml"))]
    sheet = fromstring(read(book, "xl/worksheets/sheet4.xml", 22))
    result = {k: {} for k in STATIONS}
    seen = set()
    for i, row in enumerate(sheet.findall(".//{*}sheetData/{*}row"), 1):
        check(int(row.attrib["r"]) == i <= 34543, "row")
        cols = {}
        for c in row.findall("{*}c"):
            col, v = c.attrib["r"][0], c.findtext("{*}v")
            if col > "N" or v is None:
                continue
            check(c.attrib["r"] == col+str(i) and col not in cols and
                  (col == "E" or c.find("{*}f") is None), "cell")
            cols[col] = shared[int(v)] if c.get("t") == "s" else v
        if i == 1:
            check([cols[k] for k in "ABCDEFGHIJKLMN"] == HEADER, "header")
        station, param = cols.get("A"), cols.get("D")
        if station not in STATIONS or param not in PARAMETERS:
            continue
        code, metal = PARAMETERS[param]
        lab, sample = cols["M"], cols["N"]
        check(cols["C"] == "Puntual" and cols["E"] == code and cols["J"] == "mg/L"
              and cols["G"] in ("Igual", "Menor a") and cols["K"] == cols["L"] == lab
              and lab in ("023-01", "017-01") and re.fullmatch(r"ES26-\d{5}|\d{5}-\d/2026", sample), "identity")
        stamp = datetime(1899, 12, 30) + timedelta(seconds=round(Decimal(cols["H"])*86400))
        amount = float(format(float(Decimal(cols["F"])), ".12g"))
        check(stamp.year == 2026 and not stamp.second and 0 < amount < 1000000, "date/value")
        if stamp >= datetime(2026, 12, 9):  # Daily reports with checked certificates take precedence
            continue
        key = station, metal, stamp, sample
        check(key not in seen, "duplicate")
        seen.add(key)
        result[station].setdefault(metal, []).append(dict(at=stamp.isoformat(timespec="minutes"), lab=lab,
            sample=sample, row=i, op="<" if cols["G"] == "Menor a" else "=", value=amount))
    return result


def generate(data):
    result = parse(data)
    folder = PUBLIC/"archivo"
    folder.mkdir(exist_ok=True)
    for station, metals in result.items():
        for key, entries in metals.items():
            entries.sort(key=lambda p: p["at"], reverse=True)
            doc = dict(version=1, document=DOC, published="2026-12-17", workbook=SHEET, sha256=DIGEST,
                       sheet="DatosMonitoreo", station=station, metal=key, method=None,
                       unit="mg/L", region="America/Santiago", readings=entries)
            atomic(folder/f"{station}-{key}.json", (json.dumps(doc, separators=(",",":"))+"\n").encode())
        print(station, sum(map(len, metals.values())), len(metals))


if __name__ == "__main__":
    generate(fetch(DOC))
