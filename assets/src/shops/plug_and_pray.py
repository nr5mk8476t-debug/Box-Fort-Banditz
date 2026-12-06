"""PLUG & PRAY REPAIRS (low): things with plugs on, most of which once worked."""
import math

from lib import Kit, tr  # noqa: F401
from loot import CREAM, INK, METAL, METAL_L, RED, RUBBER, STEEL, WOOD, WOOD_D
from mathutils import Vector

SHOP = dict(name="PLUG & PRAY REPAIRS", tier="low")

BEIGE, BEIGE_D, KEY = "#d8cfb4", "#b9ae90", "#f2ecd8"
PCB, PCB_D, TRACE = "#2f9e5a", "#237a45", "#e3c45a"
AMBER, GREEN_ON = "#ffc04a", "#8fe08a"
TAPE = "#e9dc9a"


def P(M, p):
    return tuple(M @ Vector(p))


def deg(M):
    return tuple(math.degrees(a) for a in M.to_euler())


def B(k, M, loc, size, col, r=(0, 0, 0), **kw):
    """A box placed in M's frame."""
    T = M @ tr(loc, r)
    return k.box(tuple(T.to_translation()), size, col, r=deg(T), **kw)


def C(k, M, loc, r1, r2, depth, col, r=(0, 0, 0), **kw):
    """A cylinder placed in M's frame."""
    T = M @ tr(loc, r)
    return k.cyl(tuple(T.to_translation()), r1, r2, depth, col, r=deg(T), **kw)


def radio(k):
    D, W, H = 0.15, 0.44, 0.25
    z0 = 0.02
    k.box((0, 0, z0 + H / 2), (D, W, H), WOOD, bevel=0.022)
    fx = D / 2
    k.box((fx, 0, z0 + H / 2), (0.012, W - 0.05, H - 0.05), CREAM, bevel=0.004)  # the front panel
    k.box((fx + 0.004, -0.085, z0 + 0.105), (0.012, 0.18, 0.13), INK)  # the speaker
    for i in range(5):
        k.box((fx + 0.011, -0.085, z0 + 0.055 + i * 0.025), (0.008, 0.19, 0.011), WOOD_D)
    k.box((fx + 0.006, -0.085, z0 + 0.20), (0.01, 0.18, 0.026), AMBER, glow=1.0)  # the tuning strip
    k.box((fx + 0.012, -0.045, z0 + 0.20), (0.008, 0.008, 0.034), RED)  # ...and its needle
    k.cyl((fx + 0.012, 0.115, z0 + 0.135), 0.075, 0.07, 0.03, INK, r=(0, 90, 0), seg=12)  # the big dial
    k.cyl((fx + 0.03, 0.115, z0 + 0.135), 0.05, 0.05, 0.008, METAL_L, r=(0, 90, 0), seg=12)
    k.box((fx + 0.036, 0.135, z0 + 0.16), (0.006, 0.014, 0.075), RED, r=(-38, 0, 0))
    for y in (0.07, 0.16):  # two little knobs
        k.cyl((fx + 0.012, y, z0 + 0.04), 0.017, 0.015, 0.024, INK, r=(0, 90, 0), seg=7)
    for sy in (0.17, -0.17):  # feet
        for sx in (0.04, -0.04):
            k.cyl((sx, sy, 0.012), 0.016, 0.02, 0.024, RUBBER, seg=6)
    k.tube([(0, -0.12, z0 + H - 0.005), (0, -0.11, z0 + H + 0.05), (0, 0.11, z0 + H + 0.05), (0, 0.12, z0 + H - 0.005)],
           0.012, STEEL, seg=6, steps=0)  # the handle
    # the aerial: straightened by hand, several times
    pts = [(-0.045, -0.18, z0 + H - 0.01), (-0.045, -0.18, z0 + H + 0.13), (-0.03, -0.12, z0 + H + 0.20),
           (-0.05, -0.20, z0 + H + 0.28), (-0.035, -0.15, z0 + H + 0.37)]
    k.tube(pts, [0.009, 0.009, 0.008, 0.007, 0.006], METAL_L, seg=5, steps=0)
    k.sphere(pts[-1], (0.018,) * 3, METAL_L, seg=6)
    k.cyl((-0.045, -0.18, z0 + H + 0.006), 0.02, 0.016, 0.02, STEEL, seg=6)
    return 0.09


def keyboard(k):
    D, W = 0.18, 0.46
    M = tr((0, 0, 0.03), (0, 5, 0))  # tipped towards the typist
    B(k, M, (0, 0, 0), (D, W, 0.036), BEIGE, bevel=0.008)
    B(k, M, (0.008, 0, 0.016), (D - 0.045, W - 0.04, 0.008), BEIGE_D)  # the well the keys sit in
    for s in (1, -1):
        B(k, M, (-0.07, s * 0.19, -0.026), (0.03, 0.05, 0.03), BEIGE_D)  # flip-out feet
    gone = {(0, 3), (1, 7), (2, 1), (2, 10), (3, 5)}
    pitch = 0.0335
    for row in range(4):
        for col in range(12):
            if (row, col) in gone:
                continue
            c = RED if (row, col) == (0, 0) else BEIGE_D if col in (0, 11) else KEY
            B(k, M, (-0.05 + row * 0.03, (col - 5.5) * pitch + row * 0.004, 0.026), (0.024, 0.027, 0.014), c)
    B(k, M, (0.07, -0.01, 0.026), (0.024, 0.19, 0.014), KEY)  # the space bar
    for y in (-0.17, -0.135, 0.12, 0.155, 0.19):
        B(k, M, (0.07, y, 0.026), (0.024, 0.027, 0.014), BEIGE_D)
    # one key on its way out, on its spring
    sp = [P(M, (-0.02 + 0.006 * math.cos(i * 1.8), 0.066 + 0.006 * math.sin(i * 1.8), 0.02 + i * 0.006)) for i in range(9)]
    k.tube(sp, 0.004, METAL, seg=4, steps=0)
    B(k, M, (-0.02, 0.066, 0.078), (0.024, 0.027, 0.014), KEY, r=(12, -14, 20))
    k.box((0.13, 0.13, 0.008), (0.024, 0.027, 0.014), KEY, r=(0, 4, 35))  # and two that made it
    k.box((0.15, -0.09, 0.008), (0.024, 0.027, 0.014), KEY, r=(0, 0, -20))
    # the curly cable
    a, b = Vector((-0.085, 0.10, 0.03)), Vector((-0.22, 0.0, 0.024))
    ax = (b - a).normalized()
    side = ax.cross(Vector((0, 0, 1))).normalized()
    pts = [tuple(P(M, (-0.085, 0.14, 0.0)))]
    n = 30
    for i in range(n + 1):
        t = i / n
        c = a + (b - a) * t
        ang = i * math.tau / 5
        pts.append(tuple(c + side * 0.018 * math.cos(ang) + Vector((0, 0, 1)) * 0.018 * math.sin(ang)))
    pts.append((-0.24, -0.04, 0.012))
    k.tube(pts, 0.006, RUBBER, seg=4, steps=0)
    k.cyl((-0.245, -0.06, 0.014), 0.014, 0.014, 0.04, BEIGE_D, r=(90, 0, 12), seg=6)  # the round plug
    k.cyl((-0.25, -0.088, 0.014), 0.011, 0.011, 0.02, METAL_L, r=(90, 0, 12), seg=6)
    return 0.04


def circuit_board(k):
    z = 0.016
    k.box((0, 0, 0.01), (0.20, 0.27, 0.012), PCB)
    for i in range(5):  # the gold fingers
        k.box((0.092, -0.056 + i * 0.028, z), (0.022, 0.016, 0.003), TRACE)
    # traces
    for loc, size in (((0.02, -0.035, z), (0.10, 0.008, 0.003)), ((-0.03, -0.075, z), (0.008, 0.085, 0.003)),
                      ((0.0, 0.035, z), (0.008, 0.12, 0.003))):
        k.box(loc, size, PCB_D)
    # the big chip, and its legs
    k.box((0.03, -0.075, z + 0.008), (0.07, 0.07, 0.018), INK)
    for s in (1, -1):
        k.box((0.03, -0.075 + s * 0.04, z + 0.003), (0.058, 0.012, 0.006), METAL_L)
    k.cyl((0.05, -0.095, z + 0.018), 0.006, 0.006, 0.002, CREAM, seg=5)
    k.box((0.05, 0.045, z + 0.006), (0.03, 0.05, 0.014), INK)  # a small chip
    k.box((0.05, 0.045, z + 0.002), (0.042, 0.04, 0.005), METAL_L)
    # capacitors: one's bulged and leaning
    for (x, y), col, lean, h in (((-0.055, -0.095, ), "#3b6fd8", 0, 0.05), ((-0.07, -0.045), "#3b6fd8", 0, 0.04),
                                 ((-0.02, 0.01), "#e08a2a", 16, 0.045)):
        k.cyl((x, y, z + h / 2), 0.017, 0.017 if not lean else 0.021, h, col, r=(lean, lean / 2, 0), seg=6)
        k.cyl((x - lean * 0.0004, y - lean * 0.0008, z + h + 0.001), 0.013, 0.013, 0.004, METAL_L, r=(lean, lean / 2, 0), seg=6)
    for i, c in enumerate((RED, "#ffd23c", "#3b6fd8")):  # little resistors
        k.tube([(0.005 + i * 0.022, 0.085, z + 0.006), (0.005 + i * 0.022, 0.118, z + 0.006)], 0.007, c, seg=5, steps=0)
    k.sphere((0.075, 0.105, z + 0.004), (0.011, 0.011, 0.011), GREEN_ON, seg=6, glow=1.0)  # still on, somehow
    # the burnt patch
    k.sphere((-0.055, 0.085, z - 0.001), (0.05, 0.058, 0.006), "#2a211e", seg=6)
    k.sphere((-0.04, 0.05, z - 0.001), (0.025, 0.03, 0.005), "#4a3324", seg=6)
    k.box((-0.058, 0.09, z + 0.006), (0.036, 0.03, 0.012), INK, r=(8, -10, 25))  # what's left of a chip
    for i, (dx, dy, dz, r) in enumerate(((0, 0, 0.035, 0.014), (0.012, 0.006, 0.062, 0.018), (0.0, 0.016, 0.095, 0.022))):
        k.sphere((-0.058 + dx, 0.09 + dy, z + dz), (r, r, r * 0.9), "#8d8f96", seg=6)  # a wisp of smoke
    return 0.04


def _plug(k, M):
    """A fat three-pin plug at M: the cable comes in at -X, the pins point +X."""
    B(k, M, (0, 0, 0), (0.05, 0.06, 0.036), CREAM, bevel=0.006)
    B(k, M, (0.036, 0, 0.009), (0.03, 0.008, 0.012), METAL_L)
    for s in (1, -1):
        B(k, M, (0.034, s * 0.017, -0.008), (0.026, 0.012, 0.008), METAL_L)


def cable_coil(k):
    R, r = 0.085, 0.017
    for i, (dx, dy) in enumerate(((0, 0), (0.008, -0.006), (-0.006, 0.006))):
        k.ring((dx, dy, r + i * 0.03), R - i * 0.004, r, RUBBER if i != 1 else "#33333b", n=10, seg=5)
    for a in (115, 250):  # twist ties
        ar = math.radians(a)
        k.box((R * math.cos(ar), R * math.sin(ar), 0.047), (0.046, 0.016, 0.104), RED, r=(0, 0, a))
    # the two ends, each to a plug
    k.tube([(0.07, -0.05, 0.077), (0.105, -0.09, 0.07), (0.13, -0.10, 0.03), (0.15, -0.085, 0.02)], r * 0.8, RUBBER,
           seg=5, steps=0)
    _plug(k, tr((0.178, -0.07, 0.02), (0, 0, 28)))
    k.tube([(0.02, 0.085, 0.017), (0.07, 0.12, 0.016), (0.115, 0.105, 0.016), (0.135, 0.075, 0.02)], r * 0.8, RUBBER,
           seg=5, steps=0)
    _plug(k, tr((0.15, 0.05, 0.022), (90, 0, -58)))
    return 0.04


def _microwave(k, M, body, open_door=False):
    """One microwave in M's frame: the front faces +X, the base is at z = 0."""
    D, W, H = 0.50, 0.74, 0.40
    t = 0.03
    split = 0.16  # the door's edge / the control panel starts here
    for s in (1, -1):
        for sx in (0.19, -0.19):
            C(k, M, (sx, s * 0.3, 0.015), 0.03, 0.035, 0.03, RUBBER, seg=6)
    z0 = 0.03
    if open_door:  # a real cavity
        B(k, M, (0, 0, z0 + t / 2), (D, W, t), body)
        B(k, M, (0, 0, z0 + H - t / 2), (D, W, t), body)
        B(k, M, (-D / 2 + t / 2, 0, z0 + H / 2), (t, W, H), body)
        B(k, M, (0, -W / 2 + t / 2, z0 + H / 2), (D, t, H), body)
        B(k, M, (0, (split + W / 2) / 2, z0 + H / 2), (D, W / 2 - split, H), body)
        B(k, M, (-D / 2 + t + 0.004, -0.10, z0 + H / 2), (0.008, 0.50, H - 2 * t), "#3a3d45")  # dark inside
        B(k, M, (0.0, -0.10, z0 + t + 0.003), (D - 0.06, 0.50, 0.006), "#3a3d45")
        B(k, M, (-D / 2 + t + 0.012, -0.10, z0 + H - t - 0.05), (0.01, 0.12, 0.05), "#ffe27a", glow=1.0)  # the lamp
        C(k, M, (0.02, -0.10, z0 + t + 0.016), 0.17, 0.17, 0.012, METAL_L, seg=10)  # the plate
        # a fork, of course
        F = M @ tr((0.05, -0.10, z0 + t + 0.03), (0, -30, 35))
        B(k, F, (0.0, 0, 0), (0.17, 0.02, 0.012), METAL_L)
        B(k, F, (0.10, 0, 0), (0.05, 0.055, 0.012), METAL_L)
        for y in (-0.022, 0.0, 0.022):
            B(k, F, (0.15, y, 0), (0.07, 0.011, 0.01), METAL_L)
        for p, r in (((0.2, 0.03, 0.03), 0.022), ((0.17, -0.05, 0.05), 0.016), ((0.23, -0.02, -0.01), 0.013)):
            k.sphere(P(F, p), (r,) * 3, "#fff27a", seg=5, glow=1.0)  # sparks
        Dm = M @ tr((D / 2, -W / 2 + 0.01, z0 + H / 2), (-7, 0, -112))  # the door, hanging open
    else:
        B(k, M, (0, 0, z0 + H / 2), (D, W, H), body, bevel=0.018)
        Dm = M @ tr((D / 2, -W / 2 + 0.01, z0 + H / 2), (0, 0, 0))
    dw = split + W / 2 - 0.02
    B(k, Dm, (0.014, dw / 2, 0), (0.028, dw, H - 0.03), STEEL, bevel=0.006)
    B(k, Dm, (0.03, dw / 2, 0), (0.008, dw - 0.11, H - 0.14), INK)  # the window
    B(k, Dm, (0.034, dw / 2 + 0.05, 0.03), (0.006, dw - 0.34, 0.03), "#4a5560", r=(35, 0, 0))  # a glint
    B(k, Dm, (0.04, dw - 0.03, 0), (0.03, 0.022, H - 0.12), METAL_L, bevel=0.005)  # the handle
    if open_door:
        B(k, Dm, (-0.004, dw / 2, 0), (0.008, dw - 0.11, H - 0.14), INK)
    # the controls
    py = (split + W / 2) / 2 + 0.005
    fx = D / 2
    B(k, M, (fx + 0.004, py, z0 + H / 2), (0.01, W / 2 - split - 0.03, H - 0.04), INK)
    B(k, M, (fx + 0.008, py, z0 + H - 0.075), (0.01, 0.15, 0.055), GREEN_ON, glow=1.0)  # the clock
    for r_ in range(3):
        for c_ in range(3):
            B(k, M, (fx + 0.012, py + (c_ - 1) * 0.05, z0 + 0.25 - r_ * 0.042), (0.012, 0.036, 0.028),
              RED if (r_, c_) == (2, 2) else CREAM)
    C(k, M, (fx + 0.018, py, z0 + 0.075), 0.045, 0.04, 0.03, METAL_L, r=(0, 90, 0), seg=8)  # the dial
    B(k, M, (fx + 0.036, py, z0 + 0.09), (0.006, 0.012, 0.05), INK)
    for i in range(4):  # vents down the side
        B(k, M, (-0.12 + i * 0.05, W / 2 + 0.002, z0 + H - 0.10), (0.022, 0.006, 0.10), INK)


def smart_home_system(k):
    step = 0.43
    M0 = tr((0, 0, 0), (0, 0, 0))
    M1 = tr((0.02, 0.06, step), (0, 0, 13))
    M2 = tr((-0.03, -0.05, 2 * step + 0.012), (0, -4, -9))
    _microwave(k, M0, METAL)
    _microwave(k, M1, "#e6dfc8")
    _microwave(k, M2, METAL_L, open_door=True)
    k.box((0.17, 0.2, 2 * step + 0.02), (0.12, 0.2, 0.05), WOOD, r=(0, 0, 30), bevel=0.006)  # a wedge to level it. Nearly.
    # tape. Lots of tape.
    k.box((0.262, -0.12, step + 0.02), (0.012, 0.11, 0.42), TAPE, r=(14, 0, 4))
    k.box((0.262, 0.03, step + 0.02), (0.012, 0.11, 0.40), TAPE, r=(-20, 0, 6))
    k.box((0.235, -0.16, 2 * step + 0.02), (0.012, 0.10, 0.36), TAPE, r=(-10, 4, -3))
    for s in (1, -1):
        k.box((0.0, s * 0.385 + 0.025, step + 0.03), (0.11, 0.05, 0.40), TAPE, r=(0, 18 * s, 6))
        k.box((-0.02, s * 0.385 - 0.01, 2 * step + 0.03), (0.11, 0.07, 0.40), TAPE, r=(0, -15 * s, 0))
    # all the way round the middle, twice
    for z, tilt in ((step + 0.20, 4), (step + 0.27, -5)):
        B(k, M1, (0, 0, z - step), (0.52, 0.76, 0.06), TAPE, r=(tilt, tilt / 2, 0))
    # the aerial: a coat hanger
    top = 3 * step + 0.012
    Hm = tr((-0.08, 0.10, top + 0.02), (0, 0, 25))
    tri = [P(Hm, p) for p in ((0, -0.30, 0.10), (0, 0.30, 0.10), (0, 0.0, 0.34))]
    k.tube(tri, 0.014, METAL_L, seg=5, steps=0, closed=True)
    k.tube([P(Hm, p) for p in ((0, 0, 0.34), (0, 0, 0.42), (0, 0.04, 0.47), (0, 0.09, 0.45), (0, 0.10, 0.41))], 0.014,
           METAL_L, seg=5, steps=0)
    k.tube([P(Hm, (0, 0, 0.10)), P(Hm, (0, 0, -0.03))], 0.016, STEEL, seg=5, steps=0)  # its stalk
    B(k, Hm, (0, 0, -0.012), (0.20, 0.09, 0.02), TAPE, r=(0, 0, 40))
    B(k, Hm, (0, 0, -0.008), (0.20, 0.09, 0.02), TAPE, r=(0, 0, -45))
    k.sphere(P(Hm, (0, 0.10, 0.40)), (0.035,) * 3, RED, seg=6, glow=1.0)  # the "smart" light
    # the cable, to nowhere
    k.tube([(-0.25, 0.2, 0.12), (-0.36, 0.24, 0.03), (-0.42, 0.10, 0.02), (-0.36, -0.02, 0.02), (-0.44, -0.14, 0.02)], 0.018,
           RUBBER, seg=6, steps=3)
    k.box((-0.46, -0.17, 0.03), (0.09, 0.07, 0.05), RUBBER, r=(0, 0, 60), bevel=0.008)
    return 0.3


ITEMS = {
    "radio": dict(name="WIRELESS RADIO", carry="hands", scrap=dict(electronic=3, wood=1), build=radio),
    "keyboard": dict(name="KEYBOARD", carry="hands", scrap=dict(electronic=4), build=keyboard),
    "circuit_board": dict(name="CIRCUIT BOARD", carry="pocket", scrap=dict(electronic=2), build=circuit_board),
    "cable_coil": dict(name="CABLE COIL", carry="pocket", scrap=dict(electronic=1, rubber=1), build=cable_coil),
    "smart_home_system": dict(name="THE SMART HOME SYSTEM", carry="drag", scrap=dict(electronic=7, metal=5),
                              build=smart_home_system, centrepiece=True),
}
