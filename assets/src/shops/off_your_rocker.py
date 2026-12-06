"""OFF YOUR ROCKER: second-hand furniture (low end). Items face +X; the origin is the centre of the base."""
import math

from loot import CREAM, INK, METAL, METAL_L, RED, RUBBER, STEEL, WHITE, WOOD, WOOD_D

SHOP = dict(name="OFF YOUR ROCKER", tier="low")

CARD, CARD_D, PEG = "#c9a26b", "#a17a48", "#e0bd84"
MUSTARD, MUSTARD_L, CHOC = "#a8891f", "#bd9d2e", "#5a3826"


def eye(k, p, R, s=1, look=(0.4, 0.3), seg=6, glow=0.0):
    """A cheap googly eye looking along +X."""
    x, y, z = p
    k.sphere(p, (R * 0.7, R, R), WHITE, seg=seg, glow=glow)
    k.sphere((x + R * 0.5, y + s * look[0] * R * 0.4, z + look[1] * R * 0.4), (R * 0.3, R * 0.45, R * 0.45), INK, seg=seg)


def chair_feet(k):
    # a little card tray of rubber feet; one is making a run for it
    k.box((0, 0, 0.008), (0.25, 0.18, 0.016), CARD)
    for sx in (1, -1):
        k.box((sx * 0.121, 0, 0.026), (0.012, 0.18, 0.052), CARD_D)
    for sy in (1, -1):
        k.box((0, sy * 0.086, 0.026), (0.25, 0.012, 0.052), CARD_D)
    for i in range(3):
        for j in range(2):
            if (i, j) == (2, 0):
                continue  # the empty place
            x, y = (i - 1) * 0.074, (j - 0.5) * 0.076
            k.cyl((x, y, 0.046), 0.034, 0.027, 0.06, RUBBER, seg=8)
            k.cyl((x, y, 0.08), 0.019, 0.016, 0.01, "#4a4a55", seg=6)
    # the escapee, on its side outside the tray
    k.cyl((0.105, -0.145, 0.034), 0.034, 0.027, 0.06, RUBBER, r=(0, 90, 20), seg=8)
    k.cyl((0.138, -0.133, 0.034), 0.019, 0.016, 0.01, "#4a4a55", r=(0, 90, 20), seg=6)
    for s in (1, -1):
        eye(k, (0.142 - s * 0.005, -0.132 + s * 0.014, 0.046), 0.013, s)
    return 0.03


def flatpack_box(k):
    k.box((-0.04, 0, 0.045), (0.46, 0.30, 0.09), CARD, bevel=0.008)
    k.box((-0.04, -0.03, 0.09), (0.462, 0.05, 0.006), "#e3cf9a")  # the tape
    k.box((-0.13, 0, 0.045), (0.03, 0.304, 0.094), "#e3cf9a")  # a strap
    # the picture on the lid: a chair (it is not a chair)
    for loc, size in (((-0.05, 0.075, 0.091), (0.09, 0.016, 0.006)), ((-0.005, 0.075, 0.091), (0.016, 0.09, 0.006)),
                      ((0.03, 0.038, 0.091), (0.06, 0.016, 0.006)), ((0.03, 0.112, 0.091), (0.06, 0.016, 0.006))):
        k.box(loc, size, INK)
    # the burst corner
    k.box((0.183, 0.06, 0.045), (0.02, 0.17, 0.07), INK)
    k.box((0.215, 0.06, 0.105), (0.09, 0.17, 0.008), CARD_D, r=(0, -40, 0))  # the lid flap, up
    k.box((0.22, 0.165, 0.045), (0.09, 0.008, 0.085), CARD_D, r=(0, 0, 35))  # the side flap, out
    k.box((0.215, 0.06, 0.004), (0.07, 0.17, 0.008), CARD_D, r=(0, 8, 0))
    k.box((0.16, 0.085, 0.052), (0.34, 0.11, 0.02), WOOD, r=(0, -7, 9))  # panels sliding out
    k.box((0.15, 0.04, 0.028), (0.32, 0.12, 0.018), WOOD_D, r=(0, -2, -6))
    k.box((0.16, 0.07, 0.075), (0.26, 0.07, 0.016), "#b07a48", r=(0, -12, -2))
    k.cyl((0.30, -0.02, 0.085), 0.014, 0.014, 0.12, PEG, r=(0, 72, -10), seg=7)  # the peg
    for t in (-0.03, 0.0, 0.03):
        k.ring((0.30 + t * 0.95, -0.02 - t * 0.17, 0.085 + t * 0.31), 0.014, 0.004, "#b98f58", rot3=(0, 72, -10), n=7, seg=4)
    # the key that always goes missing, and the one screw too many
    k.tube([(-0.20, -0.09, 0.098), (-0.11, -0.10, 0.098), (-0.105, -0.065, 0.098)], 0.007, METAL_L, seg=5, steps=0)
    k.cyl((-0.22, 0.10, 0.097), 0.012, 0.012, 0.008, METAL, seg=6)
    k.cyl((-0.22, 0.10, 0.11), 0.005, 0.002, 0.03, METAL_L, seg=5)
    return 0.05


def desk_lamp(k):
    shade = "#d8263c"
    k.cyl((0, 0, 0.018), 0.12, 0.105, 0.036, STEEL, seg=12)
    k.cyl((0, 0, 0.042), 0.07, 0.05, 0.016, METAL, seg=10)
    k.box((0.07, 0.03, 0.04), (0.03, 0.02, 0.016), RED, bevel=0.004)  # the switch
    # the bendy neck: ribbed, and tired
    ctl = [(-0.04, 0, 0.04), (-0.13, 0, 0.30), (-0.02, 0, 0.56), (0.22, 0, 0.40)]
    pts, rads = [], []
    for i in range(17):
        t = i / 16
        a, b, c, d = (1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3
        pts.append(tuple(a * p0 + b * p1 + c * p2 + d * p3 for p0, p1, p2, p3 in zip(*ctl)))
        rads.append(0.017 if i % 2 == 0 else 0.011)
    k.tube(pts, rads, METAL_L, seg=6, steps=0)
    ex, ez = pts[-1][0], pts[-1][2]
    dx, dz = 0.62, -0.78  # where the shade points: down at the desk it no longer has
    k.cyl((ex + dx * 0.02, 0, ez + dz * 0.02), 0.03, 0.03, 0.06, STEEL, r=(0, 142, 0), seg=8)
    k.cyl((ex + dx * 0.12, 0, ez + dz * 0.12), 0.04, 0.115, 0.17, shade, r=(0, 142, 0), seg=12)
    k.cyl((ex + dx * 0.207, 0, ez + dz * 0.207), 0.10, 0.10, 0.006, CREAM, r=(0, 142, 0), seg=12)
    k.sphere((ex + dx * 0.20, 0, ez + dz * 0.20), (0.055,) * 3, "#fff0a0", seg=10, glow=1.0)  # the bulb
    for s in (1, -1):  # sleepy eyes on the shade
        eye(k, (ex + 0.115, s * 0.045, ez - 0.035), 0.024, s, look=(0.2, -0.9), seg=8)
        k.box((ex + 0.117, s * 0.045, ez - 0.018), (0.03, 0.05, 0.016), shade, r=(0, 25, 0))  # heavy lids
    # the cable
    k.tube([(-0.10, 0, 0.02), (-0.18, -0.05, 0.01), (-0.20, -0.14, 0.01), (-0.12, -0.19, 0.01)], 0.008, RUBBER, seg=5)
    k.box((-0.095, -0.195, 0.016), (0.05, 0.035, 0.028), RUBBER, r=(0, 0, 10), bevel=0.004)
    for t in (-0.009, 0.009):
        k.box((-0.06, -0.19 + t, 0.016), (0.03, 0.005, 0.012), METAL_L, r=(0, 0, 10))
    return 0.1


def wooden_chair(k):
    L = 0.045
    k.box((0, 0, 0.45), (0.44, 0.44, 0.04), WOOD, bevel=0.012)  # the seat
    for sy in (1, -1):  # back legs, running up into the back
        k.box((-0.21, sy * 0.19, 0.49), (L, L, 0.98), WOOD_D, r=(0, -4, 0), bevel=0.008)
    k.box((0.19, 0.19, 0.215), (L, L, 0.43), WOOD_D, bevel=0.008)  # a good front leg
    k.box((0.19, -0.19, 0.285), (L, L, 0.29), WOOD_D, bevel=0.008)  # the short one
    k.box((0.193, -0.191, 0.132), (0.07, 0.05, 0.012), "#e0bd84", r=(0, 0, 12))  # where it was sawn
    # ... and what it stands on instead
    k.box((0.19, -0.19, 0.02), (0.20, 0.15, 0.04), "#3d7a5a", r=(0, 0, 8), bevel=0.005)
    k.box((0.192, -0.19, 0.02), (0.20, 0.13, 0.03), CREAM, r=(0, 0, 8))
    k.box((0.185, -0.185, 0.062), (0.17, 0.13, 0.042), RED, r=(0, 0, -14), bevel=0.005)
    k.box((0.187, -0.185, 0.062), (0.17, 0.11, 0.032), CREAM, r=(0, 0, -14))
    k.box((0.19, -0.19, 0.105), (0.13, 0.10, 0.034), "#3558a8", r=(0, 0, 25), bevel=0.005)
    k.box((0.192, -0.19, 0.105), (0.13, 0.085, 0.024), CREAM, r=(0, 0, 25))
    k.box((0.19, -0.19, 0.127), (0.085, 0.085, 0.008), CARD, r=(0, 0, 40))  # a beer mat on top
    # rails
    k.box((0.19, 0, 0.40), (0.03, 0.36, 0.05), WOOD_D)
    for sy in (1, -1):
        k.box((-0.01, sy * 0.19, 0.40), (0.38, 0.03, 0.05), WOOD_D)
    k.box((-0.205, 0, 0.22), (0.025, 0.36, 0.03), WOOD_D)
    k.box((0.19, 0, 0.20), (0.025, 0.36, 0.03), WOOD_D, r=(-9, 0, 0))  # the stretcher, pulled wonky
    # the back
    k.box((-0.243, 0, 0.92), (0.035, 0.44, 0.11), WOOD, r=(0, -4, 0), bevel=0.012)
    k.box((-0.228, 0, 0.62), (0.025, 0.38, 0.05), WOOD, r=(0, -4, 0))
    for y in (-0.11, 0.0, 0.11):
        k.box((-0.235, y, 0.76), (0.02, 0.045, 0.26), WOOD_D if y else WOOD, r=(0, -4, 0))
    return 0.2


def bookshelf(k):
    t = math.tan(math.radians(9))  # how far it leans, to +Y
    H, W, D = 1.06, 0.60, 0.27
    for sy in (1, -1):
        k.box((0, sy * W / 2 + H / 2 * t, H / 2 + 0.002), (D, 0.032, H), WOOD, r=(-9, 0, 0), bevel=0.006)
    k.poly([(-D / 2 + 0.012, -W / 2, 0.02), (-D / 2 + 0.012, W / 2, 0.02), (-D / 2 + 0.012, W / 2 + 1.03 * t, 1.05),
            (-D / 2 + 0.012, -W / 2 + 1.03 * t, 1.05)], WOOD_D, thick=0.012)
    shelves = (0.05, 0.38, 0.71, 1.035)
    for i, z in enumerate(shelves):
        k.box((0, z * t, z), (D - 0.01, W, 0.03), WOOD if i < 3 else WOOD_D, bevel=0.005)
    k.box((0.01, 1.05 * t, 1.06), (D + 0.03, W + 0.07, 0.025), WOOD_D, bevel=0.006)  # the top

    def book(x, y, z, th, h, d, col, lean=0):
        """An upright book: th thick (Y), h tall, d deep; its bottom spine corner at y."""
        a = math.radians(lean)
        cy, cz = y + th / 2 * math.cos(a) + h / 2 * math.sin(a), z + h / 2 * math.cos(a) + th / 2 * abs(math.sin(a))
        k.box((x, cy, cz), (d, th, h), col, r=(-lean, 0, 0), bevel=0.004)
        k.box((x + 0.004, cy, cz), (d, th * 0.75, h * 0.93), CREAM, r=(-lean, 0, 0))  # pages
        k.box((x + d / 2, cy, cz + h * 0.2), (0.004, th * 1.02, h * 0.12), "#f3d77a", r=(-lean, 0, 0))

    # the middle shelves: what's left has slid downhill
    z1 = shelves[1] + 0.015
    y0 = shelves[1] * t + W / 2 - 0.016
    book(0.0, y0 - 0.05, z1, 0.05, 0.25, 0.19, "#a8323a", 0)
    book(0.0, y0 - 0.095, z1, 0.04, 0.22, 0.18, "#3558a8", 0)
    book(-0.01, y0 - 0.155, z1, 0.035, 0.27, 0.20, "#3d7a5a", 12)
    book(0.0, y0 - 0.27, z1, 0.045, 0.23, 0.18, "#d98a2b", 34)
    z2 = shelves[2] + 0.015
    y0 = shelves[2] * t + W / 2 - 0.016
    book(0.0, y0 - 0.06, z2, 0.06, 0.24, 0.20, "#7b3fa0", 0)
    book(0.0, y0 - 0.14, z2, 0.04, 0.26, 0.18, "#2f8c8c", 16)
    # one lying flat on the bottom, one about to go over the edge of the top
    k.box((0.0, shelves[0] * t - 0.08, shelves[0] + 0.04), (0.19, 0.26, 0.05), "#a8323a", r=(0, 0, 8), bevel=0.004)
    k.box((0.004, shelves[0] * t - 0.08, shelves[0] + 0.04), (0.19, 0.24, 0.038), CREAM, r=(0, 0, 8))
    k.box((0.0, shelves[0] * t - 0.07, shelves[0] + 0.085), (0.17, 0.22, 0.04), "#3d7a5a", r=(0, 0, -10), bevel=0.004)
    k.box((0.004, shelves[0] * t - 0.07, shelves[0] + 0.085), (0.17, 0.20, 0.03), CREAM, r=(0, 0, -10))
    k.box((0.03, 1.05 * t + W / 2 + 0.02, 1.10), (0.18, 0.24, 0.045), "#3558a8", r=(-14, 0, 5), bevel=0.004)
    k.box((0.034, 1.05 * t + W / 2 + 0.02, 1.10), (0.18, 0.22, 0.033), CREAM, r=(-14, 0, 5))
    return 0.25


def slightly_haunted_recliner(k):
    ghost = "#9dffc0"
    for sx in (0.30, -0.30):  # rubber feet
        for sy in (0.38, -0.38):
            k.cyl((sx, sy, 0.05), 0.055, 0.065, 0.10, RUBBER, seg=8)
    k.box((0, 0, 0.24), (0.80, 0.80, 0.30), MUSTARD, bevel=0.05, smooth=True)  # the base
    k.box((0.395, 0, 0.22), (0.02, 0.60, 0.16), CHOC)
    for s in (1, -1):  # slab arms with wooden tops
        k.box((0, s * 0.44, 0.40), (0.86, 0.20, 0.60), CHOC, bevel=0.07, smooth=True)
        k.box((0.03, s * 0.44, 0.71), (0.70, 0.17, 0.035), WOOD, bevel=0.012)
        k.box((0.432, s * 0.44, 0.42), (0.012, 0.09, 0.34), MUSTARD_L)
    # the back, reclined, in two clashing stripes
    k.box((-0.46, 0, 0.83), (0.24, 0.70, 0.95), MUSTARD, r=(0, -24, 0), bevel=0.08, smooth=True)
    for y in (-0.19, 0.19):
        k.box((-0.345, y, 0.86), (0.03, 0.12, 0.74), CHOC, r=(0, -24, 0), bevel=0.01)
    k.box((-0.50, 0, 1.19), (0.16, 0.50, 0.22), CHOC, r=(0, -24, 0), bevel=0.06, smooth=True)  # the headrest
    k.box((-0.262, 0.02, 0.70), (0.02, 0.19, 0.19), "#c45a7a", r=(8, -24, 0))  # a patch, sewn on badly
    for i in range(4):
        k.box((-0.298, 0.02 + (i - 1.5) * 0.045, 0.79), (0.012, 0.012, 0.04), CREAM, r=(i * 25 - 30, -24, 0))
    # the cushion, lifted at the front by whatever lives under it
    k.box((0.03, 0, 0.50), (0.70, 0.66, 0.15), MUSTARD_L, r=(0, -15, 0), bevel=0.05, smooth=True)
    k.box((0.03, 0, 0.582), (0.50, 0.14, 0.012), CHOC, r=(0, -15, 0))
    k.box((0.25, 0, 0.44), (0.26, 0.62, 0.14), INK)  # the gap
    k.box((0.33, 0, 0.40), (0.12, 0.60, 0.03), ghost, glow=1.0)  # the faint glow
    k.box((0.30, 0, 0.46), (0.12, 0.60, 0.012), ghost, r=(0, -15, 0), glow=1.0)
    for s in (1, -1):
        eye(k, (0.37, s * 0.10, 0.455), 0.058, s, look=(0.5, 0.3), seg=10, glow=1.0)
    # the footrest, stuck out for good
    k.box((0.90, 0, 0.36), (0.36, 0.64, 0.10), MUSTARD, r=(0, 9, 0), bevel=0.04, smooth=True)
    k.box((0.90, 0, 0.412), (0.30, 0.14, 0.012), CHOC, r=(0, 9, 0))
    for s in (1, -1):  # the scissor arms
        k.tube([(0.38, s * 0.22, 0.16), (0.92, s * 0.22, 0.31)], 0.026, METAL, seg=5, steps=0)
        k.tube([(0.38, s * 0.26, 0.33), (0.80, s * 0.26, 0.17), (1.0, s * 0.26, 0.30)], 0.026, METAL_L, seg=5, steps=0)
        k.cyl((0.62, s * 0.24, 0.235), 0.04, 0.04, 0.09, STEEL, r=(90, 0, 0), seg=6)
    k.tube([(0.80, -0.26, 0.17), (0.80, 0.26, 0.17)], 0.02, METAL, seg=5, steps=0)
    # the lever
    k.tube([(0.10, -0.55, 0.30), (0.14, -0.59, 0.52), (0.22, -0.60, 0.66)], 0.02, METAL_L, seg=6)
    k.sphere((0.23, -0.60, 0.69), (0.055,) * 3, WOOD_D, seg=8)
    k.cyl((0.10, -0.545, 0.30), 0.05, 0.05, 0.03, STEEL, r=(90, 0, 0), seg=8)
    return 0.3


ITEMS = {
    "chair_feet": dict(name="CHAIR FEET", carry="pocket", scrap=dict(rubber=2), build=chair_feet),
    "flatpack_box": dict(name="FLAT-PACK BOX", carry="hands", scrap=dict(wood=4), build=flatpack_box),
    "desk_lamp": dict(name="DESK LAMP", carry="hands", scrap=dict(electronic=2, metal=2), build=desk_lamp),
    "wooden_chair": dict(name="WOODEN CHAIR", carry="heave", scrap=dict(wood=7), build=wooden_chair),
    "bookshelf": dict(name="BOOKSHELF", carry="heave", scrap=dict(wood=7), build=bookshelf),
    "slightly_haunted_recliner": dict(name="THE SLIGHTLY HAUNTED RECLINER", carry="drag",
                                      scrap=dict(wood=6, metal=4, rubber=2), build=slightly_haunted_recliner, centrepiece=True),
}
