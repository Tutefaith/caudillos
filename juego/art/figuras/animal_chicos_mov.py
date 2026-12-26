"""Clips of the sheep and the dog. python animal_chicos_mov.py <oveja|perro> <work dir> <output dir>"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animal_mov import *


def twitch(c, a, b, k=.6):
    """Ear flicks at the given instants, left and right."""
    for s, m, ts in (('_i', 1, a), ('_d', -1, b)): c.turn('oreja' + s, z=m * k * sum(bump(c.t, t, t + .06, t + .09, t + .2) for t in ts))


# ---------------------------------------------------------------- sheep
TS = V(.062, 0, .270), V(.064, 0, -.230); MS = V(0, .515, .615)


def sheep_walk(J):
    c = gait(J, 24 / 30, .62, (0, .5, .75, .25), (15 / 24, 15 / 24), (.034, .030), (.85, .75), .9, (.285, -.245), .17, TS); p, d = c.p, 1 / 30; c.move('cuerpo', x=.007 * wave(p, .32), y=-.018 + .007 * wave(p, .06, 2)); c.turn('cuerpo', x=.018 * wave(p, 0, 2), z=.03 * wave(p, .32)); c.turn('pelvis', y=.05 * wave(p, .27), z=.05 * wave(p, .55)); c.turn('pecho', y=-.04 * wave(p, .02))
    nod = .07 * wave(p, .12, 2); neck(c, .12 + nod, -.05 - .7 * nod, yaw=.03 * wave(p, .1)); hair(c, .15 * lag(wave(p, .1, 2), d, 3.), .3 * lag(wave(p, .27), d, 2.)); [c.turn('oreja' + s, z=-m * .12 * wave(p, .3, 2)) for s, m in S_.items()]; legs(c, .2, .95); return c


def sheep_idle(J):
    c = Clip(J, 3.6, TS); t, p, L = c.t, c.p, c.L; c.move('cuerpo', y=-.006 + .0025 * wave(p, .1, 3)); c.turn('pelvis', z=.05 * loop(t, L, [0, 1.4, 1.8, 2.8, 3.2], [0, 0, 1, 1, 0])); look = loop(t, L, [0, .5, .75, 1.7, 1.95, 2.9, 3.15], [0, 0, .55, .5, -.35, -.35, 0]); up = loop(t, L, [0, .5, .75, 2.9, 3.2], [0, 0, -.12, -.10, 0]); neck(c, .06 + up, -.02 - .4 * up, yaw=look, roll=.08 * look)
    ch = np.sin(TAU * 7 * p); c.turn('mandibula', x=.06 + .06 * ch, y=.12 * np.sin(TAU * 7 * p + 1.2)); twitch(c, (.3, 2.0, 2.2), (1.2, 3.0)); c.turn('cola1', z=.5 * bump(t, 2.2, 2.3, 2.7, 2.9) * np.sin(TAU * 5 * t)); plant(c); return c


def sheep_graze(J):
    c = Clip(J, 4.8, TS); t, L = c.t, 4.8
    def foot(a, b, z, h=.028, w=.36): q, r = np.clip((t - a) / w, 0, 1), np.clip((t - b) / w, 0, 1); up = lambda u: np.sin(np.pi * u) ** 1.2; return dict(z=z * (smooth(q) - smooth(r)), y=h * (up(q) + up(r)), pitch=.7 * (np.sin(np.pi * np.clip(q * 1.25, 0, 1)) + np.sin(np.pi * np.clip(r * 1.25, 0, 1))), fold=.7 * (np.sin(np.pi * q) + np.sin(np.pi * r)))
    F = {'f_i': foot(.4, 2.9, .09), 'h_d': foot(.8, 3.3, .07), 'f_d': foot(1.25, 3.7, .08), 'h_i': foot(1.65, 4.15, .07)}; F['f_d']['z'] = F['f_d']['z'] - .045; F['f_i']['z'] = F['f_i']['z'] + .02; fw = sum(f['z'] for f in F.values()) / 4 + .012; c.move('cuerpo', y=-.022, z=fw); c.turn('cuerpo', x=.08); c.turn('pecho', x=.10)
    for s in S_: c.turn('escapula' + s, x=-.10 - .8 * (F['f' + s]['z'] - fw))
    k = TAU * t / .6; nib = np.maximum(0, np.sin(k)); reach(c, .022 + .022 * nib, .45 - .14 * nib, yaw=loop(t, L, [0, .9, 2.0, 3.1, 4.1], [.05, .28, -.05, -.30, -.1]), muzzle=MS); c.turn('mandibula', x=.08 + .08 * np.sin(k * 2)); twitch(c, (1.0, 3.2), (2.2, 2.4, 4.0)); c.turn('cola1', z=.5 * bump(t, 1.2, 1.3, 1.9, 2.1) * np.sin(TAU * 5 * t)); plant(c, F); return c


# ---------------------------------------------------------------- dog
TD = V(.052, 0, .243), V(.052, 0, -.207)


def tail(c, xs, wag): [c.turn(f'cola{i + 1}', x=x, y=wag * (.4 + .3 * i)) for i, x in enumerate(xs)]


def dog_walk(J):
    # brisk walk, lateral sequence, close to an amble
    c = gait(J, 20 / 30, .74, (0, .5, .8, .3), (12 / 20, 12 / 20), (.045, .04), (1.0, .9), 1.0, (.246, -.245), .27, TD); p, d = c.p, 1 / 30; c.move('cuerpo', x=.004 * wave(p, .32), y=-.030 + .006 * wave(p, .06, 2)); c.turn('cuerpo', x=.018 * wave(p, 0, 2), z=.025 * wave(p, .32)); c.turn('pelvis', y=.08 * wave(p, .27), z=.05 * wave(p, .55), x=-.05); c.turn('pecho', y=-.06 * wave(p, .02))
    nod = .06 * wave(p, .12, 2); neck(c, .38 + nod, -.30 - .7 * nod, yaw=.04 * wave(p, .1)); tail(c, (.95, .30, .35), .30 * wave(p, .35)); [c.turn('oreja' + s, x=-.15 + .12 * lag(wave(p, .1, 2), d, 5)) for s in S_]; c.turn('mandibula', x=.16 + .03 * wave(p, 0, 2)); legs(c, .2, .85); return c


def dog_idle(J):
    # sitting, panting, looking around
    c = Clip(J, 4.0, TD); t, p, L = c.t, c.p, 4.; pant = np.sin(TAU * 10 * p) * (1 - bump(t, 1.5, 1.65, 2.6, 2.8)); br = np.sin(TAU * 2 * p); c.turn('cuerpo', x=-.58 + .006 * br); c.move('cuerpo', y=-.145, z=-.02); c.turn('pelvis', x=-.42); c.turn('pecho', x=-.02 + .012 * br + .008 * pant)
    look = loop(t, L, [0, .35, .55, 1.4, 1.6, 2.7, 2.95, 3.6], [0, 0, -.55, -.5, .65, .6, .05, 0]); al = bump(t, 1.5, 1.65, 2.6, 2.8); neck(c, .30 - .10 * al + .02 * br, .46 + .05 * al + .015 * pant, yaw=look, roll=.16 * bump(t, 1.9, 2.05, 2.4, 2.6)); c.turn('mandibula', x=.26 * (1 - al) + .06 * pant)
    for s in S_: c.turn('oreja' + s, x=.25 * al)
    twitch(c, (1.1, 3.3), (.8,), .5); tail(c, (1.02, .22, .10), .32 * np.sin(TAU * 6 * p) * bump(t, 2.7, 2.9, 3.6, 3.9) + .25)
    w = {'f' + s: dict(z=-.03) for s in S_} | {'h' + s: dict(z=.115, x=m * .035) for s, m in S_.items()}; plant(c, w, load=.05); return c


if __name__ == '__main__':
    name, work, out = sys.argv[1:4]; J = figure(work, name)['joints']; save(work, out, name, {f.__name__.split('_')[1]: f(J) for f in ((sheep_idle, sheep_walk, sheep_graze) if name == 'oveja' else (dog_idle, dog_walk))})
