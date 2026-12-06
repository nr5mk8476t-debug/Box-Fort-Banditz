"""TICKED OFF: the watchmaker (high tier). Items face +X; the origin is the centre of the base."""
import math

from lib import tr
from loot import (CREAM, GOLD, GOLD_L, INK, METAL, METAL_L, RED, RUBBER, STEEL, VELVET, VELVET_L, WHITE, WOOD,  # noqa: F401
                  WOOD_D, googly)

SHOP = dict(name="TICKED OFF", tier="high")

LACQUER, GLASS, GREEN, BLUE = "#26222c", "#dff3ff", "#35c46a", "#3c8df0"


def move(k, n0, M):
    """Move every part added since n0 (a group: build it at the origin, then place it)."""
    for p in k.parts[n0:]:
        p[0].transform(M)


def eye(k, p, R, s=1, look=(0.4, 0.3)):
    """loot.googly, with fewer triangles."""
    x, y, z = p
    k.sphere(p, (R * 0.7, R, R), WHITE, seg=8)
    k.sphere((x + R * 0.5, y + s * look[0] * R * 0.4, z + look[1] * R * 0.4), (R * 0.3, R * 0.42, R * 0.42), INK, seg=6)


def pocket_watch(k):
    # lying on its back, the lid stood open behind it
    k.cyl((0, 0, 0.022), 0.088, 0.088, 0.044, GOLD, seg=12, bevel=0.012)
    k.cyl((0, 0, 0.045), 0.07, 0.07, 0.006, CREAM, seg=12)
    k.box((0.0, 0.018, 0.05), (0.008, 0.045, 0.006), INK, r=(0, 0, -20))  # the hands
    k.box((0.022, 0, 0.05), (0.055, 0.008, 0.006), INK, r=(0, 0, 10))
    for a in range(0, 360, 90):
        r = math.radians(a)
        k.box((0.058 * math.cos(r), 0.058 * math.sin(r), 0.049), (0.014, 0.008, 0.005), INK, r=(0, 0, a))
    k.cyl((-0.108, 0, 0.128), 0.088, 0.088, 0.014, GOLD, r=(0, 75, 0), seg=12)  # the lid
    k.cyl((-0.100, 0, 0.130), 0.072, 0.072, 0.008, GOLD_L, r=(0, 75, 0), seg=12)
    k.cyl((-0.088, 0, 0.042), 0.012, 0.012, 0.06, GOLD_L, r=(90, 0, 0), seg=6)  # the hinge
    k.cyl((0, 0.098, 0.024), 0.014, 0.018, 0.03, GOLD_L, r=(-90, 0, 0), seg=6)  # the winder
    k.ring((0, 0.135, 0.02), 0.028, 0.008, GOLD_L, n=8, seg=5)  # the bow
    # the chain: fat links snaking round the front
    path = [(0.03, 0.165), (0.07, 0.15), (0.105, 0.12), (0.13, 0.085), (0.145, 0.045), (0.14, 0.0), (0.15, -0.045),
            (0.135, -0.085), (0.10, -0.11)]
    for i in range(len(path) - 1):
        (x0, y0), (x1, y1) = path[i], path[i + 1]
        a = math.degrees(math.atan2(y1 - y0, x1 - x0))
        up = i % 2
        k.box(((x0 + x1) / 2, (y0 + y1) / 2, 0.012), (0.05, 0.012 if up else 0.026, 0.024 if up else 0.012), GOLD, r=(0, 0, a))
    k.box((0.085, -0.118, 0.012), (0.014, 0.06, 0.014), GOLD_L, r=(0, 0, 35))  # the T-bar
    return 0.04


def presentation_box(k):
    k.box((0, 0, 0.04), (0.17, 0.24, 0.07), WOOD_D, bevel=0.01)
    k.box((0, 0, 0.04), (0.174, 0.244, 0.014), WOOD)  # an inlaid band
    k.box((0, 0, 0.074), (0.145, 0.215, 0.008), VELVET)
    k.cyl((0.0, 0.0, 0.086), 0.03, 0.03, 0.09, VELVET_L, r=(90, 0, 0), seg=8)  # the little pillow, with no watch on it
    for sx in (1, -1):
        for sy in (1, -1):
            k.sphere((sx * 0.065, sy * 0.10, 0.008), (0.014,) * 3, GOLD, seg=6)  # gold ball feet
    k.box((0.088, 0, 0.055), (0.008, 0.04, 0.03), GOLD_L, bevel=0.003)  # the clasp
    n0 = len(k.parts)  # the lid: built shut, then swung open on its hinge
    k.box((0.085, 0, 0.02), (0.17, 0.24, 0.04), WOOD_D, bevel=0.01)
    k.box((0.085, 0, -0.002), (0.145, 0.215, 0.008), VELVET_L)
    k.box((0.085, 0, 0.041), (0.07, 0.10, 0.006), GOLD)  # a gold plate on top
    k.box((0.172, 0, 0.012), (0.008, 0.04, 0.02), GOLD_L)
    move(k, n0, tr((-0.085, 0, 0.076), (0, -105, 0)))
    for s in (1, -1):
        k.cyl((-0.088, s * 0.07, 0.078), 0.01, 0.01, 0.04, GOLD_L, r=(90, 0, 0), seg=6)  # hinges
    # all that's left in it: a note
    k.box((0.035, -0.055, 0.082), (0.06, 0.075, 0.006), CREAM, r=(0, -6, 20))
    for i in range(3):
        k.box((0.05 - i * 0.016, -0.05 - i * 0.006, 0.087 + i * 0.0017), (0.006, 0.05 - i * 0.012, 0.004), INK, r=(0, -6, 20))
    return 0.04


def watch_winder(k):
    W, D, H, b = 0.30, 0.28, 0.36, 0.08  # width (y), depth (x), height, the base's height
    k.box((0, 0, b / 2), (D, W, b), LACQUER, bevel=0.012)
    k.box((-D / 2 + 0.012, 0, (H + b) / 2), (0.024, W, H - b), LACQUER)
    for s in (1, -1):
        k.box((0, s * (W / 2 - 0.012), (H + b) / 2), (D, 0.024, H - b), LACQUER)
    k.box((0, 0, H - 0.012), (D + 0.012, W + 0.012, 0.03), LACQUER, bevel=0.008)
    k.box((-D / 2 + 0.028, 0, (H + b) / 2), (0.008, W - 0.04, H - b - 0.02), VELVET)  # the velvet lining
    k.box((0, 0, b + 0.004), (D - 0.03, W - 0.04, 0.008), VELVET)
    # the gold frame round the glass
    fz, fx = (H + b) / 2 - 0.006, D / 2
    for s in (1, -1):
        k.box((fx, s * (W / 2 - 0.012), fz), (0.012, 0.028, H - b - 0.02), GOLD, bevel=0.003)
        k.box((fx, 0, fz + s * (H - b - 0.03) / 2), (0.012, W, 0.024), GOLD, bevel=0.003)
    for dy, ln in ((0.055, 0.075), (0.08, 0.04)):  # the glass: two glints in the corner
        k.box((fx + 0.002, dy, fz + 0.075), (0.006, 0.012, ln), GLASS, r=(-38, 0, 0))
    # the drum, and the watch going round on it
    n0 = len(k.parts)
    k.cyl((0, 0, 0), 0.10, 0.10, 0.11, VELVET_L, r=(0, 90, 0), seg=12)
    k.box((0.05, 0, 0), (0.02, 0.06, 0.20), GOLD, bevel=0.006)  # the strap
    k.cyl((0.066, 0, 0), 0.07, 0.07, 0.024, GOLD_L, r=(0, 90, 0), seg=10)
    k.cyl((0.08, 0, 0), 0.056, 0.056, 0.006, WHITE, r=(0, 90, 0), seg=10)
    k.box((0.085, 0, -0.03), (0.004, 0.008, 0.03), INK)
    k.box((0.085, 0.012, -0.018), (0.004, 0.028, 0.008), INK)
    for s, look in ((1, (0.9, 0.8)), (-1, (0.9, -0.8))):  # it's been going round all day: dizzy
        eye(k, (0.082, s * 0.024, 0.018), 0.02, s, look=look)
    move(k, n0, tr((-0.03, 0, b + 0.135), (20, 0, 0)))
    k.cyl((-0.11, 0, b + 0.135), 0.03, 0.03, 0.06, STEEL, r=(0, 90, 0), seg=6)  # the spindle
    k.box((0.03, 0, H - 0.034), (0.08, 0.12, 0.014), "#fff3b0", glow=1.0)  # the little light
    # the controls: a gold knob, two buttons, a green light
    k.cyl((D / 2 + 0.008, -0.085, b / 2), 0.024, 0.02, 0.022, GOLD, r=(0, 90, 0), seg=8)
    k.box((D / 2 + 0.008, -0.085, b / 2 + 0.008), (0.012, 0.006, 0.02), INK)
    for i in range(2):
        k.box((D / 2 + 0.004, 0.0 + i * 0.04, b / 2), (0.012, 0.024, 0.02), CREAM, bevel=0.003)
    k.sphere((D / 2 + 0.003, 0.105, b / 2), (0.01, 0.013, 0.013), "#7dff8a", seg=6, glow=1.0)
    # the cable out of the back
    k.tube([(-D / 2, 0.06, 0.03), (-D / 2 - 0.07, 0.08, 0.012), (-D / 2 - 0.09, 0.18, 0.012), (-D / 2 + 0.02, 0.24, 0.012)],
           0.009, RUBBER, seg=5, steps=3)
    k.box((-D / 2 + 0.05, 0.245, 0.018), (0.05, 0.04, 0.034), RUBBER, r=(0, 0, 8), bevel=0.005)
    for dy in (-0.01, 0.01):
        k.box((-D / 2 + 0.085, 0.25 + dy, 0.018), (0.03, 0.006, 0.01), METAL_L, r=(0, 0, 8))
    return 0.08


def grandfather_clock(k):
    # short and fat, and it knows what time it is
    for sx in (1, -1):
        for sy in (1, -1):
            k.sphere((sx * 0.14, sy * 0.23, 0.03), (0.045, 0.045, 0.035), WOOD_D, seg=6)  # bun feet
    k.box((0, 0, 0.16), (0.38, 0.58, 0.22), WOOD_D, bevel=0.02)
    k.box((0, 0, 0.275), (0.40, 0.60, 0.03), WOOD, bevel=0.008)
    tz = 0.47  # the trunk
    k.box((0, 0, tz), (0.30, 0.44, 0.38), WOOD, bevel=0.015)
    k.box((0.146, 0, tz), (0.014, 0.30, 0.31), INK)  # its window
    for s in (1, -1):
        k.box((0.154, s * 0.155, tz), (0.012, 0.02, 0.33), GOLD)
        k.box((0.154, 0, tz + s * 0.16), (0.012, 0.33, 0.02), GOLD)
    # the pendulum, mid swing, and two weights
    a = math.radians(20)
    px, pz, L = 0.162, tz + 0.15, 0.20
    k.box((px, math.sin(a) * L / 2, pz - math.cos(a) * L / 2), (0.008, 0.014, L), GOLD_L, r=(20, 0, 0))
    k.cyl((px + 0.004, math.sin(a) * L, pz - math.cos(a) * L), 0.05, 0.05, 0.016, GOLD, r=(0, 90, 0), seg=10)
    for y, dz in ((-0.10, 0.02), (-0.055, -0.05)):
        k.cyl((0.16, y, tz + dz), 0.02, 0.02, 0.10, METAL, seg=6)
        k.box((0.16, y, tz + dz + 0.10), (0.005, 0.005, 0.12 - dz * 2), METAL_L)
    # the hood and its face
    hz = 0.82
    k.box((0, 0, hz), (0.38, 0.58, 0.36), WOOD, bevel=0.03)
    k.box((0, 0, hz - 0.17), (0.41, 0.61, 0.035), WOOD_D, bevel=0.008)
    k.cyl((0, 0, hz + 0.03), 0.265, 0.265, 0.34, WOOD_D, r=(0, 90, 0), seg=14)  # the arched top
    k.sphere((0, 0, hz + 0.32), (0.04, 0.04, 0.05), GOLD, seg=8)
    for s in (1, -1):
        k.sphere((0, s * 0.25, hz + 0.21), (0.03, 0.03, 0.04), GOLD, seg=6)
    fx = 0.192
    k.cyl((fx, 0, hz), 0.165, 0.165, 0.016, CREAM, r=(0, 90, 0), seg=14)
    k.ring((fx + 0.004, 0, hz), 0.165, 0.016, GOLD, rot3=(0, 90, 0), n=14, seg=5)
    for s in (1, -1):
        eye(k, (fx + 0.012, s * 0.062, hz + 0.045), 0.042, s, look=(-0.9, 0.9))  # both eyes on the door
        k.box((fx + 0.03, s * 0.068, hz + 0.115), (0.012, 0.075, 0.016), INK, r=(s * -24, 0, 0))  # worried brows
        k.box((fx + 0.012, s * 0.036, hz - 0.085), (0.008, 0.016, 0.085), INK, r=(s * 62, 0, 0))  # the hands: twenty past eight, a frown
    k.sphere((fx + 0.012, 0, hz - 0.064), (0.012, 0.016, 0.016), GOLD, seg=6)
    for a in (0, 180, 270):
        r = math.radians(a)
        k.box((fx + 0.009, 0.14 * math.cos(r), hz + 0.14 * math.sin(r)), (0.006, 0.012, 0.03), INK, r=(a - 90, 0, 0))
    k.sphere((0.17, 0.235, hz + 0.09), (0.02, 0.022, 0.035), "#8fd3ff", seg=6)  # a bead of sweat
    k.sphere((0.17, 0.235, hz + 0.115), (0.01, 0.011, 0.03), "#8fd3ff", seg=6)
    return 0.3


def time_is_money(k):
    k.box((-0.02, 0, 0.06), (1.20, 1.56, 0.12), WOOD_D, bevel=0.025)  # the plinth
    k.box((-0.02, 0, 0.115), (1.10, 1.46, 0.02), VELVET)
    k.box((0.582, 0, 0.06), (0.012, 0.5, 0.05), GOLD_L)  # its little gold plate
    n0 = len(k.parts)  # the watch and its board: built upright, facing +X, then leant back
    k.box((-0.21, 0, -0.10), (0.20, 1.02, 1.86), VELVET, bevel=0.03)  # the display board
    k.cyl((0, 0, 0), 0.66, 0.66, 0.22, GOLD, r=(0, 90, 0), seg=20, bevel=0.03)
    k.ring((0.115, 0, 0), 0.60, 0.07, GOLD_L, rot3=(0, 90, 0), n=20, seg=6)
    k.cyl((0.112, 0, 0), 0.55, 0.55, 0.03, CREAM, r=(0, 90, 0), seg=20)
    for i in range(12):  # hour markers, and a jewel for each on the bezel
        a = i * math.tau / 12
        if i != 0:
            k.box((0.13, 0.45 * math.sin(a), 0.45 * math.cos(a)), (0.016, 0.045, 0.11), GOLD, r=(-math.degrees(a), 0, 0))
        k.sphere((0.175, 0.60 * math.sin(a), 0.60 * math.cos(a)), (0.04, 0.052, 0.052), (RED, GREEN, BLUE)[i % 3], seg=6)
    k.box((0.14, 0.10, 0.10), (0.02, 0.07, 0.34), INK, r=(-45, 0, 0), bevel=0.006)  # the hands
    k.box((0.15, -0.16, 0.08), (0.02, 0.05, 0.42), INK, r=(63, 0, 0), bevel=0.006)
    k.cyl((0.155, 0, 0), 0.05, 0.05, 0.04, GOLD_L, r=(0, 90, 0), seg=8)
    # time is money: a coin slot at twelve, with a coin going in
    k.box((0.13, 0, 0.40), (0.014, 0.05, 0.24), INK)
    k.cyl((0.20, 0, 0.40), 0.10, 0.10, 0.028, GOLD_L, r=(90, 0, 0), seg=12)
    k.cyl((0.20, 0, 0.40), 0.07, 0.07, 0.034, GOLD, r=(90, 0, 0), seg=8)
    k.cyl((0, 0.70, 0), 0.085, 0.10, 0.12, GOLD_L, r=(-90, 0, 0), seg=8)  # the winder
    k.cyl((0, 0.70, 0), 0.105, 0.105, 0.05, GOLD, r=(90, 0, 0), seg=8)
    # the strap: fat links up over the board and down to the plinth
    for z, x, t in ((0.78, -0.02, 0), (0.98, -0.06, -24), (-0.78, -0.02, 0), (-0.955, -0.02, 0)):
        k.box((x, 0, z), (0.10, 0.52, 0.19 if z > -0.9 else 0.15), GOLD, r=(0, t, 0), bevel=0.02)
        k.box((x + 0.052, 0, z), (0.012, 0.30, 0.10), GOLD_L, r=(0, t, 0))
    k.box((-0.20, 0, 1.10), (0.24, 0.52, 0.10), GOLD, r=(0, -8, 0), bevel=0.02)
    k.box((-0.33, 0, 0.98), (0.10, 0.52, 0.19), GOLD, r=(0, 6, 0), bevel=0.02)
    tilt = tr((0.0, 0, 1.07), (0, -25, 0))
    move(k, n0, tilt)
    k.box((0.50, 0, 0.165), (0.20, 0.52, 0.09), GOLD, r=(0, 6, 0), bevel=0.02)  # the last link, flopped on the plinth
    k.box((0.50, 0, 0.212), (0.10, 0.30, 0.012), GOLD_L, r=(0, 6, 0))
    for s in (1, -1):  # the props behind
        top = tilt @ tr((-0.30, s * 0.36, 0.45)).translation
        k.tube([tuple(top), (-0.56, s * 0.42, 0.10)], 0.04, WOOD, seg=6, steps=0)
    # loose change
    for x, y, n in ((0.42, 0.55, 4), (0.47, -0.52, 2), (0.36, -0.63, 5)):
        for i in range(n):
            k.cyl((x + 0.012 * math.sin(i * 2.1), y + 0.012 * math.cos(i * 1.7), 0.14 + i * 0.03), 0.075, 0.075, 0.028,
                  GOLD if i % 2 else GOLD_L, seg=8)
    return 0.3


ITEMS = {
    "pocket_watch": dict(name="GOLD POCKET WATCH", carry="pocket", scrap=dict(luxury=3, metal=1), build=pocket_watch),
    "presentation_box": dict(name="PRESENTATION BOX", carry="pocket", scrap=dict(wood=2, luxury=2), build=presentation_box),
    "watch_winder": dict(name="WATCH WINDER", carry="hands", scrap=dict(electronic=3, luxury=3), build=watch_winder),
    "grandfather_clock": dict(name="GRANDFATHER CLOCK", carry="heave", scrap=dict(wood=6, luxury=2, metal=2),
                              build=grandfather_clock),
    "time_is_money": dict(name="TIME IS MONEY", carry="drag", scrap=dict(luxury=12, metal=6), build=time_is_money,
                          centrepiece=True),
}
