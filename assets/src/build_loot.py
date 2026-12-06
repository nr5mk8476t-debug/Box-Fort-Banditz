"""Build the loot (look B) and its tables: names, carry tiers, scrap yields, shops, triangles.
Run: assets/build.sh loot            everything, and the merged loot.json
     assets/build.sh loot <shop>     one shop's file (src/shops/<shop>.py) -> models/loot/<shop>.json
Writes assets/viewer/public/models/loot/."""
import glob
import importlib
import json
import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy  # noqa: E402,F401

import loot  # noqa: E402
from lib import Kit, reset  # noqa: E402

PUB = os.path.join(HERE, "..", "viewer", "public", "models")
OUT = os.path.join(PUB, "loot")
os.makedirs(OUT, exist_ok=True)
CARRY = ("pocket", "hands", "heave", "drag")
MATS = ("wood", "metal", "electronic", "rubber", "luxury")


def build_shop(shop_id):
    """A shop module has SHOP = dict(name=, tier=) and ITEMS = {id: dict(name=, carry=, scrap=, build=fn(k) -> dirt height,
    centrepiece=bool)}."""
    mod = importlib.import_module("shops." + shop_id)
    table = {}
    for item, d in mod.ITEMS.items():
        assert d["carry"] in CARRY, (item, d["carry"])
        assert all(m in MATS for m in d["scrap"]), (item, d["scrap"])
        reset()
        k = Kit("card", seed=sum(map(ord, item)))
        if d["carry"] in ("pocket", "hands"):
            k.S = dict(k.S, wonk=0.006)
        dirt = d["build"](k)
        p = os.path.join(OUT, item + ".glb")
        tris = k.finish(item, p, height_for_dirt=dirt or 0.1)
        table[item] = dict(name=d["name"], tier=d["carry"], scrap=d["scrap"], shop=shop_id, shopName=mod.SHOP["name"],
                           shopTier=mod.SHOP["tier"], centrepiece=bool(d.get("centrepiece")), tris=tris,
                           kb=round(os.path.getsize(p) / 1024, 1))
    json.dump(table, open(os.path.join(OUT, shop_id + ".json"), "w"), indent=1)
    return table


def build_first():
    """The first batch (loot.py) and the duck."""
    table = {}
    for item, (name, tier, scrap) in loot.LOOT.items():
        p = os.path.join(OUT, item + ".glb")
        if item in loot.BUILDERS:
            reset()
            tris = loot.build(item, p)
        else:  # the duck is built with the art options
            shutil.copy(os.path.join(PUB, "options", "card", "duck.glb"), p)
            tris = json.load(open(os.path.join(PUB, "options", "report.json")))["card/duck"]["tris"]
        shop = loot.HOME.get(item, "street")
        table[item] = dict(name=name, tier=tier, scrap=scrap, shop=shop, shopName="", shopTier="", centrepiece=False,
                           tris=tris, kb=round(os.path.getsize(p) / 1024, 1))
    json.dump(table, open(os.path.join(OUT, "_first.json"), "w"), indent=1)
    return table


def show(table):
    for k, v in table.items():
        print(f"{k:22} {v['tier']:7} {v['tris']:5} tris {v['kb']:6} KB  {v['scrap']}")


args = [a for a in sys.argv[1:] if not a.startswith("-")]
if args:
    for a in args:
        show(build_first() if a == "_first" else build_shop(a))
else:
    build_first()
    for f in sorted(glob.glob(os.path.join(HERE, "shops", "*.py"))):
        name = os.path.basename(f)[:-3]
        if not name.startswith("_"):  # _example.py is a template
            build_shop(name)
# always re-merge what's been built into loot.json
merged, names = {}, {}
for f in sorted(glob.glob(os.path.join(OUT, "*.json"))):
    if os.path.basename(f) != "loot.json":
        try:
            merged.update(json.load(open(f)))
        except ValueError:  # another build is writing it right now
            pass
for v in merged.values():
    if v["shopName"]:
        names[v["shop"]] = (v["shopName"], v["shopTier"])
for v in merged.values():  # first-batch items take their shop's name
    if not v["shopName"] and v["shop"] in names:
        v["shopName"], v["shopTier"] = names[v["shop"]]
tmp = os.path.join(OUT, f".loot.{os.getpid()}.tmp")
json.dump(merged, open(tmp, "w"), indent=1)
os.replace(tmp, os.path.join(OUT, "loot.json"))
if not args:
    show(merged)
print(len(merged), "items in loot.json")
