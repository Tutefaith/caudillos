# Reads CMU motion capture (BVH, 120 fps) and moves it onto our skeleton.
import numpy as np
from cuerpo import BONES, between, unit
NAMES = [b for b, _ in BONES]; ID = {b: i for i, b in enumerate(NAMES)}; PAR = [ID[p] if p else -1 for _, p in BONES]
SRC = {'hips': 'Hips', 'spine1': 'LowerBack', 'spine2': 'Spine', 'chest': 'Spine1', 'neck': 'Neck1', 'head': 'Head'}
for S, L in (('L', 'Left'), ('R', 'Right')): SRC.update({'clav' + S: L + 'Shoulder', 'arm' + S: L + 'Arm', 'fore' + S: L + 'ForeArm', 'hand' + S: L + 'Hand', 'thigh' + S: L + 'UpLeg', 'shin' + S: L + 'Leg', 'foot' + S: L + 'Foot', 'toe' + S: L + 'ToeBase'})
AX = {'X': 0, 'Y': 1, 'Z': 2}
def euler(ax, a):
    c, s = np.cos(a), np.sin(a); R = np.zeros((len(a), 3, 3)); i, j, k = ax, (ax + 1) % 3, (ax + 2) % 3; R[:, i, i] = 1; R[:, j, j] = R[:, k, k] = c; R[:, j, k] = -s; R[:, k, j] = s; return R
def bvh(path, step=4):
    """Names, parents, offsets, global rotations and positions, every `step` frames (30 fps)."""
    names, par, off, chan, st, cur = [], [], [], [], [], -1; f = open(path); 
    for l in f:
        p = l.split()
        if not p: continue
        if p[0] in ('ROOT', 'JOINT'): names.append(p[1]); par.append(cur); cur = len(names) - 1; off.append(None); chan.append([])
        elif p[0] == 'End': st.append(cur); cur = -2 - cur
        elif p[0] == 'OFFSET' and cur >= 0: off[cur] = [float(x) for x in p[1:4]]
        elif p[0] == 'CHANNELS': chan[cur] = p[2:]
        elif p[0] == '}': cur = (-2 - cur) if cur <= -2 else par[cur]
        elif p[0] == 'MOTION': break
    n = int(f.readline().split()[1]); f.readline(); d = np.array([[float(x) for x in l.split()] for i, l in enumerate(f) if i % step == 0 and l.strip()]); off = np.array(off); F = len(d); R = np.zeros((F, len(names), 3, 3)); P = np.zeros((F, len(names), 3)); c = 0
    for j, ch in enumerate(chan):
        q = np.tile(np.eye(3), (F, 1, 1)); t = np.tile(off[j], (F, 1))
        for x in ch:
            if x.endswith('position'): t[:, AX[x[0]]] = d[:, c] + (0 if par[j] < 0 else off[j][AX[x[0]]] * 0)
            else: q = q @ euler(AX[x[0]], np.radians(d[:, c]))
            c += 1
        if par[j] < 0: R[:, j] = q; P[:, j] = t
        else: R[:, j] = R[:, par[j]] @ q; P[:, j] = P[:, par[j]] + (R[:, par[j]] @ t[:, :, None])[:, :, 0]
    return names, par, off, R, P
class Take:
    """A capture on our skeleton: global rotations G (F, J, 3, 3) and hips path in our metres."""
    def __init__(s, path, J, tips, a=0, b=None, step=4):
        n, par, off, R, P = bvh(path, step); R, P = R[a:b], P[a:b]; idx = {x: i for i, x in enumerate(n)}; rest = np.zeros((len(n), 3))
        for j in range(len(n)): rest[j] = off[j] + (rest[par[j]] if par[j] >= 0 else -off[j])
        g = np.zeros((len(R), len(NAMES), 3, 3)); s.src = {b: P[:, idx[x]] for b, x in SRC.items()}
        ends = {'arm': 'fore', 'fore': 'hand', 'thigh': 'shin', 'shin': 'foot'}
        for b, x in SRC.items():
            A = np.eye(3); k = b[:-1]
            if k in ends: A = between(J[ID[ends[k] + b[-1]]] - J[ID[b]], rest[idx[SRC[ends[k] + b[-1]]]] - rest[idx[x]])
            elif k == 'hand': A = between(J[ID[b]] - J[ID['fore' + b[-1]]], rest[idx[x]] - rest[idx[SRC['fore' + b[-1]]]])
            g[:, ID[b]] = R[:, idx[x]] @ A
        leg = lambda q, m: np.linalg.norm(q[m['thighL']] - q[m['shinL']]) + np.linalg.norm(q[m['shinL']] - q[m['footL']]); s.k = leg(J, ID) / leg(rest, {b: idx[x] for b, x in SRC.items()}); s.G = g; s.hips = P[:, 0] * s.k; s.pos = {b: p * s.k for b, p in s.src.items()}
