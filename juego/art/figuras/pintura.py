# Painter: colour of every texel from its place on the body, the cloth's folds and real CC0 fabric scans.
import bpy, os
import numpy as np
PH = None  # Poly Haven textures
_tex = {}
def scan(name):
    """Albedo of a scan as contrast around 1, tiling."""
    if name not in _tex:
        d = f'{PH}/{name}'; f = next((x for x in sorted(os.listdir(d)) if 'diff' in x.lower() or 'col' in x.lower()), None); im = bpy.data.images.load(f'{d}/{f}'); w, h = im.size; a = np.empty(w * h * im.channels, np.float32); im.pixels.foreach_get(a)
        a = a.reshape(h, w, im.channels)[:, :, :3].mean(2); k = max(1, w // 512); a = a[:h // k * k, :w // k * k].reshape(h // k, k, w // k, k).mean((1, 3)); _tex[name] = a / a.mean()
    return _tex[name]
def weave(name, uv, size, k=1):
    t = scan(name); h, w = t.shape; return 1 + (t[(uv[:, 1] / size * h).astype(int) % h, (uv[:, 0] / size * w).astype(int) % w] - 1) * k
def _hash(i): i = i.astype(np.int64); x = (i[..., 0] * 374761393 + i[..., 1] * 668265263 + i[..., 2] * 2147483647) & 0xffffffff; x = ((x ^ (x >> 13)) * 1274126177) & 0xffffffff; return ((x ^ (x >> 16)) & 0xffff) / 65535.
def noise(p, f, octaves=3, seed=0):
    """Smooth value noise, about 0..1."""
    out = 0; amp = 1; tot = 0; p = p * f + seed * 17.3 + 100
    for _ in range(octaves):
        i = np.floor(p); t = p - i; t = t * t * (3 - 2 * t); s = 0
        for a in range(8): o = np.array([a & 1, a >> 1 & 1, a >> 2]); s = s + _hash(i + o) * np.prod(np.where(o, t, 1 - t), 1)
        out = out + s * amp; tot += amp; amp *= .5; p = p * 2.03 + 11.7
    return out / tot
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def hexa(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def mix(a, b, t): t = np.asarray(t); t = t[:, None] if t.ndim == 1 else t; return a * (1 - t) + b * t
def cloth(c, color, scan_name='wool_boucle', size=.35, k=.4, wear=.1, dirt=.35, dirt_top=.45, fold=1.):
    """Dyed fabric: weave, uneven dye, darker folds, faded ridges and dust from the ground."""
    n = len(c.p); base = np.tile(hexa(color), (n, 1)) if isinstance(color, str) else color
    k = k * .45
    L = weave(scan_name, c.uv, size * .8, k) * (1 + (noise(c.p * [1, .5, 1], 34, 2, 6) - .5) * .16) * (1 + (noise(c.p, 9, 3, 1) - .5) * .22) * (1 - fold * .55 * (1 - c.ao)) * (1 + .5 * fold * np.clip(c.cav, -.5, .4))
    out = base * L[:, None]; out = mix(out, out * .5 + .5 * out.mean(1, keepdims=True) + .06, np.clip(wear * ss(.05, .35, c.cav) * 3, 0, .5))
    d = dirt * ss(dirt_top, .02, c.p[:, 1] + (noise(c.p, 14, 2, 3) - .5) * .25); return mix(out, hexa('7a6248') * (.75 + .35 * noise(c.p, 30, 2, 5))[:, None], d)
def leather(c, color, size=.25, k=.8, dirt=.35, dirt_top=.2):
    out = hexa(color) * (weave('brown_leather', c.uv, size, k) * (1 + (noise(c.p, 16, 3, 2) - .5) * .4) * (1 - .6 * (1 - c.ao)) * (1 + .8 * np.clip(c.cav, -.5, .5)))[:, None]
    return mix(out, hexa('7a6248'), dirt * ss(dirt_top, .0, c.p[:, 1] + (noise(c.p, 20, 2, 3) - .5) * .1))
def metal(c, color='b9bcc0'):
    return hexa(color) * (.8 + .45 * noise(c.p, 22, 3, 7) - .25 * (1 - c.ao))[:, None]
def wood(c, color='8a5a34', size=.4): return hexa(color) * (weave('rough_wood', c.uv[:, ::-1], size, .6) * (.85 + .35 * noise(c.p * [9, 1, 9], 6, 2, 8)))[:, None]
def hair(c, color='2a1a10'):
    s = noise(np.stack([c.uv[:, 0] * 150, c.p[:, 1] * 9, c.uv[:, 0] * 40], 1), 1, 3, 4); return hexa(color) * (.55 + 1.0 * s * (.6 + .4 * c.ao))[:, None]
