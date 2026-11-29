"""Plants and stones shared by several maps."""
import math

import numpy as np

from vox import SWAY, Model, by, mottle, noise3, rand, ring, speckle

LEAF = ["#2c5a33", "#3c6e39", "#4d7d3d", "#5f8c40"]
BARK = ["#5a3a28", "#6d4630", "#83573a"]
STONE = ["#7b8c94", "#899a9f", "#97a6a9"]
MOSS = ["#4a582a", "#6e8046"]
PINE = ["#173f35", "#1f4d3f", "#2a5c48", "#356a4f"]
WOOD_END = ["#c9a27a", "#dcb98c", "#b48a62"]


def crown(m, centres, cols, seed, rough=.22, scale=4.0, flag=SWAY):
    """a leafy crown: distinct lumps, each a little lighter toward its top"""
    mask = m.mblob(centres, seed, rough, scale)
    k = len(cols)
    tex = by(lambda x, y, z: (noise3(x, y, z, 6, seed) * .7 + .15 + (z - centres[0][2]) / 30) * k, cols)
    m.fill(mask, tex, flag=flag)
    return mask


def bark(seed, cols=BARK):
    return by(lambda x, y, z: noise3(x * 2, y * 2, z * .4, 2, seed) * len(cols), cols)


def trunk(m, base, top, r0, r1, cols=BARK, seed=0, roots=0):
    tex = bark(seed, cols)
    m.tube([base, top], [r0, r1], tex)
    for i, (dx, dy) in enumerate(ring(roots, r0 * 2.2, seed)):
        m.tube([(base[0] + dx * .3, base[1] + dy * .3, 3), (base[0] + dx, base[1] + dy, 0)], [r0 * .55, r0 * .3], tex)


def rings_tex(cx, cy, axis):
    """growth rings on a cut end"""
    def pick(x, y, z):
        a, b = {"x": (y - cy, z - cx), "z": (x - cx, y - cy)}[axis]
        r = np.sqrt(a * a + b * b)
        return np.where(r % 3 < 1, 2, np.where(r < 1.5, 0, 1))
    return by(pick, WOOD_END)


def tree(v):
    m = Model(52, 52, 60)
    s = 11 + v * 7
    h = 17 + v * 2
    trunk(m, (0, 0, 0), (rand(s, 1) * 2 - 1, 0, h + 6), 3.2, 2.2, seed=s, roots=4)
    for a in (-.5, .6, 2.4):
        m.tube([(0, 0, h * .7), (math.cos(a) * 9, math.sin(a) * 5, h + 7)], [1.6, 1], BARK[1])
    cs = [(0, 0, h + 19, 9, 8)] + [(x, y, h + 11 + rand(s, i) * 6, 7.5 + rand(s, i + 9) * 2, 6.5) for i, (x, y) in enumerate(ring(6, 11, s))]
    crown(m, cs, LEAF, s)
    return m


def pine(v):
    m = Model(26, 26, 48)
    s = 71 + v * 9
    h = 38 + v * 2
    trunk(m, (0, 0, 0), (0, 0, h * .5), 1.8, 1.4, seed=s)
    tiers = 4 + v % 2
    step = (h - 11) / tiers
    ang = np.arctan2(m.Y, m.X)
    for t in range(tiers):
        z0 = 10 + t * step
        r = 10.5 - t * 6.5 / tiers
        tall = step * 1.7
        u = np.clip((m.Z - z0) / tall, 0, 1)
        jag = (np.sin(ang * 8 + t * 2.3 + s) > .3) * 1.2
        mask = (m.Z >= z0) & (m.Z <= z0 + tall) & (np.hypot(m.X, m.Y) <= r * (1 - u) + .6 - jag * (u < .25))
        tex = by(lambda x, y, z, z0=z0: np.where(z < z0 + 1.5, 0, (noise3(x, y, z, 4, s) * .6 + .5 + (z - z0) / 12) * 1.6) , PINE)
        m.fill(mask, tex, flag=SWAY, keep=True)
    return m


def bush(v):
    m = Model(30, 30, 22)
    s = 31 + v * 5
    cs = [(0, 0, 7, 9, 7)] + [(x, y, 5 + rand(s, i) * 3, 5.5 + rand(s, i + 4) * 1.5) for i, (x, y) in enumerate(ring(4, 6, s))]
    crown(m, cs, ["#224a2f", "#2f5e38", "#417543", "#538a4e"], s, rough=.3, scale=3)
    m.carve(m.Z < 1.5)
    if v == 1:  # a few berries
        for i, (x, y) in enumerate(ring(6, 8, s)):
            m.box(x, x + 1, y, y + 1, 9 + rand(s, i) * 4, 10 + rand(s, i) * 4, "#d84a52", flag=SWAY)
    return m


def rock(v):
    m = Model(28, 24, 20)
    s = 51 + v * 3
    cs = [(0, 0, 4, 9, 7)] + [(x, y * .8, 3 + rand(s, i) * 3, 5 + rand(s, i + 3) * 2.5) for i, (x, y) in enumerate(ring(3, 5, s))]
    m.fill(m.mblob(cs, s, rough=.15, scale=5), mottle(STONE, 7, s, .05))
    top = m.surface("top") & (noise3(m.X, m.Y, m.Z, 5, s + 9) > .62)
    m.paint(top, mottle(MOSS, 3, s))
    return m


def stones(v):
    """a few low mossy stones"""
    m = Model(24, 16, 10)
    s = 91 + v * 5
    spots = [[(0, 0, 2, 6, 4)], [(-5, 0, 2, 5, 3.5), (5, 1, 1.5, 4, 3)], [(-4, -1, 2, 5, 4), (4, 1, 1.5, 4.5, 3), (0, 3, 1, 3, 2)]][v]
    m.fill(m.mblob(spots, s, rough=.15, scale=4), mottle(STONE, 5, s, .05))
    top = m.Z >= np.where(m.occ, m.Z, 0).max(axis=0, keepdims=True) - 1.5
    m.paint(m.surface("top") & top & (noise3(m.X, m.Y, m.Z, 3, s) > .4), mottle(["#4d7a34", "#68953e"], 2, s))
    return m


def cairn(v):
    m = Model(16, 14, 16)
    cols = [["#7f8a90", "#98a3a8"], ["#a67a58", "#c09270"], ["#8d9298", "#a8adb2"]][v]
    z = 0
    for i, r in enumerate([6, 4.6, 3.2, 2.1][:3 + v % 2]):
        hz = r * .4
        m.ball((i % 2 - .5) * 1.2, 0, z + hz, r, mottle(cols, 3, v * 7 + i), rz=hz)
        m.paint(m.mball((i % 2 - .5) * 1.2, 0, z + hz, r + .5, r + .5, hz + .5) & (m.Z < z + .8), "#5c6268" if v != 1 else "#7a5640")
        z += hz * 2
    return m


def flowers(v):
    m = Model(16, 14, 12)
    s = 101 + v * 3
    petal = [["#f2c94c", "#f6dd7a"], ["#f6f0e0", "#ffffff"], ["#f2c94c", "#f6dd7a"]][v]
    for i, (x, y) in enumerate(ring(7, 4, s, .8)):
        top = 5 + rand(s, i) * 4
        m.tube([(x * .4, y * .4, 0), (x, y, top)], [.6, .5], "#4f8a3a", flag=SWAY)
        m.box(x - .5, x + 1, y - .5, y + 1, top, top + 1, speckle(petal, seed=s + i), flag=SWAY)
        m.box(x, x, y, y, top + 1, top + 1, "#e08a2c", flag=SWAY)
    for i, (x, y) in enumerate(ring(6, 3, s + 1, .9)):
        m.ball(x, y, 1.5, 2.2, ["#3f7a34", "#5a9440"][i % 2], rz=1.8, flag=SWAY)
    return m


def mushrooms(v):
    m = Model(14, 12, 12)
    caps = [(0, 0, 1)] + [[(4, 2, .6)], [], [(-4, 2, .55), (4, 1, .45)]][v]
    for (x, y, k) in caps:
        h = 7 * k
        m.cyl(x, y, 1.4 * k + .4, 0, h, "#f0e4cc")
        cap = m.mball(x, y, h, 4.6 * k + .4, rz=3 * k + .5) & (m.Z >= h - .5)
        m.fill(cap, by(lambda X, Y, Z: (np.floor(X * .7 + Y * .5 + Z * .9) % 4 == 0) * 1, ["#d9363e", "#f6efe2"]))
    return m


def log(v):
    m = Model(40, 20, 16)
    s = 121 + v * 5
    L, r = [13, 16, 12][v], [5, 6.2, 5.2][v]
    mask = (np.abs(m.X) <= L) & (m.Y ** 2 + (m.Z - r) ** 2 <= r * r)
    m.fill(mask, by(lambda x, y, z: noise3(x * .3, y * 2, z * 2, 2, s) * 3, BARK))
    m.paint(mask & (np.abs(m.X) >= L - .5), rings_tex(r, 0, "x"))
    m.paint(m.surface("top") & (np.abs(m.X) < L - 3) & (noise3(m.X, m.Y, m.Z, 4, s) > .45), mottle(MOSS, 3, s))
    return m


def stump(v):
    m = Model(20, 20, 12)
    s = 131 + v * 4
    r, h = [5, 6, 5.5][v], [6, 7, 8][v]
    m.cyl(0, 0, r, 0, h, bark(s))
    for i, (x, y) in enumerate(ring(4, r + 1, s)):
        m.tube([(x * .5, y * .5, 4), (x * 1.2, y * 1.2, 0)], [2, 1], bark(s))
    m.paint(m.mcyl(0, 0, r - .5, h - .5, h + 1), rings_tex(0, 0, "z"))
    return m


def reeds(v):
    m = Model(20, 18, 28)
    s = 141 + v * 5
    blades = ["#3f7f30", "#57983c", "#6aa846"]
    n = [6, 5, 7][v]
    for i, (x, y) in enumerate(ring(n, 2.5, s, .6)):
        top = 14 + rand(s, i) * 8
        lean = 2.2 + rand(s, i + 20) * 1.2
        m.tube([(x * .3, y * .3, 0), (x * lean * .7, y * lean * .7, top * .6), (x * lean, y * lean, top)], [.7, .6, .5], blades[i % 3], flag=SWAY)
        if i % 2 == 0:
            m.tube([(x * lean, y * lean, top), (x * lean * 1.04, y * lean * 1.04, top + 3)], [.8, .8], "#8a5632", flag=SWAY)
    return m


MODELS = {
    "tree": (tree, 3, {"spin": 1}),
    "pine": (pine, 4, {"spin": 1}),
    "bush": (bush, 3, {"spin": 1, "at": .4}),
    "rock": (rock, 3, {"spin": 1, "at": .5}),
    "moss-stones": (stones, 3, {"spin": 1, "at": .3}),
    "cairn": (cairn, 3, {"spin": 1, "at": .3}),
    "flowers": (flowers, 3, {"spin": 1, "at": .2}),
    "mushrooms": (mushrooms, 3, {"spin": 1, "at": .2}),
    "log": (log, 3, {"spin": 1, "at": .5}),
    "stump": (stump, 3, {"spin": 1, "at": .3}),
    "reeds": (reeds, 3, {"spin": 1, "at": .2}),
}
