"""The grid every step shares: the cells of reglas/country.blood."""
import numpy as np, re, os
COLS, ROWS, WEST, NORTH, DLON, DLAT = 228, 248, -74.6, -14.2, 0.125, 0.11
EAST, SOUTH = WEST + COLS * DLON, NORTH - ROWS * DLAT
HERE = os.path.dirname(os.path.abspath(__file__))

def country():
    """Province and kind of land of every cell, and the cities."""
    text = open(f"{HERE}/../../../reglas/country.blood").read()
    nums = lambda name: [int(v) for v in re.findall(r"(\d+)u8", re.search(name + r": \[u8; \d+\] = \[([^\]]*)\]", text)[1])]
    land = np.array(nums("COUNTRY"), "u1").reshape(ROWS, COLS)
    return land % 32, land % 128 // 32, list(zip(nums("CITY_X"), nums("CITY_Y")))

def unit(v): return np.clip(v, 0, 1)
def step(a, b, v):
    t = unit((v - a) / (b - a))
    return t * t * (3 - 2 * t)
