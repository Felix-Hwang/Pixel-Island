"""Pachy: a huge bony dome ringed with knobs on a short upright body. Sculpted on its side view."""
from sculpt import Model
from side import Pic

META = {"cadence": 1.05, "bounce": .9, "lean": .2, "tail": {"sway": .08}}


def build():
    p = Pic("pachycephalosaurus", 1.6, 31, eyes=[(38, 46, 25, 32)])
    P, r = p.P, p.r
    m = Model()
    m.tube([P(17, 36), P(27, 37), P(36, 34)], [r(7), r(9), r(8)], wide=.85)
    m.tube([P(17, 35), P(12, 35), P(7, 35)], [r(5), r(3.5), r(2)], part="tail", wide=.85, param=(0, 1))
    m.tube([P(34, 33), P(40, 27)], [r(7), r(7)], part="head", wide=.85, param=(0, .5))
    m.ball(P(42, 21), r(13), part="head", param=1, wide=.85)               # the dome
    m.tube([P(48, 30), P(54, 31)], [r(5), r(3.5)], part="head", wide=.8, param=(1, 1))
    p.legbox(m, "leg0", 18, 32, 43, 57, 5, 3, ph=0, stride=.24)
    p.legbox(m, "leg1", 32, 46, 43, 57, -5, 3, ph=.5, stride=.24)
    p.apply(m)
    p.arms(m, (38, 35), (40, 39), (44, 40))
    return m
