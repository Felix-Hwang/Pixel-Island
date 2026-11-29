"""Draws models the way the game does (same projection, light and colour ramps) into a contact sheet.

    python tools/voxels/preview.py out.png name[:variant] ... [--yaw 0,45] [--scale 3] [--bg 200,190,160]

Each model is drawn at each yaw.
"""
import argparse
import importlib
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE / "models"))
import build  # noqa: E402

TILT = math.pi / 5
SIN, COS = math.sin(TILT), math.cos(TILT)
VIOLET, WARM = np.array([50, 38, 92.]), np.array([255, 234, 178.])
BRIGHT = [.42, .62, .83, 1, 1.12]
TO_VIOLET, TO_WARM = [.36, .2, .07, 0, 0], [0, 0, 0, 0, .24]


def ramp(c):
    c = np.asarray(c, float)
    out = []
    for t in range(5):
        v = c * BRIGHT[t]
        v = v + (VIOLET - v) * TO_VIOLET[t]
        v = v + (WARM - v) * TO_WARM[t]
        out.append(np.clip(v, 0, 255))
    return np.array(out)


def turn(m, yaw):
    """the model's occupancy, colour and flag turned by yaw (radians) about its origin, nearest sampling"""
    h, l, w = m.occ.shape
    c, s = math.cos(yaw), math.sin(yaw)
    R = int(math.ceil(math.hypot(max(m.ox, w - 1 - m.ox), max(m.oy, l - 1 - m.oy)))) + 1
    D = 2 * R + 1
    v, u = np.meshgrid(np.arange(D) - R, np.arange(D) - R, indexing="ij")
    fx = np.round(u * c + v * s).astype(int) + m.ox
    fy = np.round(-u * s + v * c).astype(int) + m.oy
    ok = (fx >= 0) & (fy >= 0) & (fx < w) & (fy < l)
    occ = np.zeros((h, D, D), bool)
    col = np.zeros((h, D, D, 3), np.uint8)
    flag = np.zeros((h, D, D), np.uint8)
    occ[:, ok] = m.occ[:, fy[ok], fx[ok]]
    col[:, ok] = m.col[:, fy[ok], fx[ok]]
    flag[:, ok] = m.flag[:, fy[ok], fx[ok]]
    return occ, col, flag, R


def tones(occ):
    soft = occ.astype(float)
    for _ in range(2):
        for ax in range(3):
            p = np.pad(soft, [(1, 1) if a == ax else (0, 0) for a in range(3)])
            sl = lambda a, b: tuple(slice(a, b if b else None) if k == ax else slice(None) for k in range(3))
            soft = (p[sl(1, -1)] * 2 + p[sl(0, -2)] + p[sl(2, 0)]) / 4
    p = np.pad(soft, 1)
    nu = p[1:-1, 1:-1, :-2] - p[1:-1, 1:-1, 2:]
    nv = p[1:-1, :-2, 1:-1] - p[1:-1, 2:, 1:-1]
    nz = p[:-2, 1:-1, 1:-1] - p[2:, 1:-1, 1:-1]
    nl = np.sqrt(nu ** 2 + nv ** 2 + nz ** 2) + 1e-9
    x, y, zz = nu / nl, (nv * SIN - nz * COS) / nl, (nv * COS + nz * SIN) / nl
    l = x * -.45 + y * -.35 + zz * .82
    return np.clip(np.floor(l * 4.3 + 1.1), 1, 4).astype(int)


EDGE_STEP = 4.0  # voxels of depth between neighbours that draw a line inside a model


def render(m, yaw, scale=3, edge=EDGE_STEP):
    occ, col, flag, R = turn(m, yaw)
    h, D, _ = occ.shape
    tone = tones(occ)
    o = np.pad(occ, 1)
    vis = occ & (~o[2:, 1:-1, 1:-1] | ~o[1:-1, 2:, 1:-1])
    zs, vs, us = np.nonzero(vis)
    W = D + 8
    H = int(D * SIN + h * COS) + 12
    cx, cy = W / 2, D / 2 * SIN + h * COS + 4
    img = np.zeros((H, W, 3)); dep = np.full((H, W), -1e9); has = np.zeros((H, W), bool)
    sh = np.zeros((H, W), bool)
    for z, v, u in zip(*np.nonzero(occ & ~(o[2:, 1:-1, 1:-1] & o[:-2, 1:-1, 1:-1] & o[1:-1, 2:, 1:-1] & o[1:-1, :-2, 1:-1] & o[1:-1, 1:-1, 2:] & o[1:-1, 1:-1, :-2]))):
        lift = (z + .5) * .1
        gx = int(cx + (u - R) + lift * .62 * 10)
        gy = int(cy + (v - R) * SIN - .06 * lift * SIN * 10)
        for e in (0, 1):
            if 0 <= gy < H and 0 <= gx + e < W:
                sh[gy, gx + e] = True
    for z, v, u in zip(zs, vs, us):
        fx, fy = cx + (u - R), cy + (v - R) * SIN - z * COS
        d = (v - R) * COS + z * SIN
        f = flag[z, v, u]
        c = col[z, v, u].astype(float) if f >= 2 else ramp(col[z, v, u])[tone[z, v, u]]
        X0, X1 = math.ceil(fx - .5 - .5), math.floor(fx + .5 - .5)
        Y0, Y1 = math.ceil(fy - .7 - .5), math.floor(fy + .7 - .5)
        if X1 < X0: X0 = X1 = math.floor(fx)
        if Y1 < Y0: Y0 = Y1 = math.floor(fy)
        for yy in range(Y0, Y1 + 1):
            for xx in range(X0, X1 + 1):
                if 0 <= yy < H and 0 <= xx < W and d > dep[yy, xx]:
                    dep[yy, xx] = d; img[yy, xx] = c; has[yy, xx] = True
    if edge < 900:
        outline(img, has, dep, edge)
    return img, has, sh


def outline(img, has, dep, step=None):
    """the game's voxel outline: a dark rim of the model's own colour outside it, and a line where a nearer part
    overlaps a farther one"""
    H, W = has.shape
    src = img.copy(); d0 = dep.copy(); h0 = has.copy()
    for y in range(H):
        for x in range(W):
            best = None
            for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1)):
                xx, yy = x + dx, y + dy
                if not (0 <= xx < W and 0 <= yy < H) or not h0[yy, xx]:
                    continue
                if h0[y, x] and d0[yy, xx] - d0[y, x] <= (step or EDGE_STEP):
                    continue
                if best is None or d0[yy, xx] > d0[best]:
                    best = (yy, xx)
            if best is not None:
                img[y, x] = edge(src[best]); has[y, x] = True


def edge(c):
    return np.clip(c * np.array([.36, .34, .46]) + np.array([10, 6, 22]), 0, 255)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out"); ap.add_argument("names", nargs="+")
    ap.add_argument("--yaw", default="0"); ap.add_argument("--scale", type=int, default=3)
    ap.add_argument("--bg", default="196,186,156")
    a = ap.parse_args()
    bg = np.array(list(map(int, a.bg.split(","))), float)
    yaws = [math.radians(float(y)) for y in a.yaw.split(",")]
    tiles = []
    for spec in a.names:
        name, _, vs = spec.partition(":")
        mod_models = {}
        for g in build.groups():
            mod = importlib.import_module(g)
            if name in mod.MODELS:
                mod_models = mod.MODELS
        fn, n, opts = mod_models[name]
        for v in ([int(vs)] if vs else range(n)):
            m = fn(v).crop()
            row = []
            for y in yaws:
                img, has, sh = render(m, y, edge=999 if opts.get('bare') else opts.get('edge', .4) * 10)
                t = np.tile(bg, img.shape[:2] + (1,))
                t[sh] = t[sh] * np.array([.8, .76, .9])
                t[has] = img[has]
                row.append(t)
            tiles.append(row)
    W = max(sum(t.shape[1] + 4 for t in r) for r in tiles)
    H = sum(max(t.shape[0] for t in r) + 4 for r in tiles)
    sheet = np.tile(bg * .9, (H, W, 1))
    y = 0
    for r in tiles:
        x = 0
        for t in r:
            sheet[y:y + t.shape[0], x:x + t.shape[1]] = t
            x += t.shape[1] + 4
        y += max(t.shape[0] for t in r) + 4
    im = Image.fromarray(sheet.astype(np.uint8))
    im.resize((im.width * a.scale, im.height * a.scale), Image.NEAREST).save(a.out)


if __name__ == "__main__":
    main()
