"""Tritops: a round frill standing behind the head, two long brow horns and a nose horn. Sculpted on its side view."""
import numpy as np

from sculpt import Model
from side import Pic

META = {"motion": "heavy", "cadence": .95, "bounce": .7, "lean": .08, "tail": {"sway": .07}}


def build():
    p = Pic("triceratops", 1.52, 31, eyes=[(46, 54, 23, 30)])
    P, r = p.P, p.r
    m = Model()
    m.tube([P(12, 30), P(24, 30), P(36, 31)], [r(11), r(13), r(11)], wide=.95)
    m.tube([P(12, 30), P(6, 29), P(2, 28)], [r(5), r(3.5), r(2)], part="tail", wide=.9, param=(0, 1))
    m.tube([P(42, 28), P(50, 29), P(58, 32)], [r(8), r(7), r(5)], part="head", wide=.85, param=(.3, 1))
    m.ball(P(40, 23), r(3.5), part="head", param=.3, wide=4, tall=4)        # the frill, a shield across the neck
    for s in (1, -1):
        m.tube([P(47, 20, s * 4), P(56, 15, s * 5)], [r(2), r(1.2)], part="head", param=1, age=.3)  # brow horns
    m.tube([P(55, 30), P(59, 26)], [r(1.8), r(1)], part="head", param=1, age=.3)                    # nose horn
    for name, hip, foot, s, ph, run in (("leg0", (42, 40), (43, 54), 9, 0, 0), ("leg1", (36, 40), (37, 54), -9, .5, .1),
                                         ("leg2", (15, 40), (15, 54), 9, .5, .5), ("leg3", (24, 40), (25, 54), -9, 0, .6)):
        p.leg(m, name, hip, foot, s, 4.5, 3.6, ph=ph, phRun=run, stride=.15)
    p.apply(m)
    # the frill: a shield with an ivory rim around a green middle, as in the picture
    c, R = P(40, 23), r(14)
    m.paint("bone", lambda f, s, u: (abs(f - c[0]) < r(3.6)) & (np.hypot(s, u - c[2]) > R * .78), on=("body", "light", "dark"))
    m.paint("body", lambda f, s, u: (abs(f - c[0]) < r(3.6)) & (np.hypot(s, u - c[2]) > R * .4) & (np.hypot(s, u - c[2]) <= R * .78),
            on=("bone", "light"))
    return m
