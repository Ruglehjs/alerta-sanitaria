"""Imágenes regionales. Ejecutar tras regiones.py, con rasterio y cwebp.

Escenas Sentinel-2 L2A Collection 1 de Earth Search. Sólo se leen las ventanas
necesarias de B04, B03, B02 y SCL. Se usa una única fecha por río. La escena
ilustra el territorio sin inferir la calidad del agua a partir de su apariencia.

Contains modified Copernicus Sentinel data 2026.
"""
import argparse
from hashlib import sha256
import json
import math
import subprocess

import numpy as np
from PIL import Image
import rasterio
from rasterio.features import rasterize
from rasterio.transform import from_bounds
from rasterio.warp import Resampling, reproject, transform_bounds, transform_geom
from rasterio.windows import Window, from_bounds as window_for
from shapely.geometry import shape

from capas import DEST, ROOT, convert, geometry

DIR = ROOT / "qa/recorrido/regiones"
CACHE = DIR / "sentinel"
CATALOG = "https://earth-search.aws.element84.com/v1/collections/sentinel-2-c1-l2a/items/"
RGB = ("red", "green", "blue")
SCENES = {
    "aconcagua": "S2B_T19HBD_20260914T144413_L2A",
    "blanco": "S2C_T19HCD_20261228T144149_L2A",
    "choapa": "S2A_T19JBF_20260703T145055_L2A",
    "cruces": "S2B_T18HXB_20261203T145139_L2A",
    "damas": "S2B_T18GXA_20261203T145139_L2A",
    "estrecho": "S2C_T19JCH_20261228T144149_L2A",
    "la-ligua": "S2C_T19HBE_20261108T143942_L2A",
    "loa": "S2B_T19KER_20260924T144451_L2A",
    "maipo": "S2B_T19HBC_20260914T144413_L2A",
}


def item(scene):
    path = CACHE / (scene + ".json")
    if path.exists():
        data = path.read_bytes()
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        data = subprocess.check_output(["curl", "-fsSL", "--retry", "2",
                                        "--max-time", "40", CATALOG + scene])
    payload = json.loads(data)
    if payload["id"] != scene or payload["collection"] != "sentinel-2-c1-l2a":
        raise ValueError(f"Registro distinto del solicitado para {scene}")
    if not path.exists():
        path.write_bytes(data)
    return payload


def band(folder, scene, key, bounds):
    """Incluye dos píxeles de margen para la interpolación de los bordes."""
    asset = scene["assets"][key]
    path = folder / (scene["id"] + "-" + key + ".tif")
    if not path.exists():
        folder.mkdir(parents=True, exist_ok=True)
        with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MAX_RETRY="3"):
            with rasterio.open("/vsicurl/" + asset["href"]) as src:
                area = transform_bounds("EPSG:4326", src.crs, *bounds)
                win = window_for(*area, transform=src.transform)
                left, top = math.floor(win.col_off) - 2, math.floor(win.row_off) - 2
                win = Window(left, top, math.ceil(win.width) + 5, math.ceil(win.height) + 5)
                data = src.read(1, window=win, boundless=True, fill_value=0)
                profile = {**src.profile, "width": win.width, "height": win.height,
                           "transform": src.window_transform(win), "compress": "deflate"}
        tmp = path.with_suffix(".part.tif")
        with rasterio.open(tmp, "w", **profile) as out:
            out.write(data, 1)
        tmp.replace(path)
    return path


def classify(path, meta):
    """Valida el rectángulo y un corredor de 100 m a cada lado de los cauces."""
    with rasterio.open(path) as src:
        left, bottom, right, top = transform_bounds("EPSG:4326", src.crs, *meta["bounds"])
        if (left < src.bounds.left or right > src.bounds.right
                or bottom < src.bounds.bottom or top > src.bounds.top):
            raise ValueError("La ventana SCL no cubre la región")
        scl = src.read(1)
        river = transform_geom("EPSG:4326", src.crs, {
            "type": "MultiLineString", "coordinates": [line["points"] for line in meta["lines"]],
        })
        # El ancho del corredor se expresa en metros sobre la proyección UTM.
        corridor = rasterize([shape(river).buffer(100)], out_shape=src.shape,
                             transform=src.transform, all_touched=True).astype(bool)
    if not corridor.any():
        raise ValueError("El trazado está fuera de la imagen")
    # SCL 0 y 1 son celdas sin dato o defectuosas. 3 es sombra de nube.
    # 8, 9 y 10 indican nubes de probabilidad media, alta o cirros.
    cloudy = np.isin(scl, [3, 8, 9, 10])
    return int((scl < 2).sum()), int(cloudy[corridor].sum()), round(100 * float(cloudy.mean()), 4)


def color(folder, scene, meta):
    """Aproxima el tamaño de píxel en ambos ejes y conserva norte arriba."""
    dx, dy = meta["metersPerStep"]
    height = 1440
    width = 2 * round(height * dx / dy / 2)
    bounds = meta["bounds"]
    grid = from_bounds(*bounds, width, height)
    rgb = np.empty((height, width, 3), dtype=np.uint8)
    missing = None
    for i, key in enumerate(RGB):
        props = scene["assets"][key]["raster:bands"][0]
        data = np.empty((height, width), dtype=np.float32)
        with rasterio.open(band(folder, scene, key, bounds)) as src:
            # Hay lecturas aisladas ausentes en una sola banda. Al reducir a
            # unos 11 m se ponderan sólo las lecturas válidas por área cubierta.
            invalid = src.read(1) == props["nodata"]
            if invalid.mean() > 0.0001 or (missing is not None and np.any(missing & invalid)):
                raise ValueError(f"Hay huecos en la banda {key} de {scene['id']}")
            missing = invalid if missing is None else missing | invalid
            reproject(
                source=rasterio.band(src, 1), destination=data, dst_transform=grid,
                dst_crs="EPSG:4326", resampling=Resampling.average, num_threads=2,
                src_nodata=props["nodata"], dst_nodata=0,
            )
        if np.any(data == 0) or not np.isfinite(data).all():
            raise ValueError(f"La banda {key} no cubre el recorte de {scene['id']}")
        # Reflectancia de superficie y la misma curva de exposición que en satelite.py.
        radiance = np.clip(data * props["scale"] + props["offset"], 0, 1.25)
        rgb[:, :, i] = 255 * np.clip((1.08 * radiance / (radiance + .25)) ** .70, 0, 1)
    return rgb


def encode(rgb, folder, name):
    """Reduce la calidad sólo si hace falta para que el color pese menos de 400 kB."""
    png, webp = folder / (name + ".png"), folder / (name + ".webp")
    Image.fromarray(rgb).save(png)
    for quality in (85, 82, 79, 75, 71, 67):
        convert(png, webp, quality=quality)
        if webp.stat().st_size <= 400_000:
            (DEST / webp.name).write_bytes(webp.read_bytes())
            return
    raise ValueError(f"Revisar el tamaño de {webp.name}")


def build(river, scene_id):
    folder = CACHE / river
    folder.mkdir(parents=True, exist_ok=True)
    meta = json.loads((DIR / (river + ".json")).read_bytes())
    scene = item(scene_id)
    scl = band(folder, scene, "scl", meta["bounds"])
    missing, cloudy, fraction = classify(scl, meta)
    print(river, scene_id, f"{missing} celdas inválidas, {cloudy} con nubes en el corredor, "
          f"{fraction}% de nubosidad total", flush=True)
    if missing or cloudy:
        raise ValueError(f"Revisar la máscara SCL de {river}")

    image = color(folder, scene, meta)
    data = np.fromfile(DIR / (river + ".f32"), dtype="<f4")
    if sha256(data).hexdigest() != meta["sha256"]:
        raise ValueError(f"Revisar las alturas de {river}")
    alt, texture = river + "-altitud", river + "-color"
    encode(image, folder, texture)
    geometry(data.reshape(meta["height"], meta["width"]), folder, alt)

    info = {key: meta[key] for key in ("bounds", "width", "height", "focus", "site")}
    info.update({
        "heightMap": alt, "tiles": [{"id": texture, "bounds": meta["bounds"]}],
        "date": scene["properties"]["datetime"][:10], "source": CATALOG + scene_id,
    })
    hydro = {**meta["osm"], "crs": meta["crs"], "order": "lon,lat", "lines": meta["lines"]}
    (DEST / (river + ".json")).write_text(json.dumps(info, ensure_ascii=False, indent=2) + "\n")
    (DEST / (river + "-cauces.json")).write_text(
        json.dumps(hydro, ensure_ascii=False, separators=(",", ":")) + "\n"
    )


def check(river, scene_id):
    """Contrasta los archivos de entrega con la malla y los cauces, sin red."""
    meta = json.loads((DIR / (river + ".json")).read_bytes())
    info = json.loads((DEST / (river + ".json")).read_bytes())
    hydro = json.loads((DEST / (river + "-cauces.json")).read_bytes())
    if (any(info[k] != meta[k] for k in ("bounds", "width", "height", "focus", "site"))
            or info["source"] != CATALOG + scene_id
            or info["date"].replace("-", "") != scene_id.split("_")[2][:8]
            or info["heightMap"] != river + "-altitud"
            or info["tiles"] != [{"id": river + "-color", "bounds": meta["bounds"]}]
            or not hydro["lines"] or hydro["lines"] != meta["lines"]):
        raise ValueError(f"Registros distintos para {river}")
    color_path = DEST / (river + "-color.webp")
    with Image.open(color_path) as photo:
        photo.load()
        if (photo.mode != "RGB" or min(photo.size) < 1024 or max(photo.size) > 1440
                or color_path.stat().st_size > 400_000):
            raise ValueError(f"Revisar la foto de {river}")
    with Image.open(DEST / (river + "-altitud.webp")) as image:
        encoded = np.array(image, dtype=np.int32)
    original = np.fromfile(DIR / (river + ".f32"), dtype="<f4").reshape(513, 513)
    decoded = encoded[:, :, 0] * 256 + encoded[:, :, 1] - 512
    if (sha256(original).hexdigest() != meta["sha256"]
            or decoded.shape != original.shape or np.max(np.abs(decoded - original)) > 0.501):
        raise ValueError(f"Revisar las cotas de {river}")
    print(f"{river} · {info['date']} · capas verificadas")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true", help="Sólo comprueba los archivos locales")
    args = parser.parse_args()
    if not args.check:
        DEST.mkdir(parents=True, exist_ok=True)
    for course, code in SCENES.items():
        if not args.check:
            build(course, code)
        check(course, code)
