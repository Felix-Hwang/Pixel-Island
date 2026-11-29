"""Spino: a tall spined sail along the back, a long crocodile snout, a raised tail. Sculpted on its side view."""
import numpy as np

from sculpt import Model
from side import Pic

META = {"cadence": .95, "bounce": .8, "lean": .12, "tail": {"sway": .1}}


def build():
    p = Pic("spinosaurus", 1.65, 30, eyes=[(51, 57, 22, 29)], lift=3)
    P, r = p.P, p.r
    m = Model()
    m.tube([P(13, 31), P(28, 31), P(43, 31)], [r(6.5), r(8), r(7)], wide=.75)
    m.tube([P(42, 30), P(50, 27), P(57, 29), P(63, 32)], [r(6), r(5.5), r(4), r(3)], part="head", wide=.75, param=(0, 1))
    p.apply(m)
    # a long, nearly level tail and a long snout, as in the picture (the side view's tail turns up short)
    m.tube([P(20, 32), P(10, 33), P(1, 32), P(-7, 30)], [r(5.5), r(4), r(2.6), r(1.4)], part="tail", wide=.75, under="light",
           param=(0, 1))
    m.tube([P(55, 29), P(61, 30.5), P(67, 31.5)], [r(3.4), r(2.8), r(2.2)], part="head", wide=.8, param=1)
    # The sail: a clean fan, ivory with green ribs in its lower part, as in the picture (the side view's ragged
    # spines break up when turned).
    arc = [(x, 9 + 12 * ((x - 31) / 14) ** 2 + (k % 2) * 2.5) for k, x in enumerate(np.linspace(17, 45, 15))]
    m.plate([P(x, y)[::2] for x, y in arc + [(45, 30), (15, 30)]], 0, r(3), "bone", "body", age=.3)
    m.paint("body", lambda f, s, u: (np.mod(f / r(4), 1) < .5) & (u < P(0, 16)[2]) & (u > P(0, 30)[2]) & (np.abs(s) < r(2)),
            on=("bone",))
    # the snout in the body colour over a pale jaw, as in the picture
    jaw = P(0, 30.5)[2]
    m.paint("body", lambda f, s, u: u > jaw, part="head", on=("bone", "light", "ink"))
    m.paint("light", lambda f, s, u: u <= jaw, part="head", on=("bone", "body", "ink"))
    p.legs2(m, [(28, 38, 2), (33, 46, 1), (27, 52), (30, 57)], 6, [5, 3.2, 2.3, 2.5], .26)
    p.arms(m, (40, 37), (43, 42), (47, 44), r=2)
    return m
