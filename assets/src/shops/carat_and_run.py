"""CARAT & RUN: the jeweller. Gold, gems and velvet; everything here is luxury."""
import math

from lib import tr
from loot import CREAM, GOLD, GOLD_L, INK, METAL, METAL_L, RED, RUBBER, STEEL, VELVET, VELVET_L
from mathutils import Vector

SHOP = dict(name="CARAT & RUN", tier="high")

ICE, ICE_L, ICE_D = "#a9e6f7", "#e6fbff", "#6cc4e0"
GOLD_D, BRASS, PEARL, SILVER = "#d99a14", "#c9962e", "#f8f2e6", "#dfe8ec"


def gem(k, p, R, r=(0, 0, 0), seg=8, top=ICE_L, bot=ICE):
    """A cut diamond, point down (before r), its girdle at p."""
    M = tr(p, r)
    k.cyl(tuple(M @ Vector((0, 0, 0.17 * R))), R, 0.58 * R, 0.34 * R, top, r=r, seg=seg, smooth=False)
    k.cyl(tuple(M @ Vector((0, 0, -0.45 * R))), 0.0, R, 0.9 * R, bot, r=r, seg=seg, smooth=False)


def diamond_ring(k):
    k.box((0, 0, 0.045), (0.20, 0.22, 0.09), VELVET, bevel=0.012)  # the box
    k.box((0, 0, 0.092), (0.165, 0.185, 0.02), CREAM)  # the cushion
    k.box((0.0, 0, 0.104), (0.03, 0.12, 0.006), "#c9bd9a")  # its slot
    k.box((-0.135, 0, 0.185), (0.05, 0.22, 0.20), VELVET, r=(0, -14, 0), bevel=0.012)  # the lid, open
    k.box((-0.108, 0, 0.19), (0.008, 0.185, 0.165), VELVET_L, r=(0, -14, 0))
    k.box((0.101, 0, 0.075), (0.008, 0.04, 0.025), GOLD_L)  # the clasp
    k.ring((0.0, 0, 0.15), 0.05, 0.014, GOLD, rot3=(0, 90, 28), n=12, seg=6)  # the band
    k.cyl((0.0, 0, 0.212), 0.022, 0.034, 0.03, GOLD_L, seg=6)  # the setting
    gem(k, (0.0, 0, 0.292), 0.085, r=(0, 0, 10))  # far too much diamond
    return 0.06


def pearl_necklace(k):
    dark = "#3a2a4a"
    k.cyl((0, 0, 0.012), 0.085, 0.075, 0.024, GOLD, seg=10)
    k.sphere((0, 0, 0.105), (0.062, 0.088, 0.085), dark, seg=10)  # a little velvet bust
    k.cyl((0, 0, 0.215), 0.04, 0.032, 0.10, dark, seg=8)
    k.cyl((0, 0, 0.268), 0.036, 0.036, 0.008, GOLD_L, seg=8)
    n = 12
    for i in range(n):  # fat pearls, round the neck and down the front
        a = i * math.tau / n
        big = i == 0
        R = 0.032 if big else 0.021
        k.sphere((0.016 + 0.062 * math.cos(a) + (0.012 if big else 0), 0.078 * math.sin(a), 0.150 - 0.062 * math.cos(a)),
                 (R,) * 3, PEARL if not big else "#fffaf0", seg=6)
    return 0.06


def gold_chain(k):
    n = 9
    for i in range(n):  # chunky links in a loop on the ground
        a = math.pi + (i - (n - 1) / 2) * (math.tau * 0.86 / n)
        x, y = -0.05 + 0.115 * math.cos(a), 0.105 * math.sin(a)
        tang = math.degrees(a) + 90
        if i % 2:
            k.ring((x, y, 0.036), 0.032, 0.011, GOLD_L, rot3=(70, 0, tang), n=6, seg=4)
        else:
            k.ring((x, y, 0.012), 0.034, 0.011, GOLD, rot3=(0, 0, tang), n=6, seg=4)
    # the medallion, propped against the chain
    M = tr((0.075, 0, 0.082), (0, 62, 0))
    k.cyl(tuple(M @ Vector((0, 0, 0))), 0.092, 0.092, 0.022, GOLD, r=(0, 62, 0), seg=12)
    k.cyl(tuple(M @ Vector((0, 0, 0.012))), 0.072, 0.066, 0.008, GOLD_L, r=(0, 62, 0), seg=12)
    k.sphere(tuple(M @ Vector((0, 0, 0.018))), (0.034, 0.034, 0.02), RED, r=(0, 62, 0), seg=6)
    k.ring(tuple(M @ Vector((-0.1, 0, 0))), 0.02, 0.008, GOLD_L, rot3=(0, 62, 0), n=6, seg=4)  # the bail
    return 0.05


def silver_candelabra(k):
    k.cyl((0, 0, 0.02), 0.12, 0.085, 0.04, METAL_L, seg=12)
    k.sphere((0, 0, 0.05), (0.06, 0.06, 0.035), SILVER, seg=10)
    k.cyl((0, 0, 0.22), 0.022, 0.018, 0.32, METAL_L, seg=8)
    k.sphere((0, 0, 0.16), (0.036, 0.036, 0.03), GOLD, seg=8)
    k.sphere((0, 0, 0.30), (0.034, 0.034, 0.028), SILVER, seg=8)
    cups = [(0.0, 0.40, 0.13), (0.185, 0.335, 0.10), (-0.185, 0.335, 0.035)]  # y, cup height, candle length
    for y, z, cl in cups:
        if y:
            s = 1 if y > 0 else -1
            k.tube([(0, 0, 0.30), (0, s * 0.07, 0.245), (0, s * 0.15, 0.25), (0, y, z - 0.01)], 0.013, METAL_L, seg=6, steps=3)
        k.cyl((0, y, z + 0.006), 0.018, 0.04, 0.034, SILVER, seg=8)
        k.ring((0, y, z + 0.024), 0.04, 0.007, GOLD, n=8, seg=4)
        k.cyl((0, y, z + 0.02 + cl / 2), 0.02, 0.019, cl, CREAM, seg=6)
        k.sphere((0, y, z + 0.02 + cl + 0.028), (0.016, 0.016, 0.034), "#ffb02e", seg=6, glow=1.0)  # the flame
    # the short one has melted: wax down the arm
    y, z, cl = cups[2]
    k.sphere((0, y, z + 0.03), (0.045, 0.045, 0.014), CREAM, seg=8)
    k.tube([(0.02, y - 0.02, z + 0.03), (0.036, y - 0.03, z - 0.02), (0.036, y - 0.03, z - 0.075)], [0.014, 0.011, 0.015], CREAM, seg=5, steps=2)
    return 0.1


def display_lamp(k):
    k.cyl((0, 0, 0.02), 0.125, 0.115, 0.04, STEEL, seg=12)  # a heavy base
    k.cyl((0.06, 0.06, 0.045), 0.02, 0.02, 0.014, RED, seg=6)  # the switch
    k.sphere((-0.06, 0, 0.05), (0.03,) * 3, BRASS, seg=8)
    k.tube([(-0.06, 0, 0.05), (-0.10, 0, 0.30)], 0.013, BRASS, seg=6, steps=0)  # the brass arm
    k.sphere((-0.10, 0, 0.30), (0.028,) * 3, GOLD_L, seg=8)
    k.tube([(-0.10, 0, 0.30), (0.05, 0, 0.44)], 0.013, BRASS, seg=6, steps=0)
    k.sphere((0.05, 0, 0.44), (0.028,) * 3, GOLD_L, seg=8)
    ang = -40
    M = tr((0.10, 0, 0.40), (0, ang, 0))
    k.cyl(tuple(M @ Vector((0, 0, 0))), 0.085, 0.04, 0.14, METAL, r=(0, ang, 0), seg=10)  # the shade
    k.cyl(tuple(M @ Vector((0, 0, 0.085))), 0.04, 0.03, 0.04, INK, r=(0, ang, 0), seg=8)
    k.cyl(tuple(M @ Vector((0, 0, -0.072))), 0.07, 0.07, 0.008, "#fff3b0", r=(0, ang, 0), seg=10, glow=1.0)  # the lamp
    k.ring(tuple(M @ Vector((0, 0, -0.068))), 0.08, 0.009, BRASS, rot3=(0, ang, 0), n=10, seg=4)
    gem(k, (0.035, -0.02, 0.085), 0.04, seg=6)  # the one stone it shows off
    k.tube([(-0.11, 0.02, 0.02), (-0.19, 0.06, 0.012), (-0.23, -0.03, 0.012), (-0.30, 0.02, 0.012)], 0.009, RUBBER, seg=5, steps=3)
    k.box((-0.32, 0.03, 0.016), (0.05, 0.035, 0.028), RUBBER, r=(0, 0, -30), bevel=0.004)  # the plug
    for s in (1, -1):
        k.cyl((-0.35, 0.045 + s * 0.01, 0.016), 0.004, 0.004, 0.03, METAL_L, r=(0, 90, -30), seg=4)
    return 0.08


def diamond_pigeon(k):
    marble = "#e9e2d0"
    k.box((0, 0, 0.16), (0.74, 0.74, 0.28), marble, bevel=0.02)  # the plinth
    k.box((0, 0, 0.02), (0.82, 0.82, 0.04), GOLD, bevel=0.008)
    k.box((0, 0, 0.30), (0.80, 0.80, 0.04), GOLD, bevel=0.008)
    k.box((0, 0, 0.35), (0.66, 0.66, 0.08), VELVET, bevel=0.03, smooth=True)  # a velvet cushion
    k.box((0.372, 0, 0.17), (0.01, 0.30, 0.10), GOLD_L)  # the plaque
    # the pigeon
    k.sphere((-0.05, 0, 0.86), (0.44, 0.36, 0.37), GOLD, r=(0, -22, 0), seg=18)  # body
    k.sphere((0.17, 0, 0.98), (0.27, 0.29, 0.30), GOLD, seg=16)  # a puffed-out chest
    k.tube([(0.14, 0, 1.02), (0.19, 0, 1.20), (0.21, 0, 1.34)], [0.24, 0.185, 0.16], GOLD, seg=12, steps=3)
    k.sphere((0.22, 0, 1.36), (0.18, 0.17, 0.17), GOLD, seg=16)  # head
    k.cyl((0.43, 0, 1.33), 0.062, 0.012, 0.16, GOLD_D, r=(0, 97, 0), seg=8)  # beak
    k.sphere((0.375, 0, 1.385), (0.05, 0.06, 0.035), GOLD_L, seg=8)  # the cere
    gem(k, (0.56, 0, 1.30), 0.11, r=(0, 12, 20))  # the diamond in its beak
    for s in (1, -1):
        gem(k, (0.285, s * 0.135, 1.40), 0.058, r=(-s * 78, 0, s * 20), seg=6, top=ICE_L, bot=ICE_D)  # diamond eyes
        k.dome((0.283, s * 0.128, 1.405), (0.07, 0.065, 0.068), GOLD_D, r=(s * -12, 20, 0), cut=0.15, seg=10)  # smug lids
        k.sphere((-0.10, s * 0.31, 0.88), (0.37, 0.09, 0.25), GOLD_D, r=(s * 8, -28, s * -6), seg=12)  # wings
        for j in range(3):  # wing-tip feathers
            k.sphere((-0.36 - j * 0.07, s * (0.27 - j * 0.03), 0.74 - j * 0.035), (0.17, 0.035, 0.07), GOLD_L if j % 2 else GOLD, r=(0, -30 - j * 6, s * -8), seg=8)
        # legs and toes
        k.cyl((0.05, s * 0.13, 0.50), 0.035, 0.04, 0.24, GOLD_D, seg=6)
        for t in (-35, 0, 35):
            a = math.radians(t)
            k.tube([(0.05, s * 0.13, 0.405), (0.05 + 0.15 * math.cos(a), s * 0.13 + 0.15 * math.sin(a), 0.40)], [0.03, 0.02], GOLD_D, seg=5, steps=0)
    for j, dy in enumerate((-0.11, 0.0, 0.11)):  # tail
        k.box((-0.50, dy, 0.68 - abs(dy) * 0.2), (0.36, 0.12, 0.04), GOLD_D if j != 1 else GOLD, r=(0, -32, dy * 120), bevel=0.015)
    k.sphere((0.26, 0, 1.52), (0.05, 0.03, 0.04), GOLD_L, r=(0, -30, 0), seg=6)  # a little quiff
    return 0.3


ITEMS = {
    "diamond_ring": dict(name="DIAMOND RING", carry="pocket", scrap=dict(luxury=4), build=diamond_ring),
    "pearl_necklace": dict(name="PEARL NECKLACE", carry="pocket", scrap=dict(luxury=4), build=pearl_necklace),
    "gold_chain": dict(name="GOLD CHAIN", carry="pocket", scrap=dict(luxury=3, metal=1), build=gold_chain),
    "silver_candelabra": dict(name="SILVER CANDELABRA", carry="hands", scrap=dict(luxury=3, metal=3), build=silver_candelabra),
    "display_lamp": dict(name="DISPLAY LAMP", carry="hands", scrap=dict(electronic=4, metal=2), build=display_lamp),
    "diamond_pigeon": dict(name="THE DIAMOND PIGEON", carry="drag", scrap=dict(luxury=18), build=diamond_pigeon, centrepiece=True),
}
