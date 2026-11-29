"""Parasaur: a long curved crest sweeping back from the head, a duck-billed snout. Sculpted on its side view."""
from sculpt import Model
from side import Pic

META = {"cadence": 1, "bounce": .8, "lean": .12, "tail": {"sway": .08}}


def build():
    p = Pic("parasaurolophus", 1.6, 31, eyes=[(46, 53, 19, 26)], lift=3)
    P, r = p.P, p.r
    m = Model()
    m.tube([P(18, 33), P(31, 33), P(43, 34)], [r(7), r(9), r(8)], wide=.8)
    m.tube([P(19, 32), P(11, 33), P(3, 33)], [r(6), r(4), r(2)], part="tail", wide=.85, param=(0, 1))
    m.tube([P(42, 33), P(47, 26)], [r(6.5), r(5.5)], part="head", wide=.8, param=(0, .5))
    m.tube([P(47, 23), P(54, 25), P(61, 29)], [r(5.5), r(4.5), r(3.5)], part="head", wide=.8, param=(.6, 1))
    p.wall(m, 18, 60, 3, 24, 1.5, part="head", param=.8, age=.3)           # the crest
    p.apply(m)
    p.legs2(m, [(30, 40, 2), (35, 47, 1), (29, 53), (32, 57)], 6, [5, 3.2, 2.3, 2.5], .26)
    p.arms(m, (43, 37), (45, 41), (49, 43), r=2)
    return m
