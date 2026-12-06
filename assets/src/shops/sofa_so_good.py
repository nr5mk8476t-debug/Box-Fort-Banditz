"""SOFA SO GOOD: the designer furniture showroom. Gold fittings, glossy wood, and one very special seat."""
import math

from loot import CREAM, GOLD, GOLD_L, INK, METAL, METAL_L, RED, RUBBER, STEEL, VELVET, VELVET_L, WOOD, WOOD_D

SHOP = dict(name="SOFA SO GOOD", tier="high")

GOLD_D, WALNUT, GLOSS, CARPET, MARBLE = "#d99a14", "#7a4a2a", "#b0733f", "#b8182e", "#e9e2d0"


def premium_fittings(k):
    k.box((0, 0, 0.018), (0.22, 0.30, 0.036), VELVET, bevel=0.01)  # a velvet tray
    for s in (1, -1):
        k.box((s * 0.108, 0, 0.026), (0.018, 0.312, 0.052), METAL_L)  # with a silver rim
        k.box((0, s * 0.148, 0.026), (0.234, 0.018, 0.052), METAL_L)
    # the tap
    y = 0.075
    k.cyl((-0.045, y, 0.046), 0.034, 0.03, 0.02, GOLD_L, seg=8)
    k.cyl((-0.045, y, 0.10), 0.023, 0.02, 0.10, GOLD, seg=8)
    k.tube([(-0.045, y, 0.105), (0.0, y, 0.165), (0.055, y, 0.155), (0.068, y, 0.105)], 0.017, GOLD, seg=6, steps=2)
    k.cyl((0.068, y, 0.10), 0.021, 0.021, 0.016, GOLD_L, seg=6)
    k.cyl((-0.045, y, 0.165), 0.009, 0.009, 0.04, GOLD_L, seg=5)
    k.box((-0.045, y, 0.19), (0.085, 0.018, 0.018), GOLD_L, r=(0, 0, 30))  # the cross-head
    k.box((-0.045, y, 0.19), (0.018, 0.085, 0.018), GOLD_L, r=(0, 0, 30))
    k.sphere((0.068, y, 0.074), (0.012, 0.012, 0.022), "#7fd4f0", seg=6)  # a gold tap still drips
    # two door handles
    for x in (0.045, -0.045):
        k.cyl((x, -0.03, 0.044), 0.027, 0.027, 0.016, GOLD_L, seg=8)
        k.tube([(x, -0.03, 0.045), (x, -0.03, 0.078), (x, -0.125, 0.078)], 0.012, GOLD, seg=6, steps=0)
        k.sphere((x, -0.125, 0.078), (0.017,) * 3, GOLD_L, seg=6)
    return 0.05


def sculptural_lamp(k):
    k.cyl((0, 0, 0.02), 0.11, 0.10, 0.04, MARBLE, seg=12)  # a marble base
    k.cyl((0, 0, 0.045), 0.05, 0.04, 0.012, STEEL, seg=8)
    pts, n = [(0, 0, 0.04)], 20
    for i in range(n + 1):  # the stem: it took the scenic route
        t = i / n
        a = t * math.tau * 2.6
        R = 0.085 * math.sin(math.pi * min(1.0, t * 1.15)) ** 0.8
        pts.append((R * math.cos(a), R * math.sin(a), 0.07 + 0.36 * t))
    pts.append((0, 0, 0.46))
    k.tube(pts, 0.014, METAL_L, seg=6, steps=2)
    k.sphere((0, 0, 0.455), (0.024,) * 3, STEEL, seg=6)
    k.cyl((0.012, 0, 0.515), 0.10, 0.045, 0.12, "#ffe9a8", r=(0, 14, 0), seg=10, glow=1.0)  # the shade
    k.ring((0.0, 0, 0.458), 0.10, 0.008, STEEL, rot3=(0, 14, 0), n=10, seg=4)
    k.cyl((0.027, 0, 0.578), 0.047, 0.047, 0.008, STEEL, r=(0, 14, 0), seg=10)
    k.sphere((0.03, 0, 0.59), (0.014,) * 3, RED, seg=6)  # a finial
    k.tube([(-0.10, 0.02, 0.02), (-0.18, 0.06, 0.012), (-0.22, -0.03, 0.012), (-0.29, 0.02, 0.012)], 0.009, RUBBER, seg=5, steps=3)
    k.box((-0.31, 0.03, 0.016), (0.05, 0.035, 0.028), RUBBER, r=(0, 0, -30), bevel=0.004)
    return 0.08


def designer_chair(k):
    cx = -0.02
    k.cyl((cx, 0, 0.42), 0.17, 0.19, 0.05, WOOD, seg=12)  # a tiny seat
    k.sphere((cx, 0, 0.45), (0.15, 0.15, 0.035), VELVET, seg=10)
    k.sphere((cx, 0, 0.482), (0.02, 0.02, 0.012), GOLD_L, seg=6)
    for a in (0, 130, 230):  # three legs
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        k.tube([(cx + 0.08 * c, 0.08 * s, 0.41), (cx + 0.30 * c, 0.30 * s, 0.03)], [0.028, 0.014], WOOD_D, seg=6, steps=0)
        k.cyl((cx + 0.305 * c, 0.305 * s, 0.022), 0.022, 0.016, 0.044, GOLD, seg=6)
    # the back: a great curved shell of slats
    ax, R = 0.16, 0.42
    tops = (0.80, 1.04, 1.16, 1.04, 0.80)
    for i, top in enumerate(tops):
        f = (i - 2) * 25
        c, s = math.cos(math.radians(f)), math.sin(math.radians(f))
        lean = 0.10 * (top - 0.30)  # the shell leans back as it rises
        z0 = 0.30 if i == 2 else 0.36
        k.box((ax - R * c - lean / 2, R * s, (z0 + top) / 2), (0.045, 0.19, top - z0), WALNUT if i % 2 else WOOD,
              r=(0, -5.5, -f), bevel=0.02)
        k.sphere((ax - R * c - lean, R * s, top + 0.01), (0.035,) * 3, GOLD, seg=8)  # gold finials
    k.box((ax - R + 0.012, 0, 0.74), (0.03, 0.12, 0.44), VELVET, r=(0, -5.5, 0), bevel=0.012)  # a velvet inlay
    for z in (0.60, 0.74, 0.88):
        k.sphere((ax - R + 0.03 - (z - 0.74) * 0.096, 0, z), (0.014,) * 3, GOLD_L, seg=6)
    k.tube([(ax - R * math.cos(math.radians(f)) - 0.02, R * math.sin(math.radians(f)), 0.40) for f in (-50, -25, 0, 25, 50)],
           0.022, GOLD, seg=6, steps=2)  # a gold rail tying the slats together
    return 0.2


def designer_cabinet(k):
    k.box((0, 0, 0.715), (0.44, 1.18, 0.035), WALNUT, bevel=0.01)  # top
    k.box((0, 0, 0.295), (0.44, 1.18, 0.035), WALNUT, bevel=0.01)  # bottom
    k.box((0, 0.19, 0.505), (0.40, 0.76, 0.39), WOOD)  # two closed bays
    k.box((0, -0.565, 0.505), (0.40, 0.022, 0.39), WOOD)  # the open bay: end, back, shelf
    k.box((-0.19, -0.37, 0.505), (0.02, 0.38, 0.39), WOOD)
    k.box((0.0, -0.37, 0.50), (0.36, 0.38, 0.015), WALNUT)
    k.box((0.19, -0.19, 0.505), (0.022, 0.02, 0.39), WOOD)
    for y in (0.0, 0.38):  # glossy doors
        k.box((0.207, y, 0.505), (0.02, 0.365, 0.375), GLOSS, bevel=0.008)
        k.cyl((0.232, y - 0.13, 0.505), 0.011, 0.011, 0.20, GOLD_L, seg=6)
        for z in (0.43, 0.58):
            k.cyl((0.222, y - 0.13, z), 0.008, 0.008, 0.02, GOLD, r=(0, 90, 0), seg=5)
    a = math.radians(48)  # the third door, ajar
    hx, hy, w = 0.21, -0.56, 0.365
    k.box((hx + w / 2 * math.sin(a), hy + w / 2 * math.cos(a), 0.505), (0.02, w, 0.375), GLOSS, r=(0, 0, -math.degrees(a)), bevel=0.008)
    px, py = hx + (w - 0.05) * math.sin(a), hy + (w - 0.05) * math.cos(a)
    k.cyl((px + 0.022 * math.cos(a), py - 0.022 * math.sin(a), 0.505), 0.011, 0.011, 0.20, GOLD_L, seg=6)
    # all it has ever held: one tin of beans
    k.cyl((0.06, -0.36, 0.575), 0.055, 0.055, 0.135, METAL, seg=10)
    k.cyl((0.06, -0.36, 0.575), 0.058, 0.058, 0.085, "#d9482b", seg=10)
    k.cyl((0.06, -0.36, 0.575), 0.0595, 0.0595, 0.028, CREAM, seg=10)
    k.box((0.207, 0, 0.30), (0.012, 1.18, 0.02), GOLD)  # a gold line along the bottom
    for sx in (0.16, -0.16):  # spindly gold legs
        for sy in (0.50, -0.50):
            k.tube([(sx, sy, 0.285), (sx * 1.25, sy * 1.07, 0.0)], [0.022, 0.011], GOLD, seg=6, steps=0)
            k.sphere((sx * 1.25, sy * 1.07, 0.012), (0.02, 0.02, 0.012), GOLD_L, seg=6)
    return 0.2


def the_executive_chair(k):
    k.box((0, 0, 0.09), (1.30, 1.50, 0.18), MARBLE, bevel=0.02)  # the plinth
    k.box((0, 0, 0.02), (1.36, 1.56, 0.04), GOLD, bevel=0.008)
    k.box((0, 0, 0.19), (1.22, 1.42, 0.03), CARPET, bevel=0.01)  # red carpet
    k.box((0.80, -0.12, 0.05), (0.32, 0.62, 0.10), MARBLE, bevel=0.015)  # a step up to it
    k.box((0.79, -0.12, 0.105), (0.34, 0.50, 0.02), CARPET)
    k.box((0.955, -0.12, 0.055), (0.02, 0.50, 0.11), CARPET)
    Z, y = 0.205, -0.12
    # the throne
    k.tube([(0.02, y, Z), (0.02, y, Z + 0.05), (0.03, y, Z + 0.20), (0.06, y, Z + 0.30)], [0.20, 0.17, 0.14, 0.20], GOLD, seg=10, steps=2)
    k.sphere((0.08, y, Z + 0.37), (0.30, 0.23, 0.15), GOLD, seg=14)  # the bowl
    seat = [(0.08 + 0.27 * math.cos(i * math.tau / 14), y + 0.215 * math.sin(i * math.tau / 14), Z + 0.455) for i in range(14)]
    k.tube(seat, 0.04, GOLD_L, seg=6, closed=True, steps=0)  # the seat
    k.sphere((0.08, y, Z + 0.45), (0.235, 0.18, 0.02), "#8fdcf2", seg=10)  # sparkling water
    k.sphere((-0.20, y, Z + 0.74), (0.035, 0.225, 0.28), GOLD_L, r=(0, -8, 0), seg=12)  # the lid, up
    k.box((-0.36, y, Z + 0.64), (0.22, 0.56, 0.42), GOLD, bevel=0.03)  # the cistern
    k.box((-0.36, y, Z + 0.865), (0.26, 0.60, 0.05), GOLD_L, bevel=0.015)
    k.cyl((-0.36, y, Z + 0.905), 0.05, 0.04, 0.03, GOLD_D, seg=8)
    k.sphere((-0.36, y, Z + 0.93), (0.04, 0.04, 0.03), RED, seg=8)  # a ruby flush button
    k.box((-0.245, y + 0.19, Z + 0.76), (0.012, 0.12, 0.022), GOLD_L)  # and a lever, for tradition
    k.sphere((-0.24, y + 0.135, Z + 0.76), (0.022,) * 3, GOLD_L, seg=6)
    for s in (1, -1):  # gold bolts
        k.sphere((0.02, y + s * 0.20, Z + 0.02), (0.03, 0.03, 0.025), GOLD_L, seg=6)
    # the roll, on its own stand
    k.cyl((0.05, y - 0.42, Z + 0.015), 0.09, 0.08, 0.03, GOLD_L, seg=8)
    k.cyl((0.05, y - 0.42, Z + 0.23), 0.016, 0.016, 0.43, GOLD, seg=6)
    k.cyl((0.09, y - 0.42, Z + 0.43), 0.012, 0.012, 0.16, GOLD, r=(0, 90, 0), seg=5)
    k.cyl((0.12, y - 0.42, Z + 0.43), 0.075, 0.075, 0.11, CREAM, r=(0, 90, 0), seg=10)
    k.box((0.12, y - 0.492, Z + 0.37), (0.105, 0.008, 0.12), CREAM)
    # the velvet rope
    ry = 0.52
    for x in (0.46, -0.46):
        k.cyl((x, ry, Z + 0.02), 0.11, 0.09, 0.04, GOLD_L, seg=10)
        k.cyl((x, ry, Z + 0.42), 0.026, 0.026, 0.80, GOLD, seg=8)
        k.sphere((x, ry, Z + 0.85), (0.06,) * 3, GOLD_L, seg=10)
        k.ring((x, ry, Z + 0.76), 0.03, 0.012, GOLD_L, n=8, seg=4)
    k.tube([(0.44, ry, Z + 0.76), (0.24, ry, Z + 0.60), (0.0, ry, Z + 0.54), (-0.24, ry, Z + 0.60), (-0.44, ry, Z + 0.76)], 0.034, VELVET, seg=8, steps=3)
    return 0.25


ITEMS = {
    "premium_fittings": dict(name="PREMIUM FITTINGS", carry="pocket", scrap=dict(luxury=2, metal=2), build=premium_fittings),
    "sculptural_lamp": dict(name="SCULPTURAL LAMP", carry="hands", scrap=dict(metal=3, electronic=3), build=sculptural_lamp),
    "designer_chair": dict(name="DESIGNER CHAIR", carry="heave", scrap=dict(wood=6, luxury=4), build=designer_chair),
    "designer_cabinet": dict(name="DESIGNER CABINET", carry="heave", scrap=dict(wood=7, luxury=3), build=designer_cabinet),
    "the_executive_chair": dict(name="THE EXECUTIVE CHAIR", carry="drag", scrap=dict(luxury=12, metal=6), build=the_executive_chair, centrepiece=True),
}
