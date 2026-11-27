"""Packs the chosen map-object sprites into assets/sprites/atlas.png and writes their places to data/sprites.js.

The sprites were drawn with RD Flow 64 (https://retrodiffusion.ai) as 64 x 64 transparent pictures and picked by
hand; the sources are kept outside the repository. Needs Python 3 and Pillow.

    python tools/sprites/pack.py <folder with the source pictures>

A source picture is named <name>-<letter>.png. PICKS below lists the letters used for every sprite, and the game
picks among them by seed.
"""
import sys
from pathlib import Path

from PIL import Image

PICKS = {
    # shared nature
    "tree": "CDF", "bush": "BCE", "rock": "BCE", "flowers": "ACF", "mushrooms": "ABF", "log": "ACE", "stump": "ABF",
    "reeds": "BCE",
    # beach
    "palm": "BDF", "casuarina": "ADF", "parasol": "CEF", "beach-bar": "CE", "surfboard": "BDF", "sandcastle": "CDF",
    "beach-ball": "ABF", "shells": "ACD",
    # level marks: RD Flow 64 cannot draw a star as small as 9 px (and shrinking its 14 px one blurred the points), so
    # these are one 9 x 9 star drawn by hand in the RD star's colours and shading, recoloured per tier
    "star0": "A", "star1": "A", "star2": "A", "star3": "A", "star-empty": "A",
    # beach ground details
    "pebbles": "ABDF", "seaweed": "ABD", "driftwood": "ABD", "beach-grass": "AE", "towel": "ABDF",
    # ground details of the other maps
    "leaves": "ADF", "puddle": "ABD", "grate": "BC", "weeds": "ABE", "twigs": "ACF", "moss-stones": "ACE",
    "alpine-grass": "ABE",
    # market
    "food-stall": "CF", "market-stall": "AEFH", "goods-table": "BCEH", "hawker": "BCGE", "crate": "CDF", "barrel": "ABF",
    "pot-plant": "ACE", "bench": "BDF", "lamp": "AB", "clock-tower": "B", "signpost": "A", "shophouse": "ABCDEF", "gate": "G",
    # islands
    "pavilion": "AF", "boat": "AD", "buoy": "AD", "ferry": "A", "coral": "ADH", "clam-shut": "AC", "clam-open": "HD",
    # swamp
    "mangrove": "BEF", "nipah": "ACE", "lily": "BDF", "swamp-lamp": "BD",
    # mountain
    "rafflesia": "ADF", "rest-house": "BD", "twin-peak": "CD", "cairn": "ACF", "spire": "BCDE", "granite-wall": "ACDF",
    "trail-gate": "A",
    # the nest the player hatches from at the start of a round
    "nest-egg": "C", "nest": "F",
}
WIDTH, GAP = 1024, 1

src = Path(sys.argv[1])
root = Path(__file__).resolve().parents[2]
cuts = []
for name, letters in PICKS.items():
    for letter in letters:
        im = Image.open(src / f"{name}-{letter}.png").convert("RGBA")
        alpha = im.getchannel("A").point(lambda a: 255 if a >= 128 else 0)
        im.putalpha(alpha)
        cuts.append((name, im.crop(alpha.getbbox())))

# shelf packing, tallest first
order = sorted(range(len(cuts)), key=lambda k: -cuts[k][1].height)
places, x, y, shelf = {}, 0, 0, 0
for k in order:
    w, h = cuts[k][1].size
    if x + w > WIDTH:
        x, y, shelf = 0, y + shelf + GAP, 0
    places[k] = (x, y)
    x, shelf = x + w + GAP, max(shelf, h)
atlas = Image.new("RGBA", (WIDTH, y + shelf), (0, 0, 0, 0))
for k, (x, y) in places.items():
    atlas.paste(cuts[k][1], (x, y))
atlas.save(root / "assets/sprites/atlas.png", optimize=True)

index = {}
for k, (name, im) in enumerate(cuts):
    index.setdefault(name, []).append([*places[k], *im.size])
lines = [f"  '{name}': [{', '.join('[' + ', '.join(map(str, r)) + ']' for r in rects)}]," for name, rects in index.items()]
(root / "data/sprites.js").write_text(
    "'use strict';\n"
    "// Where every map-object sprite sits in assets/sprites/atlas.png: [x, y, width, height] per variant.\n"
    "// Written by tools/sprites/pack.py; do not edit by hand.\n"
    "PI.spriteIndex = {\n" + "\n".join(lines) + "\n};\n", encoding="utf-8")
print(len(cuts), "sprites, atlas", atlas.size)
