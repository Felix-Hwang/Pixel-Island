"""The beach and its things; the islands use a few of them too."""
import math

import numpy as np

from vox import FLAT, SWAY, Model, bands, by, mix, mottle, noise3, rand, ring, shade, speckle

WOOD = ["#8a5a36", "#9c6a40", "#b07c4c"]
LIGHT_WOOD = ["#c8a070", "#d8b482", "#e4c494"]
THATCH = ["#b8913e", "#cfa851", "#e0bd62", "#a07c34"]
FROND = ["#3f7a2c", "#58952f", "#74ad3a", "#95c24a"]
SAND = ["#e8b878", "#f0c88a", "#dcaa6a"]


def wood(seed, cols=WOOD, axis=2):
    """planks: grain along an axis, a little noise"""
    return by(lambda x, y, z: (noise3(*[(x, y, z)[a] * (.25 if a == axis else 2) for a in range(3)], 2, seed) * len(cols)), cols)


def frond(m, base, ang, length, droop, cols, seed, flag=SWAY, rise=7, wide=1.0):
    """a palm leaf: a rib arching out and down, with leaflets either side"""
    pts = []
    for i in range(int(length) + 1):
        t = i / length
        d = t * length
        pts.append((base[0] + math.cos(ang) * d, base[1] + math.sin(ang) * d, base[2] + t * rise - t * t * droop))
    m.curve(pts, cols[1], flag=flag)
    sx, sy = -math.sin(ang), math.cos(ang)
    for i, p in enumerate(pts[3::2], 3):
        t = i / len(pts)
        w = (3.4 * math.sin(t * math.pi) + .6) * wide
        for side in (-1, 1):
            c = cols[min(len(cols) - 1, int(rand(seed, i * 2 + side) * 2) + (2 if side < 0 else 0))]
            m.line(p, (p[0] + sx * side * w + math.cos(ang) * 1.5, p[1] + sy * side * w + math.sin(ang) * 1.5, p[2] - w * .45), c, flag=flag)


def palm(v):
    m = Model(56, 56, 64)
    s = 201 + v * 7
    lean = [8, 11, 6][v]
    h = 44 + v * 3
    pts = [(0, 0, 0), (lean * .2, 0, h * .4), (lean * .6, 0, h * .75), (lean, 0, h)]
    band = by(lambda x, y, z: (np.floor(z / 2.5) % 2) + (noise3(x, y, z, 3, s) > .6), ["#c9a55a", "#ddbd6e", "#b08e48"])
    m.tube(pts, [2.4, 2.1, 1.8, 1.6], band)
    top = (lean, 0, h + 1)
    n = 7
    for i in range(n):
        a = i / n * math.tau + rand(s, i) * .4
        frond(m, top, a, 16 + rand(s, i + 9) * 4, 9 + rand(s, i + 3) * 4, FROND, s + i)
    m.ball(*top, 2.4, "#4c7a2a", flag=SWAY)
    nut = [["#8a3a24", "#a8482c"], ["#6a6a28", "#868434"], ["#8a6a2c", "#a88838"]][v]
    for i, (x, y) in enumerate(ring(3 + v % 2, 2.6, s)):
        m.ball(top[0] + x, top[1] + y, top[2] - 3, 1.9, speckle(nut, seed=s + i), flag=SWAY)
    return m


def casuarina(v):
    m = Model(34, 34, 66)
    s = 221 + v * 5
    h = 54 + v * 2
    m.tube([(0, 0, 0), (0, 0, h)], [2, 1.2], ["#3a2a22", "#4a362a"][v % 2])
    needles = ["#4f7c68", "#62907a", "#78a488", "#92ba9a"]
    # a narrow weeping crown: thin at the top, spreading as it hangs, combed into strands
    t = np.clip((h + 4 - m.Z) / 34, 0, 1)
    crown = (np.hypot(m.X, m.Y) <= 1.5 + t * 8.5 * (1 + .15 * np.sin(np.arctan2(m.Y, m.X) * 5 + s))) & (m.Z <= h + 4)
    crown &= m.Z >= h - 32 + noise3(m.X * 2, m.Y * 2, 0, 1.3, s) * 12
    crown &= noise3(m.X * 1.6, m.Y * 1.6, m.Z * .08, 1.2, s + 1) < .64
    m.fill(crown, by(lambda x, y, z: noise3(x * 1.5, y * 1.5, z * .15, 1.5, s) * 2.6 + (z - h + 16) / 16, needles), flag=SWAY)
    return m


def parasol(v):
    m = Model(30, 30, 30)
    schemes = [["#d8343c", "#f6f0e8"]] * 3 + [["#2c8ad8", "#f6f0e8", "#5cc048", "#f0d040"]] * 3
    cols = schemes[v]
    m.cyl(0, 0, .8, 0, 22, ["#8a98b8", "#c8d0dc"][v % 2])
    seg = by(lambda x, y, z: np.floor((np.arctan2(y, x) / math.tau + .5) * 8 + v * .5) % len(cols), cols)
    canopy = m.mcyl(0, 0, 12.5, 19, 26, r1=1) & ~m.mcyl(0, 0, 12.5, 17.5, 24.5, r1=1)
    m.fill(canopy, seg)
    m.dot(0, 0, 26, "#e8e8e8", r=1)
    return m


def beach_bar(v):
    m = Model(58, 34, 46, oy=17)
    s = 241 + v * 3
    # counter along the front, open behind
    m.box(-21, 21, 4, 9, 0, 9, wood(s, WOOD, 0))
    m.box(-21, 21, 3, 9, 9, 10, LIGHT_WOOD[1])
    m.box(-21, -17, -9, 9, 0, 9, wood(s, WOOD, 1))
    m.box(17, 21, -9, 9, 0, 9, wood(s, WOOD, 1))
    m.paint(m.mbox(-21, 21, 8, 10, 0, 8) & (np.abs(m.X) % 6 < 1), "#6c4428")
    for x in (-21, 20):
        for y in (-10, 8):
            m.box(x, x + 2, y, y + 2, 0, 29, wood(s, LIGHT_WOOD))
    # goods on the counter
    goods = [["#e8e0d0", "#8a5a36", "#f0c040"], ["#f6f0e0", "#d84a3c", "#6aa846"]][v]
    for i, x in enumerate(range(-16, 17, 6)):
        c = goods[i % 3]
        if i % 2:
            m.cyl(x, 6, 1.6, 10, 14, c)
        else:
            m.ball(x, 6, 11.5, 2, c, rz=1.6)
    # a thatched hip roof with a ragged hem
    roof = m.mhip(-27, 27, -16, 16, 28, 44, ridge=.35)
    hem = noise3(m.X, m.Y, 0, 1.5, s) * 3
    roof &= m.Z >= 28 + hem * (np.maximum(np.abs(m.X) - 22, np.abs(m.Y) * 1.6 - 22) > 0)
    m.fill(roof, by(lambda x, y, z: (noise3(x * .5, y * .5, z * 2, 2, s) * 3.4) + (np.abs(x) % 5 < 1) * .6, THATCH))
    m.carve(roof & m.mhip(-25, 25, -14, 14, 27, 41, ridge=.35) & (m.Z < 35))
    m.box(-27, 27, -16, 16, 28, 29, THATCH[3], keep=True)
    m.carve(m.mbox(-27, 27, -16, 16, 28, 29) & (hem > 1.8) & ((np.abs(m.X) > 24) | (np.abs(m.Y) > 13)))
    m.line((-10, 0, 44), (10, 0, 44), THATCH[3])
    return m


def surfboard(v):
    m = Model(14, 10, 34)
    cols = [["#a8d4ec", "#f0f4f8", "#3c8ad0"], ["#a8d4ec", "#f6d8c8", "#3c8ad0"], ["#9cc8e4", "#f2c8a8", "#e05a48"]][v]
    lean = .25
    board = (((m.X / 6) ** 2 + ((m.Z - 15) / 15) ** 2 <= 1) & (np.abs(m.Y + (m.Z - 15) * lean) <= 1))
    m.fill(board, by(lambda x, y, z: np.where(np.abs(x) < .6, 2, np.where(z < 8, 1, 0)), cols))
    return m


def sandcastle(v):
    m = Model(24, 22, 22)
    tex = by(lambda x, y, z: noise3(x, y, z * 2, 2, v) * 2.2 + (z % 3 < 1) * .8, ["#d89a58", "#e8b06a", "#f2c27a"])
    m.cyl(0, 0, 10, 0, 3, tex, ry=9)
    if v == 0:
        m.box(-7, 7, -6, 6, 3, 9, tex)
        m.box(-4, 4, -3, 3, 9, 15, tex)
        for x in (-7, 7):
            for y in (-6, 6):
                m.box(x - 1, x + 1, y - 1, y + 1, 9, 11, tex)
        flag_at = (0, 0, 15)
    else:
        m.cyl(0, 0, 7, 3, 9, tex, r1=6)
        m.cyl(0, 0, 4, 9, 15 + v, tex, r1=3)
        for a in range(6):
            m.cyl(math.cos(a) * 6, math.sin(a) * 6, 1.2, 9, 11, tex)
        flag_at = (0, 0, 15 + v)
    m.line(flag_at, (flag_at[0], flag_at[1], flag_at[2] + 6), "#7a5a3a")
    m.box(1, 4, 0, 0, flag_at[2] + 4, flag_at[2] + 6, "#d83a3a")
    m.carve(m.mcyl(0, 9, 2, 3, 6) & (v == 0))
    return m


def beach_ball(v):
    m = Model(14, 14, 14)
    cols = [["#e03a3a", "#f6f0e8", "#f0c030", "#2c7ad8"], ["#e03a3a", "#f6f0e8", "#f0c030", "#f6f0e8"], ["#2c7ad8", "#f6f0e8", "#e03a3a", "#f0c030"]][v]
    m.ball(0, 0, 5.5, 5.8, by(lambda x, y, z: np.where(np.abs(z - 5.5) > 5, 1, np.floor((np.arctan2(y, x) / math.tau + .5) * 6) % 4), cols))
    return m


def deck_chair(v):
    m = Model(30, 30, 20)
    frame = ["#d8b482", "#c8a070", "#e4c494"][v]
    cloth = [["#3c8ad0", "#f6f0e8"], ["#3c8ad0", "#f6f0e8"], ["#e05a48", "#f6f0e8"]][v]
    for x in (-8, 8):
        m.line((x, 10, 0), (x, 10, 5), frame, r=0)
        m.line((x, -2, 0), (x, -2, 5), frame)
        m.line((x, 11, 5), (x, -3, 5), frame)
        m.line((x, -3, 5), (x, -10, 16), frame)
    stripe = bands(cloth, 1, 2)
    m.box(-7, 7, -3, 10, 5, 6, stripe)
    back = (np.abs(m.X) <= 7) & (m.Y <= -3) & (m.Y >= -10) & (np.abs(m.Z - (5 + (-3 - m.Y) * 11 / 7)) <= .9)
    m.fill(back, bands(cloth, 2, 2))
    m.box(-7, 7, -11, -9, 15, 17, "#f6f0e8")
    return m


def lifeguard_tower(v):
    m = Model(34, 30, 62)
    s = 261 + v
    legs = wood(s, WOOD)
    for x in (-10, 10):
        for y in (-8, 8):
            m.line((x * 1.15, y * 1.15, 0), (x * .85, y * .85, 28), WOOD[1], r=1)
    for z in (9, 19):
        m.line((-11, 9, z), (11, 9, z), WOOD[0])
        m.line((-11, -9, z), (11, -9, z), WOOD[0])
    # a ladder up the front
    for z in range(3, 28, 4):
        m.line((-3, 12, z), (3, 12, z), LIGHT_WOOD[1])
    m.line((-3, 13, 0), (-3, 10, 28), LIGHT_WOOD[0]); m.line((3, 13, 0), (3, 10, 28), LIGHT_WOOD[0])
    m.box(-12, 12, -10, 10, 28, 30, legs)
    m.box(-10, 10, -8, 8, 30, 40, wood(s, LIGHT_WOOD, 0))
    m.carve(m.mbox(-7, 7, 7, 9, 33, 38))
    m.box(-12, 12, 9, 10, 30, 33, legs)
    roof = m.mhip(-11, 11, -10, 10, 40, 47)
    m.fill(roof, by(lambda x, y, z: np.floor((np.arctan2(y, x) / math.tau + .5) * 8) % 2, ["#d8343c", "#f6f0e8"]))
    m.line((0, 0, 48), (0, 0, 57), "#8a8a8a")
    m.box(1, 6, 0, 0, 53, 57, "#d83a3a")
    return m


def towel(v):
    m = Model(34, 22, 2)
    cols = [["#e03a3a", "#f6f0e8", "#f0c030", "#2c7ad8"], ["#f6f0e8", "#e05a9a", "#2c8ad8", "#f0c030"],
            ["#e05a48", "#f6f0e8", "#f0a030", "#f6f0e8"], ["#2c7ad8", "#f6f0e8", "#e03a3a", "#f6f0e8"]][v]
    m.box(-14, 14, -8, 8, 0, 0, by(lambda x, y, z: np.floor((x + y * .6) / 3) % 4, cols), flag=FLAT)
    return m


def shells(v):
    m = Model(24, 16, 6)
    s = 281 + v
    pink, star = ["#f0b8b0", "#f8d8cc", "#e09890"], ["#f08a3a", "#f8a84a"]
    spots = [(-5, 0), (3, 2), (6, -3)][:2 + v % 2]
    for i, (x, y) in enumerate(spots):
        if (i + v) % 2 == 0:
            m.ball(x, y, 1.5, 3, bands(pink, 0, 1.5), ry=2.3, rz=2)
        else:
            arms = by(lambda X, Y, Z: 0, star)
            for k in range(5):
                a = k / 5 * math.tau + v
                m.line((x, y, .5), (x + math.cos(a) * 3.5, y + math.sin(a) * 3, .5), star[k % 2], r=0)
            m.dot(x, y, 1, star[1])
    return m


MODELS = {
    "palm": (palm, 3, {"spin": 1, "edge": 2}),
    "casuarina": (casuarina, 3, {"spin": 1, "edge": 2}),
    "parasol": (parasol, 6, {"spin": 1}),
    "beach-bar": (beach_bar, 2, {"at": 1}),
    "surfboard": (surfboard, 3, {}),
    "sandcastle": (sandcastle, 3, {"spin": 1, "at": .3}),
    "beach-ball": (beach_ball, 3, {"spin": 1, "at": .3}),
    "deck-chair": (deck_chair, 3, {"at": .5}),
    "lifeguard-tower": (lifeguard_tower, 2, {"at": .5}),
    "towel": (towel, 4, {"spin": 1, "at": .3}),
    "shells": (shells, 3, {"spin": 1, "at": .3}),
}
