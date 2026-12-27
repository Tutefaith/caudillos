"""The painting itself: a window of the map at 64 pixels per cell, as light,
colour and relief. Water is not here, the game draws it on top."""
import json, numpy as np
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage as nd
from malla import *

P = 64
W, H = COLS * P, ROWS * P
# Ground colour of each region of life, its woods and how much of it they take
# where today there are fields.
LIFE = {
    576: ((176, 168, 112), (92, 106, 62), .02),   # humid pampas
    575: ((178, 158, 104), (98, 104, 56), .22),   # espinal
    574: ((156, 158, 102), (82, 102, 56), .06),   # Banda Oriental
    586: ((152, 154, 98), (78, 102, 54), .15),   # Mesopotamia
    585: ((128, 142, 84), (74, 100, 56), .25),   # Paraná delta and banks
    571: ((138, 142, 78), (70, 94, 50), .45),    # humid Chaco
    569: ((152, 138, 82), (92, 98, 52), .7),     # dry Chaco
    592: ((190, 152, 104), (120, 108, 62), .03), # high Monte
    577: ((188, 154, 104), (122, 110, 64), .02), # low Monte
    578: ((190, 166, 122), (112, 108, 66), 0),   # Patagonian steppe
    595: ((178, 150, 114), (108, 104, 64), 0),   # southern Andes
    587: ((196, 164, 122), (120, 110, 68), 0),   # dry puna
    588: ((184, 156, 110), (116, 108, 64), 0),   # puna
    589: ((168, 150, 100), (100, 104, 60), .03), # wet puna
    598: ((208, 172, 126), (130, 116, 72), 0),   # Atacama
    608: ((204, 172, 126), (130, 116, 72), 0),
    596: ((168, 148, 90), (94, 100, 54), .2),    # Chilean matorral
    563: ((120, 126, 74), (62, 84, 48), .8),     # Valdivian forest
    504: ((126, 128, 72), (62, 86, 44), .75),    # southern Yungas
    444: ((120, 126, 70), (58, 84, 44), .8),     # Bolivian Yungas
    493: ((120, 126, 70), (58, 84, 44), .8),
    523: ((156, 138, 84), (92, 100, 54), .3),    # dry valleys
    529: ((138, 136, 74), (76, 96, 48), .75),    # Chiquitos
    565: ((144, 148, 80), (72, 96, 48), .2),     # Moxos
    505: ((116, 126, 66), (56, 82, 42), .9),
    476: ((116, 126, 66), (56, 82, 42), .9),
    567: ((162, 146, 80), (92, 104, 54), .35),   # cerrado
    566: ((162, 146, 86), (92, 104, 54), .2),
    584: ((126, 142, 84), (76, 100, 54), .25),   # Pantanal
    439: ((130, 134, 72), (66, 90, 46), .85),    # Paraná forest
    440: ((134, 138, 78), (70, 94, 50), .7),     # araucarias
    441: ((144, 142, 84), (78, 100, 54), .4),
    443: ((130, 134, 72), (66, 90, 46), .8),
    500: ((120, 130, 70), (58, 84, 46), .9),     # Serra do Mar
    616: ((130, 138, 82), (70, 96, 54), .6),
    0: ((186, 162, 128), (110, 104, 64), 0),
}
LIGHT = np.array([-1, -1.15, 1.25]) / np.linalg.norm([1, 1.15, 1.25])  # from the north-west
# Snow line, in metres, by latitude, from the peaks of the north to Bariloche.
SNOW = ([14, 18, 22, 27, 30, 32, 34, 36, 38, 42], [5150, 5350, 5750, 5700, 5000, 4250, 3400, 2650, 2150, 1700])
rng = np.random.default_rng(1829)
LATTICE = [rng.random((512, 512)).astype("f4") for _ in range(6)]

class Painter:
    def __init__(self, root, age=.4):
        self.age = age
        self.alto = np.load(f"{root}/alto.npy", mmap_mode="r")
        self.suelo = np.load(f"{root}/suelo.npy", mmap_mode="r")
        self.vida = np.load(f"{root}/vida.npy", mmap_mode="r")
        self.land, self.kind, _ = country()
        salt = json.load(open(f"{root}/vec/ne_10m_playas.geojson"))["features"]
        self.salt = rasterize([(f["geometry"], 255) for f in salt], (ROWS * 16, COLS * 16),
                              transform=from_origin(WEST, NORTH, DLON / 16, DLAT / 16), dtype="uint8")
        # Foreign land is what no province holds, not the cells of the coast.
        wet = np.unpackbits(np.load(f"{root}/agua-limpia.npy"), 1)
        cy, cx = [np.floor((np.arange(n) + .5) * d * 750).astype(int) for n, d in ((ROWS, DLAT), (COLS, DLON))]
        sea = nd.uniform_filter(wet[::8, ::8].astype("f4"), 11)[cy // 8][:, cx // 8] > .45
        lab, n = nd.label((self.land == 0) & ~sea)
        big = np.bincount(lab.ravel()) > 60; big[0] = False
        self.inside = nd.zoom(nd.gaussian_filter((~big[lab]).astype("f4"), 1), 4, order=1)
        base = np.array([LIFE.get(i, LIFE[0])[0] for i in range(700)], "f4")
        wood = np.array([LIFE.get(i, LIFE[0])[1] for i in range(700)], "f4")
        self.tables = base, wood, np.array([LIFE.get(i, LIFE[0])[2] for i in range(700)], "f4")

    def noise(self, y, x, size, which=0):
        """Soft noise from 0 to 1, with bumps of `size` pixels, anywhere on the map."""
        n = LATTICE[which]
        return nd.map_coordinates(n, np.meshgrid(y / size, x / size, indexing="ij"), order=2, mode="grid-wrap").astype("f4")

    def window(self, y0, y1, x0, x1):
        """RGB, 0 to 255, of a window with its own margin around."""
        M = 128
        ys, xs = np.arange(y0 - M, y1 + M), np.arange(x0 - M, x1 + M)
        cy, cx = np.clip(ys, 0, H - 1), np.clip(xs, 0, W - 1)
        z = np.asarray(self.alto[cy[0]:cy[-1] + 1, cx[0]:cx[-1] + 1])[cy - cy[0]][:, cx - cx[0]]
        z = np.maximum(z, 0)
        lat = -(NORTH - (ys + .5) * DLAT / P)
        n1, n2 = self.noise(ys, xs, 90, 0), self.noise(ys, xs, 23, 1)
        n3, n4 = self.noise(ys, xs, 7, 2), self.noise(ys, xs, 300, 3)

        # Relief: three sizes of brush. Low hills are pushed up, high ones held back.
        soft = nd.gaussian_filter(z, 10)
        rough = np.sqrt(np.maximum(nd.gaussian_filter((z - soft) ** 2, 24), 0))
        fine = step(9, 50, rough)
        light, steep = 0, 0
        for size, weight, lift in ((1.1, .46, fine), (3.2, .32, .25 + .75 * fine), (11, .34, 1)):
            s = nd.gaussian_filter(z, size)
            gy, gx = np.gradient(s)
            gy, gx = gy / 190, gx / 180
            g = np.hypot(gx, gy) + 1e-6
            k = 2.05 * g ** .55 / g * step(.0008, .007, g) * lift
            nx, ny = -gx * k, -gy * k
            shade = (nx * LIGHT[0] + ny * LIGHT[1] + LIGHT[2]) / np.sqrt(nx * nx + ny * ny + 1)
            light = light + weight * (shade / LIGHT[2] - 1)
            steep = steep + weight * np.minimum(1, g * k)
        # Valleys sink and ridges catch the light.
        ridge = np.clip((nd.gaussian_filter(z, 3) - nd.gaussian_filter(z, 22)) / 420, -1, 1)

        # Ground, with the edges between regions broken by hand.
        j = 40
        wy = np.clip(((ys[:, None] + (n2 - .5) * j + (n1 - .5) * 3 * j) / 2).astype(int), 0, H // 2 - 1)
        wx = np.clip(((xs[None, :] + (n3 - .5) * j * .5 + (n1.mean() - n1) * 3 * j + (n2 - .5) * j) / 2).astype(int), 0, W // 2 - 1)
        eco = self.vida[wy, wx]
        base, wood, wild = self.tables
        blur = lambda a, s: np.stack([nd.gaussian_filter(a[..., i], s) for i in range(3)], -1)
        col, leaf = blur(base[eco], 14), blur(wood[eco], 14)
        wild = nd.gaussian_filter(wild[eco], 14)
        ky, kx = np.clip(ys // 2, 0, H // 2 - 1), np.clip(xs // 2, 0, W // 2 - 1)
        ra, rb, ca, cb = ky[0], ky[-1] + 1, kx[0], kx[-1] + 1
        layer = lambda i: nd.gaussian_filter(np.asarray(self.suelo[i, ra:rb, ca:cb])[ky - ra][:, kx - ca].astype("f4") / 255, 1.3)
        tree, shrub, grass, crop, town, bare, ice, wet_, marsh = [layer(i) for i in range(9)]
        tilled = unit(crop + town + grass * wild)
        patch = unit((n2 * .55 + n3 * .45 - .5) * 3 + .5)
        trees = unit(tree + tilled * wild * (.55 + .9 * patch))
        trees = nd.gaussian_filter(trees, 1.2)
        trees = unit(trees * (.72 + .5 * n3))
        col = col + ((n1 - .5) * 9 + (n2 - .5) * 9 + (n4 - .5) * 15)[..., None] * np.array([1, .92, .7], "f4")
        dry = step(.25, .95, nd.gaussian_filter(bare, 5))[..., None]
        col = col + (np.array([214, 184, 140], "f4") - col) * dry * .45
        col = col + (leaf * (.86 + .3 * n3[..., None]) - col) * (trees * .82)[..., None]
        swamp = step(.12, .7, nd.gaussian_filter(marsh, 2.2) * (.75 + .5 * n3))[..., None]
        col = col + (np.array([112, 134, 98], "f4") - col) * swamp * .5
        # Heights turn to rock, then snow.
        rock = step(1700, 4300, z + (n2 - .5) * 700)[..., None] * step(.1, .6, steep)[..., None]
        col = col + (np.array([150, 124, 100], "f4") - col) * rock * .55
        line = np.interp(lat, *SNOW).astype("f4")[:, None]
        cold = z - line + (n3 - .5) * 420 + (n2 - .5) * 420 + ridge * 260 + 150
        snow = unit(np.maximum(step(-60, 420, cold), step(.35, .8, ice) * (z > 900)))
        # Salt flats.
        sy, sx = np.clip(ys // 4, 0, ROWS * 16 - 1), np.clip(xs // 4, 0, COLS * 16 - 1)
        salt = nd.gaussian_filter(self.salt[sy][:, sx].astype("f4") / 255, 3)
        salt = step(.35, .75, salt + (n3 - .5) * .25) * (1 - step(.02, .12, steep)) * step(.2, .7, bare + wet_ + ice)
        col = col + (np.array([232, 222, 198], "f4") - col) * (salt * .9)[..., None]

        # Light goes on in colour: warm where the sun hits, violet brown in shadow.
        lum = 1 + light * .95 + ridge * .16
        lit, dark = unit(lum - 1)[..., None], unit(1 - lum)[..., None]
        col = col * (1 - dark * np.array([.66, .71, .66], "f4")) + (np.array([255, 236, 196], "f4") - col) * lit * .62
        white = np.array([240, 236, 226], "f4") * (1 - dark * np.array([.5, .44, .36], "f4"))
        col = col + (white - col) * snow[..., None] * .95
        # One hand painted it all: colours lean on the same old varnish.
        tone = col @ np.array([.3, .56, .14], "f4")
        aged = tone[..., None] * np.array([1.1, .985, .735], "f4") + np.array([6, 3, 0], "f4")
        col = col + (aged - col) * self.age * (1 - snow[..., None] * .7)
        # Lands out of the game stay in the shadow of the table.
        iy, ix = np.clip(ys / 16, 0, ROWS * 4 - 1), np.clip(xs / 16, 0, COLS * 4 - 1)
        own = nd.map_coordinates(self.inside, np.meshgrid(iy, ix, indexing="ij"), order=1)
        out = 1 - step(.2, .75, own)[..., None]
        grey = col.mean(-1, keepdims=True) * np.array([1.02, .96, .84], "f4")
        col = col + (grey * .52 - col) * out * .86
        return np.clip(col[M:-M, M:-M], 0, 255)
