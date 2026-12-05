"""Build the three art options: the same duck, fort and Bandit in each look.
Run: assets/build.sh options   (writes assets/viewer/public/models/options/<look>/*.glb and the grain texture)"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import bpy  # noqa: E402
import numpy as np  # noqa: E402

import bandit  # noqa: E402
import duck  # noqa: E402
import fort  # noqa: E402
from lib import reset  # noqa: E402

OUT = os.path.join(os.path.dirname(__file__), "..", "viewer", "public")


def grain(path, n=256):
    """A tiling painted-cardboard grain: r = brush mottling, g = corrugation lines, b = fibres."""
    rng = np.random.default_rng(5)
    y, x = np.mgrid[0:n, 0:n] / n
    mott = np.zeros((n, n))
    for _ in range(14):
        fx, fy = rng.integers(1, 6, 2)
        mott += np.sin(2 * np.pi * (fx * x + fy * y * rng.choice([-1, 1]) + rng.random())) * rng.uniform(0.3, 1) / (fx + fy)
    mott = (mott - mott.min()) / (mott.max() - mott.min())
    corr = 0.5 + 0.5 * np.sin(2 * np.pi * 24 * y + 1.5 * np.sin(2 * np.pi * 2 * x))
    fib = rng.random((n, n))
    for _ in range(3):  # streak the fibres along x, wrapping so it tiles
        fib = (fib + np.roll(fib, 1, 1) + np.roll(fib, -1, 1) + np.roll(fib, 2, 1)) / 4
    fib = (fib - fib.min()) / (fib.max() - fib.min())
    px = np.dstack([mott, corr, fib, np.ones((n, n))]).astype(np.float32)
    img = bpy.data.images.new("grain", n, n, alpha=False)
    img.pixels.foreach_set(px.ravel())
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()


def main():
    report = {}
    for style in ("toy", "card", "comic"):
        d = os.path.join(OUT, "models", "options", style)
        os.makedirs(d, exist_ok=True)
        for name, mod in (("duck", duck), ("fort", fort), ("bandit", bandit)):
            reset()
            p = os.path.join(d, name + ".glb")
            tris = mod.build(style, p)
            report[f"{style}/{name}"] = dict(tris=tris, kb=round(os.path.getsize(p) / 1024, 1))
    reset()
    os.makedirs(os.path.join(OUT, "tex"), exist_ok=True)
    grain(os.path.join(OUT, "tex", "grain.png"))
    with open(os.path.join(OUT, "models", "options", "report.json"), "w") as f:
        json.dump(report, f, indent=1)
    print(json.dumps(report, indent=1))


main()
