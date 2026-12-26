"""Movement of four legged (and two legged) figures: poses for all the frames of a clip at once, with legs solved from the hoof up.
The rest rotation of every bone is the identity, so an angle about +X tips the top of a bone forward and swings a hanging one back."""
import os, pickle, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import animal_glb

V = lambda *a: np.array(a, float)
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
smooth = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
TAU = 2 * np.pi


def curve(x, xs, ys):
    """Monotone cubic interpolation (PCHIP), flat outside the range."""
    xs = np.asarray(xs, float); ys = np.asarray(ys, float); one = ys.ndim == 1
    if one: ys = ys[:, None]
    if len(xs) == 1: r = np.repeat(ys, len(x), 0); return r[:, 0] if one else r
    h = np.diff(xs)[:, None]; d = np.diff(ys, axis=0) / h; m = np.zeros_like(ys); m[0] = d[0]; m[-1] = d[-1]
    if len(xs) > 2:
        w1 = 2 * h[1:] + h[:-1]; w2 = h[1:] + 2 * h[:-1]; ok = d[1:] * d[:-1] > 0
        m[1:-1] = np.where(ok, (w1 + w2) / np.where(ok, w1 / np.where(ok, d[:-1], 1) + w2 / np.where(ok, d[1:], 1), 1), 0)
    x = np.clip(x, xs[0], xs[-1]); i = np.clip(np.searchsorted(xs, x, 'right') - 1, 0, len(xs) - 2); H = h[i]; t = (x - xs[i])[:, None] / H
    r = ys[i] * (1 + 2 * t) * (1 - t) ** 2 + m[i] * H * t * (1 - t) ** 2 + ys[i + 1] * t * t * (3 - 2 * t) + m[i + 1] * H * t * t * (t - 1)
    return r[:, 0] if one else r


def wave(p, at=0., n=1):
    """Cosine that peaks at phase `at`, n times per cycle."""
    return np.cos(TAU * n * (p - at))


def bump(t, a, b, c, d):
    """0 before a, 1 between b and c, 0 after d."""
    return smooth((t - a) / (b - a)) * (1 - smooth((t - c) / (d - c)))


def loop(t, L, xs, ys):
    """Smooth periodic curve through keys (time, value) of a loop of length L."""
    xs = np.array(xs, float); ys = np.array(ys, float); return curve(np.mod(t, L), np.concatenate([xs - L, xs, xs + L]), np.concatenate([ys, ys, ys]))


def lag(x, dt, freq, damp=.35):
    """Response of a damped spring to a periodic signal (first and last sample are the same instant)."""
    y = x[:-1]; w = TAU * np.fft.rfftfreq(len(y), dt); w0 = TAU * freq; r = np.fft.irfft(np.fft.rfft(y) * w0 ** 2 / (w0 ** 2 - w ** 2 + 2j * damp * w0 * w), len(y)); return np.append(r, r[0])


def spring(x, dt, freq, damp=.35):
    """The same for a one shot signal, starting at rest."""
    o = np.empty(len(x)); p = x[0]; v = 0.; w = TAU * freq; n = 8
    for i in range(len(x)):
        for k in range(n): u = x[max(i - 1, 0)] + (x[i] - x[max(i - 1, 0)]) * (k + 1) / n; v += (w * w * (u - p) - 2 * damp * w * v) * dt / n; p += v * dt / n
        o[i] = p
    return o


def rot(ax, a):
    a = np.asarray(a, float); c, s = np.cos(a), np.sin(a); R = np.zeros(a.shape + (3, 3)); i, j = [(1, 2), (2, 0), (0, 1)][ax]; R[..., ax, ax] = 1; R[..., i, i] = c; R[..., j, j] = c; R[..., i, j] = -s; R[..., j, i] = s; return R


def quat(R):
    """Matrices to xyzw quaternions."""
    m = R.reshape(-1, 3, 3); t = np.stack([1 + m[:, 0, 0] - m[:, 1, 1] - m[:, 2, 2], 1 - m[:, 0, 0] + m[:, 1, 1] - m[:, 2, 2], 1 - m[:, 0, 0] - m[:, 1, 1] + m[:, 2, 2], 1 + m[:, 0, 0] + m[:, 1, 1] + m[:, 2, 2]], 1); k = t.argmax(1); q = np.empty((len(m), 4))
    A = [lambda x: (t[x, 0], m[x, 0, 1] + m[x, 1, 0], m[x, 0, 2] + m[x, 2, 0], m[x, 2, 1] - m[x, 1, 2]), lambda x: (m[x, 0, 1] + m[x, 1, 0], t[x, 1], m[x, 1, 2] + m[x, 2, 1], m[x, 0, 2] - m[x, 2, 0]),
         lambda x: (m[x, 0, 2] + m[x, 2, 0], m[x, 1, 2] + m[x, 2, 1], t[x, 2], m[x, 1, 0] - m[x, 0, 1]), lambda x: (m[x, 2, 1] - m[x, 1, 2], m[x, 0, 2] - m[x, 2, 0], m[x, 1, 0] - m[x, 0, 1], t[x, 3])]
    for c in range(4): i = np.nonzero(k == c)[0]; q[i] = np.stack(A[c](i), 1)
    return unit(q).reshape(R.shape[:-2] + (4,))


def blend(A, B, u):
    """Rotation between A and B (matrices), u per frame."""
    a, b = quat(A), quat(B); b = np.where((a * b).sum(-1, keepdims=True) < 0, -b, b); d = np.clip((a * b).sum(-1, keepdims=True), -1, 1); th = np.arccos(d); u = np.asarray(u, float).reshape(-1, 1); s = np.sin(th); k = s < 1e-4
    q = np.where(k, a * (1 - u) + b * u, (np.sin((1 - u) * th) * a + np.sin(u * th) * b) / np.where(k, 1, s)); return animal_glb.qmat(unit(q))


class Clip:
    """Local rotations and translations of every bone for all the frames."""
    def __init__(s, joints, seconds, toes=None, fps=30):
        s.names = [j[0] for j in joints]; s.par = [s.names.index(j[1]) if j[1] else -1 for j in joints]; s.rest = np.array([j[2] for j in joints], float); s.n = int(round(seconds * fps)) + 1; s.t = np.arange(s.n) / fps; s.L = seconds; s.p = s.t / seconds
        s.R = np.tile(np.eye(3), (s.n, len(joints), 1, 1)); s.D = np.zeros((s.n, len(joints), 3)); s.toes = toes; s.stride = None; s.miss = 0.

    def i(s, b): return s.names.index(b)

    def turn(s, b, x=0, y=0, z=0):
        """Adds a rotation in the parent's space."""
        f = lambda a: np.broadcast_to(np.asarray(a, float), (s.n,)); s.R[:, s.i(b)] = rot(2, f(z)) @ rot(1, f(y)) @ rot(0, f(x)) @ s.R[:, s.i(b)]

    def move(s, b, x=0, y=0, z=0): s.D[:, s.i(b)] += np.stack([np.broadcast_to(np.asarray(a, float), (s.n,)) for a in (x, y, z)], 1)

    def world(s, b):
        i = s.i(b) if isinstance(b, str) else b; q = s.par[i]
        if q < 0: return s.R[:, i], s.rest[i] + s.D[:, i]
        R, p = s.world(q); return R @ s.R[:, i], p + np.einsum('nij,nj->ni', R, s.rest[i] - s.rest[q] + s.D[:, i])

    def face(s, b, W):
        """Sets the world rotation of a bone."""
        i = s.i(b); s.R[:, i] = np.swapaxes(s.world(s.par[i])[0], 1, 2) @ W

    def leg(s, bones, toe, target, pitch, past, fold=None, ratio=1., front=True, u=1.):
        """Solves a leg for a toe position (frames, 3), hoof pitch and pastern pitch (world). bones: three long bones, pastern, hoof.
        Front legs bend the knee by `fold`; hind legs bend stifle and hock together, as the horse's tendons force them to."""
        r = [s.rest[s.i(b)] for b in bones]; J = s.world(bones[0])[1]; hoof = rot(0, pitch); C = target + np.einsum('nij,j->ni', hoof, r[4] - toe); pr = rot(0, past); F = C + np.einsum('nij,j->ni', pr, r[3] - r[4])
        a, b, c = r[1] - r[0], r[2] - r[1], r[3] - r[2]; dx = (a + b + c)[0]; w = F - J; h = np.sqrt(np.maximum(w[:, 0] ** 2 + w[:, 1] ** 2 - dx * dx, 1e-6)); goal = np.hypot(h, w[:, 2]); fold = np.zeros(s.n) if fold is None else np.broadcast_to(fold, (s.n,))
        def ang(x): return (-x, fold) if front else (x, -ratio * x)
        def two(v, a): c_, s_ = np.cos(a), np.sin(a); return np.stack([v[1] * c_ - v[2] * s_, v[1] * s_ + v[2] * c_], 1)
        def chain(x): e1, e2 = ang(x); return a[1:] + two(b, e1) + two(c, e1 + e2)
        lo, hi = np.full(s.n, -.5 if front else -.42), np.full(s.n, 2.3)
        for _ in range(34): m = (lo + hi) / 2; far = np.linalg.norm(chain(m), axis=1) > goal; lo = np.where(far, m, lo); hi = np.where(far, hi, m)
        x = (lo + hi) / 2; q = chain(x); on = np.broadcast_to(u, (s.n,)) > .999
        e_ = np.abs(np.linalg.norm(q, axis=1) - goal) * on; s.miss = max(s.miss, float(e_.max())); s.where = getattr(s, 'where', []) + [(bones[0], int(e_.argmax()), round(float(e_.max()), 3))]
        th = np.arctan2(w[:, 2], -h) - np.arctan2(q[:, 1], q[:, 0]); th = (th + np.pi) % TAU - np.pi; roll = np.arctan2(w[:, 1], w[:, 0]) - np.arctan2(-h, dx); Z = rot(2, roll); e1, e2 = ang(x)
        for b_, W in zip(bones, (Z @ rot(0, th), Z @ rot(0, th + e1), Z @ rot(0, th + e1 + e2), pr, hoof)):
            i = s.i(b_); P = np.swapaxes(s.world(s.par[i])[0], 1, 2) @ W; s.R[:, i] = P if np.isscalar(u) else blend(s.R[:, i], P, u)

    def out(s, name):
        rest = s.rest - np.where(np.array(s.par)[:, None] >= 0, s.rest[np.array(s.par)], 0); return dict(name=name, T=s.D + rest, R=quat(s.R), stride=s.stride)


def step(p, duty, S, zc, lift, toe_pitch, land=0., peak=.32, soft=.75, fling=.9):
    """Path of a toe over a cycle that covers S: (height, z, hoof pitch, stance 0..1 load, swing 0..1). On the ground it moves exactly with it."""
    p = np.mod(p + 1e-9, 1) - 1e-9; st = p < duty; q = np.clip((p - duty) / (1 - duty), 0, 1); z0, z1 = zc + S * duty / 2, zc - S * duty / 2; m1 = -S * (1 - duty) * fling; m0 = -S * (1 - duty) * soft; h = q * q
    sw = (2 * h * q - 3 * h + 1) * z1 + (h * q - 2 * h + q) * m1 + (3 * h - 2 * h * q) * z0 + (h * q - h) * m0; z = np.where(st, z0 - S * p, sw)
    y = np.where(st, 0, lift * curve(q, [0, .1, peak, .6, .88, 1], [0, .5, 1, .68, .38, 0])); br = .82 * duty; off = toe_pitch * .38
    a = np.where(p < br, 0, np.where(st, off * np.clip((p - br) / (duty - br), 0, 1) ** 1.6, curve(q, [0, .22, .5, .8, .94, 1], [off, toe_pitch, toe_pitch * .72, toe_pitch * .1, land, 0])))
    return y, z, a, np.where(st, np.sin(np.pi * np.clip(p / duty, 0, 1)) ** .8, 0), np.where(st, 0, q)


# ---------------------------------------------------------------- four legs
FORE = [b + '{}' for b in ('humero', 'radio', 'cana', 'cuartilla', 'casco')]; HIND = [b + '{}' for b in ('femur', 'tibia', 'tarso', 'cuartillat', 'cascot')]
S_ = {'_i': 1, '_d': -1}


def plant(c, where=None, u=1., load=.12):
    """Legs for still or slowly stepping feet. where[leg] = dict(x, y, z offsets, pitch)."""
    for s, m in S_.items():
        for k, B, T, front in (('f', FORE, c.toes[0], True), ('h', HIND, c.toes[1], False)):
            w = (where or {}).get(k + s, {}); g = lambda n: np.broadcast_to(np.asarray(w.get(n, 0.), float), (c.n,)); t = T * [m, 1, 1]; tgt = t + np.stack([g('x'), g('y'), g('z')], 1); a = g('pitch')
            c.leg([b.format(s) for b in B], t, tgt, a, a * .8 - load * (1 - np.clip(a / .4, 0, 1)), g('fold'), front=front, u=u)


def neck(c, a, head, yaw=0., roll=0.):
    """a: total neck angle (forward and down is positive) shared by its joints; head: angle added at the poll."""
    for b, k, y in ((('cuello1', .38, .3), ('cuello2', .32, .35), ('cuello3', .3, .35)) if 'cuello3' in c.names else (('cuello1', .55, .45), ('cuello2', .45, .45))): c.turn(b, x=a * k, y=yaw * y)
    c.turn('cabeza', x=head, y=yaw * .4, z=roll)


def hair(c, tail, sway, mane=0., lift=0.):
    """tail: backward angle; sway: side angle; mane: trailing angle; lift: hair rising from the neck."""
    for i, (a, b) in enumerate(((.45, .3), (.32, .5), (.2, .6), (.1, .6))): f'cola{i + 1}' in c.names and c.turn(f'cola{i + 1}', x=a * (tail[i] if isinstance(tail, tuple) else tail), z=b * sway)
    for i in (1, 2, 3) if 'crin1' in c.names else (): c.turn(f'crin{i}', x=mane); c.move(f'crin{i}', y=lift)


def switch(c, xs, ys, sizes=(.35, .5, .55, .5)):
    """Tail swinging to the sides, each piece a little later than the one before. xs, ys: periodic keys."""
    w = loop(c.t, c.L, xs, ys)
    for i, k in enumerate(sizes):
        if f'cola{i + 1}' in c.names: c.turn(f'cola{i + 1}', z=k * np.interp((c.t - .06 * (i + 1)) % c.L, c.t, w))


def gait(J, seconds, S, phase, duty, lift, pitch, knee, zc, shoulder, toes, **k_):
    """phase: landing instant of fore left, fore right, hind left, hind right. lift, pitch, zc: (fore, hind)."""
    c = Clip(J, seconds, toes=toes); c.stride = S; c.feet = {}
    for i, (k, s) in enumerate((('f', '_i'), ('f', '_d'), ('h', '_i'), ('h', '_d'))):
        h = i // 2; c.feet[k + s] = step(c.p - phase[i], duty[h], S, zc[h], lift[h], pitch[h], peak=(.36, .34)[h], **k_); y, z, a, load, q = c.feet[k + s]
        if not h: c.turn('escapula' + s, x=-shoulder * (z - zc[0]) / (S * duty[0] / 2))
    c.knee = knee; return c


def legs(c, load=.30, narrow=.92):
    for k, (y, z, a, l, q) in c.feet.items():
        s = k[1:]; m = S_[s]; B, T, front = (FORE, c.toes[0], True) if k[0] == 'f' else (HIND, c.toes[1], False); t = T * [m, 1, 1]; x = np.full(c.n, t[0] * narrow); fold = c.knee * curve(q, [0, .15, .42, .8, 1], [0, .55, 1, .1, 0])
        c.leg([b.format(s) for b in B], t, np.stack([x, y, z], 1), a, np.where(q > 0, a * .75, a * .8 - load * l), fold, front=front)


def reach(c, y, head, yaw=0., lo=.4, hi=2.6, muzzle=None):
    """Bends the neck until the muzzle is at height y with the head at a given world pitch."""
    save_ = c.R.copy(); lo = np.full(c.n, lo); hi = np.full(c.n, hi); y = np.broadcast_to(y, (c.n,)); head = np.broadcast_to(head, (c.n,)); poll = c.rest[c.i('cabeza')]
    for _ in range(18):
        m = (lo + hi) / 2; c.R = save_.copy(); neck(c, m, 0, yaw); c.face('cabeza', rot(1, np.broadcast_to(yaw, (c.n,))) @ rot(0, head)); R, p = c.world('cabeza'); h = (p + np.einsum('nij,j->ni', R, muzzle - poll))[:, 1]; up = h > y; lo = np.where(up, m, lo); hi = np.where(up, hi, m)


def ground(c, mesh, on, skip=('cola', 'crin')):
    """Keeps the lowest vertex (hair aside) at or above the floor; where `on` is 1 it rests exactly on it."""
    W = np.zeros((c.n, len(c.names), 3, 3)); P = np.zeros((c.n, len(c.names), 3))
    for i in range(len(c.names)): W[:, i], P[:, i] = c.world(i)
    hair_ = np.isin(mesh['joints'][:, 0], [i for i, n in enumerate(c.names) if n.startswith(skip)]); mesh = {k: mesh[k][~hair_] for k in ('pos', 'joints', 'weights')}; v = mesh['pos']; low = np.full((c.n, len(v)), 0.)
    for k in range(4): j = mesh['joints'][:, k]; low += mesh['weights'][:, k] / 255 * (np.einsum('fni,ni->fn', W[:, j, 1], v - c.rest[j]) + P[:, j, 1])
    m = low.min(1); return -np.minimum(m, 0) * (1 - on) - m * on


def save(work, out, name, clips):
    d = pickle.load(open(f'{work}/{name}.pkl', 'rb')); N = [j[0] for j in d['joints']]; os.makedirs(out, exist_ok=True)
    n = animal_glb.write(f'{out}/{name}.glb', name, [(a, N.index(p) if p else -1, c) for a, p, c in d['joints']], d['meshes'], d['jpg'], [c.out(k) for k, c in clips.items()]); print(name, n, 'bytes; worst reach error', {k: round(c.miss, 4) for k, c in clips.items()})


def figure(work, name): return pickle.load(open(f'{work}/{name}.pkl', 'rb'))
