#!/usr/bin/env python3
"""Works out how daylight and lamps bounce round a level and saves it as art/light/<level>.bin.
Usage: python3 tools/light/bake.py EXPORT_DIR level [rays]     (EXPORT_DIR comes from export.cjs; needs numpy, numba, scipy, embreex, Pillow)

The level's box is divided into cells. From the middle of each, rays go out in every direction and see the sky, lit
surfaces and lamps; what surfaces send back is worked out from the previous round, so each round adds a bounce.
Every cell keeps a colour E = pi * mean(L) and a direction d = mean(L w) / mean(L). The sun's own first light is left
out because the game draws it live, with sharp shadows; lamps are included.
File: gzip of [uint32 n][n bytes of JSON: dim, min, cell, max][RGBA8 sqrt(E / max)][RGBA8 d * .5 + .5]."""
import sys, os, json, gzip, struct, time
import numpy as np
from numba import njit, prange
from PIL import Image
from scipy import ndimage as nd
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
src, level = sys.argv[1], sys.argv[2]; RAYS = int(sys.argv[3]) if len(sys.argv) > 3 else 384
meta = json.load(open(f'{src}/{level}.json')); L = meta['light']
P = np.fromfile(f'{src}/{level}.pos', np.float32).reshape(-1, 3, 3); mi = np.fromfile(f'{src}/{level}.mi', np.uint16).astype(np.int64)
alb = np.array([m['albedo'] for m in meta['mats']], np.float32).clip(0, .9); emi = np.array([m['emit'] for m in meta['mats']], np.float32); emi *= np.minimum(1, 6 / np.maximum(emi.max(1), 1e-6))[:, None]
cov = np.array([m['cover'] for m in meta['mats']], np.float32); two = np.array([m['two'] for m in meta['mats']])
N = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); ok = np.linalg.norm(N, axis=1) > 1e-12; P, mi, N = P[ok], mi[ok], N[ok]; N /= np.linalg.norm(N, axis=1)[:, None]
thin = cov[mi] < .97
def scene(sel):
    s = rs.EmbreeScene(); ids = np.nonzero(sel)[0]
    if len(ids): TriangleMesh(s, P[ids].astype(np.float32))
    return s, ids
solid, sid = scene(~thin); leafy, lid = scene(thin)

SUN = np.array(meta['sun']['dir'], np.float32) if meta['sun'] and not L.get('noSun') else None; SUNL = np.array(meta['sun']['light'], np.float32) if meta['sun'] else None
im = np.asarray(Image.open(f'{ROOT}/art/pictures/sky.webp').convert('RGB').resize((512, 256), Image.BOX), np.float32) / 255; SKY = np.where(im < .04045, im / 12.92, ((im + .055) / 1.055) ** 2.4).astype(np.float32) * 2.6 * L.get('sky', 1)
turn = np.arctan2(L['sun'][0], L['sun'][2]) if L.get('sun') else 0.
NIGHT = np.fromfile(f'{src}/{level}.sky', np.float32).reshape(meta['sky'][1], meta['sky'][0], 4)[..., :3] if meta.get('sky') else None   # the sky from js/night.js: across is the compass, up is the height
def sky(d):
    if NIGHT is not None:
        h_, w_ = NIGHT.shape[:2]; u = np.arctan2(d[:, 0], d[:, 2]) / (2 * np.pi) + .5; v = np.arcsin(np.clip(d[:, 1], -1, 1)) / np.pi + .5
        return NIGHT[np.minimum(h_ - 1, (v * h_).astype(int)), np.minimum(w_ - 1, (u * w_).astype(int))]
    c, s = np.cos(-turn), np.sin(-turn); x = d[:, 0] * c + d[:, 2] * s; z = -d[:, 0] * s + d[:, 2] * c
    u = np.arctan2(z, -x) / (2 * np.pi) % 1; v = np.arccos(np.clip(d[:, 1], -1, 1)) / np.pi; return SKY[np.minimum(255, (v * 256).astype(int)), np.minimum(511, (u * 512).astype(int))]

(lo, hi), cell = np.array(L['box'], float), L['cell']; dim = np.maximum(2, np.ceil((hi - lo) / cell)).astype(int); w, h, d = dim
gz, gy, gx = np.meshgrid(np.arange(d), np.arange(h), np.arange(w), indexing='ij'); pts = np.stack([gx, gy, gz], -1).reshape(-1, 3) * cell + lo + cell / 2
n = len(pts); lamps = L.get('lamps') or []; rng = np.random.default_rng(3)
print(level, 'cells', tuple(dim), n, 'triangles', len(P), 'lamps', len(lamps), flush=True)

@njit(parallel=True, fastmath=True)
def irradiance(E, D, p, nn, off, lo, cell, out):   # the same sum the shader does
    dz, dy, dx = E.shape[:3]
    for i in prange(len(p)):
        q0 = min(max((p[i, 0] + nn[i, 0] * off - lo[0]) / cell - .5, 0.), dx - 1.001); q1 = min(max((p[i, 1] + nn[i, 1] * off - lo[1]) / cell - .5, 0.), dy - 1.001); q2 = min(max((p[i, 2] + nn[i, 2] * off - lo[2]) / cell - .5, 0.), dz - 1.001)
        a, b, c = int(q0), int(q1), int(q2); fa, fb, fc = q0 - a, q1 - b, q2 - c; e = np.zeros(3); g = np.zeros(3)
        for k in range(8):
            u, v, s = k & 1, k >> 1 & 1, k >> 2; t = (fa if u else 1 - fa) * (fb if v else 1 - fb) * (fc if s else 1 - fc)
            for m in range(3): e[m] += t * E[c + s, b + v, a + u, m]; g[m] += t * D[c + s, b + v, a + u, m]
        r = min(max(np.sqrt(g[0] ** 2 + g[1] ** 2 + g[2] ** 2), .001), .96); K = (1 - r) / (1 + r); x = 1 + 2 * r; cs = .5 + .5 * (g[0] * nn[i, 0] + g[1] * nn[i, 1] + g[2] * nn[i, 2]) / r
        f = K + (1 - K) * (x + 1) * max(cs, 0.) ** x
        for m in range(3): out[i, m] = e[m] * f

def hit(o, v):
    r = solid.run(o, v, output=1); g = r['geomID'] >= 0; t = np.where(g, r['tfar'], 1e9); tri = np.where(g, sid[np.where(g, r['primID'], 0)], -1)
    if len(lid):
        r = leafy.run(o, v, output=1); g = (r['geomID'] >= 0) & (r['tfar'] < t); f = lid[np.where(g, r['primID'], 0)]; g &= rng.random(len(o)) < cov[mi[f]]; t = np.where(g, r['tfar'], t); tri = np.where(g, f, tri)
    return t, tri
def seen(o, v, far=None):   # how much light gets through
    r = solid.run(o, v, None if far is None else far.astype(np.float32), output=1); a = np.where((r['geomID'] >= 0) & ((far is None) or (r['tfar'] < (far if far is not None else 1))), 0., 1.)
    if len(lid):
        r = leafy.run(o, v, output=1); g = r['geomID'] >= 0
        if far is not None: g &= r['tfar'] < far
        a = np.where(g, a * (1 - cov[mi[lid[np.where(g, r['primID'], 0)]]]), a)
    return a

golden = np.pi * (3 - np.sqrt(5))
def sphere(k, m, spin): # k-th of m even directions, turned at random for each cell
    y = 1 - 2 * (k + spin[:, 0]) / m; r = np.sqrt(np.maximum(0, 1 - y * y)); a = golden * k + spin[:, 1] * 2 * np.pi; return np.stack([np.cos(a) * r, y, np.sin(a) * r], -1).astype(np.float32)

E = np.zeros((d, h, w, 3)); D = np.zeros((d, h, w, 3)); bad = None
def round_(rays, last):
    global bad; sE = np.zeros((n, 3)); sD = np.zeros((n, 3)); back = np.zeros(n); close = np.zeros(n); spin = rng.random((n, 2)); o = pts.astype(np.float32); W = np.array([.3, .5, .2])
    for k in range(rays):
        v = sphere(k, rays, spin); t, tri = hit(o, v); Lo = np.zeros((n, 3)); miss = tri < 0; Lo[miss] = sky(v[miss]); i = np.nonzero(~miss)[0]
        if len(i):
            q = tri[i]; m = mi[q]; nn = N[q].copy(); f = (nn * v[i]).sum(1) > 0; np.add.at(back, i[f & ~two[m]], 1); nn[f] *= -1; p = pts[i] + v[i] * t[i, None] + nn * .002; ir = np.empty((len(i), 3)); irradiance(E, D, p, nn, cell * .75, lo, cell, ir)
            if SUN is not None:
                c = nn @ SUN; j = np.nonzero(c > 0)[0]
                if len(j): ir[j] += SUNL * (c[j] * seen(p[j].astype(np.float32), np.broadcast_to(SUN, (len(j), 3)).copy()))[:, None]
            for lp in lamps: ir += lamp(lp, p, nn)
            Lo[i] = emi[m] + alb[m] / np.pi * ir
        s = Lo @ W; cap = 14.; Lo *= np.minimum(1, cap / np.maximum(s, 1e-9))[:, None]; sE += Lo; sD += v * (Lo @ W)[:, None]
    for lp in lamps: # lamps straight to the cell, as light arriving from a small ball
        v = np.array(lp['pos']) - pts; r2 = (v * v).sum(1) + lp.get('r', .15) ** 2; r = np.sqrt(r2); u = v / r[:, None]; vis = seen(pts.astype(np.float32), u.astype(np.float32), r - lp.get('r', .15)) * spot(lp, -u); c = np.array(lp['color']) * lp['power']; add = (vis / r2)[:, None] * c * rays / (4 * np.pi); sE += add; sD += u * (add @ W)[:, None]
    m = np.maximum(sE @ W, 1e-9); e = sE / rays * np.pi; g = sD / m[:, None]; bad = back / rays > .22
    e[bad] = 0; g[bad] = 0; e, g = e.reshape(d, h, w, 3), g.reshape(d, h, w, 3); good = ~bad.reshape(d, h, w)
    # cells buried in walls take their neighbours' light, so nothing dark bleeds out
    for _ in range(6):
        c = nd.uniform_filter(good.astype(float), 3, mode='constant'); fill = ~good & (c > 1e-6)
        if not fill.any(): break
        for arr in (e, g):
            for a in range(3): b = nd.uniform_filter(np.where(good, arr[..., a], 0), 3, mode='constant'); arr[..., a][fill] = b[fill] / c[fill]
        good |= fill
    return e, g
def spot(lp, u): # lamps may shine mostly one way
    if 'dir' not in lp: return 1.
    c = u @ (np.array(lp['dir']) / np.linalg.norm(lp['dir'])); return np.clip((c - lp.get('edge', 0)) / .35, 0, 1)
def lamp(lp, p, nn):
    v = np.array(lp['pos']) - p; r2 = (v * v).sum(1); r = np.sqrt(r2); u = v / r[:, None]; c = np.maximum(0, (nn * u).sum(1)); j = np.nonzero((c > 0) & (r < 14))[0]; out = np.zeros_like(p)
    if len(j): out[j] = np.array(lp['color']) * lp['power'] * (c[j] * seen(p[j].astype(np.float32), u[j].astype(np.float32), r[j] - lp.get('r', .15)) * (spot(lp, -u[j]) if 'dir' in lp else 1) / (r2[j] + lp.get('r', .15) ** 2))[:, None]
    return out

def links():   # which neighbouring cells can see each other, so that smoothing never crosses a wall
    o = pts.astype(np.float32); K = []
    for ax, st in ((0, (0, 0, 1)), (1, (0, 1, 0)), (2, (1, 0, 0))):
        v = np.zeros((n, 3), np.float32); v[:, ax] = 1; r = solid.run(o, v, output=1); a = ~((r['geomID'] >= 0) & (r['tfar'] < cell * 1.02)); r = solid.run((o + v * cell).astype(np.float32), -v, output=1); K.append((a & ~((r['geomID'] >= 0) & (r['tfar'] < cell * 1.02))).reshape(d, h, w))
    return K
LINK = links()
def smooth(E, D, times):
    M = E @ np.array([.3, .5, .2]); V = np.concatenate([E, D * M[..., None]], -1); free = ~bad.reshape(d, h, w)
    for _ in range(times):
        S = V.copy(); C = np.ones((d, h, w))
        for K, ax in zip(LINK, (2, 1, 0)):
            a = [slice(None)] * 3; b = [slice(None)] * 3; a[ax] = slice(0, -1); b[ax] = slice(1, None); a, b = tuple(a), tuple(b); k = (K[a] & free[a] & free[b]).astype(float)
            S[a] += V[b] * k[..., None]; S[b] += V[a] * k[..., None]; C[a] += k; C[b] += k
        V = S / C[..., None]
    M = np.maximum(V[..., :3] @ np.array([.3, .5, .2]), 1e-9); return V[..., :3], V[..., 3:] / M[..., None]

t0 = time.time()
for i, rays in enumerate((RAYS // 6, RAYS // 6, RAYS // 4, RAYS // 3, RAYS)):
    E, D = round_(rays, i == 4); E, D = smooth(E, D, 6 if i < 4 else L.get('smooth', 4)); print(f'round {i + 1}: mean {E.mean():.3f}, {bad.mean() * 100:.0f}% inside things, {time.time() - t0:.0f} s', flush=True)
top = float(np.quantile(E.max(-1), .9995)); A = np.full((d, h, w, 4), 255, np.uint8); B = A.copy(); g = np.random.default_rng(0)
A[..., :3] = np.clip(np.sqrt(np.clip(E / top, 0, 1)) * 255 + g.random(E.shape), 0, 255); B[..., :3] = np.clip((D * .5 + .5) * 255 + .5, 0, 255)
head = json.dumps({'dim': [int(w), int(h), int(d)], 'min': [float(v) for v in lo], 'cell': cell, 'max': top}).encode(); head += b' ' * (-len(head) % 4)
os.makedirs(f'{ROOT}/art/light', exist_ok=True); open(f'{ROOT}/art/light/{level}.bin', 'wb').write(gzip.compress(struct.pack('<I', len(head)) + head + A.tobytes() + B.tobytes(), 9)); print('saved', os.path.getsize(f'{ROOT}/art/light/{level}.bin') // 1024, 'KB, max', round(top, 2))
