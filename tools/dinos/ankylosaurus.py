"""Ankylo: low, wide and armoured, spikes along the back, a club on the tail. Sculpted on its side view."""
from sculpt import Model
from side import Pic

META = {"motion": "heavy", "cadence": .9, "bounce": .5, "lean": .04, "tail": {"sway": .12}}


def build():
    p = Pic("ankylosaurus", 1.2, 32, eyes=[(51, 57, 27, 33)])
    P, r = p.P, p.r
    m = Model()
    m.tube([P(17, 32), P(32, 31), P(48, 32)], [r(10), r(12), r(10)], wide=1.15)
    m.tube([P(17, 33), P(10, 33), P(4, 33)], [r(5), r(3.5), r(3)], part="tail", wide=.9, param=(0, 1))
    m.ball(P(5, 33), r(3.5), part="tail", param=1, wide=1.8)                # the club
    m.tube([P(47, 32), P(55, 32), P(60, 33)], [r(6), r(5.5), r(4)], part="head", wide=1.2, param=(0, 1))
    for name, hip, foot, s, ph, run in (("leg0", (43, 40), (44, 49), 9, 0, 0), ("leg1", (37, 40), (38, 49), -9, .5, .1),
                                         ("leg2", (20, 40), (19, 49), 9, .5, .5), ("leg3", (27, 40), (28, 49), -9, 0, .6)):
        p.leg(m, name, hip, foot, s, 4, 3.4, ph=ph, phRun=run, stride=.12)
    p.apply(m)
    return m
