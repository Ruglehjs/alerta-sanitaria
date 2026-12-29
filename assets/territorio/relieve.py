"""Genera la malla del Mapocho desde la raíz con Python 3.11+, NumPy y Pillow.

Copernicus DEM GLO-30 es un modelo de superficie. Puede incluir vegetación,
edificios y rellenos. El relieve histórico no acredita la forma actual de la
mina, la cota de una muestra, el caudal o una trayectoria de contaminación.

Cada .f32 guarda alturas EGM2008 en metros, filas de norte a sur y columnas
de oeste a este. Leer con np.fromfile(path, '<f4').reshape(height, width).
Los límites corresponden al primer y último nodo de cada eje. La fila i y la
columna j se ubican en (west + j * step, north - i * step), sin medio píxel.
"""
from hashlib import file_digest, sha256
import json
import math
from pathlib import Path
import subprocess

import numpy as np
from PIL import Image

CACHE = Path("qa/recorrido/relieve")
N = 3600  # Nodos por grado en las teselas usadas de Chile continental.
SOURCE = "https://copernicus-dem-30m.s3.amazonaws.com"
LICENCE = (
    "https://dataspace.copernicus.eu/explore-data/data-collections/"
    "copernicus-contributing-missions/collections-description/COP-DEM"
)
CREDIT = (
    "produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence "
    "and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; "
    "all rights reserved."
)
# Conservar el corte de los GeoTIFF. El par (S, W) designa la esquina suroeste.
CHECKSUMS = {
    (22, 69): "ab2a48c25bf8af13375488eddca9f4a5b95ac8d36f763b8562e1beebf9b22fa1",
    (23, 69): "abd2b5979e08ec049430a62f52e51aa3f4beda9e7bea79c0a39f2ea0fef12532",
    (30, 71): "ef0a6d0e85c43ff51f6ae876c3fab98ff2d8f121163929aa6d50f4ab0252b4aa",
    (32, 72): "f840313769affb4dfe02d1f516f9554265eb0913ea742c20bbd621235c34983e",
    (33, 71): "dd4f091f88edef2389204482a792b3c2ad47333e37bad941d29b119744ab75a0",
    (33, 72): "48f07f28c59fcd6bef15ba194e2be2b3c72ae52e75ecf33c316d0f083d8183e7",
    (34, 71): "a27fc1c1b4ef86047f3d7523c222fdbb322a3e3aff09bb6a7d5d30b6fe2c91c1",
    (34, 72): "41d64133c16b5704183212363bf0d2e735f36d1003491e5c28c3a52bd00dbc89",
    (40, 74): "393e16468111c24fcfce5b53a12cf6e5cf6e617bf92707e174b1db96101bccd2",
    (41, 74): "4b901257f71a555d7e976ea075ec0a164adb49ec4dd34863dd2c2c0a9f8d06ad",
}


def tile(s, w):
    """Verifica tanto los bytes como el registro de nodos RasterPixelIsPoint."""
    name = f"Copernicus_DSM_COG_10_S{s:02}_00_W{w:03}_00_DEM"
    url = f"{SOURCE}/{name}/{name}.tif"
    path = CACHE / f"{name}.tif"
    expected = CHECKSUMS[s, w]
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(".part")
        subprocess.run(["curl", "-fsSL", "--retry", "3", "--max-time", "150",
                        "-o", str(tmp), url], check=True)
        tmp.replace(path)
    with path.open("rb") as source:
        if file_digest(source, "sha256").hexdigest() != expected:
            raise ValueError(f"Cambió el GeoTIFF. Revisar la fuente antes de usar {url}")
    with Image.open(path) as image:
        tags = image.tag_v2
        keys = tags[34735]
        geo = {keys[i]: keys[i + 3] for i in range(4, len(keys), 4)}
        if (image.size != (N, N) or image.mode != "F"
                or geo[2048] != 4326 or geo[1025] != 2
                or tags[33550][:2] != (1 / N, 1 / N)
                or tags[33922] != (0, 0, 0, -w, 1 - s, 0)):
            raise ValueError(f"Registro geográfico distinto del esperado en {path}")
        return np.asarray(image), {"url": url, "sha256": expected}


def window(bounds):
    """Recorta nodos nativos. En AWS cada tesela omite los bordes sur y este."""
    west, south, east, north = bounds
    x0, y1, x1, y0 = (round(v * N) for v in (west, -south, east, -north))
    if [x0 / N, -y1 / N, x1 / N, -y0 / N] != list(bounds) or x0 >= x1 or y0 >= y1:
        raise ValueError("Los límites deben coincidir con nodos enteros en segundos de arco")
    z = np.full((y1 - y0 + 1, x1 - x0 + 1), np.nan, dtype="<f4")
    sources = []
    for r in range(y0 // N, y1 // N + 1):
        for c in range(x0 // N, x1 // N + 1):
            data, source = tile(r + 1, -c)
            sources.append(source)
            x, y = c * N, r * N
            l, t = max(x0, x), max(y0, y)
            right, bottom = min(x1 + 1, x + N), min(y1 + 1, y + N)
            z[t-y0:bottom-y0, l-x0:right-x0] = data[t-y:bottom-y, l-x:right-x]
    if not np.isfinite(z).all() or z.min() < -100 or z.max() > 7000:
        raise ValueError("Alturas fuera del rango esperado o nodos ausentes")

    # Radios locales WGS84 para la relación de aspecto del terreno en el centro.
    phi = math.radians((south + north) / 2)
    e2 = 0.0066943799901413165
    q = 1 - e2 * math.sin(phi) ** 2
    d = 6378137 * math.radians(1 / N)
    dx, dy = d * math.cos(phi) / math.sqrt(q), d * (1 - e2) / q**1.5
    return z, {
        "width": z.shape[1], "height": z.shape[0], "bounds": bounds,
        "west": west, "south": south, "east": east, "north": north,
        "crs": "EPSG:4326", "vertical": "EGM2008", "step": 1 / N, "dtype": "<f4",
        "min": float(z.min()), "max": float(z.max()), "sha256": sha256(z).hexdigest(),
        "metersPerStep": [round(dx, 4), round(dy, 4)], "sources": sources,
        "attribution": CREDIT, "license": LICENCE, "dataset": "Copernicus DEM GLO-30",
    }


def save(path, z, meta):
    path.parent.mkdir(parents=True, exist_ok=True)
    for suffix, content in [
        (".f32", z.tobytes()),
        (".json", (json.dumps(meta, ensure_ascii=False, separators=(",", ":")) + "\n").encode()),
    ]:
        tmp = path.with_suffix(suffix + ".tmp")
        tmp.write_bytes(content)
        tmp.replace(path.with_suffix(suffix))


# Los centros de cajas OSM son referencias visuales, no puntos de muestreo
# ni bocatomas. Se usan sólo para comprobar cobertura junto con los controles SMA.
CHECKS = [
    ("Rajo Los Bronces", -70.2802336, -33.1471607, "OSM/way/1264484622"),
    ("Planta Los Bronces", -70.2862791, -33.1461175, "OSM/way/1264484623"),
    ("Confluencia", -70.3260862, -33.1676292, "OSM/way/1264484624"),
    ("Planta de neutralización", -70.337060, -33.174263, "SMA 1104458097 p. 26"),
    ("Plomito y Dolores", -70.337334, -33.175351, "SMA 1104458097 p. 26"),
    ("SF-VTO", -70.33665, -33.18258, "src/geo.ts"),
    ("Ventana 1", -70.341000, -33.198040, "SMA 2071200009400 fila 14"),
    ("Ventana 4", -70.346268, -33.227232, "SMA 2071200009400 fila 17"),
    ("SF-PMS", -70.34492, -33.2492, "src/geo.ts"),
    ("SF-AYL", -70.36411, -33.3409, "src/geo.ts"),
    ("YL-ASF", -70.36407, -33.34459, "src/geo.ts"),
    ("RM-LA", -70.39812, -33.37389, "src/geo.ts"),
    ("Aguas arriba planta San Enrique", -70.473496, -33.362631, "SMA 2071200009400 fila 18"),
    ("Planta San Enrique", -70.479518, -33.3630607, "OSM/way/1264987935"),
    ("Recinto San Enrique", -70.4826831, -33.3644924, "OSM/way/1264987936"),
    ("Pérez Caldera 1", -70.340563, -33.205446, "0699-RM"),
    ("Pérez Caldera 2", -70.343229, -33.221139, "0700-RM"),
    ("Las Tórtolas", -70.732917, -33.129992, "0703-RM"),
]


if __name__ == "__main__":
    grid, info = window([-70.9, -33.6, -70.1, -33.0])
    if info["sha256"] != "e40243ce93402e6e3176dd832f1c3fba336fe6c577e4ef65a5bce08d90ce79f9":
        raise ValueError("Cambió la malla de referencia del Mapocho")
    for name, lon, lat, source in CHECKS:
        x, y = (lon - info["west"]) * N, (info["north"] - lat) * N
        if not (0 <= x <= info["width"] - 1 and 0 <= y <= info["height"] - 1):
            raise ValueError(f"{name} fuera de la malla")
        print(f"{name} ({lon}, {lat}) · nodo más cercano {grid[round(y), round(x)]:.1f} m · {source}")
    save(CACHE / "relieve", grid, info)
