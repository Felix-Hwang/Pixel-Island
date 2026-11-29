"""Cloud Mountain: rock spires, granite ledges, the rest house and the trail; the nest the player hatches from."""
import math

import numpy as np

from beach import LIGHT_WOOD, WOOD, wood
from vox import FLAT, SWAY, Model, by, mottle, noise3, rand, ring, speckle

GRANITE = ["#56626a", "#6c787e", "#84929a", "#9eaab0"]
MOSS = ["#4d7a34", "#68953e"]


def facets(seed, cols=GRANITE):
    """rock shaded in flat facets: colour from coarse noise, with dark cracks"""
    def pick(x, y, z):
        n = noise3(x, y, z * .6, 5, seed)
        crack = np.abs(noise3(x * .7, y * .7, z * .25, 3, seed + 5) - .5) < .03
        return np.where(crack, 0, 1 + np.floor(n * 2.99))
    return by(pick, cols)


def peak(m, cx, cy, r, h, seed, lean=0.0):
    """a pointed rock: a cone with lumpy, slanted facets"""
    ang = np.arctan2(m.Y - cy, m.X - cx)
    t = np.clip(m.Z / h, 0, 1)
    rad = r * (1 - t) ** 1.1 * (1 + .18 * np.sin(ang * 3 + seed) + .12 * np.sin(ang * 5 + seed * 2)) + 1
    rad += (noise3(m.X, m.Y, m.Z, 4, seed) - .5) * 2.5
    d = np.hypot(m.X - cx - lean * m.Z, m.Y - cy)
    mask = (d <= rad) & (m.Z <= h)
    m.fill(mask, facets(seed))
    top = m.surface("top") & mask & (m.Z < 10) & (noise3(m.X, m.Y, m.Z, 3, seed + 1) > .45)
    m.paint(top, mottle(MOSS, 3, seed))
    return mask


def spire(v):
    m = Model(34, 30, 56)
    s = 801 + v * 7
    h = [50, 44, 40, 52][v]
    peak(m, 0, 0, 12, h, s, lean=[.05, -.04, .06, -.03][v])
    if v % 2 == 0:
        peak(m, 7, 4, 6, h * .4, s + 3)
    return m


def twin_peak(v):
    m = Model(60, 34, 60)
    s = 821 + v * 5
    peak(m, -12, 0, 11, 52 + v * 2, s, .04)
    peak(m, 12, 1, 11, 56 - v * 3, s + 9, -.05)
    m.paint(m.surface("top") & (m.Z < 5) & (noise3(m.X, m.Y, m.Z, 3, s) > .4), "#eef2f6")
    return m


def granite_wall(v):
    m = Model(48, 22, 30)
    s = 841 + v * 3
    W = [18, 22, 19, 21][v]
    rows = [(0, 9, 7), (8, 16, 6), (15, 22, 5)]
    for r, (z0, z1, step) in enumerate(rows):
        x = -W + r * 3
        k = 0
        while x < W - r * 3:
            w = 7 + rand(s, r * 20 + k) * 5
            x1 = min(x + w, W - r * 3)
            y0 = -7 + r * 2
            blk = m.mbox(x + .5, x1 - .5, y0, 7 - r * 2, z0, z1)
            # rounded edges: shave the corners of every block
            dx = np.minimum(m.X - x - .5, x1 - .5 - m.X); dz = np.minimum(m.Z - z0, z1 - m.Z); dy = 7 - r * 2 - m.Y
            blk &= ~((dx < 1.5) & (dz < 1.5) & (dx + dz < 1.6)) & ~((dx < 1.5) & (dy < 1.5) & (dx + dy < 1.6)) & ~((dz < 1.5) & (dy < 1.5) & (dz + dy < 1.6))
            m.fill(blk, mottle(GRANITE[1:], 5, s + k + r * 9, .05))
            x = x1
            k += 1
    m.fill(m.surface("top") & (m.Z > 20) & (noise3(m.X, m.Y, 0, 3, s) > .5), mottle(MOSS, 2, s))
    for i in range(4):
        x = -W + 6 + rand(s, i) * (W * 2 - 12)
        for j in range(3):
            m.line((x + j, 0, 22), (x + j * 1.5 - 1, rand(s, i + j), 25 + rand(s, i * 3 + j) * 2), "#6aa040", flag=SWAY)
    return m


def rest_house(v):
    m = Model(42, 30, 42, oy=14)
    s = 861 + v
    W, D = 15 + v * 2, 11
    wall = mottle(["#f2e2b0", "#ead8a0"], 6, s, .05)
    m.box(-W, W, -D, D, 0, 1, "#a8a090")
    m.box(-W, W, -D, D, 1, 16, wall)
    m.box(-W, W, -D, D, 0, 3, "#c8b890")
    m.paint(m.mbox(4, 8, D - 1, D + 1, 1, 12), "#7a4a2c")
    m.dot(7, D + 1, 6, "#e8c060")
    for x in (-10, -3) if v else (-9,):
        m.paint(m.mbox(x - 2, x + 2, D - 1, D + 1, 7, 12), by(lambda X, Y, Z: (np.abs(X - x) < .5) | (np.abs(Z - 9.5) < .5), ["#8ac8e8", "#5a6a7a"]))
    m.fill(m.mgable(-W, W, -D, D, 16, 26, along="y") & ~m.mbox(-W + 1, W - 1, -D, D, 0, 16), wall)
    roof = m.mgable(-W - 2, W + 2, -D - 2, D + 2, 15, 28, along="y") & ~m.mgable(-W, W, -D - 3, D + 3, 14, 26, along="y")
    m.fill(roof, by(lambda x, y, z: np.where(np.abs(y) % 4 < .8, 0, 1 + (noise3(x, y, z, 4, s) > .6)), ["#3c6a3c", "#4f8a4a", "#5c9a54"]))
    m.box(-1, 1, -D - 2, D + 2, 27, 28, "#8aa8b8", keep=True)
    m.box(-W + 4, -W + 7, -3, 0, 22, 31, "#a89880", keep=True)
    return m


def trail_gate(v):
    m = Model(60, 12, 50)
    post = wood(871, ["#4a2e1e", "#5c3a24", "#6c4630"])
    for x in (-24, 22):
        m.box(x, x + 4, -2, 2, 0, 42, post)
    m.box(-28, 28, -3, 3, 30, 33, wood(872, WOOD, 0))
    m.box(-23, 23, -1, 1, 38, 44, wood(873, ["#3c5a34", "#4a6c3c", "#2e4a2a"], 0))
    m.box(-25, 25, -2, 2, 44, 46, "#5c3a24")
    m.line((-3, 0, 30), (-3, 0, 27), "#3a2a22"); m.line((3, 0, 30), (3, 0, 27), "#3a2a22")
    m.box(-5, 5, 0, 1, 23, 27, LIGHT_WOOD[1])
    return m


def trail_sign(v):
    m = Model(26, 10, 32)
    base = ["#9a7a58", "#8a8e96", "#8a8e96"][v]
    m.cyl(0, 0, 3, 0, 1, base)
    m.box(-1, 0, -1, 0, 0, 25, wood(v, WOOD))
    for k, (z, d) in enumerate([(21, 1), (16, -1)]):
        x0, x1 = (-1, 10) if d > 0 else (-10, 0)
        m.box(x0, x1, 0, 1, z, z + 3, wood(v + k, LIGHT_WOOD, 0))
        tip = x1 + 2 if d > 0 else x0 - 2
        m.fill(m.mbox(min(tip, x1 if d > 0 else x0), max(tip, x1 if d > 0 else x0), 0, 1, z, z + 3) & (np.abs(m.Z - z - 1.5) <= 1.5 - np.abs(m.X - (x1 if d > 0 else x0)) * .75), LIGHT_WOOD[0])
    return m


def rafflesia(v):
    m = Model(20, 18, 5)
    s = 881 + v
    for k in range(5):
        a = k / 5 * math.tau + v * .4
        petal = m.mball(math.cos(a) * 5, math.sin(a) * 4.5, .5, 3.6, 3.3, 1.5)
        m.fill(petal, by(lambda x, y, z: noise3(x * 3, y * 3, 0, 1.3, s) > .62, ["#b8282c", "#f0d0c0"]))
    m.cyl(0, 0, 3.4, 0, 3, "#7a1418", ry=3)
    m.carve(m.mcyl(0, 0, 2.2, 1.5, 3, ry=2))
    m.cyl(0, 0, 2.2, 1, 1, "#3a0c10", ry=2, flag=FLAT)
    return m


def nest(egg):
    def build(v):
        m = Model(30, 26, 32 if egg else 12)
        straw = ["#b08a40", "#c8a050", "#dcb868", "#987434"]
        ringm = m.mcyl(0, 0, 12, 0, 5, ry=10) & ~m.mcyl(0, 0, 8, 2, 6, ry=6.5)
        m.fill(ringm, by(lambda x, y, z: np.floor(noise3(x * 2, y * 2, z, 1.3, 7) * 4.5), straw))
        m.cyl(0, 0, 8, 0, 2, "#987434", ry=6.5)
        for i in range(10):
            a = rand(5, i) * math.tau
            m.line((math.cos(a) * 10, math.sin(a) * 8, 4), (math.cos(a + .6) * 13, math.sin(a + .6) * 11, 5 + rand(6, i) * 2), straw[i % 3])
        if egg:
            m.ball(0, 0, 13, 7, speckle(["#f2ead2", "#f6f0de", "#d8c8a0"], [5, 3, 1], 3), rz=10)
        else:
            m.ball(-1, 1, 3, 4, "#f2ead2", rz=2.5)
            m.ball(3, -1, 2.5, 3, "#e8dcc0", rz=2)
        return m
    return build


MODELS = {
    "spire": (spire, 4, {"at": .5}),
    "twin-peak": (twin_peak, 2, {"at": .6}),
    "granite-wall": (granite_wall, 4, {"at": .7}),
    "rest-house": (rest_house, 2, {"at": 1.2, "fixed": 1}),
    "trail-gate": (trail_gate, 1, {"at": .3, "fixed": 1}),
    "trail-sign": (trail_sign, 3, {"fixed": 1}),
    "rafflesia": (rafflesia, 3, {"spin": 1, "at": .5}),
    "nest-egg": (nest(True), 1, {"fixed": 1}),
    "nest": (nest(False), 1, {"fixed": 1}),
}
