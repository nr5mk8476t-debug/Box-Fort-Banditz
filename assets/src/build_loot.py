"""Build the loot (look B) and loot.json: names, carry tiers, scrap yields, sizes, triangles.
Run: assets/build.sh loot   (writes assets/viewer/public/models/loot/)"""
import json
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(__file__))
import bpy  # noqa: E402,F401

import loot  # noqa: E402
from lib import reset  # noqa: E402

PUB = os.path.join(os.path.dirname(__file__), "..", "viewer", "public", "models")
OUT = os.path.join(PUB, "loot")
os.makedirs(OUT, exist_ok=True)
table = {}
for item, (name, tier, scrap) in loot.LOOT.items():
    p = os.path.join(OUT, item + ".glb")
    if item in loot.BUILDERS:
        reset()
        tris = loot.build(item, p)
    else:  # the duck is built with the art options
        shutil.copy(os.path.join(PUB, "options", "card", "duck.glb"), p)
        tris = json.load(open(os.path.join(PUB, "options", "report.json")))["card/duck"]["tris"]
    table[item] = dict(name=name, tier=tier, scrap=scrap, tris=tris, kb=round(os.path.getsize(p) / 1024, 1))
json.dump(table, open(os.path.join(OUT, "loot.json"), "w"), indent=1)
for k, v in table.items():
    print(f"{k:16} {v['tier']:7} {v['tris']:5} tris {v['kb']:6} KB  {v['scrap']}")
