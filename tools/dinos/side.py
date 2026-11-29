"""The side view of a dinosaur (tools/dinos/side/<id>.png, drawn with RD Flow 64 in the palette of the picked
picture). A model is sculpted on it in picture pixels, then trimmed to its outline and painted with its colours.
"""
import colorsys
from pathlib import Path

import numpy as np
from PIL import Image

import sculpt
from sculpt import MATS, PARTS

HERE = Path(__file__).parent


def classify(pal, counts, over):
    """material of every picture colour: body, dark, light, bone or ink"""
    hsv = {c: colorsys.rgb_to_hsv(*(v / 255 for v in c)) for c in pal}
    sat = [c for c in pal if hsv[c][1] > .25 and hsv[c][2] > .3]
    body = max(sat, key=lambda c: counts[c])
    bh, bs, bv = hsv[body]
    out = {}
    for c in pal:
        h, s, v = hsv[c]
        if v < .26:
            m = "ink"
        elif 35 / 360 < h < 62 / 360 and s < .4 and v > .8:
            m = "bone"
        elif s < .3 and v > .6:
            m = "light"
        elif v < bv * .74:
            m = "dark"
        elif v > .55 and ((bh - h) * 360 > 12 or (s < bs * .6 and v > bv * .95)):
            m = "light"
        else:
            m = "body"
        out[c] = over.get("%02x%02x%02x" % c, m)
    return out


def load(sid, over):
    im = np.array(Image.open(HERE / "side" / (sid + ".png")).convert("RGBA"))
    a = im[..., 3] > 128
    rgb = [tuple(int(v) for v in p) for p in im[..., :3].reshape(-1, 3)]
    counts = {}
    for p, on in zip(rgb, a.reshape(-1)):
        if on:
            counts[p] = counts.get(p, 0) + 1
    cls = classify(list(counts), counts, over)
    H, W = a.shape
    mat = np.full((H, W), -1, int)
    for y in range(H):
        for x in range(W):
            if a[y, x]:
                mat[y, x] = MATS[cls[tuple(int(v) for v in im[y, x, :3])]]
    # the outline drawn around the picture: the game draws its own, so black next to the outside is dropped
    edge = np.zeros_like(a)
    pad = np.pad(a, 1)
    out_n = ~pad[:-2, 1:-1] | ~pad[2:, 1:-1] | ~pad[1:-1, :-2] | ~pad[1:-1, 2:]
    edge = a & out_n & (mat == MATS["ink"])
    sil = a & ~edge
    return sil, mat


class Pic:
    """Places a sculpted model on its side view: P(x, y) turns picture pixels into model units, apply() trims the
    model to the picture's outline and paints it with the picture's colours."""

    def __init__(self, sid, height, cx, over=None, eyes=(), ink=(), lift=0):
        """height: model height in units. cx: the picture column over the ground point. over: {'rrggbb': material}.
        eyes: rects (x0, x1, y0, y1) whose black becomes eyes. ink: rects where black stays black. lift: pixels the
        body stands higher than drawn, so the legs (limb) come out longer and show from above"""
        self.sid = sid
        self.sil, self.mat = load(sid, over or {})
        ys, xs = np.nonzero(self.sil)
        self.top, self.feet = ys.min(), ys.max() + 1
        self.ground = self.feet + lift
        self.k = height / (self.ground - self.top)
        self.cx = cx
        for r in eyes:
            e = np.zeros_like(self.sil)
            e[r[2]:r[3], r[0]:r[1]] = True
            self.mat[e & (self.mat == MATS["ink"])] = MATS["eye"]
        self.ink = ink

    def P(self, x, y, s=0.):
        return ((x - self.cx) * self.k, s * self.k, (self.ground - y) * self.k)

    def r(self, px):
        return px * self.k

    def wall(self, m, x0, x1, y0, y1, t, part="body", param=0, age=0):
        """a thin upright sheet t pixels either side of the middle (plates, crests, sails); the outline cuts it"""
        m.box(self.P(x0, y1, -t), self.P(x1, y0, t), part=part, param=param, age=age)

    def apply(self, m, carve=True, paint=True, keep=("eye", "white"), grow=0):
        """keep: materials the sculpt set that the picture must not paint over. grow: picture pixels of slack
        around the outline before carving"""
        sil = self.sil
        for _ in range(grow):
            p = np.pad(sil, 1)
            sil = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
        H, W = sil.shape
        # Each voxel column covers a patch of the picture. It stays if the picture is drawn under its centre, or
        # if its patch holds part of something thinner than three pixels (a tail tip, a spine, a horn), so thin
        # parts hold together at every voxel size while gaps between plates stay open. It takes the commonest
        # colour of the patch; an eye wins if there is one, ivory if it fills a third.
        def grow3(a, op):
            p = np.pad(a, 1)
            out = p[1:-1, 1:-1].copy()
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    out = op(out, p[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx])
            return out
        thin = sil & ~grow3(grow3(sil, np.logical_and), np.logical_or)
        on = np.zeros((m.nu, m.nf), bool)
        pm = np.full((m.nu, m.nf), -1, int)
        px = np.zeros((m.nu, m.nf), int); py = np.zeros((m.nu, m.nf), int)
        hv = .5 / sculpt.VOX / self.k
        for f in range(m.nf):
            xc = self.cx + m.F[f] / self.k
            xa, xb = max(0, int(np.floor(xc - hv))), min(W, int(np.floor(xc + hv - 1e-6)) + 1)
            for u in range(m.nu):
                yc = self.ground - m.U[u] / self.k
                ya, yb = max(0, int(np.floor(yc - hv))), min(H, int(np.floor(yc + hv - 1e-6)) + 1)
                px[u, f], py[u, f] = int(np.floor(xc)), int(np.floor(yc))
                if xa >= xb or ya >= yb:
                    continue
                cy_, cx_ = min(H - 1, max(0, int(np.floor(yc)))), min(W - 1, max(0, int(np.floor(xc))))
                if not (sil[cy_, cx_] and 0 <= yc < H and 0 <= xc < W) and not thin[ya:yb, xa:xb].any():
                    continue
                on[u, f] = True
                mats = self.mat[ya:yb, xa:xb][self.sil[ya:yb, xa:xb]]
                if not len(mats):
                    continue
                counts = np.bincount(mats, minlength=8)
                if counts[MATS["eye"]]:
                    pm[u, f] = MATS["eye"]
                elif counts[MATS["bone"]] * 3 >= len(mats):
                    pm[u, f] = MATS["bone"]
                else:
                    pm[u, f] = int(counts.argmax())
        if carve:
            m.occ[np.broadcast_to(~on[:, None, :], m.occ.shape)] = False
        if paint:
            # black inside the body (the lines between parts) becomes the darker colour, except where kept as ink
            inky = pm == MATS["ink"]
            for r in self.ink:
                inky &= ~((px >= r[0]) & (px < r[1]) & (py >= r[2]) & (py < r[3]))
            pm = np.where(inky, MATS["dark"], pm)
            P = np.broadcast_to(pm[:, None, :], m.occ.shape).copy()
            # The picture shows the flanks. Lines and eyes drawn on it belong there only: on the back and the
            # belly, which face up or down, black becomes the body colour.
            S = np.arange(m.ns)[None, :, None]
            occ = m.occ
            any_s = occ.any(1)
            lo = np.where(any_s, occ.argmax(1), 0)[:, None, :]
            hi = np.where(any_s, m.ns - 1 - occ[:, ::-1, :].argmax(1), 0)[:, None, :]
            mid, half = (lo + hi) / 2, (hi - lo) / 2
            flank = (np.abs(S - mid) >= half * .55) | (half < 1.5)
            # Backs and bellies take their colour from further inside the outline, so the edge of the picture (a
            # row of spikes, a highlight) does not cover the whole back.
            nu = m.nu
            Uix = np.arange(nu)[:, None, None]
            has = occ.any(0)
            top = np.where(has, nu - 1 - occ[::-1].argmax(0), 0)[None]
            bot = np.where(has, occ.argmax(0), 0)[None]
            mid_u = (top + bot) / 2
            src = np.clip(np.round(mid_u + (Uix - mid_u) * .55).astype(int), 0, nu - 1)
            pm_in = np.where(inky, MATS["body"], pm)
            inner = np.take_along_axis(np.broadcast_to(pm_in[:, None, :], occ.shape), src, axis=0)
            use = ~flank & (inner >= 0)
            P[use] = inner[use]
            face_only = np.isin(P, [MATS["ink"], MATS["eye"]])
            P[face_only & ~flank] = MATS["body"]
            # an eye is one voxel deep, on the outermost voxel of each side only
            outer = (S == lo) | (S == hi)
            P[(P == MATS["eye"]) & ~outer] = MATS["dark"]
            lock = np.isin(m.mat, [MATS[k] for k in keep])
            todo = m.occ & (P >= 0) & ~lock
            m.mat[todo] = P[todo]

    def limb(self, m, name, pts, s, radii, claws=3, thigh=1.2, **rig):
        """A whole leg, added after apply() so the outline cannot trim it: pts are hip, knee, ankle... foot in picture
        pixels (the foot on the ground line), each (x, y) or (x, y, extra side), s pixels to the side, one radius per
        point. thigh: the size of the ball at the hip. The foot gets a pad and ivory claws. rig: ph, phRun, stride, lift"""
        P, r = self.P, self.r
        pts = [list(q) + [0] * (3 - len(q)) for q in pts]
        y0 = pts[0][1]
        for q in pts[1:]:  # stretched down to the ground when the body is lifted
            q[1] = y0 + (q[1] - y0) * (self.ground - y0) / max(1, self.feet - y0)
        pts[-1][1] = self.ground - radii[-1] * .8
        at = [P(x, y, s + (e if s > 0 else -e)) for x, y, e in pts]
        if thigh:
            m.ball(at[0], r(radii[0] * thigh), part=name, param=.9, wide=.8, tall=1.15)
        m.tube(at, [r(v) for v in radii], "body", name, param=(1, 0))
        fr, fx, fs = radii[-1], pts[-1][0], at[-1][1] / self.k
        heel, toe = P(fx - fr * .7, self.ground - fr * .75, fs), P(fx + fr * 1.6, self.ground - fr * .6, fs)
        m.tube([heel, toe], [r(fr * 1.05), r(fr * .85)], "body", name, param=0, wide=1.3)
        for k in range(claws):
            o = (k - (claws - 1) / 2) * fr * .95
            m.tube([P(fx + fr * 1.5, self.ground - fr * .6, fs + o), P(fx + fr * 2.4 + 1, self.ground - 1, fs + o * 1.25)],
                   [r(1.3), r(1.1)], "bone", name, param=0)
        m.rig["legs"].append({"part": PARTS[name], "hip": [round(float(v), 3) for v in at[0]], **rig})

    def surface(self, m, x, y, a, part=None):
        """the point where a ray from picture point (x, y) leaves the model, going at angle a from straight up
        toward the +side (units). part: only count voxels of that part"""
        f0, _, u0 = self.P(x, y)
        ds, du = np.sin(a), np.cos(a)
        fi = int(round(f0 * sculpt.VOX)) + m.f0
        last = None
        for k in range(1, 4 * m.nu):
            d = k * .5 / sculpt.VOX
            s, u = ds * d, u0 + du * d
            si, ui = int(round(s * sculpt.VOX)) + m.s0, int(np.floor(u * sculpt.VOX))
            if not (0 <= si < m.ns and 0 <= ui < m.nu and 0 <= fi < m.nf):
                break
            if m.occ[ui, si, fi] and (part is None or m.part[ui, si, fi] == PARTS[part]):
                last = (f0, s, u)
            elif last is not None and d > .5 / sculpt.VOX * 6:
                break
        return np.array(last if last is not None else (f0, 0, u0)), np.array((0, ds, du))

    def spike(self, m, x, y, a, length, r0, part="body", mat="bone", lean=0., param=0, age=0):
        """an ivory cone standing out of the surface found by surface(), length and r0 in picture pixels; lean tips
        it back toward the tail"""
        at, d = self.surface(m, x, y, a)
        d = d + np.array((-lean, 0, 0))
        d = d / np.linalg.norm(d)
        m.tube([at - d * self.r(r0 * .6), at + d * self.r(length)], [self.r(r0), self.r(.7)], mat, part, param=param, age=age)

    def legs2(self, m, pts, s, radii, stride, stagger=3, **kw):
        """two legs for a biped, pts as in limb(); the near one stands back and the far one forward"""
        for name, sd, dx, ph in (("leg0", 1, -stagger, 0), ("leg1", -1, stagger, .5)):
            self.limb(m, name, [(q[0] + dx,) + tuple(q[1:]) for q in pts], s * sd, radii, ph=ph, stride=stride, **kw)

    def legs4(self, m, front, hind, s, rf, rh, stride, stagger=2, **kw):
        """four legs: front and hind as in limb(), s pixels either side, one pair staggered against the other"""
        for name, pts, rr, sd, dx, ph, run in (("leg0", front, rf, 1, -stagger, 0, 0), ("leg1", front, rf, -1, stagger, .5, .1),
                                               ("leg2", hind, rh, 1, -stagger, .5, .5), ("leg3", hind, rh, -1, stagger, 0, .6)):
            self.limb(m, name, [(q[0] + dx,) + tuple(q[1:]) for q in pts], s * sd, rr, ph=ph, phRun=run, stride=stride, **kw)

    def arms(self, m, shoulder, elbow, hand, r=2.2, side=None):
        """Two small front arms, added after apply() so the outline cannot trim them: shoulder, elbow and hand in
        picture pixels. Each stands just outside the flank, so it shows from every side, and ends in ivory claws."""
        P = self.P
        if side is None:
            sh = P(*shoulder)
            u = min(m.nu - 1, int(sh[2] * sculpt.VOX)); f = min(m.nf - 1, max(0, int(round(sh[0] * sculpt.VOX)) + m.f0))
            ss = np.nonzero(m.occ[u, :, f])[0]
            edge = (max(abs(ss - m.s0)) / sculpt.VOX) if len(ss) else self.r(4)
            side = edge * .75 + self.r(r * .6)
        else:
            side = self.r(side)
        for sd, part in ((1, "arm"), (-1, "arm1")):
            pts = [(q[0], sd * side, q[2]) for q in (P(*shoulder), P(*elbow), P(*hand))]
            m.ball(pts[0], self.r(r * 1.25), "body", part, param=0)
            m.tube(pts, [self.r(r * 1.1), self.r(r * .95), self.r(r * .8)], "body", part, param=(0, 1))
            for k in (-1, 1):
                tip = P(hand[0] + 2.2, hand[1] + 1.6)
                m.tube([pts[2], (tip[0], sd * side + k * self.r(.9), tip[2])], [self.r(.8), self.r(.6)], "bone", part, param=1)
            m.rig["arms"].append({"part": PARTS[part], "hip": [round(float(v), 3) for v in pts[0]]})

    def cut(self, m, x0, x1, y0, y1, mats=("ink", "dark")):
        """open the lines drawn between parts that touch in the picture (plates in a row), inside the rectangle"""
        ids = [MATS[k] for k in mats]
        for f in range(m.nf):
            x = int(np.floor(self.cx + m.F[f] / self.k))
            if not x0 <= x < x1:
                continue
            for u in range(m.nu):
                y = int(np.floor(self.ground - m.U[u] / self.k))
                if y0 <= y < y1 and self.sil[y, x] and self.mat[y, x] in ids:
                    m.occ[u, :, f] = False

