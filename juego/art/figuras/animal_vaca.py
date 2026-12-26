"""Criolla cow with long horns, and the ox. blender -b -t 3 -P animal_vaca.py -- <vaca|buey> <work dir>"""
import sys, os, pickle, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import animal_lib
from animal_lib import *
from animal_patas import *

A = sys.argv[sys.argv.index('--') + 1:]; OX = A[0] == 'buey'; T0_ = time.time()
FORE = [(.10, 1.10, .40), (.125, .80, .57), (.135, .66, .43), (.125, .37, .46), (.125, .15, .455), (.125, .075, .49)]
HIND = [(.12, .97, -.50), (.165, .68, -.35), (.135, .455, -.645), (.135, .15, -.625), (.135, .075, -.59)]
SPINE = [('root', None, (0, 0, 0)), ('cuerpo', 'root', (0, .95, -.05)), ('pelvis', 'cuerpo', (0, 1.02, -.32)), ('pecho', 'cuerpo', (0, .98, .24)), ('panza', 'cuerpo', (0, .72, -.05)),
         ('cuello1', 'pecho', (0, .98, .50)), ('cuello2', 'cuello1', (0, 1.06, .75)), ('cabeza', 'cuello2', (0, 1.18, .97)), ('mandibula', 'cabeza', (0, 1.07, 1.03)), ('oreja_i', 'cabeza', (.085, 1.175, .985)), ('oreja_d', 'cabeza', (-.085, 1.175, .985)),
         ('cola1', 'pelvis', (0, 1.15, -.735)), ('cola2', 'cola1', (0, .93, -.80)), ('cola3', 'cola2', (0, .68, -.81)), ('cola4', 'cola3', (0, .48, -.805))]
JOINTS = skeleton(SPINE, FORE, HIND); NAMES = [j[0] for j in JOINTS]
POLL, MUZ = V(0, 1.245, 1.0), V(0, .915, 1.335); HF = unit(MUZ - POLL); HU = V(0, HF[2], -HF[1])  # along the face, and out of the forehead


def parts():
    f = 1.06 if OX else 1.; y0 = .90; z0, z1 = -.77, .68; T = lambda z: (z - z0) / (z1 - z0)
    prof = [(-.77, 1.10, .92, .045, 1.02, 2, 2), (-.72, 1.175, .82, .10, 1.0, 2.3, 2), (-.62, 1.205, .74, .165, 1.0, 2.6, 2), (-.48, 1.215, .68, .205, .99, 2.7, 2.1), (-.32, 1.20, .60, .235, .94, 2.6, 2.1), (-.14, 1.185, .545, .268, .87, 2.4, 2.1),
            (.06, 1.18, .53, .272, .86, 2.3, 2.1), (.22, 1.195, .55, .238, .86, 2.1, 2.1), (.36, 1.225, .575, .20, .86, 1.8, 2), (.48, 1.215, .60, .172, .86, 1.8, 2), (.58, 1.15, .66, .14, .86, 1.9, 2), (.68, 1.04, .76, .075, .88, 2, 2)]
    P = [Loft('tronco', (0, y0, z0), (0, y0, z1), [[T(z), 0, m - y0, w * f, t - m, m - b, nu, nd] for z, t, b, w, m, nu, nd in prof], [(T(-.46), {'pelvis': 1}), (T(-.24), {'cuerpo': 1}), (T(.20), {'cuerpo': 1}), (T(.44), {'pecho': 1})], cap=.35)]
    P.append(Ball('vientre', (0, .70, -.06), (.225 * f, .185, .34), {'panza': .8, 'cuerpo': .2}, .05))
    n = 1.18 if OX else 1.; P.append(Loft('cuello', (0, .955, .44), (0, 1.13, .98), [[0, 0, 0, .135 * n, .24 * f, .27], [.35, 0, .01, .105 * n, .185 * f, .22], [.7, 0, .012, .082 * n, .14, .165], [1, 0, 0, .075, .105, .11]], [(0, {'pecho': 1}), (.34, {'cuello1': 1}), (.7, {'cuello2': 1}), (.86, {'cuello2': 1}), (1, {'cuello2': .5, 'cabeza': .5})], k=.05, cap=.3))
    P.append(Loft('papada', (0, .70, .58), (0, .90, .90), [[0, 0, 0, .03, .08, .09], [.4, 0, 0, .024, .08, .085], [1, 0, 0, .02, .05, .04]], [(0, {'pecho': 1}), (.4, {'cuello1': 1}), (1, {'cuello2': 1})], k=.035))
    if OX: P.append(Ball('morrillo', (0, 1.17, .50), (.10, .10, .24), {'pecho': .6, 'cuello1': .4}, .06, (.05, 0, 0)))
    B = lambda n_, c, r, w, k=.03, rot=0, rz=0, label='musculo': P.append(Ball(n_, c, r, w, k, (rot, 0, rz), label))
    B('escapula', (.135, .98, .44), (.06, .23, .11), {'escapula_i': .55, 'pecho': .45}, .03, -.45); B('triceps', (.155, .78, .40), (.055, .13, .12), {'humero_i': .55, 'escapula_i': .25, 'pecho': .2}, .025, -.2); B('encuentro', (.115, .82, .58), (.065, .10, .07), {'humero_i': .5, 'escapula_i': .3, 'pecho': .2}, .035, -.3)
    B('pecho', (.045, .68, .55), (.075, .10, .12), {'pecho': 1}, .05); B('cadera', (.19, 1.155, -.40), (.035, .042, .055), {'pelvis': 1}, .045); B('isquion', (.085, 1.10, -.70), (.035, .05, .045), {'pelvis': 1}, .035)
    B('gluteo', (.13, 1.03, -.50), (.09, .13, .17), {'pelvis': .75, 'femur_i': .25}, .04, .1); B('isquios', (.12, .86, -.62), (.07, .21, .085), {'femur_i': .75, 'pelvis': .25}, .035, -.15)
    if not OX:
        B('ubre', (.045, .605, -.36), (.088, .085, .115), {'pelvis': .6, 'panza': .4}, .025, .15, label='ubre')
        for z in (-.31, -.41): P.append(Loft('teta', (.055, .55, z), (.06, .495, z), [[0, 0, 0, .014, .014, .014], [1, 0, 0, .010, .010, .010]], [(0, {'pelvis': .6, 'panza': .4})], k=.012, up=(0, 0, 1), label='ubre'))
    legs(P, FORE, HIND, .0245 * (1.12 if OX else 1), (.050, .062, .046, .078), .03, 1.12)
    c = {'cabeza': 1}; jaw = {'mandibula': .8, 'cabeza': .2}
    P.append(Loft('cara', POLL - HU * .055 - HF * .01, MUZ - HU * .045, [[0, 0, 0, .080, .055, .075, 2.6, 2], [.12, 0, 0, .092, .068, .085, 2.8, 2], [.30, 0, 0, .092, .066, .085, 2.6, 2], [.52, 0, 0, .068, .055, .07, 2.4, 2], [.78, 0, 0, .055, .046, .05, 2.3, 2], [.93, 0, 0, .062, .046, .046, 2.3, 2], [1, 0, 0, .055, .036, .036, 2.2, 2]], [(0, {'cabeza': .75, 'cuello2': .25}), (.14, c), (1, c)], k=.03, up=tuple(HU), cap=.5, label='cabeza'))
    q = POLL - HU * .155 + HF * .16; P.append(Loft('quijada', tuple(q), tuple(MUZ - HU * .095 - HF * .03), [[0, 0, 0, .05, .05, .045], [.4, 0, 0, .036, .045, .03], [1, 0, 0, .042, .03, .018]], [(0, {'mandibula': .5, 'cabeza': .5}), (.3, jaw), (1, jaw)], k=.018, up=tuple(HU), label='cabeza'))
    P.append(Ball('arco', tuple(POLL + HF * .125 - HU * .02 + V(.075, 0, 0)), (.022, .028, .028), c, .015, label='cabeza')); P.append(Ball('testuz', tuple(POLL + V(0, .012, -.005)), (.085, .035, .045), c, .025, label='cabeza'))
    e = V(.225, -.02, -.055); P.append(Loft('oreja', (.075, 1.185, .985), (.265, 1.165, .925), [[0, 0, 0, .020, .018, .018], [.3, 0, 0, .042, .012, .014], [.65, 0, 0, .048, .010, .012], [1, 0, 0, .012, .008, .008]], [(0, {'cabeza': .6, 'oreja_i': .4}), (.25, {'oreja_i': 1}), (1, {'oreja_i': 1})], k=.012, up=(0, .8, .6), label='oreja'))
    return P


def pieces(body, lod):
    o = []; hi = lod == 0; seg = 6 if hi else 4; c = {'cabeza': 1}; k = 1.22 if OX else 1.; b = V(.062, 1.262, .992)
    H = [(0, 0, 0), (.075, .012, .005), (.165, .045, .03), (.225, .125, .065), (.245, .215, .075), (.235, .29, .055)]; R = [.030, .029, .026, .021, .014, .003]
    if not hi: H, R = [H[i] for i in (0, 2, 3, 5)], [R[i] for i in (0, 2, 3, 5)]
    for s in (1, -1): o.append(tube('asta', [(b + V(*h) * [k, k, k]) * [s, 1, 1] for h in H], [r * (1.12 if OX else 1) for r in R], [c] * len(H), seg, close=(False, True)))
    C = [(0, 1.15, -.67), (0, 1.155, -.755), (0, 1.0, -.805), (0, .80, -.818), (0, .60, -.818), (0, .50, -.815), (0, .40, -.812), (0, .27, -.80)]; R = [.030, .024, .019, .016, .015, .030, .036, .005]
    W = [{'pelvis': .7, 'cola1': .3}, {'cola1': 1}, {'cola1': .6, 'cola2': .4}, {'cola2': 1}, {'cola3': 1}, {'cola3': .5, 'cola4': .5}, {'cola4': 1}, {'cola4': 1}]; n = range(8) if hi else (0, 1, 3, 5, 6, 7)
    i = [x for x in n if x < 6]; o.append(tube('cola', [C[x] for x in i], [R[x] if x < 5 else .014 for x in i], [W[x] for x in i], seg - 1, up=(0, .2, 1), close=(False, False))); i = [x for x in (4, 5, 6, 7) if hi or x != 5]; o.append(tube('mota', [C[x] for x in i], [R[x] for x in i], [W[x] for x in i], seg - 1 if hi else 4, up=(0, .2, 1)))
    return o


def patches(p):
    """White markings of the hide: 0..1."""
    q = p.copy(); w = fbm(q + [0, 0, .13 if OX else 0], 2.6, 3, 23 if OX else 21); belly = smooth((.80 - p[:, 1]) / .14) * (np.abs(p[:, 2] + .05) < .5) * (p[:, 1] > .5); return np.clip(smooth((w - (.60 if OX else .545)) / .035) + smooth((belly + w - 1.0) / .12), 0, 1)


def paint(p, n, tag, lab, body):
    g = np.ones((len(p), 1)); hair = fbm(p * [1, .4, .4], 60, 2, 3)[:, None]; big = fbm(p, 5, 3, 1)[:, None]; mix = lambda a, b, u: a * (1 - u) + np.asarray(b, float) * u
    if tag == 'asta':
        d = np.linalg.norm(p * [1, 1, 1] - [0, 1.262, .992], axis=1)[:, None]; t = np.clip((np.abs(p[:, :1]) - .06 + (p[:, 1:2] - 1.262)) / .5, 0, 1); return mix(V(.80, .74, .62), V(.16, .13, .12), smooth((t - .62) / .3)) * (.8 + .3 * hair) * mix(V(.75, .7, .6), V(1, 1, 1), smooth(t / .2))
    if tag == 'mota': return V(.17, .14, .12) * (.4 + 1.2 * fbm(p * [1, .1, 1], 90, 2, 5)[:, None])
    if tag == 'cola': return g * .62 * (.8 + .3 * hair)
    cav = np.clip(cavity(body, p, n), .3, 1.25)[:, None]; base = g * .74 * (.85 + .3 * big) * (.93 + .14 * hair); white = patches(p)[:, None]; legs_ = smooth((.42 - p[:, 1:2]) / .2); base = base * (1 - .30 * legs_)
    c = mix(base, V(.90, .87, .81) * (.93 + .12 * hair), white) * (.50 + .52 * cav)
    q = p - POLL; a = (q @ HF)[:, None]; b = (q @ HU)[:, None]; h = np.clip(lab['cabeza'] + lab.get('oreja', 0) * 0, 0, 1)[:, None]
    blaze = smooth((.034 + .02 * big - np.abs(p[:, :1])) / .012) * (b > -.05) * (a < .36); c = mix(c, V(.90, .87, .81) * (.55 + .5 * cav), h * blaze * (0 if OX else 1))
    c = mix(c, V(.27, .20, .185) * (.75 + .5 * big), h * smooth((a - .405) / .03)); nost = np.linalg.norm((np.stack([np.abs(p[:, 0]) - .038, (a[:, 0] - .455), b[:, 0] * 0], 1)) / [.013, .016, 1], axis=1)[:, None]; c = mix(c, V(.06, .04, .04), h * smooth((1.3 - nost) / .5) * (b > -.08))
    eye = np.linalg.norm((np.stack([np.abs(p[:, 0]) - .092, a[:, 0] - .135, b[:, 0] + .035], 1)) / [.05, .020, .017], axis=1)[:, None]; c = mix(c, V(.05, .04, .04), h * smooth((1.4 - eye) / .5)); c = mix(c, V(.85, .82, .76) * .8, h * .4 * smooth((2.4 - eye) / .5) * (eye > 1.4))
    c = mix(c, V(.72, .55, .50), lab.get('ubre', np.zeros(len(p)))[:, None] * .85); c = mix(c, c * V(.55, .48, .45), lab['oreja'][:, None] * (n[:, 2:3] > .3) * .7); k = lab['casco'][:, None]; split = smooth((.006 - np.abs(np.abs(p[:, :1]) - np.where(p[:, 2:3] > 0, .125, .135))) / .004) * (p[:, 1:2] < .10) * (n[:, 2:3] > .1)
    c = mix(c, V(.20, .165, .145) * (.75 + .5 * hair), k); return c * (1 - .75 * split * np.maximum(k, lab['bajo'][:, None]))


def masks(p, tag, lab):
    if tag == 'cuerpo':
        a = (p - POLL) @ HF; b = (p - POLL) @ HU; face = lab['cabeza'] * (np.abs(p[:, 0]) < .04) * (b > -.05) * (a < .36) * (0 if OX else 1); return 0, np.clip((1 - patches(p)) * (1 - lab['casco']) * (1 - lab.get('ubre', 0) * .8) * (1 - lab['cabeza'] * smooth((a - .39) / .04)) * (1 - face), 0, 1)
    return {'asta': (0, 0), 'mota': (0, .3), 'cola': (0, 1)}[tag]


def charts(c, n):
    side = (c[:, 0] < 0) * 10; leg = c[:, 1] < np.where(c[:, 2] > 0, .62, .60); leg &= np.abs(c[:, 0]) > .07; k = np.where((c - POLL) @ HF > -.05 + .15 * smooth((1.15 - c[:, 1]) / .2), 1, 0) * (c[:, 2] > .85); inner = n[:, 0] * np.sign(c[:, 0]) < 0
    leg &= ~((c[:, 2] > -.5) & (c[:, 2] < -.25) & (c[:, 1] > .48) & (np.abs(c[:, 0]) < .12)); return side + np.where(leg, 2 + (c[:, 2] > 0) * 2 + inner, k)


reset(); animal_lib.CACHE = A[1]; body = Body(parts(), NAMES); P0, P1 = pieces(body, 0), pieces(body, 1); used = [sum(len(p.f) for p in P) for P in (P0, P1)]
dens = lambda p: np.clip(smooth((.50 - p[:, 1]) / .1) * .7 + smooth((p[:, 2] - .92) / .06) * .75, 0, 1)
M, jpg = figure(A[0], body, [(3780 - used[0], P0), (890 - used[1], P1)], paint, masks, size=512, vox=.0115, work=A[1], density=dens, quality=76, charts=charts, uvscale=lambda c: 1 + .5 * smooth((c[:, 2] - .88) / .08))
pickle.dump(dict(name=A[0], joints=JOINTS, meshes=M, jpg=jpg), open(f'{A[1]}/{A[0]}.pkl', 'wb')); print('done', round(time.time() - T0_, 1), 's')
