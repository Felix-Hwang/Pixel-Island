"""Spino: a tall spined sail along the back, a long crocodile snout, a raised tail. Sculpted on its side view."""
from sculpt import Model
from side import Pic

META = {"cadence": .95, "bounce": .8, "lean": .12, "tail": {"sway": .1}}


def build():
    p = Pic("spinosaurus", 1.65, 30, eyes=[(51, 57, 22, 29)], ink=[(50, 64, 28, 36)])
    P, r = p.P, p.r
    m = Model()
    m.tube([P(13, 31), P(28, 31), P(43, 31)], [r(6.5), r(8), r(7)], wide=.75)
    m.tube([P(20, 31), P(12, 32), P(5, 29), P(1, 25)], [r(6), r(4.5), r(3), r(2)], part="tail", wide=.75, param=(0, 1))
    m.tube([P(42, 30), P(50, 27), P(57, 29), P(63, 32)], [r(6), r(5.5), r(4), r(3)], part="head", wide=.75, param=(0, 1))
    p.wall(m, 14, 46, 2, 27, 1.5, age=.3)                                  # the sail
    p.legbox(m, "leg0", 10, 28, 39, 59, 6, 3, ph=0, stride=.26)
    p.legbox(m, "leg1", 28, 42, 41, 59, -6, 3, ph=.5, stride=.26)
    p.apply(m)
    p.arms(m, (40, 37), (42, 42), (46, 45))
    return m
