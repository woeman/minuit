#!/usr/bin/env python3
"""Paints the morning sky: blue air and fair-weather cumulus, marched through a noise field.
Usage: python3 tools/art/sky.py [width]   Writes art/pictures/sky.webp (a panorama; the sun is a quarter of the way across).
Pixels hold light divided by 2.6, the brightness js/town.js multiplies back in."""
import os, sys
import numpy as np
from numba import njit, prange
from PIL import Image

W = int(sys.argv[1]) if len(sys.argv) > 1 else 2048
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'pictures', 'sky.webp')
SUN = np.array([0., .68, .733])
N = 64
G = np.random.default_rng(8).random((N, N, N)).astype(np.float32)

@njit(fastmath=True)
def noise(x, y, z):
    i, j, k = int(np.floor(x)), int(np.floor(y)), int(np.floor(z)); a, b, c = x - i, y - j, z - k
    a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c); m = N - 1; r = 0.
    for di in (0, 1):
        for dj in (0, 1):
            for dk in (0, 1):
                r += G[(i + di) & m, (j + dj) & m, (k + dk) & m] * (a if di else 1 - a) * (b if dj else 1 - b) * (c if dk else 1 - c)
    return r

@njit(fastmath=True)
def dens(x, y, z, full):   # kilometres; the cloud layer runs from 1.0 to 2.3
    h = (y - 1.0) / 1.3
    if h < 0 or h > 1: return 0.
    big = noise(x * .42 + 9, 3.3, z * .42) * .65 + noise(x * 1.1, 7.7, z * 1.1 + 4) * .35
    cover = big - .53 - .30 * h * h
    if h < .1: cover -= (.1 - h) * 1.6
    if cover < -.12: return 0.
    n = noise(x * 2.7, y * 3.2, z * 2.7) * .5 + noise(x * 6.1, y * 6.8, z * 6.1) * .27
    n += (noise(x * 13, y * 14, z * 13) * .15 + noise(x * 29, y * 31, z * 29) * .08) if full else .115
    return max(0., (cover * 2.6 + (n - .5) * .85) * 30)

@njit(parallel=True, fastmath=True)
def march(W, H, sun):
    im = np.zeros((H, W, 3), np.float32)
    for r in prange(H):
        el = (.5 - (r + .5) / H) * np.pi
        for q in range(W):
            ph = (q + .5) / W * 2 * np.pi; dx, dy, dz = -np.cos(ph) * np.cos(el), np.sin(el), np.sin(ph) * np.cos(el)
            y = max(dy, 0.); mu = max(-1., dx * sun[0] + dy * sun[1] + dz * sun[2])
            haze = np.exp(-y * 5.5); glow = max(mu, 0.) ** 8 * .35 + max(mu, 0.) ** 64 * .6
            s0 = .20 + .34 * np.exp(-y * 2.2) + haze * .95 + glow; s1 = .42 + .42 * np.exp(-y * 2.2) + haze * .72 + glow * .95; s2 = .98 + .34 * np.exp(-y * 2) + haze * .28 + glow * .8
            T = 1.; c0 = c1 = c2 = 0.; far = 0.
            if dy > .012:
                Rk = 6371.; b = Rk * dy; t0 = -b + np.sqrt(b * b + 2 * Rk * 1.0 + 1); t1 = -b + np.sqrt(b * b + 2 * Rk * 2.3 + 5.3)
                n = 72; t1 = min(t1, t0 + 14); dt = (t1 - t0) / n; t = t0 + dt * ((q * 7 + r * 13) % 16) / 16; far = t0
                for k in range(n):
                    X, Z = dx * t, dz * t; Y = dy * t + (X * X + Z * Z) / (2 * Rk); d = dens(X, Y, Z, t < 18)
                    if d > 0:
                        tau = 0.; s = .05
                        for l in range(5): tau += dens(X + sun[0] * s, Y + sun[1] * s, Z + sun[2] * s, False) * s * .75; s *= 1.75
                        ph1 = .55 + 1.1 * max(mu, 0.) ** 6; li = 2.35 * ph1 * (np.exp(-tau) * .72 + np.exp(-tau * .22) * .42) * (1 - .55 * np.exp(-d * .35)); amb = .42 + .5 * min(1., max(0., (Y - 1.) / 1.1))
                        a = 1 - np.exp(-d * dt * 1.0); w = T * a; c0 += w * (li * 1.0 + amb * .82); c1 += w * (li * .955 + amb * .93); c2 += w * (li * .87 + amb * 1.12); T *= 1 - a
                        if T < .01: break
                    t += dt
            f = np.exp(-max(0., far - 3) / 26.); A = (1 - T) * f; k = 1 / max(1e-4, 1 - T)
            v0 = s0 * (1 - A) + c0 * k * A; v1 = s1 * (1 - A) + c1 * k * A; v2 = s2 * (1 - A) + c2 * k * A
            if dy < 0: g = min(1., -dy * 9); v0 = s0 * (1 - g) + .62 * g; v1 = s1 * (1 - g) + .60 * g; v2 = s2 * (1 - g) + .56 * g
            im[r, q, 0] = v0; im[r, q, 1] = v1; im[r, q, 2] = v2
    return im

im = np.clip(march(W, W // 2, SUN) / 2.6, 0, 1)
im = np.where(im < .0031308, im * 12.92, 1.055 * im ** (1 / 2.4) - .055) + np.random.default_rng(1).normal(0, .0025, im.shape)
Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype('uint8')).save(OUT, quality=84, method=6)
