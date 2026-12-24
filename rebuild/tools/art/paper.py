#!/usr/bin/env python3
"""THE SCRAPS (RB31.5): paper, a builder's quote pad, denim pockets, price tags, marker strokes and a rubber stamp, made as real textures (fibre, stains, uneven ink) rather
than drawn as shapes. `python3 tools/art/paper.py src/art` writes them. Needs numpy and Pillow; the game only loads the finished pictures."""
import sys, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
OUT = sys.argv[1] if len(sys.argv) > 1 else "src/art"; R = np.random.default_rng(41)
def noise(w, h, cell, seed):
    r = np.random.default_rng(seed); a = r.random((max(2, math.ceil(h / cell) + 2), max(2, math.ceil(w / cell) + 2))).astype("f4")
    return np.asarray(Image.fromarray(a, "F").resize((w, h), Image.BICUBIC))
def fractal(w, h, cell, seed, n=4):
    t = sum(noise(w, h, max(1.5, cell / 2 ** i), seed + i) / 2 ** i for i in range(n)); return (t - t.min()) / (t.max() - t.min())
def fibres(w, h, n, seed, lo=6, hi=34):
    im = Image.new("L", (w, h), 128); d = ImageDraw.Draw(im); r = np.random.default_rng(seed)
    for _ in range(n):
        x, y, a, l = r.random() * w, r.random() * h, r.random() * 6.3, r.uniform(lo, hi); b = a + r.uniform(-.9, .9)
        d.line([(x, y), (x + math.cos(a) * l / 2, y + math.sin(a) * l / 2), (x + math.cos(a) * l / 2 + math.cos(b) * l / 2, y + math.sin(a) * l / 2 + math.sin(b) * l / 2)], fill=int(r.choice([96, 108, 152, 164])), width=1)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(.5))).astype("f4") / 128 - 1
def save(arr, alpha, name, q=88):
    a = np.clip(arr, 0, 255).astype("u1"); im = Image.fromarray(a, "RGB")
    if alpha is not None: im.putalpha(Image.fromarray(np.clip(alpha * 255, 0, 255).astype("u1"), "L"))
    im.save(f"{OUT}/{name}.webp", quality=q, method=6)
def paper(w, h, rgb, seed, rough=1.0):
    base = np.ones((h, w, 3), "f4") * np.array(rgb, "f4"); g = (fractal(w, h, 260, seed) - .5) * 13 * rough + (fractal(w, h, 9, seed + 9, 2) - .5) * 9 * rough + fibres(w, h, w * h // 900, seed) * 22 * rough + (np.random.default_rng(seed).random((h, w)) - .5) * 5
    return base + g[..., None] * np.array([1, .98, .9], "f4")
def torn(w, h, m, seed, amp=5.0, sides="tblr", cell=46):
    """how much of the sheet is there: 1 inside, 0 outside, with a torn edge on the named sides"""
    y, x = np.mgrid[0:h, 0:w].astype("f4"); n = fractal(w, h, cell, seed, 5) * amp * 2; d = np.full((h, w), 1e4, "f4")
    for s, v in (("t", y), ("b", h - 1 - y), ("l", x), ("r", w - 1 - x)): d = np.minimum(d, v - m - (n if s in sides else 0))
    return d
def crease(a, line, w, h, k=9):
    y, x = np.mgrid[0:h, 0:w].astype("f4"); (x0, y0, x1, y1) = line; l = math.hypot(x1 - x0, y1 - y0); d = ((x - x0) * (y1 - y0) - (y - y0) * (x1 - x0)) / l + (noise(w, h, 40, 5) - .5) * 3
    a += (np.exp(-(d / 1.3) ** 2) * k - np.exp(-((d - 3) / 3.5) ** 2) * k * 1.1)[..., None]
def ring(a, cx, cy, r, w, h, k=1.0):
    y, x = np.mgrid[0:h, 0:w].astype("f4"); d = np.hypot(x - cx, y - cy) + (noise(w, h, 60, 77) - .5) * 5; m = np.exp(-((d - r) / 3.2) ** 2) * (.35 + .65 * noise(w, h, 90, 78)) + np.exp(-((d - r + 9) / 9) ** 2) * .22 * noise(w, h, 50, 79); a -= m[..., None] * np.array([34, 58, 84], "f4") * k
# ---- the page the bandit writes on: the back of somebody's poster, folded in four and carried about
w, h = 1640, 930; a = paper(w, h, (240, 229, 203), 3); crease(a, (w * .505, 0, w * .498, h), w, h, 10); crease(a, (0, h * .52, w, h * .512), w, h, 7); ring(a, w * .955, h * .80, 74, w, h, .8)
d = torn(w, h, 2, 6, 4.5); e = np.clip(d / 9, 0, 1); a -= ((1 - e) * 30)[..., None]; edge = (d > 0) & (d < 3.2); a[edge] = a[edge] * .4 + 255 * .6; save(a, np.clip(d, 0, 1), "page", 84)
# ---- Dodgy Dave's quote pad: yellow, ruled, the stub torn off along the top
w, h = 900, 1000; a = paper(w, h, (246, 218, 128), 21, .8); d = torn(w, h, 2, 25, 3.5, "tr", 22)
im = Image.fromarray(np.clip(a, 0, 255).astype("u1")); g = ImageDraw.Draw(im); a = np.asarray(im).astype("f4").copy()
y, x = np.mgrid[0:h, 0:w].astype("f4"); perf = ((x % 26) < 13) & (np.abs(y - 15) < 1.6); a[perf] -= 70; a -= (np.clip(1 - d / 10, 0, 1) * 24)[..., None]; crease(a, (0, h * .66, w, h * .64), w, h, 7); save(a, np.clip(d, 0, 1), "quote", 86)
# ---- a strip of squared paper out of an exercise book, for ideas
w, h = 1500, 260; a = paper(w, h, (236, 235, 224), 33, .7); y, x = np.mgrid[0:h, 0:w].astype("f4"); gr = ((x + (noise(w, h, 300, 2) - .5) * 3) % 25 < 1.4) | ((y + (noise(w, h, 300, 4) - .5) * 3) % 25 < 1.4); a[gr] = a[gr] * .72 + np.array([120, 168, 205], "f4") * .28; d = torn(w, h, 3, 36, 6, "tbr", 30); a -= (np.clip(1 - d / 8, 0, 1) * 22)[..., None]; edge = (d > 0) & (d < 3); a[edge] = 250; save(a, np.clip(d, 0, 1), "squared", 84)
# ---- a jeans pocket
w, h = 260, 270; y, x = np.mgrid[0:h, 0:w].astype("f4"); a = np.ones((h, w, 3), "f4") * np.array([66, 92, 128], "f4"); tw = ((x + y * 1.0) % 5 < 2.2) * 13 - 6; a += (tw + (np.random.default_rng(8).random((h, w)) - .5) * 26 + (fractal(w, h, 70, 9) - .5) * 40)[..., None]
def pocket(m):
    im = Image.new("L", (w * 4, h * 4), 0); g = ImageDraw.Draw(im); p = [(14 + m, 12 + m * .8), (w - 14 - m, 12 + m * .8), (w - 20 - m, h * .70), (w / 2, h - 10 - m * 1.2), (20 + m, h * .70)]; g.polygon([(q[0] * 4, q[1] * 4) for q in p], fill=255); return np.asarray(im.filter(ImageFilter.GaussianBlur(6)).resize((w, h), Image.LANCZOS)).astype("f4") / 255
full, inn, inn2 = pocket(0), pocket(9), pocket(15); hem = (y < 46) & (y > 42); a[hem] -= 26; a -= ((1 - pocket(4)) * 50)[..., None]
for mk in (inn, inn2):
    st = (np.abs(mk - .5) < .34) & (((x + y) % 11) < 7); a[st] = np.array([214, 150, 70]) + (R.random(st.sum())[:, None] - .5) * 30
st = (np.abs(y - 36) < 1.3) & (x % 11 < 7) & (full > .9); a[st] = [214, 150, 70]
for cx in (26, w - 26): r = np.hypot(x - cx, y - 26); a[r < 7] = [196, 120, 62]; a[r < 3] = [120, 66, 30]
ed = full * (1 - np.asarray(Image.fromarray((pocket(3.2) * 255).astype("u1")).filter(ImageFilter.MinFilter(3))).astype("f4") / 255); a = a * (1 - ed[..., None]) + np.array([31, 27, 30]) * ed[..., None]; save(a, full, "pocket", 86)
# ---- a swing ticket on a bit of string
w, h = 520, 200; a = paper(w, h, (246, 236, 212), 51, .8); im = Image.new("L", (w * 4, h * 4), 0); g = ImageDraw.Draw(im); g.polygon([(k[0] * 4, k[1] * 4) for k in [(96, 14), (w - 10, 10), (w - 14, h - 12), (92, h - 16), (30, h * .66), (30, h * .32)]], fill=255); g.ellipse([(58 - 13) * 4, (h / 2 - 13) * 4, (58 + 13) * 4, (h / 2 + 13) * 4], fill=0); al = np.asarray(im.resize((w, h), Image.LANCZOS)).astype("f4") / 255
y, x = np.mgrid[0:h, 0:w].astype("f4"); r = np.hypot(x - 58, y - h / 2); a[(r < 24)] = [196, 78, 52]; a -= ((1 - np.asarray(im.filter(ImageFilter.GaussianBlur(26)).resize((w, h))).astype("f4") / 255) * 40)[..., None]
big = im.filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MinFilter(9)); ed = al * (1 - np.asarray(big.resize((w, h), Image.LANCZOS)).astype("f4") / 255); a = a * (1 - ed[..., None]) + np.array([31, 27, 30]) * ed[..., None]; save(a, al, "ticket", 88)
# ---- marker pen: a stroke with a dry edge. `path`: points; the pen is wide and flat
def marker(w, h, strokes, name, rgb, width, dry=.35, seed=61, wob=1.6):
    k = 2; im = Image.new("F", (w * k, h * k), 0); g = ImageDraw.Draw(im); r = np.random.default_rng(seed)
    for pts in strokes:
        P = []; n = len(pts)
        for i in range(n - 1):
            p0, p1, p2, p3 = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(n - 1, i + 2)]
            for j in range(80): t = j / 80; P.append(tuple(.5 * ((2 * p1[c]) + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t ** 3) for c in (0, 1)))
        P.append(tuple(pts[-1])); ph = r.random() * 9
        for i, (px, py) in enumerate(P):
            f = i / len(P); wd = width * (.86 + .16 * math.sin(f * 7 + ph)) * (1 if f > .03 else .7) * (1 if f < .95 else .75); ox, oy = wob * math.sin(i * .21 + ph), wob * math.cos(i * .17 + ph)
            for q in range(3): qx, qy = px + ox + (P[min(i + 1, len(P) - 1)][0] - px) * q / 3, py + oy + (P[min(i + 1, len(P) - 1)][1] - py) * q / 3; g.ellipse([(qx - wd * .5) * k, (qy - wd * .42) * k, (qx + wd * .5) * k, (qy + wd * .42) * k], fill=1)
    a = np.asarray(im.resize((w, h), Image.LANCZOS)); soft = np.asarray(Image.fromarray(a, "F").filter(ImageFilter.GaussianBlur(1.6))) if False else a
    grain = fractal(w, h, 5, seed + 3, 2); al = np.clip(soft, 0, 1) * np.clip(1 - dry * (grain > .60) * .8, 0, 1) * (.86 + .14 * fractal(w, h, 40, seed + 4)); c = np.ones((h, w, 3), "f4") * np.array(rgb, "f4"); save(c, al, name, 90)
INK, RED, GRN, ORG = (31, 27, 30), (201, 48, 36), (38, 128, 58), (229, 122, 36)
def scribble(w, h, gap, seed):
    r = np.random.default_rng(seed); pts = [(6, h - 9)]; x = 8; up = True
    while x < w - 4: pts.append((x + (7 if up else -2) + r.uniform(-1.5, 1.5), (r.uniform(4, 9) if up else h - r.uniform(5, 10)))); x += gap * r.uniform(.8, 1.2) / 2; up = not up
    return [pts]
marker(900, 46, scribble(900, 46, 15, 3), "scribble-cash", GRN, 8.5, .22, 71, .6); marker(150, 46, scribble(150, 46, 15, 5), "scribble-fort", ORG, 8.5, .22, 72, .6)
marker(900, 54, [[(5, 7), (300, 5), (620, 8), (894, 5)], [(893, 3), (892, 26), (893, 49)], [(896, 47), (600, 47), (280, 49), (6, 47)], [(6, 50), (5, 26), (6, 4)]], "box-long", INK, 4.2, .2, 73, .8); marker(160, 54, [[(5, 7), (80, 5), (155, 7)], [(153, 3), (152, 26), (154, 50)], [(156, 48), (80, 47), (6, 48)], [(6, 50), (5, 26), (7, 3)]], "box-short", INK, 4.2, .2, 74, .8)
marker(640, 34, [[(8, 20), (160, 12), (350, 17), (520, 11), (630, 15)], [(60, 27), (260, 22), (470, 25), (560, 22)]], "underline", RED, 6.5, .4, 75); marker(420, 240, [[(250, 14), (120, 22), (24, 90), (28, 170), (130, 224), (290, 222), (396, 150), (384, 70), (280, 16), (170, 20)]], "circle", RED, 7, .35, 76, 2.4)
marker(210, 150, [[(200, 18), (150, 14), (96, 40), (62, 78), (34, 126)], [(12, 86), (32, 130), (78, 118)]], "arrow", RED, 7, .35, 77, 1.4); marker(80, 70, [[(8, 38), (26, 60), (44, 34), (74, 6)]], "ticked", GRN, 9, .3, 78, .8); marker(70, 66, [[(10, 9), (34, 34), (61, 58)], [(60, 8), (35, 33), (9, 57)]], "crossed", RED, 8, .3, 79, .8)
marker(110, 100, [[(62, 7), (22, 16), (7, 52), (26, 90), (68, 93), (102, 62), (92, 24), (58, 8), (40, 12)]], "ringed", RED, 6, .35, 80, 1.4); marker(1100, 14, [[(4, 7), (300, 5), (560, 8), (840, 5), (1096, 8)]], "rule", INK, 3, .5, 81, .7)
# ---- a bit of box painted green, cut out with blunt scissors: the button
for name, rgb, s in (("card-green", (27, 108, 78), 91), ("card-gold", (240, 176, 38), 92)):
    w, h = 620, 170; a = paper(w, h, rgb, s, 1.1); y, x = np.mgrid[0:h, 0:w].astype("f4"); a += ((np.sin(y * .52 + fractal(w, h, 120, s) * 9) * 4 + (noise(w, 1, 6, s) - .5) * 8))[..., None] * .8
    dk = torn(w, h, 5, s, 2.6, "tblr", 90); a[dk < 4.6] = [31, 27, 30]; top = (dk > 4.6) & (dk < 8) & (y < h / 2); a[top] += 30; save(a, np.clip(dk, 0, 1), name, 88)
# ---- COMING SOON, off a stamp pad that needs ink
import os; f = ImageFont.truetype(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../node_modules/@fontsource/fira-sans-extra-condensed/files/fira-sans-extra-condensed-latin-800-normal.woff"), 74)
if f:
    w, h = 520, 130; im = Image.new("L", (w, h), 0); g = ImageDraw.Draw(im); g.rounded_rectangle([7, 7, w - 8, h - 8], 12, outline=255, width=7); g.text((w / 2, h / 2 - 1), "COMING SOON", font=f, fill=255, anchor="mm"); m = np.asarray(im.filter(ImageFilter.GaussianBlur(1))).astype("f4") / 255; n = fractal(w, h, 26, 95, 4); fine = fractal(w, h, 4, 96, 2); al = m * np.clip((n - .22) * 3.4, .12, 1) * np.clip(1.25 - fine * .8, .3, 1) * .86; save(np.ones((h, w, 3), "f4") * np.array([181, 44, 36], "f4"), al, "stamp", 88)
# ---- a strip off a roll of duct tape: woven, wrinkled, torn at both ends
w, h = 360, 104; a = np.ones((h, w, 3), "f4") * np.array([158, 161, 166], "f4"); y, x = np.mgrid[0:h, 0:w].astype("f4"); a += (((x % 6) < 1.3) * -13 + ((y % 6) < 1.3) * -13 + (fractal(w, h, 60, 101) - .5) * 46 + np.exp(-((y - 26 - 5 * np.sin(x / 50)) / 7) ** 2) * 34 - np.exp(-((y - 82) / 9) ** 2) * 20)[..., None]
d = torn(w, h, 3, 103, 9, "lr", 13); a[d < 2.4] = [31, 27, 30]; save(a, np.clip(d, 0, 1) * .97, "duct", 88)
