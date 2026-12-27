"""Looks at some places before painting everything: python prueba.py <folder> <out.png>"""
import sys, numpy as np
from PIL import Image
from malla import *
from pintura import Painter, P
root, out = sys.argv[1:3]
import os
p = Painter(root, float(os.environ.get('AGE', .4)))
wet = np.unpackbits(np.load(f"{root}/agua.npy"), 1)
def look(lon, lat, wide=768, tall=560, every=1):
    x, y = int((lon - WEST) / DLON * P), int((NORTH - lat) / DLAT * P)
    x0, y0 = x - wide * every // 2, y - tall * every // 2
    a = p.window(y0, y0 + tall * every, x0, x0 + wide * every)
    ww = np.clip(((np.arange(x0, x0 + wide * every)) * DLON / P * 750).astype(int), 0, wet.shape[1] - 1)
    wh = np.clip(((np.arange(y0, y0 + tall * every)) * DLAT / P * 750).astype(int), 0, wet.shape[0] - 1)
    a[wet[wh][:, ww].astype(bool)] = (92, 112, 110)
    im = Image.fromarray(a.astype("u1"))
    return im.resize((wide, tall), Image.LANCZOS) if every > 1 else im
views = {"a": (-59.5, -33.6), "b": (-64.7, -31.8), "c": (-69.9, -32.8), "d": (-59.2, -37.4), "e": (-67.5, -20.3), "f": (-65.4, -26.4),
         "g": (-71.4, -39.8), "h": (-58.5, -27.6)}
pick, every = (sys.argv[3] if len(sys.argv) > 3 else "abcdefgh"), int(sys.argv[4]) if len(sys.argv) > 4 else 1
ims = [look(*views[k], every=every) for k in pick]
cols = 2 if len(ims) > 1 else 1
sheet = Image.new("RGB", (768 * cols, 560 * -(-len(ims) // cols)))
for i, im in enumerate(ims): sheet.paste(im, (i % cols * 768, i // cols * 560))
sheet.save(out)
