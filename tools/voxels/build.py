"""Builds every map object in tools/voxels/models into assets/voxels/<group>.png and writes data/voxels.js.

    python tools/voxels/build.py [group ...]

Needs Python 3 with Pillow and NumPy. A model module defines MODELS = {name: (build, variants, options)}, where
build(v) returns a vox.Model. Every variant is stored as a strip of slices, ground slice first, each slice x by y;
RGB is the voxel colour, alpha 255 - flag where there is a voxel (see vox.py). Options go to the game as they are
(spin: turns to a random facing wherever it stands).

tools/voxels/walls/<name>.png are the 64 x 64 textures of the terrain's walls, drawn with RD Flow 64 (the caption is
beside each); they are copied to assets/voxels/wall-<name>.png.
"""
import hashlib
import importlib
import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE / "models"))

WIDTH = 4096


def groups():
    return sorted(p.stem for p in (HERE / "models").glob("*.py") if not p.stem.startswith("_"))


def build_group(name):
    mod = importlib.import_module(name)
    strips, index = [], {}
    for key, (fn, n, opts) in mod.MODELS.items():
        rects = []
        for v in range(n):
            m = fn(v).crop()
            a = m.rgba()
            strip = np.concatenate(list(a), axis=1)  # slices side by side, ground first
            rects.append([len(strips), *(int(t) for t in (m.w, m.l, m.h, m.ox, m.oy))])
            strips.append(strip)
            print(f"  {key}/{v}: {m.w} x {m.l} x {m.h}, {m.count()} voxels")
        index[key] = {"v": rects, **opts}
    # shelf packing, tallest first
    order = sorted(range(len(strips)), key=lambda k: -strips[k].shape[0])
    places, x, y, shelf = {}, 0, 0, 0
    for k in order:
        h, w = strips[k].shape[:2]
        if w > WIDTH:
            raise SystemExit(f"{name}: a strip is {w} px wide, more than {WIDTH}")
        if x + w > WIDTH:
            x, y, shelf = 0, y + shelf + 1, 0
        places[k] = (x, y)
        x, shelf = x + w + 1, max(shelf, h)
    atlas = np.zeros((y + shelf, WIDTH, 4), np.uint8)
    for k, (x, y) in places.items():
        h, w = strips[k].shape[:2]
        atlas[y:y + h, x:x + w] = strips[k]
    used = max(x + s.shape[1] for k, (x, _) in places.items() for s in [strips[k]])
    path = ROOT / "assets" / "voxels" / f"{name}.png"
    Image.fromarray(atlas[:, :used], "RGBA").save(path, optimize=True)
    rev = hashlib.sha1(path.read_bytes()).hexdigest()[:8]
    for entry in index.values():
        entry["v"] = [[*map(int, places[r[0]]), *r[1:]] for r in entry["v"]]
    return rev, index


def main():
    want = sys.argv[1:] or groups()
    (ROOT / "assets" / "voxels").mkdir(parents=True, exist_ok=True)
    path = ROOT / "data" / "voxels.js"
    data = {"groups": {}, "models": {}}
    if path.exists():
        text = path.read_text(encoding="utf-8")
        data = json.loads(text[text.index("{"):text.rindex("}") + 1])
    data["walls"] = {}
    for src in sorted((HERE / "walls").glob("*.png")):
        out = ROOT / "assets" / "voxels" / f"wall-{src.stem}.png"
        Image.open(src).convert("RGB").save(out, optimize=True)
        data["walls"][src.stem] = hashlib.sha1(out.read_bytes()).hexdigest()[:8]
    for g in want:
        print(g)
        rev, index = build_group(g)
        data["groups"][g] = rev
        data["models"] = {k: v for k, v in data["models"].items() if v.get("g") != g}
        for k, v in index.items():
            data["models"][k] = {"g": g, **v}
    data["groups"] = {g: data["groups"][g] for g in groups() if g in data["groups"]}
    lines = [f"    {json.dumps(k)}: {json.dumps(v, separators=(',', ':'))}" for k, v in sorted(data["models"].items())]
    path.write_text("'use strict';\n// Written by tools/voxels/build.py. Sizes in voxels; see src/gfx/voxel.js.\n"
                    f"PI.voxels = {{\n  \"groups\": {json.dumps(data['groups'], separators=(',', ':'))},\n"
                    f"  \"walls\": {json.dumps(data['walls'], separators=(',', ':'))},\n"
                    "  \"models\": {\n" + ",\n".join(lines) + "\n  }\n};\n", encoding="utf-8")


if __name__ == "__main__":
    main()
