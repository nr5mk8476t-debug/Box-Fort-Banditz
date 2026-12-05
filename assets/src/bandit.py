"""A Bandit, standing (not rigged yet: this is the look test). Faces +X here.
toy = a chunky vinyl figure; card = rubber hose (noodle limbs, big gloves and shoes); comic = lanky and angular.
Content rule: nothing flat on the chest (no vests, panels, badges, prints or buttons)."""
import math

from lib import Kit

SKIN, JUMPER, TROUSERS, SHOE = "#f2b88a", "#2f8f83", "#2c3550", "#6a3d22"
GLOVE, HAT, HAT_D = "#ffffff", "#ffffff", "#bdbdbd"  # greys: these parts take the player's colour
MASK, INK, NOSE, POM = "#22202a", "#17151c", "#e98f6c", "#f6efe0"


def face(k, hx, hz, R, grin=True):
    """Mask, eyes, nose, grin and ears on a head of radius R centred at (hx, 0, hz)."""
    k.dome((hx, 0, hz), (R * 1.03,) * 3, MASK, band=(-0.02, 0.42))  # the bandit mask, right round the head
    for s in (1, -1):
        a = math.radians(24) * s
        ex, ey = hx + math.cos(a) * R * 0.93, math.sin(a) * R * 0.93
        k.sphere((ex, ey, hz + R * 0.20), (R * 0.13, R * 0.20, R * 0.30), "#ffffff", r=(0, 0, math.degrees(a)))
        k.sphere((ex + R * 0.09, ey * 0.98, hz + R * 0.16), (R * 0.07, R * 0.10, R * 0.16), INK, r=(0, 0, math.degrees(a)))
        k.sphere((hx - R * 0.05, s * R * 0.98, hz - R * 0.02), (R * 0.10, R * 0.07, R * 0.16), SKIN)  # ears
    k.sphere((hx + R * 1.02, 0, hz - R * 0.10), (R * 0.20, R * 0.19, R * 0.17), NOSE)
    if grin:  # a big open grin with a row of teeth
        k.sphere((hx + R * 0.78, 0, hz - R * 0.52), (R * 0.26, R * 0.44, R * 0.21), INK)
        k.sphere((hx + R * 0.86, 0, hz - R * 0.45), (R * 0.20, R * 0.35, R * 0.09), "#ffffff")


def beanie(k, hx, hz, R):
    k.dome((hx - R * 0.04, 0, hz + R * 0.30), (R * 1.06, R * 1.06, R * 0.92), HAT, cut=0.0, r=(0, -8, 0), team=True)
    k.ring((hx - R * 0.04, 0, hz + R * 0.32), R * 1.03, R * 0.14, HAT_D, rot3=(0, -8, 0), team=True)
    k.sphere((hx - R * 0.20, 0, hz + R * 1.26), (R * 0.26,) * 3, POM)


def glove(k, p, s, R=0.105):
    """A big white cartoon glove at p, fingers up; s = +1 left, -1 right."""
    x, y, z = p
    k.sphere(p, (R, R * 0.85, R * 1.05), GLOVE, team=True)
    k.ring((x, y, z - R * 0.95), R * 0.62, R * 0.24, GLOVE, n=10, team=True)
    for dx in (-0.06, 0.0, 0.06):
        k.tube([(x + dx, y, z + R * 0.5), (x + dx * 1.4, y + s * 0.01, z + R * 1.3), (x + dx * 1.7, y + s * 0.02, z + R * 1.85)],
               [R * 0.34, R * 0.34, R * 0.30], GLOVE, seg=8, team=True)
    k.tube([(x, y - s * 0.06, z), (x + 0.02, y - s * 0.14, z + 0.03), (x + 0.02, y - s * 0.17, z + 0.10)],
           [R * 0.34, R * 0.33, R * 0.28], GLOVE, seg=8, team=True)


def hose(k):
    hz, R = 1.22, 0.25
    for s in (1, -1):
        k.sphere((0.09, s * 0.16, 0.085), (0.23, 0.13, 0.085), SHOE)  # big shoes
        k.sphere((0.20, s * 0.16, 0.11), (0.13, 0.125, 0.10), SHOE)
        k.tube([(0.0, s * 0.10, 0.56), (-0.03, s * 0.17, 0.36), (0.0, s * 0.16, 0.15)], 0.048, TROUSERS)  # noodle legs
        k.ring((0.0, s * 0.16, 0.17), 0.055, 0.022, TROUSERS, n=10)
        k.tube([(0.0, s * 0.19, 0.95), (-0.02, s * 0.38, 0.84), (0.02, s * 0.54, 0.86), (0.06, s * 0.60, 1.02)],
               0.042, JUMPER)  # noodle arms, hands up: ta-da
        glove(k, (0.07, s * 0.61, 1.13), s)
    k.sphere((0, 0, 0.74), (0.21, 0.25, 0.28), JUMPER)  # a pear of a body
    k.sphere((0, 0, 0.60), (0.22, 0.26, 0.17), TROUSERS)
    k.sphere((0, 0, 0.94), (0.14, 0.19, 0.10), JUMPER)
    k.ring((0.01, 0, 1.01), 0.10, 0.035, JUMPER, n=12)  # roll neck
    k.sphere((0.02, 0, hz), (R, R * 1.02, R * 0.95), SKIN)
    face(k, 0.02, hz, R)
    beanie(k, 0.02, hz, R)


def toy(k):
    hz, R = 0.92, 0.30
    for s in (1, -1):
        k.box((0.04, s * 0.13, 0.05), (0.26, 0.18, 0.10), SHOE, bevel=0.04, smooth=True)
        k.cyl((0, s * 0.13, 0.20), 0.085, 0.085, 0.26, TROUSERS)
        k.tube([(0, s * 0.24, 0.56), (0.02, s * 0.31, 0.44), (0.05, s * 0.32, 0.34)], 0.07, JUMPER)
        k.sphere((0.06, s * 0.32, 0.28), (0.095,) * 3, GLOVE, team=True)
    k.box((0, 0, 0.46), (0.30, 0.40, 0.34), JUMPER, bevel=0.11, smooth=True)
    k.box((0, 0, 0.33), (0.31, 0.41, 0.10), TROUSERS, bevel=0.045, smooth=True)
    k.sphere((0.02, 0, hz), (R, R * 1.04, R * 0.94), SKIN)
    face(k, 0.02, hz, R)
    beanie(k, 0.02, hz, R)


def comic(k):
    hz, R = 1.42, 0.20
    for s in (1, -1):
        k.cyl((0.14, s * 0.15, 0.06), 0.085, 0.03, 0.42, SHOE, r=(0, 90, 0), seg=6)  # pointed shoes
        k.tube([(0, s * 0.10, 0.76), (0.05, s * 0.16, 0.42), (0.0, s * 0.15, 0.10)], [0.075, 0.05, 0.04], TROUSERS, seg=6)
        k.tube([(0, s * 0.27, 1.17), (-0.04, s * 0.42, 0.92), (0.12, s * 0.46, 0.72)], [0.065, 0.045, 0.05], JUMPER, seg=6)
        k.box((0.16, s * 0.47, 0.66), (0.16, 0.14, 0.17), GLOVE, r=(0, 20, s * 10), bevel=0.0, team=True)  # block fists
    k.cyl((0, 0, 1.00), 0.15, 0.30, 0.46, JUMPER, seg=8)  # wedge torso: wide shoulders, narrow waist
    k.cyl((0, 0, 0.74), 0.17, 0.15, 0.10, TROUSERS, seg=8)
    k.cyl((0, 0, 1.25), 0.075, 0.06, 0.10, SKIN, seg=6)
    k.sphere((0.02, 0, hz), (R, R * 0.95, R * 1.12), SKIN)
    k.cyl((0.08, 0, hz - R * 0.95), 0.11, 0.06, 0.16, SKIN, seg=6, r=(0, 160, 0))  # a lantern jaw
    face(k, 0.02, hz, R, grin=True)
    beanie(k, 0.02, hz + 0.02, R)


def build(style, path):
    k = Kit(style, seed=3)
    {"toy": toy, "card": hose, "comic": comic}[style](k)
    return k.finish("bandit", path, height_for_dirt=0.2)
