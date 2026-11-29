"""Tritops: a round frill standing behind the head, two long brow horns and a nose horn. Sculpted on its side view."""
import numpy as np

from sculpt import Model
from side import Pic

META = {"motion": "heavy", "cadence": .95, "bounce": .7, "lean": .08, "tail": {"sway": .07}}


def frill(m, c, R, t, tilt, bowl):
    """A round shield behind the head, leaning back by tilt (radians) and dished so its rim curves back: from the
    side it shows as a crescent, from the front as a disc. Ivory rim around a middle in the body colour."""
    c = np.asarray(c, float)
    n = np.array([np.cos(tilt), 0, np.sin(tilt)]); e2 = np.array([-np.sin(tilt), 0, np.cos(tilt)])
    sl = m._box(c - R - t, c + R + t)
    f, s, u = m._grid(sl)
    d = [f - c[0], s - c[1], u - c[2]]
    a = d[0] * n[0] + d[2] * n[2]
    x, y = s - c[1], d[0] * e2[0] + d[2] * e2[2]
    rho = np.hypot(x, y)
    on = (rho <= R) & (np.abs(a + bowl * rho * rho / R) <= t / 2) & (y > -R * .45)
    m._put(sl, on & (rho > R * .8), "bone", "head", 1, 0)
    m._put(sl, on & (rho <= R * .8), "body", "head", 1, 0)


def build():
    p = Pic("triceratops", 1.52, 31, eyes=[(46, 54, 23, 30)], lift=2)
    P, r = p.P, p.r
    m = Model()
    m.tube([P(12, 30), P(24, 30), P(36, 31)], [r(11), r(13), r(11)], wide=.95)
    m.tube([P(12, 30), P(6, 29), P(2, 28)], [r(5), r(3.5), r(2)], part="tail", wide=.9, param=(0, 1))
    m.tube([P(42, 28), P(50, 29), P(58, 32)], [r(8), r(7), r(5)], part="head", wide=.85, param=(.3, 1))
    p.apply(m)
    frill(m, P(40, 25), r(14), r(2.2), tilt=.5, bowl=.35)
    for s in (1, -1):                                                         # brow horns and the nose horn
        m.tube([P(49, 22, s * 3.5), P(53, 18, s * 4), P(58, 15, s * 4.5)], [r(2), r(1.4), r(.7)], "bone", "head", param=1, age=.3)
    m.tube([P(56, 30), P(60, 25)], [r(2), r(.9)], "bone", "head", param=1, age=.3)
    p.legs4(m, [(42, 39, 1), (43, 48), (42, 57)], [(18, 38, 1.5), (19, 48), (17, 57)], 9, [5, 4, 3.6], [5.5, 4.2, 3.8], .15)
    return m
