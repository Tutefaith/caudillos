"""Clips of the cow and the ox. python animal_vaca_mov.py <vaca|buey> <work dir> <output dir>"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animal_mov import *

TOES = V(.125, 0, .569), V(.135, 0, -.511); MUZZLE = V(0, .87, 1.325)


def ears(c, keys):
    for s, m in S_.items(): c.turn('oreja' + s, z=m * loop(c.t, c.L, *keys[m > 0]), y=-m * .5 * loop(c.t, c.L, *keys[m > 0]))


def walk(J, ox):
    F = 44 if ox else 40; c = gait(J, F / 30, 1.12, (0, .5, .75, .25), (.675, .675) if not ox else (30 / 44, 30 / 44), (.055, .05), (.8, .7), .85, (.59, -.53), .17, TOES); p, d = c.p, 1 / 30
    c.move('cuerpo', x=.016 * wave(p, .32), y=-.032 + .009 * wave(p, .06, 2)); c.turn('cuerpo', x=.010 * wave(p, 0, 2), z=.022 * wave(p, .32), y=.015 * wave(p, 0)); c.turn('pelvis', x=.012 * wave(p, .33, 2), y=.045 * wave(p, .27), z=.06 * wave(p, .55)); c.turn('pecho', y=-.04 * wave(p, .02), z=-.03 * wave(p, .3))
    c.move('panza', x=.022 * lag(wave(p, .32), d, 1.3), y=.006 * lag(wave(p, .06, 2), d, 2.)); nod = .06 * wave(p, .12, 2) * (.8 if ox else 1); neck(c, (.16 if ox else .10) + nod, .06 - .6 * nod, yaw=.03 * wave(p, .1), roll=.03 * wave(p, .3))
    hair(c, .06 + .05 * wave(p, .2, 2), .20 * lag(wave(p, .27), d, 1.1)); ears(c, (([0], [-.12]), ([0], [-.12]))); c.turn('mandibula', x=.02); legs(c, .22, .95); return c


def idle(J, ox):
    c = Clip(J, 4.6 if ox else 4.4, TOES); t, p, L = c.t, c.p, c.L; br = wave(p, .1, 2); w = loop(t, L, [0, 1.2, 1.7, 3.2, 3.7], [0, 0, 1, 1, 0]); c.move('cuerpo', x=.022 * w, y=-.008 + .003 * br); c.turn('pelvis', z=-.045 * w); c.move('panza', y=-.008 * br); c.turn('cuerpo', x=.003 * br)
    chew = np.sin(TAU * round(L * 1.15) * p); look = loop(t, L, [0, .9, 1.5, 2.6, 3.2], [0, 0, .34, .30, -.05]) * (.6 if ox else 1); neck(c, (.14 if ox else .06) + .03 * loop(t, L, [0, 1, 2, 3], [0, 1, -1, .5]), .05 + .015 * chew, yaw=look, roll=.03 * w)
    c.turn('mandibula', x=.05 + .05 * chew, y=.10 * np.sin(TAU * round(L * 1.15) * p + 1.2)); switch(c, [0, .5, .9, 1.35, 1.8, 2.25, 2.7, 3.6], [0, 0, .75, -.7, .5, -.2, 0, 0], (.3, .5, .6, .6)); ears(c, (([0, .8, .9, 1.0, 1.1, 2.9, 3.0, 3.15], [0, 0, .6, .1, 0, 0, .5, 0]), ([0, 2.0, 2.1, 2.2, 2.3, 2.4], [0, 0, .6, 0, .5, 0])))
    plant(c); return c


def graze(J, ox=False):
    c = Clip(J, 6.0, TOES); t = c.t; L = 6.
    def foot(a, b, z, h=.045, w=.6): q, r = np.clip((t - a) / w, 0, 1), np.clip((t - b) / w, 0, 1); up = lambda u: np.sin(np.pi * u) ** 1.2; return dict(z=z * (smooth(q) - smooth(r)), y=h * (up(q) + up(r)), pitch=.6 * (np.sin(np.pi * np.clip(q * 1.25, 0, 1)) + np.sin(np.pi * np.clip(r * 1.25, 0, 1))), fold=.6 * (np.sin(np.pi * q) + np.sin(np.pi * r)))
    F = {'f_i': foot(.6, 3.7, .17), 'h_d': foot(1.2, 4.25, .13), 'f_d': foot(1.8, 4.8, .15), 'h_i': foot(2.4, 5.3, .13)}; F['f_d']['z'] = F['f_d']['z'] - .10; F['f_i']['z'] = F['f_i']['z'] + .03
    fw = sum(f['z'] for f in F.values()) / 4 + .015; c.move('cuerpo', y=-.03, z=fw, x=-.012 * (F['f_i']['fold'] - F['f_d']['fold'] + F['h_i']['fold'] - F['h_d']['fold'])); c.turn('cuerpo', x=.05); c.turn('pecho', x=.08)
    for s in S_: c.turn('escapula' + s, x=-.08 - .5 * (F['f' + s]['z'] - fw))
    k = TAU * t; tear = np.maximum(0, np.sin(k)) ** 2; reach(c, .045 + .05 * tear, .52 - .22 * tear, yaw=loop(t, L, [0, 1.3, 2.6, 3.8, 5.0], [.04, .22, -.05, -.24, -.08]), muzzle=MUZZLE); c.turn('mandibula', x=.06 + .08 * np.sin(k * 2), y=.06 * np.sin(k * 2 + 1))
    switch(c, [0, .8, 1.2, 1.65, 2.1, 2.5, 3.6, 4.0, 4.4, 4.9], [0, 0, .7, -.7, .4, 0, 0, -.7, .5, 0], (.3, .5, .6, .6)); ears(c, (([0, 2.8, 2.9, 3.0, 3.1], [0, 0, .6, .1, 0]), ([0, 1.4, 1.5, 1.65, 4.6, 4.7, 4.85], [0, 0, .6, 0, 0, .6, 0]))); c.move('panza', y=-.004 * np.sin(k)); plant(c, F); return c


def lie(J, ox=False):
    # resting on the brisket with the hind legs out to one side, chewing the cud; it is a loop
    c = Clip(J, 4.8, TOES); t, p, L = c.t, c.p, c.L; br = wave(p, .1, 2); c.move('cuerpo', y=-.53 + .004 * br, x=-.03); c.turn('cuerpo', z=-.13, x=-.01); c.turn('pelvis', z=-.10, x=.03); c.turn('pecho', z=.09, x=-.04); c.move('panza', y=.07 - .010 * br, x=.03)
    f = lambda s, a: [c.turn(b + s, x=x) for b, x in zip(('escapula', 'humero', 'radio', 'cana', 'cuartilla', 'casco'), a)]; f('_i', (.25, .55, -2.25, 2.75, .35, .2)); f('_d', (.25, .50, -2.15, 2.65, .40, .2)); c.turn('humero_i', z=.12); c.turn('humero_d', z=-.05)
    g = lambda s, a: [c.turn(b + s, x=x) for b, x in zip(('femur', 'tibia', 'tarso', 'cuartillat', 'cascot'), a)]; g('_i', (-.95, 1.25, -1.75, .25, .1)); g('_d', (-.75, 1.0, -1.75, .3, .1)); c.turn('femur_i', z=.72, y=.25); c.turn('femur_d', z=.30)
    chew = TAU * 5 * p; swallow = bump(t, 3.2, 3.5, 3.7, 4.1); neck(c, -.05 - .05 * swallow + .012 * br, .10 + .12 * swallow, yaw=loop(t, L, [0, 1.2, 2.0, 3.2, 4.0], [.10, .12, .34, .30, .08]), roll=.02 * wave(p, .2)); c.turn('mandibula', x=(.06 + .06 * np.sin(chew)) * (1 - swallow), y=.13 * np.sin(chew + 1.2) * (1 - swallow))
    hair(c, (.2, .5, 6.2, .8), .0); switch(c, [0, 2.2, 2.5, 2.9, 3.3], [.2, .2, .7, .1, .2], (.1, .3, .5, .6)); ears(c, (([0, .7, .8, .9, 1.0, 2.6, 2.7, 2.85], [0, 0, .6, .1, 0, 0, .5, 0]), ([0, 1.8, 1.9, 2.0, 2.1, 4.0, 4.1, 4.2], [0, 0, .6, 0, 0, 0, .5, 0])))
    low = ground(c, FIG['meshes'][0], np.ones(c.n)); c.move('cuerpo', y=low.mean()); return c


if __name__ == '__main__':
    name, work, out = sys.argv[1:4]; FIG = figure(work, name); J = FIG['joints']; save(work, out, name, {f.__name__: f(J, name == 'buey') for f in ((idle, walk) if name == 'buey' else (idle, walk, graze, lie))})
