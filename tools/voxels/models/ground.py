"""Small things lying on the ground or growing low."""
import math

import numpy as np

from vox import FLAT, SWAY, Model, by, mottle, noise3, rand, ring, speckle


def pebbles(v):
    m = Model(16, 12, 5)
    s = 901 + v * 3
    cols = [["#b07c60", "#c8967a"], ["#8a929a", "#a8b0b6"], ["#8a929a", "#a8b0b6"], ["#b07c60", "#c8967a"]][v]
    for i, (x, y) in enumerate(ring(3 + v % 2, 3.2, s, .6)):
        r = 1.6 + rand(s, i) * 1.2
        m.ball(x, y, r * .6, r, speckle(cols, [3, 1], s + i), ry=r * .85, rz=r * .7)
    return m


def seaweed(v):
    m = Model(16, 14, 4)
    s = 911 + v * 3
    for i in range(9):
        a = rand(s, i) * math.tau
        x, y = math.cos(a) * 2, math.sin(a) * 2
        m.curve([(x * .3, y * .3, 0), (x * 2, y * 2, 1), (x * 3 + rand(s, i + 9) * 2 - 1, y * 3, 0)], ["#3a4422", "#4e5a2c", "#5e6a34"][i % 3])
    return m


def driftwood(v):
    m = Model(18, 14, 4)
    c = ["#9aa0a4", "#a8acae", "#8e9498"][v]
    a = [.5, -.4, .2][v]
    m.line((-math.cos(a) * 7, -math.sin(a) * 5, 1), (math.cos(a) * 7, math.sin(a) * 5, 1), c, r=1)
    if v == 2:
        m.line((2, 0, 1), (5, -4, 1), c)
    return m


def tuft(cols, n, h, spread, seed, flowers=None):
    def build(v):
        m = Model(14, 12, h + 4)
        s = seed + v * 5
        for i in range(n):
            a = rand(s, i) * math.tau
            lean = spread * (.5 + rand(s, i + 7))
            top = h * (.6 + rand(s, i + 14) * .4)
            m.line((math.cos(a) * .6, math.sin(a) * .6, 0), (math.cos(a) * lean, math.sin(a) * lean, top), cols[i % len(cols)], flag=SWAY)
        if flowers:
            for i, (x, y) in enumerate(ring(2 + v, 2, s)):
                m.dot(x, y, h * .9 + i % 2, flowers[i % len(flowers)], r=0, flag=SWAY)
                m.dot(x + 1, y, h * .9 + i % 2, flowers[i % len(flowers)], flag=SWAY)
        return m
    return build


def leaves(v):
    m = Model(16, 12, 3)
    s = 941 + v * 3
    cols = ["#c8641c", "#e08a2c", "#b04c18", "#d8a040"]
    for i, (x, y) in enumerate(ring(3, 2.5, s, .8)):
        a = rand(s, i) * math.tau
        leaf = (((m.X - x) * math.cos(a) + (m.Y - y) * math.sin(a)) / 3) ** 2 + ((-(m.X - x) * math.sin(a) + (m.Y - y) * math.cos(a)) / 1.6) ** 2 <= 1
        m.fill(leaf & (m.Z == min(i, 1)), cols[(i + v) % 4], flag=FLAT)
    return m


def puddle(v):
    m = Model(28, 18, 1)
    s = 951 + v
    rx, ry = [10, 11, 12][v], [6, 6.5, 5][v]
    blob = ((m.X / rx) ** 2 + (m.Y / ry) ** 2 + (noise3(m.X, m.Y, 0, 4, s) - .5) * .6 <= 1) & (m.Z == 0)
    m.fill(blob, by(lambda x, y, z: np.where((x / rx) ** 2 + (y / ry) ** 2 > .7, 0, np.where(noise3(x, y, 0, 2, s) > .7, 2, 1)), ["#5a7a94", "#6c94b4", "#a8d0e4"]), flag=FLAT)
    return m


def grate(v):
    m = Model(14, 12, 1)
    m.box(-6, 6, -5, 5, 0, 0, by(lambda x, y, z: np.where((np.abs(x) > 5) | (np.abs(y) > 4), 1, np.where((np.abs(x) % 3 < 1) | ((np.abs(y) < .5) & (v == 1)), 1, 0)), ["#1c1e24", "#5a5e66"]), flag=FLAT)
    return m


def twigs(v):
    m = Model(16, 12, 3)
    s = 961 + v
    for i in range(2 + v % 2):
        a = rand(s, i) * math.pi
        m.line((-math.cos(a) * 5, -math.sin(a) * 4, 0), (math.cos(a) * 5, math.sin(a) * 4, 0), ["#6c4428", "#8a5a36"][i % 2])
    return m


MODELS = {
    "pebbles": (pebbles, 4, {"spin": 1, "at": .2}),
    "seaweed": (seaweed, 3, {"spin": 1, "at": .2}),
    "driftwood": (driftwood, 3, {"spin": 1, "at": .2}),
    "beach-grass": (tuft(["#a8b058", "#d8d888", "#8a9a48"], 7, 9, 5, 921), 2, {"spin": 1, "bare": 1}),
    "alpine-grass": (tuft(["#4c9a34", "#7cc44c", "#3a8028"], 8, 8, 5, 931), 3, {"spin": 1, "bare": 1}),
    "weeds": (tuft(["#3f8a30", "#6ab048"], 6, 7, 4, 971, ["#f6d840", "#fbf6e8"]), 3, {"spin": 1, "bare": 1}),
    "leaves": (leaves, 3, {"spin": 1, "at": .2}),
    "puddle": (puddle, 3, {"at": .3}),
    "grate": (grate, 2, {"at": .3, "fixed": 1}),
    "twigs": (twigs, 3, {"spin": 1, "at": .2}),
}
