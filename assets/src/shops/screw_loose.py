"""SCREW LOOSE HARDWARE (low): timber, tools, a hose and one ladder too many."""
import math

from lib import Kit, tr  # noqa: F401
from loot import CREAM, INK, METAL, METAL_L, RED, RUBBER, STEEL, WOOD, WOOD_D
from mathutils import Vector

SHOP = dict(name="SCREW LOOSE HARDWARE", tier="low")

PINE, PINE_L, OAK = "#c39a62", "#d9b67e", "#a4703f"
BRASS = "#b8862b"
STRING = "#eadfb4"


def P(M, p):
    return tuple(M @ Vector(p))


def timber_offcuts(k):
    # (x centre, y centre, z centre, length, width, thickness, colour, yaw)
    planks = [
        (0.00, -0.10, 0.02, 0.56, 0.09, 0.04, WOOD, 0),
        (0.03, 0.00, 0.02, 0.44, 0.10, 0.04, PINE, 0),
        (-0.04, 0.105, 0.02, 0.50, 0.09, 0.04, WOOD_D, 0),
        (-0.02, -0.055, 0.058, 0.38, 0.11, 0.035, PINE_L, 3),
        (0.05, 0.065, 0.058, 0.52, 0.10, 0.035, OAK, -2),
        (0.0, 0.0, 0.095, 0.58, 0.085, 0.035, PINE, 9),  # the top one, askew
    ]
    for x, y, z, L, w, t, col, yaw in planks:
        k.box((x, y, z), (L, w, t), col, r=(0, 0, yaw), bevel=0.006)
    k.box((0.215, -0.055 + 0.011, 0.058), (0.05, 0.112, 0.037), RED, r=(0, 0, 3))  # a paint-dipped end
    k.cyl((0.13, 0.03, 0.114), 0.018, 0.018, 0.004, WOOD_D, seg=7)  # a knot
    k.cyl((-0.16, -0.035, 0.114), 0.011, 0.011, 0.004, WOOD_D, seg=6)
    for x in (-0.13, 0.12):  # string, round the lot
        k.tube([(x, -0.155, 0.006), (x, 0.16, 0.006), (x, 0.16, 0.078), (x, 0.06, 0.118), (x, -0.06, 0.118),
                (x, -0.155, 0.078)], 0.007, STRING, seg=5, steps=0, closed=True)
    for s in (1, -1):  # the bow
        k.ring((0.12 + s * 0.028, 0.0, 0.132), 0.024, 0.006, STRING, rot3=(70, 0, s * 20), n=7, seg=4)
    k.sphere((0.12, 0, 0.126), (0.012,) * 3, STRING, seg=6)
    # a bent nail, still in
    k.tube([(-0.22, 0.02, 0.11), (-0.22, 0.02, 0.15), (-0.20, 0.035, 0.165)], 0.006, STEEL, seg=5, steps=0)
    k.cyl((-0.195, 0.039, 0.169), 0.014, 0.014, 0.006, METAL_L, r=(30, 40, 0), seg=6)
    return 0.05


def toolbox(k):
    D, W, H = 0.24, 0.50, 0.17
    k.box((0, 0, H / 2), (D, W, H), RED, bevel=0.014)
    k.box((0, 0, H - 0.004), (D - 0.03, W - 0.03, 0.012), INK)  # the dark inside
    k.box((0, 0, 0.012), (D + 0.012, W + 0.012, 0.024), "#a81c2e", bevel=0.005)
    M = tr((-D / 2, 0, H + 0.004), (0, -24, 0))  # the lid, hinged at the back, ajar
    k.box(P(M, (D / 2, 0, 0.03)), (D + 0.012, W + 0.012, 0.06), RED, r=(0, -24, 0), bevel=0.014)
    k.box(P(M, (D / 2, 0, 0.004)), (D - 0.02, W - 0.03, 0.01), INK, r=(0, -24, 0))
    k.tube([P(M, (D / 2, -0.11, 0.058)), P(M, (D / 2, -0.10, 0.105)), P(M, (D / 2, 0.10, 0.105)), P(M, (D / 2, 0.11, 0.058))],
           0.013, STEEL, seg=6, steps=0)  # the handle
    k.tube([P(M, (D / 2, -0.06, 0.105)), P(M, (D / 2, 0.06, 0.105))], 0.018, RUBBER, seg=6, steps=0)
    for y in (-0.15, 0.15):  # latches, undone
        k.box((D / 2 + 0.008, y, 0.125), (0.012, 0.05, 0.045), METAL_L, bevel=0.003)
        k.box((D / 2 + 0.016, y, 0.105), (0.01, 0.034, 0.016), STEEL)
        k.cyl((-D / 2 - 0.004, y, H + 0.002), 0.012, 0.012, 0.07, STEEL, r=(90, 0, 0), seg=6)  # hinges
    # a spanner sticking out
    rs = (0, -32, 16)
    S = tr((0.0, 0.10, H - 0.02), rs)
    k.box(P(S, (0.14, 0, 0)), (0.28, 0.04, 0.016), METAL_L, r=rs, bevel=0.004)
    k.cyl(P(S, (0.29, 0, 0)), 0.05, 0.05, 0.018, METAL_L, r=rs, seg=8)
    for s in (1, -1):  # the jaw
        k.box(P(S, (0.345, s * 0.034, 0)), (0.06, 0.024, 0.018), METAL_L, r=rs, bevel=0.003)
    # ...and a screwdriver
    S2 = tr((0.02, -0.12, H - 0.01), (0, -30, -20))
    k.tube([P(S2, (0.0, 0, 0)), P(S2, (0.13, 0, 0))], 0.007, METAL_L, seg=5, steps=0)
    k.tube([P(S2, (0.12, 0, 0)), P(S2, (0.14, 0, 0)), P(S2, (0.20, 0, 0)), P(S2, (0.215, 0, 0))],
           [0.014, 0.022, 0.022, 0.012], "#f2b91c", seg=7, steps=0)
    return 0.07


def _hinge(k, M, open_deg=0):
    """Two leaves and a knuckle at M (the knuckle along local X); open_deg folds one leaf up."""
    rd = tuple(math.degrees(a) for a in M.to_euler())
    k.box(P(M, (0, -0.03, 0.005)), (0.085, 0.05, 0.01), METAL, r=rd)
    for x in (-0.024, 0.024):
        k.box(P(M, (x, -0.032, 0.0105)), (0.016, 0.016, 0.003), INK, r=rd)  # screw holes
    M2 = M @ tr((0, 0, 0.005), (open_deg, 0, 0))
    rd2 = tuple(math.degrees(a) for a in M2.to_euler())
    k.box(P(M2, (0, 0.03, 0)), (0.085, 0.05, 0.01), METAL_L, r=rd2)
    for x in (-0.024, 0.024):
        k.box(P(M2, (x, 0.032, 0.0055)), (0.016, 0.016, 0.003), INK, r=rd2)
    k.tube([P(M, (-0.048, 0, 0.008)), P(M, (0.048, 0, 0.008))], 0.011, BRASS, seg=5, steps=0)


def _screw(k, p, yaw, col=METAL_L):
    M = tr(p, (0, 0, yaw))
    k.tube([P(M, (0, 0, 0.011)), P(M, (0.06, 0, 0.007))], [0.009, 0.003], STEEL, seg=5, steps=0)
    k.cyl(P(M, (-0.003, 0, 0.016)), 0.017, 0.017, 0.008, col, r=(0, 90, yaw), seg=6)


def box_of_hinges(k):
    card, card_d = "#c8a06a", "#a98250"
    a, b, h, t = 0.09, 0.15, 0.09, 0.008
    rd = (0, 78, 0)
    M = tr((-0.085, 0, 0.049), rd)  # on its side, mouth to the front
    k.box(P(M, (0, 0, 0)), (a, b, t), card_d, r=rd)  # the base
    k.box(P(M, (a / 2, 0, h / 2)), (t, b, h), card, r=rd)
    k.box(P(M, (-a / 2, 0, h / 2)), (t, b, h), card, r=rd)
    for s in (1, -1):
        k.box(P(M, (0, s * b / 2, h / 2)), (a, t, h), card, r=rd)
    k.box(P(M, (0, 0, 0.01)), (a - 0.01, b - 0.01, 0.01), INK, r=rd)  # the dark inside
    k.box(P(M, (-a / 2 - 0.005, 0, h * 0.5)), (0.004, 0.09, 0.045), CREAM, r=rd)  # the label, on top
    k.box(P(M, (-a / 2 - 0.007, 0, h * 0.5)), (0.004, 0.06, 0.014), RED, r=rd)
    # the spill
    _hinge(k, tr((-0.02, 0.0, 0.018), (0, -14, 90)), 20)  # half out of the box
    _hinge(k, tr((0.075, -0.06, 0.0), (0, 0, 60)))
    _hinge(k, tr((0.09, 0.065, 0.0), (0, 0, 115)), 100)  # one standing open
    _hinge(k, tr((0.17, 0.0, 0.0), (0, 0, 80)), 8)
    for p, yaw, col in (((0.135, -0.115, 0), -40, METAL_L), ((0.02, 0.115, 0), 150, METAL_L), ((0.155, 0.10, 0), 60, METAL_L)):
        _screw(k, p, yaw, col)
    return 0.05


def power_drill(k):
    yel, yel_d = "#f2b91c", "#c98f12"
    k.box((-0.06, 0, 0.02), (0.12, 0.085, 0.04), RUBBER, bevel=0.01)  # a fat foot
    k.box((-0.06, 0, 0.095), (0.048, 0.055, 0.13), yel_d, r=(0, 10, 0), bevel=0.012)  # the grip
    k.box((-0.03, 0, 0.125), (0.02, 0.03, 0.04), RED, r=(0, 10, 0), bevel=0.005)  # the trigger
    k.cyl((-0.035, 0, 0.19), 0.05, 0.046, 0.14, yel, r=(0, 90, 0), seg=10)  # the body
    k.cyl((-0.112, 0, 0.19), 0.042, 0.05, 0.02, RUBBER, r=(0, 90, 0), seg=10)
    for i in range(3):  # vents
        k.box((-0.08 + i * 0.02, 0, 0.19), (0.008, 0.104, 0.03), INK)
    k.cyl((0.05, 0, 0.19), 0.046, 0.026, 0.035, RUBBER, r=(0, 90, 0), seg=10)  # the nose
    k.cyl((0.09, 0, 0.19), 0.026, 0.018, 0.05, METAL, r=(0, 90, 0), seg=8)  # the chuck
    k.tube([(0.11, 0, 0.19), (0.135, 0, 0.19), (0.155, 0.0, 0.222), (0.178, 0.0, 0.226), (0.20, 0.0, 0.222)],
           [0.011, 0.011, 0.011, 0.01, 0.003], METAL_L, seg=5, steps=0)  # the bit, with a kink in it
    k.tube([(-0.10, 0, 0.045), (-0.105, 0.03, 0.03), (-0.10, 0.07, 0.01), (-0.07, 0.09, 0.01), (-0.05, 0.085, 0.01)],
           0.008, RUBBER, seg=5, steps=2)  # the cable
    k.box((-0.03, 0.088, 0.014), (0.04, 0.03, 0.026), RUBBER, r=(0, 0, 10), bevel=0.004)
    for s in (1, -1):
        k.box((-0.002, 0.092 + s * 0.008, 0.014), (0.022, 0.005, 0.008), METAL_L, r=(0, 0, 10))
    return 0.06


def garden_hose(k):
    grn, grn_d = "#3fa34d", "#2f8440"
    for i, (R, dx, dy, c) in enumerate(((0.20, 0, 0, grn_d), (0.185, 0.012, -0.008, grn), (0.195, -0.01, 0.01, grn))):
        k.ring((dx, dy, 0.032 + i * 0.054), R, 0.032, c, n=14, seg=6)
    # one loop escaping, out to the nozzle
    a0 = math.radians(-50)
    top = (0.195 * math.cos(a0) - 0.01, 0.195 * math.sin(a0) + 0.01, 0.14)
    k.tube([top, (0.21, -0.22, 0.17), (0.33, -0.13, 0.20), (0.34, 0.02, 0.13), (0.27, 0.10, 0.045), (0.31, 0.19, 0.035)],
           0.03, grn, seg=6, steps=3)
    k.cyl((0.325, 0.222, 0.035), 0.034, 0.034, 0.04, BRASS, r=(90, 0, -24), seg=8)  # the brass nozzle
    k.cyl((0.345, 0.267, 0.035), 0.026, 0.014, 0.07, BRASS, r=(-90, 0, -24), seg=8)
    k.ring((0.336, 0.247, 0.035), 0.03, 0.008, "#d8a83c", rot3=(90, 0, -24), n=8, seg=4)
    # the tap end, and a drip
    a1 = math.radians(150)
    k.cyl((0.195 * math.cos(a1) - 0.03, 0.195 * math.sin(a1) + 0.03, 0.032), 0.036, 0.036, 0.05, METAL,
          r=(90, 0, 60), seg=8)
    k.sphere((0.345, 0.33, 0.006), (0.03, 0.04, 0.006), "#6fc4e8", seg=6)
    return 0.06


def handy_little_ladder(k):
    rng = k.rng
    L = 2.6
    yellow = "#f2c21c"
    # the bottom half: flat on the ground
    for s in (1, -1):
        k.box((0, s * 0.21, 0.04), (L, 0.05, 0.08), METAL, bevel=0.008)
        k.box((-L / 2 + 0.03, s * 0.21, 0.045), (0.12, 0.075, 0.10), RUBBER, bevel=0.012)  # rubber feet
    n = 9
    for i in range(n):  # wonky wooden rungs
        x = -1.08 + i * 0.26
        if i == 6:  # one snapped
            k.cyl((x, 0.12, 0.035), 0.022, 0.022, 0.16, WOOD, r=(90 + 14, 0, 8), seg=7)
            k.cyl((x + 0.03, -0.11, 0.03), 0.022, 0.022, 0.18, WOOD, r=(90 - 12, 0, -14), seg=7)
            continue
        col = (WOOD, PINE, OAK)[i % 3]
        if i == 2:  # one replaced with a plank
            k.box((x, 0, 0.05), (0.07, 0.44, 0.025), PINE_L, r=(0, 0, 7), bevel=0.004)
            continue
        k.cyl((x + rng.uniform(-0.02, 0.02), 0, 0.045), 0.022, 0.022, 0.40, col,
              r=(90 + rng.uniform(-5, 5), 0, rng.uniform(-8, 8)), seg=7)
    # the hinge
    hx, hz = L / 2 - 0.04, 0.115
    k.cyl((hx, 0, hz), 0.035, 0.035, 0.52, STEEL, r=(90, 0, 0), seg=8)
    for s in (1, -1):
        k.cyl((hx, s * 0.21, hz), 0.075, 0.075, 0.07, METAL_L, r=(90, 0, 0), seg=10)
        k.cyl((hx, s * 0.25, hz), 0.03, 0.03, 0.02, RED, r=(90, 0, 0), seg=6)
    # the top half: folded back over, jammed part-open
    ang = 9
    M = tr((hx, 0, hz), (0, ang, 0))
    L2 = 2.3
    for s in (1, -1):
        k.box(P(M, (-L2 / 2, s * 0.165, 0.0)), (L2, 0.045, 0.075), METAL_L, r=(0, ang, 0), bevel=0.008)
        k.box(P(M, (-L2 + 0.03, s * 0.165, 0.0)), (0.11, 0.07, 0.095), RUBBER, r=(0, ang, 0), bevel=0.012)
    for i in range(8):
        x = -0.30 - i * 0.26
        col = (PINE, WOOD, OAK)[i % 3]
        if i == 4:  # this one's a different size altogether
            k.cyl(P(M, (x, 0.03, 0)), 0.034, 0.034, 0.46, WOOD_D, r=(90 - 6, ang, 5), seg=7)
            continue
        k.cyl(P(M, (x + rng.uniform(-0.02, 0.02), 0, 0)), 0.02, 0.02, 0.32, col,
              r=(90 + rng.uniform(-6, 6), ang, rng.uniform(-9, 9)), seg=7)
    # a prop that holds it open: the stay bar
    k.tube([(0.55, 0.21, 0.07), P(M, (-0.55, 0.165, 0.0))], 0.014, STEEL, seg=5, steps=0)
    k.tube([(0.55, -0.21, 0.07), P(M, (-0.55, -0.165, 0.0))], 0.014, STEEL, seg=5, steps=0)
    # a warning sticker: "!"
    k.box((-0.55, -0.237, 0.04), (0.16, 0.006, 0.07), yellow)
    k.box((-0.535, -0.241, 0.04), (0.07, 0.006, 0.018), INK)
    k.box((-0.60, -0.241, 0.04), (0.02, 0.006, 0.018), INK)
    return 0.12


ITEMS = {
    "timber_offcuts": dict(name="TIMBER OFFCUTS", carry="hands", scrap=dict(wood=4), build=timber_offcuts),
    "toolbox": dict(name="TOOLBOX", carry="hands", scrap=dict(metal=4), build=toolbox),
    "box_of_hinges": dict(name="BOX OF HINGES", carry="pocket", scrap=dict(metal=2), build=box_of_hinges),
    "power_drill": dict(name="POWER DRILL", carry="pocket", scrap=dict(electronic=1, metal=1), build=power_drill),
    "garden_hose": dict(name="GARDEN HOSE", carry="hands", scrap=dict(rubber=4), build=garden_hose),
    "handy_little_ladder": dict(name="THE HANDY LITTLE LADDER", carry="drag", scrap=dict(metal=7, wood=4, rubber=1),
                                build=handy_little_ladder, centrepiece=True),
}
