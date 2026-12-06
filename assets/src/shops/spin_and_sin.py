"""SPIN & SIN LAUNDRETTE (mid). Items face +X; the origin is the centre of the base.
The shop's running joke is the odd sock: one in the door seal, its pair in the drum, another leaving the washer."""
import math

from loot import CREAM, INK, METAL, METAL_L, RED, RUBBER, STEEL, WHITE, WOOD, WOOD_D
from mathutils import Matrix, Vector

from lib import rot

SHOP = dict(name="SPIN & SIN LAUNDRETTE", tier="mid")

BLUE, YELLOW, GREEN, COPPER = "#3fa7d6", "#ffd23c", "#2f8f4a", "#c9743a"
SEAL, SEAL_D, RIB, ENAMEL, SUDS, SUDS_B = "#7b7c83", "#5a5b62", "#4a4a55", "#edf1f3", "#f6fbff", "#cfe9f6"
PINE, PINE_L = "#b58a52", "#d9b27a"


def xf(k, n0, M):
    """Move every part added since n0."""
    for part in k.parts[n0:]:
        part[0].transform(M)


def settle(k, n0):
    """Drop (or lift) the parts added since n0 so the lowest point is on the ground."""
    z = min(v.co.z for part in k.parts[n0:] for v in part[0].vertices)
    xf(k, n0, Matrix.Translation((0, 0, -z)))
    return Matrix.Translation((0, 0, -z))


def sock(k, pts, rad, col=RED, stripe=WHITE, toe=YELLOW, seg=6, heel=None, bands=()):
    """A sock along pts (the toe first): stripes at the cuff (and at the points in `bands`), a coloured toe and heel."""
    k.tube(pts, rad, col, seg=seg, steps=2)
    k.sphere(pts[0], (rad * 1.08,) * 3, toe, seg=seg)
    if heel is not None:
        k.sphere(pts[heel], (rad * 1.12,) * 3, toe, seg=seg)
    a, b = Vector(pts[-2]), Vector(pts[-1])
    d = (b - a).normalized()
    e = tuple(math.degrees(v) for v in d.to_track_quat("Z", "Y").to_euler())
    for t in (0.0, 0.035):
        k.cyl(tuple(b - d * (0.012 + t)), rad * 1.12, rad * 1.12, 0.016, stripe, r=e, seg=seg)
    for i in bands:
        d = (Vector(pts[i + 1]) - Vector(pts[i - 1])).normalized()
        e = tuple(math.degrees(v) for v in d.to_track_quat("Z", "Y").to_euler())
        k.cyl(pts[i], rad * 1.12, rad * 1.12, 0.02, stripe, r=e, seg=seg)


def drive_belt(k):
    N, A, B = 40, 0.135, 0.066

    def at(u):  # a figure of eight; one strand climbs over the other in the middle
        return Vector((A * math.cos(u), B * math.sin(2 * u), 0.02 + 0.044 * math.exp(-((u - math.pi / 2) / 0.42) ** 2)))

    for i in range(N):
        u = math.tau * i / N
        p, t = at(u), at(u + 0.02) - at(u - 0.02)
        ln = (at(u + math.pi / N) - at(u - math.pi / N)).length
        yaw, pitch = math.atan2(t.y, t.x), math.asin(t.z / t.length)
        r = (0, -math.degrees(pitch), math.degrees(yaw))
        rib = i % 2  # every other piece is a rib
        k.box(tuple(p), (ln * 1.25, 0.02 if rib else 0.011, 0.04), RIB if rib else RUBBER, r=r)
    # the paper sleeve it came in
    p = at(math.pi)
    k.box(tuple(p), (0.034, 0.07, 0.032), YELLOW)
    k.box((p.x - 0.018, p.y, p.z), (0.004, 0.034, 0.016), RED)
    return 0.03


def control_board(k):
    n0 = len(k.parts)
    k.box((0, 0, 0.065), (0.022, 0.29, 0.13), ENAMEL, bevel=0.008)  # the fascia
    k.cyl((0.02, -0.075, 0.065), 0.046, 0.04, 0.03, METAL_L, r=(0, 90, 0), seg=8)  # the dial
    k.box((0.037, -0.075, 0.08), (0.006, 0.012, 0.045), INK, r=(35, 0, 0))
    for a in range(-120, 121, 60):
        r = math.radians(a)
        k.box((0.012, -0.075 - 0.056 * math.sin(r), 0.065 + 0.056 * math.cos(r)), (0.004, 0.008, 0.014), INK, r=(a, 0, 0))
    for i, c in enumerate((RED, YELLOW, BLUE)):
        k.box((0.016, 0.015 + i * 0.045, 0.05), (0.018, 0.032, 0.032), c)
    k.box((0.012, 0.06, 0.105), (0.006, 0.10, 0.022), INK)  # the display
    k.box((0.014, 0.045, 0.105), (0.006, 0.05, 0.012), "#7dff8a", glow=1.0)
    # the board behind it
    k.box((-0.04, 0, 0.065), (0.008, 0.25, 0.11), GREEN)
    for y in (-0.10, 0.10):
        k.cyl((-0.02, y, 0.065), 0.008, 0.008, 0.04, METAL, r=(0, 90, 0), seg=5)
    k.box((-0.052, -0.05, 0.085), (0.018, 0.07, 0.04), INK)  # a chip
    k.cyl((-0.066, 0.0, 0.04), 0.018, 0.018, 0.045, BLUE, r=(0, 90, 0), seg=7)  # a capacitor
    k.box((-0.075, 0.075, 0.09), (0.065, 0.05, 0.05), COPPER)  # the transformer it leans on
    k.box((-0.075, 0.075, 0.09), (0.035, 0.06, 0.06), STEEL)
    M = rot(0, -32, 0)
    xf(k, n0, M)
    M = settle(k, n0) @ M
    # wires hanging off the back
    for i, c in enumerate((RED, YELLOW, BLUE)):
        y = -0.085 + i * 0.022
        a = M @ Vector((-0.046, y, 0.035))
        k.tube([tuple(a), (a.x - 0.04, y - 0.005, 0.02), (a.x - 0.075, y - 0.03 + i * 0.012, 0.009),
                (a.x - 0.11, -0.10 + i * 0.012, 0.009)], 0.0065, c, seg=4, steps=2)
        end = a.x - 0.11
    k.box((end - 0.014, -0.088, 0.012), (0.035, 0.05, 0.024), CREAM, bevel=0.003)  # the plug
    return 0.04


def door_seal(k):
    R = 0.17
    k.ring((0, 0, 0.022), R + 0.03, 0.022, SEAL_D, n=16, seg=6)  # the flange
    k.ring((0, 0, 0.06), R, 0.058, SEAL, n=16, seg=8)
    k.ring((0, 0, 0.105), R - 0.045, 0.028, SEAL_D, n=16, seg=6)  # the lip
    for a in (60, 160, 250):  # drain nubs
        r = math.radians(a)
        k.cyl(((R + 0.058) * math.cos(r), (R + 0.058) * math.sin(r), 0.05), 0.012, 0.012, 0.03, SEAL_D,
              r=(0, 90, a), seg=5)
    # the odd sock: cuff down the hole, foot out on the floor
    sock(k, [(0.30, -0.15, 0.04), (0.305, -0.08, 0.04), (0.295, -0.01, 0.045), (0.25, 0.0, 0.10), (0.18, 0.0, 0.158),
             (0.10, 0.0, 0.15), (0.05, 0.0, 0.07), (0.04, 0.0, 0.03)], 0.038, seg=7, heel=2, bands=(4,))
    return 0.06


def washer_motor(k):
    z = 0.118
    for x in (-0.10, 0.10):  # the feet
        k.box((x, 0, 0.012), (0.04, 0.24, 0.024), METAL, bevel=0.005)
        k.box((x, 0, 0.045), (0.035, 0.13, 0.06), METAL)
        for s in (1, -1):
            k.cyl((x, s * 0.095, 0.028), 0.012, 0.012, 0.012, STEEL, seg=6)
    k.box((0, 0, z), (0.055, 0.20, 0.20), STEEL, bevel=0.01)  # the stack of plates
    for s in (1, -1):
        k.cyl((s * 0.05, 0, z), 0.086, 0.086, 0.05, COPPER, r=(0, 90, 0), seg=12)  # the windings
        for a in range(0, 360, 45):
            r = math.radians(a)
            k.box((s * 0.05, 0.087 * math.cos(r), z + 0.087 * math.sin(r)), (0.045, 0.012, 0.006), "#a85a26", r=(a, 0, 0))
        k.cyl((s * 0.105, 0, z), 0.092 if s < 0 else 0.07, 0.07 if s < 0 else 0.092, 0.06, METAL, r=(0, 90, 0), seg=12)
    k.cyl((0.145, 0, z), 0.04, 0.03, 0.02, METAL_L, r=(0, 90, 0), seg=8)
    k.cyl((0.19, 0, z), 0.016, 0.016, 0.11, METAL_L, r=(0, 90, 0), seg=6)  # the shaft
    for x in (0.185, 0.2, 0.215, 0.23):  # the ribbed pulley
        k.cyl((x, 0, z), 0.042, 0.042, 0.008, STEEL, r=(0, 90, 0), seg=10)
    k.cyl((0.207, 0, z), 0.032, 0.032, 0.05, RUBBER, r=(0, 90, 0), seg=10)
    k.cyl((-0.145, 0, z), 0.05, 0.04, 0.03, STEEL, r=(0, 90, 0), seg=8)  # the back cap
    # the capacitor strapped on top, and its wires
    k.cyl((0.0, 0.02, z + 0.125), 0.032, 0.032, 0.13, BLUE, r=(0, 90, 0), seg=8)
    k.box((0.0, 0.02, z + 0.115), (0.022, 0.075, 0.06), METAL_L)
    k.tube([(-0.065, 0.03, z + 0.125), (-0.12, 0.05, z + 0.12), (-0.16, 0.06, 0.06), (-0.19, 0.03, 0.012)], 0.007, RED,
           seg=4, steps=3)
    k.tube([(-0.065, 0.01, z + 0.125), (-0.13, -0.01, z + 0.11), (-0.17, -0.03, 0.05), (-0.19, 0.0, 0.012)], 0.007, YELLOW,
           seg=4, steps=3)
    k.box((-0.205, 0.015, 0.014), (0.04, 0.06, 0.028), CREAM, bevel=0.004)
    return 0.08


def washer_drum(k):
    R, H, N = 0.31, 0.42, 16
    k.cyl((0, 0, 0.02), R - 0.03, R + 0.004, 0.04, METAL, seg=N)  # the floor
    w = 2 * R * math.tan(math.pi / N) * 1.04
    for i in range(N):
        a = math.tau * (i + 0.5) / N
        c, s, d = math.cos(a), math.sin(a), math.degrees(a)
        k.box((R * c, R * s, 0.03 + H / 2), (0.014, w, H), METAL_L, r=(0, 0, d))
        for j in range(3):  # the holes, outside ...
            z = 0.12 + j * 0.12 + (0.03 if i % 2 else 0)
            k.box(((R + 0.006) * c, (R + 0.006) * s, z), (0.006, 0.026, 0.026), INK, r=(45, 0, d))
        k.box(((R - 0.007) * c, (R - 0.007) * s, 0.30 + (0.04 if i % 2 else 0)), (0.004, 0.026, 0.026), INK, r=(45, 0, d))
    k.ring((0, 0, 0.03 + H), R, 0.02, METAL, n=N, seg=6)  # the rolled rim
    for i in range(3):  # paddles
        a = math.tau * i / 3 + 0.5
        k.box(((R - 0.045) * math.cos(a), (R - 0.045) * math.sin(a), 0.03 + H / 2), (0.085, 0.06, H - 0.06), STEEL,
              r=(0, 0, math.degrees(a)), bevel=0.02)
    k.cyl((0, 0, 0.05), 0.07, 0.05, 0.03, STEEL, seg=8)  # the hub
    # the other sock
    sock(k, [(0.10, -0.12, 0.075), (0.06, -0.05, 0.075), (0.0, 0.02, 0.08), (-0.07, 0.06, 0.08), (-0.14, 0.05, 0.078)], 0.04, seg=7)
    return 0.15


def pallet(k):
    Lx, Ly = 1.12, 0.92
    for i, x in enumerate((-0.49, 0.0, 0.49)):  # the bottom boards
        k.box((x, 0, 0.012), (0.13, Ly, 0.024), WOOD_D, bevel=0.004, jig=0.3)
    for y in (-0.41, 0.0, 0.41):  # the bearers
        k.box((0, y, 0.075), (Lx, 0.09, 0.10), WOOD, bevel=0.006)
        for x in (-0.25, 0.25):  # fork gaps, painted in
            k.box((x, y, 0.065), (0.30, 0.094, 0.07), "#3a2a1c")
    cols = (PINE, PINE_L, PINE, WOOD, PINE_L, PINE, PINE_L)
    for i in range(7):  # the deck
        x = -0.495 + i * 0.165
        if i == 4:  # the snapped one
            k.box((x, -0.255, 0.115), (0.13, 0.40, 0.024), PINE, r=(15, 0, 3), bevel=0.004)
            k.box((x + 0.01, 0.245, 0.145), (0.13, 0.44, 0.024), PINE, r=(15, 0, -4), bevel=0.004)
            for t, h in ((-0.04, 0.07), (0.0, 0.10), (0.035, 0.06)):  # splinters
                k.box((x + 0.01 + t, 0.035, 0.085 + h / 2), (0.03, 0.012, h), PINE_L, r=(-30 + t * 300, 0, 0))
        else:
            k.box((x, 0, 0.137), (0.135, Ly, 0.024), cols[i], bevel=0.004, jig=0.25)
            for y in (-0.41, 0.0, 0.41):
                k.cyl((x, y, 0.15), 0.012, 0.012, 0.006, STEEL, seg=5)
    # "this way up", upside down
    for loc, size, r in (((0.563, 0.41, 0.085), (0.008, 0.02, 0.06), 0), ((0.563, 0.398, 0.06), (0.008, 0.014, 0.036), 40),
                         ((0.563, 0.422, 0.06), (0.008, 0.014, 0.036), -40)):
        k.box(loc, size, INK, r=(r, 0, 0))
    k.box((0.2, -0.462, 0.08), (0.14, 0.008, 0.07), YELLOW)  # a shipping label
    k.box((0.2, -0.467, 0.09), (0.09, 0.006, 0.012), INK)
    k.box((0.18, -0.467, 0.066), (0.05, 0.006, 0.012), INK)
    return 0.08


def perfectly_balanced(k):
    n0 = len(k.parts)
    for sx in (0.29, -0.29):
        for sy in (0.31, -0.31):
            k.cyl((sx, sy, 0.025), 0.04, 0.05, 0.05, RUBBER, seg=8)
    k.box((0, 0, 0.53), (0.72, 0.76, 0.96), ENAMEL, bevel=0.03)
    k.box((0, 0, 1.012), (0.74, 0.78, 0.03), METAL, bevel=0.008)  # the top
    k.box((-0.362, 0, 0.50), (0.012, 0.62, 0.74), METAL)  # the back plate
    k.box((0.0, 0, 0.09), (0.74, 0.77, 0.08), STEEL)  # the kick strip
    k.box((0.362, 0, 0.905), (0.016, 0.74, 0.17), METAL_L)  # the control panel
    k.box((0.374, 0.23, 0.905), (0.014, 0.22, 0.12), ENAMEL, bevel=0.004)  # the soap drawer
    k.box((0.384, 0.23, 0.875), (0.01, 0.13, 0.02), INK)
    k.cyl((0.39, -0.02, 0.905), 0.062, 0.052, 0.045, CREAM, r=(0, 90, 0), seg=10)  # the dial
    k.box((0.415, -0.02, 0.925), (0.006, 0.014, 0.06), INK, r=(-50, 0, 0))
    for i, c in enumerate((RED, YELLOW, BLUE)):
        k.box((0.378, -0.15 - i * 0.065, 0.885), (0.018, 0.045, 0.045), c, bevel=0.005)
    k.sphere((0.376, -0.215, 0.955), (0.012, 0.02, 0.02), "#7dff8a", seg=6, glow=1.0)
    # the porthole
    k.cyl((0.362, 0, 0.47), 0.285, 0.285, 0.014, METAL_L, r=(0, 90, 0), seg=16)
    k.ring((0.372, 0, 0.47), 0.245, 0.032, SEAL, rot3=(0, 90, 0), n=16, seg=6)
    k.cyl((0.372, 0, 0.47), 0.225, 0.225, 0.012, INK, r=(0, 90, 0), seg=14)
    k.ring((0.376, 0, 0.47), 0.16, 0.01, STEEL, rot3=(0, 90, 0), n=12, seg=4)  # the drum, in the dark
    # the door, flung open
    phi = 118
    hx, hy = 0.39, 0.30
    cx, cy = hx + 0.275 * math.sin(math.radians(phi)), hy - 0.275 * math.cos(math.radians(phi))
    k.box((hx, hy - 0.01, 0.47), (0.05, 0.06, 0.16), METAL, bevel=0.006)
    k.ring((cx, cy, 0.47), 0.245, 0.04, ENAMEL, rot3=(0, 90, phi), n=16, seg=6)
    k.cyl((cx, cy, 0.47), 0.215, 0.215, 0.03, "#a9dcec", r=(0, 90, phi), seg=14)
    k.sphere((cx, cy, 0.47), (0.07, 0.17, 0.17), "#c4e9f4", r=(0, 0, phi), seg=10)
    # a spirit level on top: it says no
    k.box((0.05, -0.08, 1.052), (0.09, 0.46, 0.05), YELLOW, r=(0, 0, 24), bevel=0.006)
    k.box((0.05, -0.08, 1.054), (0.094, 0.10, 0.03), "#b8ff7a", r=(0, 0, 24))
    k.box((0.073, -0.03, 1.056), (0.096, 0.02, 0.032), INK, r=(0, 0, 24))
    M = rot(15, -11, 0)
    xf(k, n0, M)
    M = settle(k, n0) @ M

    def W(x, y, z):
        return M @ Vector((x, y, z))

    # hoses and the flex out of the back
    a = W(-0.37, 0.2, 0.72)
    k.tube([tuple(a), (a.x - 0.12, a.y + 0.02, a.z - 0.05), (a.x - 0.16, a.y + 0.04, 0.25), (a.x - 0.10, a.y + 0.16, 0.03),
            (a.x + 0.05, a.y + 0.26, 0.03)], 0.03, SEAL_D, seg=6)
    a = W(-0.37, -0.2, 0.8)
    k.tube([tuple(a), (a.x - 0.08, a.y, a.z - 0.1), (a.x - 0.12, a.y - 0.04, 0.12), (a.x - 0.2, a.y + 0.1, 0.014),
            (a.x - 0.34, a.y + 0.04, 0.014)], 0.014, RUBBER, seg=5)
    k.box((a.x - 0.37, a.y + 0.03, 0.02), (0.07, 0.05, 0.04), RUBBER, r=(0, 0, 20), bevel=0.006)
    # suds: boiling out of the door, down the front, and under the foot that's off the ground
    lip = W(0.40, 0.0, 0.28)
    blobs = [(W(0.40, -0.06, 0.36), 0.10), (W(0.41, 0.07, 0.33), 0.09), (W(0.42, 0.0, 0.42), 0.08), (W(0.40, -0.14, 0.44), 0.06),
             (lip + Vector((0.07, 0.02, -0.02)), 0.10), (lip + Vector((0.12, -0.06, -0.12)), 0.08)]
    for p, r in blobs:
        k.sphere(tuple(p), (r,) * 3, SUDS, seg=8)
    ground = [(0.16, 0.0, 0.14), (0.26, -0.12, 0.11), (0.28, 0.10, 0.12), (0.40, 0.0, 0.09), (0.36, 0.22, 0.08),
              (0.14, 0.20, 0.13), (0.46, -0.16, 0.06), (0.05, -0.15, 0.10), (0.20, 0.34, 0.07)]
    for i, (dx, dy, r) in enumerate(ground):
        k.sphere((lip.x + dx, lip.y + dy, r * 0.45), (r, r, r * 0.9), SUDS_B if i % 3 == 1 else SUDS, seg=8)
    foot = W(0.29, 0.31, 0.0)
    for dx, dy, r in ((0, 0, 0.13), (0.10, -0.08, 0.09), (-0.10, 0.06, 0.08), (0.02, 0.12, 0.07)):
        k.sphere((foot.x + dx, foot.y + dy, r * 0.5), (r, r, max(r, foot.z * 0.75)), SUDS, seg=8)
    for p in ((0.50, 0.12, 0.62), (0.56, -0.10, 0.80), (0.46, -0.24, 1.0)):  # bubbles, getting away
        q = W(*p)
        k.sphere(tuple(q), (0.035,) * 3, SUDS_B, seg=6)
    # the sock, leaving
    s0 = lip + Vector((0.03, 0.14, 0.02))
    sock(k, [(s0.x + 0.40, s0.y + 0.26, 0.05), (s0.x + 0.38, s0.y + 0.16, 0.05), (s0.x + 0.34, s0.y + 0.06, 0.055),
             (s0.x + 0.24, s0.y + 0.03, 0.14), (s0.x + 0.10, s0.y, s0.z + 0.02), (s0.x, s0.y - 0.02, s0.z + 0.06)], 0.052,
         seg=7, heel=2, bands=(3,))
    return 0.3


ITEMS = {
    "drive_belt": dict(name="DRIVE BELT", carry="pocket", scrap=dict(rubber=3), build=drive_belt),
    "control_board": dict(name="CONTROL BOARD", carry="pocket", scrap=dict(electronic=3), build=control_board),
    "door_seal": dict(name="DOOR SEAL", carry="hands", scrap=dict(rubber=5), build=door_seal),
    "washer_motor": dict(name="WASHER MOTOR", carry="hands", scrap=dict(metal=4, electronic=1), build=washer_motor),
    "washer_drum": dict(name="WASHER DRUM", carry="heave", scrap=dict(metal=9), build=washer_drum),
    "pallet": dict(name="PALLET", carry="heave", scrap=dict(wood=9), build=pallet),
    "perfectly_balanced": dict(name="THE PERFECTLY BALANCED WASHER", carry="drag", scrap=dict(metal=8, electronic=4, rubber=3),
                               build=perfectly_balanced, centrepiece=True),
}
