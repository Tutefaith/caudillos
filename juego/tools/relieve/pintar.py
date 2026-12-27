"""Fourth step: paints the whole map and cuts it in tiles.
    python pintar.py <folder> <output folder>"""
import json, os, sys, numpy as np
from multiprocessing import Pool
from numpy.lib.format import open_memmap
from PIL import Image
from scipy import ndimage as nd
from malla import *
from pintura import Painter, P, W, H
ROOT, OUT = sys.argv[1:3]
STEP, TILE = 1024, 512
LEVELS = [(64, 60), (32, 58), (16, 66), (8, 72)]  # pixels per cell and quality
def paint(at):
    global painter
    y, x = at
    if "painter" not in globals(): painter = Painter(ROOT)
    out = np.load(f"{ROOT}/pintura.npy", mmap_mode="r+")
    y1, x1 = min(H, y + STEP), min(W, x + STEP)
    out[y:y1, x:x1] = painter.window(y, y1, x, x1) + .5
def cut(level):
    p, quality = level
    a = np.load(f"{ROOT}/pintura-{p}.npy", mmap_mode="r")
    sea = np.load(f"{ROOT}/mar.npy", mmap_mode="r")  # 8 per cell, True where only water shows
    missing, size = [], 0
    os.makedirs(f"{OUT}/{p}", exist_ok=True)
    for ty in range(-(-a.shape[0] // TILE)):
        for tx in range(-(-a.shape[1] // TILE)):
            k = p / 8
            if sea[int(ty * TILE / k):int((ty + 1) * TILE / k) + 1, int(tx * TILE / k):int((tx + 1) * TILE / k) + 1].all():
                missing.append([tx, ty]); continue
            f = f"{OUT}/{p}/{tx}-{ty}.webp"
            Image.fromarray(np.array(a[ty * TILE:(ty + 1) * TILE, tx * TILE:(tx + 1) * TILE])).save(f, quality=quality, method=6)
            size += os.path.getsize(f)
    return p, missing, size
if __name__ == "__main__":
    if "cortar" not in sys.argv:
        open_memmap(f"{ROOT}/pintura.npy", "w+", "u1", (H, W, 3)).flush()
        with Pool(4) as pool: pool.map(paint, [(y, x) for y in range(0, H, STEP) for x in range(0, W, STEP)], chunksize=1)
        a = np.load(f"{ROOT}/pintura.npy", mmap_mode="r")
        np.save(f"{ROOT}/pintura-64.npy", a)
        for p in (32, 16, 8):
            h, w = a.shape[0] // 2, a.shape[1] // 2
            half = np.empty((h, w, 3), "u1")
            for r in range(0, h, 512):
                b = np.asarray(a[r * 2:min(h, r + 512) * 2]).astype("f4")
                half[r:r + 512] = b.reshape(-1, 2, w, 2, 3).mean((1, 3)) + .5
            np.save(f"{ROOT}/pintura-{p}.npy", half); a = half
    # Water: a small picture of its colours, that shows through its shape.
    wet = np.unpackbits(np.load(f"{ROOT}/agua-limpia.npy"), 1)
    y, x = [np.minimum(np.floor((np.arange(n * 8) + .5) * d * 750 / 8).astype(int), wet.shape[i] - 1) for i, (n, d) in enumerate(((ROWS, DLAT), (COLS, DLON)))]
    m = nd.uniform_filter(wet.astype("f4"), 11)[y][:, x]
    np.save(f"{ROOT}/mar.npy", nd.binary_erosion(m > .999, iterations=2, border_value=1))
    deep = nd.gaussian_filter(m, 14)[::2, ::2]
    far = nd.gaussian_filter(m, 50)[::2, ::2]
    lon = WEST + (np.arange(COLS * 4) + .5) * DLON / 4; lat = NORTH - (np.arange(ROWS * 4) + .5) * DLAT / 4
    t = (step(.5, 1, deep) * .55 + step(.55, 1, far) * .45)[..., None]
    col = np.array([104, 124, 118], "f4") * (1 - t) + np.array([46, 66, 74], "f4") * t
    # The river of the Plate comes down the colour of a lion.
    d = np.hypot((lon[None] + 58.5) / 3.4 * 1.1 + (lat[:, None] + 34.3) / 5, (lat[:, None] + 34.5) / 1.5)
    silt = (1 - step(.25, 1.25, d))[..., None]
    col = col + (np.array([142, 128, 98], "f4") - col) * silt * .62
    n = np.random.default_rng(7)
    for s, w in ((5, 26), (14, 60)):
        col += (nd.gaussian_filter(n.random(col.shape[:2]), (s * .7, s)) - .5)[..., None] * w * (1 if s < 5 else 3)
    Image.fromarray(np.clip(col, 0, 255).astype("u1")).save(f"{OUT}/mar.webp", quality=92, method=6)
    # And the whole country, small, for what has not arrived yet.
    a = np.load(f"{ROOT}/pintura-8.npy")
    Image.fromarray(a).resize((COLS * 4, ROWS * 4), Image.BOX).save(f"{OUT}/pais.webp", quality=62, method=6)

    with Pool(4) as pool: done = pool.map(cut, LEVELS, chunksize=1)
    for p, missing, size in done: print(p, "missing", len(missing), "bytes", size)
    json.dump({p: missing for p, missing, _ in done}, open(f"{HERE}/../../art/mapa-faltan.json", "w"), separators=(",", ":"))
