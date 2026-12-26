"""Hen and ñandú (greater rhea). blender -b -t 3 -P animal_ave.py -- <gallina|nandu> <work dir>"""
import sys, os, pickle, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import animal_lib
from animal_lib import *

A = sys.argv[sys.argv.index('--') + 1:]; T0_ = time.time(); HEN = A[0] == 'gallina'
LEG = ('femur', 'tibia', 'tarso', 'cuartillat', 'cascot')
if HEN:
    L_ = [(.032, .185, .0), (.046, .140, .040), (.042, .085, -.022), (.042, .020, .010), (.042, .010, .016)]
    SPINE = [('root', None, (0, 0, 0)), ('cuerpo', 'root', (0, .20, 0)), ('cola1', 'cuerpo', (0, .255, -.10)), ('cuello1', 'cuerpo', (0, .245, .07)), ('cuello2', 'cuello1', (0, .305, .10)), ('cabeza', 'cuello2', (0, .365, .115)), ('ala_i', 'cuerpo', (.055, .245, .05)), ('ala_d', 'cuerpo', (-.055, .245, .05))]
else:
    L_ = [(.075, .80, .02), (.105, .68, .12), (.088, .395, -.055), (.088, .055, .020), (.088, .028, .032)]
    SPINE = [('root', None, (0, 0, 0)), ('cuerpo', 'root', (0, .84, 0)), ('cola1', 'cuerpo', (0, .88, -.24)), ('cuello1', 'cuerpo', (0, .87, .20)), ('cuello2', 'cuello1', (0, .97, .315)), ('cuello3', 'cuello2', (0, 1.11, .325)), ('cuello4', 'cuello3', (0, 1.26, .325)), ('cabeza', 'cuello4', (0, 1.395, .345)), ('ala_i', 'cuerpo', (.12, .95, .12)), ('ala_d', 'cuerpo', (-.12, .95, .12))]
JOINTS = list(SPINE)
for s, x in (('_i', 1), ('_d', -1)):
    q = 'cuerpo'
    for n, c in zip(LEG, L_): JOINTS.append((n + s, q, (c[0] * x, c[1], c[2]))); q = n + s
NAMES = [j[0] for j in JOINTS]


def bird():
    P = []; B = {'cuerpo': 1}; cu = lambda i: {f'cuello{i}': 1}
    def trunk(prof, y0, cap): z0, z1 = prof[0][0], prof[-1][0]; P.append(Loft('tronco', (0, y0, z0), (0, y0, z1), [[(z - z0) / (z1 - z0), 0, m - y0, w, t - m, m - b, 2.1, 1.9] for z, t, b, w, m in prof], [(0, B)], cap=cap, label='pluma'))
    H = {'cabeza': 1}; fe, st, ho, fo, co = L_
    if HEN:
        trunk([(-.135, .305, .215, .028, .265), (-.095, .295, .150, .062, .225), (-.035, .275, .112, .081, .20), (.03, .275, .102, .083, .19), (.08, .285, .122, .066, .20), (.118, .27, .165, .036, .22)], .2, .6)
        P.append(Loft('timon', (0, .255, -.095), (0, .365, -.20), [[0, 0, 0, .034, .045, .04], [.35, 0, 0, .026, .05, .045], [.75, 0, .004, .018, .055, .05], [1, 0, .008, .010, .042, .03]], [(0, {'cuerpo': .6, 'cola1': .4}), (.3, {'cola1': 1}), (1, {'cola1': 1})], k=.03, cap=.5, label='timon'))
        P.append(Loft('cuello', (0, .235, .062), (0, .36, .117), [[0, 0, 0, .050, .052, .05], [.35, 0, 0, .037, .038, .040], [.75, 0, 0, .024, .025, .026], [1, 0, 0, .019, .019, .019]], [(0, B), (.25, cu(1)), (.65, cu(2)), (1, {'cuello2': .4, 'cabeza': .6})], k=.03, up=(0, .3, 1), label='golilla'))
        P.append(Ball('cabeza', (0, .374, .124), (.0185, .021, .027), H, .012)); P.append(Loft('cresta', (0, .398, .150), (0, .402, .100), [[0, 0, -.004, .005, .006, .008], [.2, 0, 0, .006, .013, .01], [.35, 0, 0, .005, .007, .01], [.52, 0, 0, .006, .017, .01], [.68, 0, 0, .005, .008, .01], [.85, 0, 0, .006, .014, .01], [1, 0, 0, .004, .005, .006]], [(0, H)], k=.004, label='cresta'))
        P.append(Ball('barbilla', (.009, .346, .142), (.006, .015, .009), H, .004, label='cresta')); P.append(Ball('ala', (.076, .208, -.018), (.017, .043, .082), {'ala_i': .85, 'cuerpo': .15}, .008, (.22, 0, 0), label='ala'))
        P.append(Loft('muslo', fe, tuple(V(*st) * .3 + V(*ho) * .7), [[0, 0, 0, .030, .042, .040], [.5, 0, 0, .023, .028, .026], [1, 0, 0, .010, .011, .011]], [(0, {'cuerpo': .5, 'femur_i': .5}), (.35, {'femur_i': .4, 'tibia_i': .6}), (.7, {'tibia_i': 1}), (1, {'tibia_i': 1})], k=.02, up=(0, 0, 1), label='pluma')); r = .0072
    else:
        trunk([(-.44, .90, .76, .055, .85), (-.34, .985, .665, .135, .84), (-.18, 1.035, .595, .195, .82), (0, 1.04, .58, .205, .81), (.13, 1.01, .625, .165, .82), (.22, .965, .70, .105, .84), (.28, .92, .77, .06, .85)], .82, .6)
        P.append(Loft('cuello_a', (0, .87, .19), (0, .99, .318), [[0, 0, 0, .085, .085, .085], [.5, 0, 0, .058, .058, .062], [1, 0, 0, .042, .042, .044]], [(0, B), (.5, cu(1)), (1, {'cuello1': .5, 'cuello2': .5})], k=.05, label='cuello'))
        P.append(Loft('cuello_b', (0, .985, .316), (0, 1.40, .342), [[0, 0, 0, .042, .043, .043], [.4, 0, -.004, .032, .034, .034], [.8, 0, 0, .0265, .029, .029], [1, 0, 0, .027, .029, .029]], [(0, {'cuello1': .5, 'cuello2': .5}), (.17, cu(2)), (.5, cu(3)), (.82, cu(4)), (1, {'cuello4': .5, 'cabeza': .5})], k=.02, up=(0, 0, 1), label='cuello'))
        P.append(Ball('cabeza', (0, 1.412, .368), (.030, .032, .055), H, .018, (-.05, 0, 0)))
        P.append(Loft('muslo', fe, st, [[0, 0, 0, .075, .11, .11], [1, 0, 0, .062, .07, .085]], [(0, {'cuerpo': .6, 'femur_i': .4}), (1, {'femur_i': .5, 'tibia_i': .5})], k=.05, up=(0, 0, 1), label='pluma'))
        P.append(Loft('pierna', st, ho, [[0, 0, 0, .062, .07, .085], [.3, 0, 0, .050, .055, .065], [.65, 0, 0, .029, .031, .034], [1, 0, 0, .021, .023, .024]], [(0, {'femur_i': .5, 'tibia_i': .5}), (.2, {'tibia_i': 1}), (.88, {'tibia_i': 1}), (1, {'tibia_i': .5, 'tarso_i': .5})], k=.02, up=(0, 0, 1), label='pierna')); r = .0165; P.append(Ball('talon', ho, (.026, .034, .030), {'tibia_i': .5, 'tarso_i': .5}, .012, label='pata'))
    if HEN: P.append(Loft('zanco', tuple(V(*st) * .35 + V(*ho) * .65), ho, [[0, 0, 0, r * 1.3, r * 1.4, r * 1.4], [1, 0, 0, r, r * 1.1, r * 1.2]], [(0, {'tibia_i': 1}), (1, {'tibia_i': .5, 'tarso_i': .5})], k=.006, up=(0, 0, 1), label='pata'))
    P.append(Loft('tarso', ho, fo, [[0, 0, 0, r * 1.15, r * 1.25, r * 1.3], [.3, 0, 0, r * .9, r, r], [.8, 0, 0, r * .85, r * .95, r * .95], [1, 0, 0, r * 1.15, r * 1.2, r * 1.2]], [(0, {'tibia_i': .5, 'tarso_i': .5}), (.12, {'tarso_i': 1}), (.9, {'tarso_i': 1}), (1, {'tarso_i': .5, 'cascot_i': .5})], k=.008, up=(0, 0, 1), label='pata')); k = .55 if HEN else 1.35
    if not HEN: P.append(Loft('empeine', tuple(V(*fo) + V(0, .02, 0)), (co[0], .017, co[2]), [[0, 0, 0, .019, .019, .019], [1, 0, 0, .024, .017, .018]], [(0, {'tarso_i': .7, 'cascot_i': .3}), (.5, {'cascot_i': 1})], k=.012, up=(0, 0, 1), label='pata'))
    for a, l in ((0, 1.), (.55, .82), (-.55, .82)) + (((math.pi, .5),) if HEN else ()):  # toes
        d = V(math.sin(a), 0, math.cos(a)); q = V(co[0], .0, co[2]); e = r * (.95 if HEN else .85); P.append(Loft(f'dedo{a:.1f}', tuple(q + V(0, e * 1.1, 0)), tuple(q + d * .092 * k * l + V(0, e * .7, 0)), [[0, 0, 0, e, e, e], [.7, 0, 0, e * .8, e * .8, e], [1, 0, 0, e * .5, e * .5, e * .6]], [(0, {'cascot_i': 1})], k=.004, label='pata', cap=.8))
    return P


def pieces(body, lod):
    hi = lod == 0; o = []; H = {'cabeza': 1}
    if HEN: return [tube('pico', [(0, .374, .144), (0, .371, .158), (0, .362, .172)], [(.0085, .008), (.0065, .006), .0012], [H] * 3, 5 if hi else 4, close=(False, True))]
    o.append(tube('pico', [(0, 1.408, .405), (0, 1.404, .45), (0, 1.396, .505)], [(.021, .014), (.016, .009), (.007, .004)], [H] * 3, 6 if hi else 4, close=(False, True))); rnd = np.random.RandomState(5)
    # loose plumes: overlapping layers that hang from the back and the wings
    for layer, (z0, z1, top, low, lift, n, m) in enumerate(((.17, -.40, .25, .60, .030, 12, 4), (.10, -.48, .02, .30, .046, 11, 3)) if hi else ((.17, -.44, .1, .58, .035, 5, 3),)):
        for s in (1, -1):
            rows = []; W = []
            for i in range(n):
                u = i / (n - 1); z = z0 + (z1 - z0) * u; ln = (low + (.16 * (i % 2) if hi else 0) + .05 * rnd.rand()) * (1 - .25 * abs(2 * u - 1) ** 2); row = []; w = []
                for j in range(m):
                    q = j / (m - 1); a = (top + (ln - top) * q) * math.pi if layer or not hi else (.10 + (ln - .10) * q) * math.pi; zz = z - .07 * q; h = hit(body, V(0, .82, max(zz, -.40)), V(s * math.sin(a), math.cos(a), 0), .4)[0]; h = h + V(s * math.sin(a), math.cos(a) * .6, 0) * (lift * (1 - .15 * q) if j else -.004); h[2] = zz if zz < -.40 else h[2]
                    if zz < -.40: h[0] *= max(.25, 1 - (-.40 - zz) * 5); h[1] -= (-.40 - zz) * .5
                    row.append(h); e = q * (.75 if u < .7 else .3); t = smooth((u - .55) / .4) * .7; w.append({'cuerpo': max(.05, 1 - e - t), f"ala_{'i' if s > 0 else 'd'}": e + .001, 'cola1': t + .001})
                rows.append(row); W.append(w)
            o.append(orient(sheet('plumon', rows, W), body))
    return o


def paint(p, n, tag, lab, body):
    big = fbm(p, 30 if HEN else 9, 3, 1)[:, None]; fine = fbm(p * [1, .5, .5], 220 if HEN else 90, 2, 3)[:, None]; mix = lambda a, b, u: a * (1 - u) + np.asarray(b, float) * u; f = 1. if HEN else .28
    if tag == 'pico': return (V(.78, .56, .26) if HEN else V(.46, .41, .35)) * (.8 + .3 * fine)
    if tag == 'plumon':
        a = np.arctan2(np.abs(p[:, 0]), p[:, 1] - .80); st = fbm(np.stack([p[:, 2] * 1.0 + a * .05, a * .05, p[:, 0] * .05], 1), 60, 2, 7)[:, None]; tip = smooth((a / math.pi - .30) / .25)[:, None]; return np.ones((len(p), 3)) * .74 * (.45 + .85 * st) * (.86 + .25 * big) * (1 - .25 * tip * st)
    cav = np.clip(cavity(body, p, n, (.004, .01, .02) if HEN else (.01, .03, .06)), .3, 1.2)[:, None]
    # rows of overlapping feathers
    a = np.arctan2(p[:, 0], p[:, 1] - (.17 if HEN else .8)); sc = 90 if HEN else 26; r = p[:, 2] * sc; row = np.floor(r); cell = a * (9 if HEN else 11) + .5 * (row % 2); u = cell - np.floor(cell) - .5; v = r - row; edge = np.clip(1 - np.abs(v - (.15 + 1.5 * u * u)) * 5, 0, 1)[:, None]
    c = np.ones((len(p), 3)) * .74 * (.80 + .35 * big) * (.86 + .22 * fine) * (.45 + .57 * cav); c = c * (1 - (.38 if HEN else .12) * edge); c = mix(c, c * (.72 if HEN else .8), lab.get('ala', np.zeros(len(p)))[:, None] * smooth((.0 - p[:, 2:3]) / .05)); G = lambda k: lab.get(k, np.zeros(len(p)))[:, None]
    if HEN:
        streak = fbm(np.stack([p[:, 0], p[:, 1] * .15, p[:, 2]], 1), 260, 2, 9)[:, None]; c = mix(c, np.ones(3) * .86 * (.5 + .7 * streak) * (.6 + .4 * cav), G('golilla') * .9); c = mix(c, V(.20, .19, .19) * (.6 + .8 * streak), G('timon') * smooth((-.125 - p[:, 2:3]) / .03) * .9); c = mix(c, V(.72, .30, .22) * (.7 + .3 * cav), G('cabeza') * (p[:, 2:3] > .128) * (p[:, 1:2] < .385)); c = mix(c, V(.70, .10, .07) * (.7 + .4 * big), G('cresta')); c = mix(c, V(.74, .55, .27) * (.75 + .35 * fine), G('pata'))
        eye = np.linalg.norm((p - np.stack([np.sign(p[:, 0]) * .017, np.full(len(p), .379), np.full(len(p), .131)], 1)) / [.012, .0052, .0052], axis=1)[:, None]; return mix(c, V(.05, .04, .03), smooth((1.4 - eye) / .5) * G('cabeza'))
    c = mix(c, np.ones(3) * .74 * (.75 + .3 * fine) * (.6 + .45 * cav), G('cuello')); base = smooth((1.03 - p[:, 1:2] + .05 * big) / .06) * smooth((p[:, 2:3] - .17) / .05); c = mix(c, V(.19, .17, .16) * (.7 + .6 * fine), base * .92); crown = smooth((p[:, 1:2] - 1.425) / .01) * G('cabeza') + smooth((.322 - p[:, 2:3]) / .012) * (p[:, 1:2] > 1.05); c = mix(c, V(.22, .19, .175), np.clip(crown, 0, 1) * .8)
    c = mix(c, V(.60, .54, .46) * (.62 + .35 * cav) * (.8 + .3 * fine), G('pierna') * smooth((.60 - p[:, 1:2]) / .06)); scales = .8 + .2 * np.sign(np.sin(p[:, 1:2] * 260)); c = mix(c, V(.52, .47, .41) * scales * (.75 + .35 * fine), G('pata')); eye = np.linalg.norm((p - np.stack([np.sign(p[:, 0]) * .028, np.full(len(p), 1.418), np.full(len(p), .383)], 1)) / [.02, .009, .009], axis=1)[:, None]; return mix(c, V(.05, .04, .03), smooth((1.4 - eye) / .5) * G('cabeza'))


def masks(p, tag, lab):
    if tag == 'pico': return 0, 0
    if tag == 'plumon': return 0, 1
    G = lambda k: lab.get(k, 0)
    if HEN: return 0, np.clip(1 - G('pata') - G('cresta') - G('cabeza') * (p[:, 2] > .128) * .8 - G('timon') * smooth((-.125 - p[:, 2]) / .03) * .7, 0, 1)
    return 0, np.clip(1 - G('pata') - G('pierna') * smooth((.60 - p[:, 1]) / .06) - G('cabeza') * .3, 0, 1)


def charts(c, n):
    side = (c[:, 0] < 0) * 10; leg = (c[:, 1] < (.10 if HEN else .60)) & (np.abs(c[:, 0]) > .01); up = c[:, 1] > (.30 if HEN else 1.0); up &= c[:, 2] > 0; inner = n[:, 0] * np.sign(c[:, 0]) < 0; return side + np.where(leg, 2 + inner, np.where(up, 1, 0))


reset(); animal_lib.CACHE = A[1]; body = Body(bird(), NAMES); P0, P1 = pieces(body, 0), pieces(body, 1); used = [sum(len(p.f) for p in P) for P in (P0, P1)]
if HEN: dens = lambda p: np.clip(smooth((.10 - p[:, 1]) / .02) * .45 + smooth((p[:, 1] - .33) / .02) * (p[:, 2] > 0) * .7, 0, 1); kw = dict(vox=.0034, ao_dist=.16, uvscale=lambda c: 1 + .7 * smooth((c[:, 1] - .33) / .02) * (c[:, 2] > 0)); T = (1100, 420)
else: dens = lambda p: np.clip(smooth((.10 - p[:, 1]) / .04) * .5 + smooth((p[:, 1] - 1.0) / .1) * .5, 0, 1); kw = dict(vox=.0085, ao_dist=.5, uvscale=lambda c: 1 + .8 * smooth((c[:, 1] - 1.3) / .05)); T = (1900, 620)
M, jpg = figure(A[0], body, [(T[0] - used[0], P0), (T[1] - used[1], P1)], paint, masks, size=256 if HEN else 512, work=A[1], density=dens, quality=80 if HEN else 72, charts=charts, **kw)
pickle.dump(dict(name=A[0], joints=JOINTS, meshes=M, jpg=jpg), open(f'{A[1]}/{A[0]}.pkl', 'wb')); print('done', round(time.time() - T0_, 1), 's')
