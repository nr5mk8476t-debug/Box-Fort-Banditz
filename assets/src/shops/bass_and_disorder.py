"""BASS & DISORDER: the music shop (mid). Items face +X; the origin is the centre of the base."""
import math

from loot import CREAM, GOLD_L, INK, METAL, METAL_L, RED, RUBBER, STEEL, WHITE, WOOD, WOOD_D
from mathutils import Matrix, Vector

from lib import rot

SHOP = dict(name="BASS & DISORDER", tier="mid")

BRASS, BRASS_D, MAPLE, BLUE, YELLOW = "#dd9f1e", "#b87c14", "#dcb67c", "#3fa7d6", "#ffd23c"
TOLEX, CLOTH, CONE = "#30313a", "#b3a27c", "#4b4d58"


def eye(k, p, R, s=1, look=(0.4, 0.3), seg=6):
    x, y, z = p
    k.sphere(p, (R * 0.7, R, R), WHITE, seg=seg)
    k.sphere((x + R * 0.5, y + s * look[0] * R * 0.4, z + look[1] * R * 0.4), (R * 0.3, R * 0.45, R * 0.45), INK, seg=seg)


def xf(k, n0, M):
    """Move every part added since n0."""
    for part in k.parts[n0:]:
        part[0].transform(M)


def settle(k, n0):
    """Drop (or lift) the parts added since n0 so the lowest point is on the ground."""
    z = min(v.co.z for part in k.parts[n0:] for v in part[0].vertices)
    xf(k, n0, Matrix.Translation((0, 0, -z)))
    return Matrix.Translation((0, 0, -z))


def slab(k, pts, lo, hi, col, axis=2, **kw):
    """A flat shape (pts) made into a slab between lo and hi on `axis`."""
    me = k.poly(pts, col, thick=hi - lo, **kw)
    d = lo - min(v.co[axis] for v in me.vertices)
    if abs(d) > 1e-6:
        v = [0, 0, 0]
        v[axis] = d
        me.transform(Matrix.Translation(v))
    return me


def jack(k, p, d, grip):
    """A fat jack plug at p, pointing along d (a unit vector)."""
    p, d = Vector(p), Vector(d)
    r = d.to_track_quat("Z", "Y").to_euler()
    r = tuple(math.degrees(a) for a in r)
    k.cyl(tuple(p + d * 0.04), 0.022, 0.019, 0.08, grip, r=r, seg=6)
    k.cyl(tuple(p + d * 0.085), 0.016, 0.016, 0.012, METAL, r=r, seg=6)
    k.cyl(tuple(p + d * 0.125), 0.0095, 0.0095, 0.07, METAL_L, r=r, seg=6)
    k.cyl(tuple(p + d * 0.17), 0.012, 0.003, 0.022, METAL_L, r=r, seg=6)


def audio_lead(k):
    for i, (dx, dy) in enumerate(((0, 0), (0.008, -0.006), (-0.006, 0.006))):
        k.ring((dx, dy, 0.012 + i * 0.021), 0.092 - i * 0.004, 0.012, RUBBER, n=11, seg=5)
    k.box((-0.09, 0, 0.034), (0.03, 0.035, 0.075), RED, bevel=0.004)  # the tie
    # one plug stands up in the middle, the other has got out
    k.tube([(0.07, 0.05, 0.058), (0.05, 0.02, 0.03), (0.0, 0.0, 0.012)], 0.011, RUBBER, seg=5, steps=0)
    jack(k, (0, 0, 0.0), (0, 0, 1), RED)
    k.tube([(0.06, -0.07, 0.014), (0.11, -0.10, 0.02), (0.125, -0.105, 0.022)], 0.011, RUBBER, seg=5, steps=0)
    jack(k, (0.115, -0.103, 0.022), (0.94, -0.34, 0.0), BLUE)
    return 0.04


def drum_pad(k):
    # a stubby tripod
    for i in range(3):
        a = math.radians(i * 120 + 60)
        c, s = math.cos(a), math.sin(a)
        k.tube([(0.02 * c, 0.02 * s, 0.14), (0.19 * c, 0.19 * s, 0.02)], 0.014, METAL, seg=5, steps=0)
        k.cyl((0.19 * c, 0.19 * s, 0.014), 0.024, 0.02, 0.028, RUBBER, seg=6)
    k.cyl((0, 0, 0.16), 0.024, 0.024, 0.16, METAL_L, seg=8)
    k.cyl((0, 0, 0.13), 0.036, 0.036, 0.04, STEEL, seg=8)
    k.box((0.04, 0, 0.13), (0.05, 0.012, 0.02), STEEL)  # the wing nut
    n0 = len(k.parts)
    k.cyl((0, 0, 0.0), 0.05, 0.19, 0.03, STEEL, seg=12)
    k.cyl((0, 0, 0.032), 0.215, 0.215, 0.04, RUBBER, seg=14)
    k.cyl((0, 0, 0.056), 0.185, 0.18, 0.012, BLUE, seg=14)  # the bouncy bit
    # one drumstick, and one drumstick
    k.cyl((0.0, -0.03, 0.074), 0.011, 0.007, 0.40, MAPLE, r=(90, 0, 28), seg=6)
    k.sphere((0.094, -0.207, 0.074), (0.014, 0.014, 0.012), MAPLE, seg=6)
    k.tube([(-0.15, -0.09, 0.078), (-0.06, -0.035, 0.08)], 0.012, CREAM, seg=6, steps=0)  # the bone
    k.tube([(-0.075, -0.045, 0.08), (-0.03, -0.015, 0.088), (0.035, 0.025, 0.098), (0.09, 0.058, 0.096), (0.118, 0.075, 0.09)],
           [0.016, 0.042, 0.06, 0.05, 0.02], "#b8651e", seg=8, steps=2)
    for dy in (0.013, -0.013):
        k.sphere((-0.158 - dy * 0.5, -0.095 + dy, 0.078), (0.018,) * 3, CREAM, seg=6)
    xf(k, n0, Matrix.Translation((0, 0, 0.245)) @ rot(0, 14, 0))
    return 0.1


def mixer(k):
    D, W, hb, hf = 0.36, 0.50, 0.11, 0.045
    a = math.atan2(hb - hf, D)
    ad = math.degrees(a)
    slab(k, [(-D / 2, 0, 0), (D / 2, 0, 0), (D / 2, 0, hf), (-D / 2, 0, hb)], -W / 2, W / 2, "#383a45", axis=1)
    for s in (1, -1):  # metal cheeks
        slab(k, [(-D / 2 - 0.01, 0, 0), (D / 2 + 0.01, 0, 0), (D / 2 + 0.01, 0, hf + 0.012), (-D / 2 - 0.01, 0, hb + 0.012)],
             s * (W / 2 + 0.012) - 0.012, s * (W / 2 + 0.012) + 0.012, METAL, axis=1)

    def top(u, y, h=0.0):
        """A point on the sloping top: u from the back edge, h above it."""
        return (-D / 2 + u * math.cos(a) + h * math.sin(a), y, hb - u * math.sin(a) + h * math.cos(a))

    cols = (RED, YELLOW, BLUE)
    for i in range(6):
        y = -W / 2 + 0.05 + i * 0.062
        for j, u in enumerate((0.035, 0.085, 0.135)):
            k.cyl(top(u, y, 0.012), 0.016, 0.013, 0.024, cols[j], r=(0, ad, 0), seg=6)
        k.box(top(0.255, y, 0.001), (0.15, 0.009, 0.006), INK, r=(0, ad, 0))
        if i == 3:  # this one pinged off: a spring where the fader was
            pts = [top(0.26 + 0.004 * math.cos(n * 1.9), y + 0.012 * math.sin(n * 1.9), 0.004 + n * 0.011) for n in range(8)]
            k.tube(pts, 0.004, METAL_L, seg=4, steps=0)
        else:
            u = 0.20 + ((i * 37) % 11) * 0.011
            k.box(top(u, y, 0.012), (0.03, 0.03, 0.024), CREAM if i != 1 else RED, r=(0, ad, 0), bevel=0.004)
    k.box((0.27, 0.03, 0.013), (0.03, 0.03, 0.024), CREAM, r=(90, 0, 35), bevel=0.004)  # ... and where it landed
    k.box((0.27, 0.03, 0.013), (0.01, 0.036, 0.008), INK, r=(90, 0, 35))
    # the master end: meters, one big knob
    y = W / 2 - 0.055
    k.box(top(0.06, y, 0.004), (0.085, 0.07, 0.01), INK, r=(0, ad, 0))
    for n, (c, w) in enumerate((("#7dff8a", 0.05), ("#7dff8a", 0.065))):
        k.box(top(0.065 - w / 2 + 0.03, y - 0.015 + n * 0.03, 0.011), (w, 0.016, 0.006), c, r=(0, ad, 0), glow=1.0)
    k.box(top(0.03, y + 0.015, 0.011), (0.014, 0.016, 0.006), RED, r=(0, ad, 0), glow=1.0)  # in the red
    k.cyl(top(0.17, y, 0.018), 0.036, 0.03, 0.036, METAL_L, r=(0, ad, 0), seg=10)
    k.box(top(0.155, y, 0.038), (0.03, 0.008, 0.006), INK, r=(0, ad, 0))
    k.box(top(0.28, y, 0.012), (0.04, 0.04, 0.024), RED, r=(0, ad, 0), bevel=0.004)
    # a lead out of the back
    k.tube([(-0.18, -0.10, 0.06), (-0.24, -0.12, 0.012), (-0.28, -0.04, 0.012), (-0.25, 0.04, 0.012)], 0.009, RUBBER, seg=5)
    return 0.05


def guitar(k):
    n0 = len(k.parts)
    # built lying on its back (the neck along +Y), then stood on its two spikes
    slab(k, [(0.0, 0.07, 0), (0.15, 0.0, 0), (0.09, 0.15, 0), (0.17, 0.30, 0), (0.04, 0.25, 0), (-0.04, 0.25, 0),
             (-0.11, 0.33, 0), (-0.08, 0.16, 0), (-0.15, 0.0, 0)], 0, 0.045, WOOD)
    slab(k, [(0.0, 0.085, 0), (0.115, 0.03, 0), (0.07, 0.15, 0), (0.115, 0.255, 0), (0.035, 0.225, 0), (0.035, 0.11, 0)],
         0.045, 0.052, RED)  # a scratch plate shaped like a bolt
    for y in (0.135, 0.195):
        k.box((-0.002, y, 0.052), (0.066, 0.022, 0.014), METAL_L, bevel=0.003)
    k.box((-0.002, 0.092, 0.052), (0.075, 0.02, 0.02), METAL, bevel=0.003)  # the bridge
    for x, y in ((0.085, 0.085), (0.105, 0.05)):
        k.cyl((x, y, 0.058), 0.014, 0.012, 0.016, INK, seg=6)
    k.box((0, 0.39, 0.036), (0.05, 0.31, 0.024), MAPLE, bevel=0.004)  # the neck
    k.box((0, 0.385, 0.05), (0.044, 0.29, 0.006), WOOD_D)
    for i in range(6):
        k.box((0, 0.27 + i * 0.047, 0.053), (0.046, 0.006, 0.006), METAL_L)
    slab(k, [(0.03, 0.53, 0), (0.05, 0.565, 0), (-0.045, 0.66, 0), (-0.03, 0.53, 0)], 0.018, 0.042, WOOD)  # the pointy head
    for i in range(3):
        k.cyl((0.035 - i * 0.03, 0.572 + i * 0.03, 0.03), 0.008, 0.008, 0.04, METAL_L, seg=5)
        k.sphere((0.052 - i * 0.03, 0.586 + i * 0.03, 0.02), (0.014, 0.014, 0.008), METAL, seg=6)
    for x in (-0.018, -0.006, 0.006):
        k.tube([(x, 0.092, 0.064), (x * 0.8, 0.54, 0.057)], 0.0032, METAL_L, seg=4, steps=0)
    # the top string has had enough
    k.tube([(0.018, 0.092, 0.064), (0.03, 0.20, 0.075), (0.07, 0.31, 0.12), (0.13, 0.37, 0.16), (0.16, 0.33, 0.20),
            (0.13, 0.29, 0.19), (0.12, 0.32, 0.16)], 0.0035, METAL_L, seg=4, steps=3)
    k.tube([(0.014, 0.54, 0.057), (0.03, 0.50, 0.08), (0.05, 0.51, 0.10), (0.045, 0.53, 0.09)], 0.0035, METAL_L, seg=4, steps=2)
    B = Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # local z -> X (the front), x -> Y, y -> Z (up)
    M = rot(0, -15, 0) @ Matrix.Scale(0.92, 4) @ B
    xf(k, n0, M)
    M = settle(k, n0) @ M
    # a wire prop behind it
    top = M @ Vector((0, 0.27, 0.0))
    k.tube([tuple(top), (top.x - 0.02, 0, top.z - 0.04), (top.x - 0.13, 0, 0.012)], 0.008, METAL, seg=5, steps=0)
    k.tube([(top.x - 0.13, -0.07, 0.01), (top.x - 0.13, 0.07, 0.01)], 0.01, RUBBER, seg=5, steps=0)
    return 0.12


def amplifier(k):
    W, D, H = 0.70, 0.34, 0.62
    for sx in (0.12, -0.12):
        for sy in (0.28, -0.28):
            k.cyl((sx, sy, 0.02), 0.035, 0.03, 0.04, RUBBER, seg=6)
    k.box((0, 0, 0.03 + H / 2), (D, W, H), TOLEX, bevel=0.03)
    k.box((D / 2, 0, 0.265), (0.016, W - 0.08, 0.40), CLOTH, bevel=0.01)  # the grille cloth
    k.ring((D / 2 + 0.006, 0, 0.265), 0.15, 0.008, "#9a8a66", rot3=(0, 90, 0), n=14, seg=4)  # where the cone pushes at it
    k.box((D / 2 + 0.002, 0, 0.56), (0.016, W - 0.06, 0.10), METAL_L, bevel=0.006)  # the control panel
    for s in (1, -1):  # metal corners
        for z in (0.045, 0.635):
            for x in (D / 2 - 0.02, -D / 2 + 0.02):
                k.box((x, s * (W / 2 - 0.02), z), (0.06, 0.06, 0.05), METAL, bevel=0.012)
    k.sphere((D / 2 + 0.012, W / 2 - 0.08, 0.56), (0.016, 0.022, 0.022), "#ff5a4a", seg=8, glow=1.0)  # it's on
    k.cyl((D / 2 + 0.01, W / 2 - 0.08, 0.56), 0.03, 0.03, 0.008, STEEL, r=(0, 90, 0), seg=8)
    for i in range(4):  # sensible dials
        y = W / 2 - 0.18 - i * 0.085
        k.cyl((D / 2 + 0.022, y, 0.555), 0.03, 0.025, 0.03, INK, r=(0, 90, 0), seg=8)
        k.box((D / 2 + 0.039, y, 0.555), (0.006, 0.008, 0.04), CREAM, r=(40 - i * 55, 0, 0))
    # ... and the one that goes past ten: the numbers run off the panel
    y = -W / 2 + 0.13
    k.cyl((D / 2 + 0.03, y, 0.545), 0.062, 0.052, 0.045, INK, r=(0, 90, 0), seg=10)
    k.box((D / 2 + 0.055, y, 0.545), (0.008, 0.014, 0.085), RED, r=(118, 0, 0))
    for n in range(11):
        a = math.radians(-130 + n * 26)
        col = INK if n < 6 else RED
        sz = 0.02 if n < 6 else 0.02 + (n - 5) * 0.006
        k.box((D / 2 + 0.012, y - 0.095 * math.sin(a), 0.545 + 0.095 * math.cos(a)), (0.008, 0.012, sz), col,
              r=(math.degrees(a), 0, 0))
    # the handle, and the lead
    k.tube([(0, -0.13, 0.65), (0, -0.09, 0.70), (0, 0.09, 0.70), (0, 0.13, 0.65)], 0.018, RUBBER, seg=6, steps=2)
    for s in (1, -1):
        k.box((0, s * 0.14, 0.655), (0.06, 0.04, 0.02), METAL_L, bevel=0.004)
    k.tube([(-0.17, 0.2, 0.12), (-0.26, 0.24, 0.02), (-0.34, 0.14, 0.015), (-0.30, 0.0, 0.015), (-0.36, -0.10, 0.015)],
           0.012, RUBBER, seg=5)
    k.cyl((-0.385, -0.135, 0.018), 0.02, 0.02, 0.07, RED, r=(90, 0, -36), seg=6)
    k.cyl((-0.42, -0.183, 0.018), 0.009, 0.009, 0.06, METAL_L, r=(90, 0, -36), seg=5)
    return 0.2


def speaker_cabinet(k):
    W, D, H = 0.56, 0.42, 1.0
    k.box((0, 0, H / 2 + 0.02), (D, W, H), WOOD, bevel=0.03)
    for sx in (0.14, -0.14):
        for sy in (0.2, -0.2):
            k.cyl((sx, sy, 0.012), 0.04, 0.035, 0.03, RUBBER, seg=6)
    k.box((D / 2, 0, H / 2 + 0.02), (0.014, W - 0.07, H - 0.07), WOOD_D, bevel=0.006)  # the baffle
    x = D / 2 + 0.008
    for z, poked in ((0.70, False), (0.31, True)):
        k.cyl((x, 0, z), 0.20, 0.20, 0.012, CONE, r=(0, 90, 0), seg=14)
        k.ring((x + 0.008, 0, z), 0.195, 0.022, RUBBER, rot3=(0, 90, 0), n=14, seg=6)
        k.ring((x + 0.006, 0, z), 0.12, 0.007, "#3b3d47", rot3=(0, 90, 0), n=12, seg=4)
        if not poked:
            k.sphere((x + 0.004, 0, z), (0.035, 0.07, 0.07), "#6a6d7a", seg=10)
        else:  # someone's put a drumstick through this one
            k.cyl((x + 0.008, 0.02, z - 0.01), 0.075, 0.06, 0.006, INK, r=(0, 90, 0), seg=7)
            for a in range(0, 360, 51):
                r = math.radians(a + 10)
                k.box((x + 0.008, 0.02 + 0.105 * math.sin(r), z - 0.01 + 0.105 * math.cos(r)), (0.006, 0.012, 0.09), INK,
                      r=(-a - 10, 0, 0))
            k.cyl((x + 0.13, 0.05, z + 0.04), 0.008, 0.015, 0.30, "#dcb67c", r=(-12, 76, 0), seg=6)
            k.sphere((x + 0.275, 0.085, z + 0.075), (0.02, 0.016, 0.016), "#dcb67c", seg=6)
    k.cyl((x, 0.15, 0.935), 0.05, 0.05, 0.012, METAL, r=(0, 90, 0), seg=10)  # the tweeter
    k.sphere((x + 0.004, 0.15, 0.935), (0.02, 0.03, 0.03), METAL_L, seg=8)
    k.cyl((x, -0.16, 0.935), 0.04, 0.04, 0.008, INK, r=(0, 90, 0), seg=8)  # the port
    k.cyl((x + 0.012, -0.02, 0.94), 0.028, 0.024, 0.024, STEEL, r=(0, 90, 0), seg=8)  # volume
    k.box((x + 0.026, -0.02, 0.94), (0.006, 0.008, 0.04), CREAM, r=(140, 0, 0))
    # the back: a plate, two terminals and a lead
    k.box((-D / 2, 0, 0.30), (0.012, 0.20, 0.14), METAL, bevel=0.004)
    k.cyl((-D / 2 - 0.015, 0.04, 0.30), 0.018, 0.018, 0.03, RED, r=(0, 90, 0), seg=6)
    k.cyl((-D / 2 - 0.015, -0.04, 0.30), 0.018, 0.018, 0.03, INK, r=(0, 90, 0), seg=6)
    k.tube([(-D / 2 - 0.03, 0.04, 0.30), (-0.32, 0.08, 0.10), (-0.36, 0.20, 0.015), (-0.26, 0.30, 0.015)], 0.011, RUBBER, seg=5)
    for s in (1, -1):  # carry handles
        k.box((0, s * (W / 2), 0.72), (0.16, 0.012, 0.08), INK)
        k.tube([(-0.06, s * (W / 2 + 0.008), 0.72), (0.06, s * (W / 2 + 0.008), 0.72)], 0.012, METAL_L, seg=5, steps=0)
    return 0.3


def stealth_tuba(k):
    oy = -0.22  # the bell's centre
    y1 = 0.50  # the outer branch
    # the big branch: bell on the floor, up, over the top and down the other side
    k.tube([(0, oy, 0.0), (0, oy, 0.05), (0, oy, 0.14), (0, oy, 0.30), (0, oy, 0.62), (0, oy, 1.05), (0, oy + 0.01, 1.42),
            (0, oy + 0.14, 1.68), (0, 0.14, 1.77), (0, y1 - 0.12, 1.68), (0, y1, 1.42), (0, y1, 1.0), (0, y1, 0.70),
            (0, y1 - 0.08, 0.50), (0, y1 - 0.24, 0.42)],
           [0.50, 0.40, 0.28, 0.205, 0.165, 0.135, 0.125, 0.115, 0.108, 0.10, 0.092, 0.084, 0.078, 0.074, 0.07],
           BRASS, seg=12, steps=3)
    k.ring((0, oy, 0.022), 0.50, 0.024, GOLD_L, n=18, seg=6)  # a gold rim, for the price
    k.ring((0, oy, 0.40), 0.20, 0.016, GOLD_L, n=14, seg=5)
    k.ring((0, y1, 0.95), 0.088, 0.014, GOLD_L, n=10, seg=5)
    # the little branch: round the front to the valves
    k.tube([(0, y1 - 0.24, 0.42), (0.12, y1 - 0.36, 0.44), (0.23, y1 - 0.36, 0.58), (0.25, y1 - 0.34, 0.80)],
           [0.07, 0.064, 0.056, 0.05], BRASS_D, seg=8, steps=3)
    vx = 0.25
    for i in range(3):  # three valves, their caps, their loops
        y = 0.05 + i * 0.105
        k.cyl((vx, y, 0.98), 0.042, 0.042, 0.36, METAL_L, seg=8)
        k.cyl((vx, y, 1.165), 0.048, 0.048, 0.03, METAL, seg=8)
        k.cyl((vx, y, 0.795), 0.048, 0.04, 0.03, METAL, seg=8)
        k.cyl((vx, y, 1.22), 0.012, 0.012, 0.09, METAL, seg=5)
        k.cyl((vx, y, 1.275), 0.036, 0.036, 0.02, CREAM, seg=8)
        h = 0.20 + i * 0.09
        k.tube([(vx + 0.03, y, 1.04), (vx + 0.13, y, 1.04), (vx + 0.17, y, 1.04 - h / 2), (vx + 0.13, y, 1.04 - h),
                (vx + 0.03, y, 1.04 - h)], 0.026, METAL, seg=6, steps=2)
    k.tube([(vx, 0.01, 0.92), (vx, 0.33, 0.92)], 0.03, BRASS_D, seg=6, steps=0)
    k.tube([(vx, 0.02, 1.1), (0.05, oy + 0.1, 1.1)], 0.022, METAL, seg=5, steps=0)
    # the lead pipe and the mouthpiece
    k.tube([(vx, 0.27, 1.08), (vx - 0.04, 0.38, 1.16), (vx - 0.04, 0.40, 1.36), (vx + 0.08, 0.36, 1.50), (vx + 0.20, 0.33, 1.54)],
           [0.03, 0.028, 0.026, 0.024, 0.022], METAL, seg=6, steps=3)
    k.cyl((vx + 0.26, 0.315, 1.548), 0.022, 0.06, 0.10, METAL_L, r=(0, 82, -14), seg=8)
    for z in (0.72, 1.36):  # braces
        k.tube([(0, oy + 0.1, z), (0, y1 - 0.06, z)], 0.02, METAL, seg=5, steps=0)
    # stealth: the mask
    zm = 1.30
    k.cyl((0, oy + 0.006, zm), 0.155, 0.148, 0.21, INK, seg=12)
    for s in (1, -1):
        eye(k, (0.13, oy + 0.006 + s * 0.07, zm), 0.07, s, look=(0.9, -0.2), seg=10)
    k.box((-0.165, oy, zm), (0.06, 0.08, 0.08), INK, bevel=0.01)  # the knot
    k.box((-0.23, oy - 0.05, zm - 0.08), (0.02, 0.07, 0.22), INK, r=(20, 25, 0))
    k.box((-0.23, oy + 0.05, zm - 0.06), (0.02, 0.07, 0.18), INK, r=(-25, 30, 0))
    return 0.35


ITEMS = {
    "audio_lead": dict(name="AUDIO LEAD", carry="pocket", scrap=dict(rubber=2, electronic=1), build=audio_lead),
    "drum_pad": dict(name="DRUM PAD", carry="hands", scrap=dict(rubber=4, metal=1), build=drum_pad),
    "mixer": dict(name="MIXING DESK", carry="hands", scrap=dict(electronic=4, metal=1), build=mixer),
    "guitar": dict(name="GUITAR", carry="hands", scrap=dict(wood=4, metal=1), build=guitar),
    "amplifier": dict(name="AMPLIFIER", carry="heave", scrap=dict(electronic=6, metal=3), build=amplifier),
    "speaker_cabinet": dict(name="SPEAKER CABINET", carry="heave", scrap=dict(wood=6, electronic=3), build=speaker_cabinet),
    "stealth_tuba": dict(name="THE STEALTH EDITION TUBA", carry="drag", scrap=dict(metal=12, luxury=3), build=stealth_tuba,
                         centrepiece=True),
}
