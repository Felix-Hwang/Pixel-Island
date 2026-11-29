"""T-Rex: a huge skull with an open jaw, tiny arms, thick thighs and a long level tail.
Sculpted on its side view (picture pixels), then trimmed to its outline and painted from it."""
from sculpt import Model
from side import Pic

META = {"cadence": 1, "bounce": .9, "lean": .14, "tail": {"sway": .08}}


def build():
    p = Pic("tyrannosaurus", 1.52, 32, eyes=[(44, 56, 6, 14)], ink=[(46, 64, 12, 26)], lift=5)
    P, r = p.P, p.r
    m = Model()
    m.tube([P(17, 29), P(28, 30), P(40, 31)], [r(8), r(10), r(9.5)], wide=.68)
    m.tube([P(19, 28), P(12, 29), P(5, 30), P(1, 31)], [r(7), r(5), r(3), r(1.5)], part="tail", wide=.85, param=(0, 1))
    m.tube([P(39, 30), P(45, 22)], [r(9), r(7.5)], part="head", wide=.8, param=(0, .5))
    m.tube([P(45, 12), P(54, 11), P(62, 13)], [r(7), r(6), r(4.5)], part="head", wide=.78, flat_top=.6, param=(.6, 1))
    m.tube([P(46, 25), P(54, 26), P(61, 23)], [r(4), r(3.2), r(2.6)], part="jaw", wide=.72, param=(1, 1))
    m.box(P(48, 24, -3), P(62, 15, 3), part="head", param=1)               # the open mouth, filled with its colours
    p.apply(m)
    p.legs2(m, [(29, 37, 2), (34, 45, 1), (29, 52), (32, 59)], 5, [5, 3.2, 2.4, 2.6], .26)
    p.arms(m, (43, 34), (46, 40), (50, 41))
    return m
