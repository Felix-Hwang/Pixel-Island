"""Raptor: slim and fast, a feathered crest and tail fan, long clawed arms. Sculpted on its side view."""
from sculpt import Model
from side import Pic

META = {"cadence": 1.15, "bounce": 1, "lean": .16, "tail": {"sway": .08}}


def build():
    p = Pic("velociraptor", 1.3, 30, eyes=[(51, 57, 15, 21)], ink=[(50, 64, 19, 28)])
    P, r = p.P, p.r
    m = Model()
    m.tube([P(19, 30), P(30, 30), P(41, 30)], [r(5.5), r(7), r(6)], wide=.75)
    # the tail ends in a fan of feathers: flat, so it is narrow from above
    m.tube([P(22, 29), P(14, 26), P(7, 23), P(1, 20)], [r(4.5), r(3), r(4), r(3.5)], part="tail", wide=.5, param=(0, 1))
    m.tube([P(40, 30), P(47, 24)], [r(5.5), r(4.5)], part="head", wide=.8, param=(0, .5))
    m.tube([P(48, 21), P(56, 19), P(63, 21)], [r(5.5), r(4.5), r(3)], part="head", wide=.75, param=(.6, 1))
    p.wall(m, 46, 60, 11, 18, 1.5, part="head", param=1, age=.3)           # the feather crest
    p.legbox(m, "leg0", 12, 30, 35, 56, 5, 2.5, ph=0, stride=.28)
    p.legbox(m, "leg1", 30, 46, 36, 54, -5, 2.5, ph=.5, stride=.28)
    p.apply(m)
    p.arms(m, (41, 30), (44, 35), (50, 38))
    return m
