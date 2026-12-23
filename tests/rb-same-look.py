# How many pixels differ between two folders of the same views (more than 12 of 255 in any channel), and by how much at worst.
import sys, glob, os
import numpy as np
from PIL import Image
a, b = sys.argv[1:3]
for f in sorted(glob.glob(a + "/*.png")):
    n = os.path.basename(f); A = np.asarray(Image.open(f).convert("RGB")).astype(int); B = np.asarray(Image.open(b + "/" + n).convert("RGB")).astype(int)
    d = np.abs(A - B).max(2); print(f"{n:22s} differing {100 * (d > 12).mean():6.3f}%   mean {d.mean():.3f}")
