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
    m.tube([P(45, 34), P(46, 24), P(48, 15)], [r(6), r(4.5), r(4)], part="head", wide=.72, param=(0, .6))
    m.tube([P(47, 10), P(54, 10), P(61, 12)], [r(6.5), r(5.5), r(4.5)], part="head", wide=.8, param=(.7, 1))
    p.apply(m)
    p.legs4(m, [(45, 41, 1), (45, 51), (45, 59)], [(19, 41, 1), (19, 51), (18, 59)], 8, [4.5, 4, 3.8], [5, 4.2, 4], .14)
    return m
