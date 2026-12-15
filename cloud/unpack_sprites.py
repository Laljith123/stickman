"""Blender scene expects <actor>/<frame>.png: python cloud/unpack_sprites.py <webp dir> <png dir>"""
import os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
S, D = sys.argv[1:3]
def one(p): Image.open(os.path.join(S, p)).convert("RGBA").save(os.path.join(D, p[:-5] + ".png"), compress_level=1)
if __name__ == "__main__":
    L = [a + "/" + f for a in os.listdir(S) for f in os.listdir(os.path.join(S, a))]
    for a in os.listdir(S): os.makedirs(os.path.join(D, a), exist_ok=True)
    with ProcessPoolExecutor() as ex: list(ex.map(one, L, chunksize=32))
    print(len(L), "character frames")
