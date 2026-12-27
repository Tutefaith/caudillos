"""What the real ground is like in every cell, for whoever prices the roads.
    python celdas.py <folder>      after capas.py and lineas.py
Writes docs/celdas.json. Lists go row by row, 228 cells each:
  alto    mean height, tens of metres
  cuesta  mean slope, per cent, of a ground seen every 215 m
  agua    share of the cell under open water, per cent
  rio     biggest river that crosses it: 0 none, 1 stream, 2 river a horse
          fords, 3 big river, 4 wide river that needs boats
  pasos   [x, y, metres] of the saddles where the Andes can be crossed"""
import heapq, json, sys, numpy as np, shapefile
from scipy import ndimage as nd
from malla import *
ROOT = sys.argv[1]
province, _, _ = country()
high = np.load(f"{ROOT}/alto.npy", mmap_mode="r")
N = high.shape[0] // ROWS
def shrink(a, k): return a.reshape(a.shape[0] // k, k, a.shape[1] // k, k).mean((1, 3), dtype="f4")

h8 = shrink(np.asarray(high), N // 8)
mean = shrink(h8, 8)
h = shrink(np.asarray(high), 1 if N < 64 else N // 64)
KM = 111.32
lat = np.radians(NORTH - (np.arange(h.shape[0]) + .5) * DLAT / N)
gy = np.gradient(h, axis=0) / (DLAT * KM * 1000 / N)
gx = np.gradient(h, axis=1) / (DLON * KM * 1000 / N * np.cos(lat))[:, None]
slope = shrink(np.hypot(gx, gy).astype("f4"), N) * 100
del h, gx, gy

wet = np.unpackbits(np.load(f"{ROOT}/agua-limpia.npy"), 1)[:, :int(28.5 * 750)]
ky, kx = 750 * DLAT, 750 * DLON
ys, xs = (np.arange(ROWS + 1) * ky).astype(int), (np.arange(COLS + 1) * kx).astype(int)
water = np.add.reduceat(np.add.reduceat(wet.astype("u4"), ys[:-1], 0), xs[:-1], 1) / (ky * kx) * 100

# A river counts in a cell when it runs through it for a good stretch.
flow = np.zeros((ROWS, COLS), "f4")
r = shapefile.Reader(f"{ROOT}/vec/HydroRIVERS_v10_sa_shp/HydroRIVERS_v10_sa_shp/HydroRIVERS_v10_sa.shp", encoding="latin1")
run = {}
for sr in r.iterShapeRecords(bbox=(WEST, SOUTH, EAST, NORTH)):
    q = sr.record["DIS_AV_CMS"]
    if q < 12: continue
    p = (np.array(sr.shape.points) - [WEST, NORTH]) / [DLON, -DLAT]
    for a, b in zip(p[:-1], p[1:]):
        x, y = np.floor((a + b) / 2).astype(int)
        if not (0 <= x < COLS and 0 <= y < ROWS): continue
        size = int(np.searchsorted([130, 600, 2000], q)) + 1
        run[y, x, size] = run.get((y, x, size), 0) + float(np.hypot(*(b - a)))
river = np.zeros((ROWS, COLS), "u1")
for (y, x, size), long in run.items():
    if long > .3: river[y, x] = max(river[y, x], size)

# The two seas rise at once; where they would meet is the ridge of the Andes, and
# its lowest points are the passes.
side = np.zeros(h8.shape, "i1")
sea = nd.binary_opening(h8 <= 0, iterations=3)
lab, n = nd.label(sea)
heap = []
for i, box_ in enumerate(nd.find_objects(lab), 1):
    m = lab[box_] == i
    if m.sum() < 3000: continue
    y, x = np.nonzero(m); y += box_[0].start; x += box_[1].start
    side[y, x] = 1 if x.mean() < 60 * 8 else 2
edge = (side > 0) & (nd.minimum_filter(side, 3) == 0)
for y, x in zip(*np.nonzero(edge)): heap.append((float(h8[y, x]), int(y), int(x)))
heapq.heapify(heap)
H, W = h8.shape
while heap:
    v, y, x = heapq.heappop(heap)
    for a, b in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
        if 0 <= a < H and 0 <= b < W and not side[a, b]:
            side[a, b] = side[y, x]
            heapq.heappush(heap, (max(v, float(h8[a, b])), a, b))
ridge = np.full(h8.shape, np.inf, "f4")
for sh, ax in ((1, 0), (1, 1)):
    other, there = np.roll(side, -sh, ax), np.roll(h8, -sh, ax)
    m = side + other == 3
    m[(-1, slice(None)) if ax == 0 else (slice(None), -1)] = False
    ridge[m] = np.minimum(ridge[m], np.maximum(h8, there)[m])
low = ridge.reshape(ROWS, 8, COLS, 8).min((1, 3))
near = nd.minimum_filter(low, (7, 7), mode="constant", cval=np.inf)
passes = [[int(x), int(y), int(round(float(low[y, x])))] for y, x in zip(*np.nonzero(np.isfinite(low) & (low == near) & (low > 400)))]

rows = lambda a: np.round(a).astype(int).ravel().tolist()
land = province > 0
json.dump({"cols": COLS, "rows": ROWS, "alto": rows(np.maximum(0, mean) / 10), "cuesta": rows(slope),
           "agua": rows(np.minimum(100, water)), "rio": rows(river), "pasos": passes},
          open(f"{HERE}/../../../docs/celdas.json", "w"), separators=(",", ":"))
print(len(passes), "passes", np.bincount(river[land]), "slope", np.percentile(slope[land], [5, 50, 90, 99]).round(1), "height", mean[land].max())
for x, y, m in passes: print(x, y, m, round(NORTH - (y + .5) * DLAT, 2), round(WEST + (x + .5) * DLON, 2))
