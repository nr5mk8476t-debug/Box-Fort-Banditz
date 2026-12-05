"""A level-1 box fort: one big box with a doorway, flaps up, a second box on top and the owner's flag.
About 2.1 m wide, 1.6 m deep, 2.6 m to the flag. The door faces +X here."""
from lib import Kit

CARD = {"toy": ["#e8b56a", "#f0c27c", "#dca658"], "card": ["#c9995c", "#b98a50", "#d4a86c", "#a97c46"],
        "comic": ["#e0a04a", "#c98632", "#f0b860"]}
TAPE = {"toy": "#f4efe0", "card": "#e6d7b4", "comic": "#fff3c4"}
DARK = {"toy": "#6b4a2a", "card": "#3a2a1c", "comic": "#2a1a12"}
FLAG = {"toy": "#e23b3b", "card": "#b8362c", "comic": "#e8222a"}
METAL = "#8b9aa3"
WOOD = {"toy": "#b9773a", "card": "#8a5a34", "comic": "#a05a24"}


def build(style, path):
    k = Kit(style, seed=11)
    c = CARD[style]
    r = k.rng
    W, D, H, T = 2.1, 1.6, 1.45, 0.045
    bev = 0.03
    pick = lambda: r.choice(c)
    # walls: back, two sides, and a front split round the doorway
    k.box((-W / 2, 0, H / 2), (T, D, H), pick(), bevel=bev, jig=0.4)
    k.box((0, D / 2, H / 2), (W, T, H), pick(), bevel=bev, jig=0.4)
    k.box((0, -D / 2, H / 2), (W, T, H), pick(), bevel=bev, jig=0.4)
    k.box((W / 2, -0.52, H / 2), (T, 0.56, H), pick(), bevel=bev, jig=0.4)
    k.box((W / 2, 0.55, H / 2), (T, 0.50, H), pick(), bevel=bev, jig=0.4)
    k.box((W / 2, 0.03, H - 0.16), (T, 0.66, 0.32), pick(), bevel=bev, jig=0.4)
    k.box((0, 0, 0.02), (W - 0.1, D - 0.1, 0.03), DARK[style])  # the dark inside floor
    k.box((-0.2, 0, H - 0.02), (W - 0.5, D - 0.06, 0.03), pick(), jig=0.3)  # a lid over the back half
    # the door flap, swung open
    k.box((W / 2 + 0.25, 0.42, 0.56), (0.03, 0.62, 1.10), pick(), r=(0, 0, 62), bevel=bev)
    # top flaps, folded up and out
    k.box((W / 2 + 0.10, 0.0, H + 0.20), (T, D * 0.96, 0.46), pick(), r=(0, 28, 0), bevel=bev, jig=1)
    k.box((0.25, D / 2 + 0.10, H + 0.19), (W * 0.45, T, 0.44), pick(), r=(-30, 0, 0), bevel=bev, jig=1)
    k.box((0.25, -D / 2 - 0.12, H + 0.17), (W * 0.45, T, 0.44), pick(), r=(36, 0, 0), bevel=bev, jig=1)
    # the second box, sat askew on the lid
    bx, by, bz, bs = -0.42, 0.10, H + 0.40, 0.80
    k.box((bx, by, bz), (bs, bs * 0.9, 0.78), pick(), r=(0, 0, 14), bevel=bev)
    k.box((bx + 0.39, by + 0.10, bz + 0.05), (0.02, 0.34, 0.30), DARK[style], r=(0, 0, 14))  # its window
    k.box((bx + 0.40, by + 0.10, bz + 0.05), (0.03, 0.035, 0.32), pick(), r=(0, 0, 14))  # crooked frame bar
    k.box((bx + 0.40, by + 0.10, bz + 0.05), (0.03, 0.36, 0.035), pick(), r=(4, 0, 14))
    # tape along the seams
    tp = TAPE[style]
    k.box((W / 2 + 0.026, -0.52, 1.02), (0.008, 0.58, 0.09), tp, r=(3 if style != "toy" else 0, 0, 0))
    k.box((0.1, -D / 2 - 0.026, 0.52), (1.5, 0.008, 0.09), tp, r=(0, -2 if style != "toy" else 0, 0))
    k.box((-0.3, -D / 2 - 0.026, 1.06), (0.09, 0.008, 0.72), tp, r=(0, 8 if style != "toy" else 0, 0))
    k.box((bx + 0.02, by, bz + 0.395), (bs * 1.02, 0.09, 0.008), tp, r=(0, 0, 14))
    if style != "toy":  # a tin patch nailed over a hole, and planks propping the side
        k.box((W / 2 + 0.03, -0.54, 0.36), (0.02, 0.44, 0.50), METAL, r=(4, 0, 0), bevel=0.01)
        for i in range(5):
            k.cyl((W / 2 + 0.045, -0.70 + i * 0.08, 0.36), 0.018, 0.018, 0.48, "#a7b4bb", r=(4, 0, 0), seg=6)
        k.box((0.60, D / 2 + 0.06, 0.62), (0.13, 0.035, 1.30), WOOD[style], r=(0, 12, 0), bevel=0.01)
        k.box((0.20, D / 2 + 0.07, 0.56), (0.12, 0.035, 1.16), WOOD[style], r=(0, -9, 0), bevel=0.01)
        k.box((-0.35, D / 2 + 0.06, 0.50), (0.12, 0.035, 1.04), WOOD[style], r=(0, 5, 0), bevel=0.01)
    # the owner's flag
    k.cyl((bx - 0.2, by - 0.15, bz + 0.85), 0.022, 0.018, 0.95, WOOD[style], seg=6, r=(4, -3, 0))
    fz = bz + 1.20
    k.poly([(bx - 0.19, by - 0.15, fz + 0.10), (bx - 0.19, by - 0.15, fz - 0.22), (bx + 0.32, by - 0.19, fz - 0.03)],
           FLAG[style], thick=0.012)
    # a tin-can lantern by the door: it glows at night
    k.cyl((W / 2 + 0.07, -0.86, H - 0.30), 0.012, 0.012, 0.30, DARK[style], seg=5, r=(0, 90, 0), smooth=False)
    k.cyl((W / 2 + 0.17, -0.86, H - 0.42), 0.065, 0.065, 0.16, "#ffd27a", seg=10, glow=1.0)
    k.cyl((W / 2 + 0.17, -0.86, H - 0.33), 0.075, 0.04, 0.03, METAL, seg=10)
    k.cyl((W / 2 + 0.17, -0.86, H - 0.51), 0.07, 0.07, 0.02, METAL, seg=10)
    return k.finish("fort", path, height_for_dirt=0.45)
