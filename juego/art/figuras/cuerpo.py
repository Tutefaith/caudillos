# Human body from the CC0 MakeHuman base mesh: shape targets, joints, weights and bind pose.
# Game axes everywhere: Y up, front +Z, the figure's left hand on +X.
import gzip, json, os
import numpy as np

BONES = [('hips', None), ('spine1', 'hips'), ('spine2', 'spine1'), ('chest', 'spine2'), ('neck', 'chest'), ('head', 'neck')]
for s in 'LR':
    BONES += [('clav' + s, 'chest'), ('arm' + s, 'clav' + s), ('fore' + s, 'arm' + s), ('hand' + s, 'fore' + s)]
for s in 'LR':
    BONES += [('thigh' + s, 'hips'), ('shin' + s, 'thigh' + s), ('foot' + s, 'shin' + s), ('toe' + s, 'foot' + s)]
MH = {'pelvis': 'hips', 'spine_01': 'spine1', 'spine_02': 'spine2', 'spine_03': 'chest', 'neck_01': 'neck', 'head': 'head', 'Root': 'hips'}
for s in 'lr':
    S = s.upper()
    MH.update({f'clavicle_{s}': 'clav' + S, f'upperarm_{s}': 'arm' + S, f'lowerarm_{s}': 'fore' + S, f'hand_{s}': 'hand' + S, f'thigh_{s}': 'thigh' + S, f'calf_{s}': 'shin' + S, f'foot_{s}': 'foot' + S, f'ball_{s}': 'toe' + S})

def unit(v): v = np.asarray(v, float); return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def rot(axis, a):
    x, y, z = unit(axis); c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])
def between(a, b):
    a, b = unit(a), unit(b); c = np.cross(a, b); n = np.linalg.norm(c)
    if n < 1e-9: return np.eye(3) if a @ b > 0 else rot(np.cross(a, [1, .3, .2]), np.pi)
    return rot(c, np.arctan2(n, a @ b))

def load(src):
    cache = src + '/base.npz'
    if not os.path.exists(cache):
        v, vt, f, ft, g, names = [], [], [], [], [], []
        for l in open(src + '/3dobjs/base.obj'):
            p = l.split()
            if not p: continue
            if p[0] == 'v': v.append([float(x) for x in p[1:4]])
            elif p[0] == 'vt': vt.append([float(x) for x in p[1:3]])
            elif p[0] == 'g': names.append(p[1])
            elif p[0] == 'f':
                q = [x.split('/') for x in p[1:]]; q = q + q[-1:] * (4 - len(q))
                f.append([int(x[0]) - 1 for x in q]); ft.append([int(x[1]) - 1 if len(x) > 1 and x[1] else 0 for x in q]); g.append(len(names) - 1)
        np.savez(cache, v=v, vt=vt, f=f, ft=ft, g=g, names=np.array(names))
    d = np.load(cache); return {k: d[k] for k in d.files}

def target(src, name):
    out = np.zeros((19158, 3))
    for l in gzip.open(f'{src}/targets/{name}.target.gz', 'rt'):
        p = l.split()
        if len(p) == 4 and p[0][0] != '#': out[int(p[0])] = [float(x) for x in p[1:]]
    return out

class Body:
    """verts in the bind pose, joint positions, and weights over BONES."""
    def __init__(s, src, height=1.7, shape={}, pose=None):
        m = load(src); s.m = m; v = m['v'].copy()
        for k, w in shape.items(): v += w * target(src, k)
        g = json.load(open(src + '/mesh_metadata/basemesh_vertex_groups.json')); s.groups = {k: np.concatenate([np.arange(a, b + 1) for a, b in r]) for k, r in g.items()}
        fn = m['names'][m['g']]
        cube = lambda n: v[np.unique(m['f'][fn == n])].mean(0)
        body = s.groups['body']; lo, hi = v[body, 1].min(), v[body, 1].max(); k = height / (hi - lo)
        v = (v - [0, lo, 0]) * k; s.scale = k
        cubes = {n: v[np.unique(m['f'][fn == n])].mean(0) for n in m['names'] if n.startswith('joint-')}
        rig = json.load(open(src + '/rigs/standard/rig.game_engine.json'))
        def end(h):
            if h['strategy'] == 'CUBE': return cubes[h['cube_name']]
            if h['strategy'] == 'MEAN': return v[h['vertex_indices']].mean(0)
            return v[h['vertex_index']]
        J = {b: end(d['head']) for b, d in rig.items()}; T = {b: end(d['tail']) for b, d in rig.items()}
        w = json.load(open(src + '/rigs/standard/weights.game_engine.json'))['weights']
        full = list(rig); W = np.zeros((len(v), len(full)))
        for i, b in enumerate(full):
            if w.get(b): a = np.array(w[b]); W[a[:, 0].astype(int), i] = a[:, 1]
        W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
        parent = {b: d['parent'] or None for b, d in rig.items()}
        # Bind pose: arms close to the body, fingers curled. fingers(side) -> curl 0..1
        pose = pose or {}
        R = {}; P = {}
        order = []; seen = set()
        def visit(b):
            if b in seen: return
            if parent[b]: visit(parent[b])
            seen.add(b); order.append(b)
        for b in full: visit(b)
        D = s.bind(J, T, pose)
        for b in order:
            p = parent[b]; Rp = R[p] if p else np.eye(3)
            P[b] = P[p] + Rp @ (J[b] - J[p]) if p else J[b]
            R[b] = Rp @ D.get(b, np.eye(3))
        out = np.zeros_like(v)
        for i, b in enumerate(full):
            k = W[:, i] > 0; out[k] += W[k, i:i + 1] * ((v[k] - J[b]) @ R[b].T + P[b])
        z = W.sum(1) < .5; out[z] = v[z]
        names = [b for b, _ in BONES]; s.names = names; s.v = out
        s.w = np.zeros((len(v), len(names)))
        for i, b in enumerate(full):
            m2 = MH.get(b) or 'hand' + b[-1].upper(); s.w[:, names.index(m2)] += W[:, i]
        inv = {v2: k2 for k2, v2 in MH.items() if k2 != 'Root'}
        s.j = np.array([P[inv[b]] for b in names]); s.tip = {b: P[inv[b]] + R[inv[b]] @ (T[inv[b]] - J[inv[b]]) for b in names}
        for S in 'LR':
            l = S.lower(); kn = np.mean([P[f'{f}_01_{l}'] for f in ('index', 'middle', 'ring', 'pinky')], 0); md = np.mean([P[f'{f}_02_{l}'] for f in ('index', 'middle', 'ring', 'pinky')], 0)
            s.tip['grip' + S] = .5 * (md + kn) ; s.tip['knuck' + S] = kn
            s.tip['axis' + S] = unit(P[f'index_01_{l}'] - P[f'pinky_01_{l}'])  # along the fist, thumb side positive
            ps = R[f'hand_{l}']; s.tip['palm' + S] = unit(np.cross(kn - P[f'hand_{l}'], s.tip['axis' + S])) * (1 if S == 'L' else -1)
    def bind(s, J, T, pose):
        """Local rotations that take the MakeHuman A pose to our bind pose."""
        D = {}
        for S, sg in (('l', 1), ('r', -1)):
            up = unit(J[f'lowerarm_{S}'] - J[f'upperarm_{S}']); a = np.radians(pose.get('arm', 16))
            r1 = between(up, [sg * np.sin(a), -np.cos(a), .02]); D[f'upperarm_{S}'] = r1
            fo = r1 @ unit(J[f'hand_{S}'] - J[f'lowerarm_{S}']); b = np.radians(pose.get('elbow', 16)); a2 = np.radians(pose.get('arm', 16) - 6)
            want = [sg * np.sin(a2) * np.cos(b), -np.cos(a2) * np.cos(b), np.sin(b)]
            tw = rot(want, sg * np.radians(pose.get('twist', -25)))
            r2 = tw @ between(fo, want); D[f'lowerarm_{S}'] = r1.T @ r2 @ r1
            c = pose.get('curl' + S.upper(), .35)
            # Hand frame at rest: f along the fingers, p out of the palm, k towards the index
            f = unit(J[f'middle_01_{S}'] - J[f'hand_{S}']); k = J[f'index_01_{S}'] - J[f'pinky_01_{S}']; k = unit(k - f * (k @ f)); p = np.cross(f, k)
            bend = unit(T[f'middle_03_{S}'] - J[f'middle_03_{S}']) - unit(J[f'middle_02_{S}'] - J[f'middle_01_{S}']); p = p if p @ bend > 0 else -p; ax = np.cross(f, p)
            for n, e in (('index', -.07), ('middle', 0), ('ring', .04), ('pinky', .08)):
                q = c + e * (c < .8)
                for i, g in ((1, .95), (2, 1.6), (3, .75)): D[f'{n}_0{i}_{S}'] = rot(ax, q * g)
            fist = np.array([[.72, .45, .52], [.45, .12, .88], [.12, -.55, .8]]); loose = np.array([[.78, .52, .35], [.93, .25, .25], [.96, .05, .27]]); w = fist * c + loose * (1 - c); prev = np.eye(3)
            for i in (1, 2, 3):
                tot = between(T[f'thumb_0{i}_{S}'] - J[f'thumb_0{i}_{S}'], w[i - 1] @ np.array([f, k, p])); D[f'thumb_0{i}_{S}'] = prev.T @ tot; prev = tot
            t = unit(J[f'calf_{S}'] - J[f'thigh_{S}']); a = np.radians(pose.get('leg', 5)); q = rot([0, 0, 1], -sg * a)
            D[f'thigh_{S}'] = q; D[f'foot_{S}'] = q.T
        return D
