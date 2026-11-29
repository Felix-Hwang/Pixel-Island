"""Ankylo: low, wide and armoured, spikes along the back, a club on the tail. Sculpted on its side view."""
import numpy as np

from sculpt import Model
from side import Pic

META = {"motion": "heavy", "cadence": .9, "bounce": .5, "lean": .04, "tail": {"sway": .12}}


def build():
    p = Pic("ankylosaurus", 1.2, 32, eyes=[(51, 57, 27, 33)], lift=3)
    P, r = p.P, p.r
    m = Model()
    m.tube([P(17, 32), P(32, 31), P(48, 32)], [r(10), r(12), r(10)], wide=1.15)
    m.tube([P(17, 33), P(10, 33), P(4, 33)], [r(5), r(3.5), r(3)], part="tail", wide=.9, param=(0, 1))
    m.tube([P(47, 32), P(55, 32), P(60, 33)], [r(6), r(5.5), r(4)], part="head", wide=1.2, param=(0, 1))
    p.apply(m)
    # The shell, as in the picture: rounded plates in the body colour with dark seams between them and a pale
    # belly. The side view alone would smear its spikes into stripes across the back.
    c = P(32, 31)
    belly = P(0, 39)[2]
    seam = lambda f, s, u: ((np.floor(f / r(6.5)) + np.floor(np.arctan2(s, u - c[2]) / .55)) % 2 == 0)
    m.paint("body", lambda f, s, u: u > belly, part="body", on=("dark", "light", "bone", "ink"))
    m.paint("dark", lambda f, s, u: (u > belly) & seam(f, s, u) & (np.abs(np.mod(f / r(6.5), 1) - .5) > .38), part="body")
    m.paint("light", lambda f, s, u: u <= belly + r(1), part="body", on=("body", "dark"))
    m.paint("body", lambda f, s, u: np.ones_like(f, bool), part="tail", on=("dark", "light", "bone", "ink"))
    # rows of ivory spikes: two along the back, one along each flank, knobs down the tail, and the club
    for k, x in enumerate(range(18, 48, 6)):
        for a in (.45, -.45):
            p.spike(m, x + (k % 2) * 3, 31, a, 3.2, 1.8, lean=.3)
        for a in (1.35, -1.35):
            p.spike(m, x + 2, 33, a, 3.6, 1.8, lean=.4)
    for x in (13, 8):
        for a in (.9, -.9):
            p.spike(m, x, 33, a, 2.2, 1.4, part="tail", param=.6, lean=.3)
    m.ball(P(4, 33), r(3.4), "dark", "tail", param=1, wide=1.5)                  # the club, with ivory knobs
    for a in (1.3, -1.3):
        p.spike(m, 4, 33, a, 1.6, 1.6, part="tail", param=1)
    # an ivory beak and a horn at the back of each cheek, as in the picture
    m.paint("bone", lambda f, s, u: f > P(58.5, 0)[0], part="head", on=("body", "light", "dark"))
    for a in (1.5, -1.5):
        p.spike(m, 51, 31, a, 2.4, 1.5, part="head", param=1, lean=.8)
    p.legs4(m, [(43, 37, 1), (44, 44), (44, 50)], [(20, 37, 1), (19, 44), (20, 50)], 10, [4.5, 3.8, 3.6], [4.8, 4, 3.8], .12)
    return m
