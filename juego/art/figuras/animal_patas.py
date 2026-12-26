"""Skeleton and legs shared by the four legged animals."""
from animal_lib import *

LEG_F = ('humero', 'radio', 'cana', 'cuartilla', 'casco'); LEG_H = ('femur', 'tibia', 'tarso', 'cuartillat', 'cascot')


def skeleton(spine, fore, hind):
    """spine: [(name, parent, point)]; fore: six points (scapula, shoulder, elbow, knee, fetlock, coronet); hind: five (hip, stifle, hock, fetlock, coronet). Left side."""
    J = list(spine)
    for s, x in (('_i', 1), ('_d', -1)):
        for names, pts, root in ((('escapula',) + LEG_F, fore, 'pecho'), (LEG_H, hind, 'pelvis')):
            p = root
            for n, c in zip(names, pts): J.append((n + s, p, (c[0] * x, c[1], c[2]))); p = n + s
    return J


def limb(P, name, a, b, rows, w0, w1, k=.02, label='musculo', blend=.15, cap=.6):
    """Loft along a bone; w0/w1: weights at both ends, the middle belongs to `mid` = the common bone."""
    mid = {n: 1 for n in w0 if n in w1} or {list(w0)[-1]: 1}; P.append(Loft(name, a, b, [[t, 0, 0, w, f, bk] for t, w, f, bk in rows], [(0, w0), (blend, mid), (1 - blend, mid), (1, w1)], k=k, up=(0, 0, 1), label=label, cap=cap))


def legs(P, F, H, r, hoof, soft=.03, meat=1., dark='bajo'):
    """r: cannon half width; hoof: (half width, toe, heel, height). Volumes grow from those numbers."""
    j = lambda q: tuple(q); m = r * meat; _, sh, el, kn, fe, co = F; hip, st, ho, fh, ch = H; up = lambda q, d: (q[0], q[1] + d, q[2]); w, toe, heel, hh = hoof
    limb(P, 'antebrazo', up(el, r * 2.6), kn, [(0, m * 2.4, m * 3.3, m * 3.6), (.25, m * 2.3, m * 2.8, m * 3.1), (.6, m * 1.7, m * 1.9, m * 2.0), (.85, r * 1.45, r * 1.6, r * 1.6), (1, r * 1.5, r * 1.65, r * 1.6)], {'humero_i': .6, 'radio_i': .4}, {'radio_i': .5, 'cana_i': .5}, soft)
    P.append(Ball('rodilla', (kn[0], kn[1], kn[2] + r * .3), (r * 1.6, r * 2.1, r * 1.65), {'radio_i': .5, 'cana_i': .5}, .015, label=dark))
    limb(P, 'cana', kn, fe, [(0, r * 1.4, r * 1.5, r * 1.6), (.25, r * 1.1, r * 1.05, r * 1.45), (.6, r, r, r * 1.35), (1, r * 1.25, r * 1.2, r * 1.5)], {'radio_i': .4, 'cana_i': .6}, {'cana_i': .5, 'cuartilla_i': .5}, .012, dark)
    limb(P, 'muslo', up(hip, r * .5), st, [(0, m * 3.4, m * 5.2, m * 6), (.5, m * 3.5, m * 4.8, m * 6.4), (.85, m * 2.9, m * 3.7, m * 5), (1, m * 2.5, m * 3, m * 4)], {'pelvis': .5, 'femur_i': .5}, {'femur_i': .5, 'tibia_i': .5}, soft * 1.5, blend=.3)
    limb(P, 'pierna', st, ho, [(0, m * 2.6, m * 2.8, m * 4), (.3, m * 2.3, m * 2.4, m * 3.6), (.62, m * 1.7, m * 1.8, m * 2.4), (.86, r * 1.35, r * 1.5, r * 1.7), (1, r * 1.45, r * 1.6, r * 1.6)], {'femur_i': .5, 'tibia_i': .5}, {'tibia_i': .5, 'tarso_i': .5}, soft)
    heel_ = (ho[0], ho[1] + r * 2.0, ho[2] - r * 1.45); limb(P, 'garron', heel_, (ho[0], ho[1] - r * 1.5, ho[2] - r * .8), [(0, r * .75, r * .9, r * .7), (1, r, r * 1.2, r * .9)], {'tarso_i': .8, 'tibia_i': .2}, {'tarso_i': 1}, .015, dark)
    v = V(*st) - V(*ho); q = V(*heel_) + v * .30; limb(P, 'tendon', tuple(q), heel_, [(0, r * 1.2, r * 1.9, r * 1.3), (1, r * .8, r * 1.1, r * .8)], {'tibia_i': 1}, {'tibia_i': .6, 'tarso_i': .4}, .022)
    limb(P, 'canat', ho, fh, [(0, r * 1.45, r * 1.65, r * 1.7), (.22, r * 1.15, r * 1.15, r * 1.5), (.6, r, r * 1.05, r * 1.4), (1, r * 1.28, r * 1.25, r * 1.5)], {'tibia_i': .3, 'tarso_i': .7}, {'tarso_i': .5, 'cuartillat_i': .5}, .012, dark)
    for n, f, c, pa, ca, h in (('', fe, co, 'cana_i', 'cuartilla_i', 'casco_i'), ('t', fh, ch, 'tarso_i', 'cuartillat_i', 'cascot_i')):
        P.append(Ball('nudo' + n, f, (r * 1.32, r * 1.5, r * 1.6), {pa: .5, ca: .5}, .01, label=dark))
        limb(P, 'cuartilla' + n, f, c, [(0, r * 1.2, r * 1.25, r * 1.4), (.5, r * 1.1, r * 1.1, r * 1.25), (1, w * .85, toe * .62, heel * .8)], {pa: .4, ca: .6}, {ca: .4, h: .6}, .01, dark, .28)
        P.append(Loft('casco' + n, (c[0], hh, c[2] + .002), (c[0], 0, c[2] + hh * .22), [[0, 0, 0, w * .82, toe * .7, heel * .85], [.15, 0, 0, w * .9, toe * .78, heel * .92], [1, 0, 0, w, toe, heel]], [(0, {h: 1})], k=.005, up=(0, 0, 1), cap=.06, label='casco'))
