# Mesh tools: garments cut from the body, cloth simulation, decimation, charts and ambient occlusion.
import bpy, hashlib, os
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from cuerpo import unit, rot

CACHE = None  # directory for settled cloth

class Piece:
    """High resolution garment. f: triangles or quads, uv: per corner in metres, chart: per face."""
    def __init__(s, name, v, f, uv=None, chart=None, **k):
        s.name = name; s.v = np.asarray(v, float); s.f = np.asarray(f, int); s.uv = uv; s.chart = np.zeros(len(s.f), int) if chart is None else np.asarray(chart); s.goal = k.pop('tris', 200); s.__dict__.update(k)
    def tris(s): return s.f if s.f.shape[1] == 3 else np.concatenate([s.f[:, [0, 1, 2]], s.f[:, [0, 2, 3]]])

def normals(v, f):
    t = f if f.shape[1] == 3 else np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
    c = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); n = np.zeros_like(v)
    for k in range(3): np.add.at(n, t[:, k], c)
    return unit(n)
def compact(v, f, *arrays):
    u, i = np.unique(f, return_inverse=True); return (v[u], i.reshape(f.shape), *[a[u] for a in arrays])
def edges(f):
    n = f.shape[1]; e = np.concatenate([np.stack([f[:, i], f[:, (i + 1) % n]], 1) for i in range(n)]); e = e[e[:, 0] != e[:, 1]]; return e
def smooth(x, f, n=1, k=.5, keep=None):
    e = edges(f); e = np.concatenate([e, e[:, ::-1]]); x = x.copy(); d = np.bincount(e[:, 0], minlength=len(x)).clip(1)
    for _ in range(n):
        a = np.zeros_like(x); np.add.at(a, e[:, 0], x[e[:, 1]]); a = a / (d[:, None] if x.ndim > 1 else d); y = x + (a - x) * k
        x = y if keep is None else np.where(keep[:, None] if x.ndim > 1 else keep, x, y)
    return x
def islands(v, f, *arrays, least=.15):
    """Drops loose bits smaller than a share of the mesh."""
    lab = np.arange(len(v))
    while True:
        m = lab[f].min(1); new = lab.copy(); np.minimum.at(new, f.reshape(-1), np.repeat(m, f.shape[1])); new = new[new]
        if (new == lab).all(): break
        lab = new
    l = lab[f[:, 0]]; u, c = np.unique(l, return_counts=True); return compact(v, f[np.isin(l, u[c >= least * len(f)])], *arrays)
def border(f):
    e = np.sort(edges(f), 1); u, c = np.unique(e, axis=0, return_counts=True); return np.unique(u[c == 1])
def subdivide(v, f, *arrays):
    """Linear split of quads in four."""
    ed = np.sort(np.stack([f, np.roll(f, -1, 1)], 2).reshape(-1, 2), 1); u, inv = np.unique(ed, axis=0, return_inverse=True); inv = inv.reshape(-1, 4) + len(v); c = np.arange(len(f)) + len(v) + len(u)
    grow = lambda x: np.concatenate([x, x[u].mean(1), x[f].mean(1)])
    g = np.concatenate([np.stack([f[:, i], inv[:, i], c, inv[:, i - 1]], 1) for i in range(4)]); return (grow(v), g, *[grow(a) for a in arrays])
def grid(nu, nv, closed=False):
    """Quads of a grid stored as rows (v) of nu points."""
    a = np.arange(nu * nv).reshape(nv, nu); w = nu if closed else nu - 1; i = np.arange(w); j = (i + 1) % nu
    return np.concatenate([np.stack([a[r, i], a[r, j], a[r + 1, j], a[r + 1, i]], 1) for r in range(nv - 1)])
def grid_uv(P, closed=False):
    """Metric UV per corner of a grid of points (nv, nu, 3)."""
    nv, nu = P.shape[:2]; Q = np.concatenate([P, P[:, :1]], 1) if closed else P
    a = np.concatenate([np.zeros((nv, 1)), np.cumsum(np.linalg.norm(np.diff(Q, axis=1), axis=2), 1)], 1); a = np.tile(a.mean(0), (nv, 1)); b = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2).mean(1))])
    T = np.stack([a, np.tile(b[:, None], (1, a.shape[1]))], 2); w = nu if closed else nu - 1; i = np.arange(w)
    return np.concatenate([np.stack([T[r, i], T[r, i + 1], T[r + 1, i + 1], T[r + 1, i]], 1) for r in range(nv - 1)])
def tube(rows, name, closed=True, **k):
    P = np.asarray(rows, float); v = P.reshape(-1, 3); f = grid(P.shape[1], P.shape[0], closed); uv = grid_uv(P, closed)
    q = v[f]; n = np.cross(q[:, 2] - q[:, 0], q[:, 3] - q[:, 1]); o = q.mean(1) - (v.mean(0) if closed else 0)  # rows may run either way: turn every face outwards
    if (n[:, ::1 if closed else 2] * o[:, ::1 if closed else 2]).sum() < 0: f, uv = f[:, ::-1].copy(), uv[:, ::-1].copy()
    return Piece(name, v, f, uv, **k)
def cyl_uv(v, f, p0, p1, seam):
    """Metric cylindrical UV per corner; the seam lies in the given direction."""
    ax = unit(np.subtract(p1, p0)); s = unit(np.asarray(seam, float) - ax * np.dot(seam, ax)); t = np.cross(ax, s); d = v - p0; x, y = d @ s, d @ t
    a = (np.arctan2(y, x) / (2 * np.pi)) % 1; r = np.hypot(x, y); q = a[f].copy(); wide = q.max(1) - q.min(1) > .5; q[wide] = np.where(q[wide] < .5, q[wide] + 1, q[wide])
    return np.stack([q * 2 * np.pi * np.median(r[np.unique(f)]), (d @ ax)[f]], 2)

def bvh(v, f): return BVHTree.FromPolygons([tuple(x) for x in v], [tuple(int(i) for i in dict.fromkeys(q)) for q in f])
def nearest(tree, p):
    """Index of the closest face and the point on it, for each p."""
    idx = np.empty(len(p), int); at = np.empty((len(p), 3))
    for i, x in enumerate(p): l, _, k, _ = tree.find_nearest(Vector(x)); idx[i] = k; at[i] = l
    return idx, at
def bary(a, b, c, p):
    u, v, w = b - a, c - a, p - a; d00, d01, d11, d20, d21 = [(x * y).sum(1) for x, y in ((u, u), (u, v), (v, v), (w, u), (w, v))]; D = np.maximum(d00 * d11 - d01 * d01, 1e-18); y = (d11 * d20 - d01 * d21) / D; z = (d00 * d21 - d01 * d20) / D
    r = np.clip(np.stack([1 - y - z, y, z], 1), 0, None); return r / r.sum(1, keepdims=True)
def sample(tree, v, tri, p, *arrays):
    k, at = nearest(tree, p); t = tri[k]; w = bary(v[t[:, 0]], v[t[:, 1]], v[t[:, 2]], at); return [(a[t] * w.reshape(len(p), 3, *[1] * (a.ndim - 1))).sum(1) for a in arrays]
_dirs = None
def occlusion(tree, p, n, rays=40, far=.35, lift=.004):
    """Share of the cosine-weighted hemisphere that stays open; nearby cloth counts more."""
    global _dirs
    if _dirs is None:
        i = np.arange(rays) + .5; r = np.sqrt(i / rays); a = np.pi * (1 + 5 ** .5) * i; _dirs = np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - r * r)], 1)
    out = np.empty(len(p)); t = unit(np.cross(n, np.where(np.abs(n[:, 1:2]) < .9, [[0, 1, 0]], [[1, 0, 0]]))); b = np.cross(n, t)
    for i in range(len(p)):
        D = _dirs @ np.stack([t[i], b[i], n[i]]); o = Vector(p[i] + n[i] * lift); s = 0
        for d in D:
            h = tree.ray_cast(o, Vector(d), far)[3]
            if h is not None: s += 1 - (h / far) ** 1
        out[i] = 1 - s / len(D)
    return out

def mesh(name, v, f, uv=None, chart=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(x) for x in v], [], [tuple(int(i) for i in dict.fromkeys(q)) for q in f]); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if uv is not None:
        l = me.uv_layers.new(name='u'); k = 0
        for q, c in zip(f, uv):
            seen = set()
            for i, x in zip(q, c):
                if i in seen: continue
                seen.add(i); l.data[k].uv = x; k += 1
    if chart is not None:
        for i, c in enumerate(chart): me.polygons[i].material_index = int(c)
        for i in range(int(max(chart)) + 1): me.materials.append(None)
    return o
def drop(*obs):
    for o in obs: d = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(d)
def drape(v, f, colliders, pin=None, **k):
    """Cached cloth simulation: the same inputs always give the same folds."""
    if not CACHE: return _drape(v, f, colliders, pin, **k)
    h = hashlib.sha1(repr(sorted(k.items())).encode())
    for a in [v, f, *[x for c in colliders for x in c], *([] if pin is None else [pin])]: h.update(np.round(np.asarray(a, float), 5).tobytes())
    path = f'{CACHE}/{h.hexdigest()[:16]}.npy'
    if not os.path.exists(path): os.makedirs(CACHE, exist_ok=True); np.save(path, _drape(v, f, colliders, pin, **k))
    return np.load(path)
def _drape(v, f, colliders, pin=None, frames=60, mass=.25, stiff=12, bend=.4, grow=0, dist=.006, selfc=False, friction=8, damp=4, air=1, quality=6, press=0, gravity=1):
    s = bpy.context.scene; s.gravity = (0, -9.81 * gravity, 0); s.frame_start = 1; s.frame_end = frames; cols = []
    for cv, cf in colliders:
        o = mesh('col', cv, cf); o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = dist; o.collision.thickness_inner = .03; o.collision.cloth_friction = friction; cols.append(o)
    o = mesh('cloth', v, f); m = o.modifiers.new('k', 'CLOTH'); c = m.settings; c.quality = quality; c.mass = mass; c.tension_stiffness = c.compression_stiffness = stiff; c.shear_stiffness = stiff * .5; c.bending_stiffness = bend; c.air_damping = air; c.tension_damping = c.compression_damping = damp; c.shrink_min = -grow
    if press: c.use_pressure = True; c.uniform_pressure_force = press
    m.collision_settings.distance_min = dist; m.collision_settings.collision_quality = 3; m.collision_settings.use_self_collision = selfc; m.collision_settings.self_distance_min = dist; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
    if pin is not None:
        g = o.vertex_groups.new(name='p')
        for i in np.nonzero(pin)[0]: g.add([int(i)], float(pin[i]), 'REPLACE')
        c.vertex_group_mass = 'p'
    for k in range(1, frames + 1): s.frame_set(k)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); out = np.empty(len(v) * 3); e.data.vertices.foreach_get('co', out); drop(o, *cols); return out.reshape(-1, 3)

def decimate(p, target):
    """Collapses a piece to about `target` triangles, keeping charts. Returns v, tri, uv, chart."""
    o = mesh('d', p.v, p.f, p.uv, p.chart); n = len(p.tris())
    if n > target:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = target / n; m.use_collapse_triangulate = True
    else: o.modifiers.new('t', 'TRIANGULATE')
    me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); t = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', t); u = np.empty(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', u); c = np.empty(len(me.polygons), int); me.polygons.foreach_get('material_index', c)
    drop(o); return v.reshape(-1, 3), t.reshape(-1, 3), u.reshape(-1, 3, 2), c
