"""Clips of the hen and the ñandú. python animal_ave_mov.py <gallina|nandu> <work dir> <output dir>"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animal_mov import *


def aim(c, beak, pitch, yaw=0., roll=0.):
    """Takes the tip of the beak to (y, z), in world space, with a given head pitch. The neck keeps an S: its base leans forward and its top goes back."""
    N = [b for b in c.names if b.startswith('cuello')]; r = np.array([c.rest[c.i(b)] for b in N + ['cabeza']])[:, 1:]; seg = np.diff(r, axis=0); u = np.linspace(.5, -.5, len(N)); g = lambda x: np.broadcast_to(np.asarray(x, float), (c.n,)); pitch, yaw = g(pitch), g(yaw)
    tw = lambda v, a: np.stack([v[0] * np.cos(a) - v[1] * np.sin(a), v[0] * np.sin(a) + v[1] * np.cos(a)], -1); chain = lambda d: sum(tw(s, d * k) for s, k in zip(seg, u)); size = lambda d: np.linalg.norm(chain(d), axis=-1)
    base = c.world(N[0])[1][:, 1:]; w = np.stack([g(beak[0]), g(beak[1])], 1) - tw(TIP[1:] - r[-1], pitch) - base; goal = np.linalg.norm(w, axis=1); D = np.linspace(-1, 1.5, 251); lo = np.full(c.n, D[size(D).argmax()]); hi = lo + 2.9
    for _ in range(30): m = (lo + hi) / 2; far = size(m) > goal; lo, hi = np.where(far, m, lo), np.where(far, hi, m)
    d = (lo + hi) / 2; q = chain(d); e = abs(size(d) - goal); c.miss = max(c.miss, float(e.max())); th = np.arctan2(w[:, 1], w[:, 0]) - np.arctan2(q[:, 1], q[:, 0]); th = (th + np.pi) % TAU - np.pi
    for i, b in enumerate(N): c.face(b, rot(1, yaw * (i + 1) / (len(N) + 1)) @ rot(0, th + d * u[i]))
    c.face('cabeza', rot(1, yaw) @ rot(0, pitch) @ rot(2, g(roll)))


def feet(c, F, load=.0):
    """F[side]: height, z offset, pitch, x offset of a foot."""
    for s, m in S_.items(): y, z, a, x = (np.broadcast_to(np.asarray(v, float), (c.n,)) for v in F.get(s, (0, 0, 0, 0))); t = TOE * [m, 1, 1]; c.leg([b.format(s) for b in HIND], t, t + np.stack([x * m, y, z], 1), a, a * .8, front=False)


def saccade(t, L, keys, w=.07):
    """Holds a value and jumps to the next one, as birds look around. keys: (instant, value)."""
    o = np.full(len(t), float(keys[-1][1])); prev = keys[-1][1]
    for a, v in keys: o += (v - prev) * smooth((t - a) / w); prev = v
    return o


def walk(J):
    F, S, D, up, zc = (16, .25, 10 / 16, .032, .052) if HEN else (30, 1.10, 18 / 30, .13, .118); c = Clip(J, F / 30); c.stride = S; p, dt = c.p, 1 / 30; v = S; k = 1 if HEN else 3.2
    c.move('cuerpo', x=.006 * k * wave(p, .32), y=(-.014 if HEN else -.045) + .004 * k * wave(p, .32, 2)); c.turn('cuerpo', x=(.03 if HEN else 0) + .025 * wave(p, .1, 2), z=.045 * wave(p, .32), y=.05 * wave(p, 0))
    # the head waits still over the ground and then jumps forward, twice per cycle
    q = np.mod(p * 2 + .15, 1); hold = .62; amp = S / 2 * (.62 if HEN else .22); z = np.where(q < hold, .5 * hold - q, -.5 * hold + hold * smooth((q - hold) / (1 - hold))) * amp
    aim(c, (TIP[1] + ((-.030 + .005 * wave(q, .8)) if HEN else (-.10 + .012 * wave(p, .3, 2))), TIP[2] + (-.004 if HEN else .02) + z), .05, yaw=.02 * wave(p, 0)); c.turn('cola1', x=.06 * lag(wave(p, .1, 2), dt, 4.), y=.08 * lag(wave(p, .3), dt, 3.)); [c.turn('ala' + s, z=m * .03 * lag(wave(p, .1, 2), dt, 4.)) for s, m in S_.items()]
    G = {}
    for s, ph in (('_i', 0), ('_d', .5)): y, z_, a, l, _ = step(p - ph, D, S, zc, up, .95, peak=.42); G[s] = (y, z_ - TOE[2], a, -TOE[0] * (.30 if HEN else .35))
    feet(c, G); return c


def hen_idle(J):
    c = Clip(J, 3.6); t, p, L = c.t, c.p, c.L; br = wave(p, .1, 3); sh = bump(t, 2.55, 2.65, 2.95, 3.1); c.move('cuerpo', y=-.004 + .0012 * br); c.turn('cuerpo', x=.02 * sh, z=.05 * sh * np.sin(TAU * 10 * t))
    yaw = saccade(t, L, [(.35, .5), (.8, .75), (1.25, -.2), (1.7, -.7), (2.3, 0.), (3.2, .15)]); roll = saccade(t, L, [(.8, .3), (1.25, 0), (1.9, -.35), (2.3, 0)]); y = saccade(t, L, [(.35, .006), (1.25, -.010), (1.7, .004), (2.45, -.022), (3.2, 0)])
    aim(c, (TIP[1] + y, TIP[2] - .016 + .3 * y), .04, yaw, roll); c.turn('cola1', x=.05 * br * .3, y=.22 * sh * np.sin(TAU * 10 * t + 1)); [c.turn('ala' + s, z=m * (.22 * sh + .01 * br)) for s, m in S_.items()]; feet(c, {}); return c


def hen_graze(J):
    # scratches the soil twice, steps back, pecks fast, looks up
    c = Clip(J, 4.0); t, L = c.t, 4.; s1 = [np.clip((t - a) / .34, 0, 1) for a in (.2, .56)]; fz = sum(np.interp(q, [0, .12, .35, .7, .9, 1], [0, 0, .042, -.028, 0, 0]) for q in s1); fy = sum(np.interp(q, [0, .12, .35, .5, .7, .8, .9, 1], [0, .012, .032, .009, .010, .024, .012, 0]) for q in s1); fa = sum(.5 * np.sin(np.pi * q) for q in s1); on = bump(t, .05, .22, .82, 1.0)
    low = bump(t, 1.05, 1.3, 3.05, 3.25); hits = (1.42, 1.72, 1.96, 2.38, 2.62, 2.9); hit_ = sum(np.interp(t, [h - .10, h, h + .034, h + .14], [0, 1, 1, 0]) for h in hits); hit_ = np.clip(hit_, 0, 1); side = saccade(t, L, [(1.2, .22), (1.84, -.12), (2.2, -.38), (2.76, .1), (3.2, .55), (3.6, 0)])
    c.move('cuerpo', y=-.006 - .030 * low, x=-.018 * on, z=-.022 * low); c.turn('cuerpo', x=.05 + .10 * on + (.72 + .07 * hit_) * low, z=-.06 * on)
    y = TIP[1] + (.0 - TIP[1] + .045) * low - .042 * hit_ * low - .02 * on; z = TIP[2] - .006 + (.012 + .010 * hit_) * low; aim(c, (y, z), .04 + (.75 + .25 * hit_) * low + .1 * on, side, .2 * bump(t, 3.3, 3.37, 3.55, 3.62)); c.turn('cola1', x=-.38 * low + .05 * hit_)
    [c.turn('ala' + s, z=m * .05 * on) for s, m in S_.items()]; feet(c, {'_i': (fy, fz, fa, 0)}); return c


def rhea_idle(J):
    c = Clip(J, 4.6); t, p, L = c.t, c.p, c.L; br = wave(p, .1, 2); w = loop(t, L, [0, 1.4, 1.9, 3.4, 3.9], [0, 0, 1, 1, 0]); sh = bump(t, 3.0, 3.1, 3.5, 3.7); c.move('cuerpo', x=.020 * w, y=-.012 + .004 * br); c.turn('cuerpo', z=.03 * w + .02 * sh * np.sin(TAU * 7 * t), x=.004 * br)
    yaw = saccade(t, L, [(.4, .55), (1.2, .85), (2.0, -.15), (2.6, -.75), (3.9, 0)], .16); y = saccade(t, L, [(.4, .02), (2.0, -.05), (2.6, .02), (3.9, 0)], .3); aim(c, (TIP[1] - .10 + y + .004 * br, TIP[2] - .015), .04, yaw, saccade(t, L, [(1.2, .15), (2.0, 0)], .16))
    c.turn('cola1', x=.02 * br, y=.10 * sh * np.sin(TAU * 7 * t + 1)); [c.turn('ala' + s, z=m * (.10 * sh + .015 * br)) for s, m in S_.items()]; feet(c, {}); return c


def rhea_graze(J):
    # plucks grass with the neck hanging, takes two steps, lifts the head to watch
    c = Clip(J, 6.0); t, L = c.t, 6.; f = lambda a, b, z: (lambda q, r: (.07 * (np.sin(np.pi * q) + np.sin(np.pi * r)), z * (smooth(q) - smooth(r)), .7 * (np.sin(np.pi * q) + np.sin(np.pi * r)), 0))(np.clip((t - a) / .5, 0, 1), np.clip((t - b) / .5, 0, 1)); G = {'_i': f(.5, 4.5, .20), '_d': f(1.9, 5.2, .16)}; fw = (G['_i'][1] + G['_d'][1]) / 2
    up = bump(t, 3.3, 3.75, 4.7, 5.25); low = 1 - up; hit_ = np.clip(sum(np.interp(t, [h - .16, h, h + .07, h + .26], [0, 1, 1, 0]) for h in (.35, .95, 1.5, 2.2, 2.75, 5.65)), 0, 1); yaw = loop(t, L, [0, 1.0, 1.9, 2.8, 5.5], [.05, .22, -.12, -.26, 0]) * low + up * (.6 * smooth((t - 3.8) / .16) - 1.1 * smooth((t - 4.3) / .16))
    c.move('cuerpo', y=-.02 - .105 * low, z=fw - .05 * low, x=.02 * np.sin(np.pi * np.clip((t - 1.9) / .5, 0, 1)) - .02 * np.sin(np.pi * np.clip((t - .5) / .5, 0, 1))); c.turn('cuerpo', x=(.56 + .05 * hit_) * low)
    y = (TIP[1] - .09) * up + (.115 - .10 * hit_) * low; y = y + .10 * np.sin(np.pi * up) * 0; z = TIP[2] + fw - .02 + (-.07 + .05 * hit_) * low + .22 * np.sin(np.pi * up); aim(c, (y, z), .04 + (.95 + .12 * hit_) * low, yaw); c.turn('cola1', x=-.12 * low); feet(c, G); return c


if __name__ == '__main__':
    name, work, out = sys.argv[1:4]; HEN = name == 'gallina'; TOE = V(.042, 0, .062) if HEN else V(.088, 0, .148); TIP = V(0, .362, .172) if HEN else V(0, 1.396, .505); J = figure(work, name)['joints']
    save(work, out, name, dict(idle=hen_idle(J), walk=walk(J), graze=hen_graze(J)) if HEN else dict(idle=rhea_idle(J), walk=walk(J), graze=rhea_graze(J)))
