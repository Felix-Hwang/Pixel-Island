"""Firefly Swamp: mangroves, palms, lamps and the stilt hut."""
import math

import numpy as np

from beach import THATCH, frond, wood
from islands import thatch_roof
from nature import bark, crown
from vox import FLAT, GLOW, SWAY, Model, by, mottle, noise3, rand, ring

DARK_LEAF = ["#102620", "#16302a", "#1e3e33", "#28503c"]
DARK_BARK = ["#23302c", "#2e3e36", "#3a4c40"]
SWAMP_WOOD = ["#3a2a22", "#4a362a", "#5c4432"]


def roots(m, n, r0, r1, z, seed, thick=1.1):
    """arched roots from a trunk out to the ground"""
    for i, (x, y) in enumerate(ring(n, r1, seed, .4)):
        k = r0 / r1
        m.tube([(x * k * .3, y * k * .3, z), (x * .7, y * .7, z * .7 + 3), (x, y, 0)], [thick, thick * .8, thick * .6], bark(seed, DARK_BARK))


def mangrove(v):
    m = Model(46, 46, 58)
    s = 701 + v * 5
    h = 20 + v * 2
    m.tube([(0, 0, 6), (rand(s, 1) * 3 - 1.5, 0, h + 6)], [3, 2.4], bark(s, DARK_BARK))
    roots(m, 9, 3, 15 + v, 10, s)
    cs = [(0, 0, h + 16, 10, 7)] + [(x, y, h + 10 + rand(s, i) * 5, 8, 6) for i, (x, y) in enumerate(ring(6, 11, s))]
    crown(m, cs, DARK_LEAF, s)
    return m


def root_shelter(v):
    m = Model(52, 50, 60)
    s = 711 + v * 5
    m.tube([(0, 0, 0), (0, 0, 30)], [6, 4.5], bark(s, DARK_BARK))
    roots(m, 11, 6, 20, 14, s, 1.6)
    cs = [(0, 0, 44, 13, 8)] + [(x, y, 37 + rand(s, i) * 5, 9.5, 7) for i, (x, y) in enumerate(ring(7, 13, s))]
    crown(m, cs, ["#16302a", "#1e3e33", "#28503c", "#356046"], s)
    for i, (x, y) in enumerate(ring(10, 14, s + 1, .5)):  # hanging moss
        m.line((x, y, 33), (x, y, 26 - rand(s, i) * 6), "#5a7a4a", flag=SWAY)
    return m


def nipah(v):
    m = Model(34, 34, 30)
    s = 721 + v * 3
    cols = ["#1e4a3a", "#2a5c44", "#386c4e", "#4a7c58"]
    for i in range(6):
        a = i / 6 * math.tau + rand(s, i) * .5
        frond(m, (0, 0, 1), a, 15 + rand(s, i + 5) * 3, 20, cols, s + i, rise=26, wide=.7)
    return m


def lily(v):
    m = Model(16, 14, 6)
    s = 731 + v
    pad = m.mcyl(0, 0, 6, 0, 0, ry=5) & ~((np.abs(np.arctan2(m.Y, m.X) - .6 - v) < .35) & (np.hypot(m.X, m.Y) > 1))
    m.fill(pad, mottle(["#4a8a3a", "#5aa044"], 3, s), flag=FLAT)
    if v != 2:
        for i, (x, y) in enumerate(ring(5, 1.8, s)):
            m.line((0, 0, 1), (x, y, 3), ["#f0a0c0", "#f8c8d8"][i % 2])
        m.dot(0, 0, 2, "#f8e070")
    return m


def swamp_lamp(v):
    m = Model(12, 10, 30)
    m.box(-1, 0, -1, 0, 0, 22, wood(v, SWAMP_WOOD))
    if v:
        m.line((0, 0, 22), (3, 0, 22), SWAMP_WOOD[1])
    x = 3 if v else 0
    m.box(x - 2, x + 2, -2, 2, 19 if v else 22, 25 if v else 28, "#ffd27a", flag=GLOW)
    z1 = 25 if v else 28
    m.paint(m.mbox(x - 2, x + 2, -2, 2, z1 - 6, z1) & (np.abs(m.X - x) > 1.5) & (np.abs(m.Y) > 1.5), "#2c2a30", flag=0)
    m.cyl(x, 0, 3, z1, z1 + 2, "#2c2a30", r1=1)
    return m


def stilt_hut(v):
    m = Model(40, 36, 50)
    s = 741 + v * 3
    for x in (-11, 10):
        for y in (-9, 8):
            m.box(x, x + 1, y, y + 1, 0, 14, SWAMP_WOOD[0])
    m.box(-14, 14, -12, 12, 12, 14, wood(s, SWAMP_WOOD, 0))
    m.box(-11, 11, -9, 9, 14, 28, wood(s, ["#3a3040", "#46384a", "#2e2836"], 2))
    m.paint(m.mbox(-8, -4, 8, 10, 18, 23) | m.mbox(4, 8, 8, 10, 18, 23), "#ffcc66", flag=GLOW)
    m.paint(m.mbox(-1, 2, 8, 10, 14, 24), "#24202a")
    for z in range(1, 12, 3):  # a ladder down to the water
        m.line((-2, 13, z), (2, 13, z), SWAMP_WOOD[2])
    thatch_roof(m, -16, 16, -14, 14, 27, 40, s, ridge=.2)
    return m


MODELS = {
    "mangrove": (mangrove, 3, {"spin": 1}),
    "root-shelter": (root_shelter, 3, {"spin": 1}),
    "nipah": (nipah, 3, {"spin": 1, "edge": 2}),
    "lily": (lily, 3, {"spin": 1, "at": .2}),
    "swamp-lamp": (swamp_lamp, 2, {}),
    "stilt-hut": (stilt_hut, 2, {"at": .8}),
}
