"""Paints Minuit's surface textures into art/tex/.

Usage: python3 tools/art/textures.py SRC [name ...]
SRC holds the CC0 scans they start from (see art/CREDITS.md). Each surface gets
  name_c.webp  colour      name_n.webp  normal (OpenGL)      name_r.webp  roughness
Every tile repeats without a seam. The size of one tile in metres is in js/materials.js.
"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC, ONLY = sys.argv[1], sys.argv[2:]
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'tex')
os.makedirs(OUT, exist_ok=True)
rs = np.random.RandomState

def load(n, size=None):
    im = Image.open(f'{SRC}/{n}').convert('RGB')
    if size: im = im.resize((size, size), Image.LANCZOS)
    return np.asarray(im, 'f4') / 255

def spec(n, seed, beta=2., lo=0, hi=1e9, ax=1., ay=1.):
    """Periodic noise with a power-law spectrum; ax/ay stretch it along x or y. Mean 0, sd 1."""
    f = np.fft.rfft2(rs(seed).randn(n, n))
    fy, fx = np.fft.fftfreq(n)[:, None] * n * ay, np.fft.rfftfreq(n)[None] * n * ax
    k = np.hypot(fx, fy); k[0, 0] = 1
    a = k ** (-beta / 2) * (k >= lo) * (k <= hi); a[0, 0] = 0
    o = np.fft.irfft2(f * a, (n, n)); return ((o - o.mean()) / o.std()).astype('f4')

def blur(a, s): return ndi.gaussian_filter(a, s if a.ndim == 2 else (s, s, 0), mode='wrap')
def smooth(e0, e1, x): t = np.clip((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)
def lerp(a, b, t): return a + (b - a) * (t[..., None] if np.ndim(a) == 3 and np.ndim(t) == 2 else t)
def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], 'f4') / 255

def normal(h, px):
    """Height in pixels-of-relief to a normal map; px scales the strength."""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * px; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * px
    n = np.stack([-dx, dy, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True) * .5 + .5

def save(name, c=None, h=None, r=None, px=1., n=None, q=84, rsize=None, nsize=None):
    def w(a, k, q, size=None):
        im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1'))
        if size: im = im.resize((size, size), Image.LANCZOS)
        im.convert('RGB').save(f'{OUT}/{name}_{k}.webp', quality=q, method=6)
    if c is not None: w(c, 'c', q)
    if h is not None: n = normal(h, px)
    if n is not None: w(n, 'n', 86, nsize)
    if r is not None: w(r, 'r', 75, rsize or r.shape[0] // 2)
    print(name, {k: os.path.getsize(f'{OUT}/{name}_{k}.webp') // 1024 for k in 'cnr' if os.path.exists(f'{OUT}/{name}_{k}.webp')})

T = {}
def tex(f): T[f.__name__] = f; return f

def sample(img, u, v):
    """Bilinear wrap lookup, u and v in pixels."""
    n, m = img.shape[:2]; return np.stack([ndi.map_coordinates(img[..., i], [v % n, u % m], order=1, mode='grid-wrap') for i in range(3)], -1)

@tex
def parquet():
    # Bâtons rompus: 8 x 48 cm oak blocks. 24 widths across = 1.92 m, drawn square to the page and turned 45° in the game.
    N, G, n = 2048, 24, 6
    s = N / G; y, x = np.mgrid[0:N, 0:N].astype('f4') / s
    cx, cy = np.floor(x), np.floor(y); fx, fy = x - cx, y - cy
    d = np.mod(cx - cy, 2 * n); H = d < n
    along = np.where(H, d + fx, 2 * n - 1 - d + fy); across = np.where(H, fy, fx)
    ix = np.where(H, cx - d, cx) % G; iy = np.where(H, cy, cy - (2 * n - 1 - d)) % G
    pid = (ix + iy * G + H * G * G).astype(int); r = rs(4); P = G * G * 2
    oak = load('floor.oak_diff.png'); mm = 512 / 1.35 * .08        # scan pixels per block width
    ou, ov = r.rand(P) * 512, r.rand(P) * 512
    c = sample(oak, along * mm + ou[pid], across * mm + ov[pid])
    c = c.mean((0, 1)) + (c - c.mean((0, 1))) * .8
    # pores and flecks drawn along the grain of each block
    pore = spec(1024, 8, .6, 8, 400, ax=9.); fine = spec(1024, 9, 1.2, 4, 500, ax=14.)
    pu, pv = r.rand(P) * 1024, r.rand(P) * 1024
    look = lambda im: ndi.map_coordinates(im, [(across * s * 1.0 + pv[pid]) % 1024, (along * s * 1.0 + pu[pid]) % 1024], order=1, mode='grid-wrap')
    po, fi = look(pore), look(fine)
    tone = (.86 + r.rand(P) * .26)[pid]; warm = ((r.rand(P) - .5) * .07)[pid]
    c = c * tone[..., None] * np.stack([1 + warm, np.ones_like(warm), 1 - warm * 1.6], -1)
    pores = smooth(.9, 2.2, po); c = c * (1 - .28 * pores[..., None]) * (1 + .045 * fi[..., None])
    # joints: a hairline gap, worn edges and a little dirt
    edge = np.minimum(np.minimum(across, 1 - across), np.minimum(along, n - along)) * s
    gap = 1 - smooth(.5, 1.9, edge); wear = 1 - smooth(1, 9, edge)
    big = spec(N, 5, 2.4, 1, 14)
    c = c * (1 - .72 * gap[..., None]) * (1 - .1 * wear[..., None]) * (1 + .035 * big[..., None])
    tilt = ((r.rand(P) - .5) * .9)[pid] * (across - .5) + ((r.rand(P) - .5) * 1.2)[pid] * (along / n - .5)
    h = -gap * 2.2 - .5 * (1 - smooth(0, 5, edge)) - pores * .35 + fi * .06 + tilt * 5 + ((r.rand(P) - .5) * .6)[pid]
    rough = .36 + .05 * big + .14 * wear + .1 * pores + .3 * gap + ((r.rand(P) - .5) * .06)[pid] + .02 * fi
    save('parquet', c * rgb('#ffeedd') * .98, h, rough, .55, q=82)

@tex
def oak():
    c = load('floor.oak_diff.png', 1024); f = spec(1024, 21, 1., 6, 500, ax=12.); p = smooth(1.1, 2.4, spec(1024, 22, .6, 8, 400, ax=9.))
    c = c * (1 + .05 * f[..., None]) * (1 - .22 * p[..., None]); l = c.mean(-1)
    save('oak', c, blur(l, .6) * 5 - p * .5, .5 + .12 * p - .25 * (l - l.mean()), .8)

@tex
def walnut():
    c = load('Wood027_2K_Color.jpg', 1024); c = c / c.mean((0, 1)) * rgb('#5e3d27'); l = c.mean(-1)
    save('walnut', c, blur(l, .6) * 9, .42 - .5 * (l - l.mean()) + .03 * spec(1024, 3, 2, 1, 40), .8)

def detail(src, lo=.0, k=1., size=512):
    """A tintable surface: its colour is divided out so that a material's own colour shows through."""
    c = load(src, size); g = c.mean(-1); g = g / blur(g, size / 7); g = np.clip(.86 * (1 + (g / g.mean() - 1) * k), 0, 1); return np.repeat(g[..., None], 3, -1)

def cloth(name, base, k):
    n = load(f'{base}_nor_gl.png', 512); r = load(f'{base}_arm.png', 512)[..., 1]
    save(name, detail(f'{base}_diff.png', k=k), n=n, r=r)
@tex
def linen(): cloth('linen', 'fabric.linen', 1.8)
@tex
def velvet(): cloth('velvet', 'fabric.velvet', 1.3)
@tex
def wool(): cloth('wool', 'floor.carpet-wool', 1.2)
@tex
def leather(): cloth('leather', 'fabric.leather', 1.2)

@tex
def paint():
    # Wall paint: roller stipple and the faint waviness of old plaster.
    n = 1024; st = spec(n, 31, .6, 60, 340); wav = spec(n, 32, 3, 1, 9); blot = spec(n, 33, 2.4, 1, 24)
    g = .93 * (1 + .014 * blot + .008 * st); c = np.repeat(g[..., None], 3, -1)
    save('paint', c, st * .35 + wav * 5.5, .84 + .04 * blot + .02 * st, .55, q=80)

@tex
def lacquer():
    # Painted joinery and enamel: brush marks and orange peel.
    n = 512; b = spec(n, 41, 1.1, 5, 220, ay=7.); o = spec(n, 42, 2.4, 6, 60)
    g = .94 * (1 + .008 * b + .008 * o); save('lacquer', np.repeat(g[..., None], 3, -1), b * .28 + o * .8, .5 + .05 * o + .04 * b, .6)

def ridged(n, seed, warp, lo=1, hi=60, beta=2.6):
    a = spec(n, seed, beta, lo, hi); y, x = np.mgrid[0:n, 0:n].astype('f4')
    w1, w2 = spec(n, seed + 1, 3, 1, 10) * warp, spec(n, seed + 2, 3, 1, 10) * warp
    return ndi.map_coordinates(a, [(y + w1) % n, (x + w2) % n], order=1, mode='grid-wrap')

@tex
def marble():
    # White Carrara: soft grey clouds, broad veins and hairline cracks.
    n = 1024; y, x = np.mgrid[0:n, 0:n].astype('f4') / n; cl = spec(n, 51, 3, 1, 20); m = smooth(-.6, 1.2, spec(n, 64, 2.6, 1, 6))
    def vein(a, b, warp, seed, w): return np.exp(-np.abs(np.sin(np.pi * (a * x + b * y + warp * (spec(n, seed, 3.2, 1, 40) + .06 * spec(n, seed + 20, 1.6, 12, 200)) * .16))) * w)
    t = .5 * vein(2, 1, 1.5, 52, 8) * m + .4 * vein(3, 2, 1.8, 53, 24) * smooth(-.6, .8, spec(n, 54, 2.6, 1, 6)) + .28 * vein(5, 2, 2.2, 55, 60) + .05 * cl
    c = lerp(np.ones((n, n, 3), 'f4') * rgb('#f0ede7'), np.ones((n, n, 3), 'f4') * rgb('#7f8388'), np.clip(t, 0, 1)); c *= 1 + .012 * spec(n, 65, 1, 20, 500)[..., None]
    save('marble', c, r=.2 + .06 * spec(n, 66, 2, 1, 60) + .1 * np.clip(t, 0, 1), q=82)

@tex
def tomette():
    # Hexagonal terracotta tiles, 15 cm across, hand-pressed and waxed. The tile grid is 1.5 R by R*sqrt(3).
    N = 1024; cols, rows = 8, 7                                # tile = 8 columns x 7 rows of hexes
    y, x = np.mgrid[0:N, 0:N].astype('f4'); X, Y = x / N * cols, y / N * rows
    best = np.full((N, N), 1e9, 'f4'); sec = best.copy(); pid = np.zeros((N, N), int)
    A, B = 1.5, np.sqrt(3)                                     # hex units with R = 1
    for i in range(-1, cols + 1):
        for j in range(-1, rows + 2):
            dx, dy = (X - i) * A, (Y - j - (i % 2) * .5) * B
            e = np.maximum(np.abs(dy), np.maximum(np.abs(dx * .8660254 + dy * .5), np.abs(dx * .8660254 - dy * .5)))
            m = e < best; pid = np.where(m, (i % cols) * rows + (j % rows), pid); best = np.minimum(best, e)
    r = rs(6); P = cols * rows; edge = .8660254 - best           # 0 at the joint
    clay = load('wall.plaster-clay_diff.png', N); clay = clay / clay.mean((0, 1)); mot = spec(N, 71, 2, 3, 90); pit = smooth(1.9, 3, spec(N, 72, 1, 40, 300))
    tone = (.84 + .28 * r.rand(P))[pid]; hue = (r.rand(P) - .5)[pid]
    base = rgb('#96553f') * tone[..., None] * np.stack([1 + .08 * hue, 1 - .1 * hue, 1 - .2 * hue], -1) * clay * (1 + .07 * mot[..., None]) * (1 - .35 * pit[..., None])
    wear = 1 - smooth(.02, .17, edge); base = base * (1 - .22 * wear[..., None])
    j = 1 - smooth(.026, .05, edge); grout = rgb('#8a7a68') * (1 + .1 * spec(N, 73, 1, 20, 400)[..., None]); c = lerp(base, grout, j)
    h = smooth(.02, .13, edge) * 5 + mot * .35 - pit * 1.2 + (r.rand(P) - .5)[pid] * 2 * (1 - j)
    save('tomette', c, h, np.where(j > .5, .9, .38 + .06 * mot + .2 * wear + .3 * pit), .75)

@tex
def cabochon():
    # The hall floor: pale limestone octagons with small black marble squares, 30 cm apart. Tile = 4 x 4 = 1.2 m.
    N, G = 2048, 4; s = N / G; y, x = np.mgrid[0:N, 0:N].astype('f4') / s; r = rs(9)
    cx, cy = np.floor(x) % G, np.floor(y) % G; fx, fy = x % 1 - .5, y % 1 - .5
    ax, ay = np.abs(fx), np.abs(fy); k = .5 + .205; oct_e = np.minimum(np.minimum(.5 - ax, .5 - ay), (k + .0 - ax - ay) / np.sqrt(2))
    sx, sy = np.floor(x + .5) % G, np.floor(y + .5) % G; blk = ax + ay > k; bl_e = (ax + ay - k) / np.sqrt(2)
    pid = np.where(blk, 16 + sx + sy * G, cx + cy * G).astype(int); edge = np.where(blk, bl_e, oct_e) * s
    st = load('wall.plaster-clay_diff.png', 1024); st = np.tile(st / st.mean((0, 1)), (2, 2, 1))
    foss = smooth(1.3, 2.6, spec(N, 81, 1.4, 14, 200)); cl = spec(N, 82, 2.6, 1, 40); tone = (.9 + .15 * r.rand(32))[pid]; hue = (r.rand(32) - .5)[pid]
    white = rgb('#d9cfbb') * tone[..., None] * np.stack([1 + .02 * hue, np.ones_like(hue), 1 - .07 * hue], -1) * (1 + (st - 1) * .4) * (1 + .03 * cl[..., None]) * (1 - .12 * foss[..., None])
    v = np.exp(-np.abs(ridged(N, 83, 60, 3, 40, 2.2)) * 26); black = rgb('#1b1a1b') * (1 + .3 * cl[..., None]) + .16 * v[..., None]
    c = np.where(blk[..., None], black, white); joint = 1 - smooth(1.2, 3.2, edge); wear = 1 - smooth(2, 22, edge)
    grime = np.clip(.5 + .5 * spec(N, 84, 2.4, 1, 30), 0, 1.6); c = c * (1 - .1 * (wear * grime)[..., None]); c = lerp(c, rgb('#6b6152') * np.ones_like(c), joint * .85)
    h = -joint * 2.5 + smooth(0, 10, edge) * 1.2 + foss * -.3 + (((r.rand(32) - .5) * 1.4)[pid]) * (fx if 1 else 0) * 8 + cl * .5
    save('cabochon', c, h, .23 + .05 * cl + .14 * wear * grime + .12 * foss + .45 * joint, .35, q=82)

@tex
def metro():
    # Bevelled Paris metro tiles, 15 x 7.5 cm, uneven glaze. Tile = 6 x 12 = 0.9 m.
    N = 1024; GX, GY = 6, 12; y, x = np.mgrid[0:N, 0:N].astype('f4'); Y = y / N * GY; row = np.floor(Y); X = x / N * GX + (row % 2) * .5
    fx, fy = (X % 1), (Y % 1); ex, ey = np.minimum(fx, 1 - fx) * N / GX, np.minimum(fy, 1 - fy) * N / GY; e = np.minimum(ex, ey)
    r = rs(3); pid = ((np.floor(X) % GX) + row * GX).astype(int); joint = 1 - smooth(1.5, 3, e); bevel = smooth(2, 13, e)
    t = (.95 + .05 * r.rand(GX * GY))[pid]; c = rgb('#eeebe2') * t[..., None] * (1 - .05 * (1 - bevel)[..., None]); c = lerp(c, np.ones_like(c) * rgb('#b5afa2'), joint)
    h = bevel * 6 + spec(N, 91, 3, 3, 26) * .8 + ((r.rand(72) - .5) * 5)[pid] * (fx - .5) + ((r.rand(72) - .5) * 5)[pid[::-1]] * (fy - .5) - joint * 1.5
    save('metro', c, h, np.where(joint > .5, .85, .12) + .02 * spec(N, 92, 2, 1, 60), .8)

def limestone(N, seed):
    a = spec(N, seed, 2.4, 1, 60); b = spec(N, seed + 1, 1.2, 20, 500); pit = smooth(1.7, 3., spec(N, seed + 2, 1.3, 24, 260))
    c = rgb('#cfbf9f') * (1 + .035 * a[..., None] * np.array([1, 1.05, 1.2]) + .03 * b[..., None]) * (1 - .25 * pit[..., None]); return c, a, b, pit
@tex
def stone():
    c, a, b, pit = limestone(1024, 101); save('stone', c, b * .5 - pit * 1.8 + a * .6, .86 + .04 * b, .7)
@tex
def ashlar():
    # Cut limestone blocks (pierre de taille), 32 cm courses with fine lime joints. Tile = 2.56 m.
    N = 2048; R = 8; c, a, b, pit = limestone(N, 111); y, x = np.mgrid[0:N, 0:N].astype('f4'); Y = y / N * R; row = np.floor(Y).astype(int); r = rs(12)
    cuts = [np.sort(np.array([0, .31, .58, .83]) + r.rand() * .9 + r.rand(4) * .06) % 1 for _ in range(R)]
    X = x / N; pid = np.zeros((N, N), int); ed = np.full((N, N), 9., 'f4')
    for k in range(R):
        m = row == k; cs = np.sort(cuts[k]); xs = X[m]; i = np.searchsorted(cs, xs) % 4; pid[m] = k * 4 + i
        ed[m] = np.min([np.minimum(np.abs(xs - q), 1 - np.abs(xs - q)) for q in cs], 0) * N
    e = np.minimum(ed, np.minimum(Y % 1, 1 - Y % 1) * N / R); joint = 1 - smooth(1.5, 4, e); arris = 1 - smooth(3, 14, e)
    tone = (.93 + .11 * r.rand(32))[pid]; hue = (r.rand(32) - .5)[pid]
    scan = np.tile(load('wall.plaster-clay_diff.png', 1024), (2, 2, 1)); scan = scan / scan.mean((0, 1))
    c = c * tone[..., None] * np.stack([1 + .02 * hue, np.ones_like(hue), 1 - .08 * hue], -1) * (1 + (scan - 1) * .35)
    soot = np.clip(spec(N, 118, 2, 1, 80, ay=.35) * .5 + .2, 0, 1); c = (c * .75 + c.mean(-1, keepdims=True) * .25) * 1.1 * (1 - .07 * soot[..., None]) * (1 - .06 * arris[..., None]); c = lerp(c, np.ones_like(c) * rgb('#a89a80'), joint * .8)
    h = -joint * 3 - arris * .8 + b * .5 - pit * 1.6 + a * .5 + ((r.rand(32) - .5) * 1.6)[pid]
    save('ashlar', c, h, .86 + .04 * b + .05 * joint, .6, q=80, nsize=1024)

@tex
def asphalt():
    # Worn road: pale aggregate in dark bitumen, patches and hairline cracks. Tile = 3 m.
    N = 2048; r = rs(13); g = np.zeros((N, N), 'f4'); hs = np.zeros((N, N), 'f4'); n = 90000
    px, py, rad, val = r.randint(0, N, n), r.randint(0, N, n), r.rand(n) ** 2.5 * 4.2 + 1.2, r.rand(n)
    for k in range(5):                                           # stamp stones by size
        m = (rad >= 1.2 + k * .85) & (rad < 1.2 + (k + 1) * .85); a = np.zeros((N, N), 'f4'); a[py[m], px[m]] = .35 + val[m]; R = int(1.5 + k * .85)
        yy, xx = np.mgrid[-R:R + 1, -R:R + 1]; d = ndi.grey_dilation(a, footprint=(xx * xx + yy * yy) <= (R + .3) ** 2, mode='wrap'); g = np.where(d > 0, d, g); hs = np.where(d > 0, R * .5, hs)
    m = g > 0; wear = np.clip(.5 + .4 * spec(N, 131, 2.2, 1, 24), 0, 1); base = .115 + .02 * spec(N, 132, 1, 40, 600)
    t = np.where(m, base + (.05 + .2 * g) * (.35 + .75 * wear), base); crack = np.exp(-np.abs(ridged(N, 133, 40, 1, 24, 2.2)) * 260) * smooth(.3, 1.2, spec(N, 137, 3, 1, 5))
    t = t * (1 - .55 * crack) * (1 + .08 * spec(N, 138, 2.6, 1, 10)); c = np.stack([t * 1.02, t, t * .96], -1)
    save('asphalt', c, blur(hs, .7) * 1.3 - crack * 4, .88 - .1 * wear * m + .05 * crack, .6, q=74, nsize=1024)

@tex
def paving():
    # Granite pavement slabs, 60 x 40 cm in running bond. Tile = 2.4 m.
    N = 2048; GX, GY = 4, 6; y, x = np.mgrid[0:N, 0:N].astype('f4'); Y = y / N * GY; row = np.floor(Y); X = x / N * GX + (row % 2) * .5
    fx, fy = X % 1, Y % 1; e = np.minimum(np.minimum(fx, 1 - fx) * N / GX, np.minimum(fy, 1 - fy) * N / GY); pid = ((np.floor(X) % GX) + row * GX).astype(int); r = rs(15)
    s1, s2, s3 = spec(N, 141, .3, 260, 800), spec(N, 142, .3, 220, 700), spec(N, 143, 2, 1, 40); grain = smooth(.6, 1.6, s1) * .13 - smooth(.7, 1.7, s2) * .2
    tone = (.47 + .1 * r.rand(24))[pid]; hue = (r.rand(24) - .5)[pid]; t = tone * (1 + grain + .05 * s3); c = np.stack([t * (1.02 + .03 * hue), t, t * (.95 - .04 * hue)], -1)
    joint = 1 - smooth(3, 7, e); arris = 1 - smooth(5, 20, e); st = smooth(.9, 2.3, spec(N, 144, 2.2, 2, 40)); dots = np.zeros((N, N), 'f4'); dots[r.randint(0, N, 26), r.randint(0, N, 26)] = 1; gum = smooth(.1, .3, blur(dots, 9) * 500)
    c = c * (1 - .14 * st[..., None]) * (1 - .12 * arris[..., None]) * (1 - .35 * gum[..., None]); dirt = rgb('#4a4238') * (1 + .2 * s1[..., None]); c = lerp(c, dirt, joint * .9)
    h = -joint * 5 - arris * 1.4 + s1 * .3 + s3 * .8 + ((r.rand(24) - .5) * 9)[pid] * (fx - .5) + ((r.rand(24) - .5) * 2)[pid]
    save('paving', c, h, .76 + .05 * s3 - .12 * st + .15 * joint, .6, q=76, nsize=1024)

@tex
def zinc():
    n = 512; c = load('Metal009_2K_Color.jpg', n); c = c / c.mean((0, 1)); a = spec(n, 151, 2.2, 1, 40); o = smooth(.4, 2.2, spec(n, 152, 2, 1, 60, ay=.4))
    t = rgb('#7f8b95') * (1 + .06 * a[..., None]) * (1 + (c - 1) * .5); c = lerp(t, np.ones_like(t) * rgb('#a9b0b3'), o * .35); save('zinc', c, a * .9, .5 + .08 * a + .15 * o, .6)

@tex
def bark():
    c = load('willow_color_1k.jpg', 1024); n = load('willow_normal_1k.jpg', 1024); r = load('willow_roughness_1k.jpg', 1024)[..., 0]; save('bark', c, n=n, r=r, q=76)

@tex
def rubber():
    # The bus floor: grey studded vinyl with speckles. Tile = 0.4 m.
    N = 1024; G = 12; y, x = np.mgrid[0:N, 0:N].astype('f4') / N * G; o = np.floor(y) % 2 * .5; d = np.hypot((x + o) % 1 - .5, y % 1 - .5); s = spec(N, 161, .4, 80, 400)
    t = .2 + .012 * spec(N, 162, 2, 1, 60) + np.where(s > 2.1, .16, 0) - np.where(s < -2.2, .07, 0); b = smooth(.34, .27, d); t = t * (1 + .16 * b); c = np.stack([t * .97, t, t * 1.04], -1)
    save('rubber', c, b * 7, .62 - .14 * b, .5)

for k, f in T.items():
    if not ONLY or k in ONLY: f()
