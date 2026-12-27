"""Second step: lays every source on the same grid.
    python capas.py <folder>"""
import sys, numpy as np, shapefile
from numpy.lib.format import open_memmap
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage as nd
from malla import *
ROOT = sys.argv[1]

# Height, 64 pixels per cell.
P = 64
W, H = COLS * P, ROWS * P
mosaic = np.zeros((28 * 600, 29 * 600), "f4")
for i, lat in enumerate(range(-15, -43, -1)):
    for j, lon in enumerate(range(-75, -46)):
        mosaic[i * 600:i * 600 + 600, j * 600:j * 600 + 600] = np.load(f"{ROOT}/dem/{lat}_{lon}.npy")
x = (WEST + (np.arange(W) + .5) * DLON / P + 75) * 600 - .5
y = (-14 - NORTH + (np.arange(H) + .5) * DLAT / P) * 600 - .5
xi, yi = np.floor(x).astype(int), np.floor(y).astype(int)
fx, fy = (x - xi).astype("f4"), (y - yi).astype("f4")
out = open_memmap(f"{ROOT}/alto.npy", "w+", "f4", (H, W))
for r in range(0, H, 1024):
    s = slice(r, min(H, r + 1024))
    top, low = mosaic[yi[s]], mosaic[yi[s] + 1]
    row = top + (low - top) * fy[s, None]
    a = row[:, xi]
    out[s] = a + (row[:, xi + 1] - a) * fx
del mosaic, out
print("height")

# What covers the ground, as shares of each pixel at 32 per cell, and the water at 750 per degree.
P = 32
W, H = COLS * P, ROWS * P
KINDS = [10, 20, 30, 40, 50, 60, 70, 80, 90]
share = open_memmap(f"{ROOT}/suelo.npy", "w+", "u1", (len(KINDS), H, W))
WW, WH = int(28.5 * 750), int(27.28 * 750)
water = np.zeros((WH, WW), bool)
ex = (WEST + np.arange(W + 1) * DLON / P + 75) * 1500  # edges of the pixels in the source
def between(sums, at, axis):
    """Mean of a run of source pixels from its running sum."""
    i = np.floor(at).astype(int)
    f = (at - i).astype("f4")
    a = np.take(sums, i, axis)
    b = np.take(sums, np.minimum(i + 1, sums.shape[axis] - 1), axis)
    v = a + (b - a) * (f[:, None] if axis == 0 else f)
    return np.diff(v, axis=axis) / np.diff(at).astype("f4").reshape((-1, 1) if axis == 0 else (1, -1))
BAND = 256
strips = {}
def source(a, b):
    """Rows of the whole land cover, counted from 12 S."""
    rows = []
    for t in range(a // 4500, (b - 1) // 4500 + 1):
        if t not in strips:
            strips.clear() if len(strips) > 1 else None
            strips[t] = np.hstack([np.load(f"{ROOT}/wc/{-15 - 3 * t}_{lon}.npy") for lon in range(-75, -45, 3)])
        rows.append(strips[t][max(0, a - t * 4500):b - t * 4500])
    return np.vstack(rows)
for r in range(0, H, BAND):
    ey = (-12 - NORTH + np.arange(r, min(H, r + BAND) + 1) * DLAT / P) * 1500
    a, b = int(ey[0]), int(np.ceil(ey[-1])) + 1
    src = source(a, b)
    for k, kind in enumerate(KINDS):
        m = src == kind
        if kind == 80: m |= src == 0
        if kind == 90: m |= src == 95
        if kind == 30: m |= src == 100
        s = np.zeros((m.shape[0], m.shape[1] + 1), "f4")
        np.cumsum(m, 1, "f4", s[:, 1:])
        s = between(s, ex, 1)
        t = np.zeros((s.shape[0] + 1, s.shape[1]), "f4")
        np.cumsum(s, 0, out=t[1:])
        share[k, r:r + BAND] = np.clip(between(t, ey - a, 0) * 255 + .5, 0, 255)
for r in range(0, WH, 1024):
    n = min(1024, WH - r)
    a = round((-12 - NORTH) * 1500) + r * 2
    src = source(a, a + n * 2)[:, round((WEST + 75) * 1500):][:, :WW * 2]
    m = ((src == 80) | (src == 0)).reshape(n, 2, WW, 2).sum((1, 3))
    water[r:r + n] = m >= 2
strips.clear()
print("cover")

# Regions of life, as they were before the plough: 1829 had no crops to speak of.
r = shapefile.Reader(f"{ROOT}/vec/Ecoregions2017/Ecoregions2017.shp", encoding="latin1")
box = (WEST, SOUTH, EAST, NORTH)
shapes = [(s.shape.__geo_interface__, int(s.record["ECO_ID"])) for s in r.iterShapeRecords(bbox=box) if int(s.record["ECO_ID"]) != 622]
eco = rasterize(shapes, (H, W), transform=from_origin(WEST, NORTH, DLON / P, DLAT / P), dtype="uint16")
# The coast of this source is coarse: the nearest region reaches the water.
hole = eco == 0
at = nd.distance_transform_edt(hole[::2, ::2], return_distances=False, return_indices=True)
near = eco[::2, ::2][tuple(at)]
eco = np.where(hole, near.repeat(2, 0).repeat(2, 1), eco)
np.save(f"{ROOT}/vida.npy", eco)
print("regions")

# Dams did not exist: their lakes go, natural ones stay.
r = shapefile.Reader(f"{ROOT}/vec/HydroLAKES_polys_v10_shp/HydroLAKES_polys_v10_shp/HydroLAKES_polys_v10.shp", encoding="latin1")
dams = [(s.shape.__geo_interface__, 1) for s in r.iterShapeRecords(bbox=box) if s.record["Lake_type"] == 2]
print(len(dams), "dams")
dam = rasterize(dams, water.shape, transform=from_origin(WEST, NORTH, 1 / 750, 1 / 750), dtype="uint8", all_touched=True).astype(bool)
dam = nd.binary_dilation(dam, iterations=5)
np.save(f"{ROOT}/represas.npy", np.packbits(dam, 1))
np.save(f"{ROOT}/agua.npy", np.packbits(water & ~dam, 1))
