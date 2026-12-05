"""THE GOLDEN DUCK: the giant drag loot. About 1.1 m tall, facing +X here."""
from lib import Kit

GOLD, GOLD_D, BEAK, INK, WHITE = "#f7b81e", "#e09a12", "#f2671c", "#1c1a22", "#ffffff"


def build(style, path):
    k = Kit(style, seed=7)
    comic = style == "comic"
    # body: a fat teardrop, flat on the bottom so it sits and drags
    k.dome((0, 0, 0.36), (0.50, 0.38, 0.36), GOLD, cut=-0.82)
    k.cyl((0, 0, 0.066), 0.28, 0.30, 0.012, GOLD_D, seg=k.S["seg"])
    k.sphere((-0.40, 0, 0.50), (0.22, 0.20, 0.15), GOLD, r=(0, -38, 0))  # the tail, tipped up
    k.sphere((-0.56, 0, 0.64), (0.09, 0.10, 0.06), GOLD_D, r=(0, -50, 0))
    for s in (1, -1):  # wings
        k.sphere((-0.04, s * 0.36, 0.42), (0.25, 0.07, 0.17), GOLD_D, r=(s * 10, -14, 0))
        k.sphere((-0.20, s * 0.39, 0.47), (0.13, 0.05, 0.09), GOLD, r=(s * 10, -30, 0))
    # head and neck
    k.sphere((0.22, 0, 0.62), (0.20, 0.20, 0.20), GOLD)
    k.sphere((0.26, 0, 0.84), (0.28, 0.27, 0.26) if not comic else (0.27, 0.25, 0.27), GOLD)
    k.tube([(0.20, 0, 1.08), (0.17, 0, 1.15), (0.10, 0, 1.19), (0.06, 0, 1.15)], [0.035, 0.03, 0.025, 0.012], GOLD_D)
    # beak: two fat lips, a little open
    k.sphere((0.54, 0, 0.80), (0.17, 0.15, 0.055), BEAK, r=(0, -8, 0))
    k.sphere((0.51, 0, 0.74), (0.13, 0.12, 0.04), "#d9520f", r=(0, 10, 0))
    for s in (1, -1):  # eyes
        k.sphere((0.44, s * 0.15, 0.93), (0.05, 0.045, 0.065), INK)
        k.sphere((0.475, s * 0.165, 0.955), (0.016, 0.016, 0.02), WHITE)
    if style == "card":  # a price tag on string: it's loot
        k.tube([(0.20, 0.19, 0.64), (0.24, 0.30, 0.52), (0.22, 0.36, 0.40)], 0.006, "#e9e1cf", seg=5)
        k.box((0.22, 0.375, 0.32), (0.11, 0.012, 0.16), "#f1e7c8", r=(8, 0, 12))
        k.box((0.22, 0.383, 0.345), (0.07, 0.004, 0.022), "#b5362c", r=(8, 0, 12))
    return k.finish("duck", path, height_for_dirt=0.25)
