"""Animal bodies as a smooth union of anatomical volumes, sampled to a mesh in Blender.
Every volume knows its surface, its bones and its colour, so meshes, skin weights and
textures are all evaluated from the same description. Axes are the game's: +Y up, +Z forward, +X the animal's left."""
import bpy, math, os, time, zlib
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from animal_mov import V, curve, smooth, unit

CACHE = '/tmp'  # folder for distance grids, set by each script




class Loft:
    """Volume around a straight axis a->b. Rows: [t 0..1, side offset, up offset, half width, up radius, down radius, (roundness up, down)]."""
    def __init__(s, name, a, b, rows, bones, k=.03, up=(0, 1, 0), cap=.6, label=None, mirror=True):
        s.name = name; s.a = V(*a); s.b = V(*b); s.L = np.linalg.norm(s.b - s.a); s.ax = (s.b - s.a) / s.L
        s.side = unit(np.cross(V(*up), s.ax)); s.up = np.cross(s.ax, s.side); s.k = k; s.cap = cap; s.label = label or name; s.mirror = mirror
        r = [list(x) + [2, 2][len(x) - 6:] if len(x) < 8 else x for x in rows]; r = np.array(r, float); s.t = r[:, 0]; s.r = r[:, 1:]
        s.bt = [b_[0] for b_ in bones]; s.bw = [b_[1] for b_ in bones]
        end = r[[0, -1]]; m = np.maximum(end[:, 3], np.maximum(end[:, 4], end[:, 5])); q = np.stack([s.a, s.b]); R = max(r[:, 3:6].max(), 0) + np.abs(r[:, 1:3]).max()
        s.lo = q.min(0) - R - .02; s.hi = q.max(0) + R + .02

    def param(s, p): return (p - s.a) @ s.ax / s.L

    def dist(s, p):
        q = p - s.a; z = q @ s.ax; t = z / s.L; c = curve(t, s.t, s.r); u = q @ s.side - c[:, 0]; v = q @ s.up - c[:, 1]
        hv = np.where(v > 0, c[:, 3], c[:, 4]); n = np.where(v > 0, c[:, 5], c[:, 6]); w = c[:, 2]
        over = np.maximum(np.maximum(-z, z - s.L), 0); cap = s.cap * np.minimum(w, hv) + 1e-4
        e = ((np.abs(u) / w) ** n + (np.abs(v) / hv) ** n) ** (1 / n); rho = np.sqrt(e * e + (over / cap) ** 2) + 1e-9
        return np.maximum(np.sqrt(u * u + v * v + over * over) * (1 - 1 / rho), -np.minimum(w, hv))

    def weights(s, p, bones):
        W = np.zeros((len(p), len(bones))); t = np.clip(s.param(p), 0, 1); y = np.zeros((len(s.bt), len(bones)))
        for i, w in enumerate(s.bw):
            for n, x in w.items(): y[i, bones.index(n)] = x
        y /= y.sum(1, keepdims=True); i = np.clip(np.searchsorted(s.bt, t, 'right') - 1, 0, max(0, len(s.bt) - 2))
        if len(s.bt) == 1: return np.repeat(y, len(p), 0)
        bt = np.array(s.bt); u = smooth((t - bt[i]) / (bt[i + 1] - bt[i]))[:, None]; return y[i] * (1 - u) + y[i + 1] * u


class Ball:
    """Ellipsoid (a muscle or a bony point). rot = rotation about X, then Y, then Z, in radians."""
    def __init__(s, name, c, r, bones, k=.04, rot=(0, 0, 0), label=None, mirror=True):
        s.name = name; s.c = V(*c); s.r = V(*r); s.k = k; s.w = bones; s.label = label or name; s.mirror = mirror
        cx, cy, cz = np.cos(rot); sx, sy, sz = np.sin(rot)
        s.R = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
        s.lo = s.c - s.r.max() - .02; s.hi = s.c + s.r.max() + .02

    def dist(s, p):
        q = (p - s.c) @ s.R; k0 = np.linalg.norm(q / s.r, axis=1); k1 = np.linalg.norm(q / s.r ** 2, axis=1); return np.maximum(k0 * (k0 - 1) / (k1 + 1e-9), -s.r.min())

    def weights(s, p, bones):
        W = np.zeros((len(p), len(bones)))
        for n, x in s.w.items(): W[:, bones.index(n)] = x
        return W / W.sum(1, keepdims=True)


class Solid:
    """Volume taken from a closed mesh (signed distance through a BVH)."""
    def __init__(s, name, v, f, bones, k=.02, label=None, margin=.05, fat=0., cut=()):
        s.name = name; s.v = v; s.f = f; s.k = k; s.w = bones; s.label = label or name; s.mirror = False; s.cut = [(V(*c), unit(V(*n))) for c, n in cut]
        s.bvh = BVHTree.FromPolygons([Vector(x) for x in v], [tuple(int(i) for i in q) for q in f]); s.lo = v.min(0) - margin; s.hi = v.max(0) + margin

        h = s.h = .006; n = np.ceil((s.hi - s.lo) / h).astype(int) + 1; s.n = n; f_ = f'{CACHE}/{name}-{zlib.crc32(np.concatenate([np.round(v, 5).ravel(), [margin, 2]]).tobytes())}.npy'
        if os.path.exists(f_): s.g = np.load(f_) - fat; return
        g = np.stack(np.meshgrid(*[s.lo[i] + h * np.arange(n[i]) for i in range(3)], indexing='ij'), -1).reshape(-1, 3); o = np.empty(len(g))
        rays = [Vector(d).normalized() for d in ((1, .03, .02), (.02, .05, 1), (.3, 1, .1))]
        for i, x in enumerate(g):  # inside when most rays cross the surface an odd number of times
            x = Vector(x); d = s.bvh.find_nearest(x)[3]; votes = 0
            for a in rays if d < .05 else rays[:1]:
                y = x; n_ = 0
                while n_ < 20:
                    h_ = s.bvh.ray_cast(y, a)[0]
                    if h_ is None: break
                    n_ += 1; y = h_ + a * 1e-5
                votes += 1 if n_ % 2 else -1
            o[i] = -d if votes > 0 else d
        np.save(f_, o.reshape(n)); s.g = o.reshape(n) - fat

    def dist(s, p):
        q = np.clip((p - s.lo) / s.h, 0, s.n - 1.001); i = q.astype(int); u = q - i; r = 0
        for c in range(8): o = np.array([c & 1, c >> 1 & 1, c >> 2 & 1]); k = i + o; r = r + s.g[k[:, 0], k[:, 1], k[:, 2]] * np.prod(np.where(o, u, 1 - u), 1)
        for c, n in s.cut: r = np.maximum(r, (p - c) @ n)
        return r
    weights = Ball.weights


class Body:
    def __init__(s, parts, bones, lefts=lambda n: n[:-2] + '_d' if n.endswith('_i') else n):
        """Parts are described on the animal's left (+X); bones ending in _i have a right twin ending in _d."""
        s.parts = parts; s.bones = bones; s.twin = [bones.index(lefts(b)) if lefts(b) in bones else i for i, b in enumerate(bones)]
        for i, b in enumerate(bones):
            if b.endswith('_d'): s.twin[i] = bones.index(b[:-2] + '_i')

    def field(s, p):
        """Smooth union on the left half; returns the distance and every part's own distance."""
        q = p.copy(); q[:, 0] = np.abs(q[:, 0]); D = np.full((len(p), len(s.parts)), 9.); d = np.full(len(p), 9.)
        for i, a in enumerate(s.parts):
            m = np.all((q > a.lo - a.k) & (q < a.hi + a.k), 1)
            if not m.any(): continue
            e = a.dist(q[m]); D[m, i] = e; x = d[m]; h = np.maximum(a.k * 2 - np.abs(x - e), 0) / (a.k * 2); d[m] = np.minimum(x, e) - h * h * a.k / 2
        return np.maximum(d, -p[:, 1]), D  # soles are flat on the ground

    def normal(s, p, h=.004):
        g = np.stack([s.field(p + h * e)[0] - s.field(p - h * e)[0] for e in np.eye(3)], 1); return unit(g)

    def share(s, p, tau=.02):
        """How much each part owns a surface point."""
        d, D = s.field(p); D = D - D.min(1, keepdims=True); W = np.exp(-(D / tau) ** 1.3); return W / W.sum(1, keepdims=True)

    def weights(s, p, tau=.022):
        S = s.share(p, tau); q = p.copy(); right = p[:, 0] < 0; q[:, 0] = np.abs(q[:, 0]); W = sum(S[:, i:i + 1] * a.weights(q, s.bones) for i, a in enumerate(s.parts))
        # on the midline both sides pull alike
        M = W[:, s.twin]; u = smooth(.5 + q[:, 0] / .05)[:, None]; W = np.where(right[:, None], M * u + W * (1 - u), W * u + M * (1 - u)); return W / W.sum(1, keepdims=True)

    def labels(s, p, tau=.008):
        S = s.share(p, tau); o = {}
        for i, a in enumerate(s.parts): o[a.label] = o.get(a.label, 0) + S[:, i]
        return o

    def mesh(s, vox=.01):
        """Surface nets through OpenVDB on the left half, mirrored."""
        import openvdb
        lo = np.min([a.lo - a.k for a in s.parts], 0); hi = np.max([a.hi + a.k for a in s.parts], 0); lo[0] = -vox * 3; n = np.ceil((hi - lo) / vox).astype(int) + 1
        ax = [lo[i] + vox * np.arange(n[i]) for i in range(3)]; d = np.full(tuple(n), 9., np.float32)
        P = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); near = np.zeros(len(P), bool)
        for i in range(0, len(P), 200000): d.reshape(-1)[i:i + 200000] = s.field(P[i:i + 200000])[0]
        m = n[0] - 3  # mirror around the plane x = 0 (index 3)
        full = np.concatenate([d[:2:-1], d[4:]], 0); g = openvdb.FloatGrid(background=.1); g.copyFromArray(np.clip(full, -.1, .1).astype(np.float32)); v, t, q = g.convertToPolygons(isovalue=0, adaptivity=0)
        v = v * vox; v[:, 0] -= (n[0] - 4) * vox; v[:, 1:] += lo[1:]; v = snap(s, v)
        f = [tuple(int(i) for i in x) for x in q] + [tuple(int(i) for i in x) for x in t]; return v, f


def snap(body, v, it=2, lim=.02):
    for _ in range(it):
        d = body.field(v)[0]; v = v - np.clip(d, -lim, lim)[:, None] * body.normal(v)
    return v


# ---------------------------------------------------------------- Blender helpers
T0 = [time.time()]
def lap(what): print(f'  {what} {time.time() - T0[0]:.1f}s', flush=True); T0[0] = time.time()
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)


def to_bpy(v, f, name='m'):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(x) for x in v], [], f); m.update(); o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; return o


def apply(o):
    dg = bpy.context.evaluated_depsgraph_get(); m = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = m; return o


def arrays(o):
    m = o.data; m.calc_loop_triangles(); v = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', v); t = np.empty(len(m.loop_triangles) * 3, int); m.loop_triangles.foreach_get('vertices', t)
    return v.reshape(-1, 3), t.reshape(-1, 3)


def decimate(v, f, tris, density=None):
    """Collapse to about `tris` triangles, symmetric in X. density: per vertex 0..1, 1 = keep more detail."""
    o = to_bpy(v, f); n = sum(len(x) - 2 for x in f); m = o.modifiers.new('d', 'DECIMATE'); m.use_symmetry = True; m.symmetry_axis = 'X'; m.use_collapse_triangulate = True; m.ratio = tris / n
    if density is not None:
        g = o.vertex_groups.new(name='g')
        for i in range(len(v)): g.add([i], float(1 - density[i]), 'REPLACE')
        m.vertex_group = 'g'; m.vertex_group_factor = 1.
    apply(o); a = arrays(o); bpy.data.objects.remove(o); return a


# ---------------------------------------------------------------- hand made low poly pieces (hair, leather)
class Piece:
    """Vertices, triangles, weights and a paint tag; built directly at low resolution."""
    def __init__(s, tag, v, f, w, two=False, closed=False, n=None):
        s.tag = tag; s.v = np.asarray(v, float); s.f = [t for q in f for t in (((q[0], q[1], q[2]), (q[0], q[2], q[3])) if len(q) == 4 else (q,))]; s.w = w; s.n = n; s.cuts = []


def tube(tag, pts, rad, w, seg=5, up=(0, 1, 0), flat=1., close=(True, True)):
    """Tapered tube through pts. rad: radius or (across, along up) per point; w: weight dict per point."""
    P = np.asarray(pts, float); n = len(P); T = unit(np.gradient(P, axis=0)); v = []; W = []; f = []; U = V(*up)
    for i in range(n):
        s = unit(np.cross(U, T[i])); u = np.cross(T[i], s); r = rad[i]; rx, ry = (r, r * flat) if np.isscalar(r) else r
        for j in range(seg): a = 2 * math.pi * (j + .5) / seg; v.append(P[i] + s * rx * math.cos(a) + u * ry * math.sin(a)); W.append(w[i])
    for i in range(n - 1):
        for j in range(seg): a, b = i * seg + j, i * seg + (j + 1) % seg; f.append((a, b, b + seg, a + seg))
    for e, on in ((0, close[0]), (n - 1, close[1])):
        if on:
            c = len(v); v.append(P[e]); W.append(w[e])
            for j in range(seg): a, b = e * seg + j, e * seg + (j + 1) % seg; f.append((c, b, a) if e == 0 else (c, a, b))
    p = Piece(tag, v, f, W); j = seg - 1 if up[1] else 0; p.cuts = [(i * seg + j, (i + 1) * seg + j) for i in range(n - 1)] + [(e, x) for e, x in ((n * seg, j), (n * seg + int(close[0]), (n - 1) * seg + j)) if e < len(v)]; return p


def sheet(tag, rows, w, thick=0., close=False):
    """Grid of points; with thickness it gets an outer face and a rim. w: weight dict per row or per point."""
    R = np.asarray(rows, float); n, m = R.shape[:2]; v = R.reshape(-1, 3); W = [w[i] if isinstance(w[i], dict) else w[i][j] for i in range(n) for j in range(m)]; f = []
    mm = m if close else m - 1
    for i in range(n - 1):
        for j in range(mm): a, b = i * m + j, i * m + (j + 1) % m; f.append((a, b, b + m, a + m))
    return Piece(tag, v, f, W)


def hit(body, o, d, far=.6):
    """Outermost skin point along the ray o + d*t."""
    o = np.atleast_2d(o); d = unit(np.atleast_2d(d)); t = np.full(len(o), far)
    for _ in range(34): t = np.maximum(t - np.clip(body.field(o + d * t[:, None])[0], -.03, .06) * .9, .004)
    return o + d * t[:, None]


def orient(p, body):
    """Makes the triangles of a sheet face away from the animal."""
    f = np.array(p.f); c = p.v[f].mean(1); n = np.cross(p.v[f[:, 1]] - p.v[f[:, 0]], p.v[f[:, 2]] - p.v[f[:, 0]])
    if ((body.normal(c) * n).sum(1)).mean() < 0: p.f = [t[::-1] for t in p.f]
    return p


# ---------------------------------------------------------------- assembling a figure
def smooth_normals(v, f):
    f = np.asarray(f); n = np.zeros_like(v); c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for i in range(3): np.add.at(n, f[:, i], c)
    return unit(n)


def unwrap(v, f, chart, cuts, scale, aspect):
    """UV per loop. chart: integer per triangle, seams run between charts; cuts: extra seam edges; scale: texel density per triangle."""
    o = to_bpy(v, [tuple(int(i) for i in t) for t in f]); m = o.data; E = {tuple(sorted(e.vertices)): e for e in m.edges}; own = {}
    for t, q in enumerate(f):
        for a, b in ((0, 1), (1, 2), (2, 0)): own.setdefault(tuple(sorted((int(q[a]), int(q[b])))), []).append(t)
    seam = {e for e, t in own.items() if len(t) != 2 or chart[t[0]] != chart[t[1]]} | {tuple(sorted(map(int, e))) for e in cuts}
    for e in seam:
        if e in E: E[e].use_seam = True
    o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=0); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.empty(len(m.loops) * 2); m.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2)
    # islands: same area on the skin gets the same area on the texture, times scale
    p = list(range(len(f)))
    def find(i):
        while p[i] != i: p[i] = p[p[i]]; i = p[i]
        return i
    for e, t in own.items():
        if e not in seam: p[find(t[0])] = find(t[1])
    isl = np.array([find(i) for i in range(len(f))]); a3 = np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1); d1 = uv[:, 1] - uv[:, 0]; d2 = uv[:, 2] - uv[:, 0]; a2 = np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0])
    bpy.data.objects.remove(o); K = np.unique(isl); boxes = []
    for k in K:  # lay every island along its longest side
        i = isl == k; q = uv[i] * math.sqrt(a3[i].sum() / max(a2[i].sum(), 1e-12)) * scale[i].mean(); h = q.reshape(-1, 2); best = None
        for a in np.linspace(0, math.pi, 24, endpoint=False):
            c, s_ = math.cos(a), math.sin(a); z = h @ np.array([[c, -s_], [s_, c]]); w = np.ptp(z, 0)
            if best is None or w[0] * w[1] < best[0]: best = (w[0] * w[1], a, z)
        z = best[2]; z = z - z.min(0); w = z.max(0)
        if w[0] < w[1]: z = np.stack([z[:, 1], w[0] - z[:, 0]], 1); w = w[::-1]
        uv[i] = z.reshape(q.shape); boxes.append(w)
    boxes = np.array(boxes); order = np.argsort(-boxes[:, 1]); H = 1 / aspect

    def pack(f_):
        """Skyline packing of all the boxes at scale f_; None if they do not fit."""
        n = 256; sky = np.zeros(n); out = np.zeros((len(K), 3)); m = .005
        for b in order:
            best = None
            for turn in (0, 1):
                w, h = boxes[b][::-1] * f_ + m if turn else boxes[b] * f_ + m; c = int(math.ceil(w * n))
                if c > n: continue
                y = np.lib.stride_tricks.sliding_window_view(sky, c).max(1); x = int(y.argmin())
                if y[x] + h <= H and (best is None or y[x] + h < best[0]): best = (y[x] + h, x, c, turn, y[x])
            if best is None: return None
            sky[best[1]:best[1] + best[2]] = best[0]; out[b] = (best[1] / n + m / 2, best[4] + m / 2, best[3])
        return out
    lo, hi = 0., 4.
    for _ in range(14):
        mid = (lo + hi) / 2; lo, hi = (mid, hi) if pack(mid) is not None else (lo, mid)
    P = pack(lo)
    for k, w, (x, y, turn) in zip(K, boxes, P):
        i = isl == k; z = uv[i]; z = np.stack([z[..., 1], w[0] - z[..., 0]], -1) if turn else z; uv[i] = z * lo + [x, y]
    uv[..., 1] /= H; print('islands', len(K), 'fill', round(float((boxes.prod(1)).sum() * lo * lo / H), 2), end=' '); return uv


def occlusion(v, n, faces_v, faces_f, dist=.8, rays=48, floor=True, skip=.004):
    """Hemisphere ray casting against the figure and the ground."""
    b = BVHTree.FromPolygons([Vector(x) for x in faces_v], [tuple(int(i) for i in t) for t in faces_f]); o = np.empty(len(v)); g = math.pi * (3 - math.sqrt(5)); k = np.arange(rays); z = np.sqrt(1 - (k + .5) / rays); r = np.sqrt((k + .5) / rays); H = np.stack([r * np.cos(g * k), r * np.sin(g * k), z], 1)
    for i in range(len(v)):
        N = n[i]; a = unit(np.cross(N, V(0, 1, 0) if abs(N[1]) < .9 else V(1, 0, 0))); D = H @ np.stack([a, np.cross(N, a), N]); p = Vector(v[i] + N * skip); s = 0.
        for d in D:
            h = b.ray_cast(p, Vector(d), dist)[3]
            if h is not None: s += (1 - h / dist) ** .5
            elif floor and d[1] < 0 and p.y / -d[1] < 1.2: s += .45 * (1 - p.y / -d[1] / 1.2)
        o[i] = 1 - s / rays
    return o


def noise(p, f, seed=0):
    """Smooth value noise in 3D, 0..1."""
    q = p * f + seed * 17.3 + 100; i = np.floor(q).astype(np.int64); u = q - i; u = u * u * (3 - 2 * u); r = 0
    for c in range(8):
        o = np.array([c & 1, c >> 1 & 1, c >> 2 & 1]); h = i + o; x = (h[:, 0] * 374761393 + h[:, 1] * 668265263 + h[:, 2] * 2147483647 % 1000003 + seed * 1274126177) & 0xffffffff; x = ((x ^ (x >> 13)) * 1274126177) & 0xffffffff; x = (x ^ (x >> 16)) & 0xffff
        r = r + x / 65535 * np.prod(np.where(o, u, 1 - u), 1)
    return r


def fbm(p, f, oct=3, seed=0): return sum(noise(p, f * 2 ** i, seed + i) * .5 ** i for i in range(oct)) / sum(.5 ** i for i in range(oct))


def texels(uv, tri_n, size):
    """For every texel covered by a triangle: index of the triangle and barycentric weights, grown by a few texels."""
    own = np.full((size, size), -1); bc = np.zeros((size, size, 3)); best = np.full((size, size), -9.)
    P = uv * size
    for t in range(len(uv)):
        a, b, c = P[t]; d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(d) < 1e-9: continue
        x0, y0 = np.maximum(np.floor(P[t].min(0)) - 3, 0).astype(int); x1, y1 = np.minimum(np.ceil(P[t].max(0)) + 3, size - 1).astype(int); X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        v = ((X - a[0]) * (c[1] - a[1]) - (Y - a[1]) * (c[0] - a[0])) / d; w = ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) / d; u = 1 - v - w; B = np.stack([u, v, w], -1)
        # signed distance to the edges in texels; the triangle that contains the texel wins, else the closest one
        e = np.array([np.linalg.norm(P[t][(i + 1) % 3] - P[t][(i + 2) % 3]) for i in range(3)]); m = np.minimum((B * abs(d) / np.maximum(e, 1e-6)).min(-1), 0); s = best[y0:y1 + 1, x0:x1 + 1]; k = (m > s) & (m > -3.2)
        s[k] = m[k]; own[y0:y1 + 1, x0:x1 + 1][k] = t; bc[y0:y1 + 1, x0:x1 + 1][k] = B[k]
    return own, bc


def save_jpg(rgb, path, q=86):
    h, w = rgb.shape[:2]; im = bpy.data.images.new('t', w, h); a = np.ones((h, w, 4), np.float32); a[..., :3] = np.clip(rgb[::-1], 0, 1); im.pixels.foreach_set(a.ravel()); im.update()
    s = bpy.context.scene; s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.color_mode = 'RGB'; s.render.image_settings.quality = q; s.view_settings.view_transform = 'Raw' if 'Raw' in [x.name for x in type(s.view_settings).bl_rna.properties['view_transform'].enum_items] else 'Standard'
    im.file_format = 'JPEG'; im.filepath_raw = path; im.save(quality=q) if 'quality' in bpy.types.Image.bl_rna.functions['save'].parameters else im.save(); return open(path, 'rb').read()


def top4(W):
    """Four strongest bones per vertex, as bytes adding up to 255."""
    j = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, j, 1); w[w < .02] = 0; w /= w.sum(1, keepdims=True); b = np.floor(w * 255).astype(int); b[:, 0] += 255 - b.sum(1); j = np.where(b > 0, j, 0); return j, b


def figure(name, body, lods, paint, masks, size=512, vox=.01, hair=None, work='/tmp', density=None, normals=None, ao_dist=.8, split=.74, quality=86, ao_floor=.28, uvscale=None, charts=None):
    """lods: [(triangles for the body, [pieces])] twice. paint(p, n, tag, labels, part uv) -> rgb; masks(...) -> (team, coat)."""
    lap('pieces'); v, f = body.mesh(vox); lap('mesh'); N = body.normal(v); hv, hf = v, f; out = []; rects = [(0, 0, 1, split), (0, split, 1, 1 - split)]; jobs = []
    for li, (tris, pieces) in enumerate(lods):
        lv, lf = near = decimate(*near, tris) if li else decimate(v, f, tris, density(v) if density else None)  # the simple one comes from the detailed one, in one jump it loses its feet
        lv = snap(body, lv, 2, .01); W = body.weights(lv); nn = body.normal(lv, .006); vs = [lv]; fs = [lf]; ns = [nn]; ws = [W]; tag = [np.zeros(len(lf), int)]; tags = ['cuerpo']; o = len(lv); cut = []
        for p in pieces:
            pf = np.array(p.f, int); w = np.zeros((len(p.v), len(body.bones)))
            for i, d in enumerate(p.w):
                for b, x in d.items(): w[i, body.bones.index(b)] = x
            w /= w.sum(1, keepdims=True); vs.append(p.v); fs.append(pf + o); ns.append(p.n if p.n is not None else smooth_normals(p.v, pf)); ws.append(w); cut += [(a + o, b + o) for a, b in p.cuts]; o += len(p.v)
            if p.tag not in tags: tags.append(p.tag)
            tag.append(np.full(len(pf), tags.index(p.tag)))
        jobs.append([np.concatenate(x) for x in (vs, fs, ns, ws, tag)] + [tags, cut])
    lap('decimate'); tex = np.zeros((size, size, 3)); done = np.zeros((size, size), bool)
    for li, (P, F, NN, W, tag, tags, cuts) in enumerate(jobs):
        # head and other fine areas get more texture by unwrapping an inflated copy
        cc = P[F].mean(1); ch = np.where(tag == 0, charts(cc, unit((NN[F]).sum(1))), 0); ch = majority(F, ch, tag == 0); uv = unwrap(P, F, ch, cuts, np.ones(len(F)) if uvscale is None else uvscale(cc), rects[li][2] / rects[li][3]); x0, y0, w, h = rects[li]; uv = uv * [w, h] * .998 + [x0 + .001, y0 + .001]
        lap('unwrap'); ao = occlusion(P, NN, P, F, ao_dist); lap('ao'); ao = ao_floor + (1 - ao_floor) * np.clip(ao, 0, 1) ** 1.25
        own, bc = texels(uv, None, size); k = own >= 0; t = own[k]; b = bc[k][..., None]; b = np.clip(b, -.2, 1.2); pp = (P[F[t]] * b).sum(1); pn = unit((NN[F[t]] * b).sum(1)); rgb = np.zeros((len(t), 3))
        for i, tg in enumerate(tags):
            m = tag[t] == i
            if m.any(): q = snap(body, pp[m], 4 if li else 1, .03 if li else .006) if tg == 'cuerpo' else pp[m]; rgb[m] = paint(q, pn[m], tg, body.labels(q) if tg == 'cuerpo' else {}, body)
        lap('paint'); im = np.zeros((size, size, 3)); im[k] = rgb; tex[k] = im[k]; done |= k
        # split vertices at the seams
        key = np.concatenate([F.reshape(-1, 1), np.round(uv.reshape(-1, 2) * 8192).astype(int)], 1); u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); vi = u[:, 0]; ft = np.repeat(tag, 3)[first]
        col = np.zeros((len(vi), 4)); col[:, 2] = ao[vi]; col[:, 3] = 1; lab = body.labels(P[vi], .014)
        for i, tg in enumerate(tags): m = ft == i; col[m, 0], col[m, 1] = masks(P[vi][m], tg, {a: b_[m] for a, b_ in lab.items()} if tg == 'cuerpo' else {})
        J, B = top4(W[vi]); out.append(dict(name=f'{name}_{li}', pos=P[vi], nrm=NN[vi], uv=uv.reshape(-1, 2)[first], col=col, joints=J, weights=B, idx=inv.reshape(-1, 3)))
        print(f'{name}_{li}: {len(F)} tris, {len(vi)} verts, body {(tag == 0).sum()}', flush=True)
    tex[~done] = tex[done].mean(0); return out, save_jpg(tex, f'{work}/{name}.jpg', quality)


def majority(F, ch, on, it=4):
    """Cleans stray triangles out of the charts."""
    own = {}
    for t, q in enumerate(F):
        for a, b in ((0, 1), (1, 2), (2, 0)): own.setdefault(tuple(sorted((int(q[a]), int(q[b])))), []).append(t)
    nb = [[] for _ in F]
    for t in own.values():
        if len(t) == 2: nb[t[0]].append(t[1]); nb[t[1]].append(t[0])
    ch = np.array(ch)
    for _ in range(it):
        for t in np.nonzero(on)[0]:
            c = [ch[x] for x in nb[t]]
            if c and max(c.count(x) for x in c) >= 2: ch[t] = max(set(c), key=c.count)
    return ch


def cavity(body, p, n, h=(.012, .03, .06)):
    """0 in creases, 1 on open surfaces, more than 1 on ridges."""
    o = np.zeros(len(p))
    for x in h: o += (body.field(p + n * x)[0] / x - 1) / len(h)
    return 1 + o
