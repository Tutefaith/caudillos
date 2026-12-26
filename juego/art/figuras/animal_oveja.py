"""Criolla sheep. The fleece is real relief: clumps pushed out of the body surface. blender -b -t 3 -P animal_oveja.py -- oveja <work dir>"""
import sys, os, pickle, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import animal_lib
from animal_lib import *
from animal_patas import *

A = sys.argv[sys.argv.index('--') + 1:]; T0_ = time.time()
FORE = [(.05, .50, .19), (.062, .38, .275), (.066, .305, .205), (.062, .175, .222), (.062, .068, .217), (.062, .036, .234)]
HIND = [(.055, .46, -.22), (.08, .335, -.15), (.064, .212, -.292), (.064, .068, -.283), (.064, .036, -.266)]
SPINE = [('root', None, (0, 0, 0)), ('cuerpo', 'root', (0, .45, -.02)), ('pelvis', 'cuerpo', (0, .48, -.15)), ('pecho', 'cuerpo', (0, .46, .12)), ('cuello1', 'pecho', (0, .47, .25)), ('cuello2', 'cuello1', (0, .56, .36)), ('cabeza', 'cuello2', (0, .655, .435)), ('mandibula', 'cabeza', (0, .60, .47)),
         ('oreja_i', 'cabeza', (.045, .665, .43)), ('oreja_d', 'cabeza', (-.045, .665, .43)), ('cola1', 'pelvis', (0, .52, -.37))]
JOINTS = skeleton(SPINE, FORE, HIND); NAMES = [j[0] for j in JOINTS]
POLL, MUZ = V(0, .705, .435), V(0, .545, .625); HF = unit(MUZ - POLL); HU = V(0, HF[2], -HF[1])


class Fleece(Loft):
    """Loft whose surface is broken into rounded clumps of wool."""
    amp = .03
    def dist(s, p):
        d = super().dist(p); m = d < .08; q = p[m] + (fbm(p[m], 9, 2, 40)[:, None] - .5) * .03; c = 1 - np.abs(2 * noise(q, 15, 31) - 1); f = 1 - np.abs(2 * noise(q, 33, 32) - 1); d[m] -= s.amp * (c ** .8 - .45) + s.amp * .42 * (f - .5); return d


def parts():
    z0, z1 = -.40, .36; T = lambda z: (z - z0) / (z1 - z0); y0 = .45
    prof = [(-.40, .53, .40, .06, .47), (-.36, .58, .345, .12, .46), (-.27, .615, .30, .165, .455), (-.12, .615, .265, .19, .44), (.04, .605, .255, .193, .435), (.17, .61, .265, .175, .44), (.27, .61, .30, .14, .45), (.36, .565, .37, .08, .47)]
    P = [Fleece('tronco', (0, y0, z0), (0, y0, z1), [[T(z), 0, m - y0, w, t - m, m - b, 2.3, 2.1] for z, t, b, w, m in prof], [(T(-.22), {'pelvis': 1}), (T(-.08), {'cuerpo': 1}), (T(.06), {'cuerpo': 1}), (T(.22), {'pecho': 1})], cap=.5, label='lana')]
    P.append(Fleece('cuello', (0, .47, .22), (0, .65, .42), [[0, 0, 0, .115, .13, .14], [.4, 0, 0, .088, .10, .11], [.8, 0, 0, .072, .078, .085], [1, 0, 0, .06, .062, .06]], [(0, {'pecho': 1}), (.35, {'cuello1': 1}), (.75, {'cuello2': 1}), (1, {'cuello2': .4, 'cabeza': .6})], k=.035, cap=.3, label='lana'))
    P.append(Fleece('muslera', (.075, .47, -.24), (.082, .30, -.165), [[0, 0, 0, .07, .09, .10], [.6, 0, 0, .062, .075, .095], [1, 0, 0, .045, .05, .06]], [(0, {'pelvis': .6, 'femur_i': .4}), (.5, {'femur_i': 1}), (1, {'femur_i': .5, 'tibia_i': .5})], k=.03, up=(0, 0, 1), label='lana'))
    P.append(Fleece('hombro', (.07, .46, .23), (.066, .29, .212), [[0, 0, 0, .06, .08, .08], [1, 0, 0, .042, .05, .055]], [(0, {'pecho': .6, 'escapula_i': .4}), (.6, {'humero_i': .7, 'pecho': .3}), (1, {'humero_i': .5, 'radio_i': .5})], k=.03, up=(0, 0, 1), label='lana'))
    t = Fleece('mota', (0, .70, .405), (0, .705, .475), [[0, 0, 0, .045, .035, .04], [1, 0, 0, .035, .022, .03]], [(0, {'cabeza': 1})], k=.015, label='lana'); t.amp = .02; P.append(t)
    legs(P, FORE, HIND, .0118, (.022, .028, .02, .036), .015, 1.05); c = {'cabeza': 1}; jaw = {'mandibula': .8, 'cabeza': .2}
    P.append(Loft('cara', tuple(POLL - HU * .035), tuple(MUZ - HU * .022), [[0, 0, 0, .042, .032, .04, 2.2, 2], [.25, 0, .002, .047, .034, .045, 2.3, 2], [.55, 0, .004, .036, .030, .034, 2.2, 2], [.85, 0, 0, .028, .024, .024, 2.2, 2], [1, 0, 0, .024, .017, .018, 2.2, 2]], [(0, c), (1, c)], k=.012, up=tuple(HU), cap=.5, label='cabeza'))
    P.append(Loft('quijada', tuple(POLL - HU * .075 + HF * .08), tuple(MUZ - HU * .045 - HF * .015), [[0, 0, 0, .026, .024, .02], [1, 0, 0, .019, .012, .009]], [(0, {'mandibula': .5, 'cabeza': .5}), (.3, jaw), (1, jaw)], k=.01, up=tuple(HU), label='cabeza'))
    P.append(Loft('oreja', (.04, .668, .43), (.135, .628, .425), [[0, 0, 0, .012, .009, .009], [.35, 0, 0, .023, .0065, .008], [.7, 0, 0, .02, .006, .007], [1, 0, 0, .006, .005, .005]], [(0, {'cabeza': .5, 'oreja_i': .5}), (.25, {'oreja_i': 1}), (1, {'oreja_i': 1})], k=.008, up=(.2, .5, .8), label='oreja'))
    P.append(Fleece('rabo', (0, .53, -.36), (0, .36, -.415), [[0, 0, 0, .03, .028, .028], [.6, 0, 0, .028, .022, .022], [1, 0, 0, .014, .012, .012]], [(0, {'pelvis': 1}), (.35, {'cola1': 1}), (1, {'cola1': 1})], k=.015, up=(0, 0, 1), label='lana')); P[-1].amp = .015; return P


def paint(p, n, tag, lab, body):
    hair = fbm(p, 110, 2, 3)[:, None]; big = fbm(p, 9, 3, 1)[:, None]; mix = lambda a, b, u: a * (1 - u) + np.asarray(b, float) * u; cav = np.clip(cavity(body, p, n, (.006, .015, .03)), .1, 1.3)[:, None]
    w = V(.76, .735, .685) * (.52 + .48 * cav) * (.86 + .16 * hair) * (.90 + .16 * big); w = mix(w, V(.50, .43, .34) * (.6 + .5 * cav), smooth((.40 - p[:, 1:2]) / .16) * .55)  # dirty belly
    skin = V(.70, .64, .57) * (.55 + .5 * cav) * (.85 + .25 * big); c = mix(skin, w, np.clip(lab['lana'], 0, 1)[:, None]); a = ((p - POLL) @ HF)[:, None]; b = ((p - POLL) @ HU)[:, None]; h = lab['cabeza'][:, None]
    c = mix(c, V(.36, .25, .22), h * smooth((a - .205) / .02) * .8); eye = np.linalg.norm(np.stack([np.abs(p[:, 0]) - .046, a[:, 0] - .075, b[:, 0] + .022], 1) / [.02, .011, .010], axis=1)[:, None]; c = mix(c, V(.05, .04, .04), h * smooth((1.5 - eye) / .5)); c = mix(c, c * .78, lab['oreja'][:, None])
    return mix(c, V(.17, .14, .125) * (.7 + .5 * hair), lab['casco'][:, None])


def masks(p, tag, lab): return 0, np.clip(lab['lana'] * 1., 0, 1)


def charts(c, n):
    side = (c[:, 0] < 0) * 10; leg = (c[:, 1] < .29) & (np.abs(c[:, 0]) < .12) & ((np.abs(c[:, 2] - .215) < .1) | (c[:, 2] < -.12)); leg &= (c[:, 1] < .25) | (n[:, 1] > -.6); inner = (n[:, 0] * np.sign(c[:, 0]) < 0); return side + np.where(leg, 2 + (c[:, 2] > 0) * 2 + inner, np.where((c - POLL) @ HF > .03, 1, 0))


reset(); animal_lib.CACHE = A[1]; body = Body(parts(), NAMES); dens = lambda p: np.clip(smooth((.24 - p[:, 1]) / .05) * .35 + smooth((p[:, 2] - .42) / .03) * .55, 0, 1)
M, jpg = figure('oveja', body, [(2500, []), (760, [])], paint, masks, size=512, vox=.0062, work=A[1], density=dens, quality=74, charts=charts, ao_dist=.35, uvscale=lambda c: 1 + .5 * smooth((c[:, 2] - .43) / .05))
pickle.dump(dict(name='oveja', joints=JOINTS, meshes=M, jpg=jpg), open(f'{A[1]}/oveja.pkl', 'wb')); print('done', round(time.time() - T0_, 1), 's')
