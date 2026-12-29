"""Optical bands in real color, reprojected to nodes of the geographic relief."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import rasterio
from rasterio.transform import from_bounds
from rasterio.warp import transform_bounds, reproject, Resampling
from rasterio.windows import from_bounds as window_for

SCENE = "S2C_T19HCD_20261128T144108_L2A"
CATALOG = "https://e84-earth-search-sentinel-data.s3.us-west-2.amazonaws.com/sentinel-2-c1-l2a/"
BASE = CATALOG + "19/H/CD/2026/11/" + SCENE + "/"
AREA = (-70.641, -33.493, -70.107, -33.004)
BANDS = ("B04", "B03", "B02")


def download(folder, name):
    path = folder / (name + ".tif")
    if path.is_file():
        return path
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MAX_RETRY="3"):
        with rasterio.open("/vsicurl/" + BASE + name + ".tif") as source:
            box = transform_bounds("EPSG:4326", source.crs, *AREA)
            window = window_for(*box, transform=source.transform).round_offsets().round_lengths()
            print(name, window, flush=True)
            data = source.read(1, window=window)
            profile = {**source.profile, "width": data.shape[1], "height": data.shape[0],
                       "transform": source.window_transform(window), "compress": "deflate"}
            tmp = path.with_suffix(".part.tif")
            with rasterio.open(tmp, "w", **profile) as out:
                out.write(data, 1)
            tmp.replace(path)
            print(name, path.stat().st_size, flush=True)
    return path


def reflectance(folder, bbox, width, height):
    """Corrección radiométrica según los metadatos STAC de este producto."""
    dst = np.empty((height, width, 3), dtype=np.float32)
    for i, band in enumerate(BANDS):
        with rasterio.open(download(folder, band)) as src:
            reproject(
                source=rasterio.band(src, 1),
                destination=dst[:, :, i],
                dst_transform=from_bounds(*bbox, width, height),
                dst_crs="EPSG:4326", resampling=Resampling.bilinear, num_threads=2,
            )
    # Conservar a cero los píxeles aislados sin lectura en una banda.
    if np.count_nonzero(dst == 0) > dst.size * .0001:
        raise ValueError("La escena no cubre toda la extensión solicitada")
    # Conversión de reflectancia de superficie a RGB para la pantalla.
    # La curva de exposición conserva la nieve sin recortar el detalle del rajo.
    dst = np.maximum(0.0, dst * 0.0001 - 0.1)
    radiance = np.minimum(dst, 1.25)
    return np.uint8(255 * np.clip((1.08 * radiance / (radiance + .25)) ** .70, 0, 1))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("cache", type=Path)
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(lambda band: download(args.cache, band), (*BANDS, "SCL")))
