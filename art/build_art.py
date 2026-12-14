"""Cuts the concept art into game icons (transparent PNGs) in public/art/.

Inputs (art/concept/, background already removed with rembg -> cut_*.png):
  cut_a.png  six hero ranks standing side by side
  cut_b.png  mage tower, cut_c.png archer tower, cut_d.png cannon tower
Run:  python art/build_art.py
"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'concept')
OUT = os.path.join(HERE, '..', 'public', 'art')
os.makedirs(OUT, exist_ok=True)


def clean(im: Image.Image, keep=0.02) -> Image.Image:
    """Drops stray specks (and the generator's corner watermark): keeps only blobs
    at least `keep` times the size of the biggest one, then crops to them."""
    a = np.array(im)
    mask = a[:, :, 3] > 24
    lab, n = ndimage.label(mask)
    if n == 0:
        return im
    sizes = ndimage.sum(mask, lab, range(1, n + 1))
    good = [i + 1 for i, s in enumerate(sizes) if s >= sizes.max() * keep]
    keepmask = np.isin(lab, good)
    # soft edges sit just outside the hard mask, so grow it a little before applying
    keepmask = ndimage.binary_dilation(keepmask, iterations=6)
    a[:, :, 3] = np.where(keepmask, a[:, :, 3], 0)
    out = Image.fromarray(a)
    return out.crop(out.getbbox())


def fit(im: Image.Image, size: int, pad=0.04) -> Image.Image:
    """Centres the image on a transparent square canvas."""
    w, h = im.size
    k = size * (1 - 2 * pad) / max(w, h)
    im = im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
    c = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    c.alpha_composite(im, ((size - im.width) // 2, (size - im.height) // 2))
    return c


heroes = Image.open(os.path.join(SRC, 'cut_a.png')).convert('RGBA')
# vertical cuts between the six heroes (original 2720x1530 pixels)
cuts = [60, 425, 835, 1240, 1664, 2116, 2700]
# head boxes for the round HUD portrait (left, top, right, bottom)
faces = [(120, 610, 420, 910), (470, 544, 780, 854), (880, 510, 1200, 830),
         (1284, 490, 1604, 810), (1730, 400, 2070, 740), (2186, 340, 2546, 700)]
for i in range(6):
    body = clean(heroes.crop((cuts[i], 0, cuts[i + 1], heroes.height)))
    fit(body, 256).save(os.path.join(OUT, f'hero-{i}.png'), optimize=True)
    face = heroes.crop(faces[i])
    fit(face, 128, pad=0).save(os.path.join(OUT, f'face-{i}.png'), optimize=True)

for kind, f in (('mage', 'cut_b.png'), ('archer', 'cut_c.png'), ('cannon', 'cut_d.png')):
    t = clean(Image.open(os.path.join(SRC, f)).convert('RGBA'), keep=0.05)
    fit(t, 256).save(os.path.join(OUT, f'tower-{kind}.png'), optimize=True)

print('written to', os.path.normpath(OUT))
for n in sorted(os.listdir(OUT)):
    print(' ', n, os.path.getsize(os.path.join(OUT, n)))
