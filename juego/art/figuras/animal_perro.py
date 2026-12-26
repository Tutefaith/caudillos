"""Lean farm dog, short haired, with half dropped ears. blender -b -t 3 -P animal_perro.py -- perro <work dir>"""
import sys, os, pickle, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import animal_lib
from animal_lib import *
from animal_patas import *

A = sys.argv[sys.argv.index('--') + 1:]; T0_ = time.time()
FORE = [(.035, .475, .165), (.052, .375, .255), (.055, .285, .175), (.052, .125, .185), (.052, .036, .188), (.052, .024, .200)]
HIND = [(.048, .415, -.215), (.066, .275, -.130), (.052, .150, -.275), (.052, .036, -.262), (.052, .024, -.250)]
SPINE = [('root', None, (0, 0, 0)), ('cuerpo', 'root', (0, .40, -.01)), ('pelvis', 'cuerpo', (0, .435, -.12)), ('pecho', 'cuerpo', (0, .41, .09)), ('cuello1', 'pecho', (0, .425, .235)), ('cuello2', 'cuello1', (0, .505, .30)), ('cabeza', 'cuello2', (0, .585, .345)), ('mandibula', 'cabeza', (0, .56, .39)),
         ('oreja_i', 'cabeza', (.04, .635, .335)), ('oreja_d', 'cabeza', (-.04, .635, .335)), ('cola1', 'pelvis', (0, .45, -.285)), ('cola2', 'cola1', (0, .395, -.385)), ('cola3', 'cola2', (0, .36, -.47))]
JOINTS = skeleton(SPINE, FORE, HIND); NAMES = [j[0] for j in JOINTS]
POLL, MUZ = V(0, .630, .325), V(0, .568, .512); HF = unit(MUZ - POLL); HU = V(0, HF[2], -HF[1])


def parts():
    z0, z1 = -.30, .28; T = lambda z: (z - z0) / (z1 - z0); y0 = .38
    prof = [(-.30, .455, .385, .03, .42), (-.25, .478, .345, .06, .42), (-.17, .488, .335, .072, .42), (-.08, .482, .325, .070, .41), (.02, .476, .285, .083, .39), (.11, .482, .255, .089, .37), (.18, .492, .26, .080, .37), (.235, .475, .29, .064, .38), (.28, .43, .335, .035, .385)]
    P = [Loft('tronco', (0, y0, z0), (0, y0, z1), [[T(z), 0, m - y0, w, t - m, m - b, 2.1, 1.9] for z, t, b, w, m in prof], [(T(-.17), {'pelvis': 1}), (T(-.06), {'cuerpo': 1}), (T(.04), {'cuerpo': 1}), (T(.17), {'pecho': 1})], cap=.5)]
    P.append(Loft('cuello', (0, .415, .21), (0, .60, .34), [[0, 0, 0, .062, .075, .08], [.4, 0, 0, .05, .06, .062], [.8, 0, 0, .046, .05, .05], [1, 0, 0, .042, .042, .042]], [(0, {'pecho': 1}), (.35, {'cuello1': 1}), (.75, {'cuello2': 1}), (1, {'cuello2': .4, 'cabeza': .6})], k=.025, cap=.4))
    B = lambda n_, c, r, w, k=.015, rot=0, label='musculo': P.append(Ball(n_, c, r, w, k, (rot, 0, 0), label))
    B('escapula', (.055, .40, .20), (.030, .10, .048), {'escapula_i': .55, 'pecho': .45}, .014, -.5); B('triceps', (.062, .335, .175), (.024, .062, .048), {'humero_i': .6, 'pecho': .4}, .012, -.2); B('gluteo', (.052, .42, -.20), (.036, .06, .075), {'pelvis': .7, 'femur_i': .3}, .02); B('isquios', (.055, .34, -.245), (.028, .095, .040), {'femur_i': .8, 'pelvis': .2}, .014, -.15)
    limb(P, 'muslo', (.052, .425, -.205), HIND[1], [(0, .038, .058, .06), (.5, .036, .052, .066), (1, .026, .032, .042)], {'pelvis': .5, 'femur_i': .5}, {'femur_i': .5, 'tibia_i': .5}, .02, blend=.3)
    legs(P, FORE, HIND, .0112, (.021, .034, .017, .026), .012, .95); P[:] = [p for p in P if not p.name.startswith('casco')]
    for n, c, b, d in (('', FORE[5], 'casco_i', .02), ('t', HIND[4], 'cascot_i', .02)):  # paws
        P.append(Loft('casco' + n, (c[0], .020, c[2] - .014), (c[0], .014, c[2] + .034), [[0, 0, 0, .018, .016, .022], [.5, 0, 0, .023, .018, .022], [1, 0, 0, .019, .012, .02]], [(0, {b: 1})], k=.008, cap=.6, label='casco'))
    c = {'cabeza': 1}; jaw = {'mandibula': .85, 'cabeza': .15}
    P.append(Loft('craneo', tuple(POLL - HU * .038 - HF * .012), tuple(POLL - HU * .036 + HF * .088), [[0, 0, 0, .040, .036, .038], [.45, 0, .003, .048, .038, .042], [1, 0, -.004, .034, .026, .032]], [(0, {'cabeza': .8, 'cuello2': .2}), (.3, c), (1, c)], k=.015, up=tuple(HU), cap=.7, label='cabeza'))
    P.append(Loft('hocico', tuple(POLL - HU * .044 + HF * .08), tuple(MUZ - HU * .012), [[0, 0, 0, .031, .026, .024], [.5, 0, 0, .023, .019, .017], [1, 0, 0, .018, .014, .012]], [(0, c), (1, c)], k=.014, up=tuple(HU), cap=.6, label='cabeza')); P.append(Ball('trufa', tuple(MUZ + HF * .010 - HU * .003), (.012, .009, .009), c, .004, label='trufa'))
    P.append(Loft('quijada', tuple(POLL - HU * .074 + HF * .06), tuple(MUZ - HU * .034 - HF * .022), [[0, 0, 0, .022, .016, .013], [1, 0, 0, .012, .008, .006]], [(0, {'mandibula': .5, 'cabeza': .5}), (.3, jaw), (1, jaw)], k=.008, up=tuple(HU), label='cabeza'))
    P.append(Loft('oreja', (.036, .632, .325), (.060, .690, .312), [[0, 0, 0, .019, .009, .009], [.5, 0, 0, .017, .006, .006], [1, 0, 0, .009, .005, .005]], [(0, {'cabeza': .6, 'oreja_i': .4}), (.3, {'oreja_i': 1}), (1, {'oreja_i': 1})], k=.007, up=(0, .1, 1), label='oreja'))
    P.append(Loft('oreja2', (.060, .690, .313), (.075, .668, .352), [[0, 0, 0, .010, .005, .005], [.5, 0, 0, .012, .0045, .0045], [1, 0, 0, .004, .004, .004]], [(0, {'oreja_i': 1})], k=.006, label='oreja')); return P


def pieces(body, lod):
    C = [(0, .452, -.265), (0, .435, -.325), (0, .395, -.390), (0, .365, -.450), (0, .355, -.510), (0, .37, -.565)]; W = [{'pelvis': .6, 'cola1': .4}, {'cola1': 1}, {'cola1': .5, 'cola2': .5}, {'cola2': 1}, {'cola3': 1}, {'cola3': 1}]; R = [.020, .0165, .015, .015, .013, .003]
    k = range(6) if lod == 0 else (0, 2, 4, 5); return [tube('cola', [C[i] for i in k], [R[i] for i in k], [W[i] for i in k], 6 if lod == 0 else 4, close=(False, True))]


def patch(p):
    """White chest, socks, muzzle and tip of the tail."""
    w = (fbm(p, 14, 2, 8) - .5) * .05; s = smooth((.085 - p[:, 1] + w) / .02); s = np.maximum(s, smooth((.40 - p[:, 1] + (p[:, 2] - .24) * 1.6 + w) / .02) * (p[:, 2] > .16) * (p[:, 1] > .27) * (np.abs(p[:, 0]) < .055)); a = (p - POLL) @ HF; b = (p - POLL) @ HU
    s = np.maximum(s, smooth((a - .135 + w) / .02) * (p[:, 1] > .5)); s = np.maximum(s, smooth((.011 + w * .2 - np.abs(p[:, 0])) / .006) * (a > .02) * (b > -.03) * (p[:, 1] > .5)); return np.maximum(s, smooth((-.53 - p[:, 2] + w * .5) / .02))


def paint(p, n, tag, lab, body):
    hair = fbm(p * [1, .5, .5], 130, 2, 3)[:, None]; big = fbm(p, 12, 3, 1)[:, None]; mix = lambda a, b, u: a * (1 - u) + np.asarray(b, float) * u; cav = np.clip(cavity(body, p, n, (.005, .012, .025)), .3, 1.25)[:, None] if tag == 'cuerpo' else 1.
    c = np.ones((len(p), 3)) * .74 * (.84 + .30 * big) * (.92 + .16 * hair) * (.45 + .57 * cav); c = c * (1 - .22 * smooth((p[:, 1:2] - .44) / .04) * smooth((.24 - p[:, 2:3]) / .05)); c = mix(c, V(.90, .87, .81) * (.5 + .5 * cav) * (.92 + .1 * hair), patch(p)[:, None])
    if tag != 'cuerpo': return c
    a = ((p - POLL) @ HF)[:, None]; b = ((p - POLL) @ HU)[:, None]; h = lab['cabeza'][:, None]; c = mix(c, c * .55, lab['oreja'][:, None]); c = mix(c, V(.05, .045, .045), lab['trufa'][:, None])
    eye = np.linalg.norm(np.stack([np.abs(p[:, 0]) - .036, a[:, 0] - .082, b[:, 0] + .022], 1) / [.016, .010, .008], axis=1)[:, None]; c = mix(c, V(.05, .04, .04), h * smooth((1.5 - eye) / .5)); return c


def masks(p, tag, lab): return 0, np.clip((1 - patch(p)) * (1 - (lab['trufa'] if lab else 0)), 0, 1)


def charts(c, n):
    side = (c[:, 0] < 0) * 10; leg = (c[:, 1] < .275) & ((c[:, 2] < -.10) | ((np.abs(c[:, 2] - .185) < .06) & (np.abs(c[:, 0]) > .02) & (c[:, 1] < .25))); inner = n[:, 0] * np.sign(c[:, 0]) < 0; return side + np.where(leg, 2 + (c[:, 2] > 0) * 2 + inner, np.where(((c - POLL) @ HF > .0) & (c[:, 1] > .5), 1, 0))


reset(); animal_lib.CACHE = A[1]; body = Body(parts(), NAMES); P0, P1 = pieces(body, 0), pieces(body, 1); dens = lambda p: np.clip(smooth((.14 - p[:, 1]) / .04) * .55 + smooth((p[:, 2] - .32) / .03) * smooth((p[:, 1] - .5) / .03) * .8, 0, 1)
M, jpg = figure('perro', body, [(2100, P0), (640, P1)], paint, masks, size=512, vox=.0052, work=A[1], density=dens, quality=72, charts=charts, ao_dist=.3, uvscale=lambda c: 1 + .6 * smooth((c[:, 2] - .32) / .03) * (c[:, 1] > .5))
pickle.dump(dict(name='perro', joints=JOINTS, meshes=M, jpg=jpg), open(f'{A[1]}/perro.pkl', 'wb')); print('done', round(time.time() - T0_, 1), 's')
