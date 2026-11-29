"""The big buildings of Market Street."""
import math

import numpy as np

from vox import FLAT, GLOW, Model, bands, by, mottle, noise3, rand

WALLS = ["#f2dca4", "#f0d08c", "#f4e2b8", "#ead098", "#f2d8a8", "#f6e6c0"]
ROOFS = [["#b23a37", "#cd4b42", "#9e3434"], ["#c0463a", "#d85a48", "#a83a30"], ["#a83634", "#c2443e", "#8e2e2e"]]
SHUTTER = ["#4f8a5a", "#68a070", "#3c6e48"]
AWNINGS = [["#f0f0e8", "#e86a6a", "#f0b040", "#6ab0d8"], ["#f0c040", "#f6f0e0", "#e87a3a"], ["#e86a8a", "#f6f0e0", "#6ab0d8", "#f0c040"],
           ["#4ab0c0", "#f6f0e0", "#e85a4a"], ["#f0b040", "#f6f0e0", "#d84a4a", "#6ab0d8"], ["#8a6ad8", "#f6f0e0", "#f0c040"]]


def tiles(seed, cols):
    """roof tiles: rows of courses with a dark line under every course"""
    return by(lambda x, y, z: np.where((z + np.floor(x / 3) % 2 * .5) % 2.2 < .7, 2, noise3(x, y, z, 3, seed) * 1.99), cols)


def window(m, x, z, w=5, h=8, y=0):
    """green shutters on the front wall at depth y, with a dark gap between them"""
    m.paint(m.mbox(x - w / 2, x + w / 2, y - 1, y + 1, z, z + h), bands(SHUTTER, 2, 2))
    m.paint(m.mbox(x - .4, x + .4, y - 1, y + 1, z, z + h), "#2c3a2c")
    m.paint(m.mbox(x - w / 2 - .5, x + w / 2 + .5, y - 1, y + 1, z - 1, z - .5), "#d8c090")


def shophouse(v):
    m = Model(52, 34, 60, oy=28)
    s = 501 + v * 7
    base = bytes.fromhex(WALLS[v][1:])
    wall = by(lambda x, y, z: (noise3(x, y, z, 5, s) > .7) * 1, [WALLS[v], tuple(int(c * .95) for c in base)])
    W = 21
    # upper floor
    m.box(-W, W, -24, 0, 15, 31, wall)
    m.box(-W - 1, W + 1, -25, 1, 15, 16, "#d8b884")
    for x in ([-13, -4, 5, 14] if v % 2 else [-12, 0, 12]):
        window(m, x, 19, 6 if v % 2 else 7, 9)
    # ground floor: a shaded walkway behind pillars, shop doors at the back
    m.box(-W, W, -24, -7, 0, 15, wall)
    m.paint(m.mbox(-W + 2, W - 2, -8, -6, 0, 12), by(lambda x, y, z: np.where(np.abs(x) % 11 < 5, 0, 1), ["#4a3428", "#6c4a34"]))
    for x in (-W, 0, W - 2):
        m.box(x, x + 2, -3, -1, 0, 15, wall)
    # striped awnings over the walkway
    cols = AWNINGS[v]
    aw = m.mbox(-W, W, -1, 5, 9, 15) & (np.abs(m.Z - (14 - (m.Y + 1) * .7)) <= .6) & (np.abs(m.X) > 1.5)
    m.fill(aw, bands(cols, 0, 3))
    m.fill(m.mbox(-W, W, 4, 5, 8, 10) & ((m.X % 3) < 2) & (np.abs(m.X) > 1.5), bands(cols, 0, 3))
    # a gable end toward the street, the roof sloping down to either side
    m.fill(m.mgable(-W, W, -24, 0, 31, 43, along="y"), wall)
    m.paint(m.mbox(-3, 3, -1, 1, 33, 38), bands(SHUTTER, 2, 2))
    rc = ROOFS[v % 3]
    roof = m.mgable(-W - 3, W + 3, -26, 3, 30, 45, along="y") & ~m.mgable(-W - 1, W + 1, -27, 4, 29, 43, along="y")
    m.fill(roof, by(lambda x, y, z: np.where((y + np.floor(z / 3) % 2 * 1.5) % 3 < .8, 2, noise3(x, y, z, 3, s) * 1.99), rc))
    m.fill(m.mbox(-1, 1, -26, 3, 44, 46), rc[2], keep=True)
    if v % 3 == 1:  # a chimney
        m.box(9, 13, -16, -12, 36, 46, "#a89880", keep=True)
    return m


def clock_tower(v):
    m = Model(26, 26, 66)
    stone = by(lambda x, y, z: np.where(z % 6 < .8, 1, (noise3(x, y, z, 4, 9) > .72) * 2), ["#e8ecf0", "#c8d0d8", "#dce2e8"])
    m.box(-9, 9, -9, 9, 0, 4, "#b8c0c8")
    m.box(-8, 8, -8, 8, 4, 44, stone)
    m.box(-9, 9, -9, 9, 22, 24, "#c8d0d8")
    m.box(-9, 9, -9, 9, 42, 45, "#c8d0d8")
    for z0 in (8, 28):
        for x in (-4, 4):
            m.paint(m.mbox(x - 1, x + 1, 7, 9, z0, z0 + 6), "#3c4450")
    # the clock
    face = m.mbox(-5, 5, 8, 9, 31, 41) & ((m.X ** 2 + (m.Z - 36) ** 2) <= 22)
    m.fill(face & (m.Y >= 8.5), "#f8f6ee", flag=FLAT)
    m.paint(m.mbox(-5, 5, 8, 9, 31, 41) & (((m.X ** 2 + (m.Z - 36) ** 2) > 22) & ((m.X ** 2 + (m.Z - 36) ** 2) <= 30)), "#3c4450")
    m.fill(m.mbox(0, 0, 9, 9, 36, 40) | m.mbox(0, 3, 9, 9, 36, 36), "#2c2c34", flag=FLAT)
    m.paint(m.mbox(-9, 9, -9, 9, 42, 45) & m.surface("front"), "#a8b0b8")
    roof = m.mhip(-9, 9, -9, 9, 45, 60)
    m.fill(roof, by(lambda x, y, z: (z % 3 < 1) * 1, ["#8a949e", "#6c7680"]))
    m.line((0, 0, 60), (0, 0, 64), "#6c7680")
    m.box(1, 5, 0, 0, 62, 64, "#e8ecf0")
    return m


def gate(v):
    m = Model(60, 14, 48)
    red = by(lambda x, y, z: np.where((x % 4) < 1, 0, 1), ["#8e2a26", "#b23a32"])
    for x in (-24, 24):
        m.cyl(x, 0, 4, 0, 32, red)
        m.cyl(x, 0, 5, 0, 3, "#6c2420")
    m.box(-28, 28, -2, 2, 28, 31, "#e8b030")
    m.box(-26, 26, -3, 3, 31, 33, "#b23a32")
    # a green tiled roof that bows up at both ends
    curve = lambda x: 40 + (np.abs(x) / 30) ** 3 * 6
    roof = (np.abs(m.X) <= 30) & (np.abs(m.Y) <= 6) & (m.Z >= 33) & (m.Z <= curve(m.X) - np.abs(m.Y) * .9)
    m.fill(roof, by(lambda x, y, z: np.where(np.abs(x) % 4 < 1, 2, (z > 38) * 1), ["#3c8a5a", "#58a870", "#2c6e44"]))
    m.paint(roof & (m.Z >= curve(m.X) - np.abs(m.Y) * .9 - 1) & (np.abs(m.Y) < 1), "#e8b030")
    m.fill((np.abs(m.X) <= 30) & (np.abs(m.Y + 0) <= 6.5) & (np.abs(m.Z - 33) < .6), "#e8b030", keep=True)
    return m


MODELS = {
    "shophouse": (shophouse, 6, {}),
    "clock-tower": (clock_tower, 1, {"at": .95, "fixed": 1}),
    "gate": (gate, 1, {"at": .3, "fixed": 1}),
}
