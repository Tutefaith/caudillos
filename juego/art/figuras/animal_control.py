"""Checks the animals against docs/figuras.md. uv run --with numpy animal_control.py <figuras dir> [name...]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from animal_glb import Figure

CLIPS = {'caballo': 'idle walk run graze hurt die', 'vaca': 'idle walk graze lie', 'buey': 'idle walk', 'oveja': 'idle walk graze', 'perro': 'idle walk', 'gallina': 'idle walk graze', 'nandu': 'idle walk graze'}
ATTR = {'POSITION', 'NORMAL', 'TEXCOORD_0', 'COLOR_0', 'JOINTS_0', 'WEIGHTS_0'}


def check(path):
    n = os.path.basename(path)[:-4]; f = Figure(path); d = f.doc; bad = []; ok = lambda c, m: None if c else bad.append(m)
    ok([m['name'] for m in d['meshes']] == [f'{n}_0', f'{n}_1'], 'mesh names'); ok(not d.get('extensionsRequired'), 'required extensions'); ok(len(d['materials']) == 1 and len(d['images']) == 1, 'one material, one texture')
    tris = [len(m['idx']) for m in f.meshes]; top = 4500 if n in ('caballo', 'vaca', 'buey') else 3500; ok(tris[0] <= top and tris[1] <= 900, f'triangles {tris}'); ok(len(f.joints) <= 48, 'bones'); W0 = f.pose(None, 0)
    for m, g in zip(f.meshes, d['meshes']):
        ok(set(g['primitives'][0]['attributes']) == ATTR, 'attributes'); ok(abs(m['WEIGHTS_0'].sum(1) - 1).max() < .01, 'weights do not add up to 1'); ok(m['idx'].max() < len(m['POSITION']), 'index out of range'); ok(abs(np.linalg.norm(m['NORMAL'], axis=1) - 1).max() < .01, 'normals')
        ok(abs(m['POSITION'][:, 1].min()) < .02, f"feet at y={m['POSITION'][:, 1].min():.3f}"); ok(m['TEXCOORD_0'].min() >= 0 and m['TEXCOORD_0'].max() <= 1, 'uv range')
        q = m['POSITION'][m['idx']]; fn = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); k = (fn * m['NORMAL'][m['idx']].sum(1)).sum(1) < 0; ok(k.mean() < .06, f'{m["name"]}: {k.mean():.1%} of the triangles look inwards')
    ok(sorted(f.clips) == sorted(CLIPS[n].split()), f'clips {sorted(f.clips)}'); ok(abs(f.skin(0, W0)[0] - f.meshes[0]['POSITION']).max() < 1e-4, 'bind pose')
    m = f.meshes[0]; feet = {}
    for j, b in enumerate(f.names):
        if b.startswith(('casco', 'pata')) and b[-2:] in ('_i', '_d'): feet[b] = np.nonzero((m['JOINTS_0'][:, 0] == j) & (m['POSITION'][:, 1] < .03 * m['POSITION'][:, 1].max()))[0]
    for l, g in enumerate(f.meshes):  # every foot of both models reaches the ground
        for b in feet:
            k = (g['WEIGHTS_0'] * (g['JOINTS_0'] == f.names.index(b))).sum(1) > .3; y = g['POSITION'][k, 1].min() if k.any() else 9; ok(abs(y) < .012, f'{n}_{l}: {b} at y={y:.3f}')
    info = {}
    for c, a in f.clips.items():
        L = a['length']; N = int(round(L * 30)); ok(abs(L * 30 - N) < 1e-3, f'{c} is not a whole number of frames'); P = np.stack([f.pose(c, i / 30) for i in range(N + 1)]); S = np.stack([f.skin(0, w)[0] for w in P]); low = S[..., 1].min(); info[c] = f'{L:.2f}s'
        ok(low > -.045, f'{c}: goes {-low:.3f} under the ground'); ok(abs(P[:, 0, :3, 3] - P[0, 0, :3, 3]).max() < 1e-6, f'{c}: the root moves')
        if c not in ('die', 'hurt'): ok(abs(S[0] - S[-1]).max() < .004, f'{c}: jump of {abs(S[0] - S[-1]).max():.3f} at the loop')
        if c in ('hurt',): ok(abs(S[0] - S[-1]).max() < .01, f'{c}: does not come back')
        if c == 'die': ok(abs(S[-1] - S[-4]).max() < .02, 'die: still moving at the end')
        jump = abs(np.diff(S, 2, axis=0)).max()
        if c in ('walk', 'run'):
            ok(a['stride'] is not None, f'{c}: no stride'); v = a['stride'] / L; info[c] += f" stride {a['stride']}"; worst = 0; ground_ = []
            for b, k in feet.items():
                for i in range(N):  # the sole has to move back with the ground
                    s0, s1 = S[i, k], S[i + 1, k]; on = (s0[:, 1] < .004) & (s1[:, 1] < .004)
                    if on.any(): q = np.maximum(s0[:, 1], s1[:, 1]).argmin(); worst = max(worst, abs((s1 - s0)[q, 2] + v / 30) * 30 / v)  # the point that touches
                ground_.append(np.mean(S[:-1, k, 1].min(1) < .012))
            ok(worst < .04, f'{c}: feet slide {worst:.1%} of the speed'); info[c] += f" slide {worst:.1%} duty {'/'.join(f'{x:.2f}' for x in ground_)}"
        elif c in ('idle', 'graze'):
            w = max([abs(np.diff(S[:, k], axis=0)[(S[:-1, k, 1] < .004) & (S[1:, k, 1] < .004)][:, [0, 2]]).max(initial=0) for k in feet.values() if len(k)] or [0]); ok(w < .02 * f.meshes[0]['POSITION'][:, 1].max() / 1.2 + .004, f'{c}: a planted foot moves {w:.3f} per frame')
    print(f"{n:8} tris {tris} verts {[len(x['POSITION']) for x in f.meshes]} bones {len(f.joints)} {os.path.getsize(path) / 1024:.0f} KB texture {len(f.raw(d['images'][0]['bufferView'])) / 1024:.0f} KB | " + ', '.join(f'{k} {v}' for k, v in info.items()))
    for b in bad: print('   FAIL', b)
    return not bad


if __name__ == '__main__':
    base = sys.argv[1]; names = sys.argv[2:] or list(CLIPS); r = [check(f'{base}/{n}.glb') for n in names if os.path.exists(f'{base}/{n}.glb') or print(n, 'MISSING')]; total = sum(os.path.getsize(f'{base}/{n}.glb') for n in CLIPS if os.path.exists(f'{base}/{n}.glb')); print(f'total {total / 1e6:.2f} MB', 'OK' if all(r) and len(r) == len(names) and total <= 1.5e6 else 'NOT OK'); sys.exit(not all(r))
