"""Criollo horse with its recado. blender -b -t 3 -P caballo.py -- <Poly Haven models dir> <output dir> <work dir>
The head comes from the CC0 bust `horse_head`; everything else is built here."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import animal_lib
from animal_lib import *

A = sys.argv[sys.argv.index('--') + 1:]
JOINTS = [('root', None, (0, 0, 0)), ('cuerpo', 'root', (0, .98, -.05)), ('pelvis', 'cuerpo', (0, 1.06, -.28)), ('pecho', 'cuerpo', (0, 1.0, .22)), ('silla', 'cuerpo', (0, 1.265, .07)),
          ('cuello1', 'pecho', (0, 1.0, .44)), ('cuello2', 'cuello1', (0, 1.17, .58)), ('cuello3', 'cuello2', (0, 1.325, .715)), ('cabeza', 'cuello3', (0, 1.475, .835)), ('mandibula', 'cabeza', (0, 1.42, .90)),
          ('oreja_i', 'cabeza', (.045, 1.555, .855)), ('oreja_d', 'cabeza', (-.045, 1.555, .855)), ('crin1', 'cuello1', (0, 1.26, .45)), ('crin2', 'cuello2', (0, 1.41, .59)), ('crin3', 'cuello3', (0, 1.53, .74)),
          ('cola1', 'pelvis', (0, 1.13, -.69)), ('cola2', 'cola1', (0, 1.02, -.80)), ('cola3', 'cola2', (0, .82, -.85)), ('cola4', 'cola3', (0, .60, -.86))]
FORE = [('escapula', 'pecho', (.09, 1.18, .34)), ('humero', 'escapula', (.115, .87, .52)), ('radio', 'humero', (.12, .72, .385)), ('cana', 'radio', (.115, .385, .40)), ('cuartilla', 'cana', (.115, .165, .388)), ('casco', 'cuartilla', (.115, .07, .43))]
HIND = [('femur', 'pelvis', (.105, 1.0, -.46)), ('tibia', 'femur', (.135, .73, -.32)), ('tarso', 'tibia', (.12, .50, -.605)), ('cuartillat', 'tarso', (.12, .17, -.588)), ('cascot', 'cuartillat', (.12, .07, -.543))]
SIDED = {n for n, _, _ in FORE + HIND}
for s, x in (('_i', 1), ('_d', -1)):
    JOINTS += [(n + s, p + s if p in SIDED else p, (c[0] * x, c[1], c[2])) for n, p, c in FORE + HIND]
NAMES = [j[0] for j in JOINTS]


def bust():
    """Left half of the bust's head, mirrored, turned to the axes of the game and placed on the neck."""
    p = f'{A[0]}/horse_head/horse_head.blend'
    with bpy.data.libraries.load(p) as (a, b): b.objects = a.objects
    o = [o for o in b.objects if o and o.type == 'MESH'][0]; bpy.context.scene.collection.objects.link(o)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data)
    for co, no in (((0, 0, 0), (-1, 0, 0)), ((0, 0, .262), (0, .3, -1)), ((0, -.062, .33), (0, 1, -.12))):
        r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_outer=True); bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary])
    m = bpy.data.meshes.new('h'); bm.faces.ensure_lookup_table(); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(m); q = bpy.data.objects.new('h', m); v, f = arrays(q); bpy.data.objects.remove(o); bpy.data.objects.remove(q)
    f = f[np.abs(v[f][:, :, 0]).max(1) > 1e-5]  # drop the cap on the midline
    n = len(v); v = np.concatenate([v, v * [-1, 1, 1]]); f = np.concatenate([f, f[:, ::-1] + n])
    q = np.stack([v[:, 0], v[:, 2] - .377, -(v[:, 1] + .085)], 1); a = .24; c, s = math.cos(a), math.sin(a); q = q * 3.12; q[:, 0] *= 1.06
    return np.stack([q[:, 0], q[:, 1] * c - q[:, 2] * s + 1.565, q[:, 1] * s + q[:, 2] * c + .835], 1), f


def onto(y, z, x=0):
    """A point of the bust's profile (its own y, z) placed on the horse."""
    y, z, c, s = z - .377, -(y + .085), math.cos(.24), math.sin(.24); return V(x, (y * c - z * s) * 3.12 + 1.565, (y * s + z * c) * 3.12 + .835)


NOSE, POLL, EYE, MOUTH, JAW, BRIDGE = onto(-.221, .300), onto(-.085, .372), onto(-.1365, .3475, .078), onto(-.1925, .2825), onto(-.0825, .30), onto(-.175, .3425)
HF = unit(NOSE - POLL); HD = V(0, HF[2] * -1, HF[1]); HD = HD if HD[1] < 0 else -HD  # along the face, and towards the chin


def parts():
    z0, z1 = -.72, .66; T = lambda z: (z - z0) / (z1 - z0)
    #        z, top, bottom, half width, height of the widest point, roundness up, down
    prof = [(-.72, 1.04, .90, .05, .97, 2, 2), (-.68, 1.13, .84, .105, .98, 2, 2), (-.60, 1.20, .78, .165, .98, 2, 2), (-.48, 1.245, .745, .20, .99, 2, 2.2), (-.34, 1.25, .715, .21, .98, 2.1, 2.2), (-.20, 1.222, .675, .222, .94, 2.2, 2.2), (-.04, 1.20, .635, .232, .91, 2.2, 2.2),
            (.10, 1.20, .615, .228, .90, 2.1, 2.2), (.22, 1.225, .61, .205, .89, 1.85, 2.1), (.32, 1.262, .62, .178, .88, 1.6, 2), (.42, 1.262, .65, .16, .88, 1.55, 2), (.52, 1.19, .70, .15, .89, 1.8, 2), (.60, 1.09, .76, .125, .90, 2, 2), (.66, 1.0, .83, .07, .91, 2, 2)]
    y0 = .92; rows = [[T(z), 0, m - y0, w, t - m, m - b, nu, nd] for z, t, b, w, m, nu, nd in prof]
    P = [Loft('tronco', (0, y0, z0), (0, y0, z1), rows, [(T(-.42), {'pelvis': 1}), (T(-.2), {'cuerpo': 1}), (T(.22), {'cuerpo': 1}), (T(.44), {'pecho': 1})], cap=.35)]
    P += [Loft('cuello', (0, 1.0, .40), (0, 1.47, .83), [[0, 0, 0, .145, .26, .27, 1.8, 2.2], [.25, 0, .008, .122, .22, .225, 1.6, 2.2], [.5, 0, .02, .099, .185, .182, 1.6, 2.2], [.75, 0, .018, .08, .153, .145, 1.7, 2.2], [1, 0, 0, .066, .115, .11, 2, 2.2]],
               [(0, {'pecho': 1}), (.12, {'pecho': .5, 'cuello1': .5}), (.32, {'cuello1': 1}), (.62, {'cuello2': 1}), (.92, {'cuello3': 1}), (1, {'cuello3': .6, 'cabeza': .4})], k=.07, cap=.3)]
    B = lambda n, c, r, w, k=.04, rot=0, rz=0, label=None: P.append(Ball(n, c, r, w, k, (rot, 0, rz), label or 'musculo'))
    # shoulder, chest and arm
    B('escapula', (.125, 1.0, .43), (.058, .235, .10), {'escapula_i': .6, 'pecho': .4}, .028, -.5)
    B('triceps', (.145, .82, .365), (.05, .125, .115), {'humero_i': .55, 'escapula_i': .25, 'pecho': .2}, .022, -.2)
    B('encuentro', (.105, .88, .545), (.062, .10, .072), {'humero_i': .5, 'escapula_i': .3, 'pecho': .2}, .04, -.3)
    B('pectoral', (.055, .80, .53), (.062, .11, .09), {'pecho': .8, 'humero_i': .2}, .05)
    # croup, thigh and buttock
    B('gluteo', (.105, 1.07, -.42), (.105, .135, .20), {'pelvis': .75, 'femur_i': .25}, .035, .15)
    B('isquios', (.105, .90, -.585), (.072, .215, .085), {'femur_i': .75, 'pelvis': .25}, .03, -.22)
    B('anca', (.165, 1.13, -.30), (.035, .05, .05), {'pelvis': 1}, .05)
    L = lambda *a, **k: P.append(Loft(*a, up=(0, 0, 1), **k))
    L('muslo', (.112, 1.02, -.45), (.135, .72, -.345), [[0, 0, 0, .085, .14, .16], [.5, 0, 0, .085, .125, .165], [.85, 0, 0, .07, .095, .125], [1, 0, 0, .06, .075, .10]], [(0, {'pelvis': .5, 'femur_i': .5}), (.35, {'femur_i': 1}), (.8, {'femur_i': 1}), (1, {'femur_i': .5, 'tibia_i': .5})], k=.05, label='musculo')
    L('pierna', (.137, .74, -.335), (.12, .50, -.605), [[0, 0, 0, .06, .065, .10], [.3, 0, 0, .054, .055, .088], [.6, 0, 0, .040, .044, .058], [.85, 0, 0, .031, .036, .038], [1, 0, 0, .032, .038, .036]], [(0, {'femur_i': .5, 'tibia_i': .5}), (.25, {'tibia_i': 1}), (.85, {'tibia_i': 1}), (1, {'tibia_i': .5, 'tarso_i': .5})], k=.035, label='musculo')
    L('tendon', (.128, .64, -.515), (.12, .565, -.668), [[0, 0, 0, .02, .03, .03], [1, 0, 0, .015, .018, .016]], [(0, {'tibia_i': 1}), (.7, {'tibia_i': 1}), (1, {'tibia_i': .6, 'tarso_i': .4})], k=.02, label='musculo')
    L('garron', (.12, .575, -.664), (.12, .46, -.632), [[0, 0, 0, .017, .02, .016], [1, 0, 0, .024, .03, .02]], [(0, {'tarso_i': .8, 'tibia_i': .2}), (1, {'tarso_i': 1})], k=.02, label='bajo')
    B('corvejon', (.12, .50, -.608), (.036, .052, .045), {'tarso_i': .5, 'tibia_i': .5}, .02, .1, label='bajo')
    L('canat', (.12, .50, -.612), (.12, .17, -.588), [[0, 0, 0, .032, .036, .038], [.2, 0, 0, .026, .026, .034], [.55, 0, 0, .021, .022, .031], [.85, 0, 0, .024, .024, .032], [1, 0, 0, .028, .028, .034]], [(0, {'tarso_i': .7, 'tibia_i': .3}), (.15, {'tarso_i': 1}), (.88, {'tarso_i': 1}), (1, {'tarso_i': .5, 'cuartillat_i': .5})], k=.015, label='bajo')
    # forearm, knee, cannon
    L('antebrazo', (.122, .78, .39), (.115, .385, .402), [[0, 0, 0, .058, .085, .095], [.2, 0, 0, .058, .070, .080], [.5, 0, 0, .046, .050, .054], [.8, 0, 0, .034, .036, .036], [1, 0, 0, .034, .036, .034]], [(0, {'humero_i': .6, 'radio_i': .4}), (.25, {'radio_i': 1}), (.86, {'radio_i': 1}), (1, {'radio_i': .5, 'cana_i': .5})], k=.035, label='musculo')
    B('rodilla', (.115, .39, .409), (.036, .05, .036), {'radio_i': .5, 'cana_i': .5}, .02, label='bajo')
    L('cana', (.115, .385, .402), (.115, .165, .39), [[0, 0, 0, .031, .032, .036], [.2, 0, 0, .025, .023, .034], [.55, 0, 0, .021, .021, .031], [.85, 0, 0, .024, .023, .033], [1, 0, 0, .027, .027, .034]], [(0, {'cana_i': .6, 'radio_i': .4}), (.14, {'cana_i': 1}), (.85, {'cana_i': 1}), (1, {'cana_i': .5, 'cuartilla_i': .5})], k=.015, label='bajo')
    for n, x, z, pa, ca, h in (('', .115, .388, 'cana_i', 'cuartilla_i', 'casco_i'), ('t', .12, -.588, 'tarso_i', 'cuartillat_i', 'cascot_i')):
        B('nudo' + n, (x, .165, z - .003), (.029, .034, .036), {pa: .5, ca: .5}, .012, label='bajo')
        L('cuartilla' + n, (x, .165, z), (x, .065, z + .045), [[0, 0, 0, .026, .027, .032], [.5, 0, 0, .025, .024, .027], [1, 0, 0, .036, .037, .036]], [(0, {pa: .4, ca: .6}), (.3, {ca: 1}), (.75, {ca: 1}), (1, {ca: .4, h: .6})], k=.012, label='bajo')
        L('casco' + n, (x, .072, z + .046), (x, 0, z + .062), [[0, 0, 0, .037, .040, .040], [.12, 0, 0, .041, .045, .043], [1, 0, 0, .050, .058, .047]], [(0, {h: 1})], k=.006, cap=.06, label='casco')
    v, f = bust(); H = Solid('cabeza', v, f, None, .012, fat=.003, cut=[(onto(0, .268), onto(0, .268 + .3) * 0 + (onto(.3, -.732) - onto(0, .268))), (onto(-.067, .33), onto(.933, .21) - onto(-.067, .33))])
    def hw(p, bones):
        W = np.zeros((len(p), len(bones))); up = p[:, 1] - (1.548 + (p[:, 2] - .84) * -.25); e = smooth(up / .035) * (np.abs(p[:, 0]) > .012); y = p - MOUTH; bk = unit(JAW - MOUTH + HD * .03); nr = V(0, -bk[2], bk[1]); nr = nr if nr[1] < 0 else -nr
        j = smooth((y @ nr + .004) / .016) * smooth((.24 - y @ bk) / .08) * .95; n = smooth((.02 - (p - V(0, 1.475, .835)) @ V(0, -.3, .95)) / .09) * .6 * (1 - e)
        W[:, bones.index('oreja_i')] = e; W[:, bones.index('mandibula')] = j * (1 - e); W[:, bones.index('cuello3')] = n * (1 - j); W[:, bones.index('cabeza')] = np.maximum(0, 1 - W.sum(1)); return W
    H.weights = hw; P.append(H); return P


# ---------------------------------------------------------------- hair and tack, built on the skin
def crest(body, n, a=.10, b=1.0):
    """Points along the top of the neck, from the withers to the poll."""
    s = np.linspace(a, b, n); C = V(0, 1.0, .40) + s[:, None] * V(0, .47, .43); up = unit(V(0, .43, -.47) + (1 - s[:, None]) * V(0, .12, .1)); return hit(body, C, np.repeat(up[None], n, 0) if up.ndim == 1 else up, .4), s


def mane(body, n, cols, side, rnd):
    P, s = crest(body, n); rows = []; ws = []
    for i in range(n):
        u = s[i]; ln = (.17 + .07 * math.sin(u * 3.1)) * (.72 + .5 * rnd.random()) * (1 if side < 0 else .75); nb = 'cuello1' if u < .38 else 'cuello2' if u < .72 else 'cuello3'; cb = 'crin1' if u < .38 else 'crin2' if u < .72 else 'crin3'
        row = [P[i] + V(0, .022, -.012) + V(-side * .004, 0, 0)]; w = [{nb: 1}]
        for j in range(1, cols):
            q = j / (cols - 1); y = P[i] + V(side * .03, .0, 0) + V(0, -1, -.28 + .1 * (rnd.random() - .5)) * ln * q; h = hit(body, V(0, y[1], y[2]), V(side, .0, 0), .3)[0]; h[0] += side * (.026 - .012 * q + .012 * rnd.random()); row.append(h); w.append({nb: 1 - .85 * q, cb: .85 * q})
        rows.append(row); ws.append(w)
    R = np.array(rows); p = sheet('crin', R if side > 0 else R[:, ::-1], ws if side > 0 else [w[::-1] for w in ws]); return p


def tail(lod):
    n, seg = (8, 6) if lod == 0 else (5, 4); rnd = np.random.RandomState(4); out = []; C = [(0, 1.135, -.665), (0, 1.12, -.735), (0, 1.03, -.805), (0, .90, -.845), (0, .74, -.862), (0, .58, -.862), (0, .44, -.852), (0, .31, -.83)]
    W = [{'pelvis': .6, 'cola1': .4}, {'cola1': 1}, {'cola1': .5, 'cola2': .5}, {'cola2': 1}, {'cola2': .4, 'cola3': .6}, {'cola3': .8, 'cola4': .2}, {'cola4': 1}, {'cola4': 1}]; R = [(.032, .03), (.036, .034), (.048, .042), (.062, .05), (.07, .055), (.066, .052), (.048, .04), (.008, .008)]
    k = np.round(np.linspace(0, 7, n)).astype(int); out.append(tube('cola', [C[i] for i in k], [R[i] for i in k], [W[i] for i in k], seg, up=(0, .2, 1), close=(False, True)))
    if lod == 0:
        for sx, dz, e in ((.05, -.02, .36), (-.055, -.015, .40), (.012, -.05, .27)):
            q = [np.array(C[i]) + V(sx * min(1, (i - 2) / 3), 0, dz * min(1, (i - 2) / 3)) for i in (3, 4, 5, 6)]; q.append(V(sx * 1.25, e, C[6][2] + dz * 1.3)); out.append(tube('cola', q, [(.03, .02), (.036, .028), (.034, .026), (.024, .02), .004], [W[3], W[4], W[5], W[6], W[7]], 4, up=(0, .2, 1), close=(False, True)))
    return out


def pad(body, tag, zs, spread, lift, cols, weight, y0=.93, rim=True, wob=0, seed=1, sag=0):
    """Blanket over the back: lift is the height over the skin at the middle; the border goes down to the skin."""
    rnd = np.random.RandomState(seed); n = len(zs); rows = []
    for i, z in enumerate(zs):
        s = spread[i] if np.ndim(spread) else spread; a = np.linspace(-s, s, cols); d = np.stack([np.sin(a), np.cos(a), np.zeros(cols)], 1); h = hit(body, np.repeat(V(0, y0, z)[None], cols, 0), d); edge = i in (0, n - 1)
        l = np.array([lift * (1 - .25 * abs(x) / s) if not (rim and (edge or j in (0, cols - 1))) else -.006 for j, x in enumerate(a)]) + (0 if edge else wob * (rnd.rand(cols) - .5)) * np.array([0 if j in (0, cols - 1) else 1 for j in range(cols)]); rows.append(h + d * l[:, None])
    R = np.array(rows); return sheet(tag, R[:, ::-1] if False else R, [weight] * n)


def band(body, tag, C, d1, d2, angles, wide, along, lift, weight, far=.6):
    """Strap around the figure in the plane d1-d2 through C."""
    a = np.asarray(angles); d = np.cos(a)[:, None] * V(*d1) + np.sin(a)[:, None] * V(*d2); rows = [hit(body, np.repeat((V(*C) + V(*along) * o)[None], len(a), 0), d, far) + unit(d) * (lift if abs(o) < .99 * wide else -.004) for o in (-wide, 0, wide)]
    if lift < .012: rows = [hit(body, np.repeat((V(*C) + V(*along) * o)[None], len(a), 0), d, far) + unit(d) * lift for o in (-wide, wide)]
    if abs(a[-1] - a[0]) < 5 and lift > .02:
        for q in rows: q[0] += (q[1] - q[0]) * .5 - unit(d[:1])[0] * lift * .8; q[-1] += (q[-2] - q[-1]) * .5 - unit(d[-1:])[0] * lift * .8
    return sheet(tag, np.array(rows), [weight] * len(rows))


def pieces(body, lod):
    r = np.random.RandomState(7); o = []; hi = lod == 0
    o += [orient(mane(body, 13 if hi else 6, 4 if hi else 3, s, r), body) for s in (-1, 1)]
    # forelock
    F = [(0, 1.60, .815), (0, 1.605, .87), (.008, 1.545, .945), (.012, 1.47, .985)]; o.append(tube('crin', F, [(.03, .016), (.034, .02), (.026, .013), (.004, .004)], [{'crin3': .3, 'cabeza': .7}] + [{'cabeza': 1}] * 3, 5 if hi else 4))
    o += tail(lod); c = {'cuerpo': 1}
    o.append(orient(pad(body, 'manta', [-.26, -.24, -.06, .12, .27, .29] if hi else [-.26, -.1, .12, .29], 1.95, .016 if hi else .035, 13 if hi else 7, c), body))
    o.append(orient(pad(body, 'cojinillo', [-.20, -.17, -.06, .06, .17, .235, .265] if hi else [-.20, -.1, .15, .265], [1.0, 1.12, 1.2, 1.22, 1.15, 1.05, .95] if hi else [1, 1.15, 1.15, 1], .062 if hi else .085, 11 if hi else 5, c, wob=.016), body))
    if hi:
        o.append(orient(band(body, 'cuero', (0, .93, .06), (0, 1, 0), (1, 0, 0), np.linspace(1.25, 2 * math.pi - 1.25, 15), .035, (0, 0, 1), .009, c), body))  # girth
        o.append(orient(band(body, 'cuero', (0, .93, .055), (0, 1, 0), (1, 0, 0), np.linspace(-1.23, 1.23, 9), .03, (0, 0, 1), .068, c), body))  # surcingle over the fleece
        hc = {'cabeza': 1}; fw, dn = HF, HD; C0 = (BRIDGE + MOUTH) / 2 - fw * .03; C1 = (POLL + JAW) / 2 + fw * .07
        o.append(orient(band(body, 'cuero', C0, dn, (1, 0, 0), np.linspace(0, 2 * math.pi, 9), .012, fw, .006, hc, .15), body))  # noseband
        o.append(orient(band(body, 'cuero', C1, -dn, (1, 0, 0), np.linspace(-1.9, 1.9, 9), .011, fw, .007, hc, .15), body))  # browband and cheeks
        for s in (1, -1):
            q = [hit(body, c, V(s, 0, 0), .2)[0] + V(s * .006, 0, 0) for c in (C1 + dn * .01, C1 * .5 + C0 * .5 + dn * .02, C0 + dn * .02)]; o.append(orient(sheet('cuero', [[a - dn * .011, a + dn * .011] for a in q], [hc] * 3), body))
    for s in (1, -1):  # reins resting on the withers
        b = hit(body, MOUTH - HF * .02 - HD * .01, V(s, 0, 0), .2)[0] + V(s * .008, 0, 0); q = [b, (b + V(s * .125, 1.27, .76)) / 2 + V(s * .01, -.03, 0)] + [hit(body, V(0, y, z), V(s, .1, 0), .3)[0] + V(s * .012, 0, 0) for y, z in ((1.27, .72), (1.27, .50))] + [V(s * .05, 1.285, .24)]
        o.append(tube('rienda', q, [.009] * 5 if hi else [.011] * 5, [{'cabeza': 1}, {'cuello3': .5, 'cabeza': .5}, {'cuello2': .7, 'cuello1': .3}, {'cuello1': .5, 'pecho': .5}, {'cuerpo': .8, 'pecho': .2}], 3))
    return o


# ---------------------------------------------------------------- paint
def paint(p, n, tag, lab, body):
    g = np.ones((len(p), 1)); hair = fbm(p * [1, .35, .35], 60, 2, 3)[:, None]; big = fbm(p, 5, 3, 1)[:, None]
    mix = lambda a, b, u: a * (1 - u) + np.asarray(b, float) * u
    if tag == 'cuerpo':
        cav = np.clip(cavity(body, p, n), .3, 1.25)[:, None]; c = g * .74 * (.86 + .28 * big) * (.93 + .14 * hair); c = c * (.52 + .5 * cav)
        c *= 1 - .16 * smooth((.75 - p[:, 1:2]) / .15) * (np.abs(n[:, 1:2]) > 0)  # belly
        low = np.clip(smooth((.47 - p[:, 1:2]) / .16) * (p[:, 2:3] > 0) + smooth((.56 - p[:, 1:2] + .08 * (big - .5)) / .16) * (p[:, 2:3] <= 0), 0, 1); c = mix(c, V(.15, .125, .11) * (.75 + .5 * hair) * (.6 + .45 * cav), low * .93)
        h = lab['cabeza'][:, None]; q = p - (NOSE + MOUTH) / 2; a = (q @ HF)[:, None] + .055; e = p - EYE; b = ((p - BRIDGE) @ HD)[:, None]
        c = mix(c, V(.17, .145, .135) * (.8 + .4 * big), h * smooth((a + .02 * hair) / .05) * .92)
        eye = np.linalg.norm((p * [1, 1, 1] - np.stack([np.sign(p[:, 0]) * .078, np.full(len(p), EYE[1]), np.full(len(p), EYE[2])], 1)) / [.05, .021, .024], axis=1)[:, None]; c = mix(c, V(.05, .04, .04), h * smooth((1.35 - eye) / .5)); c = mix(c, V(.10, .08, .07), h * .5 * smooth((2.1 - eye) / .8))
        c = mix(c, V(.2, .17, .16), h * smooth((p[:, 1:2] - 1.59) / .05) * (n[:, 2:3] > .2) * .7)  # inside of the ears
        star = np.linalg.norm(np.stack([p[:, 0], (p - EYE) @ HF + .01], 1) / [.022, .04], axis=1)[:, None]; c = mix(c, V(.88, .86, .82), h * (b < .03) * smooth((1.2 - star + .5 * (hair - .5)) / .3))
        k = lab['casco'][:, None]; c = mix(c, V(.25, .215, .19) * (.75 + .5 * fbm(p * [1, 4, 1], 40, 2, 9)[:, None]), k); return c
    strand = fbm(np.stack([p[:, 0] * 1.0 + p[:, 2] * .2, p[:, 1] * .06, p[:, 2]], 1), 95, 2, 5)[:, None]
    if tag in ('crin', 'cola'): return V(.155, .13, .115) * (.35 + 1.35 * strand) * (.85 + .3 * big)
    if tag == 'manta':
        e = np.minimum(np.abs(p[:, 2] + .25), np.abs(p[:, 2] - .28)); wv = .5 + .5 * np.sin(p[:, 2] * 520) * np.sin(np.arctan2(p[:, 0], p[:, 1] - .93) * 150); c = g * .70 * (.82 + .2 * wv[:, None] + .2 * big); a = np.abs(np.arctan2(p[:, 0], p[:, 1] - .93))
        s = ((e > .028) & (e < .046))[:, None] | ((a > 1.72) & (a < 1.80))[:, None]; return np.where(s, V(.86, .82, .72) * (.85 + .3 * big), c)
    if tag == 'cojinillo':
        l = fbm(p, 42, 3, 11)[:, None]; return V(.80, .73, .60) * (.45 + .85 * l) * (.8 + .35 * big)
    l = fbm(p, 30, 3, 13)[:, None]; return V(.36, .20, .115) * (.55 + .9 * l)


def masks(p, tag, lab):
    if tag == 'cuerpo':
        low = smooth((.44 - p[:, 1]) / .16) * (p[:, 2] > 0) + smooth((.53 - p[:, 1]) / .16) * (p[:, 2] <= 0)
        return 0, np.clip((1 - .75 * np.clip(low, 0, 1)) * (1 - lab['casco']), 0, 1)
    return {'manta': (1, 0), 'crin': (0, .25), 'cola': (0, .25)}.get(tag, (0, 0))


def charts(c, n):
    """Texture islands: trunk and neck, head, and the outer and inner face of every leg; left and right apart."""
    side = (c[:, 0] < 0) * 10; leg = (c[:, 1] < np.where(c[:, 2] > 0, .66, .68)); k = np.where((c - POLL) @ HF > -.01 + .10 * smooth((POLL[1] - .05 - c[:, 1]) / .2), 1, 0); inner = n[:, 0] * np.sign(c[:, 0]) < 0
    return side + np.where(leg, 2 + (c[:, 2] > 0) * 2 + inner, k)


if __name__ == '__main__':
    import pickle, time
    t0 = time.time(); animal_lib.CACHE = A[2]; reset(); body = Body(parts(), NAMES)
    legs = lambda p: np.clip(smooth((.62 - p[:, 1]) / .1) * .75 + smooth((p[:, 2] - .85) / .05) * smooth((p[:, 1] - 1.0) / .1) * .7 + smooth((p[:, 1] - 1.55) / .03) * .3, 0, 1)
    P0, P1 = pieces(body, 0), pieces(body, 1); used = [sum(len(p.f) for p in P) for P in (P0, P1)]; print('pieces', used)
    M, jpg = figure('caballo', body, [(4480 - used[0], P0), (895 - used[1], P1)], paint, masks, size=1024 if len(A) < 4 else int(A[3]), vox=.011, work=A[2], density=legs, uvscale=lambda c: 1 + .5 * smooth((c[:, 2] - .85) / .1) * smooth((c[:, 1] - 1) / .1), charts=charts)
    pickle.dump(dict(name='caballo', joints=JOINTS, meshes=M, jpg=jpg), open(f'{A[2]}/caballo.pkl', 'wb')); print('done', round(time.time() - t0, 1), 's')
