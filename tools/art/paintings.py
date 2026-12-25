#!/usr/bin/env python3
"""Paints the canvases on the walls: brush strokes laid over a crop of a CC0 panorama.
Usage: python3 tools/art/paintings.py HDR_DIR [numbers…]   (HDR_DIR holds <name>.npy, float32 h x w x 3, linear)
Writes art/pictures/<n>.webp. Sources are listed in art/CREDITS.md."""
import sys, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'pictures')
# name, centre (0..1 across, 0..1 down), height of the crop, output size
PICS = [('sunset', .13, .47, .4, 720, 810), ('sunrise', .33, .48, .3, 600, 780), ('venice', .66, .47, .36, 960, 672), ('sunset', .37, .46, .42, 1120, 720)]

def tone(x, expo):
    x = x * expo; x = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14)
    return np.clip(x, 0, 1) ** (1 / 2.2)

def paint(src, W, H, seed):
    r = np.random.default_rng(seed)
    base = nd.zoom(src, (H / src.shape[0], W / src.shape[1], 1), order=1)
    base = np.clip(base, 0, 1)
    lum = nd.gaussian_filter(base.mean(2), 6); gy, gx = np.gradient(lum)
    ang = np.arctan2(gx, -gy) + 0; mag = np.hypot(gx, gy)
    calm = nd.gaussian_filter(r.normal(size=(H, W)), 60); calm = calm / calm.std() * .5
    im = Image.fromarray((nd.gaussian_filter(base, (12, 12, 0)) * np.array([.92, .86, .78]) * 255).astype('uint8')); height = Image.new('L', (W, H), 90)
    d, dh = ImageDraw.Draw(im), ImageDraw.Draw(height)
    for size, n in ((26, 2600), (15, 6500), (8, 12000), (4.5, 9000)):
        smooth = nd.gaussian_filter(base, (size * .5, size * .5, 0))
        xs, ys = r.integers(0, W, n), r.integers(0, H, n)
        if size < 9:                                       # small strokes gather where there is detail
            p = nd.gaussian_filter(mag, 4).ravel() + 1e-4; k = r.choice(p.size, n, p=p / p.sum()); ys, xs = np.unravel_index(k, (H, W))
        for x, y in zip(xs, ys):
            a = ang[y, x] if mag[y, x] > .0035 else calm[y, x]
            a += r.normal(0, .18); L = size * r.uniform(1.6, 3.4); w = size * r.uniform(.5, .9)
            c = np.clip(smooth[y, x] * r.normal(1, .05) + r.normal(0, .022, 3), 0, 1)
            for b in np.linspace(-.5, .5, max(3, int(w / 2.2))):  # the bristles
                ox, oy = -np.sin(a) * b * w, np.cos(a) * b * w; e = L * (1 - .25 * abs(b)) * r.uniform(.85, 1) / 2; q = np.clip(c * r.normal(1, .045), 0, 1)
                pts = [(x + ox - np.cos(a) * e, y + oy - np.sin(a) * e), (x + ox + np.cos(a) * e, y + oy + np.sin(a) * e)]
                t = int(w / max(3, int(w / 2.2)) + 1.6)
                d.line(pts, fill=tuple(int(v * 255) for v in q), width=t); dh.line(pts, fill=int(np.clip(110 + 60 * r.normal() , 30, 230)), width=t)
    a, h = np.asarray(im, float) / 255, nd.gaussian_filter(np.asarray(height, float) / 255, 1.0)
    gy, gx = np.gradient(h); a = a * (1 + np.clip((-gx - gy) * 1.6, -.22, .3))[..., None]    # raking light on the paint
    weave = (np.sin(np.arange(W) * 2.1)[None] * .5 + np.sin(np.arange(H) * 2.1)[:, None] * .5) * .012
    a = np.clip(a + weave[..., None], 0, 1) ** 1.08 * np.array([1.0, .965, .88])                               # old varnish
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for i, (name, cx, cy, fh, W, H) in enumerate(PICS, 1):
        if len(sys.argv) > 2 and str(i) not in sys.argv[2:]: continue
        h = np.nan_to_num(np.load(os.path.join(sys.argv[1], name + '.npy')), nan=8, posinf=30); h = np.clip(h, 0, 30); hh, ww = h.shape[:2]
        ch = int(fh * hh); cw = int(ch * W / H); x0, y0 = int(cx * ww) - cw // 2, max(0, int(cy * hh) - ch // 2)
        crop = h[y0:y0 + ch, np.arange(x0, x0 + cw) % ww]; crop = tone(crop, .32 / np.median(crop.mean(2)))
        g = crop.mean(2, keepdims=True); crop = np.clip(g + (crop - g) * 1.35, 0, 1)
        paint(crop, W, H, i).save(os.path.join(OUT, f'{i}.webp'), quality=86, method=6)
