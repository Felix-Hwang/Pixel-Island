"""Voxel modelling for the map objects (sprite stacking, see the sprite-stacking skill).

A model is a grid of voxels, each 0.1 world units (one screen pixel wide). Coordinates are in voxels about the
origin: x right, y toward the camera, z up from the ground. The origin is the point the game places the model at.
Every voxel keeps a colour and a flag: SWAY moves in the wind, GLOW keeps its colour unlit and untinted, FLAT
keeps its colour unlit, MIST is see-through, laid over what is behind it.
"""
import math

import numpy as np

SOLID, SWAY, GLOW, FLAT, MIST = 0, 1, 2, 3, 4


def rgb(c):
    if isinstance(c, str):
        c = c.lstrip("#")
        return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))
    return tuple(int(v) for v in c)


def hash3(x, y, z, seed=0):
    n = (np.asarray(x, np.int64) * 374761393 + np.asarray(y, np.int64) * 668265263 + np.asarray(z, np.int64) * 2147483647
         + seed * 1013904223) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFFFF) / float(0xFFFFFF)


def noise3(x, y, z, scale, seed=0):
    """smooth value noise in 0..1"""
    x, y, z = np.asarray(x, float) / scale, np.asarray(y, float) / scale, np.asarray(z, float) / scale
    ix, iy, iz = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64), np.floor(z).astype(np.int64)
    fx, fy, fz = x - ix, y - iy, z - iz
    fx, fy, fz = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy), fz * fz * (3 - 2 * fz)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (fx if dx else 1 - fx) * (fy if dy else 1 - fy) * (fz if dz else 1 - fz)
                out = out + w * hash3(ix + dx, iy + dy, iz + dz, seed)
    return out


class Tex:
    """Colours chosen per voxel. cols: list of colours. pick(x, y, z) -> index array.
    Built with the helpers below; a plain colour is a Tex of one."""

    def __init__(self, cols, pick=None):
        self.cols = np.array([rgb(c) for c in cols], np.uint8)
        self.pick = pick

    def __call__(self, x, y, z):
        if self.pick is None or len(self.cols) == 1:
            return np.broadcast_to(self.cols[0], x.shape + (3,))
        k = np.clip(np.asarray(self.pick(x, y, z)).astype(int), 0, len(self.cols) - 1)
        return self.cols[k]


def solid(c):
    return Tex([c])


def speckle(cols, weights=None, seed=0, size=1):
    """random voxels from cols; weights: share of each"""
    w = np.cumsum(weights or [1] * len(cols)); w = w / w[-1]
    return Tex(cols, lambda x, y, z: np.searchsorted(w, hash3(np.floor(x / size), np.floor(y / size), np.floor(z / size), seed)))


def mottle(cols, scale=4, seed=0, grain=.15):
    """patches of cols from smooth noise, with a little grain"""
    n = len(cols)
    return Tex(cols, lambda x, y, z: np.floor((noise3(x, y, z, scale, seed) + (hash3(x, y, z, seed + 7) - .5) * grain) * n * 1.1 - .05 * n))


def bands(cols, axis, width, seed=0, jitter=0):
    """stripes across an axis (0 x, 1 y, 2 z), width voxels each, cycling through cols"""
    def pick(x, y, z):
        a = (x, y, z)[axis]
        j = hash3(np.floor(a / width), seed, 0, seed) * jitter if jitter else 0
        return np.floor(a / width + j) % len(cols)
    return Tex(cols, pick)


def by(fn, cols):
    return Tex(cols, fn)


class Model:
    def __init__(self, w, l, h, ox=None, oy=None):
        """w, l, h: size in voxels along x, y, z. ox, oy: the origin's voxel (default: the middle)"""
        self.w, self.l, self.h = w, l, h
        self.ox = w // 2 if ox is None else ox
        self.oy = l // 2 if oy is None else oy
        self.occ = np.zeros((h, l, w), bool)
        self.col = np.zeros((h, l, w, 3), np.uint8)
        self.flag = np.zeros((h, l, w), np.uint8)
        z, y, x = np.meshgrid(np.arange(h), np.arange(l), np.arange(w), indexing="ij")
        # voxel centres relative to the origin
        self.X = (x - self.ox).astype(float)
        self.Y = (y - self.oy).astype(float)
        self.Z = z.astype(float)
        self.meta = {}

    # -- writing ---------------------------------------------------------------
    def fill(self, m, col, flag=SOLID, keep=False):
        """fill mask m with col (a colour or a Tex). keep: only fill empty voxels"""
        if keep:
            m = m & ~self.occ
        if not m.any():
            return self
        tex = col if isinstance(col, Tex) else solid(col)
        self.occ[m] = True
        self.col[m] = tex(self.X[m], self.Y[m], self.Z[m])
        self.flag[m] = flag
        return self

    def paint(self, m, col, flag=None):
        """recolour voxels that are already there"""
        m = m & self.occ
        if not m.any():
            return self
        tex = col if isinstance(col, Tex) else solid(col)
        self.col[m] = tex(self.X[m], self.Y[m], self.Z[m])
        if flag is not None:
            self.flag[m] = flag
        return self

    def carve(self, m):
        self.occ[m] = False
        return self

    def surface(self, faces="all"):
        """voxels with an empty neighbour; faces: 'all', 'top', 'front', 'side'"""
        o = np.pad(self.occ, 1)
        c = o[1:-1, 1:-1, 1:-1]
        nb = {"top": ~o[2:, 1:-1, 1:-1], "bottom": ~o[:-2, 1:-1, 1:-1], "front": ~o[1:-1, 2:, 1:-1], "back": ~o[1:-1, :-2, 1:-1],
              "right": ~o[1:-1, 1:-1, 2:], "left": ~o[1:-1, 1:-1, :-2]}
        if faces == "all":
            m = np.zeros_like(c)
            for v in nb.values():
                m |= v
        elif faces == "side":
            m = nb["left"] | nb["right"] | nb["front"] | nb["back"]
        else:
            m = nb[faces]
        return c & m

    # -- shapes (all sizes in voxels; masks are returned by the m* functions) ---
    def mbox(self, x0, x1, y0, y1, z0, z1):
        X, Y, Z = self.X, self.Y, self.Z
        return (X >= x0) & (X <= x1) & (Y >= y0) & (Y <= y1) & (Z >= z0) & (Z <= z1)

    def box(self, x0, x1, y0, y1, z0, z1, col, **k):
        return self.fill(self.mbox(x0, x1, y0, y1, z0, z1), col, **k)

    def mcyl(self, cx, cy, rx, z0, z1, ry=None, r1=None, ry1=None):
        """an upright elliptic cylinder, or a cone frustum when r1 (the top radius) is given"""
        ry = rx if ry is None else ry
        t = np.clip((self.Z - z0) / max(z1 - z0, 1e-6), 0, 1)
        if r1 is not None:
            ry1 = r1 * ry / rx if ry1 is None else ry1
            rx, ry = rx + (r1 - rx) * t, ry + (ry1 - ry) * t
        q = ((self.X - cx) / np.maximum(rx, .5)) ** 2 + ((self.Y - cy) / np.maximum(ry, .5)) ** 2
        return (q <= 1) & (self.Z >= z0) & (self.Z <= z1)

    def cyl(self, cx, cy, rx, z0, z1, col, ry=None, r1=None, ry1=None, **k):
        return self.fill(self.mcyl(cx, cy, rx, z0, z1, ry, r1, ry1), col, **k)

    def mball(self, cx, cy, cz, rx, ry=None, rz=None):
        ry = rx if ry is None else ry
        rz = rx if rz is None else rz
        return ((self.X - cx) / rx) ** 2 + ((self.Y - cy) / ry) ** 2 + ((self.Z - cz) / rz) ** 2 <= 1

    def ball(self, cx, cy, cz, rx, col, ry=None, rz=None, **k):
        return self.fill(self.mball(cx, cy, cz, rx, ry, rz), col, **k)

    def mtube(self, pts, radii):
        """a swept round tube along a polyline of (x, y, z) points, one radius per point"""
        pts = [np.asarray(p, float) for p in pts]
        P = np.stack([self.X, self.Y, self.Z], -1)
        m = np.zeros(self.occ.shape, bool)
        for i in range(len(pts) - 1):
            a, b = pts[i], pts[i + 1]
            d = b - a
            L2 = max(float(d @ d), 1e-9)
            t = np.clip(((P - a) @ d) / L2, 0, 1)
            r = radii[i] + (radii[i + 1] - radii[i]) * t
            q = np.sum((P - (a + t[..., None] * d)) ** 2, -1)
            m |= q <= r * r
        return m

    def tube(self, pts, radii, col, **k):
        if np.isscalar(radii):
            radii = [radii] * len(pts)
        return self.fill(self.mtube(pts, radii), col, **k)

    def mpoly(self, poly, plane, lo, hi):
        """a prism: polygon poly in the plane 'xy' (plan, between heights lo..hi), 'xz' (front elevation, between
        depths lo..hi) or 'yz' (side elevation, between x lo..hi)"""
        a, b, c = {"xy": (self.X, self.Y, self.Z), "xz": (self.X, self.Z, self.Y), "yz": (self.Y, self.Z, self.X)}[plane]
        return in_poly(a, b, np.asarray(poly, float)) & (c >= lo) & (c <= hi)

    def poly(self, poly, plane, lo, hi, col, **k):
        return self.fill(self.mpoly(poly, plane, lo, hi), col, **k)

    def mgable(self, x0, x1, y0, y1, z0, z1, along="x"):
        """a roof whose ridge runs along x (or y) at height z1, eaves at z0"""
        if along == "x":
            c, h = (y0 + y1) / 2, (y1 - y0) / 2
            d = np.abs(self.Y - c)
        else:
            c, h = (x0 + x1) / 2, (x1 - x0) / 2
            d = np.abs(self.X - c)
        top = z1 - (z1 - z0) * d / max(h, 1e-6)
        return (self.X >= x0) & (self.X <= x1) & (self.Y >= y0) & (self.Y <= y1) & (self.Z >= z0) & (self.Z <= top)

    def mhip(self, x0, x1, y0, y1, z0, z1, ridge=0.0):
        """a hipped roof; ridge: share of the length kept flat along x"""
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        hx, hy = (x1 - x0) / 2, (y1 - y0) / 2
        dx = np.maximum(np.abs(self.X - cx) - hx * ridge, 0) / max(hx * (1 - ridge), 1e-6)
        dy = np.abs(self.Y - cy) / max(hy, 1e-6)
        top = z1 - (z1 - z0) * np.maximum(dx, dy)
        return (np.abs(self.X - cx) <= hx) & (np.abs(self.Y - cy) <= hy) & (self.Z >= z0) & (self.Z <= top)

    def mblob(self, centres, seed=0, rough=.35, scale=3.0):
        """a lumpy cluster of balls (cx, cy, cz, r) with a noisy surface, for leaves and rocks"""
        f = np.full(self.occ.shape, np.inf)
        for (cx, cy, cz, r, *rest) in centres:
            rz = rest[0] if rest else r
            f = np.minimum(f, np.sqrt(((self.X - cx) / r) ** 2 + ((self.Y - cy) / r) ** 2 + ((self.Z - cz) / rz) ** 2))
        n = noise3(self.X, self.Y, self.Z, scale, seed) - .5
        return f + n * rough <= 1

    def dot(self, x, y, z, col, r=0, flag=SOLID, keep=False):
        """a single voxel (or a cube of half-size r) at a point, without touching the rest of the grid"""
        c = np.array(rgb(col) if not isinstance(col, Tex) else col(np.array([x]), np.array([y]), np.array([z]))[0], np.uint8)
        xi, yi, zi = int(round(x)) + self.ox, int(round(y)) + self.oy, int(round(z))
        for dz in range(-r, r + 1):
            for dy in range(-r, r + 1):
                for dx in range(-r, r + 1):
                    a, b, h = xi + dx, yi + dy, zi + dz
                    if 0 <= a < self.w and 0 <= b < self.l and 0 <= h < self.h and not (keep and self.occ[h, b, a]):
                        self.occ[h, b, a] = True; self.col[h, b, a] = c; self.flag[h, b, a] = flag
        return self

    def line(self, p0, p1, col, r=0, flag=SOLID, keep=False):
        """voxels along a segment, one every half voxel"""
        p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
        n = max(1, int(np.ceil(np.abs(p1 - p0).max() * 2)))
        for t in np.linspace(0, 1, n + 1):
            self.dot(*(p0 + (p1 - p0) * t), col, r, flag, keep)
        return self

    def curve(self, pts, col, r=0, flag=SOLID, keep=False):
        for a, b in zip(pts, pts[1:]):
            self.line(a, b, col, r, flag, keep)
        return self

    # -- output ----------------------------------------------------------------
    def crop(self):
        """the smallest box holding every voxel; keeps the origin inside"""
        zs, ys, xs = np.nonzero(self.occ)
        x0, x1 = min(xs.min(), self.ox), max(xs.max(), self.ox) + 1
        y0, y1 = min(ys.min(), self.oy), max(ys.max(), self.oy) + 1
        z1 = zs.max() + 1
        out = Model.__new__(Model)
        out.occ = self.occ[:z1, y0:y1, x0:x1].copy()
        out.col = self.col[:z1, y0:y1, x0:x1].copy()
        out.flag = self.flag[:z1, y0:y1, x0:x1].copy()
        out.h, out.l, out.w = out.occ.shape
        out.ox, out.oy = self.ox - x0, self.oy - y0
        out.meta = dict(self.meta)
        return out

    def rgba(self):
        """(h, l, w, 4): colour, alpha 255 - flag where there is a voxel"""
        a = np.zeros(self.occ.shape + (4,), np.uint8)
        a[..., :3] = self.col
        a[..., 3] = np.where(self.occ, 255 - self.flag, 0)
        return a

    def count(self):
        return int(self.occ.sum())


def in_poly(x, y, poly):
    inside = np.zeros(np.shape(x), bool)
    n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % n]
        if y1 == y2:
            continue
        inside ^= ((y1 > y) != (y2 > y)) & (x < (x2 - x1) * (y - y1) / (y2 - y1) + x1)
    return inside


def shade(c, k):
    c = rgb(c)
    return tuple(max(0, min(255, int(v * k))) for v in c)


def mix(a, b, t):
    a, b = rgb(a), rgb(b)
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def rand(seed, k=0):
    return float(hash3(seed, k, 11, 3))


def ring(n, r, seed=0, jitter=.3, phase=0.0):
    """n points around a circle, jittered"""
    out = []
    for i in range(n):
        a = phase + (i + (rand(seed, i) - .5) * jitter) / n * math.tau
        rr = r * (1 + (rand(seed, i + 50) - .5) * jitter)
        out.append((math.cos(a) * rr, math.sin(a) * rr))
    return out
