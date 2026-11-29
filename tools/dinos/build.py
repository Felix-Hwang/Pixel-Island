"""Carves every dinosaur in this folder into slice strips, assets/dinos/stacks/<id>-<level of detail>.png, and
writes data/stacks.js.

    python tools/dinos/build.py [id ...]

Needs Python 3 with Pillow and NumPy. A strip holds one slice per voxel layer, ground first, each slice
forward x side. Channels: R material, G part + 16 x growth, B part parameter, A 255 where there is a voxel.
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
import sculpt  # noqa: E402

# voxels per unit of each level of detail; the first is about one voxel per pixel at level 10
LODS = [24, 16, 11]

IDS = ["velociraptor", "pachycephalosaurus", "ankylosaurus", "stegosaurus", "parasaurolophus", "triceratops",
       "tyrannosaurus", "spinosaurus", "brachiosaurus"]


def main():
    want = sys.argv[1:] or [i for i in IDS if (HERE / (i + ".py")).exists()]
    data_path = ROOT / "data" / "stacks.js"
    meta = {}
    if data_path.exists():
        text = data_path.read_text(encoding="utf-8")
        meta = json.loads(re.sub(r",\s*}$", "}", text[text.index("{"):text.rindex("}") + 1]))
    (ROOT / "assets" / "dinos" / "stacks").mkdir(parents=True, exist_ok=True)
    for sid in want:
        mod = importlib.import_module(sid)
        lods = []
        for i, vox in enumerate(LODS):
            sculpt.VOX = vox
            model = mod.build()
            v = model.export()
            occ = v["occ"]
            nu, ns, nf = occ.shape
            rgba = np.zeros((nu, ns, nf, 4), np.uint8)
            rgba[..., 0] = v["mat"]; rgba[..., 1] = v["part"] | (v["age"] << 4); rgba[..., 2] = v["param"]
            rgba[..., 3] = occ * 255
            rgba[~occ] = 0
            strip = np.concatenate(list(rgba), axis=1)
            path = ROOT / "assets" / "dinos" / "stacks" / f"{sid}-{i}.png"
            Image.fromarray(strip, "RGBA").save(path, optimize=True)
            rev = hashlib.sha1(path.read_bytes()).hexdigest()[:8]  # changes the address when the picture changes
            lods.append({"vox": vox, "w": nf, "l": ns, "h": nu, "f0": v["f0"], "s0": v["s0"], "rev": rev})
            if i == 0:
                height, legs, arms = round(nu / vox, 3), model.rig["legs"], model.rig["arms"]
            print(f"{sid} {vox}: {nf} x {ns} x {nu}, {int(occ.sum())} voxels")
        meta[sid] = {"height": height, "legs": legs, **({"arms": arms} if arms else {}), **mod.META, "lods": lods}
    order = {k: meta[k] for k in IDS if k in meta}
    body = ",\n".join(f"  {json.dumps(k)}: {json.dumps(order[k], separators=(',', ':'), default=lambda o: o.item())}" for k in order)
    data_path.write_text("'use strict';\n// Written by tools/dinos/build.py. Sizes in voxels; see src/creatures/stack.js.\nPI.stacks = {\n" + body + ",\n};\n", encoding="utf-8")


if __name__ == "__main__":
    main()
