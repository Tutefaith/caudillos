# Movements of each figure: python -I mover.py <work> <captures> <figure> [clip,clip]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json
import numpy as np
from rig import *
W, CMU, NAME = sys.argv[1:4]; ONLY = sys.argv[4].split(',') if len(sys.argv) > 4 else None; s = Rig(f'{W}/{NAME}.npz'); take = lambda n: f'{CMU}/{n}.bvh'

def lift_head(G, a=11, k=.5):
    """Raises the gaze (the camera looks from above) and steadies the head."""
    h = ID['head']; G[:, h] = blend(np.tile(rx(-np.radians(a)), (len(G), 1, 1)), rx(-np.radians(a)) @ G[:, h], np.full(len(G), k)); G[:, ID['neck']] = blend(G[:, ID['chest']], G[:, h], np.full(len(G), .5))
def carry(g, grip, aim, two=0, along=.4, sway=1., pole=(-.7, -.6, -.6), swing=None):
    """Puts the weapon in the hands of a gait. The left arm keeps the swing of the capture when free."""
    G, hips = g['G'], g['hips']; F = len(G); lift_head(G); P = s.fk(G, hips); W_ = np.zeros((F, 3, 3)); t = np.arange(F) / F * 2 * np.pi
    for f in range(F):
        ch = G[f, ID['chest']]; y, p = np.radians(np.array(aim) + sway * np.array([2.5 * np.sin(t[f] + .6), 1.8 * np.sin(2 * t[f] + .8)])); ax = np.array([np.sin(y) * np.cos(p), np.sin(p), np.cos(y) * np.cos(p)]); c0 = P[f, ID['chest']]; gr = np.array(grip) + [0, c0[1] - s.J[ID['chest']][1], 0] + (ch @ np.array([-.2, .1, .1]) - np.array([-.2, .1, .1])) * .8 + sway * np.array([0, .008 * np.sin(2 * t[f] + 1.2), .018 * np.sin(t[f] + .4)])
        R = s.hand(G, f, P[f], 'R', gr, ax, ch @ np.array(pole)); W_[f] = between(R @ s.tip['axisR'], ax) @ R
        if two: s.hand(G, f, P[f], 'L', gr + ax * along, ax, ch @ np.array([.8, -.6, -.3]))
    s.W = W_; return G, hips
def idle(path, a, F, chan, still=.5):
    """Standing loop: the trunk and head of a capture over planted feet, closed with a long cross-fade."""
    t = Take(take(path), s.J, s.tips); x = 24; g, h = t.G[a:a + F + x], t.hips[a:a + F + x]; m = _mean_yaw(g[:, 0]); g = ry(-m) @ g; h = h @ ry(-m).T; w = ss(0, 1, np.arange(x) / x); g2 = g[:F].copy(); g2[:x] = blend(g[F:F + x], g[:x], np.repeat(w[:, None], 22, 1)); h2 = h[:F].copy(); h2[:x] = h[F:F + x] * (1 - w[:, None]) + h[:x] * w[:, None]; h2 = soften(h2, 3, True); g2 = mat(soften(np.stack([_c(quat(g2[:, j])) for j in range(22)], 1), 2, True)); h2 = h2 - h2.mean(0); h2 = h2 * np.minimum(1, np.array([.034, .008, .018]) / np.maximum(np.abs(h2).max(0), 1e-6)) + [0, s.hy - .014, 0]
    k = ID['head']; z = g2[:, k, :, 2]; look = soften(np.unwrap(np.arctan2(z[:, 0], z[:, 2])), 6, True); look = np.clip((look - np.median(look)) * 1.1, -.65, .65); nod = soften(np.arcsin(np.clip(-z[:, 1], -1, 1)), 4, True); nod = np.clip(nod - np.median(nod), -.1, .13) - .14
    for j in range(22): mn = mat(_c(quat(g2[:, j])).mean(0)); I = np.tile(np.eye(3), (F, 1, 1)); g2[:, j] = blend(I, mn.T @ g2[:, j], np.full(F, min(1, still * (1.2 if j < 4 else 1)))) if j != k else np.stack([ry(a) @ rx(b) for a, b in zip(look, nod)])
    ph = np.arange(F) / F * 2 * np.pi * max(1, round(F / 100)); br = np.sin(ph)
    for f in range(F): g2[f, ID['chest']] = g2[f, ID['chest']] @ rx(-.022 * br[f]); g2[f, ID['spine2']] = g2[f, ID['spine2']] @ rx(-.01 * br[f])
    c = curve([(0, chan), (1, {})], F); c['clavL'][:, 0] += 1.6 * br; c['clavR'][:, 0] += 1.6 * br; return act(s, c, (g2, h2))
def _c(q):
    q = q.copy()
    for f in range(1, len(q)):
        if q[f] @ q[f - 1] < 0: q[f] *= -1
    return q
def _mean_yaw(R): z = R[..., :, 2].reshape(-1, 3).mean(0); return np.arctan2(z[0], z[2])
def play(keys, seconds): return act(s, curve(keys, int(round(seconds * 30)) + 1))
def once(gh, **k): return s.clip(*gh, False, **k)
def loop(gh, g=None, **k):
    if g is None: return s.clip(*gh, True, **k)
    n = len(gh[0]); return s.clip(*gh, True, extras={'stride': round(g['stride'], 4)}, speed=g['stride'] / (n / 30), **k)

LANCE = dict(grip=(-.3, .94, .2), aim=(20, 87), left=(.27, .87, .05), poleL=(.8, -.4, -.7), footR=(-.13, -.05, -18, 0, 0), footL=(.12, .05, 14, 0, 0))
def lancero():
    yield 'idle', lambda: loop(idle('137_28', 60, 108, LANCE))
    def walk(): g = s.gait(take('02_01'), 34, 1.24, calm=.9); return loop(carry(g, (-.27, 1.03, .23), (-30, 84)), g, wind=.3)
    yield 'walk', walk
    def run(): g = s.gait(take('02_03'), 22, 2.0, calm=.75, crouch=.02); return loop(carry(g, (-.21, .95, .0), (6, 12), 1, .4, pole=(-.45, -.8, -.45)), g, wind=.2)
    yield 'run', run
    guard = dict(hips=(0, -.07, -.02), turn=(-28, 4, 0), spine=(-6, 10, 0), head=(0, 2, 0), footL=(.1, .24, 4, 0, 0), footR=(-.13, -.24, -48, 0, 0), grip=(-.2, .97, .05), aim=(6, 5), two=1, along=.4, clavR=(0, -4), poleR=(-.45, -.8, -.45))
    def attack():
        wind = dict(guard, hips=(-.01, -.1, -.11), turn=(-42, 2, 0), spine=(-14, 4, 0), grip=(-.25, 1.0, -.13), aim=(7, 3), along=.46, footL=(.1, .25, 4, .03, -8), clavR=(3, -12))
        hit = dict(guard, hips=(.0, -.17, .2), turn=(4, 10, 0), spine=(16, 14, 0), head=(0, -4, 0), grip=(-.12, 1.1, .34), aim=(3, 3), along=.26, footL=(.1, .52, 3, 0, 0), footR=(-.13, -.24, -40, 0, 26), clavR=(4, 16))
        return once(play([(0, guard), (.2, wind), (.35, hit), (.45, dict(hit, grip=(-.12, 1.09, .355), hips=(0, -.18, .215))), (.68, dict(guard, hips=(0, -.1, .06), footL=(.1, .4, 4, .02, -6), grip=(-.2, 1.02, -.02))), (.95, guard)], .95))
    yield 'attack', attack
    def hurt(): r = dict(guard, hips=(-.03, -.09, -.1), turn=(-46, -6, 5), spine=(-22, -14, 6), head=(-14, -18, 8), grip=(-.27, 1.03, -.1), aim=(-6, 16), clavL=(8, -8)); return once(play([(0, guard), (.1, r), (.2, dict(r, hips=(-.02, -.1, -.08), spine=(-14, 8, 4), head=(-6, 10, 4))), (.35, guard)], .35))
    yield 'hurt', hurt
    def cheer(): up = dict(LANCE, grip=(-.3, 1.62, .12), aim=(0, 86), hips=(0, .0, 0), spine=(0, -8, 0), head=(0, -14, 0), clavR=(16, 0), poleR=(-1, -.2, -.1), left=(.36, 1.12, .24)); lo = dict(up, grip=(-.31, 1.36, .16), hips=(0, -.045, 0), spine=(0, 2, 0), head=(0, -4, 0), clavR=(6, 0), left=(.34, 1.0, .26)); return once(play([(0, LANCE), (.28, lo), (.5, up), (.74, lo), (.96, up), (1.5, LANCE)], 1.5))
    yield 'cheer', cheer
    yield 'die', lambda: once(fall(guard, dict(guard, hips=(-.02, -.08, -.1), turn=(-40, -8, 4), spine=(-16, -18, 4), head=(-10, -20, 6), grip=(-.27, 1.05, -.02), aim=(-8, 24), clavL=(6, -6), clavR=(6, -6))), wind=.15, settle=16)
RADIUS = dict(hips=.1, chest=.12, head=.09, spine1=.1, neck=.07, handL=.03, handR=.03, foreL=.045, foreR=.045, shinL=.06, shinR=.06, footL=.045, footR=.045)
def fall(start, hit, a=20, b=62, speed=1.12, seconds=1.9, yaw=0, side=1, take_='90_18', k=7):
    """Struck, the body gives way: a keyed recoil runs into a captured collapse, and the weapon drops on its own."""
    F = int(seconds * 30) + 1; G, H = act(s, curve([(0, start), (.13, hit), (.34, dict(hit, hips=np.array(hit['hips']) + [0, -.05 if not s.mounted else 0, -.05]))], 14)); W0 = s.W; s.W = s.Wp = None; t = Take(take(take_), s.J, s.tips); q = ry(np.radians(yaw) - _mean_yaw(t.G[a:a + 4, 0])); g, h = q @ t.G, t.hips @ q.T
    x = a + np.minimum(np.arange(F - 5) * speed, b - a); g, h = resample(g, x), resample(h, x); h = h - h[0] * [1, 0, 1] + H[5] * [1, 0, 1]; out, hp = np.zeros((F, 22, 3, 3)), np.zeros((F, 3)); w = ss(5, 5 + k, np.arange(F)); n = min(14, F)
    for f in range(F): j = min(f, 13); i = max(f - 5, 0); out[f] = blend(G[j], g[i], np.full(22, w[f])); hp[f] = H[j] * (1 - w[f]) + h[i] * w[f]
    out = mat(soften(np.stack([_c(quat(out[:, j])) for j in range(22)], 1), 1)); P = s.fk(out, hp); up = np.max([RADIUS[b] - P[:, ID[b], 1] for b in RADIUS], 0); hp[:, 1] += np.maximum(soften(up, 2), 0) if (up > 0).any() else 0; late = P[:, 0, 1] < .5; hp[late, 1] -= np.clip(P[late, 0, 1] - np.maximum(up[late], 0) * 0 - .115, 0, 0)
    P = s.fk(out, hp)  # arms go limp: hands and elbows end on the ground
    for S, q in (('L', 1), ('R', -1)):
        for f in range(F):
            k2 = ss(.75, .25, P[f, 0, 1]) * ss(12, 26, f)
            if k2 > 0: hd = P[f, ID['hand' + S]]; sh = P[f, ID['arm' + S]]; e = P[f, ID['fore' + S]]; tg = np.array([hd[0], .045, hd[2]]); d = tg - sh; d[1] = 0; tg = sh * [1, 0, 1] + unit(d) * max(np.linalg.norm(d), .3) + [0, .045, 0]; keep = out[f, ID['hand' + S]]; s.reach(out, f, sh, 'arm' + S, 'fore' + S, 'hand' + S, hd * (1 - k2) + tg * k2, unit(e - (sh + hd) / 2) * (1 - k2) + k2 * np.array([0, .12, 0]) + k2 * unit(np.cross([0, 1, 0], d)) * .9 * q); out[f, ID['hand' + S]] = blend(keep[None], out[f, ID['fore' + S]][None], np.array([k2]))[0]
    if s.arma is not None:
        rel = 9; P = s.fk(out, hp); hand = out[:, ID['handR']]; off = s.pos[s.names.index('arma')] - s.J[ID['handR']]; Wp = P[:, ID['handR']] + np.einsum('fij,j->fi', hand, off); W_ = np.zeros((F, 3, 3)); loc = hand[rel].T @ (blend(W0[5][None], W0[13][None], np.array([.5]))[0]) if W0 is not None else np.eye(3)
        for f in range(F): W_[f] = W0[min(f, 13)] if f <= rel else W_[f - 1]
        ax0 = W_[rel] @ s.tip['axisR']; p0 = Wp[rel]; v0 = (Wp[rel] - Wp[rel - 2]) * 15; end = unit(np.array([side * .75, 0, .75])); T = np.sqrt(2 * max(p0[1] - .03, .01) / 9.81) * 1.15
        for f in range(rel + 1, F):
            tm = (f - rel) / 30; u = min(tm / T, 1); yb = .025 + (abs(np.sin(np.clip((tm - T) / .22, 0, 1) * np.pi)) * .035 if tm > T else 0); Wp[f] = [p0[0] + v0[0] * .5 * min(tm, T), max(p0[1] - (p0[1] - .025) * u * u, yb) if u < 1 else yb, p0[2] + v0[2] * .5 * min(tm, T)]; a2 = unit(ax0 * (1 - u ** 1.4) + end * u ** 1.4 + 1e-6); W_[f] = between(ax0, a2) @ W_[rel]
        s.W, s.Wp = W_, Wp
    return out, hp
def raw(n, a=0, b=None): t = Take(take(n), s.J, s.tips, a, b); h = t.hips * [1, 1, 1]; h = h - [h[0, 0], 0, h[0, 2]]; q = ry(-_mean_yaw(t.G[:1, 0])); low = s.fk(t.G, h)[:, :, 1].min(); return once((q @ t.G, h @ q.T - [0, low - .03, 0]))
MUSKET = dict(grip=(-.27, .93, .13), aim=(-10, 87), slide=.575, left=(.25, .86, .04), poleL=(.8, -.4, -.7), poleR=(-.6, -.5, -.7), footR=(-.12, -.03, -20, 0, 0), footL=(.11, .04, 16, 0, 0))
AIM = dict(hips=(-.01, -.045, .0), turn=(-48, 0, 0), spine=(-8, 5, 0), head=(-5, 8, -12), footL=(.09, .2, -6, 0, 0), footR=(-.13, -.17, -66, 0, 0), grip=(-.085, 1.335, .16), aim=(1.5, 0), two=1, along=.37, clavR=(7, 4), clavL=(4, 6), poleR=(-1, -.25, -.1), poleL=(.35, -1, .1), top=1)
def fusilero():
    yield 'idle', lambda: loop(idle('111_28', 40, 114, MUSKET))
    def walk(): g = s.gait(take('35_01'), 34, 1.26, calm=.85); return loop(carry(g, (-.2, .99, .2), (183, 66), pole=(-.6, -.8, -.5), sway=.7), g, wind=.2)
    yield 'walk', walk
    def run(): g = s.gait(take('02_03'), 22, 2.0, calm=.75, crouch=.02); return loop(carry(g, (-.17, .98, .17), (62, 40), 1, .36, pole=(-.6, -.7, -.5)), g, wind=.2)
    yield 'run', run
    def shoot():
        kick = dict(AIM, hips=(-.012, -.05, -.035), turn=(-54, -5, 0), spine=(-14, -3, 0), head=(-6, 0, -9), grip=(-.095, 1.36, .085), aim=(0, 7.5), clavR=(10, -8)); return once(play([(0, AIM), (.095, dict(AIM, spine=(-8, 5.5, 0))), (.15, kick), (.24, dict(kick, grip=(-.09, 1.35, .11), aim=(1, 4), spine=(-11, 1, 0))), (.6, AIM)], .6))
    yield 'shoot', shoot
    def reload():
        # butt to the ground in front of the left foot, cartridge, bite, pour, ram twice, back to the shoulder
        stand = dict(AIM, hips=(0, -.03, -.01), turn=(-34, 2, 0), spine=(-4, 6, 0), head=(12, 16, 0), clavR=(0, 0), clavL=(2, 8), poleL=(.8, -.6, -.2), poleR=(-.9, -.6, -.4), grip=(.05, .365, .27), aim=(-20, 82), along=.62, top=0, loose=1); b = lambda **k: dict(stand, **k); mz = np.array([.0, 1.27, .3])
        return once(play([(0, AIM), (.16, dict(AIM, grip=(-.12, 1.18, .2), aim=(0, 24), top=.6, along=.45, head=(0, 8, -4))), (.36, b(grip=(.0, .62, .25), aim=(-12, 66), loose=.75, right=(-.2, 1.0, .05), along=.55)), (.5, b(right=(-.2, .92, -.1), head=(-6, 14, 0))), (.62, b(right=(-.21, .9, -.13), head=(-8, 14, 0), spine=(-8, 6, 0))), (.84, b(right=(-.04, 1.47, .14), head=(4, 4, 6))), (.92, b(right=(-.05, 1.46, .15), head=(-4, 2, 8))), (1.1, b(right=mz + [-.02, .03, 0])), (1.22, b(right=mz + [-.02, .05, .0], spine=(-2, 10, 0))), (1.4, b(right=mz + [-.02, .22, .02], spine=(-8, -2, 0), head=(6, -2, 0), clavR=(10, 0))), (1.54, b(right=mz + [-.01, .0, 0], spine=(2, 13, 0), hips=(0, -.06, -.01))), (1.68, b(right=mz + [-.02, .2, .02], spine=(-7, 0, 0), head=(6, 0, 0), clavR=(10, 0))), (1.82, b(right=mz + [-.01, -.02, 0], spine=(2, 14, 0), hips=(0, -.065, -.01))), (2.0, b(right=(-.08, .95, .22), grip=(-.02, .6, .25), aim=(-12, 62), loose=.6, along=.55)), (2.12, b(loose=0, grip=(-.1, 1.0, .2), right=(-.1, 1.0, .2), aim=(-4, 38), along=.45, top=.7)), (2.4, AIM)], 2.4))
    yield 'reload', reload
    guard = dict(hips=(0, -.07, -.02), turn=(-34, 4, 0), spine=(-6, 9, 0), head=(0, 2, 0), footL=(.1, .22, 4, 0, 0), footR=(-.13, -.22, -52, 0, 0), grip=(-.19, 1.04, .02), aim=(8, 10), two=1, along=.38, clavR=(0, -4), poleR=(-.5, -.8, -.4), top=.7)
    def attack():
        wind = dict(guard, hips=(-.01, -.1, -.1), turn=(-46, 2, 0), spine=(-14, 3, 0), grip=(-.21, 1.1, -.1), aim=(9, 4), footL=(.1, .23, 4, .03, -8), clavR=(4, -10))
        hit = dict(guard, hips=(.0, -.17, .19), turn=(2, 9, 0), spine=(14, 13, 0), head=(0, -4, 0), grip=(-.1, 1.17, .4), aim=(3, 2), along=.32, footL=(.1, .5, 3, 0, 0), footR=(-.13, -.22, -42, 0, 26), clavR=(4, 16))
        return once(play([(0, guard), (.2, wind), (.35, hit), (.45, dict(hit, grip=(-.1, 1.16, .415), hips=(0, -.18, .205))), (.68, dict(guard, hips=(0, -.1, .06), footL=(.1, .4, 4, .02, -6), grip=(-.18, 1.06, .08))), (.95, guard)], .95))
    yield 'attack', attack
    def hurt(): r = dict(guard, hips=(-.03, -.09, -.1), turn=(-52, -6, 5), spine=(-22, -14, 6), head=(-14, -18, 8), grip=(-.24, 1.1, -.04), aim=(-6, 26), clavL=(8, -8)); return once(play([(0, guard), (.1, r), (.2, dict(r, hips=(-.02, -.1, -.08), spine=(-14, 8, 4), head=(-6, 10, 4))), (.35, guard)], .35))
    yield 'hurt', hurt
    yield 'die', lambda: once(fall(guard, dict(guard, hips=(-.02, -.08, -.1), turn=(-46, -8, 4), spine=(-16, -18, 4), head=(-10, -20, 6), grip=(-.24, 1.08, .0), aim=(-8, 34), clavL=(6, -6), clavR=(6, -6)), take_='90_18', a=20, b=62, yaw=-14, side=-1), wind=.12, settle=16)
    def cheer():
        up = dict(MUSKET, slide=.12, grip=(-.27, 1.66, .1), aim=(12, 80), spine=(0, -8, 0), head=(0, -14, 0), clavR=(16, 0), poleR=(-1, -.2, -.1), left=(.34, 1.1, .24)); lo = dict(up, grip=(-.3, 1.38, .16), hips=(0, -.045, 0), spine=(0, 2, 0), head=(0, -4, 0), clavR=(6, 0), left=(.33, .98, .26)); return once(play([(0, MUSKET), (.3, lo), (.52, up), (.76, lo), (.98, up), (1.55, MUSKET)], 1.55))
    yield 'cheer', cheer

HOE = dict(grip=(-.27, .97, .16), aim=(-15, 86), slide=.55, left=(.25, .85, .03), poleL=(.8, -.4, -.7), footR=(-.12, -.05, -22, 0, 0), footL=(.12, .05, 16, 0, 0))
def peon():
    yield 'idle', lambda: loop(idle('77_02', 30, 108, HOE, still=.55))
    def walk(): g = s.gait(take('07_01'), 34, 1.2, calm=.95); return loop(carry(g, (-.17, 1.1, .24), (190, 33), pole=(-.6, -.9, -.3), sway=1.2), g, wind=.25)
    yield 'walk', walk
    def run(): g = s.gait(take('35_17'), 22, 1.95, calm=.8, crouch=.01); return loop(carry(g, (-.3, .9, .06), (8, -4), pole=(-.6, -.6, -.7), sway=2), g, wind=.2)
    yield 'run', run
    def work():
        b = dict(footL=(.12, .24, 8, 0, 0), footR=(-.14, -.16, -36, 0, 0), two=1, along=-.3, clavR=(0, 6), clavL=(0, 6), poleR=(-.8, -.6, -.2), poleL=(.8, -.7, -.1), top=.6)
        up = dict(b, hips=(-.03, -.03, -.05), turn=(-24, 0, 0), spine=(-14, -8, -4), head=(8, 10, 0), grip=(-.16, 1.5, .1), aim=(188, 62), clavR=(14, 4), clavL=(12, 8)); mid = dict(b, hips=(-.01, -.06, .02), turn=(-18, 8, 0), spine=(-4, 16, 0), head=(4, 14, 0), grip=(-.12, 1.32, .42), aim=(4, 38)); hit = dict(b, hips=(.02, -.13, .02), turn=(-10, 20, 0), spine=(4, 30, 0), head=(4, 26, 0), grip=(-.07, .72, .56), aim=(2, -52), clavR=(-2, 12), clavL=(-2, 12), footR=(-.14, -.16, -34, 0, 10)); drag = dict(hit, hips=(.0, -.12, -.04), turn=(-14, 17, 0), spine=(0, 26, 0), grip=(-.1, .75, .4), aim=(2, -49)); lift = dict(b, hips=(-.02, -.07, -.05), turn=(-20, 8, 0), spine=(-6, 13, 0), head=(6, 16, 0), grip=(-.16, 1.05, .36), aim=(6, 8))
        return loop(act(s, cycle([(0, up), (.24, mid), (.42, hit), (.52, dict(hit, grip=(-.07, .71, .545))), (.76, drag), (1.0, lift)], 1.3333)))
    yield 'work', work
    def pick():
        # Against a wall of rock: the right hand slides up the handle to lift and down to strike.
        b = dict(footL=(.13, .22, 10, 0, 0), footR=(-.15, -.2, -40, 0, 0), two=1, along=-.3, clavR=(0, 6), clavL=(0, 6), poleR=(-.8, -.6, -.2), poleL=(.8, -.7, -.1), top=.6, spin=180)
        up = dict(b, hips=(-.04, -.03, -.08), turn=(-34, -2, 0), spine=(-16, -12, -5), head=(10, 6, 0), grip=(-.2, 1.5, .08), aim=(24, 122), slide=.3, clavR=(14, 4), clavL=(12, 8))
        high = dict(up, hips=(-.03, -.02, -.05), spine=(-19, -15, -5), grip=(-.19, 1.56, .06), aim=(25, 131))
        mid = dict(b, hips=(.0, -.05, .03), turn=(-16, 8, 0), spine=(-2, 10, 0), head=(6, 8, 0), grip=(-.13, 1.4, .4), aim=(14, 52), slide=.1)
        hit = dict(b, hips=(.03, -.11, .07), turn=(-2, 14, 0), spine=(10, 20, 2), head=(4, 14, 0), grip=(-.05, .98, .47), aim=(5, -13), clavR=(-2, 14), clavL=(-2, 12), footR=(-.15, -.2, -36, 0, 14))
        jolt = dict(hit, hips=(.025, -.105, .05), spine=(9, 17, 2), head=(4, 10, 0), grip=(-.055, 1.01, .445), aim=(5, -9))
        pry = dict(hit, hips=(.01, -.13, -.03), turn=(-8, 10, 0), spine=(4, 16, 0), grip=(-.07, .9, .4), aim=(6, -4), footR=(-.15, -.2, -38, 0, 4))
        lift = dict(b, hips=(-.03, -.07, -.06), turn=(-22, 4, 0), spine=(-8, 8, -2), head=(8, 10, 0), grip=(-.17, 1.12, .34), aim=(14, 38), slide=.3)
        return loop(act(s, cycle([(0, up), (.16, high), (.33, mid), (.43, hit), (.5, jolt), (.6, hit), (.86, pry), (1.2, lift)], 1.6)))
    yield 'pick', pick
    def chop():
        # Felling: the axe goes back over the right shoulder and comes across and down, low on the trunk.
        b = dict(footL=(.17, .2, 22, 0, 0), footR=(-.17, -.14, -42, 0, 0), two=1, along=-.3, clavR=(0, 6), clavL=(0, 6), poleR=(-.8, -.6, -.2), poleL=(.8, -.7, -.1), top=.6, spin=60)
        up = dict(b, hips=(-.06, -.04, -.05), turn=(-44, 0, 0), spine=(-34, -6, -4), head=(34, 8, 0), grip=(-.3, 1.36, .06), aim=(-118, 48), slide=.3, clavR=(12, 0), clavL=(8, 12))
        high = dict(up, spine=(-38, -8, -5), head=(38, 8, 0), grip=(-.31, 1.41, .03), aim=(-126, 52))
        mid = dict(b, hips=(.0, -.07, .02), turn=(-22, 6, 0), spine=(-10, 12, 0), head=(14, 12, 0), grip=(-.2, 1.2, .38), aim=(-62, 22), slide=.1)
        hit = dict(b, hips=(.03, -.13, .05), turn=(-4, 12, 0), spine=(8, 24, 2), head=(0, 14, 0), grip=(-.06, .86, .47), aim=(-7, -12), clavR=(-2, 14), clavL=(-2, 12), footR=(-.17, -.14, -38, 0, 10))
        jolt = dict(hit, hips=(.025, -.125, .04), spine=(7, 22, 2), grip=(-.065, .87, .46), aim=(-9, -11))
        free = dict(hit, hips=(.0, -.12, -.03), turn=(-12, 10, 0), spine=(0, 18, 0), grip=(-.12, .89, .4), aim=(-16, -8))
        lift = dict(b, hips=(-.04, -.07, -.05), turn=(-28, 4, 0), spine=(-16, 8, -2), head=(20, 10, 0), grip=(-.24, 1.05, .28), aim=(-58, 14), slide=.3)
        return loop(act(s, cycle([(0, up), (.14, high), (.32, mid), (.43, hit), (.5, jolt), (.72, hit), (.92, free), (1.24, lift)], 1.6)))
    yield 'chop', chop
    # Two men and one long saw. The blade is a picture that the game moves, so the hands go up and down, or to and fro, like a pendulum: 23 cm each way.
    def pull(far, near, n=12):
        mix = lambda u: {k: tuple(np.array(far[k]) * u + np.array(near[k]) * (1 - u)) if isinstance(far[k], tuple) else far[k] for k in far}
        g = loop(act(s, cycle([(1.6 * i / n, mix(.5 + .5 * np.cos(2 * np.pi * i / n))) for i in range(n)], 1.6))); g['hide'] = ['arma']; return g
    def saw():  # face to face, a peg in both hands
        b = dict(footL=(.13, .2, 10, 0, 0), footR=(-.15, -.2, -40, 0, 0), aim=(0, 88), two=1, along=.13, poleR=(-.8, -.6, -.4), poleL=(.8, -.6, -.4))
        return pull(dict(b, hips=(.0, -.09, .09), turn=(-6, 12, 0), spine=(4, 24, 0), head=(2, 8, 0), grip=(-.01, .88, .59), clavR=(0, 14), clavL=(0, 14)), dict(b, hips=(.0, -.1, -.1), turn=(-14, 2, 0), spine=(-6, 4, 0), head=(8, 10, 0), grip=(-.01, .88, .13), clavR=(2, -6), clavL=(2, -6)))
    yield 'saw', saw
    def above():  # standing on the log
        b = dict(footL=(.09, .1, 10, 0, 0), footR=(-.09, -.22, -24, 0, 0), aim=(90, 0), two=0., loose=1., poleR=(-.9, -.3, -.3), poleL=(.9, -.3, -.3))
        return pull(dict(b, hips=(.0, -.03, -.03), turn=(0, 4, 0), spine=(0, 12, 0), head=(0, 22, 0), right=(-.14, 1.035, .3), left=(.14, 1.035, .28), clavR=(6, 4), clavL=(6, 4)), dict(b, hips=(.0, -.15, -.13), turn=(0, 20, 0), spine=(0, 34, 0), head=(0, 34, 0), right=(-.14, .565, .3), left=(.14, .565, .28), clavR=(-4, 8), clavL=(-4, 8)))
    yield 'above', above
    def below():  # under it, looking up
        b = dict(footL=(.12, .18, 10, 0, 0), footR=(-.14, -.2, -34, 0, 0), aim=(90, 0), two=0., loose=1., poleR=(-.9, -.6, .1), poleL=(.9, -.6, .1))
        return pull(dict(b, hips=(.0, -.02, .02), turn=(0, -2, 0), spine=(0, -4, 0), head=(0, -20, 0), right=(-.14, 1.485, .3), left=(.14, 1.485, .28), clavR=(16, 4), clavL=(16, 4)), dict(b, hips=(.0, -.13, -.04), turn=(0, 6, 0), spine=(0, 12, 0), head=(0, -8, 0), right=(-.14, 1.015, .3), left=(.14, 1.015, .28), clavR=(0, 4), clavL=(0, 4)))
    yield 'below', below
    def hurt(): r = dict(HOE, hips=(-.03, -.05, -.08), turn=(-14, -6, 5), spine=(-16, -14, 6), head=(-14, -16, 8), grip=(-.33, 1.0, .1), aim=(-30, 78), left=(.3, 1.12, .2), clavL=(8, 4)); return once(play([(0, HOE), (.1, r), (.2, dict(r, hips=(-.02, -.06, -.06), spine=(-8, 10, 4), head=(-6, 12, 4))), (.35, HOE)], .35))
    yield 'hurt', hurt
    yield 'die', lambda: once(fall(HOE, dict(HOE, hips=(-.02, -.06, -.06), turn=(-12, -8, 4), spine=(-10, -14, 4), head=(-10, -18, 6), left=(.24, 1.1, .2), clavL=(6, -6), clavR=(6, -6)), yaw=20), wind=.12, settle=16)

# ---- riders: the origin is the saddle, the horse brings its own rise and fall
def seat_(**k): return dict(dict(hips=(0, 0, 0), turn=(0, -5, 0), spine=(0, 0, 0), head=(0, -7, 0), footL=(.31, .17, 14, -.70, -9), footR=(-.31, .17, -14, -.70, -9), left=(.05, .24, .3), poleL=(.7, -.8, -.3), poleR=(-.7, -.7, -.5), grip=(-.25, .22, .24), aim=(16, 118)), **k)
def ride(chan, F, two=0., rock=1., bob=0., lean=0., phase=0., arm=1.):
    """Seated loop in step with the horse: t = 0 is the support of its left front hoof."""
    c = curve([(0, chan), (1, {})], F); t = np.arange(F) / F * 2 * np.pi + phase; n = 2 if two else 1; a = n * t
    c['hips'][:, 1] += bob * (.5 - .5 * np.cos(a)); c['hips'][:, 2] += .012 * rock * np.sin(a); c['hips'][:, 0] += .012 * rock * np.sin(t) * (two or .3); c['turn'][:, 1] += 3.6 * rock * np.sin(a + .5) + lean * .4; c['turn'][:, 0] += 2.6 * rock * np.sin(t) * (two or .3); c['turn'][:, 2] += 2. * rock * np.cos(t) * (two or .3); c['spine'][:, 1] += -4.4 * rock * np.sin(a + .1) + lean * .6; c['spine'][:, 0] -= 4 * rock * np.sin(t - .35) * (two or .3); c['spine'][:, 2] -= 2.6 * rock * np.cos(t - .2) * (two or .3); c['head'][:, 1] += 1.6 * rock * np.sin(a - .8)
    c['left'][:, 2] += .025 * rock * np.sin(a - .4); c['left'][:, 1] += .012 * rock * np.sin(a - 1.); c['grip'][:, 1] += arm * .02 * rock * np.sin(a - .9); c['grip'][:, 2] += arm * .016 * rock * np.sin(a - .5); c['aim'][:, 1] += arm * 3 * rock * np.sin(a - 1.4)
    for S in 'LR': c['foot' + S][:, 1] += .012 * rock * np.sin(a + 2.6); c['foot' + S][:, 4] += 2.5 * rock * np.sin(a + .6)
    return act(s, c)
def rider(kind):
    carry_ = seat_() if kind == 'jinete' else seat_(grip=(-.27, .2, .22), aim=(10, 112), spine=(0, -2, 0), turn=(0, -6, 0), head=(0, -8, 0)); gal = dict(carry_, grip=(-.29, .3, .2), aim=(20, 132)) if kind == 'jinete' else dict(carry_, grip=(-.29, .3, .22), aim=(16, 124))
    yield 'idle', lambda: loop(idle('40_10' if kind == 'jinete' else '113_21', 60, 108, carry_, still=.42))
    yield 'walk', lambda: s.clip(*ride(carry_, 33, two=1., rock=.8), True, extras={'stride': 1.34}, speed=1.2, wind=.3)
    yield 'run', lambda: s.clip(*ride(gal, 19, rock=1.5, bob=.045, lean=11, phase=-.6), True, extras={'stride': 2.85}, speed=4.2, wind=.2)
    r = dict(carry_, grip=(-.3, .42, .2), aim=(20, 130))
    def attack():
        up = dict(r, hips=(-.0, .035, .0), turn=(-16, 0, 3), spine=(-24, -8, 4), head=(-14, 6, 0), grip=(-.36, .92, -.1), aim=(-12, 142), clavR=(18, -8), poleR=(-1, 0, -.3)); hit = dict(r, hips=(-.03, .02, .02), turn=(8, 6, -6), spine=(18, 10, -10), head=(-14, 10, -4), grip=(-.42, .24, .52), aim=(-24, -20), clavR=(4, 14), poleR=(-1, .1, -.4)); thru = dict(hit, hips=(-.03, .0, .02), turn=(10, 7, -7), spine=(22, 13, -11), grip=(-.38, .02, .2), aim=(10, -118), clavR=(-2, 0)); return once(play([(0, r), (.2, up), (.35, hit), (.5, thru), (.74, dict(r, grip=(-.42, .3, .1), aim=(14, -188), spine=(4, 8, -4))), (1.05, dict(r, aim=(20, -230)))], 1.05))
    yield 'attack', attack
    def hurt(): q = dict(r, hips=(-.0, .01, -.03), turn=(-6, -10, 6), spine=(-18, -17, 9), head=(-12, -14, 8), grip=(-.36, .5, .1), left=(.12, .34, .28), clavL=(8, -6)); return once(play([(0, r), (.1, q), (.21, dict(q, spine=(-8, 8, 5), head=(-6, 12, 4))), (.35, r)], .35))
    yield 'hurt', hurt
    yield 'die', lambda: once(fall(r, dict(r, hips=(-.02, .02, -.04), turn=(-10, -14, 10), spine=(-16, -20, 14), head=(-10, -18, 12), grip=(-.42, .5, .1), left=(.2, .4, .2), clavL=(8, -6)), a=38, b=62, speed=.95, yaw=-62, side=-1, seconds=1.1, k=15), wind=.12, settle=9)
    def cheer(): up = dict(r, hips=(0, .05, .0), turn=(0, 0, 0), spine=(-4, -8, 0), head=(-4, -12, 0), grip=(-.3, 1.0, .08), aim=(10, 74), clavR=(18, 0), poleR=(-1, -.1, -.1)); lo = dict(up, hips=(0, .0, 0), grip=(-.34, .7, .16), aim=(-6, 58), spine=(-2, 2, 0), head=(-2, -2, 0), clavR=(6, 0)); return once(play([(0, carry_), (.3, lo), (.52, up), (.76, lo), (.98, up), (1.6, carry_)], 1.6))
    yield 'cheer', cheer
def lanza():
    """Upright at rest and at a walk, couched along the horse at a gallop, driven forward in a charge."""
    up = seat_(grip=(-.33, .2, .2), aim=(-20, 82), poleR=(-1, -.6, -.4)); low = seat_(grip=(-.34, .3, .02), aim=(-3, 7), poleR=(-.6, -.5, -1), spine=(-6, 4, 0))
    yield 'idle', lambda: loop(idle('40_10', 60, 108, up, still=.42))
    yield 'walk', lambda: s.clip(*ride(up, 33, two=1., rock=.8, arm=.5), True, extras={'stride': 1.34}, speed=1.2, wind=.3)
    yield 'run', lambda: s.clip(*ride(low, 19, rock=1.5, bob=.045, lean=11, phase=-.6, arm=.5), True, extras={'stride': 2.85}, speed=4.2, wind=.2)
    def attack():
        wind = dict(low, hips=(0, .02, -.02), turn=(-20, 0, 2), spine=(-20, -4, 2), grip=(-.37, .5, -.2), aim=(-4, -5), clavR=(8, -14), poleR=(-.8, .3, -1)); hit = dict(low, hips=(0, .02, .04), turn=(8, 8, -3), spine=(14, 16, -4), head=(-6, -6, 0), grip=(-.27, .42, .5), aim=(-2, -11), clavR=(4, 16)); return once(play([(0, low), (.2, wind), (.35, hit), (.46, dict(hit, grip=(-.27, .41, .53))), (.75, dict(low, grip=(-.35, .4, -.05))), (1.05, low)], 1.05))
    yield 'attack', attack
    def hurt(): q = dict(low, hips=(-.0, .01, -.03), turn=(-6, -10, 6), spine=(-18, -17, 9), head=(-12, -14, 8), grip=(-.36, .42, -.06), aim=(-8, 20), left=(.12, .34, .28), clavL=(8, -6)); return once(play([(0, low), (.1, q), (.21, dict(q, spine=(-8, 8, 5), head=(-6, 12, 4))), (.35, low)], .35))
    yield 'hurt', hurt
    yield 'die', lambda: once(fall(low, dict(low, hips=(-.02, .02, -.04), turn=(-10, -14, 10), spine=(-16, -20, 14), head=(-10, -18, 12), grip=(-.42, .46, .0), aim=(-14, 26), left=(.2, .4, .2), clavL=(8, -6)), a=38, b=62, speed=.95, yaw=-62, side=-1, seconds=1.1, k=15), wind=.12, settle=9)
    def cheer(): hi = dict(up, hips=(0, .05, .0), turn=(0, 0, 0), spine=(-4, -8, 0), head=(-4, -12, 0), grip=(-.32, .92, .08), aim=(-6, 84), clavR=(18, 0), poleR=(-1, -.1, -.1)); lo = dict(hi, hips=(0, .0, 0), grip=(-.35, .62, .14), spine=(-2, 2, 0), head=(-2, -2, 0), clavR=(6, 0)); return once(play([(0, up), (.3, lo), (.52, hi), (.76, lo), (.98, hi), (1.6, up)], 1.6))
    yield 'cheer', cheer
def jinete(): yield from rider('jinete')
def caudillo(): yield from rider('caudillo')

# ---- townspeople
def hands_at(g, right=None, left=None, sway=1., poleR=(-.8, -.7, -.3), poleL=(.8, -.7, -.3)):
    """Free hands led to points of the chest while the legs walk."""
    G, hips = g['G'], g['hips']; F = len(G); P = s.fk(G, hips); t = np.arange(F) / F * 2 * np.pi
    for f in range(F):
        ch = G[f, ID['chest']]; c0 = P[f, ID['chest']]; r0 = s.J[ID['chest']]
        for S, p, pole in (('R', right, poleR), ('L', left, poleL)):
            if p is not None: s.free(G, f, P[f], S, c0 + ch @ (np.array(p) - r0) + sway * np.array([0, .006 * np.sin(2 * t[f] - .6), .006 * np.sin(t[f])]), ch @ np.array(pole))
    return G, hips
def swing(g, k=1., out=0.):
    """Natural arms: the swing of the capture, damped by k and opened by `out` degrees to clear the clothes."""
    G, hips = g['G'], g['hips']; lift_head(G)
    for S, q in (('L', 1), ('R', -1)):
        for b in ('arm', 'fore', 'hand'):
            i = ID[b + S]; rel = np.swapaxes(G[:, ID['chest']], 1, 2) @ G[:, i]; m = _c(quat(rel)).mean(0); G[:, i] = G[:, ID['chest']] @ rz(np.radians(q * out * (1 if b == 'arm' else .5))) @ blend(np.tile(mat(m), (len(G), 1, 1)), rel, np.full(len(G), k))
    return G, hips
STAND = dict(grip=(-.25, .85, .06), left=(.25, .85, .06), poleL=(.8, -.4, -.7), poleR=(-.8, -.4, -.7), footR=(-.11, -.04, -18, 0, 0), footL=(.11, .05, 14, 0, 0))
def civil(cap, a, F, chan, wcap, n, stride, arms, calm=.95, still=.6):
    yield 'idle', lambda: loop(idle(cap, a, F, chan, still=still))
    def walk(): g = s.gait(take(wcap), n, stride, calm=calm); return loop(arms(g), g, wind=.3)
    yield 'walk', walk
def vecino(): yield from civil('40_11', 60, 108, dict(STAND, left=(.17, .98, .13), poleL=(1, -.3, -.6), grip=(-.27, .87, .05)), '08_01', 34, 1.28, lambda g: swing(g, .85, 5))
def paisano(): yield from civil('137_28', 160, 108, dict(STAND, grip=(-.27, .86, .08), left=(.27, .86, .08)), '07_02', 36, 1.14, lambda g: swing(g, .8, 6), still=.42)
def cura(): yield from civil('113_21', 30, 108, dict(STAND, grip=(-.035, 1.02, .235), left=(.035, 1.0, .24), poleL=(1, -.4, -.3), poleR=(-1, -.4, -.3), footR=(-.09, -.02, -14, 0, 0), footL=(.09, .03, 12, 0, 0)), '35_01', 36, .94, lambda g: (lift_head(g['G'], 2), hands_at(g, (-.035, 1.02, .235), (.035, 1.0, .24)))[1], still=.45)
def mujer(): BASKET = dict(STAND, grip=(-.36, .79, .06), aim=(0, 0), left=(.2, .9, .12), poleR=(-.8, .1, -.6), footR=(-.08, -.02, -10, 0, 0), footL=(.08, .03, 10, 0, 0)); yield from civil('111_28', 160, 108, BASKET, '07_02', 32, .96, lambda g: carry(swing(g, .8, 5) and g, (-.37, .8, .05), (0, 0), sway=1.5, pole=(-.8, .1, -.6)), still=.5)

if __name__ == '__main__':
    for n, make in (globals()[NAME]() if not ONLY or '_' not in ONLY[0] else [('die', lambda: raw(ONLY[0], *map(int, ONLY[1:])))]):
        if ONLY and '_' not in ONLY[0] and n not in ONLY: continue
        c = make()
        if 'hacha' in s.names: c.setdefault('hide', ['zapapico' if n == 'chop' else 'hacha'])
        np.savez(f'{W}/{NAME}.{n}.clip.npz', rot=c['rot'], meta=json.dumps(dict(move=list(c['move']), extras=c['extras'], hide=c.get('hide', []))), **{f'move{k}': v for k, v in c['move'].items()}); print(NAME, n, len(c['rot']), c['extras'], flush=True)
