"""Current Isles: huts, boats, the lighthouse and what lives in the shallows."""
import math

import numpy as np

from beach import LIGHT_WOOD, THATCH, WOOD, wood
from vox import FLAT, GLOW, Model, bands, by, mottle, noise3, rand, ring


def thatch_roof(m, x0, x1, y0, y1, z0, z1, seed, ridge=.3):
    roof = m.mhip(x0, x1, y0, y1, z0, z1, ridge=ridge)
    hem = noise3(m.X, m.Y, 0, 1.5, seed) * 3
    edge = np.maximum(np.abs(m.X - (x0 + x1) / 2) - (x1 - x0) / 2 + 4, np.abs(m.Y - (y0 + y1) / 2) - (y1 - y0) / 2 + 4) > 0
    roof &= m.Z >= z0 + hem * edge
    m.fill(roof, by(lambda x, y, z: (noise3(x * .5, y * .5, z * 2, 2, seed) * 3.4) + (np.abs(x) % 5 < 1) * .6, THATCH))
    m.carve(roof & m.mhip(x0 + 2, x1 - 2, y0 + 2, y1 - 2, z0 - 1, z1 - 3, ridge=ridge) & (m.Z < z0 + 6))


def pavilion(v):
    m = Model(54, 40, 46)
    s = 601 + v * 3
    m.box(-20, 20, -12, 12, 0, 3, wood(s, LIGHT_WOOD, 0))
    m.paint(m.surface("top") & (np.abs(m.X) % 4 < .8), "#b8905e")
    for x in (-19, 18):
        for y in (-11, 10):
            m.box(x, x + 2, y, y + 2, 0, 26, wood(s, WOOD))
    m.line((-19, 11, 9), (19, 11, 9), WOOD[0])
    thatch_roof(m, -26, 26, -17, 17, 24, 40 + v * 2, s)
    return m


def hull(m, L, Wd, H, cols, seed, inside="#e8dcc0", seats=2):
    """a rowing-boat hull along x: pointed bow at +x, rounded stern"""
    t = np.clip((m.X + L) / (2 * L), 0, 1)
    half = Wd * np.sqrt(np.clip(1 - ((m.X - L * .15) / (L * 1.02)) ** 2, 0, 1)) * np.where(m.X > 0, 1 - (m.X / L) ** 2 * .6, 1)
    depth = np.clip(1 - (m.Y / np.maximum(half, .1)) ** 2, 0, 1)
    shell = (np.abs(m.X) <= L) & (np.abs(m.Y) <= half) & (m.Z <= H) & (m.Z >= H * (1 - depth ** .5) - .5)
    m.fill(shell, by(lambda x, y, z: np.where(z > H - 2, 1, 0), cols))
    m.carve(shell & (np.abs(m.Y) <= half - 1.5) & (np.abs(m.X) <= L - 2.5) & (m.Z >= 2))
    m.fill((np.abs(m.X) <= L - 2) & (np.abs(m.Y) <= half - 1) & (m.Z >= 1.5) & (m.Z < 2.5), wood(seed, [inside, "#d8c8a8"], 0))
    for k in range(seats):
        x = -L * .5 + k * L / max(seats - 1, 1) * .9
        m.fill((np.abs(m.X - x) <= 1.5) & (np.abs(m.Y) <= half - 1) & (np.abs(m.Z - (H - 1.5)) <= .5), LIGHT_WOOD[0])


def boat(v):
    m = Model(36, 20, 10)
    hull(m, 15, 7, 6, [["#2c6ed0", "#f2f2f2"], ["#2c6ed0", "#f6f0e6"]][v], 611 + v)
    return m


def ferry(v):
    m = Model(44, 22, 18)
    hull(m, 19, 8.5, 7, ["#b83a30", "#e8dcc8"], 621, seats=3)
    m.box(-12, -4, -5, 5, 7, 12, wood(621, WOOD, 0))
    m.box(-13, -3, -6, 6, 12, 13, "#d8c090")
    m.line((10, 0, 7), (10, 0, 15), WOOD[0])
    m.box(10, 13, 0, 0, 13, 15, "#f0c040")
    return m


def buoy(v):
    m = Model(14, 14, 10)
    m.ball(0, 0, 3, 5, by(lambda x, y, z: (z > 3.5) * 1, ["#f2f0ec", "#d82c34"]), rz=4)
    m.cyl(0, 0, 1, 6, 8, "#e8e8e8")
    m.dot(0, 0, 9, "#f8d860" if v else "#e8e8e8", flag=GLOW if v else 0)
    return m


def coral(v):
    m = Model(16, 14, 14)
    s = 631 + v * 5
    cols = [["#f07c7c", "#f89a8c"], ["#f06a84", "#f68aa0"], ["#e8708c", "#f6a0a8"]][v]
    for i, (x, y) in enumerate(ring(5, 3.5, s, .6)):
        top = (x * 1.6, y * 1.4, 7 + rand(s, i) * 5)
        mid = (x * .9, y * .8, top[2] * .55)
        m.curve([(x * .2, y * .2, 0), mid, top], cols[i % 2], r=0)
        m.line(mid, (mid[0] + y * .5, mid[1] - x * .5, top[2] - 1), cols[(i + 1) % 2])
        m.dot(*top, cols[1], r=0)
    m.ball(0, 0, 0, 3, cols[0], rz=1.5)
    return m


def clam(open_):
    def build(v):
        m = Model(28, 24, 18)
        shell = by(lambda x, y, z: np.where(np.abs(np.arctan2(y, x) * 9) % 2 < .7, 0, 1), ["#a898c0", "#e4daf0"])
        lower = m.mball(0, 0, 1.5, 9, 7, 3) & (m.Z <= 2.5)
        m.fill(lower, shell)
        if not open_:
            m.fill(m.mball(0, 0, 2.5, 9, 7, 3.5) & (m.Z > 2.5), shell)
            m.paint(m.mbox(-9, 9, -7, 7, 2, 3) & m.surface("side"), "#8a7aa0")
            return m
        m.fill(m.mball(0, 0, 2.3, 7.5, 5.5, 1) & (m.Z >= 2.3), "#f0d8e8", flag=FLAT)
        # the top half stands up behind, its inside toward the camera
        back = ((m.X / 9) ** 2 + ((m.Z - 9) / 7.5) ** 2 <= 1) & (np.abs(m.Y + 6.5 - (m.Z - 2) * .25) <= 1.2) & (m.Z > 2)
        m.fill(back, shell)
        m.paint(back & (m.Y >= -6.5 + (m.Z - 2) * .25), "#f0d8e8")
        m.ball(0, 0, 4.5, 2.8, "#fbf8fb")
        m.dot(-1, 1, 7, "#ffffff", flag=GLOW)
        return m
    return build


def lighthouse(v):
    m = Model(32, 32, 60)
    s = 641 + v
    m.fill(m.mblob([(x, y, 1, 5, 3) for x, y in [(-7, 0), (6, -2), (0, 6), (2, -7), (-4, -6), (7, 5)]], s, .2, 3), mottle(["#8a929a", "#a8b0b6"], 3, s))
    h = 40 + v * 3
    stripe = by(lambda x, y, z: (np.floor((z - 3) / 7) % 2), ["#f6f4f0", "#d82c34"])
    m.cyl(0, 0, 8, 3, h, stripe, r1=6)
    m.paint(m.mbox(-1, 1, 6, 9, 10, 15), "#3c4450")
    m.cyl(0, 0, 8, h, h + 1, "#3c4450")
    m.cyl(0, 0, 5, h + 1, h + 7, "#f8d860", flag=GLOW)
    m.paint(m.mcyl(0, 0, 5, h + 1, h + 7) & (np.abs(m.X) < 1), "#3c4450")
    m.cyl(0, 0, 7, h + 7, h + 13, "#d82c34", r1=.5)
    return m


MODELS = {
    "pavilion": (pavilion, 2, {"at": 1}),
    "boat": (boat, 2, {"at": .6}),
    "ferry": (ferry, 1, {"at": .9}),
    "buoy": (buoy, 2, {"spin": 1}),
    "coral": (coral, 3, {"spin": 1, "at": .2}),
    "clam-shut": (clam(False), 2, {"at": .5}),
    "clam-open": (clam(True), 2, {"at": .5}),
    "lighthouse": (lighthouse, 2, {"at": .6}),
}
