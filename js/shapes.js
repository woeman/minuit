// Shape helpers shared by the furniture, the rooms and the street: boxes with softened edges, turned pieces,
// mouldings with mitred corners, cloth that hangs or lies, and pillows.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { metric, metricRound } from './assets.js';
import { rng } from './materials.js';

const TAU = Math.PI * 2, V2 = THREE.Vector2, V3 = THREE.Vector3;
let seq = 0;
const shift = m => (seq = (seq + 1) % 997, { grain: m?.userData?.grain, ox: seq * .371 % 3, oy: seq * .713 % 3, oz: seq * .177 % 3 });

export function put(geo, mat, x, y, z, parent, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent?.add(m); return m;
}
// Boxes stand on y. rbox has rounded edges of radius r.
export function rbox(w, h, d, r, mat, x = 0, y = 0, z = 0, parent) {
  const rr = Math.min(r, w / 2, h / 2, d / 2) * .999;
  return put(metric(new RoundedBoxGeometry(w, h, d, rr < .012 ? 1 : 3, rr), shift(mat)), mat, x, y + h / 2, z, parent);
}
export function box(w, h, d, mat, x = 0, y = 0, z = 0, parent) {
  return put(metric(new THREE.BoxGeometry(w, h, d), shift(Array.isArray(mat) ? mat[0] : mat)), mat, x, y + h / 2, z, parent);
}
export function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, parent, seg = 24) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg); metricRound(g, (rt + rb) * Math.PI, h);
  if (mat?.userData?.grain) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), u.getX(i)); }
  return put(g, mat, x, y + h / 2, z, parent);
}
export function lathe(profile, mat, x = 0, y = 0, z = 0, parent, seg = 32) {
  let len = 0, R = 0; profile.forEach((p, i) => { R = Math.max(R, p[0]); if (i) len += Math.hypot(p[0] - profile[i - 1][0], p[1] - profile[i - 1][1]); });
  return put(metricRound(new THREE.LatheGeometry(profile.map(p => new V2(p[0], p[1])), seg), TAU * R * .8, len), mat, x, y, z, parent);
}
// A lathe whose given points are joined by a smooth curve.
export function turned(pts, mat, x, y, z, parent, seg = 28, steps = 40) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(p[0], p[1], 0)), false, 'centripetal');
  return lathe(c.getPoints(steps).map(p => [Math.max(0, p.x), p.y]), mat, x, y, z, parent, seg);
}
export function tube(pts, r, mat, parent, seg = 32, rs = 8) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p)), false, 'centripetal');
  return put(metricRound(new THREE.TubeGeometry(c, seg, r, rs), c.getLength(), TAU * r), mat, 0, 0, 0, parent);
}

// A moulding run round a w x h rectangle, facing +z and centred on the origin, with mitred corners.
// profile: [[distance in from the edge, height], ...] from the outside in.
export function frameGeo(w, h, profile) {
  const p = [], n = [], u = [], sides = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  sides.forEach(([sx, sy], s) => {                               // outward direction of this side
    const L = sx ? h : w, D = sx ? w : h;
    for (let i = 0; i < profile.length - 1; i++) {
      const [a0, z0] = profile[i], [a1, z1] = profile[i + 1], l = Math.hypot(a1 - a0, z1 - z0) || 1, nx = (z1 - z0) / l, nz = (a1 - a0) / l;
      const P = (a, z, t) => { const o = D / 2 - a, k = t * (L / 2 - a); return [sx * o - sy * k, sy * o + sx * k, z]; };
      const q = [P(a0, z0, -1), P(a0, z0, 1), P(a1, z1, 1), P(a1, z1, -1)], v = profile.slice(0, i + 1).reduce((t, c, j, A) => j ? t + Math.hypot(c[0] - A[j - 1][0], c[1] - A[j - 1][1]) : 0, 0);
      // the slope faces outwards where the profile rises
      for (const [k, t, vv] of [[0, -1, v], [1, 1, v], [2, 1, v + l], [0, -1, v], [2, 1, v + l], [3, -1, v + l]]) { p.push(...q[k]); n.push(sx * nx, sy * nx, nz); u.push(t * L / 2 + s * .37, vv); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g;
}
// Rounds a profile's corners into curves: k points between each pair of a smooth path.
export const curve = (pts, k = 14) => new THREE.SplineCurve(pts.map(p => new V2(...p))).getPoints(k).map(p => [p.x, p.y]);
export const OGEE = curve([[0, 0], [0, .012], [.01, .017], [.016, .01], [.026, .006], [.034, 0]], 10);

// A panelled leaf (door, cupboard, wainscot), w x h x t, standing on y with its left edge at x = 0. rows: [[from, to], ...] of panels.
export function panelled(w, h, t, mat, rows, { stile = .1, faces = [1, -1], cols = 1, parent, depth = .012, mould = OGEE } = {}) {
  const g = new THREE.Group(); parent?.add(g);
  const cw = (w - stile * (cols + 1)) / cols, B = (bw, bh, x, y, bt = t) => box(bw, bh, bt, mat, x, y, 0, g);
  for (let c = 0; c <= cols; c++) B(stile, h, stile / 2 + c * (cw + stile), 0);
  const ys = [0, ...rows.flat(), h];
  for (let c = 0; c < cols; c++) {
    const x = stile + cw / 2 + c * (cw + stile);
    for (let i = 0; i < ys.length; i += 2) if (ys[i + 1] - ys[i] > .001) B(cw, ys[i + 1] - ys[i], x, ys[i]);
    for (const [a, b] of rows) {
      B(cw, b - a, x, a, Math.max(.006, t - depth * 2));
      for (const f of faces) {
        const fr = put(frameGeo(cw, b - a, mould), mat, x, (a + b) / 2, f * (t / 2 - depth * .55), g); if (f < 0) fr.rotation.y = Math.PI;
        if (cw > .22 && b - a > .22) { const r = put(frameGeo(cw - .11, b - a - .11, [[0, 0], [.004, .003], [.028, .009], [.03, .009]]), mat, x, (a + b) / 2, f * (t / 2 - depth), g); if (f < 0) r.rotation.y = Math.PI; const pl = put(metric(new THREE.PlaneGeometry(cw - .168, b - a - .168)), mat, x, (a + b) / 2, f * (t / 2 - depth + .009), g, false); if (f < 0) pl.rotation.y = Math.PI; }
      }
    }
  }
  return g;
}

// ---------- soft things ----------
export function noise2(seed) { // smooth value noise
  const r = rng(seed), T = Array.from({ length: 289 }, () => r() * 2 - 1), s = t => t * t * (3 - 2 * t);
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j), q = (p, k) => T[((p % 17) + 17) % 17 + (((k % 17) + 17) % 17) * 17]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
}
// A sheet given by f(u, v) -> [x, y, z], u and v from 0 to 1, with UVs in metres.
export function sheet(nu, nv, f, mat, parent, w = 1, h = 1) {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv), P = g.attributes.position, U = g.attributes.uv;
  for (let i = 0; i < P.count; i++) { const u = U.getX(i), v = U.getY(i); P.setXYZ(i, ...f(u, v)); U.setXY(i, u * w, v * h); }
  g.computeVertexNormals(); return put(g, mat, 0, 0, 0, parent);
}
// A cover lying over a block w x l whose top is at y, hanging down by drop at the sides (and foot), with creases.
export function cover(w, l, y, drop, mat, parent, { seed = 3, puff = .03, crease = .014, z0 = -.5, z1 = .5, round = .06 } = {}) {
  const n = noise2(seed), W = w + drop * 2;
  return sheet(56, 64, (u, v) => {
    const s = (u - .5) * W, over = Math.max(0, Math.abs(s) - w / 2 + round), a = Math.min(over / round, Math.PI / 2);
    let x = Math.sign(s) * (Math.min(Math.abs(s), w / 2 - round) + round * Math.sin(a)), yy = y - round * (1 - Math.cos(a)) - Math.max(0, over - round * Math.PI / 2);
    const z = (z0 + (z1 - z0) * (1 - v)) * l, flat = Math.max(0, 1 - over / .08), hang = 1 - flat;
    const c = n(s * 5 + z * 2, z * 4 - s) * .5 + n(s * 11 + 3, z * 9 + s * 5) * .3 + Math.pow(Math.abs(n(s * 4 + z * 5, z * 3 - s * 4)), .6) * -.55;
    yy += flat * (puff * (1 - Math.pow(Math.abs(s) / (w / 2), 4) * .6) + c * crease);
    x += Math.sign(s) * hang * (.012 + (Math.sin(z * 17 + n(z * 3, 1) * 4) * .5 + .5) * .03 * Math.min(1, over / drop));
    return [x, yy, z + hang * n(z * 6, s * 3) * .01];
  }, mat, parent, W, l * (z1 - z0));
}
export function pillow(w, h, d, mat, x, y, z, parent, seed = 1) {
  const g = new THREE.SphereGeometry(1, 36, 24), P = g.attributes.position, n = noise2(seed + 40), v = new V3(), e = (t, k) => Math.sign(t) * Math.pow(Math.abs(t), k);
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); const X = e(v.x, .5), Z = e(v.z, .5), R = Math.max(Math.abs(X), Math.abs(Z)), t = Math.pow(Math.max(0, 1 - Math.pow(R, 3.2)), .55);
    const cr = n(X * 3 + 7, Z * 3) * .16 + n(X * 8, Z * 8 + 4) * .07, pull = 1 - .06 * (1 - Math.abs(X)) * Math.abs(Z) - .06 * (1 - Math.abs(Z)) * Math.abs(X);
    P.setXYZ(i, X * w / 2 * pull, Math.sign(v.y) * t * h / 2 * (1 + cr * (v.y > 0 ? 1 : .3)), Z * d / 2 * pull);
  }
  g.computeVertexNormals(); metric(g); return put(g, mat, x, y + h / 2, z, parent);
}
// Cloth hanging in folds from a rail: w wide, h tall, folds waves deep d.
export function drapes(w, h, d, folds, mat, x, y, z, parent, { seed = 2, gather = 0 } = {}) {
  const n = noise2(seed + 9);
  const m = sheet(folds * 10, 18, (u, v) => {
    const t = 1 - v, a = u * folds * TAU + n(u * 6, t * 1.4) * 1.3, squeeze = 1 - gather * Math.sin(Math.min(1, t / .62) * Math.PI / 2) * (t < .62 ? 1 : 1 - (t - .62) * .9);
    return [(u - .5) * w * squeeze + Math.sin(a * 2) * .008, -t * h, Math.sin(a) * d * (.55 + .45 * t) + n(u * 9, t * 3) * d * .35];
  }, mat, parent, w * 1.7, h);
  m.position.set(x, y, z); return m;
}
