"""Downloads what the relief map is made from. Run first.
    python datos.py <folder>
Sources and licences: docs/mapa.md."""
import os, subprocess, sys, zipfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np, rasterio
from rasterio.enums import Resampling
from rasterio.errors import RasterioIOError

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MAX_RETRY="4",
                  GDAL_HTTP_RETRY_DELAY="3", CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif")
ROOT = sys.argv[1]
WEST, EAST, SOUTH, NORTH = -75, -46, -42, -14

def dem(lat, lon):
    """Copernicus GLO-90, one degree at 600 pixels."""
    out = f"{ROOT}/dem/{lat}_{lon}.npy"
    if os.path.exists(out): return
    n = f"Copernicus_DSM_COG_30_S{-lat:02d}_00_W{-lon:03d}_00_DEM"
    url = f"/vsicurl/https://copernicus-dem-90m.s3.eu-central-1.amazonaws.com/{n}/{n}.tif"
    try:
        with rasterio.open(url) as d:
            a = d.read(1, out_shape=(600, 600), resampling=Resampling.average)
    except RasterioIOError as e:
        if "404" not in str(e) and "not recognized" not in str(e) and "No such file" not in str(e): raise
        a = np.zeros((600, 600), "f4")  # open sea has no tile
    np.save(out, a.astype("f4"))

def cover(lat, lon):
    """ESA WorldCover 2021, three degrees at 4500 pixels (about 75 m)."""
    out = f"{ROOT}/wc/{lat}_{lon}.npy"
    if os.path.exists(out): return
    url = ("/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/"
           f"ESA_WorldCover_10m_2021_v200_S{-lat:02d}W{-lon:03d}_Map.tif")
    try:
        with rasterio.open(url) as d:
            a = d.read(1, out_shape=(4500, 4500))
    except RasterioIOError as e:
        if "404" not in str(e) and "not recognized" not in str(e) and "No such file" not in str(e): raise
        a = np.full((4500, 4500), 80, "u1")
    np.save(out, a)

def archive(url):
    name = url.rsplit("/", 1)[1]
    folder = f"{ROOT}/vec/{name[:-4]}"
    if os.path.isdir(folder): return
    subprocess.run(["curl", "-sSfL", "--retry", "3", "-o", f"{ROOT}/vec/{name}", url], check=True)
    with zipfile.ZipFile(f"{ROOT}/vec/{name}") as z:
        z.extractall(folder)  # zipfile drops absolute and parent paths

for f in ("dem", "wc", "vec"): os.makedirs(f"{ROOT}/{f}", exist_ok=True)
with ThreadPoolExecutor(4) as pool:
    jobs = [pool.submit(archive, u) for u in (
        "https://storage.googleapis.com/teow2016/Ecoregions2017.zip",
        "https://data.hydrosheds.org/file/HydroRIVERS/HydroRIVERS_v10_sa_shp.zip",
        "https://data.hydrosheds.org/file/hydrolakes/HydroLAKES_polys_v10_shp.zip")]
    jobs += [pool.submit(cover, lat, lon) for lat in range(-42, -12, 3) for lon in range(-75, -45, 3)]
    jobs += [pool.submit(dem, lat, lon) for lat in range(SOUTH, NORTH) for lon in range(WEST, EAST)]
    for j in jobs: j.result()
print("ready")
