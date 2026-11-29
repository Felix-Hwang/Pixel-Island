"""Brachio: a long neck rising high from the shoulders, a small head, thick pillar legs. Sculpted on its side view."""
from sculpt import Model
from side import Pic

META = {"motion": "heavy", "cadence": .75, "bounce": .4, "lean": .03, "tail": {"sway": .07}}


def build():
    p = Pic("brachiosaurus", 1.68, 33, eyes=[(45, 52, 5, 12)])
    P, r = p.P, p.r
    m = Model()
    m.tube([P(17, 37), P(30, 35), P(45, 36)], [r(8), r(10), r(9)], wide=.95)
    m.tube([P(18, 36), P(10, 36), P(2, 36)], [r(6), r(4), r(2)], part="tail", wide=.9, param=(0, 1))
    m.tube([P(45, 34), P(46, 24), P(48, 15)], [r(7), r(5.5), r(5)], part="head", wide=.85, param=(0, .6))
    m.tube([P(47, 10), P(54, 10), P(61, 12)], [r(6.5), r(5.5), r(4.5)], part="head", wide=.8, param=(.7, 1))
    for name, hip, foot, s, ph, run in (("leg0", (45, 42), (45, 61), 8, 0, 0), ("leg1", (38, 42), (37, 58), -8, .5, .1),
                                         ("leg2", (17, 42), (17, 60), 8, .5, .5), ("leg3", (25, 42), (25, 58), -8, 0, .6)):
        p.leg(m, name, hip, foot, s, 4.5, 3.8, ph=ph, phRun=run, stride=.14)
    p.apply(m)
    return m
