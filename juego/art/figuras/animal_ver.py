"""Contact sheets and frame strips of a GLB from the game camera, drawn by a small software rasteriser.
uv run --with numpy,numba,pillow animal_ver.py <file.glb> <out dir> [sheet|strip clip|side clip|real]"""
import sys, os, io, math
import numpy as np
from numba import njit
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animal_glb import Figure

SUN = np.array([-25, 33, 17.]); SUN /= np.linalg.norm(SUN)
COATS = {'caballo': [(.42, .25, .14), (.80, .77, .72), (.16, .12, .10), (.62, .36, .18), (.72, .55, .33)], 'vaca': [(.55, .28, .14), (.80, .74, .64), (.2, .15, .13)],
         'buey': [(.72, .6, .45), (.42, .27, .17)], 'perro': [(.6, .42, .24), (.2, .17, .15)], 'oveja': [(.74, .71, .64), (.45, .36, .29)], 'gallina': [(.55, .3, .15), (.9, .86, .8)], 'nandu': [(.62, .55, .48)]}


@njit(cache=True)
def raster(P, idx, W, H, zb, ib, bc):
    for t in range(len(idx)):
        a, b, c = P[idx[t, 0]], P[idx[t, 1]], P[idx[t, 2]]
        d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(d) < 1e-9: continue
        x0 = max(0, int(math.floor(min(a[0], b[0], c[0])))); x1 = min(W - 1, int(math.ceil(max(a[0], b[0], c[0]))))
        y0 = max(0, int(math.floor(min(a[1], b[1], c[1])))); y1 = min(H - 1, int(math.ceil(max(a[1], b[1], c[1]))))
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                px, py = x + .5, y + .5
                v = ((px - a[0]) * (c[1] - a[1]) - (py - a[1]) * (c[0] - a[0])) / d; w = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) / d; u = 1 - v - w
                if u < 0 or v < 0 or w < 0: continue
                z = u * a[2] + v * b[2] + w * c[2]
                if z > zb[y, x]:
                    zb[y, x] = z; ib[y, x] = t; bc[y, x, 0] = u; bc[y, x, 1] = v; bc[y, x, 2] = w


def basis(up, away):
    f = np.asarray(away, float); f /= np.linalg.norm(f); r = np.cross(up, f); r /= np.linalg.norm(r); return np.stack([r, np.cross(f, r), f])


GAME = np.stack([[1, 0, 0], [0, .733, -.680], [0, .680, .733]])
SBASE = basis([0, 1, 0], SUN)


def shot(fig, clip=None, t=0, yaw=0, px=100, size=None, lod=0, coat=(.6, .4, .25), team=(.75, .5, .15), view=GAME, ss=3, look=.55, ground=(.40, .37, .24), raw=False):
    """One picture; px = pixels per unit, yaw = heading (0 looks at the camera, 90 to the right)."""
    W, H = size or (int(px * 2.8), int(px * 2.4)); W *= ss; H *= ss; s = px * ss
    v, n = fig.skin(lod, fig.pose(clip, t)); m = fig.meshes[lod]; idx = m['idx']; c, si = math.cos(yaw), math.sin(yaw)
    Ry = np.array([[c, 0, si], [0, 1, 0], [-si, 0, c]]); v = v @ Ry.T; n = n @ Ry.T
    def proj(p, B, s, W, H, look): q = (p - np.array([0, look, 0])) @ B.T; return np.stack([W / 2 + q[:, 0] * s, H / 2 - q[:, 1] * s, q[:, 2]], 1)
    zb = np.full((H, W), -1e9); ib = np.full((H, W), -1, np.int32); bc = np.zeros((H, W, 3)); raster(proj(v, view, s, W, H, look), idx, W, H, zb, ib, bc)
    N = 512; ss_ = N / 3.6; sz = np.full((N, N), -1e9); raster(proj(v, SBASE, ss_, N, N, look), idx, N, N, sz, np.full((N, N), -1, np.int32), np.zeros((N, N, 3)))
    def lit(p):
        q = proj(p, SBASE, ss_, N, N, look); o = np.zeros(len(p))
        for dx, dy in ((0, 0), (1.5, 0), (-1.5, 0), (0, 1.5), (0, -1.5)):
            i = np.clip((q[:, 1] + dy).astype(int), 0, N - 1); j = np.clip((q[:, 0] + dx).astype(int), 0, N - 1); o += sz[i, j] < q[:, 2] + .035
        return o / 5
    yy, xx = np.mgrid[0:H, 0:W]; ry = -(yy + .5 - H / 2) / s; rx = (xx + .5 - W / 2) / s
    out = np.empty((H, W, 3)); g = np.array(ground)
    if view[1, 1] < .999:  # ground plane y = 0 under the camera ray
        o = np.array([0, look, 0]) + rx[..., None] * view[0] + ry[..., None] * view[1]; k = -o[..., 1] / view[2, 1]; gp = o + k[..., None] * view[2]
        out[:] = g * (.42 + .62 * lit(gp.reshape(-1, 3)).reshape(H, W))[..., None]
    else:
        gy = look + ry; out[:] = np.where(gy[..., None] < 0, g * .75, np.array([.62, .64, .62]))
    k = ib >= 0; tri = idx[ib[k]]; b = bc[k]; f = lambda a: (a[tri] * b[..., None]).sum(1)
    nn = f(n); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9; uv = f(m['TEXCOORD_0']); col = f(m['COLOR_0'])
    if not hasattr(fig, 'tex'):
        im = fig.doc['images'][0]; fig.tex = np.asarray(Image.open(io.BytesIO(fig.raw(im['bufferView']))).convert('RGB'), float) / 255
        fig.mips = [fig.tex]
        while len(fig.mips[-1]) > 16: a = fig.mips[-1]; fig.mips.append((a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4)
    tx = fig.mips[int(np.clip(round(math.log2(len(fig.tex) / 2.2 / s)), 0, len(fig.mips) - 1))]; th, tw = tx.shape[:2]
    u = np.clip(uv[:, 0] * tw - .5, 0, tw - 1.001); w = np.clip(uv[:, 1] * th - .5, 0, th - 1.001); i, j = w.astype(int), u.astype(int); fu, fw = (u - j)[:, None], (w - i)[:, None]
    al = ((tx[i, j] * (1 - fu) + tx[i, j + 1] * fu) * (1 - fw) + (tx[i + 1, j] * (1 - fu) + tx[i + 1, j + 1] * fu) * fw) ** 2.2
    if raw: al[:] = .5
    else:
        for ch, tint in ((0, team), (1, coat)): al = al * (1 + col[:, ch:ch + 1] * (np.array(tint) ** 1.6 / .55 - 1))
    ao = col[:, 2:3]; sh = np.clip(nn @ SUN, 0, 1) * lit(f(v)); sky = .5 + .5 * nn[:, 1]
    out = out ** 1.0
    lin = al * (1.75 * sh[:, None] * np.array([1, .93, .82]) * (.5 + .5 * ao) + (.16 + .5 * sky)[:, None] * ao * np.array([.86, .95, 1.1]))
    out[k] = np.clip(lin, 0, 1) ** (1 / 2.2)
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).resize((W // ss, H // ss), Image.LANCZOS)


SIDE = np.stack([[0, 0, -1.], [0, 1, 0], [1, 0, 0]]); FRONT = np.stack([[1., 0, 0], [0, 1, 0], [0, 0, 1]]); TOP = np.stack([[0, 0, -1.], [-1, 0, 0], [0, 1, 0]])


def grid(ims, cols, labels=None):
    w, h = ims[0].size; r = -(-len(ims) // cols); o = Image.new('RGB', (w * cols, h * r)); d = ImageDraw.Draw(o)
    for i, im in enumerate(ims):
        o.paste(im, (i % cols * w, i // cols * h))
        if labels: d.text((i % cols * w + 4, i // cols * h + 2), labels[i], fill=(255, 240, 200))
    return o


if __name__ == '__main__':
    path, out, mode = sys.argv[1:4]; a = sys.argv[4:]; fig = Figure(path); name = os.path.basename(path)[:-4]; coats = COATS[name]; os.makedirs(out, exist_ok=True)
    hgt = fig.meshes[0]['POSITION'][:, 1].max(); ln = np.ptp(fig.meshes[0]['POSITION'][:, 2]); u = max(ln, hgt); look = hgt * .42
    if mode == 'model':  # rest pose: orthographic views plus the game camera, plain clay on the second row
        p = 500 / u / 1.08; sz = (500, 500); ims = [shot(fig, None, 0, y, p, sz, coat=coats[0], view=v, look=hgt * .5, raw=r, ss=2) for r in (0, 1) for v, y in ((SIDE, 0), (FRONT, 0), (FRONT, math.pi), (GAME, .8))]
        grid(ims, 4).save(f'{out}/{name}_model.png')
    if mode == 'sheet':  # eight headings at 4x and both levels of detail
        p = 200 / u * 1.05; sz = (300, 270); ims = [shot(fig, a[0] if a else None, float(a[1]) if len(a) > 1 else 0, i * math.pi / 4, p, sz, lod=l, coat=coats[i % len(coats)], look=look) for l in (0, 1) for i in range(8)]
        grid(ims, 4).save(f'{out}/{name}_sheet.png')
    if mode == 'real':  # every clip at the size it has in the game
        p = float(a[0]) if a else 52; w = int(u * p * 1.5); ims = []; cl = list(fig.clips); 
        for c in cl: ims += [shot(fig, c, fig.clips[c]['length'] * i / 12, .9 + .5 * (i % 2), p, (w, w), coat=coats[i % len(coats)], lod=0, look=look) for i in range(12)]
        grid(ims, 12).save(f'{out}/{name}_real.png')
    if mode in ('strip', 'side'):  # consecutive frames of one clip
        c = a[0]; n = int(a[1]) if len(a) > 1 else 16; L = fig.clips[c]['length']; p = 190 / u; sz = (int(p * u * 1.25), int(p * max(hgt * 1.25, u * .95)))
        ts = [L * i / n for i in range(n)] if c in ('walk', 'run') else [L * i / (n - 1) for i in range(n)]
        ims = [shot(fig, c, t, float(a[2]) if len(a) > 2 else .9, p, sz, coat=coats[0], view=SIDE if mode == 'side' else GAME, look=hgt * .47 if mode == 'side' else look, ss=2) if mode == 'strip' else
               shot(fig, c, t, 0, p, sz, coat=coats[0], view=SIDE, look=hgt * .47, ss=2) for t in ts]
        grid(ims, 8, [f'{t * 30:.0f}' for t in ts]).save(f'{out}/{name}_{mode}_{c}.png')
