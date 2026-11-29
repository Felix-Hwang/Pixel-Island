"""T-Rex: a huge skull with an open jaw, tiny arms, thick thighs and a long level tail.
Sculpted on its side view (picture pixels), then trimmed to its outline and painted from it."""
from sculpt import Model
from side import Pic

META = {"cadence": 1, "bounce": .9, "lean": .14, "tail": {"sway": .08}}


def build():
    p = Pic("tyrannosaurus", 1.52, 32, eyes=[(44, 56, 6, 14)], ink=[(46, 64, 12, 26)])
    P, r = p.P, p.r
    m = Model()
    m.tube([P(17, 29), P(28, 30), P(40, 31)], [r(8), r(10), r(9.5)], wide=.68)
    m.tube([P(19, 28), P(12, 29), P(5, 30), P(1, 31)], [r(7), r(5), r(3), r(1.5)], part="tail", wide=.85, param=(0, 1))
    m.tube([P(39, 30), P(45, 22)], [r(9), r(7.5)], part="head", wide=.8, param=(0, .5))
    m.tube([P(45, 12), P(54, 11), P(62, 13)], [r(7), r(6), r(4.5)], part="head", wide=.78, flat_top=.6, param=(.6, 1))
    m.tube([P(46, 25), P(54, 26), P(61, 23)], [r(4), r(3.2), r(2.6)], part="jaw", wide=.72, param=(1, 1))
    m.box(P(48, 24, -3), P(62, 15, 3), part="head", param=1)               # the open mouth, filled with its colours
    m.ball(P(26, 35, 6), r(8), part="leg0", param=.85, wide=.75)            # thighs
    m.ball(P(39, 36, -6), r(8), part="leg1", param=.85, wide=.75)
    p.legbox(m, "leg0", 14, 31, 40, 60, 6, 3.5, ph=0, stride=.26)
    p.legbox(m, "leg1", 31, 50, 40, 60, -6, 3.5, ph=.5, stride=.26)
    p.apply(m)
    p.arms(m, (42, 32), (44, 37), (48, 39))
    return m
