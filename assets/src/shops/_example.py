"""An example shop file (not built: its name starts with _). Copy its shape."""
from lib import Kit  # noqa: F401
from loot import METAL, RED, RUBBER, googly  # noqa: F401  (shared colours and the googly eye)

SHOP = dict(name="EXAMPLE STORE", tier="low")


def mallet(k):
    k.cyl((0, 0, 0.06), 0.06, 0.06, 0.12, RUBBER, r=(90, 0, 0), seg=10)  # the head, lying on its side
    k.cyl((-0.16, 0, 0.06), 0.016, 0.02, 0.30, "#8f5d36", r=(0, 90, 0), seg=6)  # the handle
    k.ring((-0.02, 0, 0.06), 0.022, 0.008, RED, rot3=(0, 90, 0), n=8)
    return 0.05  # how high the painted ground-grime reaches (m); about a third of the item's height


ITEMS = {
    "rubber_mallet": dict(name="RUBBER MALLET", carry="pocket", scrap=dict(rubber=2, wood=1), build=mallet),
}
