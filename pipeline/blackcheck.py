"""List frames with large pure-black areas: python pipeline/blackcheck.py <frame dir> [limit]"""
import glob, sys
import numpy as np
from PIL import Image
L = float(sys.argv[2]) if len(sys.argv) > 2 else .12; bad = []
for f in sorted(glob.glob(sys.argv[1] + "/f*.jpg")):
    a = np.asarray(Image.open(f).convert("RGB").resize((108, 192), Image.BOX)).max(2); k = float((a <= 2).mean())
    if k > L: bad.append((f[-8:-4], round(k, 2)))
print(len(bad), "suspicious", bad)
