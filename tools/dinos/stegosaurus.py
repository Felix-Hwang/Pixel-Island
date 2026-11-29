"""Stego: a high back carrying tall plates, a small low head and a spiked tail. Sculpted on its side view."""
import numpy as np

import sculpt
from sculpt import Model
from side import Pic

META = {"motion": "heavy", "cadence": .9, "bounce": .6, "lean": .04, "tail": {"sway": .1}}


def stagger(m, top, probe, step):
    """Seen from above, plates in one sheet merge into a single block. Each plate (a run of columns between the
    cut lines, found at height probe) moves step voxels to one side, alternating, so the two rows overlap with a
    step in depth. Everything above top moves with its plate."""
    u0, up = int(top * sculpt.VOX) + 1, int(probe * sculpt.VOX)
    cols = m.occ[up:up + 2].any((0, 1))
    side, f = 1, 0
    while f < m.nf:
        if not cols[f]:
            f += 1
            continue
        e = f
        while e < m.nf and cols[e]:
            e += 1
        for name in ("occ", "mat", "part", "param", "age"):
            a = getattr(m, name)
            block = a[u0:, :, f:e].copy()
            a[u0:, :, f:e] = 0
            a[u0:, :, f:e] = np.roll(block, side * step, axis=1)
        side = -side
        f = e


def build():
    p = Pic("stegosaurus", 1.62, 31, eyes=[(53, 59, 27, 33)])
    P, r = p.P, p.r
    m = Model()
    m.tube([P(15, 36), P(30, 36), P(47, 37)], [r(6), r(7), r(6)], wide=1.25)        # the back stays under the plates
    m.tube([P(17, 33), P(10, 33), P(2, 32)], [r(6), r(4), r(2.5)], part="tail", wide=.9, param=(0, 1))
    m.tube([P(45, 36), P(52, 33), P(61, 33)], [r(6.5), r(5), r(4)], part="head", wide=.85, param=(0, 1))
    p.wall(m, 12, 58, 6, 31, 1.5)                                          # the plates, cut out by the outline
    p.wall(m, 0, 12, 26, 33, 1.5, part="tail", param=1, age=.3)            # tail spikes
    for name, hip, foot, s, ph, run in (("leg0", (39, 40), (37, 54), 7, 0, 0), ("leg1", (43, 40), (45, 54), -7, .5, .1),
                                         ("leg2", (20, 40), (18, 54), 7, .5, .5), ("leg3", (27, 40), (28, 54), -7, 0, .6)):
        p.leg(m, name, hip, foot, s, 4, 3.2, ph=ph, phRun=run, stride=.15)
    p.apply(m)
    p.cut(m, 12, 58, 4, 29)
    top, thin = P(0, 29)[2], r(2.5)
    m.paint("bone", lambda f, s, u: (u > top) & (abs(s) < thin), on=("body", "light"))   # the plates are ivory
    stagger(m, top, P(0, 22)[2], max(1, round(r(2.5) * sculpt.VOX)))
    return m
