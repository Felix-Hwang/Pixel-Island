"""Pachy: a huge bony dome ringed with knobs on a short upright body. Sculpted on its side view."""
from sculpt import Model
from side import Pic

META = {"cadence": 1.05, "bounce": .9, "lean": .2, "tail": {"sway": .08}}


def build():
    p = Pic("pachycephalosaurus", 1.6, 31, eyes=[(38, 46, 25, 32)], lift=3)
    P, r = p.P, p.r
    m = Model()
    m.tube([P(17, 36), P(27, 37), P(36, 34)], [r(7), r(9), r(8)], wide=.85)
    m.tube([P(17, 35), P(12, 35), P(7, 35)], [r(5), r(3.5), r(2)], part="tail", wide=.85, param=(0, 1))
    m.tube([P(34, 33), P(40, 27)], [r(7), r(7)], part="head", wide=.85, param=(0, .5))
    m.ball(P(43, 23), r(9), part="head", param=1, wide=.75)               # the dome
    m.tube([P(48, 30), P(54, 31)], [r(5), r(3.5)], part="head", wide=.8, param=(1, 1))
    p.apply(m)
    # As in the picture, only the dome is ivory: the face below it is the body colour with a pale throat.
    dome, throat = P(0, 21)[2], P(0, 33)[2]
    m.paint("bone", lambda f, s, u: u > dome, part="head", on=("body", "light", "dark"))
    m.paint("body", lambda f, s, u: (u <= dome) & (u > throat), part="head", on=("light", "bone"))
    m.paint("light", lambda f, s, u: u <= throat, part="head", on=("body", "bone"))
    for a in (.9, 1.5, -.9, -1.5):                                          # bony knobs behind the dome
        p.spike(m, 35, 21, a, 1.6, 1.3, part="head", param=1, lean=1.2)
    p.legs2(m, [(30, 40, 2), (34, 46, 1), (29, 51), (31, 55)], 5.5, [5, 3.2, 2.4, 2.6], .24)
    p.arms(m, (38, 36), (41, 40), (45, 41), r=2)
    return m
