"""Cauces visibles y afluentes del Mapocho. Ejecutar desde la raíz con Python 3.11+.

La base de trazados se distribuye bajo ODbL 1.0, © colaboradores de OpenStreetMap.
El corte coincide con docs/mapa-rios.md. El orden procede de las vías, sin suavizar
ni unir puntos por cercanía. El visor aplica los ajustes gráficos de red.ts.
"""
from itertools import pairwise
import json
from pathlib import Path
import subprocess
from urllib.parse import urlencode

CACHE = Path("qa/recorrido/relieve")
DATE = "2026-12-25T15:38:59Z"
LICENCE = "https://opendatacommons.org/licenses/odbl/1-0/"
CREDIT = "© colaboradores de OpenStreetMap"
COPYRIGHT = "https://www.openstreetmap.org/copyright"

# Cada grupo conserva el nombre y el sentido de OpenStreetMap. Las estaciones
# del anexo SMA usan «San Francisco» más arriba del inicio del nombre en OSM.
COURSES = {
    "dolores": ("Estero Dolores", [*range(1476125955, 1476125965), 1476125954]),
    "san-francisco": ("Río San Francisco", [
        313831154, *range(1475158182, 1475158187), 1475158181,
        313857378, 313444756, 313444754,
    ]),
    "mapocho": ("Río Mapocho", [313436483, 1557777157, 1146079769, 32920812]),
    "plomo": ("Estero del Plomo", [1476430639]),
    "yerba-loca": ("Estero Yerba Loca", [32921190, 313615555, 313616892, 313575276]),
    "molina": ("Río Molina", [313718495]),
}
# Confluencias verificadas por el mismo nodo en ambos cauces.
JOINS = {
    13540388970: ("plomo", "dolores"),
    13533278069: ("dolores", "san-francisco"),
    3194233653: ("yerba-loca", "san-francisco"),
    3197373895: ("molina", "san-francisco", "mapocho"),
}
# Nodos OSM más cercanos a las ventanas 1 y 4 del túnel, no coordenadas oficiales.
# No se presume un cauce superficial continuo sobre los tranques Pérez Caldera.
PORTALS = (13540389036, 13540389114)
# Corte de vista al oeste de ambas plantas. No ubica la bocatoma.
WEST = 267083606
SMA = "https://snifa.sma.gob.cl/General/Descargar/2071200009400"


def osm(path, ids):
    """Reutiliza sólo la consulta local archivada para este corte y selección."""
    statement = f'[out:json][timeout:90][date:"{DATE}"];way(id:{",".join(map(str, sorted(ids)))});out geom;'
    query = path.with_suffix(".ql")
    cached = path.exists() and query.exists() and query.read_text() == statement
    if not cached:
        path.parent.mkdir(parents=True, exist_ok=True)
        url = "https://overpass-api.de/api/interpreter?" + urlencode({"data": statement})
        data = subprocess.check_output([
            "curl", "-fsSL", "--retry", "2", "--max-time", "105",
            "-A", "AlertaSanitaria/1.0 (+https://alertasanitaria.cl/contacto)", url,
        ])
    else:
        data = path.read_bytes()
    payload = json.loads(data)
    if payload.get("remark") or {e["id"] for e in payload["elements"]} != set(ids):
        raise ValueError(f"Revisar respuesta incompleta de Overpass {path}")
    if not cached:
        path.write_bytes(data)
        query.write_text(statement)
    return {w["id"]: w for w in payload["elements"]}


def lines(ways):
    paths, nodes = [], {}
    for slug, (name, ids) in COURSES.items():
        before = None
        main = slug in ("mapocho", "dolores")
        west = False
        nodes[slug] = {}
        for way_id in ids:
            w = ways[way_id]
            tags, n = w["tags"], w["nodes"]
            if tags.get("name") != name or tags["waterway"] not in ("river", "stream"):
                raise ValueError(f"Revisar tipo y nombre en la vía {way_id}")
            if before is not None and before != n[0]:
                raise ValueError(f"Falta una conexión antes de la vía {way_id}")
            before = n[-1]
            xy = [[p["lon"], p["lat"]] for p in w["geometry"]]
            nodes[slug].update(zip(n, xy, strict=True))
            breaks = [i for i, node in enumerate(n) if node in (*JOINS, *PORTALS, WEST)]
            for i, j in pairwise(sorted(set([0, *breaks, len(n) - 1]))):
                if slug == "san-francisco" and n[i] == 13533278069:
                    main = True
                if slug == "mapocho" and n[i] == WEST:
                    west = True
                role = "main" if main else "tributary"
                if tags.get("tunnel"):
                    role = "covered"
                if (n[i], n[j]) == PORTALS:
                    role = "uncertain"
                paths.append({
                    "id": f"{slug}-{way_id}-{i}", "course": slug, "name": name,
                    "role": role, "way": way_id, "start": n[i], "end": n[j],
                    "westOfSanEnrique": west,
                    "points": xy[i:j + 1],
                })
    for key, courses in JOINS.items():
        if len({tuple(nodes[c][key]) for c in courses}) != 1:
            raise ValueError(f"Confluencia desplazada en el nodo {key}")
    if sum(p["role"] == "uncertain" for p in paths) != 1:
        raise ValueError("Revisar el intervalo de las ventanas 1 a 4")
    return paths


if __name__ == "__main__":
    ids = [i for _, group in COURSES.values() for i in group]
    selected = osm(CACHE / "vias-mapocho.json", ids)
    result = {
        "date": DATE, "crs": "EPSG:4326", "order": "lon,lat",
        "attribution": CREDIT, "source": COPYRIGHT, "license": LICENCE,
        "note": "Los pasos registrados (covered) mantienen la continuidad de los cauces. "
                "El sector entre las ventanas 1 y 4 de Pérez Caldera (uncertain) "
                "se sustituye en el visor por una guía discontinua entre las dos bocas. "
                "Red hidrográfica de referencia, sin modelar contaminación ni caudal.",
        "reference": SMA + " · Anexo 2, planilla 3.3, PuntosMonitoreo, filas 14 y 17.",
        "lines": lines(selected),
    }
    (CACHE / "cauces.json").write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(len(selected), "vías originales,", len(result["lines"]), "tramos")
