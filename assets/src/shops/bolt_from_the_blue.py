"""BOLT FROM THE BLUE: scooters and their bits (mid tier). Items face +X; the origin is the centre of the base."""
import math

from lib import tr
from loot import CREAM, INK, METAL, METAL_L, RED, RUBBER, STEEL, WHITE, googly  # noqa: F401

SHOP = dict(name="BOLT FROM THE BLUE", tier="mid")

BLUE, BLUE_D, YELLOW, ORANGE, GREEN, COPPER = "#2f7fe0", "#2161b5", "#ffd23c", "#f2871c", "#58c84f", "#c8622a"
CHROME = "#d3dee4"


def move(k, n0, M):
    """Move every part added since n0 (a group: build it at the origin, then place it)."""
    for p in k.parts[n0:]:
        p[0].transform(M)


def wiring_loom(k):
    cols = (RED, YELLOW, BLUE, GREEN, WHITE)
    k.box((-0.125, 0, 0.022), (0.05, 0.105, 0.044), CREAM, bevel=0.006)  # the big multi-way connector
    for i in range(5):
        k.box((-0.151, (i - 2) * 0.019, 0.024), (0.006, 0.01, 0.018), INK)
    k.cyl((-0.01, 0, 0.026), 0.026, 0.026, 0.06, INK, r=(0, 90, 0), seg=8)  # a wrap of tape holds it together
    ends = [(0.15, -0.105, 0.012), (0.17, -0.045, 0.012), (0.10, 0.02, 0.15), (0.165, 0.05, 0.012), (0.13, 0.115, 0.012)]
    for i, col in enumerate(cols):
        y = (i - 2) * 0.019
        e = ends[i]
        mid = (0.07, e[1] * 0.45, 0.03 + (0.07 if i == 2 else 0.012 * (i % 2)))
        k.tube([(-0.10, y, 0.024), (-0.045, y * 0.5, 0.028), (0.03, y * 0.5, 0.028), mid, e], 0.008, col, seg=4, steps=2)
    # the far ends: three plugs, one sprung loop with a bare end, one ring terminal
    k.box((0.165, -0.115, 0.014), (0.045, 0.03, 0.026), INK, r=(0, 0, -35))
    k.box((0.19, -0.045, 0.014), (0.045, 0.032, 0.026), CREAM)
    k.box((0.215, -0.045, 0.014), (0.012, 0.014, 0.008), METAL_L)
    k.cyl((0.092, 0.022, 0.168), 0.006, 0.006, 0.03, COPPER, r=(0, -25, 0), seg=5)  # bare copper, waving about
    k.box((0.185, 0.055, 0.014), (0.045, 0.03, 0.026), YELLOW, r=(0, 0, 15))
    k.cyl((0.15, 0.135, 0.008), 0.02, 0.02, 0.008, METAL_L, seg=8)
    k.cyl((0.15, 0.135, 0.009), 0.009, 0.009, 0.01, INK, seg=6)
    return 0.04


def controller(k):
    k.box((0, 0, 0.008), (0.46, 0.20, 0.016), STEEL, bevel=0.004)  # the mounting plate
    for sx in (1, -1):
        k.cyl((sx * 0.205, 0, 0.012), 0.016, 0.016, 0.012, INK, seg=6)
    k.box((0, 0, 0.09), (0.36, 0.22, 0.15), METAL, bevel=0.012)
    for s in (1, -1):  # cooling fins down both sides
        for i in range(5):
            k.box((0, s * 0.122, 0.036 + i * 0.028), (0.33, 0.036, 0.011), METAL_L)
    k.box((0.182, 0, 0.09), (0.012, 0.20, 0.13), STEEL, bevel=0.004)  # the end plate
    for i in range(4):  # a row of sockets
        y = -0.072 + i * 0.048
        k.cyl((0.19, y, 0.068), 0.019, 0.019, 0.016, INK, r=(0, 90, 0), seg=8)
        if i != 1:
            k.box((0.199, y, 0.068), (0.006, 0.014, 0.006), "#f3bb22")
    k.sphere((0.186, 0.02, 0.092), (0.01, 0.07, 0.04), "#3a2c26", seg=6)  # a scorch mark over the socket that went bang
    # the warning light on top, and what it's warning about
    k.cyl((0.10, 0.045, 0.172), 0.036, 0.036, 0.016, STEEL, seg=10)
    k.dome((0.10, 0.045, 0.178), (0.03, 0.03, 0.036), RED, seg=10, glow=1.0)
    tz = 0.168
    k.poly([(-0.02, -0.085, tz), (-0.02, 0.085, tz), (-0.155, 0.0, tz)][::-1], YELLOW, thick=0.006)
    k.box((-0.075, 0, tz + 0.005), (0.055, 0.016, 0.006), INK)
    k.box((-0.123, 0, tz + 0.005), (0.016, 0.016, 0.006), INK)
    # a fat orange cable, plugged into the scorched socket
    k.cyl((0.212, -0.024, 0.068), 0.022, 0.022, 0.04, RUBBER, r=(0, 90, 0), seg=8)
    k.tube([(0.23, -0.024, 0.068), (0.30, -0.03, 0.05), (0.33, -0.10, 0.014), (0.25, -0.17, 0.014), (0.13, -0.19, 0.014)],
           0.013, ORANGE, seg=6, steps=3)
    for dy, dz in ((0.0, 0.0), (0.012, 0.01), (-0.012, 0.006)):  # the frayed end
        k.cyl((0.115, -0.19 + dy, 0.014 + dz), 0.004, 0.004, 0.035, COPPER, r=(0, 90 - dz * 900, dy * 1500), seg=4)
    return 0.07


def scooter_tyre(k):
    zc, R, r = 0.255, 0.125, 0.115
    k.ring((0, 0, zc), R, r, RUBBER, rot3=(90, 0, 0), n=16)
    for i in range(16):  # knobbly tread
        a = (i + 0.5) * math.tau / 16
        k.box(((R + r) * math.cos(a), 0.035 * (1 if i % 2 else -1), zc + (R + r) * math.sin(a)), (0.026, 0.07, 0.04),
              "#1f1f24", r=(0, -math.degrees(a), 0))
    for s in (1, -1):  # whitewalls
        k.ring((0, s * 0.097, zc), R + 0.012, 0.016, CREAM, rot3=(90, 0, 0), n=14, seg=4)
    # a puncture, fixed with a cross of sticking plaster
    a = math.radians(24)
    px, pz = (R + r + 0.016) * math.cos(a), zc + (R + r + 0.016) * math.sin(a)
    for t in (45, -45):
        k.box((px, 0, pz), (0.012, 0.15, 0.04), "#f2b59a", r=(t, -24, 0))
    # ...and the nail that did it, still in there
    a = math.radians(112)
    nx, nz = (R + r) * math.cos(a), zc + (R + r) * math.sin(a)
    k.cyl((nx * 1.08, 0.02, zc + (nz - zc) * 1.08), 0.008, 0.008, 0.08, METAL_L, r=(0, 90 - 112, 0), seg=5)
    k.cyl((nx * 1.19, 0.02, zc + (nz - zc) * 1.19), 0.024, 0.024, 0.01, METAL_L, r=(0, 90 - 112, 0), seg=6)
    return 0.12


def scooter_motor(k):
    k.box((0, 0, 0.045), (0.40, 0.26, 0.09), STEEL, bevel=0.015)  # the sump: it sits flat
    for sx in (1, -1):
        for sy in (1, -1):
            k.cyl((sx * 0.165, sy * 0.10, 0.095), 0.022, 0.022, 0.016, METAL_L, seg=6)
    k.cyl((0, 0, 0.26), 0.20, 0.20, 0.27, METAL, r=(90, 0, 0), seg=14, bevel=0.02)  # the crankcase
    k.cyl((0, 0.142, 0.26), 0.15, 0.13, 0.03, METAL_L, r=(-90, 0, 0), seg=12)  # a round side cover
    for i in range(6):
        a = i * math.tau / 6
        k.cyl((0.165 * math.cos(a), 0.14, 0.26 + 0.165 * math.sin(a)), 0.016, 0.016, 0.02, STEEL, r=(90, 0, 0), seg=6)
    k.cyl((0, 0.165, 0.26), 0.05, 0.05, 0.03, STEEL, r=(90, 0, 0), seg=8)
    # the other side: the flywheel cover with cooling slots, and the coil
    k.cyl((0, -0.145, 0.26), 0.17, 0.15, 0.04, STEEL, r=(90, 0, 0), seg=12)
    for i in range(6):
        k.box((0, -0.168, 0.26), (0.20, 0.008, 0.02), INK, r=(0, i * 30, 0))
    k.box((-0.15, -0.09, 0.44), (0.10, 0.08, 0.07), "#2b2b31", r=(0, 20, 0), bevel=0.01)
    k.ring((-0.15, -0.09, 0.44), 0.045, 0.014, COPPER, rot3=(90, 20, 0), n=8, seg=5)
    # the cylinder, leaning forward: a stack of fins
    n0 = len(k.parts)
    k.cyl((0, 0, 0.14), 0.085, 0.085, 0.30, METAL, seg=8)
    for i in range(6):
        k.box((0, 0, 0.10 + i * 0.04), (0.25, 0.25, 0.014), METAL_L, bevel=0.004)
    k.box((0, 0, 0.335), (0.21, 0.21, 0.05), STEEL, bevel=0.012)  # the head
    for dy in (-0.06, 0.0, 0.06):
        k.box((0, dy, 0.372), (0.19, 0.014, 0.03), METAL_L)
    k.cyl((0, 0, 0.405), 0.022, 0.018, 0.07, WHITE, seg=6)  # the spark plug
    k.cyl((0, 0, 0.445), 0.01, 0.01, 0.03, METAL_L, seg=5)
    k.tube([(0.10, 0, 0.20), (0.20, 0.0, 0.20), (0.26, 0.0, 0.12), (0.26, 0.0, 0.03)], [0.04, 0.04, 0.038, 0.045],
           "#8a4a2a", seg=8, steps=3)  # a rusty stub of exhaust
    cyl_M = tr((0.07, 0, 0.36), (0, 32, 0))
    move(k, n0, cyl_M)
    # the spark lead: off the plug and dangling
    top = cyl_M @ tr((0, 0, 0.46)).translation
    k.tube([(top.x - 0.02, 0.03, top.z + 0.06), (top.x + 0.10, 0.10, top.z + 0.03), (top.x + 0.20, 0.17, top.z - 0.22),
            (0.36, 0.20, 0.10), (0.34, 0.26, 0.022), (0.24, 0.30, 0.02)], 0.014, RED, seg=6, steps=3)
    k.tube([(top.x - 0.06, 0.01, top.z + 0.02), (top.x - 0.02, 0.03, top.z + 0.065)], [0.03, 0.022], RUBBER, seg=6, steps=0)  # its boot
    k.cyl((0.215, 0.305, 0.02), 0.018, 0.018, 0.05, RUBBER, r=(0, 90, -20), seg=6)
    # the carburettor, behind
    k.box((-0.20, 0, 0.47), (0.10, 0.10, 0.11), METAL_L, bevel=0.012)
    k.cyl((-0.275, 0, 0.47), 0.05, 0.062, 0.06, STEEL, r=(0, -90, 0), seg=8)
    k.cyl((-0.305, 0, 0.47), 0.045, 0.045, 0.006, INK, r=(0, 90, 0), seg=8)
    return 0.2


def body_panel(k):
    """A scooter's front panel, lying on its back like a turtle shell: the headlamp end at +X."""
    L, W, H = 0.55, 0.36, 0.26

    def bend(x, y, z):
        """Shape a half-ellipsoid into the panel: wide at the bottom end, tall at the headlamp, and dented."""
        t = x / L  # -1 .. 1
        y *= 1.0 - 0.28 * t
        z *= 1.0 + 0.30 * t
        d = 0.10 * math.exp(-(((x + 0.16) / 0.15) ** 2 + ((y - 0.24) / 0.13) ** 2))  # the dent
        return (x, y - d * 0.8, max(0.0, z - d * 0.6))

    for inner in (False, True):
        k.dome((0, 0, 0), (L, W, H), BLUE_D if inner else BLUE, cut=0.0, seg=12)
        me = k.parts[-1][0]
        f = 0.94 if inner else 1.0
        for v in me.vertices:
            v.co = bend(v.co.x * f, v.co.y * f, v.co.z * (f if v.co.z > 1e-4 else 1))
        if inner:
            me.flip_normals()
    # the chrome strip down the middle
    k.tube([bend(L * math.cos(a), 0, H * math.sin(a) + 0.01) for a in (math.radians(d) for d in (172, 150, 125, 100, 82))],
           0.018, CHROME, seg=6, steps=0)
    # the headlamp hole: a chrome ring and nothing in it
    hx, hz = bend(L * 0.52, 0, H * 0.86)[0], bend(L * 0.52, 0, H * 0.86)[2]
    k.cyl((hx, 0, hz - 0.01), 0.12, 0.12, 0.04, CHROME, r=(0, 22, 0), seg=14)
    k.cyl((hx + 0.004, 0, hz), 0.092, 0.092, 0.04, INK, r=(0, 22, 0), seg=12)
    k.tube([(hx, 0.02, hz), (hx + 0.04, 0.06, hz + 0.09), (hx + 0.11, 0.10, hz + 0.05)], 0.009, RED, seg=4, steps=2)  # a wire, left behind
    for s in (1, -1):  # indicators
        p = bend(0.08, s * 0.255, 0.18)
        k.sphere((p[0], p[1], p[2]), (0.05, 0.02, 0.032), ORANGE, r=(s * -50, 0, 0), seg=8)
        k.box((-0.30, s * 0.345, 0.02), (0.08, 0.06, 0.03), STEEL, bevel=0.006)  # mounting tabs
    # scratches in the dent, down to the metal
    for i, (dx, dz) in enumerate(((0.0, 0.0), (0.04, -0.03), (-0.035, 0.028))):
        p = bend(-0.16 + dx, 0.29 - dz * 0.5, 0.13 + dz)
        k.box((p[0], p[1] + 0.004, p[2] + 0.004), (0.11 - i * 0.02, 0.008, 0.014), METAL_L, r=(-50, 0, 14 - i * 11))
    return 0.12


def _wheel(k, x, R=0.10, r=0.065):
    zc = R + r
    k.ring((x, 0, zc), R, r, RUBBER, rot3=(90, 0, 0), n=14)
    k.cyl((x, 0, zc), R - 0.02, R - 0.02, 0.07, METAL_L, r=(90, 0, 0), seg=10)
    k.cyl((x, 0, zc), 0.03, 0.03, 0.10, STEEL, r=(90, 0, 0), seg=6)


def mid_life_crisis(k):
    n0 = len(k.parts)
    fx, rx = 0.44, -0.40
    _wheel(k, fx)
    _wheel(k, rx)
    k.box((0.02, 0, 0.19), (0.52, 0.27, 0.06), BLUE, bevel=0.02)  # the footboard
    k.box((0.02, 0, 0.222), (0.36, 0.20, 0.008), RUBBER)  # its rubber mat
    # the front: a leg shield, a mudguard, the steering column and the bars
    k.box((0.30, 0, 0.47), (0.07, 0.36, 0.56), BLUE, r=(0, -14, 0), bevel=0.03, smooth=True)
    k.dome((fx, 0, 0.17), (0.20, 0.10, 0.19), BLUE, cut=0.15, seg=10)
    k.tube([(fx, 0, 0.17), (0.34, 0, 0.60), (0.28, 0, 0.86)], 0.03, STEEL, seg=6, steps=0)
    k.cyl((0.27, 0, 0.87), 0.02, 0.02, 0.56, METAL_L, r=(90, 0, 0), seg=6)
    for s in (1, -1):
        k.cyl((0.27, s * 0.26, 0.87), 0.032, 0.032, 0.12, RUBBER, r=(90, 0, 0), seg=6)
        k.tube([(0.27, s * 0.16, 0.87), (0.25, s * 0.19, 0.98)], 0.008, STEEL, seg=4, steps=0)  # tiny mirrors
        k.cyl((0.25, s * 0.19, 1.0), 0.04, 0.04, 0.012, CHROME, r=(0, 80, 0), seg=8)
    k.sphere((0.33, 0, 0.80), (0.07, 0.085, 0.085), BLUE, seg=10)  # the headlamp
    k.cyl((0.385, 0, 0.80), 0.062, 0.062, 0.03, "#fff3b0", r=(0, 90, 0), seg=10, glow=1.0)
    # the back: the body over the engine, the seat, a tail lamp
    k.box((-0.33, 0, 0.36), (0.44, 0.30, 0.30), BLUE, bevel=0.07, smooth=True)
    k.box((-0.30, 0, 0.535), (0.36, 0.24, 0.07), "#5a3a22", bevel=0.03, smooth=True)
    k.box((-0.555, 0, 0.42), (0.02, 0.10, 0.06), RED, bevel=0.006, glow=1.0)
    k.box((-0.33, -0.153, 0.38), (0.26, 0.008, 0.035), YELLOW, r=(0, 0, 0))  # a go-faster flash
    k.box((-0.26, -0.153, 0.33), (0.16, 0.008, 0.03), YELLOW)
    k.cyl((-0.25, 0.10, 0.22), 0.07, 0.07, 0.10, STEEL, r=(90, 0, 0), seg=8)  # where the exhaust starts
    move(k, n0, tr((0.52, -0.16, 0), (4, 0, 0)))  # the scooter leans on its exhaust
    # THE EXHAUST: chrome, and much bigger than the scooter
    y0 = 0.30
    pts = [(0.30, y0 - 0.34, 0.24), (0.46, y0 - 0.10, 0.16), (0.44, y0, 0.11), (0.25, y0, 0.10), (-0.05, y0, 0.14),
           (-0.45, y0, 0.24), (-0.95, y0, 0.33), (-1.45, y0, 0.37), (-1.60, y0, 0.37)]
    rads = [0.045, 0.05, 0.055, 0.07, 0.12, 0.22, 0.31, 0.36, 0.34]
    k.tube(pts[:4], rads[:4], "#b98a4a", seg=8, steps=3)  # the header pipe, blued with heat
    k.tube(pts[3:], rads[3:], CHROME, seg=14, steps=0)
    k.ring((-1.60, y0, 0.37), 0.34, 0.035, METAL_L, rot3=(0, 90, 0), n=14, seg=6)  # the rolled lip
    k.cyl((-1.585, y0, 0.37), 0.33, 0.33, 0.02, INK, r=(0, 90, 0), seg=14)
    k.cyl((-1.60, y0, 0.37), 0.20, 0.20, 0.02, ORANGE, r=(0, 90, 0), seg=10, glow=1.0)  # still glowing inside
    k.cyl((-1.605, y0, 0.37), 0.10, 0.10, 0.02, YELLOW, r=(0, 90, 0), seg=8, glow=1.0)
    for x, R in ((-0.25, 0.185), (-0.95, 0.325)):  # clamps
        k.ring((x, y0, 0.19 if x > -0.5 else 0.33), R, 0.02, STEEL, rot3=(0, 90, 0), n=14, seg=5)
    for i in range(4):  # a heat shield with slots
        k.box((-0.55 - i * 0.16, y0 + 0.02, 0.56 + i * 0.027), (0.09, 0.22, 0.02), STEEL, r=(0, 10, 0), bevel=0.005)
    k.tube([(0.30, y0 - 0.20, 0.30), (0.10, y0 - 0.12, 0.30)], 0.02, STEEL, seg=5, steps=0)  # the bracket to the scooter
    move(k, n0, tr((0.52, 0, 0)))
    return 0.2


ITEMS = {
    "wiring_loom": dict(name="WIRING LOOM", carry="pocket", scrap=dict(electronic=3), build=wiring_loom),
    "controller": dict(name="CONTROLLER BOX", carry="hands", scrap=dict(electronic=5), build=controller),
    "scooter_tyre": dict(name="SCOOTER TYRE", carry="hands", scrap=dict(rubber=5), build=scooter_tyre),
    "scooter_motor": dict(name="SCOOTER MOTOR", carry="heave", scrap=dict(metal=6, electronic=3), build=scooter_motor),
    "body_panel": dict(name="BODY PANEL", carry="heave", scrap=dict(metal=9), build=body_panel),
    "mid_life_crisis": dict(name="THE MID-LIFE CRISIS", carry="drag", scrap=dict(metal=9, rubber=3, electronic=3),
                            build=mid_life_crisis, centrepiece=True),
}
