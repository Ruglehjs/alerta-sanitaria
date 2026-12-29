"""Recortes de contexto para los otros nueve ríos. Ejecutar desde la raíz.

Python 3.11+, NumPy, Pillow, pyproj y Shapely 2. El modelo, el formato de
alturas y los límites inclusivos son los de relieve.py. Cada línea conserva
los vértices OSM, salvo el corte en el borde. No conectar líneas entre sí.
Las coordenadas de encuadre nunca identifican una muestra individual.

Los trazados, © colaboradores de OpenStreetMap, se distribuyen bajo ODbL 1.0.
Selección regional sobre los tramos documentados en docs/mapa-rios.md.
"""
import json
from pathlib import Path

from pyproj import Transformer
from shapely import LineString, clip_by_rect, get_parts

import cauces
import relieve

OUT = Path("qa/recorrido/regiones")
HALF = 256
# Vías consecutivas, en el orden de la corriente. Los pasos cubiertos del Loa
# y el Blanco conservan el trazado OSM y se distinguen del agua a cielo abierto.
# El Blanco termina en el nodo 2379421429, donde se encuentra con el Juncal.
WAYS = {
    "loa": [348448204, 473371846, 473371847, 343963503, 23012010, 142659610],
    "estrecho": [1343853749],
    "choapa": [210862211, 456685135],
    "la-ligua": [28773263],
    "blanco": [1264089502, 1264089504, 1264089505, 1264089506, 30434290, 65600574],
    "aconcagua": [1037948978],
    "maipo": [23531783, 333740444, 825818542],
    "cruces": [1192016190, 1192016191],
    "damas": [51127431, 27672433],
}


def sectors():
    stations = {s["codigo"]: s for s in json.loads(Path("src/rios/estaciones.json").read_bytes())}

    def dga(site, *codes):
        group = [stations[code] for code in codes]
        # Centrar sobre el grupo cercano. No promediar estaciones de toda la cuenca.
        center = [sum(s[axis] for s in group) / len(group) for axis in ("longitud", "latitud")]
        rows = ", ".join(str(s["fila"]) for s in group)
        unit = "fila" if len(group) == 1 else "filas"
        return site, center, f"DGA, inventario de estaciones, {unit} {rows}. {group[0]['url']}"

    def utm(zone, east, north):
        return Transformer.from_crs(32700 + zone, 4326, always_xy=True).transform(east, north)

    return {
        "loa": dga("Embalse Conchi y vado Santa Bárbara", "02104002", "02104013"),
        "estrecho": (
            "Confluencia con la quebrada Los Barriales", (-70.099, -29.245),
            "Sector aguas abajo del nodo OSM 1255859557. La unión aparece en las vías 1343853749 "
            "y 109791021. La ubicación puntual del sensor NE-3 queda sin precisar. "
            "https://www.sea.gob.cl/sites/default/files/migration_files/"
            "1_carta_pl_0147_del_02_de_agosto_del_2013.pdf#page=8",
        ),
        "choapa": dga("Huentelauquén", "04735001"),
        "la-ligua": (
            "Quinquimo", utm(19, 282028, 6407980),
            "DGA, Análisis crítico de redes hidrométricas, estación 05221002, WGS84 19S. "
            "https://bibliotecadigital.ciren.cl/bitstream/handle/20.500.13082/32942/"
            "DGA_2013_analisis_critico_redes_hidrometricas_regiones_V_VIII_Region_Metropolitana.pdf"
            "?isAllowed=y&sequence=1#page=19",
        ),
        "blanco": dga("Río Blanco y central hidroeléctrica", "05402001", "05402013"),
        "aconcagua": dga("Puente Colmo y Concón", "05426003", "05428015"),
        "maipo": (
            "Tramo bajo del río Maipo", utm(19, 260000, 6274000),
            "Encuadre aproximado del sector de M3 y M4 según la grilla de la figura 1. "
            "M1 queda fuera del recorte. M2 corresponde al pozo de la APR. "
            "https://www.biobiochile.cl/static/documentos/2026/12/rio-maipo.pdf#page=2",
        ),
        "cruces": (
            "Entrada al humedal", utm(18, 658769, 5614398),
            "Informe EULA 2357/2026, p. 213 del PDF, E-3, WGS84 18S. Se usó el huso "
            "del certificado por la diferencia con la planilla. "
            "https://ssa.sma.gob.cl/Documento/Descargar/1418747#page=213",
        ),
        "damas": dga("Ruta 5 y Tacamó", "10362002", "10362001"),
    }


def crop(course, ways, bounds):
    previous = None
    result = []
    for key in WAYS[course]:
        way = ways[key]
        if previous is not None and previous != way["nodes"][0]:
            raise ValueError(f"Revisar la unión de {course} antes de la vía {key}")
        previous = way["nodes"][-1]
        if way["tags"]["waterway"] not in ("river", "stream"):
            raise ValueError(f"Revisar el tipo de la vía {key}")
        tunnel = way["tags"].get("tunnel")
        if tunnel not in (None, "culvert"):
            raise ValueError(f"Revisar el paso cubierto de la vía {key}")
        role = "covered" if tunnel else "main"
        # Ambos segmentos sin nombre comparten nodos con el eje del río Blanco.
        name = "Río Blanco" if key in (1264089506, 30434290) else way["tags"]["name"]
        geom = LineString([(p["lon"], p["lat"]) for p in way["geometry"]])
        for i, part in enumerate(get_parts(clip_by_rect(geom, *bounds))):
            if part.geom_type != "LineString" or part.length == 0:
                raise ValueError(f"Recorte inválido en la vía {key}")
            result.append({
                "id": f"{course}-{key}-{i}", "course": course, "role": role, "way": key,
                "name": name, "points": list(part.coords),
            })
    if not result:
        raise ValueError(f"Falta un trazado dentro de {bounds}")
    return result


if __name__ == "__main__":
    selected = cauces.osm(OUT / "vias-regionales.json", [way for ids in WAYS.values() for way in ids])
    for river, (site, center, reference) in sectors().items():
        n = relieve.N
        x, y = (round(v * n) for v in center)
        bbox = [(x - HALF) / n, (y - HALF) / n, (x + HALF) / n, (y + HALF) / n]
        z, meta = relieve.window(bbox)
        lines = crop(river, selected, bbox)
        meta.update({
            "site": site, "focus": [x / n, y / n], "reference": reference,
            "osm": {"date": cauces.DATE, "attribution": cauces.CREDIT,
                    "license": cauces.LICENCE, "source": cauces.COPYRIGHT},
            "lines": lines,
        })
        relieve.save(OUT / river, z, meta)
        print(f"{river} · {site} · {z.min():.1f} a {z.max():.1f} m · "
              f"{len(lines)} tramos, {sum(len(line['points']) for line in lines)} vértices")
