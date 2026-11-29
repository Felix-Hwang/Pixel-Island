"""Things that move or come and go during a round. Animated ones keep one variant per frame."""
import math

import numpy as np

from beach import LIGHT_WOOD, WOOD, wood
from market import FRUIT
from vox import FLAT, GLOW, MIST, Model, bands, by, mottle, noise3, rand, ring, speckle

# the seven body colours, in the order of src/creatures/palette.js
PLAY = ["#d64038", "#ec8832", "#eecc44", "#56a850", "#4084d6", "#464ea8", "#9c58c0"]
BERRY = [["#e23a4a", "#f05a68"], ["#f6b02c", "#fac85a"], ["#a65cd6", "#bc7ce4"]]


def coconut(v):
    m = Model(12, 12, 10)
    m.ball(0, 0, 4.5, 4.6, by(lambda x, y, z: noise3(x * 2, y * 2, z * .5, 1.5, 3) * 3, ["#5c3e26", "#704c2e", "#86603a"]))
    m.dot(-1, 0, 9, "#3a2a1c")
    return m


def golden_fruit(v):
    m = Model(14, 12, 16)
    m.ball(0, 0, 4.6, 4.6, "#ffce30")
    m.paint(m.mball(-1.8, 1.5, 6.5, 1.4), "#fff6c8", flag=FLAT)
    m.line((0, 0, 9), (0, 0, 10.5), "#6c4428")
    m.ball(2.2, 0, 10.5, 2, "#54aa50", ry=1.2, rz=1)
    return m


def berry(v):
    m = Model(10, 10, 10)
    m.ball(0, 0, 3, 3.1, speckle(BERRY[v], [4, 1], v))
    m.paint(m.mball(-1.2, 1, 4.4, .9), "#fff0f0", flag=FLAT)
    m.ball(1.6, 0, 6.3, 1.4, "#54aa50", ry=.9, rz=.7)
    return m


def jellyfish(v):
    """three frames: the bell squeezes and the arms swing"""
    m = Model(22, 14, 22)
    squeeze = [0, .8, 1.6][v]
    zc = 13.5 + [0, 1, 1][v]
    bell = m.mball(0, 0, zc, 8.5 - squeeze * .5, 6, 6.4 - squeeze) & (m.Z >= zc - 2)
    m.fill(bell, by(lambda x, y, z: np.where(z < zc, 0, 1 + (noise3(x, y, z, 2, 5) > .7)), ["#c886c4", "#ee9cce", "#f6b8dc"]))
    m.paint(m.mball(-2.5, 1, zc + 3, 2.2, 1.6, 1.4), "#ffd6ec", flag=FLAT)
    for i, dx in enumerate((-4.5, -1.5, 1.5, 4.5)):
        swing = math.sin(v * 2.1 + dx * .9) * 2
        m.curve([(dx, 0, zc - 2), (dx + swing * .5, 0, zc - 6), (dx + swing, 0, 1.5)], "#c882c4", r=0)
    return m


def pusher(m, x, step):
    """a vendor walking along +x, leaning into a handle"""
    skin, shirt, legs, hat = "#d6a47c", "#f0ece0", "#464c6e", "#dec482"
    for side, ph in ((-2, step), (2, -step)):
        m.line((x - 1, side, 13), (x - 1 + ph * 4, side, 0), legs, r=1)
    m.tube([(x - 1, 0, 13), (x + 2, 0, 22)], [3.4, 3.2], shirt)
    m.ball(x + 3, 0, 25.5, 3, skin)
    m.cyl(x + 3, 0, 5.5, 27.5, 28, hat)
    m.cyl(x + 3, 0, 3, 28, 30, hat)
    for side in (-3.5, 3.5):
        m.line((x + 2, side, 20), (x + 8, side * .9, 15), shirt, r=0)
        m.dot(x + 8.5, side * .9, 15, skin, r=0)


def handcart(v):
    """facing +x; two frames of the vendor's stride"""
    m = Model(64, 24, 34, ox=40)
    m.box(-16, 16, -9, 9, 5, 11, wood(951, ["#8a6038", "#9c7046", "#b08050"], 0))
    m.paint(m.surface("side") & (np.abs(m.X) % 8 < 1), "#5c3e26")
    for dx in (-10, 10):
        for side in (-9.5, 9.5):
            wheel = ((m.X - dx) ** 2 + (m.Z - 4.2) ** 2 <= 17.6) & (np.abs(m.Y - side) <= .8)
            m.fill(wheel, by(lambda x, y, z: (((x - dx) ** 2 + (z - 4.2) ** 2) < 3) * 1, ["#3c3840", "#96929a"]))
    for k in range(4):
        x = -10.5 + k * 7
        m.ball(x, 2.5 if k % 2 else -2, 14.2, 4.1, speckle(FRUIT[[3, 1, 2, 0][k]], [3, 1], k))
    for side in (-4.2, 4.2):
        m.line((-16, side, 10), (-25.5, side, 14.5), "#9c7046", r=0)
    m.line((-25.5, -5, 14.5), (-25.5, 5, 14.5), "#9c7046")
    pusher(m, -34.5, [1, -1][v] * .6)
    return m


def flag(v):
    """the summit flag in every body colour, two frames of flapping each"""
    m = Model(26, 6, 40, ox=2)
    colour, flap = PLAY[v // 2], v % 2
    m.cyl(0, 0, 1, 0, 36, "#e6e2d8")
    m.ball(0, 0, 37.2, 1.6, "#fad65a")
    for x in range(1, 18):
        wave = math.sin(x * .45 + flap * 2.4) * (x / 18) * 1.6
        z0 = 25 + (1 if flap else 0) - (x / 18) * 1.5
        m.box(x, x, round(wave), round(wave), z0, z0 + 10, colour)
    return m


def lantern(v):
    """v0 a red paper lantern on a cord, v1 a small glowing lamp"""
    if v == 1:
        m = Model(6, 6, 8)
        m.box(-1, 1, -1, 1, 0, 4, "#ffd078", flag=GLOW)
        m.box(-2, 2, -2, 2, 4, 5, "#3a3238")
        return m
    m = Model(8, 8, 12)
    m.ball(0, 0, 5.5, 2.6, bands(["#e23430", "#b62624"], 2, 1.5), rz=2.8)
    m.paint(m.mball(-1, 1, 6.5, .8), "#ff9a7a", flag=FLAT)
    m.line((0, 0, 2), (0, 0, 0), "#fac850")
    m.box(-1, 1, -1, 1, 8, 9, "#3a2a24")
    return m


def post(v):
    """v0 a thin grey rope post, v1 a wooden rail post, v2 a red mooring post"""
    m = Model(6, 6, 12)
    if v == 0:
        m.cyl(0, 0, .6, 0, 6, "#969aa6")
        m.dot(0, 0, 6, "#c8ccd4")
    elif v == 1:
        m.cyl(0, 0, 1, 0, 8, wood(5, WOOD))
    else:
        m.cyl(0, 0, 1.3, 0, 10, by(lambda x, y, z: (z > 7) * 1, ["#e2544c", "#f6f0e8"]))
        m.cyl(0, 0, 1.8, 9, 10, "#b8382f")
    return m


def dock(v):
    """a plank landing reaching out along +x"""
    m = Model(40, 16, 4)
    m.box(-18, 18, -7, 7, 0, 2, by(lambda x, y, z: np.where((x + 18) % 5 < .8, 0, 1 + (noise3(x, y, z, 3, 8) > .6)), ["#6c4c30", "#96704a", "#a8805a"]))
    for x in (-17, 16):
        for y in (-7, 6):
            m.box(x, x + 1, y, y + 1, 0, 3, "#5c3e26")
    return m


def alley_bar(v):
    """the yellow and black height bar across the end of an alley"""
    m = Model(18, 4, 3)
    m.box(-7, 7, 0, 0, 0, 1, by(lambda x, y, z: (np.floor((x + 7) / 2) % 2), ["#f4be42", "#2c2a30"]))
    return m


def cloud(v):
    """a cloud lying on the slope, 3.4 units in radius at scale 1; creatures ride on it"""
    m = Model(112, 50, 16)
    r = 34
    lobes = [(0, 0, 5, r, r * .6, 6), (-r * .55, 2.5, 4, r * .7, r * .42, 5), (r * .6, 2.5, 4, r * .75, r * .45, 5)]
    if v:
        lobes.append((r * .15, -r * .35, 5, r * .45, r * .3, 5))
    for i, (x, y) in enumerate(ring(7, r * .5, 61 + v, .5)):  # puffs heaped on top
        lobes.append((x * 1.3, y * .6, 8 + rand(61, i) * 2, 9 + rand(62, i) * 4, 7, 4))
    f = np.full(m.occ.shape, np.inf)
    for (cx, cy, cz, rx, ry, rz) in lobes:
        f = np.minimum(f, ((m.X - cx) / rx) ** 2 + ((m.Y - cy) / ry) ** 2 + ((m.Z - cz) / rz) ** 2)
    m.fill((f <= 1) & (m.Z >= 1), by(lambda x, y, z: np.where(z < 3, 0, np.where(noise3(x, y, z, 6, 3) > .62, 2, 1)), ["#c4cce4", "#ffffff", "#eef2fb"]))
    return m


def mist(v):
    """a bank of fog, seen through: 6 by 4 units at scale 1"""
    m = Model(130, 86, 14)
    s = 991 + v
    blobs = [(0, 0, 6, 34, 22, 6)] + [(x * 1.3, y, 5 + rand(s, i) * 2, 22, 14, 5) for i, (x, y) in enumerate(ring(5, 24, s, .4))]
    f = np.full(m.occ.shape, np.inf)
    for (cx, cy, cz, rx, ry, rz) in blobs:
        f = np.minimum(f, ((m.X - cx) / rx) ** 2 + ((m.Y - cy) / ry) ** 2 + ((m.Z - cz) / rz) ** 2)
    f += (noise3(m.X, m.Y, m.Z, 8, s) - .5) * .6
    m.fill((f <= 1) & (m.Z >= 2), by(lambda x, y, z: (z > 7) * 1, ["#dde2ec", "#f2f4f8"]), flag=MIST)
    return m


MODELS = {
    "coconut": (coconut, 1, {"spin": 1}),
    "golden-fruit": (golden_fruit, 1, {"fixed": 1}),
    "berry": (berry, 3, {"fixed": 1}),
    "jellyfish": (jellyfish, 3, {"fixed": 1}),
    "handcart": (handcart, 2, {"fixed": 1}),
    "flag": (flag, 14, {"fixed": 1}),
    "lantern": (lantern, 2, {"fixed": 1}),
    "post": (post, 3, {"fixed": 1}),
    "dock": (dock, 1, {"fixed": 1}),
    "alley-bar": (alley_bar, 1, {"fixed": 1}),
    "cloud": (cloud, 2, {"fixed": 1, "edge": 9}),
    "mist": (mist, 2, {"fixed": 1, "bare": 1}),
}
