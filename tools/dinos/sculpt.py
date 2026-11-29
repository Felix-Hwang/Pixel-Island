"""Voxel sculpting for the dinosaur stacks (sprite stacking, see the sprite-stacking skill).

Models are written in the old template frame: [forward, left, up] in units of creature size, origin at the
ground point the creature stands on. VOX voxels make one unit. Every voxel keeps a material, a body part, a
part parameter (how far along a tail, how high up a leg) and the growth it appears at.
"""
import math

import numpy as np

VOX = 24  # build.py sets it for each level of detail
MATS = {"body": 0, "dark": 1, "light": 2, "bone": 3, "ink": 4, "eye": 5, "accent": 6, "white": 7}
PARTS = {"body": 0, "head": 1, "tail": 2, "leg0": 3, "leg1": 4, "leg2": 5, "leg3": 6, "arm": 7, "jaw": 8}
# the grid every model is carved in: forward, left, up in units
SPAN_F, SPAN_S, SPAN_U = (-1.7, 1.7), (-.8, .8), (0, 3.0)


class Model:
    def __init__(self):
        self.f0, self.s0 = round(-SPAN_F[0] * VOX), round(SPAN_S[1] * VOX)
        self.nf = self.f0 + round(SPAN_F[1] * VOX) + 1
        self.ns = self.s0 * 2 + 1
        self.nu = round(SPAN_U[1] * VOX) + 1
        shape = (self.nu, self.ns, self.nf)
        self.occ = np.zeros(shape, bool)
        self.mat = np.zeros(shape, np.uint8)
        self.part = np.zeros(shape, np.uint8)
        self.param = np.zeros(shape, np.uint8)
        self.age = np.zeros(shape, np.uint8)
        self.rig = {"legs": []}
        # voxel centres in units, one axis each
        self.F = (np.arange(self.nf) - self.f0) / VOX
        self.S = (np.arange(self.ns) - self.s0) / VOX
        self.U = (np.arange(self.nu) + .5) / VOX

    def _box(self, lo, hi):
        """index ranges of the grid between two unit corners"""
        fa = max(0, math.floor(lo[0] * VOX + self.f0)); fb = min(self.nf, math.ceil(hi[0] * VOX + self.f0) + 1)
        sa = max(0, math.floor(lo[1] * VOX + self.s0)); sb = min(self.ns, math.ceil(hi[1] * VOX + self.s0) + 1)
        ua = max(0, math.floor(lo[2] * VOX)); ub = min(self.nu, math.ceil(hi[2] * VOX) + 1)
        return slice(ua, ub), slice(sa, sb), slice(fa, fb)

    def _grid(self, sl):
        u, s, f = np.meshgrid(self.U[sl[0]], self.S[sl[1]], self.F[sl[2]], indexing="ij")
        return f, s, u

    def _put(self, sl, m, mat, part, param, age, keep=False):
        """fill mask m inside slice sl. keep: only fill voxels that are still empty"""
        if keep:
            m = m & ~self.occ[sl]
        self.occ[sl][m] = True
        self.mat[sl][m] = MATS[mat] if isinstance(mat, str) else mat
        self.part[sl][m] = PARTS[part]
        self.param[sl][m] = np.clip(np.broadcast_to(np.asarray(param, float) * 255, m.shape)[m], 0, 255).astype(np.uint8)
        self.age[sl][m] = int(np.clip(age * 15, 0, 15))

    def tube(self, pts, radii, mat="body", part="body", wide=1.0, under=None, under_at=-.35, param=None, age=0, keep=False, flat_top=None):
        """A swept body along a polyline. radii: one per point. wide: width over height of the cross section.
        under: material for the lower part of every cross section (a pale belly). param: (a, b) spread along the
        line for the part parameter. flat_top: cut the top off at that share of the radius (a flat back)."""
        pts = [np.asarray(p, float) for p in pts]
        n = len(pts) - 1
        rmax = max(radii) * max(1, wide)
        lo = np.min(pts, 0) - rmax; hi = np.max(pts, 0) + rmax
        sl = self._box(lo, hi)
        f, s, u = self._grid(sl)
        best = np.full(f.shape, np.inf); vz = np.zeros(f.shape); tt = np.zeros(f.shape)
        for i in range(n):
            a, b = pts[i], pts[i + 1]
            d = b - a; L2 = max(float(d @ d), 1e-9)
            t = np.clip(((f - a[0]) * d[0] + (s - a[1]) * d[1] + (u - a[2]) * d[2]) / L2, 0, 1)
            r = radii[i] + (radii[i + 1] - radii[i]) * t
            cf, cs, cu = a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t
            q = ((f - cf) ** 2 + ((s - cs) / wide) ** 2 + (u - cu) ** 2) / (r * r)
            closer = q < best
            best = np.where(closer, q, best)
            vz = np.where(closer, (u - cu) / r, vz)
            tt = np.where(closer, (i + t) / n, tt)
        m = best <= 1
        if flat_top is not None:
            m &= vz <= flat_top
        pv = 0 if param is None else param if np.isscalar(param) else param[0] + (param[1] - param[0]) * tt
        self._put(sl, m, mat, part, pv, age, keep)
        if under:
            self._put(sl, m & (vz < under_at), under, part, pv, age, keep)

    def ball(self, c, r, mat="body", part="body", wide=1.0, tall=1.0, param=0, age=0, keep=False):
        c = np.asarray(c, float)
        rr = np.array([r, r * wide, r * tall])
        sl = self._box(c - rr, c + rr)
        f, s, u = self._grid(sl)
        m = ((f - c[0]) / rr[0]) ** 2 + ((s - c[1]) / rr[1]) ** 2 + ((u - c[2]) / rr[2]) ** 2 <= 1
        self._put(sl, m, mat, part, param, age, keep)

    def box(self, lo, hi, mat="body", part="body", param=0, age=0, keep=False):
        sl = self._box(lo, hi)
        f, s, u = self._grid(sl)
        m = (f >= lo[0]) & (f <= hi[0]) & (s >= lo[1]) & (s <= hi[1]) & (u >= lo[2]) & (u <= hi[2])
        self._put(sl, m, mat, part, param, age, keep)

    def plate(self, poly, s0, thick, mat="bone", part="body", plane="fu", age=0, taper=0.0, keep=False, param=0):
        """A flat shape: polygon poly in the forward-up plane (plane 'fu') at side s0, or in the forward-side
        plane ('fs') at height s0, thick units thick. taper thins it toward the top of its own box."""
        poly = np.asarray(poly, float)
        a0, a1 = poly[:, 0].min(), poly[:, 0].max()
        b0, b1 = poly[:, 1].min(), poly[:, 1].max()
        h = thick / 2
        if plane == "fu":
            sl = self._box((a0, s0 - h, b0), (a1, s0 + h, b1))
            f, s, u = self._grid(sl)
            x, y, w = f, u, np.abs(s - s0)
        else:
            sl = self._box((a0, b0, s0 - h), (a1, b1, s0 + h))
            f, s, u = self._grid(sl)
            x, y, w = f, s, np.abs(u - s0)
        inside = _in_poly(x, y, poly)
        lim = h if not taper else h * (1 - taper * np.clip((y - b0) / max(b1 - b0, 1e-6), 0, 1))
        m = inside & (w <= np.maximum(lim, .5 / VOX))
        self._put(sl, m, mat, part, param, age, keep)

    def paint(self, mat, where, part=None, on=("body",)):
        """repaint voxels already carved in one of the materials on. where(f, s, u) -> mask, in units"""
        u, s, f = np.meshgrid(self.U, self.S, self.F, indexing="ij")
        m = self.occ & where(f, s, u) & np.isin(self.mat, [MATS[k] for k in on])
        if part is not None:
            m &= self.part == PARTS[part]
        self.mat[m] = MATS[mat]

    def leg(self, name, hip, foot, r0, r1, knee=(0, 0, 0), mat="dark", foot_mat=None, foot_r=None, toe=.08, **rig):
        """A leg from hip to the foot on the ground, bent at the knee; rig: ph, phRun, stride, lift"""
        hip = np.asarray(hip, float); foot = np.asarray([foot[0], foot[1], max(r1, 1.5 / VOX)], float)
        k = (hip + foot) / 2 + np.asarray(knee, float)
        rk = (r0 + r1) / 2
        self.tube([hip, k, foot], [r0, rk, r1], mat, name, param=(1, 0))
        if foot_mat:
            fr = foot_r or r1 * 1.2
            self.tube([foot - (toe * .3, 0, 0), foot + (toe, 0, -(foot[2] - fr * .7))], [fr, fr * .8], foot_mat, name, param=(0, 0))
        self.rig["legs"].append({"part": PARTS[name], "hip": [float(v) for v in hip], **rig})

    def carve(self, where):
        u, s, f = np.meshgrid(self.U, self.S, self.F, indexing="ij")
        m = self.occ & where(f, s, u)
        self.occ[m] = False

    def export(self):
        """crop to what was carved; returns arrays (u, s, f) and the ground origin inside them"""
        us, ss, fs = np.nonzero(self.occ)
        ua, ub = 0, us.max() + 1
        # keep the origin at a voxel centre and the box symmetric in s, so the stack turns about it
        sh = max(self.s0 - ss.min(), ss.max() - self.s0)
        sa, sb = self.s0 - sh, self.s0 + sh + 1
        fa, fb = fs.min(), fs.max() + 1
        crop = lambda a: a[ua:ub, sa:sb, fa:fb]
        return {"occ": crop(self.occ), "mat": crop(self.mat), "part": crop(self.part), "param": crop(self.param),
                "age": crop(self.age), "f0": int(self.f0 - fa), "s0": int(self.s0 - sa)}


def _in_poly(x, y, poly):
    inside = np.zeros(x.shape, bool)
    n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]; x2, y2 = poly[(i + 1) % n]
        if y1 == y2:
            continue
        hit = ((y1 > y) != (y2 > y)) & (x < (x2 - x1) * (y - y1) / (y2 - y1) + x1)
        inside ^= hit
    return inside
