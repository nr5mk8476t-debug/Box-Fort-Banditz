"""The loot. Every item scraps into the five raw materials (Blake, AS3):
wood scraps, metal scraps, electronic parts, rubber scraps, luxury scraps.

Each item is built so you can SEE what it's made of: brown grain = wood, grey-blue = metal, a screen, aerial or cable =
electronics, black or bright bendy stuff = rubber, gold and velvet = luxury.
The scrap numbers are a first proposal: a pocket item gives 2-3 in all, hands 4-5, heave 7-8, drag 12.
Items face +X here; the origin is the centre of the base."""
import math

from lib import Kit, tr
from mathutils import Vector

WOOD, WOOD_D, METAL, METAL_L, STEEL = "#8f5d36", "#6d4426", "#8b9aa3", "#b9c6cd", "#5f6b75"
RUBBER, GOLD, GOLD_L, VELVET, VELVET_L = "#2b2b31", "#f3bb22", "#ffe27a", "#7b3fa0", "#9458bd"
INK, WHITE, CREAM, RED = "#1c1a22", "#ffffff", "#f1e7c8", "#d8263c"

# id: (name, carry tier, {material: scraps})
LOOT = {
    "rolecks_watch": ("ROLECKS WATCH", "pocket", dict(luxury=2, metal=1)),
    "rubber_chicken": ("RUBBER CHICKEN", "pocket", dict(rubber=2)),
    "brick_phone": ("BRICK PHONE", "pocket", dict(electronic=2, rubber=1)),
    "canned_beans": ("CANNED BEANS", "pocket", dict(metal=2)),
    "toaster": ("TOASTER", "hands", dict(metal=2, electronic=2, rubber=1)),
    "traffic_cone": ("TRAFFIC CONE", "hands", dict(rubber=4)),
    "cuckoo_clock": ("CUCKOO CLOCK", "hands", dict(wood=3, metal=1)),
    "award_trophy": ("AWARD TROPHY", "hands", dict(luxury=3, wood=1)),
    "crt_tv": ("WOOD-PANEL TELLY", "heave", dict(electronic=4, wood=3, metal=1)),
    "tyre": ("TYRE", "heave", dict(rubber=6, metal=1)),
    "oil_barrel": ("MYSTERY BARREL", "heave", dict(metal=7)),
    "armchair": ("VELVET ARMCHAIR", "heave", dict(wood=4, luxury=3)),
    "rubber_duck": ("THE GOLDEN DUCK", "drag", dict(luxury=8, rubber=4)),
}

# which shop stocks each first-batch item (anything not listed is street junk: bins, yards, alleys)
HOME = dict(rolecks_watch="ticked_off", brick_phone="plug_and_pray", toaster="plug_and_pray", crt_tv="plug_and_pray",
            traffic_cone="screw_loose", cuckoo_clock="off_your_rocker", armchair="off_your_rocker",
            award_trophy="off_your_rocker", tyre="wheelie_dodgy", oil_barrel="bolt_from_the_blue")


def googly(k, p, R, s=1, look=(0.4, 0.3)):
    x, y, z = p
    k.sphere(p, (R * 0.7, R, R), WHITE, seg=8)
    k.sphere((x + R * 0.5, y + s * look[0] * R * 0.4, z + look[1] * R * 0.4), (R * 0.3, R * 0.42, R * 0.42), INK, seg=6)


def rolecks_watch(k):
    k.ring((0, 0, 0.085), 0.07, 0.016, GOLD, rot3=(90, 0, 0), n=10)  # the strap, stood up
    for a in range(0, 360, 60):  # chunky links
        r = math.radians(a)
        k.box((0.07 * math.cos(r), 0, 0.085 + 0.07 * math.sin(r)), (0.02, 0.05, 0.03), GOLD_L, r=(0, -a, 0))
    k.cyl((0.085, 0, 0.085), 0.062, 0.062, 0.03, GOLD, r=(0, 90, 0), seg=10)
    k.cyl((0.102, 0, 0.085), 0.048, 0.048, 0.006, WHITE, r=(0, 90, 0), seg=10)
    k.box((0.107, 0, 0.10), (0.004, 0.008, 0.035), INK)
    k.box((0.107, 0.012, 0.085), (0.004, 0.028, 0.008), INK)
    k.cyl((0.085, 0.07, 0.085), 0.012, 0.012, 0.02, GOLD_L, r=(90, 0, 0), seg=8)  # the winder
    for a in range(0, 360, 60):  # jewels round the face
        r = math.radians(a)
        k.sphere((0.103, 0.055 * math.cos(r), 0.085 + 0.055 * math.sin(r)), (0.008,) * 3, RED, seg=6)
    return 0.05


def rubber_chicken(k):
    skin = "#f2cf74"
    k.tube([(-0.22, 0, 0.06), (-0.08, 0, 0.085), (0.08, 0, 0.08), (0.19, 0, 0.11), (0.24, 0, 0.20)],
           [0.03, 0.078, 0.062, 0.036, 0.04], skin, seg=7, steps=2)
    k.sphere((0.26, 0, 0.235), (0.055, 0.05, 0.05), skin, seg=6)
    for i, (dx, dz, r) in enumerate(((0.0, 0.05, 0.022), (-0.035, 0.042, 0.022))):
        k.sphere((0.26 + dx, 0, 0.235 + dz), (r, r * 0.6, r), RED, seg=6)  # the comb
    k.cyl((0.325, 0, 0.23), 0.022, 0.0, 0.06, "#f2871c", r=(0, 90, 0), seg=6)
    k.sphere((0.30, 0, 0.19), (0.014, 0.012, 0.024), RED, seg=6)  # wattle
    for s in (1, -1):
        googly(k, (0.285, s * 0.036, 0.255), 0.022, s)
        k.sphere((0.0, s * 0.07, 0.09), (0.09, 0.02, 0.045), skin, r=(s * 15, 10, 0), seg=6)  # limp wings
        k.tube([(-0.20, s * 0.03, 0.06), (-0.31, s * 0.05, 0.07), (-0.40, s * 0.07, 0.035)], 0.014, "#f2871c", seg=5, steps=0)  # legs
        for t in (-0.03, 0.03):
            k.tube([(-0.40, s * 0.07, 0.035), (-0.45, s * 0.07 + t, 0.02)], 0.009, "#f2871c", seg=4)
    return 0.05


def brick_phone(k):
    body = "#3d4150"
    k.box((0, 0, 0.13), (0.07, 0.10, 0.26), body, bevel=0.012)
    k.cyl((-0.01, 0.03, 0.33), 0.009, 0.009, 0.16, RUBBER, seg=6)  # the aerial
    k.sphere((-0.01, 0.03, 0.415), (0.014,) * 3, RUBBER, seg=8)
    k.box((0.036, 0, 0.205), (0.006, 0.075, 0.055), "#8fe08a", glow=1.0)  # the little green screen
    k.box((0.037, 0, 0.245), (0.006, 0.05, 0.008), INK)  # earpiece
    for r in range(4):
        for c in range(3):
            k.box((0.038, (c - 1) * 0.026, 0.155 - r * 0.028), (0.008, 0.018, 0.017), CREAM if (r, c) != (3, 1) else RED)
    k.box((0, -0.053, 0.16), (0.03, 0.008, 0.06), RUBBER)  # rubber grip
    return 0.06


def canned_beans(k):
    k.cyl((0, 0, 0.08), 0.06, 0.06, 0.16, METAL, seg=10)
    k.cyl((0, 0, 0.08), 0.0625, 0.0625, 0.10, "#d9482b", seg=10)
    k.cyl((0, 0, 0.08), 0.0635, 0.0635, 0.03, CREAM, seg=10)
    for z in (0.006, 0.154):
        k.ring((0, 0, z), 0.06, 0.006, METAL_L, n=10)
    k.cyl((0.03, 0, 0.19), 0.058, 0.058, 0.006, METAL_L, r=(0, 38, 0), seg=10)  # the lid, peeled up
    for i in range(5):  # beans
        a = i * 0.9
        k.sphere((0.03 * math.cos(a), 0.03 * math.sin(a), 0.158 + (i % 2) * 0.006), (0.017, 0.012, 0.011), "#c8622a", r=(0, 0, a * 57), seg=6)
    return 0.05


def toaster(k):
    k.box((0, 0, 0.13), (0.20, 0.34, 0.20), METAL_L, bevel=0.045, smooth=True)
    k.box((0, 0, 0.022), (0.21, 0.35, 0.03), STEEL, bevel=0.01)
    for sx, lean in ((-0.045, -6), (0.045, 8)):
        k.box((sx, 0, 0.228), (0.03, 0.24, 0.01), INK)  # the slots
        k.box((sx, 0.01 * lean / 6, 0.27), (0.022, 0.20, 0.17), "#d8a45c", r=(lean, 0, 0), bevel=0.02)  # toast, popping
        k.box((sx, 0.01 * lean / 6, 0.275), (0.024, 0.16, 0.13), "#b57632", r=(lean, 0, 0), bevel=0.02)
    k.box((0, 0.18, 0.15), (0.03, 0.03, 0.035), RUBBER, bevel=0.005)  # the lever
    k.box((0, 0.172, 0.11), (0.012, 0.006, 0.12), INK)
    k.cyl((0.102, 0.10, 0.08), 0.022, 0.022, 0.012, RED, r=(0, 90, 0), seg=10)  # the dial
    k.tube([(-0.10, -0.08, 0.04), (-0.19, -0.12, 0.012), (-0.24, -0.02, 0.012), (-0.32, -0.08, 0.012)], 0.009, RUBBER, seg=6)  # the cable
    k.box((-0.34, -0.085, 0.016), (0.05, 0.035, 0.028), RUBBER, r=(0, 0, 35), bevel=0.004)
    return 0.08


def traffic_cone(k):
    org = "#f2671c"
    H, r1, r2 = 0.52, 0.15, 0.03
    k.box((0, 0, 0.018), (0.40, 0.40, 0.036), org, bevel=0.012, r=(0, 0, 8))
    k.cyl((0, 0, 0.03 + H / 2), r1, r2, H, org, seg=14)
    for z0, h in ((0.14, 0.09), (0.30, 0.07)):  # two white bands
        ra = r1 + (r2 - r1) * (z0 / H) + 0.004
        rb = r1 + (r2 - r1) * ((z0 + h) / H) + 0.004
        k.cyl((0, 0, 0.03 + z0 + h / 2), ra, rb, h, WHITE, seg=14)
    k.sphere((0, 0, 0.03 + H), (0.034, 0.034, 0.022), org)
    return 0.12


def cuckoo_clock(k):
    k.box((0, 0, 0.19), (0.16, 0.30, 0.38), WOOD, bevel=0.012)
    for s in (1, -1):  # the roof
        k.box((0, s * 0.105, 0.44), (0.21, 0.27, 0.03), WOOD_D, r=(s * -42, 0, 0), bevel=0.006)
    k.cyl((0.085, 0, 0.15), 0.095, 0.095, 0.012, CREAM, r=(0, 90, 0), seg=14)  # the face
    k.ring((0.088, 0, 0.15), 0.095, 0.012, WOOD_D, rot3=(0, 90, 0), n=14)
    k.box((0.094, 0, 0.175), (0.005, 0.012, 0.06), INK)
    k.box((0.094, 0.022, 0.15), (0.005, 0.05, 0.012), INK)
    k.box((0.082, 0, 0.32), (0.008, 0.10, 0.10), INK)  # the little door, open
    k.box((0.11, 0.075, 0.32), (0.06, 0.008, 0.10), WOOD_D, r=(0, 0, 25))
    pts = [(0.08 + i * 0.02, 0.012 * math.sin(i * 2.2), 0.32 + 0.012 * math.cos(i * 2.2)) for i in range(8)]
    k.tube(pts, 0.005, METAL, seg=5, steps=0)  # the spring
    k.sphere((0.26, 0, 0.325), (0.045, 0.04, 0.04), "#ffd23c")  # the cuckoo
    k.cyl((0.315, 0, 0.32), 0.016, 0.0, 0.04, "#f2671c", r=(0, 90, 0), seg=6)
    for s in (1, -1):
        googly(k, (0.285, s * 0.022, 0.345), 0.016, s, look=(0.6, -0.5 * s))
    for s in (1, -1):  # carved leaves down the sides
        k.sphere((0.085, s * 0.13, 0.20), (0.012, 0.03, 0.09), WOOD_D, r=(s * 14, 0, 0), seg=8)
    return 0.1


def award_trophy(k):
    k.box((0, 0, 0.04), (0.20, 0.20, 0.08), WOOD_D, bevel=0.012)
    k.box((0, 0, 0.095), (0.15, 0.15, 0.03), WOOD, bevel=0.006)
    k.cyl((0, 0, 0.17), 0.045, 0.02, 0.12, GOLD, seg=10)
    k.sphere((0, 0, 0.235), (0.035,) * 3, GOLD_L, seg=10)
    k.cyl((0, 0, 0.36), 0.05, 0.13, 0.22, GOLD, seg=14)  # the cup
    k.ring((0, 0, 0.47), 0.13, 0.014, GOLD_L, n=14)
    k.cyl((0, 0, 0.468), 0.118, 0.118, 0.004, "#b9831a", seg=14)
    for s in (1, -1):  # big silly handles
        k.ring((0, s * 0.155, 0.37), 0.065, 0.016, GOLD_L, rot3=(0, 90, 0), n=12)
    k.box((0.102, 0, 0.04), (0.006, 0.12, 0.04), GOLD_L)  # the plate: it says "PARTICIPANT"
    return 0.1


def crt_tv(k):
    k.box((0, 0, 0.30), (0.46, 0.66, 0.50), WOOD, bevel=0.035)
    k.box((0.225, -0.07, 0.31), (0.03, 0.46, 0.40), INK, bevel=0.02)
    k.sphere((0.225, -0.07, 0.31), (0.045, 0.21, 0.18), "#a8e0d2", glow=1.0)  # the screen: on, at night
    k.box((0.232, 0.245, 0.31), (0.02, 0.13, 0.40), METAL, bevel=0.008)
    for z in (0.43, 0.33):
        k.cyl((0.25, 0.245, z), 0.035, 0.03, 0.03, INK, r=(0, 90, 0), seg=10)
        k.box((0.268, 0.245, z), (0.008, 0.008, 0.05), CREAM, r=(z * 400, 0, 0))
    for i in range(4):
        k.box((0.243, 0.245, 0.24 - i * 0.025), (0.004, 0.09, 0.008), INK)  # the speaker
    for s in (1, -1):  # rabbit ears
        k.cyl((-0.05, s * 0.13, 0.76), 0.007, 0.007, 0.46, METAL_L, r=(s * -32, 0, 0), seg=5)
        k.sphere((-0.05, s * 0.252, 0.955), (0.018,) * 3, METAL_L, seg=8)
    k.sphere((-0.05, 0, 0.565), (0.05, 0.05, 0.03), STEEL, seg=10)
    for sx in (0.16, -0.16):
        for sy in (0.25, -0.25):
            k.cyl((sx, sy, 0.03), 0.02, 0.03, 0.06, WOOD_D, seg=6)
    return 0.15


def tyre(k):
    k.ring((0, 0, 0.115), 0.25, 0.115, RUBBER, n=18)
    for i in range(18):  # the tread
        a = i * math.tau / 18
        k.box((0.355 * math.cos(a), 0.355 * math.sin(a), 0.115), (0.035, 0.05, 0.15), "#202025", r=(0, 0, math.degrees(a)), bevel=0.006)
    k.cyl((0, 0, 0.115), 0.155, 0.155, 0.10, METAL, seg=14)
    k.cyl((0, 0, 0.17), 0.06, 0.05, 0.02, METAL_L, seg=10)
    for i in range(5):
        a = i * math.tau / 5
        k.cyl((0.10 * math.cos(a), 0.10 * math.sin(a), 0.166), 0.022, 0.022, 0.008, STEEL, seg=6)
    return 0.1


def oil_barrel(k):
    body, goo = "#3b7a8c", "#9be02c"
    k.cyl((0, 0, 0.45), 0.29, 0.29, 0.88, body, seg=16)
    for z in (0.02, 0.31, 0.60, 0.88):
        k.ring((0, 0, z), 0.292, 0.02, "#2f6474", n=16)
    k.cyl((0, 0, 0.885), 0.27, 0.27, 0.012, "#2f6474", seg=16)
    k.cyl((0.12, 0.08, 0.90), 0.045, 0.045, 0.03, METAL, seg=8)  # the bung, left open
    k.sphere((0.14, 0.09, 0.90), (0.09, 0.07, 0.012), goo, glow=1.0)  # ...and what's coming out
    k.tube([(0.20, 0.12, 0.895), (0.265, 0.155, 0.87), (0.268, 0.158, 0.66), (0.27, 0.16, 0.52)],
           [0.03, 0.03, 0.022, 0.03], goo, seg=6, glow=1.0)
    k.box((0.285, -0.08, 0.45), (0.02, 0.19, 0.19), "#ffd23c", r=(45, 0, 0))  # a warning diamond
    k.box((0.297, -0.08, 0.47), (0.006, 0.022, 0.09), INK)  # with a "!" on it
    k.box((0.297, -0.08, 0.40), (0.006, 0.024, 0.024), INK)
    k.box((-0.2, 0.215, 0.20), (0.12, 0.012, 0.10), "#8a4a2a", r=(0, 0, -43))  # rust
    return 0.25


def armchair(k):
    k.box((0.02, 0, 0.26), (0.66, 0.74, 0.26), VELVET, bevel=0.07, smooth=True)
    k.box((0.07, 0, 0.42), (0.52, 0.50, 0.12), VELVET_L, bevel=0.05, smooth=True)  # the cushion
    k.box((-0.27, 0, 0.66), (0.20, 0.74, 0.74), VELVET, r=(0, -9, 0), bevel=0.08, smooth=True)
    for s in (1, -1):  # fat rolled arms
        k.tube([(-0.25, s * 0.37, 0.53), (0.30, s * 0.37, 0.53)], 0.115, VELVET, seg=10, steps=0)
        k.cyl((0.302, s * 0.37, 0.53), 0.06, 0.06, 0.012, GOLD, r=(0, 90, 0), seg=10)
    for sx in (0.27, -0.27):
        for sy in (0.29, -0.29):
            k.cyl((sx, sy, 0.065), 0.03, 0.045, 0.13, WOOD_D, seg=8)
    k.tube([(-0.36, -0.36, 0.99), (-0.37, -0.18, 1.07), (-0.37, 0, 1.09), (-0.37, 0.18, 1.07), (-0.36, 0.36, 0.99)], 0.03, GOLD)  # gold trim
    for y in (-0.2, 0.0, 0.2):
        for z in (0.62, 0.82):
            p = tr((-0.27, 0, 0.66), (0, -9, 0)) @ Vector((0.10, y + (0.1 if z > 0.7 else 0) - 0.05, z - 0.66))
            k.sphere(tuple(p), (0.02,) * 3, GOLD_L, seg=6)  # tufting
    k.tube([(0.2, 0.1, 0.48), (0.26, 0.16, 0.50), (0.24, 0.24, 0.54)], 0.012, METAL, seg=5)  # a spring, poking out
    return 0.2


BUILDERS = dict(rolecks_watch=rolecks_watch, rubber_chicken=rubber_chicken, brick_phone=brick_phone,
                canned_beans=canned_beans, toaster=toaster, traffic_cone=traffic_cone, cuckoo_clock=cuckoo_clock,
                award_trophy=award_trophy, crt_tv=crt_tv, tyre=tyre, oil_barrel=oil_barrel, armchair=armchair)


def build(item, path):
    k = Kit("card", seed=sum(map(ord, item)))
    tier = LOOT[item][1]
    if tier in ("pocket", "hands"):  # small things: less wobble, and rounder parts cost fewer triangles
        k.S = dict(k.S, wonk=0.006, seg=10 if tier == "pocket" else 12)
    dirt_h = BUILDERS[item](k)
    return k.finish(item, path, height_for_dirt=dirt_h)
