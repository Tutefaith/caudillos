"""Third step: water, rivers and borders as lines the game draws at the
resolution of each screen.
    python lineas.py <folder> <folder of Natural Earth> <output folder>
Writes one file for far views, one for middle ones and sixteen for near ones. Numbers are
varints; see juego/src/lineas.js, that reads them."""
import collections, json, os, sys, numpy as np, shapefile, shapely
from contourpy import contour_generator, FillType
from scipy import ndimage as nd
from shapely.geometry import LineString, Polygon, box, shape
from shapely.ops import linemerge, unary_union
from malla import *
ROOT, NE, OUT = sys.argv[1:4]
os.makedirs(OUT, exist_ok=True)
Q = 256       # units per cell
CHUNK = 16    # cells
KX, KY = 750 * DLON, 750 * DLAT  # source pixels per cell

def varint(v, out):
    v = v * 2 if v >= 0 else -v * 2 - 1
    while v > 127:
        out.append(v & 127 | 128); v >>= 7
    out.append(v)
def line(kind, pts, out):
    """Kind, how many points, the first one and the steps to the rest."""
    q = np.round(np.asarray(pts) * Q).astype(int)
    keep = np.r_[True, np.any(np.diff(q, axis=0) != 0, axis=1)]
    q = q[keep]
    if len(q) < 2: return 0
    varint(kind, out); varint(len(q), out)
    last = (0, 0)
    for x, y in q.tolist():
        varint(x - last[0], out); varint(y - last[1], out); last = (x, y)
    return len(q)

# Far, middle and near: tolerance and smallest water, in cells.
LEVELS = [(.07, .22, 3), (.022, .035, 1), (.0075, .006, 0)]
wet = np.unpackbits(np.load(f"{ROOT}/agua.npy"), 1)[:, :int(28.5 * 750)].astype(bool)
# Threads one pixel wide are left to the rivers drawn as lines.
thick = nd.binary_opening(wet, np.ones((3, 3), bool))
wet &= nd.binary_dilation(thick, iterations=3)
def clean(m, least):
    for turn in (True, False):
        lab, n = nd.label(m == turn)
        size = np.bincount(lab.ravel())
        small = size < least; small[0] = False
        m = m ^ small[lab]
        del lab
    return m
base = clean(wet, LEVELS[2][1] * KX * KY)
np.save(f"{ROOT}/agua-limpia.npy", np.packbits(base, 1))
shores = []
points = collections.Counter()
water = {}
for n, (tol, least, shrink) in enumerate(LEVELS):
    m = base if n == 2 else clean(base, least * KX * KY)
    k = [4, 2, 1][n]
    f = m[:m.shape[0] // k * k, :m.shape[1] // k * k].reshape(m.shape[0] // k, k, -1, k).mean((1, 3), dtype="f4") if k > 1 else m.astype("f4")
    f = nd.gaussian_filter(f, .85)
    # How far the water that will be drawn is from each point, in source pixels. Thin
    # threads do not survive the smoothing, and there the river needs its line.
    drawn = clean(f >= .5, least * KX * KY / k / k)
    shores.append(nd.distance_transform_edt(~(drawn[::2, ::2] if n == 2 else np.kron(drawn, np.ones((k // 2, k // 2), bool)))).astype("f4") * 2)
    del drawn
    span = max(COLS, ROWS) if n == 0 else CHUNK
    for cy in range(0, ROWS, span):
        for cx in range(0, COLS, span):
            x0, x1 = int(cx * KX / k), min(f.shape[1] - 1, int((cx + span) * KX / k) + 1)
            y0, y1 = int(cy * KY / k), min(f.shape[0] - 1, int((cy + span) * KY / k) + 1)
            z = f[y0:y1 + 1, x0:x1 + 1]
            if z.max() < .5: continue
            gx, gy = (np.arange(x0, x1 + 1) + .5) * k / KX, (np.arange(y0, y1 + 1) + .5) * k / KY
            polys, offs = contour_generator(gx, gy, z, fill_type=FillType.OuterOffset).filled(.5, 9)
            rings, edge = [], (gx[0], gy[0], gx[-1], gy[-1])
            for p, o in zip(polys, offs):
                for a, b in zip(o[:-1], o[1:]):
                    ring = p[a:b]
                    # Kept apart where it touches the frame, so frames stay straight.
                    s = np.asarray(shapely.simplify(LineString(ring), tol).coords) if len(ring) > 3 else ring
                    if len(s) < 4 or abs(Polygon(s).area) < least * .3: continue
                    rings.append(s)
            if rings: water[n, cx, cy] = (rings, edge)
    print("water", n, sum(len(r) for (l, *_), (rs, _) in water.items() if l == n for r in rs), "points")

# Rivers: from the network of HydroRIVERS, joined from source to mouth.
r = shapefile.Reader(f"{ROOT}/vec/HydroRIVERS_v10_sa_shp/HydroRIVERS_v10_sa_shp/HydroRIVERS_v10_sa.shp", encoding="latin1")
seg, down, ups = {}, {}, collections.defaultdict(list)
for sr in r.iterShapeRecords(bbox=(WEST, SOUTH, EAST, NORTH)):
    d = sr.record
    # Dry country has few rivers and each one matters.
    flow = max(d["DIS_AV_CMS"], d["UPLAND_SKM"] / 2200)
    if flow < 5: continue
    seg[d["HYRIV_ID"]] = (np.array(sr.shape.points), flow)
    down[d["HYRIV_ID"]] = d["NEXT_DOWN"]
for i, n in down.items():
    if n in seg: ups[n].append(i)
main = {n: max(us, key=lambda i: seg[i][1]) for n, us in ups.items()}
print(len(seg), "stretches")
near = shores[2]
SIZES = [12, 40, 130, 420, 1500, 6000]
rivers = []
for head in seg:
    if head in main: continue  # somebody comes from above
    pts, size, i, last = [], None, head, None
    while i in seg:
        p, flow = seg[i]
        k = int(np.searchsorted(SIZES, flow))
        if size is not None and k != size:
            rivers.append((size, np.array(pts))); pts = pts[-1:]
        size = k
        pts.extend(p.tolist() if not pts else p[1:].tolist() if np.allclose(pts[-1], p[0]) else p.tolist())
        n = down[i]
        if n in seg and main[n] != i:
            pts.append(seg[n][0][0].tolist()); break
        i = n
    rivers.append((size, np.array(pts)))
def dry(p, near):
    """The parts of a line that do not run along water already drawn."""
    ij = np.clip(np.floor(p * [KX / 2, KY / 2]).astype(int), 0, [near.shape[1] - 1, near.shape[0] - 1])
    wetp = near[ij[:, 1], ij[:, 0]] < 6
    out, i = [], 0
    step = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    cut = np.zeros(len(p), bool)
    while i < len(p):
        j = i
        while j < len(p) and wetp[j] == wetp[i]: j += 1
        if wetp[i] and step[j - 1] - step[i] > .55: cut[i + 1:j - 1] = True
        i = j
    i = 0
    while i < len(p):
        if cut[i]: i += 1; continue
        j = i
        while j < len(p) and not cut[j]: j += 1
        if j - i > 1: out.append(p[i:j])
        i = j
    return out
lines = [[], [], []]
for size, p in rivers:
    p = (p - [WEST, NORTH]) / [DLON, -DLAT]
    if len(p) < 2: continue
    for n, near in enumerate(shores):
        for q in dry(p, near):
            for _ in range(4):  # the source walks in steps of its own grid
                if len(q) > 2: q = np.vstack([q[:1], (q[:-2] + 2 * q[1:-1] + q[2:]) / 4, q[-1:]])
            lines[n].append((size, q))
print(*map(len, lines), "rivers")

# Borders: the provinces of the game, from modern ones and the frontier of 1829.
A = {"Buenos Aires": 1, "Ciudad de Buenos Aires": 1, "Santa Fe": 2, "Entre Ríos": 3, "Corrientes": 4, "Misiones": 4, "Córdoba": 5,
     "Santiago del Estero": 6, "Tucumán": 7, "Salta": 8, "Jujuy": 8, "Catamarca": 9, "La Rioja": 10, "San Juan": 11, "Mendoza": 12,
     "San Luis": 13, "Chaco": 30, "Formosa": 30, "La Pampa": 31, "Neuquén": 31, "Río Negro": 31, "Chubut": 31}
RULE = {"Argentina": A, "Uruguay": 14, "Paraguay": {"Alto Paraguay": 30, "Boquerón": 30, "Presidente Hayes": 30, "other": 15},
        "Bolivia": {"La Paz": 16, "Oruro": 16, "Pando": 16, "Cochabamba": 17, "Chuquisaca": 18, "Tarija": 18, "Potosí": 19, "other": 20},
        "Chile": "chile", "Brazil": {"Rio Grande do Sul": 24, "Santa Catarina": 25, "Paraná": 25, "São Paulo": 25, "Mato Grosso": 26, "Mato Grosso do Sul": 26, "other": 0}}
W_, E_, S_, N_ = -90, -30, -60, 0
CUTS = {1: [box(W_, S_, E_, -39), box(W_, S_, -62.6, -35.2), box(W_, -38.2, -61.6, -35.2)], 13: [box(W_, S_, E_, -34.6)], 5: [box(W_, S_, E_, -34.4)], 12: [box(W_, S_, E_, -35.6)]}
CHACO = {2: box(W_, -29.6, E_, N_), 8: box(-63.4, S_, E_, N_), 18: box(-63, S_, E_, -18.6), 20: box(-63, S_, E_, -18.6)}
home = collections.defaultdict(list)
for f in json.load(open(f"{NE}/ne_10m_admin_1_states_provinces.json"))["features"]:
    a, n = f["properties"]["admin"], f["properties"]["name"]
    if a not in RULE: 
        if f["geometry"] and shape(f["geometry"]).intersects(box(WEST, SOUTH, EAST, NORTH)): home[0].append(shape(f["geometry"]).buffer(0))
        continue
    g = shape(f["geometry"]).buffer(0)
    if RULE[a] == "chile":
        for p, lo, hi in ((21, -32, 0), (22, -35.4, -32), (23, -37.6, -35.4), (31, -60, -37.6)):
            home[p].append(g.intersection(box(W_, lo, E_, hi)))
        continue
    p = RULE[a] if isinstance(RULE[a], int) else RULE[a].get(n, RULE[a].get("other", 0))
    for q, cuts in ((31, CUTS.get(p, [])), (30, [CHACO[p]] if p in CHACO else [])):
        if cuts:
            c = unary_union(cuts); home[q].append(g.intersection(c)); g = g.difference(c)
    home[p].append(g)
home = {p: shapely.set_precision(unary_union(gs), 1e-5) for p, gs in home.items()}
borders = []
wild = np.random.default_rng(4).random(4096)
keys = sorted(home)
for i, p in enumerate(keys):
    for q in keys[i + 1:]:
        g = home[p].boundary.intersection(home[q].boundary.buffer(2e-4))
        if g.is_empty: continue
        g = linemerge([x for x in getattr(g, "geoms", [g]) if x.geom_type == "LineString"]) if g.geom_type != "LineString" else g
        empire = lambda v: 24 <= v <= 26 or v == 0
        kind = 2 if (p >= 30) != (q >= 30) else 1 if empire(p) != empire(q) else 0
        if p == 0 and not 24 <= q <= 26: kind = 1
        for ln in getattr(g, "geoms", [g]):
            c = (np.array(ln.segmentize(.04).coords) - [WEST, NORTH]) / [DLON, -DLAT]
            if len(c) < 2 or ln.length < .12: continue
            if kind == 2:  # nobody ever measured this one
                t = np.interp(np.arange(len(c)) / 9, np.arange(4096), wild) - .5
                u = np.interp(np.arange(len(c)) / 7 + 900, np.arange(4096), wild) - .5
                fade = np.minimum(1, np.minimum(np.arange(len(c)), np.arange(len(c))[::-1]) / 9)
                c = c + np.c_[t, u] * 1.5 * fade[:, None]
            borders.append((kind, c))
print(len(borders), "borders")
def off_water(p):
    ij = np.floor(p * [KX / 2, KY / 2]).astype(int)
    ok = (ij[:, 0] >= 0) & (ij[:, 1] >= 0) & (ij[:, 0] < near.shape[1]) & (ij[:, 1] < near.shape[0])
    far = np.zeros(len(p), bool)
    far[ok] = near[ij[ok, 1], ij[ok, 0]] > 8
    parts, i = [], 0
    while i < len(p):
        j = i
        while j < len(p) and far[j] == far[i]: j += 1
        if far[i] and j - i > 3: parts.append(p[max(0, i - 1):j + 1])
        i = j
    return parts
borders = [(k, q) for k, c in borders for q in off_water(c)]

# Kinds in the files: 0 frame (cx cy edges), 1 ring of water, 2..8 river by size, 10..12 border.
far_out, near_out, total = [bytearray(), bytearray()], collections.defaultdict(bytearray), 0
def pieces(p, longest):
    """Long lines in parts, so that a screen only draws the ones it shows."""
    step = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    n = max(1, int(np.ceil(step[-1] / longest)))
    at = np.searchsorted(step, np.linspace(0, step[-1], n + 1)[1:-1])
    at = [0, *at, len(p) - 1]
    return [p[a:b + 1] for a, b in zip(at, at[1:]) if b > a]
for n, (tol, _, small) in enumerate(LEVELS):
    outs = near_out if n == 2 else collections.defaultdict(lambda: far_out[n])
    for (l, cx, cy), (rings, edge) in water.items():
        if l != n: continue
        o = outs[cx // 64, cy // 64]
        varint(0, o)
        for v in edge: varint(round(v * Q), o)
        varint(len(rings), o)
        for s in rings: total += line(1, s, o)
    for size, p in lines[n]:
        if size < small: continue
        s = np.asarray(shapely.simplify(LineString(p), tol * 1.3).coords)
        for q in pieces(s, 400 if n == 0 else 60 if n == 1 else 18):
            m = q.mean(0)
            if -1 < m[0] < COLS and -1 < m[1] < ROWS:
                line(2 + size, q, outs[int(np.clip(m[0], 0, COLS - 1)) // 64, int(np.clip(m[1], 0, ROWS - 1)) // 64])
    for kind, p in borders:
        s = np.asarray(shapely.simplify(LineString(p), tol * 1.6).coords)
        for q in pieces(s, 400 if n == 0 else 60 if n == 1 else 18):
            m = q.mean(0)
            if -1 < m[0] < COLS and -1 < m[1] < ROWS:
                line(10 + kind, q, outs[int(np.clip(m[0], 0, COLS - 1)) // 64, int(np.clip(m[1], 0, ROWS - 1)) // 64])
for name, o in zip(("lejos", "medio"), far_out): open(f"{OUT}/{name}.bin", "wb").write(o)
for (x, y), o in near_out.items(): open(f"{OUT}/cerca-{x}-{y}.bin", "wb").write(o)
print("far", *map(len, far_out), "near", {k: len(v) for k, v in sorted(near_out.items())}, sum(map(len, near_out.values())))
