"""BOARD SILLY: the skate shop (mid tier). Items face +X; the origin is the centre of the base."""
import math

from lib import tr
from loot import CREAM, INK, METAL, METAL_L, RED, RUBBER, STEEL, WHITE, WOOD, WOOD_D, googly  # noqa: F401

SHOP = dict(name="BOARD SILLY", tier="mid")

PINK, CYAN, YELLOW, GREEN, ORANGE = "#ff4fa3", "#35cfe0", "#ffd23c", "#7ed957", "#f2871c"


def move(k, n0, M):
    """Move every part added since n0 (a group: build it at the origin, then place it)."""
    for p in k.parts[n0:]:
        p[0].transform(M)


def _wheel(k, col, R=0.075, w=0.06, seg=10, core=True):
    """A skate wheel round Z, centred on the origin."""
    k.cyl((0, 0, 0), R, R, w, col, seg=seg, bevel=R * 0.2)
    if core:
        k.cyl((0, 0, 0), R * 0.45, R * 0.45, w * 1.08, METAL_L, seg=8)  # the bearing
        k.cyl((0, 0, 0), R * 0.18, R * 0.18, w * 1.14, INK, seg=6)


def skate_wheels(k):
    for i, (col, dx, dy) in enumerate(((PINK, 0.0, 0.0), (CYAN, 0.012, -0.01), (YELLOW, -0.008, 0.012))):
        n0 = len(k.parts)
        _wheel(k, col, core=i == 2)  # only the top one's bearing shows
        move(k, n0, tr((dx - 0.035, dy, 0.031 + i * 0.062), (0, 0, i * 25)))
    n0 = len(k.parts)  # the fourth one leans on the stack
    _wheel(k, GREEN)
    move(k, n0, tr((0.105, 0.01, 0.083), (0, 68, 0)))
    return 0.05


def _truck(k):
    """A skateboard truck resting on its baseplate, the axle along Y."""
    k.box((0, 0, 0.007), (0.075, 0.095, 0.014), STEEL, bevel=0.004)
    k.cyl((0, 0, 0.028), 0.024, 0.02, 0.03, RED, seg=8)  # the bushing
    k.tube([(0, -0.10, 0.062), (0, -0.045, 0.06), (0, 0, 0.056), (0, 0.045, 0.06), (0, 0.10, 0.062)],
           [0.014, 0.02, 0.034, 0.02, 0.014], METAL, seg=6, steps=0)  # the hanger
    k.cyl((0, 0, 0.062), 0.008, 0.008, 0.28, METAL_L, r=(90, 0, 0), seg=6)  # the axle
    for s in (1, -1):
        k.cyl((0, s * 0.128, 0.062), 0.015, 0.015, 0.014, STEEL, r=(90, 0, 0), seg=6)
    k.cyl((0.012, 0, 0.094), 0.014, 0.014, 0.014, METAL_L, seg=6)  # the kingpin nut


def skate_trucks(k):
    n0 = len(k.parts)
    _truck(k)
    move(k, n0, tr((-0.045, 0.01, 0), (0, 0, 12)))
    n0 = len(k.parts)  # the other one has tipped onto an axle end
    _truck(k)
    move(k, n0, tr((0.075, -0.02, 0.014), (0, 0, -62)) @ tr((0, 0.047, 0)) @ tr(r=(-33, 0, 0)) @ tr((0, -0.047, 0)))
    for x, y, a in ((0.02, 0.135, 0), (-0.02, -0.15, 0)):  # loose bearings
        k.cyl((x, y, 0.011), 0.026, 0.026, 0.022, METAL_L, seg=8)
        k.cyl((x, y, 0.012), 0.012, 0.012, 0.024, INK, seg=6)
    return 0.04


def _deck(k, half, w, kick, ang, z0, thick, col, corner=None, n=6):
    """A skateboard deck: a flat middle (x = -half..half, y = -w..w) and two kicked-up ends. corner: the ends'
    corner radius (default: a full half-round)."""
    c = corner if corner is not None else w
    k.poly([(-half, -w, z0), (half, -w, z0), (half, w, z0), (-half, w, z0)], col, thick=thick)
    ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    out = [(0, -w)]
    for i in range(n + 1):  # the corner at -y
        a = -math.pi / 2 + i * (math.pi / 2) / n
        out.append((kick - c + c * math.cos(a), -w + c + c * math.sin(a)))
    for i in range(n + 1):
        a = i * (math.pi / 2) / n
        out.append((kick - c + c * math.cos(a), w - c + c * math.sin(a)))
    out.append((0, w))
    for s in (1, -1):
        pts = [(s * (half + u * ca), v, z0 + u * sa) for u, v in out]
        k.poly(pts if s > 0 else pts[::-1], col, thick=thick)


def _zigzag(k, y0, y1, x0, z, col, n, amp=0.04, wid=0.022, th=0.008, along="x"):
    """A painted zigzag of n strokes between y0 and y1 (or along x), centred on x0."""
    step = (y1 - y0) / n
    for i in range(n):
        a = math.degrees(math.atan2(2 * amp, step)) * (1 if i % 2 == 0 else -1)
        L = math.hypot(step, 2 * amp) + wid * 0.6
        c = y0 + (i + 0.5) * step
        if along == "x":
            k.box((c, x0, z), (L, wid, th), col, r=(0, 0, a))
        else:
            k.box((x0, c, z), (wid, L, th), col, r=(0, 0, -a))


def skate_deck(k):
    # upside down: the painted side up, resting on its nose and tail
    k_ang, th = -17, 0.014
    _deck(k, 0.165, 0.085, 0.135, k_ang, 0.04, th, WOOD)
    _zigzag(k, -0.115, 0.115, 0, 0.04 + th + 0.002, YELLOW, 4, amp=0.05, wid=0.03)
    _zigzag(k, -0.115, 0.115, 0, 0.04 + th + 0.004, RED, 4, amp=0.05, wid=0.011, th=0.008)
    for sx in (1, -1):  # the truck bolt holes
        for dx in (-0.02, 0.02):
            for dy in (-0.025, 0.025):
                k.box((sx * 0.14 + dx, dy, 0.04 + th), (0.012, 0.012, 0.004), INK)
    for s in (1, -1):  # a grin painted on the nose: two eyes
        k.cyl((0.205, s * 0.032, 0.046), 0.022, 0.022, 0.008, WHITE, r=(0, -k_ang, 0), seg=8)
        k.cyl((0.212, s * 0.028, 0.047), 0.01, 0.01, 0.008, INK, r=(0, -k_ang, 0), seg=6)
    k.box((-0.21, 0.0, 0.043), (0.05, 0.11, 0.006), WOOD_D, r=(0, k_ang, 0))  # the tail, scuffed to the ply
    return 0.03


def _shoe(k, col):
    """One huge high-top, toe to +X, the middle of the sole at the origin."""
    k.box((0, 0, 0.02), (0.30, 0.118, 0.04), WHITE, bevel=0.014)  # the fat sole
    k.box((0, 0, 0.012), (0.305, 0.122, 0.008), RED)  # a stripe round the sole
    k.sphere((0.092, 0, 0.055), (0.058, 0.058, 0.042), WHITE, seg=8)  # the rubber toe cap
    k.box((0.02, 0, 0.068), (0.17, 0.106, 0.07), col, bevel=0.025, smooth=True)
    k.box((-0.075, 0, 0.14), (0.125, 0.104, 0.19), col, bevel=0.03, smooth=True)  # the ankle
    k.cyl((-0.075, 0, 0.234), 0.04, 0.04, 0.006, INK, seg=8)  # the hole your foot goes in
    k.box((-0.005, 0, 0.185), (0.022, 0.07, 0.13), CREAM, r=(0, 22, 0), bevel=0.008)  # the tongue, flopped forward
    for i in range(4):  # the laces
        t = i / 3
        k.box((0.062 - t * 0.06, 0, 0.106 + t * 0.085), (0.014, 0.088, 0.012), WHITE, r=(0, -50, 0))
    for s in (1, -1):  # undone
        k.tube([(0.0, s * 0.045, 0.19), (0.03, s * 0.085, 0.13), (0.06 + s * 0.02, s * 0.10, 0.02),
                (0.13, s * 0.13, 0.008)], 0.007, WHITE, seg=4, steps=2)
        k.box((-0.05, s * 0.054, 0.10), (0.11, 0.008, 0.022), YELLOW, r=(0, -28, 0))  # a go-faster stripe
    k.box((-0.142, 0, 0.215), (0.012, 0.03, 0.05), YELLOW)  # the heel tab


def high_tops(k):
    n0 = len(k.parts)
    _shoe(k, RED)
    move(k, n0, tr((0.0, 0.10, 0), (0, 0, 10)))
    n0 = len(k.parts)  # the other one has fallen over
    _shoe(k, RED)
    move(k, n0, tr((0.03, -0.02, 0.061), (0, 0, -14)) @ tr(r=(90, 0, 0)))
    return 0.08


def light_up_helmet(k):
    shell, sx, sy, sz, zc = CYAN, 0.165, 0.135, 0.125, 0.065
    k.dome((0, 0, zc), (sx, sy, sz), shell, cut=-0.6, seg=12)
    k.dome((0, 0, zc), (sx * 1.03, sy * 1.03, sz), RUBBER, band=(-0.6, -0.4), seg=12)  # the rubber rim
    k.sphere((0, 0, 0.012), (sx * 0.84, sy * 0.84, 0.012), INK, seg=8)
    k.box((0.155, 0, 0.045), (0.07, 0.17, 0.014), RUBBER, r=(0, 12, 0), bevel=0.006)  # a stubby peak
    for s in (1, -1):  # vents
        for a in (55, 90, 125):
            ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
            el = math.radians(38)
            k.sphere((sx * ca * math.cos(el) * 0.95, s * sy * math.sin(el) * 0.95, zc + sz * sa * math.cos(el) * 0.95),
                     (0.026, 0.017, 0.006), INK, r=(s * -38, 0, 0), seg=6)
    # a mohawk of fairy lights along the crest
    crest = [(sx * math.cos(math.radians(a)), 0, zc + sz * math.sin(math.radians(a))) for a in range(15, 176, 20)]
    k.tube(crest, 0.012, RUBBER, seg=4, steps=0)
    for i, (x, y, z) in enumerate(crest[:-1]):
        nx, nz = x / sx, (z - zc) / sz
        col = (YELLOW, PINK, GREEN, "#ffffff")[i % 4]
        k.sphere((x + nx * 0.016, 0, z + nz * 0.016), (0.022, 0.022, 0.022), col, seg=6, glow=1.0)
    # the battery pack on the back, and its wire
    k.box((-0.16, 0, 0.055), (0.035, 0.07, 0.05), "#3d4150", r=(0, -14, 0), bevel=0.006)
    k.box((-0.181, 0.015, 0.06), (0.008, 0.016, 0.016), RED)
    k.tube([(-0.165, -0.02, 0.08), (-0.185, -0.03, 0.11), (-0.15, -0.012, 0.13)], 0.006, RED, seg=4, steps=2)
    for s in (1, -1):  # the chin strap, undone
        k.tube([(0.02, s * 0.125, 0.03), (0.05, s * 0.17, 0.008), (0.12, s * 0.20, 0.007), (0.20, s * 0.15, 0.007)],
               0.008, RUBBER, seg=4, steps=2)
    k.box((0.21, 0.145, 0.009), (0.035, 0.026, 0.016), YELLOW, r=(0, 0, -30))  # the buckle
    return 0.07


def the_commuter(k):
    # 2.2 m wide, 0.8 m long: four decks' worth, eight wheels, and somebody's briefcase
    z0, th = 0.20, 0.036
    _deck(k, 0.22, 1.10, 0.19, 20, z0, th, WOOD, corner=0.14, n=4)
    top = z0 + th
    for y in (-0.55, 0.0, 0.55):  # where the four decks were glued together
        k.box((0, y, top), (0.42, 0.014, 0.006), WOOD_D)
    _zigzag(k, -0.98, 0.98, 0, top + 0.003, YELLOW, 10, amp=0.13, wid=0.075, th=0.01, along="y")
    _zigzag(k, -0.98, 0.98, 0, top + 0.006, RED, 10, amp=0.13, wid=0.028, th=0.01, along="y")
    cols = (PINK, CYAN, YELLOW, GREEN)
    for sx in (1, -1):
        x = sx * 0.15
        k.cyl((x, 0, 0.088), 0.016, 0.016, 2.12, METAL_L, r=(90, 0, 0), seg=6)  # one very long axle
        k.tube([(x, -0.86, 0.09), (x, -0.68, 0.10), (x, -0.34, 0.09), (x, 0, 0.10), (x, 0.34, 0.09), (x, 0.68, 0.10),
                (x, 0.86, 0.09)], [0.025, 0.05, 0.03, 0.05, 0.03, 0.05, 0.025], METAL, seg=6, steps=0)  # the hanger
        for y in (-0.68, 0.0, 0.68):
            k.box((x, y, z0 - 0.012), (0.13, 0.17, 0.024), STEEL, bevel=0.006)  # baseplates
            k.cyl((x, y, 0.155), 0.04, 0.034, 0.07, RED, seg=8)  # bushings
            k.cyl((x - sx * 0.02, y, 0.122), 0.022, 0.022, 0.02, METAL_L, seg=6)
        for i, y in enumerate((-0.98, -0.36, 0.36, 0.98)):
            n0 = len(k.parts)
            _wheel(k, cols[(i + (sx > 0)) % 4], R=0.088, w=0.10, seg=12)
            move(k, n0, tr((x, y, 0.088), (90, 0, 0)))
            k.cyl((x, y + (0.062 if y > 0 else -0.062), 0.088), 0.026, 0.026, 0.018, STEEL, r=(90, 0, 0), seg=6)
    # the briefcase, held on with a bungee
    bx, by, bz = 0.0, 0.52, top
    k.box((bx, by, bz + 0.15), (0.13, 0.44, 0.30), "#4a3226", bevel=0.02)
    k.box((bx, by, bz + 0.215), (0.136, 0.446, 0.012), INK)
    for dy in (-0.13, 0.13):
        k.box((bx + 0.068, by + dy, bz + 0.20), (0.012, 0.05, 0.05), METAL_L, bevel=0.004)
    k.tube([(bx, by - 0.07, bz + 0.30), (bx, by - 0.05, bz + 0.35), (bx, by + 0.05, bz + 0.35), (bx, by + 0.07, bz + 0.30)],
           0.014, INK, seg=6, steps=0)
    k.tube([(bx + 0.14, by - 0.02, bz + 0.0), (bx + 0.075, by - 0.01, bz + 0.16), (bx + 0.06, by, bz + 0.31),
            (bx, by + 0.01, bz + 0.325), (bx - 0.06, by + 0.02, bz + 0.31), (bx - 0.075, by + 0.03, bz + 0.16),
            (bx - 0.14, by + 0.04, bz + 0.0)], 0.014, GREEN, seg=6, steps=0)
    for s in (1, -1):
        k.sphere((bx + s * 0.14, by + (-0.02 if s > 0 else 0.04), bz + 0.012), (0.024,) * 3, METAL_L, seg=6)
    # and a take-away coffee
    k.cyl((0.05, -0.62, top + 0.065), 0.034, 0.044, 0.13, WHITE, seg=10)
    k.cyl((0.05, -0.62, top + 0.065), 0.042, 0.046, 0.05, "#b57632", seg=10)
    k.cyl((0.05, -0.62, top + 0.137), 0.048, 0.048, 0.016, INK, seg=10)
    return 0.16


ITEMS = {
    "skate_wheels": dict(name="SKATE WHEELS", carry="pocket", scrap=dict(rubber=3), build=skate_wheels),
    "skate_trucks": dict(name="TRUCKS & BEARINGS", carry="pocket", scrap=dict(metal=3), build=skate_trucks),
    "skate_deck": dict(name="SKATE DECK", carry="hands", scrap=dict(wood=5), build=skate_deck),
    "high_tops": dict(name="HIGH-TOPS", carry="hands", scrap=dict(rubber=5), build=high_tops),
    "light_up_helmet": dict(name="LIGHT-UP HELMET", carry="hands", scrap=dict(electronic=3, rubber=2), build=light_up_helmet),
    "the_commuter": dict(name="THE COMMUTER", carry="drag", scrap=dict(wood=8, rubber=4, metal=3), build=the_commuter,
                         centrepiece=True),
}
