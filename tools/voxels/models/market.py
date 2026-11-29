"""Market Street: stalls, tables, hawkers and street furniture."""
import math

import numpy as np

from beach import LIGHT_WOOD, WOOD, wood
from vox import FLAT, GLOW, SWAY, Model, bands, by, mottle, noise3, rand, ring, speckle

FRUIT = [["#f08a24", "#f6a840"], ["#f0c830", "#f6dc5a"], ["#6aa838", "#86c048"], ["#d83a34", "#ec5a48"], ["#8a4aa8", "#a466c0"]]
IRON = ["#2c3438", "#3c464c"]


def fruit_pile(m, x0, x1, y0, y1, z, seed, kinds=(0, 1, 2, 3), r=1.6):
    """round fruit heaped on a flat top"""
    i = 0
    for x in np.arange(x0 + r, x1 - r + .1, r * 1.7):
        for y in np.arange(y0 + r, y1 - r + .1, r * 1.7):
            k = kinds[int(rand(seed, i) * len(kinds))]
            lift = rand(seed, i + 50) * .8
            m.ball(x + (rand(seed, i + 9) - .5), y, z + r * .8 + lift, r, speckle(FRUIT[k], [3, 1], seed + i))
            i += 1


def legs(m, xs, ys, z1, col, r=0):
    for x in xs:
        for y in ys:
            m.line((x, y, 0), (x, y, z1), col, r=r)


def market_stall(v):
    m = Model(34, 26, 30)
    s = 301 + v * 5
    roof = [["#7ab0dc", "#94c4e8"], ["#7ab0dc", "#94c4e8"], ["#e05a48", "#f6efe2"], ["#7ab0dc", "#94c4e8"]][v]
    m.box(-12, 12, -3, 5, 0, 7, wood(s, WOOD, 0))
    m.paint(m.mbox(-12, 12, 4, 6, 0, 6) & (np.abs(m.X) % 5 < 1), "#6c4428")
    fruit_pile(m, -12, 12, -3, 5, 7, s, [(0, 3, 1), (2, 0, 3), (0, 1, 4), (3, 2, 0)][v])
    legs(m, (-12, 11), (-6, 4), 22, LIGHT_WOOD[0], r=0)
    m.line((-12, -6, 22), (11, -6, 22), LIGHT_WOOD[0])
    canopy = m.mbox(-15, 14, -11, 3, 20, 26) & (np.abs(m.Z - (21 + (m.Y + 11) * .3)) <= .6)
    m.fill(canopy, bands(roof, 0, 4) if v == 2 else mottle(roof, 6, s, .05))
    return m


def food_stall(v):
    m = Model(36, 30, 40)
    s = 321 + v * 3
    m.box(-13, 13, 0, 7, 0, 9, wood(s, WOOD, 0))
    m.box(-14, 14, -1, 8, 9, 10, LIGHT_WOOD[1])
    m.box(-13, 13, -7, -5, 0, 14, wood(s, WOOD, 0))
    for i, x in enumerate(range(-10, 11, 5)):
        if i % 2:
            m.cyl(x, 4, 2, 10, 11, "#f6f0e8")
            m.ball(x, 4, 11.5, 1.4, ["#d8a050", "#c87038"][v])
        else:
            m.cyl(x, 4, 1.7, 10, 13, ["#e8e0d0", "#d84a3c"][(i + v) % 2])
    legs(m, (-14, 13), (-7, 5), 28, WOOD[1], r=0)
    awning = m.mbox(-17, 16, -12, 5, 24, 32) & (np.abs(m.Z - (25 + (m.Y + 12) * .4)) <= .6)
    m.fill(awning, bands(["#d8343c", "#f6efe2"], 0, 4))
    hem = m.mbox(-17, 16, 5, 6, 29, 32) & (((m.X + 17) % 4) < 2.5)
    m.fill(hem, bands(["#d8343c", "#f6efe2"], 0, 4))
    return m


def goods_table(v):
    m = Model(30, 18, 16)
    s = 341 + v * 3
    m.box(-12, 12, -5, 5, 6, 7, wood(s, ["#9c6a40", "#b07c4c", "#8a5a36"], 0))
    legs(m, (-11, 10), (-4, 4), 6, WOOD[0], r=0)
    fruit_pile(m, -11, 11, -4, 4, 7, s, [(0, 1, 2), (0, 3, 1), (0, 0, 2), (3, 0, 2)][v], r=1.8)
    return m


def person(m, x, y, shirt, legs_col="#3a3a52", skin="#e8b890", hat="#e8c060", seed=0, face=1):
    """a standing figure about 18 voxels tall"""
    for side in (-1.2, 1.2):
        m.line((x + side, y, 0), (x + side, y, 6), legs_col, r=0)
        m.line((x + side, y + .5, 0), (x + side, y + .5, 6), legs_col)
    m.cyl(x, y, 2.6, 6, 12, shirt, ry=2)
    m.ball(x, y, 14.5, 2.6, skin)
    m.cyl(x, y, 5, 16, 16.5, hat, ry=4.5)
    m.cyl(x, y, 2.6, 16.5, 18.5, hat)
    m.paint(m.mcyl(x, y, 2.7, 16.5, 17.2), "#c8503c")
    for side in (-3, 3):
        m.line((x + side, y + 1 * face, 11), (x + side * 1.1, y + 2 * face, 7), shirt)
        m.dot(x + side * 1.1, y + 2.5 * face, 7, skin)


def hawker(v):
    m = Model(26, 20, 22)
    s = 361 + v
    shirt = ["#d83a3a", "#3c7ad0", "#f6f0e8", "#5aa848"][v]
    person(m, -5, -1, shirt, seed=s)
    # a cart with a glass case of goods
    m.box(0, 10, -4, 4, 3, 10, ["#e8e4dc", "#b8c4cc", "#f6f0e8", "#d8dce0"][v])
    m.box(1, 9, -3, 3, 10, 14, by(lambda x, y, z: np.where((y > 2) | (x < 2) | (x > 8), 0, 1), ["#8ac8e0", "#c8ecf6"]), flag=FLAT)
    fruit_pile(m, 1, 9, -3, 3, 10, s, [3, 0], r=1.2)
    for x in (2, 8):
        m.cyl(x, 4, 2, 0, 4, "#2c2c34", ry=.8)
    return m


def crate(v):
    m = Model(14, 14, 12)
    s = 381 + v
    c = ["#d8b482", "#c8a070", "#e0c090"][v]
    m.box(-5, 5, -5, 5, 0, 9, wood(s, [c, "#c8a070", "#b48a62"], 0))
    m.carve(m.mbox(-4, 4, -6, 6, 1, 8) & (m.Y > 4) & ~((np.abs(m.X - m.Z * 0 ) > 3.5) | (m.Z < 2) | (m.Z > 7)) & (np.abs((m.X + 4) - (m.Z - 1) * 8 / 6) > 1.2))
    return m


def barrel(v):
    m = Model(16, 16, 16)
    s = 391 + v
    r = lambda z: 5 + 1.2 * np.sin(np.clip(z / 12, 0, 1) * math.pi)
    mask = (np.hypot(m.X, m.Y) <= r(m.Z)) & (m.Z <= 12)
    m.fill(mask, by(lambda x, y, z: np.where((np.abs(z - 2.5) < .8) | (np.abs(z - 9.5) < .8), 3, noise3(x * 2, y * 2, z * .3, 2, s) * 3), WOOD + [IRON[1]]))
    m.paint(m.mcyl(0, 0, 4.5, 11.5, 12.5), ["#b07c4c", "#d8a050", "#6aa838"][v])
    return m


def pot_plant(v):
    m = Model(16, 16, 18)
    s = 401 + v
    pot = ["#c86a40", "#b85a3c", "#d84a3a"][v]
    m.cyl(0, 0, 4, 0, 6, pot, r1=5)
    m.cyl(0, 0, 5.2, 5, 7, "#d88a5a")
    m.cyl(0, 0, 4.2, 6.5, 7, "#4a3424")
    leaf = ["#3f8a34", "#58a040", "#2c6e2c"]
    for i, (x, y) in enumerate(ring(7, 4.5, s, .4)):
        m.line((0, 0, 7), (x, y, 11 + rand(s, i) * 3), leaf[i % 3], r=0, flag=SWAY)
        m.line((x * .5, y * .5, 9), (x * 1.1, y * 1.1, 12 + rand(s, i) * 3), leaf[(i + 1) % 3], flag=SWAY)
    if v == 2:
        m.ball(0, 0, 12, 2, "#e04a4a", flag=SWAY)
    return m


def bench(v):
    m = Model(32, 14, 16)
    s = 411 + v
    plank = wood(s, ["#a86a3c", "#bc7c48", "#94603a"], 0)
    m.box(-13, 13, -2, 3, 5, 6, plank)
    m.carve(m.mbox(-13, 13, -2, 3, 5, 6) & (np.abs(m.Y - .5) < .6))
    m.box(-13, 13, -4, -3, 7, 12, plank)
    m.carve(m.mbox(-13, 13, -4, -3, 9, 9))
    for x in (-11, 11):
        m.line((x, 3, 0), (x, 3, 5), IRON[0], r=0)
        m.line((x, -3, 0), (x, -3, 12), IRON[0])
        m.line((x, -3, 5), (x, 3, 5), IRON[0])
    return m


def lamp(v):
    m = Model(12, 12, 30)
    m.cyl(0, 0, .6, 0, 20, IRON[v % 2])
    m.cyl(0, 0, 2, 0, 2, IRON[0])
    m.box(-2, 2, -2, 2, 20, 25, "#f8e08a", flag=GLOW)
    m.paint(m.mbox(-2, 2, -2, 2, 20, 25) & ((np.abs(m.X) > 1.5) & (np.abs(m.Y) > 1.5)), IRON[1], flag=0)
    m.cyl(0, 0, 3, 25, 27, IRON[1], r1=1)
    m.dot(0, 0, 28, IRON[1])
    return m


def signpost(v):
    m = Model(14, 6, 30)
    m.box(-1, 0, -1, 0, 0, 27, wood(v, WOOD))
    m.box(1, 8, -1, 0, 18, 25, "#f4ecd4")
    m.box(-4, -1, -1, 0, 21, 24, "#d83a3a")
    return m


def trampoline(v):
    m = Model(30, 22, 6)
    mat = [["#d8343c", "#f6efe2"], ["#d8343c", "#f6efe2"], ["#d8343c", "#f6efe2"]][v]
    m.cyl(0, 0, 13, 2, 3, "#3c3c48", ry=9)
    tex = [bands(mat, 0, 4), by(lambda x, y, z: np.floor((x - y) / 4) % 2, mat), by(lambda x, y, z: (np.abs(x) < 2.5) | (np.abs(y) < 2.5), mat[::-1])][v]
    m.cyl(0, 0, 11.5, 3, 3, tex, ry=7.8)
    for a in range(6):
        m.line((math.cos(a) * 12, math.sin(a) * 8, 0), (math.cos(a) * 12, math.sin(a) * 8, 2), "#2c2c34")
    return m


def fountain(v):
    m = Model(30, 30, 26)
    stone = mottle(["#a8b0b8", "#bcc4ca", "#98a0a8"], 4, v)
    m.cyl(0, 0, 13, 0, 5, stone)
    m.carve(m.mcyl(0, 0, 11, 3, 6))
    m.cyl(0, 0, 11, 3, 3.5, "#5ab8e0", flag=FLAT)
    m.paint(m.mcyl(0, 0, 11, 3, 4) & (noise3(m.X, m.Y, 0, 2, v) > .62), "#a8e4f6", flag=FLAT)
    m.cyl(0, 0, 2, 3, 13, stone)
    m.cyl(0, 0, 5, 12, 14, stone, r1=6)
    m.carve(m.mcyl(0, 0, 4.5, 13.5, 15))
    m.cyl(0, 0, 4.5, 13.5, 13.5, "#5ab8e0", flag=FLAT)
    m.cyl(0, 0, 1, 14, 17, stone)
    for i in range(10):
        a = i / 10 * math.tau
        m.curve([(0, 0, 18), (math.cos(a) * 3, math.sin(a) * 3, 19), (math.cos(a) * 5, math.sin(a) * 5, 15)], "#d8f4fc", flag=GLOW)
    return m


def crate_stack(v):
    m = Model(22, 20, 22)
    s = 431 + v
    box = lambda x, y, z, r: m.box(x - r, x + r, y - r, y + r, z, z + 2 * r - 1, wood(s + x, ["#c8a070", "#b48a62", "#d8b482"], 0))
    if v == 0:
        box(0, 0, 0, 5)
        m.ball(0, 0, 11.5, 3.5, "#a86a3c", rz=3)
    elif v == 1:
        box(-4, 0, 0, 5); box(5, 1, 0, 4); box(-3, 0, 10, 4)
        fruit_pile(m, 1, 9, -3, 5, 8, s, [0, 3], r=1.4)
    else:
        box(0, 0, 0, 6); box(0, 0, 12, 4)
        fruit_pile(m, -6, 6, -6, 6, 12, s, [3, 2, 0], r=1.5)
    return m


MODELS = {
    "market-stall": (market_stall, 4, {"at": .55}),
    "food-stall": (food_stall, 2, {"at": .7}),
    "goods-table": (goods_table, 4, {"at": .45}),
    "hawker": (hawker, 4, {"at": .5}),
    "crate": (crate, 3, {"spin": 1, "at": .3}),
    "barrel": (barrel, 3, {"spin": 1, "at": .2}),
    "pot-plant": (pot_plant, 3, {"spin": 1, "at": .2}),
    "bench": (bench, 3, {"at": .3, "fixed": 1}),
    "lamp": (lamp, 2, {}),
    "signpost": (signpost, 1, {}),
    "trampoline": (trampoline, 3, {}),
    "fountain": (fountain, 2, {"at": 1.2}),
    "crate-stack": (crate_stack, 3, {"spin": 1, "at": .3}),
}
