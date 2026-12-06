"""WHEELIE DODGY CYCLES (low): bikes, bits of bikes, and one bike with too much bike."""
import math

from lib import Kit, rot, tr  # noqa: F401
from loot import CREAM, INK, METAL, METAL_L, RED, RUBBER, STEEL, WOOD, WOOD_D
from mathutils import Vector

SHOP = dict(name="WHEELIE DODGY CYCLES", tier="low")

BRASS = "#b8862b"
PINK, PINK_D = "#ff3d8b", "#d42a6e"
TEAL, TEAL_D = "#18b7b0", "#12918c"
STRAW, STRAW_D = "#ecd066", "#cfae45"
PINE, PINE_L = "#c39a62", "#d9b67e"
YELLOW = "#ffd23c"


def P(M, p):
    return tuple(M @ Vector(p))


def deg(M):
    return tuple(math.degrees(a) for a in M.to_euler())


def B(k, M, loc, size, col, r=(0, 0, 0), **kw):
    T = M @ tr(loc, r)
    return k.box(tuple(T.to_translation()), size, col, r=deg(T), **kw)


def C(k, M, loc, r1, r2, depth, col, r=(0, 0, 0), **kw):
    T = M @ tr(loc, r)
    return k.cyl(tuple(T.to_translation()), r1, r2, depth, col, r=deg(T), **kw)


def inner_tube(k):
    r = 0.019
    n = 26
    x0 = 0.03
    pts = []
    for i in range(n):
        t = i * math.tau / n
        x, y = 0.165 * math.cos(t) - 0.035, 0.12 * math.sin(t) * (1 + 0.12 * math.sin(2 * t + 1))
        z = r
        if x > x0:  # this half's flopped back over the rest
            f = min(1.0, (x - x0) / 0.03)
            f = f * f * (3 - 2 * f)
            d = x - x0
            x, y = x0 + 0.01 - d * 0.9, y * 0.8 + d * 0.45
            z = r + f * 2.1 * r
        pts.append((x, y, z + 0.004 * math.sin(3 * t)))
    k.tube(pts, r, RUBBER, seg=6, closed=True, steps=0)
    # the valve
    k.cyl((-0.175, 0.0, r + 0.004), 0.011, 0.009, 0.075, BRASS, r=(0, 62, 0), seg=6)
    k.cyl((-0.213, 0.0, r + 0.024), 0.014, 0.014, 0.02, INK, r=(0, 62, 0), seg=6)
    # patches. Quite a lot of patches.
    for i, c in ((3, CREAM), (10, RED), (17, "#f2871c"), (22, RED)):
        x, y, z = pts[i]
        k.sphere((x, y, z + r * 0.75), (0.026, 0.026, 0.01), c, seg=6)
    return 0.04


def bike_chain(k):
    grease = "#26252b"
    k.sphere((0.0, 0.0, 0.0), (0.12, 0.105, 0.005), grease, seg=6)  # the puddle it's made
    pts = []
    # a tail along the ground, then round and round into a heap
    for i in range(6):
        pts.append((0.16 - i * 0.012, -0.135 + i * 0.027 + 0.008 * math.sin(i * 2.0), 0.011))
    ang, rad, z = -0.2, 0.092, 0.011
    for i in range(33):
        rad = 0.092 - i * 0.0019 + 0.008 * math.sin(i * 1.7)
        ang += 0.028 / max(rad, 0.02)
        z = 0.011 + i * 0.0021 + 0.004 * math.sin(i * 2.3)
        pts.append((rad * math.cos(ang), rad * math.sin(ang), z))
    for i in range(len(pts) - 1):
        a, b = Vector(pts[i]), Vector(pts[i + 1])
        d = b - a
        yaw = math.degrees(math.atan2(d.y, d.x))
        pitch = -math.degrees(math.atan2(d.z, math.hypot(d.x, d.y)))
        L = d.length + 0.008
        if i % 2:
            k.box(tuple((a + b) / 2), (L, 0.026, 0.013), STEEL, r=(0, pitch, yaw))
        else:
            k.box(tuple((a + b) / 2), (L, 0.014, 0.02), METAL_L, r=(0, pitch, yaw))
    k.box(pts[0], (0.034, 0.03, 0.016), BRASS, r=(0, 0, 115))  # the quick link
    k.sphere((0.11, 0.06, 0.004), (0.03, 0.022, 0.006), grease, seg=6)  # drips
    k.sphere((-0.10, -0.10, 0.004), (0.022, 0.03, 0.006), grease, seg=6)
    return 0.04


def bike_light(k):
    z = 0.125
    k.cyl((-0.01, 0, z), 0.05, 0.07, 0.13, RED, r=(0, 90, 0), seg=10)  # the body
    k.cyl((0.062, 0, z), 0.078, 0.078, 0.022, METAL_L, r=(0, 90, 0), seg=10)  # the rim
    k.dome((0.07, 0, z), (0.066, 0.066, 0.04), "#fff3b0", r=(0, 90, 0), cut=0.0, seg=10, glow=1.0)  # the lens
    k.sphere((0.104, 0, z), (0.014, 0.022, 0.022), "#ffffff", seg=6, glow=1.0)  # the bulb
    k.dome((-0.075, 0, z), (0.048, 0.048, 0.03), RUBBER, r=(0, -90, 0), seg=8)  # the back
    k.box((-0.02, 0, z + 0.06), (0.04, 0.03, 0.02), INK, bevel=0.005)  # the switch
    k.box((-0.012, 0, z + 0.07), (0.016, 0.02, 0.012), CREAM)
    # the bracket: a clamp for the handlebars
    k.box((-0.01, 0, 0.068), (0.035, 0.03, 0.03), STEEL)
    k.ring((-0.01, 0, 0.034), 0.027, 0.01, STEEL, rot3=(90, 0, 0), n=8, seg=5)
    k.box((-0.01, 0, 0.006), (0.07, 0.06, 0.012), STEEL, bevel=0.003)
    k.cyl((0.025, 0, 0.04), 0.008, 0.008, 0.045, METAL_L, r=(90, 0, 0), seg=5)  # the bolt
    k.sphere((0.025, -0.027, 0.04), (0.013,) * 3, RED, seg=5)
    return 0.05


def bike_wheel(k):
    n = 18
    zc = 0.05

    def buck(a):
        return 0.016 * math.sin(2 * a + 0.5)

    def circle(R, m=n):
        return [(R * math.cos(i * math.tau / m), R * math.sin(i * math.tau / m), zc + buck(i * math.tau / m) * R / 0.27)
                for i in range(m)]

    k.tube(circle(0.27), 0.024, RUBBER, seg=6, closed=True, steps=0)
    k.tube(circle(0.243), 0.014, METAL_L, seg=5, closed=True, steps=0)
    k.cyl((0, 0, zc), 0.028, 0.028, 0.085, METAL, seg=8)  # the hub
    for z in (zc - 0.03, zc + 0.03):
        k.cyl((0, 0, z), 0.045, 0.045, 0.01, METAL_L, seg=8)
    k.cyl((0, 0, zc), 0.01, 0.01, 0.11, STEEL, seg=5)  # the axle
    ns = 12
    for i in range(ns):
        a = i * math.tau / ns + 0.1
        zf = zc + (0.03 if i % 2 else -0.03)
        a2 = a + (0.25 if i % 2 else -0.25)
        end = (0.24 * math.cos(a2), 0.24 * math.sin(a2), zc + buck(a2) * 0.9)
        if i == 4:  # one's let go
            k.tube([(0.04 * math.cos(a), 0.04 * math.sin(a), zf), (0.15 * math.cos(a), 0.15 * math.sin(a), 0.11),
                    (0.19 * math.cos(a + 0.2), 0.19 * math.sin(a + 0.2), 0.19)], 0.006, METAL_L, seg=4, steps=0)
            continue
        k.tube([(0.04 * math.cos(a), 0.04 * math.sin(a), zf), end], 0.005, METAL_L, seg=4, steps=0)
    av = 3.6
    k.cyl((0.225 * math.cos(av), 0.225 * math.sin(av), zc + buck(av) * 0.85), 0.007, 0.007, 0.05, BRASS,
          r=(0, 90, math.degrees(av)), seg=5)  # the valve
    k.box((0.265 * math.cos(1.0), 0.265 * math.sin(1.0), zc + buck(1.0) + 0.022), (0.03, 0.05, 0.008), CREAM,
          r=(0, 0, math.degrees(1.0)))  # a reflector
    return 0.05


def bike_frame(k):
    """Built upright (u forward, v up, w sideways); with no wheels it sits on its fork ends, leaning on a pedal."""
    R = 0.026
    parts = []

    def T(a, b, rad, col, seg=6):
        parts.append((a, b, rad, col, seg))

    rear, bb, seat, head_t, tip = (-0.44, 0.04), (0.0, 0.0), (-0.11, 0.46), (0.42, 0.46), (0.57, 0.02)
    crown = (0.455, 0.29)

    def p3(p, w=0.0):
        return (p[0], w, p[1])

    T(p3(bb), p3(seat), R, PINK)  # seat tube
    T(p3(seat), p3(head_t), R, PINK)  # top tube
    T(p3(bb), p3((0.45, 0.32)), R * 1.15, PINK)  # down tube
    T(p3((0.415, 0.50)), p3(crown), R * 1.3, PINK_D)  # head tube
    for s in (1, -1):
        T(p3(bb, s * 0.02), p3(rear, s * 0.06), R * 0.7, PINK)  # chain stays
        T(p3(seat, s * 0.02), p3(rear, s * 0.06), R * 0.6, PINK)  # seat stays
        T(p3(crown, s * 0.055), p3(tip, s * 0.055), R * 0.75, METAL_L)  # the fork
        T(p3(rear, s * 0.06), p3((rear[0] - 0.035, rear[1] - 0.01), s * 0.06), R * 0.9, STEEL)  # dropouts
    T(p3(crown, -0.07), p3(crown, 0.07), R * 0.85, METAL_L)  # the fork's crown
    T(p3(seat), p3((-0.135, 0.57)), R * 0.6, METAL_L)  # seat post
    T(p3((0.415, 0.50)), p3((0.39, 0.62)), R * 0.6, METAL_L)  # stem
    T(p3((0.39, 0.62), -0.24), p3((0.39, 0.62), 0.24), R * 0.6, METAL)  # the handlebars
    for s in (1, -1):
        T(p3((0.39, 0.62), s * 0.14), p3((0.39, 0.62), s * 0.26), R * 0.95, RUBBER)  # grips
    T(p3(bb, -0.07), p3(bb, 0.07), R * 1.1, STEEL)  # bottom bracket
    T(p3(bb, -0.07), p3((0.15, 0.0), -0.08), R * 0.55, METAL)  # the crank it leans on
    T(p3((0.15, 0.0), -0.06), p3((0.15, 0.0), -0.17), R * 0.9, RUBBER, 5)  # ...and its pedal
    T(p3(bb, 0.07), p3((-0.13, 0.07), 0.08), R * 0.55, METAL)
    T(p3((-0.13, 0.07), 0.06), p3((-0.13, 0.07), 0.17), R * 0.9, RUBBER, 5)

    lay = rot(-7, 0, 0)
    zs = [(lay @ Vector(q)).z - rad for a, b, rad, col, seg in parts for q in (a, b)]
    M = tr((-0.06, 0.0, -min(zs))) @ lay
    for a, b, rad, col, seg in parts:
        k.tube([P(M, a), P(M, b)], rad, col, seg=seg, steps=0)
    for p in (seat, head_t, bb, (0.44, 0.34)):  # fat welds
        k.sphere(P(M, p3(p)), (R * 1.35,) * 3, PINK_D, seg=6)
    C(k, M, p3(bb, -0.05), 0.095, 0.095, 0.012, STEEL, r=(90, 0, 0), seg=10)  # the chainring
    B(k, M, p3((-0.15, 0.60)), (0.26, 0.15, 0.06), INK, r=(0, 4, 0), bevel=0.022, smooth=True)  # the saddle
    B(k, M, p3((-0.03, 0.598)), (0.12, 0.07, 0.05), INK, r=(0, 4, 0), bevel=0.02, smooth=True)
    for s in (1, -1):  # streamers on the grips
        g = Vector(p3((0.39, 0.62), s * 0.26))
        for j, c in enumerate((YELLOW, "#3fd0ff", YELLOW)):
            e = g + Vector((-0.03 + j * 0.03, s * 0.05, -0.15 - (j % 2) * 0.03))
            k.tube([P(M, g), P(M, e)], [0.009, 0.006], c, seg=4, steps=0)
    k.dome(P(M, p3((0.39, 0.645), 0.10)), (0.04, 0.04, 0.035), RED, seg=8)  # a bell
    return 0.15


def packing_crate(k):
    X, Y, H = 0.80, 0.60, 0.52
    k.box((0, 0, 0.03), (X - 0.02, Y - 0.02, 0.03), WOOD_D)  # the floor
    k.box((0, 0, 0.26), (X - 0.07, Y - 0.07, 0.42), STRAW)  # the straw inside
    for sx in (1, -1):
        for sy in (1, -1):
            k.box((sx * (X / 2 - 0.03), sy * (Y / 2 - 0.03), H / 2), (0.06, 0.06, H), WOOD_D, bevel=0.006)  # posts
    cols = (WOOD, PINE, WOOD, PINE_L)
    for i, z in enumerate((0.085, 0.26, 0.435)):
        for s in (1, -1):
            k.box((s * (X / 2 + 0.008), 0, z), (0.024, Y + 0.02, 0.125), cols[(i + (s > 0)) % 4], bevel=0.005, jig=0.5)
            k.box((0, s * (Y / 2 + 0.008), z), (X + 0.02, 0.024, 0.125), cols[(i + 1 + (s > 0)) % 4], bevel=0.005, jig=0.5)
    # a brace across the front
    k.box((X / 2 + 0.026, 0, 0.26), (0.02, 0.72, 0.09), WOOD_D, r=(36, 0, 0), bevel=0.004)
    # "this way up", pointing down
    for dz, w in ((0.0, 0.04), (-0.07, 0.13), (-0.105, 0.085), (-0.14, 0.04)):
        k.box((0.02, -(Y / 2 + 0.022), 0.33 + dz), (w, 0.006, 0.1 if dz == 0 else 0.036), RED)
    # the lid: three slats left, one prised up
    for i, y in enumerate((-0.225, -0.075, 0.225)):
        k.box((0, y, H + 0.012), (X + 0.02, 0.135, 0.024), cols[i], bevel=0.005, jig=0.6)
    k.box((0.05, 0.11, H + 0.085), (X + 0.02, 0.135, 0.024), PINE_L, r=(38, 0, 6), bevel=0.005)
    k.box((0.02, 0.085, H - 0.012), (X - 0.1, 0.16, 0.02), INK)  # the dark gap...
    for s in (1, -1):  # ...and who's in it
        ex, ey, ez, er = 0.31, 0.085 + s * 0.035, H + 0.012, 0.032
        k.sphere((ex, ey, ez), (er * 0.7, er, er), "#ffffff", seg=8)
        k.sphere((ex + er * 0.5, ey + s * 0.2 * er, ez + 0.24 * er), (er * 0.3, er * 0.42, er * 0.42), INK, seg=6)
    for sx in (-0.34, 0.34):
        for y in (-0.225, 0.225):
            k.cyl((sx, y, H + 0.026), 0.012, 0.012, 0.006, STEEL, seg=5)  # nails
    # straw, getting out
    tufts = [((0.1, 0.07, H - 0.02), (0.16, 0.02, H + 0.17)), ((-0.12, 0.10, H - 0.02), (-0.2, 0.15, H + 0.15)),
             ((-0.02, 0.08, H - 0.02), (-0.03, 0.03, H + 0.21)), ((-0.25, 0.07, H - 0.02), (-0.31, 0.0, H + 0.12)),
             ((0.2, 0.1, H - 0.02), (0.27, 0.17, H + 0.11)),
             ((X / 2 - 0.02, 0.12, 0.345), (X / 2 + 0.14, 0.17, 0.30)), ((X / 2 - 0.02, -0.15, 0.17), (X / 2 + 0.13, -0.2, 0.10)),
             ((X / 2 - 0.02, -0.08, 0.35), (X / 2 + 0.11, -0.05, 0.40)),
             ((0.15, -Y / 2 + 0.02, 0.17), (0.2, -Y / 2 - 0.13, 0.12)), ((-0.2, -Y / 2 + 0.02, 0.35), (-0.24, -Y / 2 - 0.12, 0.31)),
             ((-0.1, Y / 2 - 0.02, 0.17), (-0.05, Y / 2 + 0.13, 0.13)), ((0.22, Y / 2 - 0.02, 0.35), (0.27, Y / 2 + 0.11, 0.37)),
             ((-X / 2 + 0.02, 0.1, 0.17), (-X / 2 - 0.13, 0.14, 0.12)), ((-X / 2 + 0.02, -0.12, 0.35), (-X / 2 - 0.11, -0.16, 0.39))]
    for i, (a, b) in enumerate(tufts):
        k.tube([a, b], [0.022, 0.006], STRAW if i % 2 else STRAW_D, seg=4, steps=0)
    return 0.16


def _wheel(k, x, zc=0.34, tyre=RUBBER, wall=None, rim=METAL_L):
    k.ring((x, 0, zc), 0.305, 0.035, tyre, rot3=(90, 0, 0), n=16, seg=6)
    if wall:
        for s in (1, -1):
            k.ring((x, s * 0.022, zc), 0.285, 0.016, wall, rot3=(90, 0, 0), n=16, seg=4)
    k.ring((x, 0, zc), 0.262, 0.016, rim, rot3=(90, 0, 0), n=16, seg=4)
    k.cyl((x, 0, zc), 0.03, 0.03, 0.12, METAL, r=(90, 0, 0), seg=8)
    for i in range(8):
        a = i * math.tau / 8 + x
        s = 1 if i % 2 else -1
        k.tube([(x + 0.03 * math.cos(a), s * 0.04, zc + 0.03 * math.sin(a)),
                (x + 0.26 * math.cos(a + 0.3 * s), 0, zc + 0.26 * math.sin(a + 0.3 * s))], 0.006, METAL_L, seg=4, steps=0)


def the_third_wheel(k):
    zc = 0.34
    xr, xm, xf = -0.85, 0.0, 0.85
    _wheel(k, xr)
    _wheel(k, xm, wall=CREAM)  # the third wheel: it's made an effort
    _wheel(k, xf)
    R = 0.026

    def T(a, b, rad=R, col=TEAL, seg=6):
        k.tube([a, b], rad, col, seg=seg, steps=0)

    bbr, bbf = (-0.425, 0, 0.30), (0.425, 0, 0.30)
    sr, sf = (-0.53, 0, 0.90), (0.32, 0, 0.90)
    ht, hb = (0.70, 0, 0.98), (0.745, 0, 0.80)
    T(bbr, sr)
    T(bbf, sf)
    T(sr, sf, R * 1.1)  # the long top tube
    T(sf, (0.71, 0, 0.93))
    T(bbf, hb, R * 1.15)
    T((0.69, 0, 1.01), (0.755, 0, 0.76), R * 1.3, TEAL_D)  # head tube
    for s in (1, -1):
        y = s * 0.075
        T((bbr[0], s * 0.03, bbr[2]), (xr, y, zc), R * 0.7)  # rear stays
        T((sr[0], s * 0.02, sr[2] - 0.03), (xr, y, zc), R * 0.6)
        T((bbr[0], s * 0.04, bbr[2]), (xm, y, zc), R * 0.7)  # the boom, split round the third wheel
        T((xm, y, zc), (bbf[0], s * 0.04, bbf[2]), R * 0.7)
        T((0.0, s * 0.03, 0.90), (xm, y, zc), R * 0.65, TEAL_D)  # ...and its very own fork
        T((0.755, s * 0.065, 0.76), (xf, y, zc), R * 0.75, METAL_L)  # the front fork
        for x in (xr, xm, xf):
            k.cyl((x, s * 0.095, zc), 0.022, 0.022, 0.03, STEEL, r=(90, 0, 0), seg=6)  # axle nuts
    T((0.755, -0.075, 0.76), (0.755, 0.075, 0.76), R * 0.8, METAL_L)
    for bb in (bbr, bbf):
        T((bb[0], -0.07, bb[2]), (bb[0], 0.07, bb[2]), R * 1.2, STEEL)
        k.cyl((bb[0], 0.085, bb[2]), 0.10, 0.10, 0.012, STEEL, r=(90, 0, 0), seg=10)  # chainrings
        for s, a in ((1, 0.9), (-1, 0.9 + math.pi)):  # cranks and pedals
            px, pz = bb[0] + 0.15 * math.cos(a), bb[2] + 0.15 * math.sin(a)
            T((bb[0], s * 0.10, bb[2]), (px, s * 0.11, pz), 0.014, METAL)
            k.box((px, s * 0.16, pz), (0.09, 0.09, 0.03), RUBBER, bevel=0.006)
    # one long chain
    k.tube([(bbf[0], 0.085, bbf[2] + 0.10), (bbr[0], 0.085, bbr[2] + 0.10), (xr, 0.085, zc + 0.045), (xr - 0.04, 0.085, zc),
            (xr, 0.085, zc - 0.045), (bbr[0], 0.085, bbr[2] - 0.10), (bbf[0], 0.085, bbf[2] - 0.10), (bbf[0] + 0.10, 0.085, bbf[2])],
           0.009, INK, seg=4, steps=0, closed=True)
    k.cyl((xr, 0.085, zc), 0.045, 0.045, 0.012, STEEL, r=(90, 0, 0), seg=8)
    # seat posts and saddles
    for (x, _, z), col in ((sr, "#7a4a2a"), (sf, "#7a4a2a")):
        T((x, 0, z), (x - 0.025, 0, z + 0.13), R * 0.6, METAL_L)
        k.box((x - 0.035, 0, z + 0.16), (0.30, 0.17, 0.07), col, r=(0, -4, 0), bevel=0.028, smooth=True)
        k.box((x + 0.09, 0, z + 0.158), (0.14, 0.08, 0.06), col, r=(0, -4, 0), bevel=0.024, smooth=True)
        for s in (1, -1):
            k.cyl((x - 0.12, s * 0.04, z + 0.105), 0.022, 0.022, 0.05, METAL, seg=6)  # springs
    # the front handlebars
    T(ht, (0.67, 0, 1.13), R * 0.6, METAL_L)
    T((0.67, -0.27, 1.13), (0.67, 0.27, 1.13), R * 0.6, METAL)
    # the stoker's bars, off the front seat post
    T((sf[0] - 0.01, 0, sf[2] + 0.07), (0.07, 0, 1.10), R * 0.55, METAL_L)
    T((0.07, -0.24, 1.10), (0.07, 0.24, 1.10), R * 0.6, METAL)
    for x, z, w in ((0.67, 1.13, 0.27), (0.07, 1.10, 0.24)):
        for s in (1, -1):
            T((x, s * (w - 0.10), z), (x, s * (w + 0.01), z), R * 0.95, RUBBER)
    k.dome((0.67, 0.12, 1.15), (0.045, 0.045, 0.04), RED, seg=8)  # a bell
    k.box((0.71, 0.12, 1.165), (0.03, 0.012, 0.012), METAL_L)
    # a basket on the front, with a headlamp
    k.box((0.86, 0, 0.99), (0.20, 0.30, 0.16), "#c8975a", bevel=0.012)
    k.box((0.86, 0, 1.066), (0.17, 0.27, 0.012), INK)
    for z in (0.95, 1.01):
        k.box((0.86, 0, z), (0.208, 0.308, 0.014), "#9a6e38")
    T((0.74, 0, 0.99), (0.70, 0, 0.99), R * 0.5, METAL)
    k.cyl((0.975, 0, 0.99), 0.05, 0.04, 0.04, METAL_L, r=(0, 90, 0), seg=8)
    k.sphere((0.995, 0, 0.99), (0.016, 0.04, 0.04), "#fff3b0", seg=6, glow=1.0)
    # mudguards
    for x in (xr, xf):
        pts = [(x + 0.365 * math.cos(math.radians(a)), 0, zc + 0.365 * math.sin(math.radians(a))) for a in range(20, 161, 20)]
        for i in range(len(pts) - 1):
            a, b = Vector(pts[i]), Vector(pts[i + 1])
            d = b - a
            k.box(tuple((a + b) / 2), (d.length + 0.01, 0.10, 0.012), TEAL_D, r=(0, -math.degrees(math.atan2(d.z, d.x)), 0))
    # the stand
    for s in (1, -1):
        T((-0.38, s * 0.05, 0.27), (-0.34, s * 0.26, 0.015), 0.016, STEEL)
        k.box((-0.34, s * 0.27, 0.01), (0.07, 0.06, 0.02), RUBBER)
    # a safety flag, for the length
    T((xr - 0.02, 0.075, zc), (xr - 0.16, 0.075, 1.62), 0.008, CREAM, 4)
    k.poly([(xr - 0.155, 0.075, 1.62), (xr - 0.135, 0.075, 1.42), (xr - 0.42, 0.075, 1.50)], "#f2671c", thick=0.012)
    return 0.22


ITEMS = {
    "inner_tube": dict(name="INNER TUBE", carry="pocket", scrap=dict(rubber=2), build=inner_tube),
    "bike_chain": dict(name="BIKE CHAIN", carry="pocket", scrap=dict(metal=2), build=bike_chain),
    "bike_light": dict(name="BIKE LIGHT", carry="pocket", scrap=dict(electronic=2), build=bike_light),
    "bike_wheel": dict(name="BIKE WHEEL", carry="hands", scrap=dict(metal=2, rubber=2), build=bike_wheel),
    "bike_frame": dict(name="BIKE FRAME", carry="heave", scrap=dict(metal=7), build=bike_frame),
    "packing_crate": dict(name="PACKING CRATE", carry="heave", scrap=dict(wood=7), build=packing_crate),
    "the_third_wheel": dict(name="THE THIRD WHEEL", carry="drag", scrap=dict(metal=8, rubber=4), build=the_third_wheel,
                            centrepiece=True),
}
