"""Read only the public monitoring table and matching first-page lab results."""
import io
import re
import stat
import zipfile
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from zoneinfo import ZoneInfo

from defusedxml.ElementTree import fromstring
from pypdf import PdfReader

CHILE = ZoneInfo("America/Santiago")
MB = 1024 * 1024
MONTHS = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()
STATIONS = ("RM-LA", "SF-AYL", "SF-PMS", "SF-VTO", "YL-ASF")
PARAMETERS = {
    "Manganeso Total": ("88", "mn"),
    "Manganeso Disuelto": ("87", "mnd"),
    "Cobre Total": ("44", "cu"),
    "Cadmio Total": ("28", "cd"),
    "Arsénico Total": ("13", "as"),
    "Hierro Total": ("79", "fe"),
    "Molibdeno Total": ("93", "mo"),
}
HEADER = "PuntoMonitoreo ProfundidadMuestra TipoMuestra Parametro ParametroId Valor ValorTipo Fecha Grupo UnidadMedida IdETFAMedicion IdETFAMuestreo IdETFAAnalisis Observaciones".split()


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def one(items, reason):
    items = list(items)
    check(len(items) == 1, reason)
    return items[0]


def archive(data, *, workbook=False):
    check(data.startswith(b"PK\x03\x04") and len(data) <= (6 if workbook else 72)*MB, "zip size/type")
    z = zipfile.ZipFile(io.BytesIO(data))
    check(len(z.filelist) <= 260, "zip entries")
    names = set()
    total = 0
    for item in z.filelist:
        name = item.orig_filename
        total += item.file_size
        check(not re.search(r"[\\:\x00-\x1f]", name) and
              not {"", ".", ".."}.intersection(name.removesuffix("/").split("/"))
              and not stat.S_ISLNK(item.external_attr >> 16), "zip path")
        check(name.casefold() not in names and not item.flag_bits & 1
              and item.compress_type in (0, 8), "zip entry")
        names.add(name.casefold())
        check(total <= (25 if workbook else 150)*MB and item.file_size <= 150*item.compress_size, "zip expansion")
        if workbook:
            check(not re.search("vba|macrosheet|activex", name, re.I), "active workbook")
    return z


def read(z, path, limit=5):
    check(z.getinfo(path).file_size <= limit*MB, "entry size")
    return z.read(path)


def monitoring_rows(data):
    z = archive(data, workbook=True)
    book = fromstring(read(z, "xl/workbook.xml"))
    check(not any(p.get("date1904") in ("1", "true") for p in book.findall("{*}workbookPr")), "date system")
    sheet = one((s for s in book.findall(".//{*}sheet") if s.get("name") == "DatosMonitoreo"), "sheet")
    rid = sheet.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]
    rel = one((r for r in fromstring(read(z, "xl/_rels/workbook.xml.rels")) if r.get("Id") == rid), "sheet id")
    target = rel.attrib["Target"]
    check(re.fullmatch(r"worksheets/sheet\d+\.xml", target) and not rel.get("TargetMode"), "sheet path")
    shared = ["".join(t.text or "" for t in s.findall(".//{*}t"))
              for s in fromstring(read(z, "xl/sharedStrings.xml"))]
    table = fromstring(read(z, "xl/"+target))
    last = 0
    for r in table.findall(".//{*}sheetData/{*}row"):
        index = int(r.attrib["r"])
        check(last < index <= 10000, "row order")
        last = index
        row = {}
        for cell in r.findall("{*}c"):
            col = cell.attrib["r"][0]
            if col > "N":
                continue
            check(col+str(index) == cell.attrib["r"] and col not in row and cell.find("{*}f") is None, "cell or formula")
            value = cell.findtext("{*}v")
            if value:
                kind = cell.get("t", "n")
                check(kind == "n" or (kind == "s" and value.isdecimal()), "cell type")
                row[col] = shared[int(value)] if kind == "s" else value
        if index == 1:
            check([row.get(c) for c in "ABCDEFGHIJKLMN"] == HEADER, "header")
        elif row.get("A") in STATIONS and row.get("D") in PARAMETERS:
            yield index, row


def certificate(z, folder, station, sample, local):
    path = folder + "Informe de Análisis - EFTA - " + sample.replace("/", "-").replace(".", "_") + ".pdf"
    pdf = read(z, path, 2)
    check(pdf.startswith(b"%PDF-"), "certificate type")
    # Two reviewed transcription discrepancies. Require both independent
    # documents in the batch to confirm the certificate time, or fail closed.
    exceptions = {
        ("71674-1/2026.0", "RM-LA", "2026-12-17 10:26"): ("Informe_E-IAT1580_2026.pdf", "10:48"),
        ("72365-1/2026.0", "SF-VTO", "2026-12-19 08:25"): ("Informe_E-IAT1711_2026_72365-1_2026.0.pdf", "08:08"),
    }
    exception = exceptions.get((sample, station, local.strftime("%Y-%m-%d %H:%M")))
    if exception:
        filename, time = exception
        field = PdfReader(io.BytesIO(read(z, folder + filename)))
        line = f"{station} {sample} {local:%d-%m-%Y} {time}"
        check(any(line in page.extract_text().replace("‐", "-") for page in field.pages[:5]), "field time")
        local = local.replace(hour=int(time[:2]), minute=int(time[3:]))
    text = PdfReader(io.BytesIO(pdf)).pages[0].extract_text().replace("\xa0", " ")
    check(re.search(r"Nº Muestra: " + re.escape(sample) + r" - \([0-9-]+\) " + station + r"\s", text)
          and "Sub-área/Producto: Agua Superficial" in text
          and "Fecha y hora de Muestreo: " + local.strftime("%d-%m-%Y %H:%M") in text
          and "Resultado Unidad LD LQ Metodología" in text, "certificate identity")
    return text, local, exception


def result(text, row, index):
    name = row["D"]
    code, key = PARAMETERS[name]
    check(row["C"] == "Puntual" and row["E"] == code and row["J"] == "mg/L"
          and row["K"] == row["L"] == row["M"] == "017-01", "parameter or laboratory")
    num = r"(\d{1,6}(?:,\d{1,9})?)"
    match = one(re.findall("^" + name.capitalize() + r" (< )?" + num + " mg/L " + num + " " + num +
                           r" DI-212 versión 2, Metales totales y disueltos \(ICP-MS\)\.", text, re.M), "certificate "+key)
    value, ld, lq = [float(v.replace(",", ".")) for v in match[1:]]
    check(0 < ld <= lq and (value == lq if match[0] else value >= lq), "limits "+key)
    check(row["G"] == ("Menor a" if match[0] else "Igual") and
          float(format(float(Decimal(row["F"])), ".12g")) == value, "mismatch "+key)
    return key, dict(value=value, op="<" if match[0] else "=", ld=ld, lq=lq, row=index)


def verify_daily_report(z, folder, day, letter):
    # Presentación-Otros is not a monitoring class. Verify the cover
    # against its separate filing and the daily report inside the same ZIP.
    parent, separator, _ = folder.rstrip("/").rpartition("/")
    root = parent + separator
    files = [n for n in z.namelist() if n.startswith(root) and "/" not in n[len(root):]
             and n.casefold().endswith(".pdf")]
    cover = one((n for n in files if n[len(root):].casefold().startswith("carta conductora")), "cover")
    report = one((n for n in files if n[len(root):].casefold().startswith("reporte diario")), "daily report")
    check(letter.startswith(b"%PDF-") and read(z, cover) == letter, "different cover letter")

    def first_page(data):
        text = PdfReader(io.BytesIO(data)).pages[0].extract_text()
        return " ".join(text.casefold().split())

    text = first_page(letter)
    dates = re.findall(r"registros diarios correspondientes al día (\d{1,2} de [a-z]+ de \d{4})", text)
    expected = f"{day.day} de {MONTHS[day.month-1]} de {day.year}"
    check("reporte diario" in text and re.search(r"\b3291\b", text) and
          [d.lstrip("0") for d in dates] == [expected], "daily letter date")
    title = first_page(read(z, report))
    check("reporte diario" in title and "3291/2026" in title and
          re.findall(r"fecha: (\d{2}/\d{2}/\d{4})", title) == [day.strftime("%d/%m/%Y")], "daily report date")


def extract(data, day, letter=None):
    z = archive(data)
    if len(z.filelist) == 1 and z.namelist()[0].endswith(".zip"):
        z = archive(read(z, z.namelist()[0], 72))
    suffix = day.strftime("%m%d")
    path = one((n for n in z.namelist() if re.search(
        r"(?:^|/)Anexo ?2_Calidad (?:de )?Agua Superficial SF/3\.3 Calidad Agua Superficial SF_\d{4}\.xlsx$", n)), "annex")
    check(path.endswith("_"+suffix+".xlsx"), "annex date")
    folder = path[:path.rindex("/")+1]
    if letter is not None:
        verify_daily_report(z, folder, day, letter)
    samples, certificates = {}, {}
    for index, row in monitoring_rows(read(z, path)):
        station, sample = row["A"], row["N"]
        check(re.fullmatch(r"\d{4,8}-1/"+str(day.year)+r"\.\d", sample), "sample id")
        seconds = round(Decimal(row["H"])*86400)
        local = datetime(1899, 12, 30, tzinfo=CHILE) + timedelta(seconds=seconds)
        check(local.date() == day and not local.second, "sample time")
        utc = local.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        if station not in samples:
            certificates[station], corrected, exception = certificate(z, folder, station, sample, local)
            samples[station] = dict(station=station, sample=sample,
                                    sampledAt=corrected.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                                    sheetAt=utc, fieldReport=exception[0] if exception else None, results={})
        current = samples[station]
        key, reading = result(certificates[station], row, index)
        check(current["sample"] == sample and utc == current["sheetAt"]
              and key not in current["results"], "mixed or duplicate sample")
        current["results"][key] = reading
    check(set(samples) == set(STATIONS) and all(len(s["results"]) == len(PARAMETERS)
          for s in samples.values()), "incomplete panel")
    return [samples[s] for s in STATIONS]
