"""RICH SOUNDS, POOR DECISIONS: the posh hi-fi and home cinema shop."""
import math

from lib import rot, tr
from loot import CREAM, GOLD, GOLD_L, INK, METAL, METAL_L, RED, RUBBER, STEEL, WHITE, WOOD, WOOD_D
from mathutils import Vector

SHOP = dict(name="RICH SOUNDS, POOR DECISIONS", tier="high")

WALNUT, CHARCOAL, CONE, AMBER, GLASS = "#7a4a2a", "#3d3d47", "#34343c", "#ffab4a", "#bfe9f5"


def cable(k, pts, plug_at, yaw=0, rad=0.009):
    """A trailing rubber cable with a plug: the sign of electronics."""
    k.tube(pts, rad, RUBBER, seg=5, steps=3)
    x, y, z = plug_at
    k.box((x, y, z), (rad * 5.5, rad * 4, rad * 3), RUBBER, r=(0, 0, yaw), bevel=0.004)
    a = math.radians(yaw)
    for s in (1, -1):
        px, py = x - rad * 4 * math.cos(a) + s * rad * 1.1 * math.sin(a), y - rad * 4 * math.sin(a) - s * rad * 1.1 * math.cos(a)
        k.cyl((px, py, z), rad * 0.45, rad * 0.45, rad * 3.4, METAL_L, r=(0, 90, yaw), seg=4)


def remote_control(k):
    th = 20
    M = tr((0.0, 0, 0.068), (0, th, 0))

    def P(u, v, w):
        return tuple(M @ Vector((u, v, w)))

    k.box(P(0, 0, 0), (0.29, 0.092, 0.036), RUBBER, r=(0, th, 0), bevel=0.012)
    cols = (CREAM, CREAM, "#6fd08a", CREAM, "#5aa7e8", CREAM, "#ffd23c", CREAM)
    for row in range(8):  # far too many buttons
        for c in range(3):
            col = cols[(row * 3 + c * 5) % len(cols)]
            k.box(P(-0.125 + row * 0.024, (c - 1) * 0.027, 0.02), (0.015, 0.018, 0.008), col, r=(0, th, 0))
    k.cyl(P(0.105, 0, 0.022), 0.03, 0.027, 0.014, RED, r=(0, th, 0), seg=8)  # and the one that matters
    k.sphere(P(0.146, 0, 0.0), (0.012, 0.02, 0.012), "#8a1020", seg=6)  # the eye
    # its batteries have fallen out; it's propped on one
    k.cyl((-0.085, 0.0, 0.036), 0.036, 0.036, 0.13, "#3f9a5a", r=(90, 0, 0), seg=8)
    k.cyl((-0.085, -0.072, 0.036), 0.014, 0.014, 0.016, METAL_L, r=(90, 0, 0), seg=6)
    k.cyl((-0.085, 0.045, 0.036), 0.037, 0.037, 0.04, METAL_L, r=(90, 0, 0), seg=8)
    return 0.05


def acoustic_foam(k):
    tiles = [(0.0, 0.0, 0, CHARCOAL, RUBBER), (0.02, -0.03, 14, "#b8263c", "#9c1c30"), (-0.02, 0.02, -9, CHARCOAL, RUBBER)]
    S, n = 0.48, 4
    cell = S / n
    for i, (x, y, yaw, slab, peak) in enumerate(tiles):
        M = tr((x, y, i * 0.075), (0, 0, yaw))
        k.box(tuple(M @ Vector((0, 0, 0.018))), (S, S, 0.036), slab, r=(0, 0, yaw))
        for a in range(n):
            for b in range(n):
                if i < 2 and 0 < a < n - 1 and 0 < b < n - 1:
                    continue  # hidden under the tile above
                p = M @ Vector(((a - 1.5) * cell, (b - 1.5) * cell, 0.036 + 0.035))
                k.cyl(tuple(p), cell * 0.69, 0.012, 0.07, peak, r=(0, 0, yaw + 45), seg=4, smooth=False)
    k.sphere((-0.02 + 0.5 * cell, 0.02 - 0.5 * cell, 0.15 + 0.07), (0.04, 0.04, 0.052), CREAM, seg=8)  # egg-box foam: one egg
    return 0.08


def projector(k):
    body = "#e6e2d8"
    k.box((0, 0, 0.17), (0.38, 0.30, 0.22), body, bevel=0.03)
    k.box((0.185, 0, 0.17), (0.02, 0.26, 0.18), CHARCOAL, bevel=0.008)
    k.cyl((0.24, 0.045, 0.17), 0.095, 0.105, 0.12, STEEL, r=(0, 90, 0), seg=12)  # a big lens
    k.ring((0.30, 0.045, 0.17), 0.10, 0.012, GOLD, rot3=(0, 90, 0), n=12, seg=4)
    k.sphere((0.295, 0.045, 0.17), (0.035, 0.088, 0.088), "#d6f2ff", seg=10, glow=1.0)
    k.sphere((0.20, -0.095, 0.22), (0.012, 0.018, 0.018), "#7dff8a", seg=6, glow=1.0)  # the on light
    for i in range(3):
        k.box((0.197, -0.095, 0.16 - i * 0.03), (0.006, 0.05, 0.012), INK)
    for i in range(5):  # vents
        k.box((-0.10 + i * 0.045, 0.151, 0.17), (0.02, 0.008, 0.12), INK)
    for sx, h in ((0.14, 0.085), (-0.14, 0.06)):  # feet: the front ones wound right up
        for sy in (0.11, -0.11):
            k.cyl((sx, sy, h / 2), 0.022, 0.028, h, RUBBER, seg=6)
    # two film reels on top, because it's a CINEMA projector
    for x, z, R in ((0.10, 0.40, 0.11), (-0.11, 0.43, 0.135)):
        k.box((x * 0.75, 0, (0.28 + z) / 2), (0.035, 0.03, z - 0.26), STEEL, r=(0, x * 60, 0))
        for s in (1, -1):
            k.cyl((x, s * 0.026, z), R, R, 0.008, METAL_L, r=(90, 0, 0), seg=12)
        k.cyl((x, 0, z), R * 0.72, R * 0.72, 0.044, INK, r=(90, 0, 0), seg=10)  # film
        k.cyl((x, 0, z), 0.022, 0.022, 0.075, GOLD, r=(90, 0, 0), seg=6)
    k.tube([(0.10, 0, 0.292), (0.0, 0, 0.30), (-0.11, 0, 0.297)], 0.012, INK, seg=4, steps=0)  # film between them
    for i, c in enumerate((RED, CREAM, CREAM)):
        k.cyl((-0.02 - i * 0.045, -0.10, 0.285), 0.014, 0.014, 0.012, c, seg=6)
    cable(k, [(-0.19, 0.03, 0.10), (-0.27, 0.07, 0.012), (-0.32, -0.02, 0.012), (-0.39, 0.03, 0.012)], (-0.41, 0.04, 0.016), yaw=-30)
    return 0.1


def gold_turntable(k):
    k.box((0, 0, 0.07), (0.40, 0.50, 0.09), GOLD, bevel=0.015)
    for sx in (0.15, -0.15):
        for sy in (0.20, -0.20):
            k.cyl((sx, sy, 0.014), 0.035, 0.03, 0.028, RUBBER, seg=8)
    py = -0.05
    k.cyl((0, py, 0.123), 0.175, 0.175, 0.018, GOLD_L, seg=16)  # the platter
    k.cyl((0, py, 0.136), 0.165, 0.165, 0.008, INK, seg=16)  # a record
    k.cyl((0, py, 0.138), 0.11, 0.11, 0.008, "#2f2f38", seg=14)
    k.cyl((0, py, 0.141), 0.058, 0.058, 0.008, RED, seg=10)
    k.cyl((0, py, 0.15), 0.01, 0.01, 0.02, METAL_L, seg=6)
    # the tone arm
    ax, ay = -0.13, 0.195
    k.cyl((ax, ay, 0.135), 0.036, 0.036, 0.045, STEEL, seg=8)
    k.cyl((ax, ay, 0.17), 0.016, 0.016, 0.04, METAL_L, seg=6)
    k.tube([(ax - 0.05, ay + 0.03, 0.185), (ax, ay, 0.185), (0.055, 0.055, 0.175), (0.085, 0.03, 0.165)], 0.009, METAL_L, seg=5, steps=0)
    k.cyl((ax - 0.055, ay + 0.033, 0.185), 0.024, 0.024, 0.045, STEEL, r=(90, 0, -31), seg=8)  # counterweight
    k.box((0.095, 0.022, 0.158), (0.05, 0.03, 0.022), GOLD_L, r=(0, 0, -40))  # the head
    k.box((0.10, 0.016, 0.146), (0.012, 0.012, 0.012), INK, r=(0, 0, -40))
    # controls
    k.cyl((0.14, 0.195, 0.123), 0.03, 0.026, 0.02, GOLD_L, seg=8)
    k.box((0.14, 0.195, 0.135), (0.036, 0.008, 0.006), INK, r=(0, 0, 35))
    k.cyl((0.05, 0.205, 0.12), 0.016, 0.016, 0.014, RED, seg=6)
    k.sphere((-0.02, 0.21, 0.117), (0.012,) * 3, "#7dff8a", seg=6, glow=1.0)
    k.box((0.202, 0, 0.07), (0.008, 0.20, 0.03), GOLD_L)  # a blank gold plate
    cable(k, [(-0.19, -0.12, 0.05), (-0.26, -0.16, 0.012), (-0.31, -0.07, 0.012), (-0.37, -0.12, 0.012)], (-0.39, -0.125, 0.016), yaw=10, rad=0.008)
    return 0.06


def hifi_amp(k):
    k.box((0, 0, 0.14), (0.44, 0.74, 0.18), RUBBER, bevel=0.015)  # the chassis
    k.box((0.222, 0, 0.14), (0.02, 0.76, 0.20), GOLD, bevel=0.008)  # a gold face
    for sx in (0.15, -0.15):
        for sy in (0.29, -0.29):
            k.cyl((sx, sy, 0.025), 0.02, 0.04, 0.05, GOLD_L, seg=8)
    # the face: two meters, a volume knob, a row of switches
    for s in (1, -1):
        k.box((0.234, s * 0.20, 0.165), (0.01, 0.17, 0.09), INK, bevel=0.004)
        k.box((0.238, s * 0.20, 0.165), (0.01, 0.145, 0.066), "#ffe9a8", glow=1.0)
        k.box((0.245, s * 0.20 + s * 0.02, 0.16), (0.006, 0.008, 0.06), INK, r=(s * 38, 0, 0))  # needles, both in the red
        k.cyl((0.245, s * 0.33, 0.09), 0.022, 0.02, 0.022, GOLD_L, r=(0, 90, 0), seg=8)
    k.cyl((0.245, 0, 0.15), 0.065, 0.058, 0.04, GOLD_L, r=(0, 90, 0), seg=12)  # the volume
    k.box((0.268, 0.028, 0.178), (0.006, 0.012, 0.03), INK, r=(-45, 0, 0))
    for i in range(5):
        k.box((0.238, (i - 2) * 0.045, 0.068), (0.014, 0.02, 0.014), INK if i != 4 else RED)
    # glowing valves on top
    for i, y in enumerate((-0.27, -0.09, 0.09, 0.27)):
        h = 0.17 if i != 2 else 0.12  # one's a cheap replacement
        k.cyl((0.09, y, 0.245), 0.05, 0.045, 0.035, GOLD, seg=8)
        k.cyl((0.09, y, 0.26 + h / 2), 0.038, 0.038, h, AMBER, seg=8, glow=1.0)
        k.sphere((0.09, y, 0.26 + h), (0.038, 0.038, 0.03), AMBER, seg=8, glow=1.0)
        k.cyl((0.09, y, 0.26 + h * 0.5), 0.041, 0.041, h * 0.3, STEEL, seg=8)  # the plate inside
        k.cyl((0.09, y, 0.26 + h + 0.032), 0.008, 0.004, 0.02, METAL_L, seg=5)
    # transformers behind
    for y, w, h in ((-0.21, 0.24, 0.17), (0.07, 0.16, 0.13), (0.26, 0.16, 0.13)):
        k.box((-0.10, y, 0.23 + h / 2), (0.18, w, h), CHARCOAL, bevel=0.015)
        k.box((-0.10, y, 0.23 + h + 0.008), (0.14, w * 0.75, 0.016), GOLD, bevel=0.004)
    cable(k, [(-0.21, 0.10, 0.10), (-0.32, 0.16, 0.014), (-0.38, 0.04, 0.014), (-0.47, 0.10, 0.014)], (-0.50, 0.11, 0.02), yaw=-20, rad=0.012)
    return 0.1


def driver(k, x, y, z, R, gold=True):
    """A speaker cone on a face looking +X."""
    k.cyl((x, y, z), R, R, 0.012, RUBBER, r=(0, 90, 0), seg=12)
    k.cyl((x + 0.004, y, z), R * 0.78, R * 0.78, 0.012, CHARCOAL, r=(0, 90, 0), seg=10)
    k.sphere((x + 0.008, y, z), (R * 0.2, R * 0.36, R * 0.36), STEEL, seg=8)
    if gold:
        k.ring((x + 0.006, y, z), R, R * 0.13, GOLD, rot3=(0, 90, 0), n=12, seg=4)


def premium_speaker(k):
    k.box((0, 0, 0.075), (0.42, 0.36, 0.03), INK, bevel=0.008)  # the plinth, on gold spikes
    for sx in (0.17, -0.17):
        for sy in (0.14, -0.14):
            k.cyl((sx, sy, 0.03), 0.004, 0.03, 0.06, GOLD, seg=6)
    k.box((0, 0, 0.62), (0.32, 0.25, 1.06), WALNUT, bevel=0.025)  # a tall slim walnut cabinet
    k.box((0, 0, 1.155), (0.33, 0.26, 0.02), WOOD_D, bevel=0.006)
    k.box((0.158, 0, 0.62), (0.012, 0.21, 1.0), WOOD, bevel=0.004)
    driver(k, 0.166, 0, 1.03, 0.045)
    driver(k, 0.166, 0, 0.87, 0.08)
    driver(k, 0.166, 0, 0.65, 0.092)
    driver(k, 0.166, 0, 0.43, 0.092)
    k.cyl((0.166, 0, 0.25), 0.04, 0.04, 0.012, INK, r=(0, 90, 0), seg=8)  # the port
    k.box((0.168, 0, 0.155), (0.008, 0.09, 0.03), GOLD_L)  # a gold badge
    # the price tag: it needs the room
    k.tube([(0.10, 0.125, 1.10), (0.11, 0.16, 1.07), (0.11, 0.145, 1.0)], 0.006, RED, seg=4, steps=2)
    k.box((0.11, 0.142, 0.72), (0.15, 0.012, 0.58), CREAM, r=(2, 0, 0))
    for i in range(7):
        k.box((0.11, 0.151, 0.94 - i * 0.068), (0.07, 0.008, 0.04), INK if i else RED, r=(2, 0, 0))
    # two leads at the back
    for s, c in ((1, RED), (-1, RUBBER)):
        k.cyl((-0.165, s * 0.04, 0.22), 0.018, 0.018, 0.03, GOLD, r=(0, 90, 0), seg=6)
        k.tube([(-0.17, s * 0.04, 0.22), (-0.24, s * 0.05, 0.10), (-0.30, s * 0.10, 0.012), (-0.42, s * 0.04 + 0.05, 0.012)], 0.01, c, seg=5, steps=3)
    return 0.2


def neighbour_remover(k):
    # feet, buckling under it
    for sx, sy, lean in ((0.30, 0.50, 16), (0.30, -0.50, -22), (-0.30, 0.50, 12), (-0.30, -0.50, -14)):
        k.sphere((sx * 1.08, sy * 1.06, 0.075), (0.17, 0.17, 0.085), RUBBER, r=(lean, lean * 0.5, 0), seg=10)
        k.cyl((sx, sy, 0.14), 0.09, 0.11, 0.08, RUBBER, r=(lean * 0.6, 0, 0), seg=8)
    k.box((0, 0, 1.10), (0.80, 1.24, 1.90), WOOD, bevel=0.04)  # the cabinet
    k.box((0, 0, 2.06), (0.84, 1.28, 0.05), WOOD_D, bevel=0.012)
    k.box((0, 0, 0.17), (0.84, 1.28, 0.06), WOOD_D, bevel=0.012)
    k.box((0.40, 0, 1.11), (0.03, 1.10, 1.76), RUBBER, bevel=0.01)  # the baffle
    fx = 0.418
    # one enormous cone
    cz, R = 0.92, 0.50
    k.cyl((fx, 0, cz), R, R, 0.02, CONE, r=(0, 90, 0), seg=20)
    k.ring((fx + 0.012, 0, cz), R - 0.03, 0.055, RUBBER, rot3=(0, 90, 0), n=20, seg=6)
    k.cyl((fx + 0.008, 0, cz), R * 0.62, R * 0.62, 0.02, CHARCOAL, r=(0, 90, 0), seg=16)
    k.cyl((fx + 0.014, 0, cz), R * 0.44, R * 0.44, 0.02, CONE, r=(0, 90, 0), seg=14)
    k.sphere((fx + 0.02, 0, cz), (0.09, 0.19, 0.19), STEEL, seg=12)
    for i in range(8):
        a = (i + 0.5) * math.tau / 8
        k.sphere((fx + 0.004, (R + 0.045) * math.cos(a), cz + (R + 0.045) * math.sin(a)), (0.012, 0.022, 0.022), GOLD, seg=6)
    # the top: a tweeter, three knobs (all the way up), a light
    k.cyl((fx, -0.33, 1.74), 0.13, 0.13, 0.02, CONE, r=(0, 90, 0), seg=12)
    k.ring((fx + 0.01, -0.33, 1.74), 0.13, 0.018, GOLD, rot3=(0, 90, 0), n=12, seg=4)
    k.sphere((fx + 0.012, -0.33, 1.74), (0.035, 0.055, 0.055), STEEL, seg=8)
    for i in range(3):
        y = 0.02 + i * 0.16
        k.cyl((fx + 0.02, y, 1.76), 0.055, 0.048, 0.05, GOLD_L, r=(0, 90, 0), seg=10)
        k.box((fx + 0.048, y - 0.022, 1.782), (0.006, 0.014, 0.04), INK, r=(-45, 0, 0))
    k.sphere((fx + 0.008, 0.45, 1.86), (0.02, 0.035, 0.035), "#ff5a3c", seg=8, glow=1.0)
    for s in (1, -1):  # carry handles: optimistic
        k.tube([(0.12, s * 0.62, 1.30), (0.12, s * 0.70, 1.26), (-0.12, s * 0.70, 1.26), (-0.12, s * 0.62, 1.30)], 0.022, METAL, seg=6, steps=0)
    # next door's window, still in the grille
    R3 = (14, 24, 18)
    M = tr((0.62, 0.16, 1.02), R3)

    def W(loc, size, col, spin=0.0, **kw):
        e = (M.to_3x3() @ rot(spin, 0, 0).to_3x3()).to_euler()
        k.box(tuple(M @ Vector(loc)), size, col, r=tuple(math.degrees(v) for v in e), **kw)

    w, h, t = 0.62, 0.78, 0.06
    W((0, 0, 0), (0.014, w, h), GLASS)
    for s in (1, -1):
        W((0, s * w / 2, 0), (t, t, h + t), WHITE, bevel=0.008)
        W((0, 0, s * h / 2), (t, w + t, t), WHITE, bevel=0.008)
    W((0, 0, 0), (t * 0.7, t * 0.6, h), WHITE)
    W((0, 0, 0), (t * 0.7, w, t * 0.6), WHITE)
    for y, z, ln, sp in ((0.15, 0.20, 0.30, 35), (0.20, 0.12, 0.18, -50), (0.10, 0.27, 0.16, -20),
                         (-0.15, -0.18, 0.28, 60), (-0.20, -0.24, 0.14, -10)):  # cracks
        W((0.009, y, z), (0.008, 0.014, ln), INK, spin=sp)
        W((-0.009, y, z), (0.008, 0.014, ln), INK, spin=sp)
    # the mains lead: it needs its own substation
    k.tube([(-0.40, 0.30, 0.40), (-0.55, 0.36, 0.03), (-0.72, 0.10, 0.03), (-0.92, 0.26, 0.03)], 0.028, RUBBER, seg=6, steps=3)
    k.box((-0.98, 0.28, 0.045), (0.16, 0.12, 0.09), RUBBER, r=(0, 0, -20), bevel=0.012)
    for s in (1, -1):
        k.cyl((-1.09, 0.32 + s * 0.03, 0.045), 0.012, 0.012, 0.09, METAL_L, r=(0, 90, -20), seg=5)
    return 0.3


ITEMS = {
    "remote_control": dict(name="REMOTE CONTROL", carry="pocket", scrap=dict(electronic=4), build=remote_control),
    "acoustic_foam": dict(name="ACOUSTIC FOAM", carry="hands", scrap=dict(rubber=6), build=acoustic_foam),
    "projector": dict(name="PROJECTOR", carry="hands", scrap=dict(electronic=6), build=projector),
    "gold_turntable": dict(name="GOLD TURNTABLE", carry="hands", scrap=dict(luxury=3, metal=2, electronic=1), build=gold_turntable),
    "hifi_amp": dict(name="VALVE AMPLIFIER", carry="heave", scrap=dict(electronic=7, luxury=3), build=hifi_amp),
    "premium_speaker": dict(name="PREMIUM SPEAKER", carry="heave", scrap=dict(wood=6, electronic=4), build=premium_speaker),
    "neighbour_remover": dict(name="THE NEIGHBOUR REMOVER 9000", carry="drag", scrap=dict(electronic=8, wood=6, rubber=4),
                              build=neighbour_remover, centrepiece=True),
}
