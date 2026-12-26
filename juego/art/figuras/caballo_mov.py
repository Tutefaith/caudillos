"""Clips of the horse. python caballo_mov.py <work dir> <output dir>, after caballo.py. Gaits measured on Muybridge's plates (public domain)."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animal_mov import *

TOES = V(.115, 0, .497), V(.12, 0, -.472)
MUZZLE = V(0, 1.24, 1.19)


def walk(J):
    # lateral sequence: hind left, fore left, hind right, fore right, a quarter of the stride apart
    c = gait(J, 32 / 30, 1.34, (0, .5, .75, .25), (19 / 32, 20 / 32), (.075, .065), (1.05, .85), .95, (.522, -.485), .17, TOES); p, d = c.p, 1 / 30
    c.move('cuerpo', x=.014 * wave(p, .30), y=-.028 + .010 * wave(p, .06, 2), z=.008 * wave(p, .2, 2)); c.turn('cuerpo', x=.016 * wave(p, .0, 2), y=.022 * wave(p, .02), z=.018 * wave(p, .32))
    c.turn('pelvis', x=.022 * wave(p, .33, 2), y=.055 * wave(p, .27), z=.05 * wave(p, .55)); c.turn('pecho', x=-.012 * wave(p, .05, 2), y=-.045 * wave(p, .02), z=-.02 * wave(p, .3))
    nod = .055 * wave(p, .10, 2); neck(c, .30 + nod, -.16 - .5 * nod + .035 * wave(p, .2, 2), yaw=.03 * wave(p, .1), roll=.02 * wave(p, .3))
    hair(c, .0 + .07 * lag(wave(p, .2, 2), d, 1.6), .16 * lag(wave(p, .27), d, 1.4), .05 * lag(wave(p, .1, 2), d, 2.2), .004 * lag(wave(p, .1, 2), d, 2.5)); c.turn('cola1', z=.05 * wave(p, .4))
    for s, m in S_.items(): c.turn('oreja' + s, x=.10 * wave(p, .15, 2), z=m * .05)
    legs(c); return c


def run(J):
    # left lead gallop: hind right, hind left, fore right, fore left, suspension with the legs gathered
    c = gait(J, .6, 2.85, (0, 15 / 18, 12 / 18, 10 / 18), (5 / 18, 5 / 18), (.27, .22), (1.75, 1.25), 1.75, (.50, -.42), .24, TOES, fling=1.25, soft=1.05); p, d = c.p, 1 / 30
    c.move('cuerpo', y=-.045 + .042 * wave(p, .38), z=.03 * wave(p, .75)); c.turn('cuerpo', x=.02 + .085 * wave(p, .06), z=.018 * wave(p, .2), y=.02)
    c.turn('pelvis', x=-.03 - .15 * wave(p, .52)); c.turn('pecho', x=-.05 * wave(p, .60) + .01)
    nod = .10 * wave(p, .10) + .02 * wave(p, .2, 2); neck(c, .46 + nod, -.40 - .75 * nod, yaw=.02); up = wave(p, .38)
    hair(c, tuple(b + g * np.roll(lag(up, d, 2.0, .3)[:-1], k)[np.arange(c.n) % (c.n - 1)] for b, g, k in ((3.0, .25, 0), (.8, .35, 1), (-.9, .6, 2), (-3.4, 1.4, 3))), .10 * lag(wave(p, .2), d, 1.8), .42 + .22 * lag(-up, d, 2.6, .3), .028 + .022 * lag(-up, d, 2.8, .3))
    for s, m in S_.items(): c.turn('oreja' + s, x=-.38 + .06 * wave(p, .3), z=-m * .06)
    c.turn('mandibula', x=.07); legs(c, .42, .86); return c


def idle(J):
    c = Clip(J, 4.0, TOES); t = c.t; p = c.p; rest = bump(t, .5, .95, 2.75, 3.2)  # the left hind leg rests on its toe
    br = .5 + .5 * np.cos(TAU * 2 * p); c.move('cuerpo', x=-.022 * rest, y=-.006 - .008 * rest + .004 * br); c.turn('cuerpo', x=.004 * br, z=.008 * rest); c.turn('pelvis', z=.06 * rest, y=-.02 * rest)
    look = loop(t, 4, [0, .8, 1.3, 2.2, 2.7, 3.4], [0, .0, .42, .40, -.16, -.10]); dip = loop(t, 4, [0, 1.0, 1.4, 2.3, 2.7, 3.0, 3.3], [0, .02, -.10, -.08, .10, .04, .05])
    neck(c, .10 + dip + .02 * br, -.02 - .4 * dip + .03 * wave(p, .1, 3) * .5, yaw=look, roll=.04 * loop(t, 4, [0, 1.5, 2.2, 3], [0, 1, .6, -1])); c.turn('pecho', x=.006 * br, y=.02 * look)
    sw = loop(t, 4, [0, .3, .62, .95, 1.3, 1.65, 2.2, 3.1, 3.5, 3.8], [0, 0, .75, -.6, .3, -.08, 0, 0, .28, -.12]); hair(c, -.06, .0, .02 * br); [c.turn(f'cola{i}', z=k * np.interp((t - .06 * i) % 4, t, sw)) for i, k in ((1, .35), (2, .5), (3, .55), (4, .5))]
    c.turn('oreja_i', y=.7 * bump(t, 1.0, 1.12, 1.9, 2.1) - .5 * bump(t, 2.9, 2.98, 3.05, 3.2), x=.1 * bump(t, 2.5, 2.6, 2.7, 2.8)); c.turn('oreja_d', y=-.9 * bump(t, .3, .42, .8, .95) + .4 * bump(t, 1.2, 1.3, 2.2, 2.4))
    c.turn('mandibula', x=.05 * bump(t, 3.2, 3.3, 3.6, 3.8) * (1 + np.cos(TAU * 3 * t)))
    plant(c, {'h_i': dict(pitch=.62 * rest, z=.05 * rest, y=.02 * np.sin(np.pi * np.clip((t - .5) / .45, 0, 1)) + .02 * np.sin(np.pi * np.clip((t - 2.75) / .45, 0, 1)))}); return c


def graze(J):
    c = Clip(J, 6.0, TOES); t = c.t; L = 6.; dt = 1 / 30
    def foot(a, b, z, h=.055, w=.5):  # forward step that starts at a, and the one that brings the foot back at b
        g = lambda s: np.clip((t - s) / w, 0, 1); q, r = g(a), g(b); return dict(z=z * (smooth(q) - smooth(r)), y=h * (np.sin(np.pi * q) ** 1.2 + np.sin(np.pi * r) ** 1.2), pitch=.8 * (np.sin(np.pi * np.clip(q * 1.25, 0, 1)) + np.sin(np.pi * np.clip(r * 1.25, 0, 1))), fold=.75 * (np.sin(np.pi * q) + np.sin(np.pi * r)))
    F = {'f_i': foot(.9, 3.9, .20), 'h_d': foot(1.35, 4.35, .15), 'f_d': foot(1.9, 4.85, .17), 'h_i': foot(2.4, 5.35, .14)}; F['f_d']['z'] = F['f_d']['z'] - .07; F['f_i']['z'] = F['f_i']['z'] + .05
    fw = sum(f['z'] for f in F.values()) / 4 + .005; c.move('cuerpo', y=-.045 - .006 * np.cos(TAU * t), z=fw, x=.012 * (F['f_i']['fold'] - F['f_d']['fold'] + F['h_i']['fold'] - F['h_d']['fold']) * -1); c.turn('cuerpo', x=.075); c.turn('pecho', x=.10)
    for s in S_: c.turn('escapula' + s, x=-.10 - .5 * (F['f' + s]['z'] - fw))
    bite = np.maximum(0, np.sin(TAU * (t % 6) * 1.5)) ** 2 * (1 - bump(t, 2.6, 2.9, 3.6, 3.9)); chew = np.sin(TAU * 1.5 * t) * .5 + .5; up = .13 * bump(t, 2.6, 2.95, 3.5, 3.9)
    reach(c, .035 + .035 * bite + up, .30 - .22 * bite + .10 * up / .13, yaw=loop(t, L, [0, 1.2, 2.4, 3.3, 4.4, 5.3], [.05, .16, -.10, -.02, -.18, .02]), muzzle=MUZZLE); c.turn('mandibula', x=.13 * chew * (1 - .6 * bite))
    sw = loop(t, L, [0, .7, 1.05, 1.4, 1.75, 2.1, 3.9, 4.25, 4.6, 4.95, 5.4], [0, 0, .7, -.55, .3, 0, 0, -.7, .5, -.2, 0]); hair(c, .05, 0., -.10); [c.turn(f'cola{i}', z=k * np.interp((t - .06 * i) % L, t, sw)) for i, k in ((1, .35), (2, .5), (3, .55), (4, .5))]
    for s, m in S_.items(): c.turn('oreja' + s, x=.1, y=m * .5 * bump(t, 2.7 + .2 * m, 2.9 + .2 * m, 3.3, 3.5))
    plant(c, F); return c


def hurt(J):
    c = Clip(J, 11 / 30, TOES); t = c.t / c.L; k = curve(t, [0, .28, .6, 1], [0, 1, .45, 0]); w = curve(t, [0, .45, .75, 1], [0, 1, .3, 0])
    c.move('cuerpo', y=-.05 * k, z=-.07 * k, x=-.03 * k); c.turn('cuerpo', x=-.06 * k, z=.07 * k); c.turn('pelvis', x=-.10 * k); neck(c, -.32 * k, .30 * k - .1 * w, yaw=.35 * w, roll=.12 * w); c.turn('mandibula', x=.25 * k)
    for s in S_: c.turn('oreja' + s, x=-.9 * smooth(t * 5) * (1 - t))
    hair(c, .5 * k, .3 * w, -.25 * w, .02 * w); plant(c); return c


def die(J):
    # the front collapses, the hindquarters follow, the body rolls onto its right side and the neck slaps the ground
    c = Clip(J, 1.8, TOES); t = c.t; k = lambda *q: curve(t, q[::2], q[1::2]); roll = k(.42, 0, .75, .30, .98, 1.12, 1.10, 1.50, 1.22, 1.40, 1.36, 1.46, 1.8, 1.46)
    c.move('cuerpo', y=k(0, 0, .12, .0, .45, -.22, .70, -.40, 1.05, -.70, 1.12, -.73), z=k(0, 0, .15, -.02, .6, .12, 1.0, .16), x=k(.4, 0, 1.1, -.34)); c.turn('cuerpo', y=k(.4, 0, 1.1, .16), x=k(0, 0, .14, -.10, .45, .20, .70, .13, 1.0, .02, 1.1, 0)); c.turn('cuerpo', z=roll)
    c.turn('pelvis', x=k(0, 0, .5, -.12, 1.0, .0), z=k(.6, 0, .85, -.14, 1.15, .06, 1.35, 0)); c.turn('pecho', z=k(.5, 0, .8, .12, 1.1, 0))
    neck(c, k(0, 0, .13, -.30, .45, .10, .8, .22, 1.1, .48, 1.8, .42), k(0, 0, .13, .25, .5, .1, .85, -.35, 1.15, .10, 1.8, .06), yaw=k(.3, 0, .8, .42, 1.12, -.05, 1.24, -.42, 1.36, -.26, 1.46, -.34, 1.8, -.34), roll=k(.6, 0, 1.0, -.2, 1.25, .05)); c.turn('mandibula', x=k(0, 0, .15, .28, .6, .12, 1.3, .16))
    for s, m in S_.items():
        up = m > 0; w = k(1.0, 0, 1.12, 1, 1.25, .75, 1.5, 1) * (-.20 if up else .05); e = k(.6, 1, 1.0, .9, 1.45, 0)
        for b, a, x in (('humero', -.30, -.1), ('radio', -.28, -.9), ('cana', .42, 1.2), ('cuartilla', .35, .4), ('casco', .1, .1)): c.turn(b + s, x=a * (1.25 if up else .8) + e * x)
        for b, a, x in (('femur', -.35, -.25), ('tibia', .55, .5), ('tarso', -.50, -.5), ('cuartillat', .4, .5), ('cascot', .1, .1)): c.turn(b + s, x=a * (1.2 if up else .75) + e * x)
        c.turn('humero' + s, z=w); c.turn('femur' + s, z=w); c.turn('escapula' + s, x=k(0, 0, .5, .12, 1.1, 0)); c.turn('oreja' + s, x=k(0, 0, .1, -.8, .8, -.5, 1.3, .1))
    hair(c, k(0, .06, .3, .6, .9, .9, 1.3, .75, 1.8, .72), k(.7, 0, 1.0, .45, 1.22, .02, 1.34, .10, 1.8, .09), k(0, 0, .2, -.3, .6, .2, 1.2, 0), k(.2, 0, .5, .03, 1.2, 0))
    plant(c, {'f' + s: dict(fold=k(.08 + d, 0, .45 + d, 1.45), pitch=k(.15 + d, 0, .5 + d, 1.2), z=k(.2, 0, .5, -.10)) for s, d in (('_i', .05), ('_d', 0))} | {'h' + s: dict(pitch=k(.4 + d, 0, .75 + d, .6)) for s, d in (('_i', .06), ('_d', 0))}, u=1 - smooth((t - .52) / .36))
    c.move('cuerpo', y=ground(c, FIG['meshes'][0], smooth((t - .85) / .2))); return c


if __name__ == '__main__':
    work, out = sys.argv[1:3]; FIG = figure(work, 'caballo'); J = FIG['joints']; C = {}
    for f in (idle, walk, run, graze, hurt, die): C[f.__name__] = f(J)
    save(work, out, 'caballo', C)
