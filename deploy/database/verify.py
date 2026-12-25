"""Cotejo de las lecturas de PostgreSQL con el CSV diario y la planilla histórica."""
import csv
import io
import json
import re
from datetime import datetime
from decimal import Decimal, InvalidOperation
from pathlib import Path
from zoneinfo import ZoneInfo


CHILE = ZoneInfo("America/Santiago")
SNIFA = "https://snifa.sma.gob.cl/General/Descargar/"
LABELS = {
    "mn": "Manganeso total", "mnd": "Manganeso disuelto", "cu": "Cobre total",
    "cd": "Cadmio total", "as": "Arsénico total", "fe": "Hierro total", "mo": "Molibdeno total",
}
PARAMETERS = {label.title(): code for code, label in LABELS.items()}


def _point(study, document, published, site, parameter, unit, timestamp, sample, row, op, amount):
    if op not in ("<", "=") or not amount.is_finite():
        raise ValueError("Resultado de origen ambiguo")
    return dict(
        study=study, source="SNIFA · " + document, url=SNIFA + document, published=published,
        dateLabel="Publicado", site=site, parameter=parameter, parameterLabel=LABELS[parameter],
        unit=unit, day=timestamp[:10], time=timestamp[11:16], sample=sample, row=row,
        value=amount if op == "=" else None, limit=amount if op == "<" else None,
    )


def _daily(data):
    for r in csv.DictReader(io.StringIO(data.decode("utf-8"), newline=""), strict=True):
        local = datetime.fromisoformat(r["fecha_utc"]).astimezone(CHILE)
        sheet = datetime.fromisoformat(r["fecha_planilla_utc"]).astimezone(CHILE)
        if (not r["fecha_utc"].endswith("Z") or not r["fecha_planilla_utc"].endswith("Z")
                or local.isoformat() != r["fecha_chile"] or (local != sheet) != bool(r["informe_terreno"])):
            raise ValueError("Horas inconsistentes en el CSV")
        if (not r["zip"].startswith(SNIFA) or r["laboratorio"] != "ETFA 017-01"
                or r["matriz"] != "Agua superficial cruda" or r["hoja"] != "DatosMonitoreo"
                or r["expediente"] != "MP-016-2026" or r["anexo"] != "2 / 3.3"):
            raise ValueError("Origen diario inesperado")
        point = _point("sma", r["zip"].removeprefix(SNIFA), r["publicacion"], r["estacion"],
                       PARAMETERS[r["parametro"]], r["unidad"], r["fecha_chile"], r["muestra"],
                       int(r["fila"]), r["operador"], Decimal(r["valor_o_limite"]))
        point.update(method=r["metodo"], ld=Decimal(r["LD"]), lq=Decimal(r["LQ"]))
        if r["informe_terreno"]:
            point["note"] = (f"El certificado y el acta de terreno señalan las {local:%H:%M}. "
                             f"La planilla registra las {sheet:%H:%M}.")
        yield point


def _history(directory):
    for path in sorted(directory.glob("*.json")):
        doc = json.loads(path.read_bytes(), parse_float=Decimal, parse_int=int)
        if (doc["region"] != CHILE.key or doc["sheet"] != "DatosMonitoreo"
                or path.stem != f'{doc["station"]}-{doc["metal"]}' or not doc["readings"]):
            raise ValueError("Archivo histórico inconsistente")
        for r in doc["readings"]:
            point = _point("arc" + r["lab"], doc["document"], doc["published"], doc["station"],
                           doc["metal"], doc["unit"], r["at"], r["sample"], r["row"], r["op"],
                           Decimal(r["value"]))
            point["method"] = doc["method"] or "Sin informar"
            yield point


def _compare(expected, actual):
    for name, source in expected.items():
        db = actual[name]
        if isinstance(source, Decimal):
            if type(db) not in (int, float, Decimal):
                raise ValueError(f"Tipo numérico incorrecto en {name}")
            db = Decimal(str(db))
        if db != source:
            raise ValueError(f'Fila {expected["row"]} de {expected["study"]} difiere en {name}')
    for name in ("note", "ld", "lq"):
        if name not in expected and actual.get(name) is not None:
            raise ValueError(f"Campo sin respaldo en origen: {name}")
    raw = actual["raw"]
    censored = expected["limit"] is not None
    if (not re.fullmatch(r"<?\d+(?:\.\d{3})*(?:,\d+)?", raw)
            or raw.startswith("<") != censored
            or Decimal(raw.lstrip("<").replace(".", "").replace(",", "."))
            != expected["limit" if censored else "value"]):
        raise ValueError("Signo o cifra visible inconsistente")


def verify_sources(catalog: dict, csv_bytes: bytes, archive_dir: Path) -> dict[str, int]:
    """Cada fila de origen debe tener exactamente una lectura, sin importar su orden."""
    pending, seen, counts = {}, set(), {}
    try:
        for group, rows in (("sma", _daily(csv_bytes)), ("archive", _history(archive_dir))):
            counts[group] = 0
            for point in rows:
                # El mismo ZIP puede contener dos planillas con números de fila repetidos.
                key = (group, point["url"], point["row"])
                sample = tuple(point[k] for k in ("study", "site", "day", "time", "sample", "parameter"))
                if key in pending or sample in seen:
                    raise ValueError("Fila o resultado de origen duplicado")
                pending[key] = point
                seen.add(sample)
                counts[group] += 1
            if not counts[group]:
                raise ValueError(f"Origen vacío: {group}")

        studies = set()
        for study in catalog["studies"]:
            name = study["id"]
            if name in studies:
                raise ValueError("Estudio duplicado")
            studies.add(name)
            if name != "sma" and not name.startswith("arc"):
                continue
            group = "sma" if name == "sma" else "archive"
            if study["area"] != "rio" or study["mode"] != ("daily" if name == "sma" else "spot"):
                raise ValueError("Tipo de estudio incorrecto")
            for actual in study["points"]:
                key = (group, actual["url"], actual["row"])
                if actual["study"] != name or key not in pending:
                    raise ValueError("Lectura duplicada o sin respaldo")
                _compare(pending.pop(key), actual)
        if pending:
            raise ValueError(f"Faltan {len(pending)} lecturas en el catálogo")
    except (KeyError, TypeError, InvalidOperation, csv.Error) as exc:
        raise ValueError("Formato de datos incorrecto durante el cotejo") from exc
    return counts
