// Sculpts Pépin and writes js/pepin-mesh.js. Only needed after changing his shape or the lie of his fur.
//   npm install --no-save three@0.170.0 meshoptimizer && node tools/build-pepin.mjs
// He is modelled as one soft solid (blobs melted together), turned into a mesh, thinned out, and each
// point is given the bones it follows, which way its fur lies and how long that fur is.
import fs from 'node:fs';
import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer';
import { Cat, POSES, DEFAULT_LOOK } from '../js/cat.js';
import { BONES, HEAD_SCALE, placeBones } from '../js/pepin-rig.js';

await MeshoptSimplifier.ready;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- the rest pose: standing, tail straight out behind, paws square ----------
let J = null;
const cat = new Cat(DEFAULT_LOOK, class { setLook() { } update(dt, j) { J = j; } });
cat.pose = { ...POSES.stand, tailUp: .1, tailCurl: 0, sway: 0, breathe: 0, headP: 0 };
cat.target = cat.pose; cat.update(0);
const rest = {};
placeBones(J, (n, p, q) => { rest[n] = new THREE.Matrix4().compose(p.clone(), q.clone(), V(1, 1, 1)); });
const at = (n, x = 0, y = 0, z = 0) => V(x, y, z).applyMatrix4(rest[n]);

// ---------- distance functions ----------
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  const px = x - cx, py = y - cy, pz = z - cz;
  const k0 = Math.hypot(px / rx, py / ry, pz / rz), k1 = Math.hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz));
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1;
};
const cone = (x, y, z, a, b, ra, rb) => {
  const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, px = x - a.x, py = y - a.y, pz = z - a.z;
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - lerp(ra, rb, t);
};

// ---------- body ----------
const back = new THREE.CatmullRomCurve3(J.torso, false, 'centripetal');
// how thick he is along the back: [where, side, up]
const girth = [[0, .024, .028], [.12, .045, .052], [.3, .058, .064], [.5, .057, .064], [.7, .053, .065], [.88, .045, .056], [1, .026, .030]];
const ribs = [];
for (let i = 0; i <= 16; i++) {
  const u = i / 16, k = girth.findIndex(g => g[0] >= u), a = girth[Math.max(0, k - 1)], b = girth[Math.max(k, 1)];
  const t = clamp((u - a[0]) / (b[0] - a[0] || 1)), p = back.getPointAt(u);
  ribs.push([p.x, p.y - .004, p.z, lerp(a[1], b[1], t), lerp(a[2], b[2], t), .036]);
}
const [nb, nm, hb] = J.neck, tail = J.tail;
function body(x, y, z) {
  let d = 1;
  for (const r of ribs) d = smin(d, ell(x, y, z, ...r), .02);
  d = smin(d, cone(x, y, z, nb, nm, .049, .044), .025);
  d = smin(d, cone(x, y, z, nm, hb, .044, .037), .014);
  for (let i = 0; i < tail.length - 1; i++) d = smin(d, cone(x, y, z, tail[i], tail[i + 1], lerp(.0125, .006, i / 9), lerp(.0125, .006, (i + 1) / 9)), .0012);
  for (const s of ['l', 'r']) {
    const sd = s === 'l' ? 1 : -1;
    if (x * sd < -.01) continue;                     // keep each leg to its own side
    const L = J.legs['b' + s], F = J.legs['f' + s];
    let b = cone(x, y, z, L.hip, L.knee, .034, .022);
    b = smin(b, ell(x, y, z, L.hip.x + sd * .002, L.hip.y - .018, L.hip.z + .004, .027, .046, .042), .015);
    b = smin(b, cone(x, y, z, L.knee, L.hock, .0195, .0105), .014);
    b = smin(b, cone(x, y, z, L.hock, L.foot, .0105, .0098), .008);
    b = smin(b, paw(x, y, z, L.foot, sd, 1.08), .006);
    let f = cone(x, y, z, F.shoulder, F.elbow, .029, .0185);
    f = smin(f, ell(x, y, z, F.shoulder.x + sd * .002, F.shoulder.y + .006, F.shoulder.z - .004, .02, .044, .032), .018);
    f = smin(f, cone(x, y, z, F.elbow, F.foot, .0165, .0112), .012);
    f = smin(f, paw(x, y, z, F.foot, sd, 1.12), .006);
    d = smin(d, smin(b, f, .01), .016);
  }
  return d;
}
// A paw: a soft pad with four toes, sitting on the floor.
function paw(x, y, z, foot, sd, k) {
  const px = (x - foot.x) / k, py = y - .0105, pz = (z - foot.z) / k;
  let d = ell(px, py, pz, 0, .001, .003, .0125, .0105, .0145);
  for (const [tx, tz, r] of [[-.0092, .0125, .0056], [-.0033, .0168, .006], [.0033, .0168, .006], [.0092, .0125, .0056]])
    d = smin(d, ell(px, py, pz, tx * 1.02, -.0028, tz, r, r * 1.12, r * 1.25), .0024);
  return Math.max(d * k, .0012 - y);
}

// ---------- head (in head space, before HEAD_SCALE) ----------
const EYE = { x: .0205, y: .0035, z: .0305, r: .0124, yaw: .32, pitch: -.04, tilt: .2 };
const ey = [Math.sin(EYE.yaw), Math.cos(EYE.yaw)], ep = [Math.sin(EYE.pitch), Math.cos(EYE.pitch)], et = [Math.sin(EYE.tilt), Math.cos(EYE.tilt)];
// direction from the eye's centre, turned so +z looks out of the eye and +x is the outer corner
function eyeSpace(x, y, z) {
  let a = x - EYE.x, b = y - EYE.y, c = z - EYE.z;
  [a, c] = [a * ey[1] - c * ey[0], a * ey[0] + c * ey[1]];
  [b, c] = [b * ep[1] - c * ep[0], b * ep[0] + c * ep[1]];
  return [a * et[1] + b * et[0], b * et[1] - a * et[0], c];
}
// below 0 inside the almond opening between the lids
function almond(x, y, z) {
  const [a, b, c] = eyeSpace(x, y, z); if (c <= 0) return 1;
  const u = a / c, v = b / c, w = 1 - (u / .98) ** 2;
  if (w <= 0) return Math.abs(u) - .98 + .05;
  const top = .74 * w ** .62, low = -.66 * w ** .7;
  return Math.max(v - top, low - v);
}
function skullParts(x, y, z) {
  x = Math.abs(x);
  let d = ell(x, y, z, 0, .008, -.010, .042, .036, .045);
  d = smin(d, ell(x, y, z, .0265, -.010, .002, .0225, .0225, .027), .014);     // cheeks
  d = smin(d, ell(x, y, z, .0135, .0225, .018, .016, .012, .016), .012);       // brow
  d = smin(d, cone(x, y, z, V(0, .014, .0275), V(0, -.0035, .0465), .0135, .0072), .010); // bridge of the nose
  d = smax(d, -(ell(x, y, z, .0235, .003, .0465, .0125, .010, .0115)), .012);    // eye hollows
  d = smin(d, Math.hypot(x - EYE.x, y - EYE.y, z - EYE.z) - EYE.r - .0010, .011); // lids
  d = smin(d, ell(x, y, z, .004, -.0125, .0285, .0195, .0118, .0215), .010);   // upper jaw
  d = smin(d, ell(x, y, z, .0083, -.0150, .0438, .0108, .0085, .0118), .0055); // whisker pads
  d = smin(d, ell(x, y, z, 0, -.0056, .0508, .0060, .0043, .0048), .0032);     // nose
  d = smax(d, -cone(x, y, z, V(.0032, -.0068, .0575), V(.0060, -.0058, .0525), .0013, .0010), .0008); // nostrils
  d = smax(d, -cone(x, y, z, V(0, -.0100, .0560), V(0, -.0205, .0550), .0006, .0012), .0016);         // the cleft under the nose
  return d;
}
const jawPart = (x, y, z) => smin(ell(x, y, z, 0, -.0262, .0365, .0098, .0058, .0112), ell(x, y, z, 0, -.0248, .018, .0195, .0095, .024), .009);
// The mouth is modelled a little open so the lips are separate, and the jaw bone closes it.
export const MOUTH_OPEN = .15;
const jo = V(0, -.016, .008), co = Math.cos(-MOUTH_OPEN), so = Math.sin(-MOUTH_OPEN);
const jawBack = (y, z) => { const b = y - jo.y, c = z - jo.z; return [b * co - c * so + jo.y, b * so + c * co + jo.z]; };
function head(x, y, z) {
  let d = skullParts(x, y, z);
  const [jy, jz] = jawBack(y, z);
  const j = jawPart(Math.abs(x), jy, jz);
  // melt together at the back of the jaw, stay apart at the lips
  d = smin(d, j, lerp(.012, .0004, step(.018, .031, z)));
  // the inside of the mouth
  d = smax(d, -ell(x, y, z, 0, -.0218, .0320, .0110, .0019, .0165), .001);
  const e = Math.hypot(Math.abs(x) - EYE.x, y - EYE.y, z - EYE.z);
  const a = almond(Math.abs(x), y, z);
  if (a < .3) d = smax(d, -Math.max(a * e * .8, e - .03), .0009);
  d = Math.max(d, -(e - EYE.r + .0006));             // room for the eyeball
  return d;
}

// ---------- surface nets: a smooth mesh from a distance function ----------
function mesh(f, min, max, h) {
  const n = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / h) + 1), [nx, ny, nz] = n;
  const g = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[id(i, j, k)] = f(min[0] + i * h, min[1] + j * h, min[2] + k * h);
  const cell = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, c = 0;
    const edge = (a, b, ax, ay, az, dx, dy, dz) => { if ((a < 0) === (b < 0)) return; const t = a / (a - b); sx += ax + dx * t; sy += ay + dy * t; sz += az + dz * t; c++; };
    const v = (a, b, e) => g[id(i + a, j + b, k + e)];
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { edge(v(0, a, b), v(1, a, b), 0, a, b, 1, 0, 0); edge(v(a, 0, b), v(a, 1, b), a, 0, b, 0, 1, 0); edge(v(a, b, 0), v(a, b, 1), a, b, 0, 0, 0, 1); }
    if (!c) continue;
    cell[id(i, j, k)] = P.length / 3; P.push(min[0] + (i + sx / c) * h, min[1] + (j + sy / c) * h, min[2] + (k + sz / c) * h);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = g[id(i, j, k)] < 0;
    if (s !== g[id(i + 1, j, k)] < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], !s);
    if (s !== g[id(i, j + 1, k)] < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], !s);
    if (s !== g[id(i, j, k + 1)] < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], !s);
  }
  return { P: new Float32Array(P), I: new Uint32Array(I) };
}
function thin({ P, I }, tris, err) {
  const [idx] = MeshoptSimplifier.simplify(I, P, 3, tris * 3, err, ['LockBorder']);
  const map = new Map(), Q = [], K = new Uint32Array(idx.length);
  idx.forEach((v, i) => { let m = map.get(v); if (m === undefined) { m = map.size; map.set(v, m); Q.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); } K[i] = m; });
  return { P: new Float32Array(Q), I: K };
}
const grad = (f, p, e) => V(f(p.x + e, p.y, p.z) - f(p.x - e, p.y, p.z), f(p.x, p.y + e, p.z) - f(p.x, p.y - e, p.z), f(p.x, p.y, p.z + e) - f(p.x, p.y, p.z - e)).normalize();

// ---------- what each point is made of ----------
const out = { pos: [], nor: [], comb: [], bone: [], weight: [], fur: [], tint: [], idx: [] };
const B = Object.fromEntries(BONES.map((n, i) => [n, i]));
function put(p, n, comb, bones, fur, tint) {
  out.pos.push(p.x, p.y, p.z); out.nor.push(n.x, n.y, n.z);
  const c = comb.clone().addScaledVector(n, -comb.dot(n)); if (c.lengthSq() < 1e-6) c.set(0, -1, 0).addScaledVector(n, n.y); c.normalize();
  out.comb.push(c.x, c.y, c.z);
  bones = bones.sort((a, b) => b[1] - a[1]).slice(0, 4); while (bones.length < 4) bones.push(['spine0', 0]);
  const s = bones.reduce((t, b) => t + b[1], 0);
  let left = 255; bones.forEach((b, i) => { const w = i === 3 ? left : Math.min(left, Math.round(b[1] / s * 255)); left -= w; out.bone.push(B[b[0]]); out.weight.push(w); });
  out.fur.push(...fur); out.tint.push(...tint);
}
const FUR = [16, 13, 12];     // skin under the fur (sRGB)

// Body: each stretch of bone, how thick he is there, which way the fur lies and how long it is.
const segs = [];
const seg = (bone, a, b, r, lie, len, side = 0) => segs.push({ bone, a, b, r, lie, len, side });
const sp = [0, .19, .4, .6, .81, 1].map(u => back.getPointAt(u));
for (let i = 0; i < 5; i++) seg('spine' + i, sp[i], sp[i + 1], .05, V(0, -.35, -1), [.026, .026, .026, .027, .030][i]);
seg('neck0', nb, nm, .04, V(0, -.75, -.65), .043); seg('neck1', nm, hb, .038, V(0, -.55, -.8), .042);
seg('head', hb, J.head.position, .038, V(0, -.3, -1), .02);
for (let i = 0; i < 9; i++) { const d = V(0, 0, 0).subVectors(tail[i + 1], tail[i]); seg('tail' + i, tail[i], tail[i + 1], .011, d.normalize(), lerp(.032, .042, Math.sin(Math.min(1, i / 6) * Math.PI / 2)) * (i > 7 ? .85 : 1)); }
for (const s of ['l', 'r']) {
  const sd = s === 'l' ? 1 : -1, L = J.legs['b' + s], F = J.legs['f' + s];
  seg('thigh' + s, L.hip, L.knee, .036, V(sd * .1, -1, -.55), .026, sd); seg('shin' + s, L.knee, L.hock, .017, V(0, -1, -.35), .015, sd);
  seg('meta' + s, L.hock, L.foot, .011, V(0, -1, .1), .0062, sd); seg('bpaw' + s, L.foot, V(L.foot.x, .01, L.foot.z + .022), .012, V(0, -.35, 1), .0042, sd);
  seg('upper' + s, F.shoulder, F.elbow, .026, V(sd * .1, -1, -.4), .023, sd); seg('fore' + s, F.elbow, F.foot, .014, V(0, -1, -.15), .0115, sd);
  seg('fpaw' + s, F.foot, V(F.foot.x, .01, F.foot.z + .022), .012, V(0, -.35, 1), .0042, sd);
}
const raw = mesh(body, [-.1, -.004, -.47], [.1, .345, .2], .0024);
console.log('body', raw.I.length / 3);
const Bd = thin(raw, 11000, .004);
for (let i = 0; i < Bd.P.length; i += 3) {
  const p = V(Bd.P[i], Bd.P[i + 1], Bd.P[i + 2]), n = grad(body, p, .0015);
  const w = segs.map(s => {
    if (s.side && p.x * s.side < -.002) return 0;
    const ab = V(0, 0, 0).subVectors(s.b, s.a), t = clamp(V(0, 0, 0).subVectors(p, s.a).dot(ab) / ab.lengthSq());
    const d = p.distanceTo(s.a.clone().addScaledVector(ab, t)) / s.r;
    return 1 / (.02 + d ** 6);
  });
  const sum = w.reduce((a, b) => a + b, 0), lie = V(0, 0, 0); let len = 0;
  w.forEach((k, j) => { lie.addScaledVector(segs[j].lie, k / sum); len += segs[j].len * k / sum; });
  const at4 = w.map((k, j) => [segs[j].bone, k / sum]).filter(b => b[1] > .015);
  const main = segs[w.indexOf(Math.max(...w))].bone;
  // the long parts: ruff and bib, belly, breeches, and the feathering behind the forelegs
  const front = step(.1, .17, p.z) * step(.12, .18, p.y);
  if (/spine|neck/.test(main)) {
    len += front * .005 * step(.25, -.3, n.y);
    if (n.y < 0 && p.z < .12) len += .008 * step(0, -.8, n.y);
    lie.y -= front * 2.6; lie.z += front * .15;
    lie.x += Math.sign(p.x) * front * .25;
  }
  if (/thigh/.test(main)) len += .012 * step(.1, -.8, n.z);
  if (/shin/.test(main)) len += .010 * step(.1, -.8, n.z);
  if (/upper|fore/.test(main)) len += .007 * step(.2, -.8, n.z);
  const inner = /thigh|shin|upper|fore/.test(main) ? step(.35, 1, -n.x * Math.sign(p.x)) : 0;
  len *= 1 - inner * .45;
  let ao = 0; for (const h of [.008, .02, .04]) ao += clamp(body(p.x + n.x * h, p.y + n.y * h, p.z + n.z * h) / h) / 3;
  const under = /paw/.test(main) && n.y < -.6;
  const sock = /bpaw|fpaw/.test(main) || (/meta|fore/.test(main) && p.y < .05);
  const locket = Math.hypot(p.x / .02, (p.y - .185) / .034) < 1 && p.z > .12 && n.z > .1;
  put(p, n, lie, at4, [under ? 0 : len, ao, under ? 0 : 1, 0], under ? [52, 34, 34, 0] : [...FUR, sock ? 255 : locket ? 128 : 0]);
}
out.idx.push(...Bd.I);

// Head.
const headM = rest.head.clone().scale(V(HEAD_SCALE, HEAD_SCALE, HEAD_SCALE)), headR = new THREE.Matrix3().setFromMatrix4(rest.head);
const rawH = mesh(head, [-.056, -.046, -.06], [.056, .05, .068], .00085);
console.log('head', rawH.I.length / 3);
const Hd = thin(rawH, 11000, .003);
const base = out.pos.length / 3;
for (let i = 0; i < Hd.P.length; i += 3) {
  const h = V(Hd.P[i], Hd.P[i + 1], Hd.P[i + 2]), n = grad(head, h, .0004), ax = Math.abs(h.x), sg = Math.sign(h.x) || 1;
  const e = V(ax - EYE.x, h.y - EYE.y, h.z - EYE.z), eyeD = e.length() - EYE.r, al = almond(ax, h.y, h.z);
  // fur grows away from the nose: up over the forehead, out and back over the cheeks
  const lie = V(h.x * 1.1, h.y + .008, h.z - .066).normalize();
  if (h.y > 0 && ax < .02) lie.set(h.x * 8, .55, -.8);
  lie.y -= step(.012, .035, ax) * step(.012, -.02, h.y) * .55;
  const away = step(.0065, .001, eyeD) * step(.0, .01, h.z - .02);
  if (away > 0) lie.lerp(V(e.x * sg, e.y, e.z * .3).normalize(), away * .75);
  const [jy, jz] = jawBack(h.y, h.z), jd = jawPart(ax, jy, jz), sd = skullParts(h.x, h.y, h.z);
  const inMouth = ell(h.x, h.y, h.z, 0, -.0218, .0320, .0111, .0021, .0167) < .0004 && h.z > .012;
  const nose = ell(ax, h.y, h.z, 0, -.0060, .0520, .0062, .0047, .0048) < .0006 && h.z > .0495 && h.y > -.0115 + ax * .5 && h.y < -.0022 && !inMouth;
  const socket = al < .02 && eyeD < .0035 && h.z > .015;
  const rim = eyeD < .004 && h.z > .015 ? step(.16, .03, al) : 0;
  let len = lerp(.0028, .0085, step(.035, .0, h.z));
  len = lerp(len, .026, step(.018, .038, ax) * step(.032, .002, h.z) * step(.022, -.004, h.y));  // cheek ruff
  len = lerp(len, .026, step(-.01, -.04, h.z) * step(.035, .005, h.y));
  len = lerp(len, .006, step(-.014, -.026, h.y) * step(.012, .03, h.z));                          // chin
  len *= 1 - away * .6;
  len = lerp(.0012, len, step(.0005, .0055, ell(ax, h.y, h.z, 0, -.0218, .0320, .0110, .0019, .0165)));   // short at the lips
  if (nose || inMouth || socket) len = 0;
  const isJaw = jd < sd ? step(.004, .018, h.z) : 0;
  let ao = 0; for (const k of [.003, .008, .016]) ao += clamp(head(h.x + n.x * k, h.y + n.y * k, h.z + n.z * k) / k) / 3;
  const tint = inMouth ? [96, 40, 44, 0] : nose ? [44, 34, 35, 0] : socket || rim > .5 ? [15, 11, 11, 0] : [...FUR, 0];
  const p = h.clone().applyMatrix4(headM);
  const nk = step(-.018, -.05, h.z) * .5;
  put(p, n.applyMatrix3(headR), lie.applyMatrix3(headR), [['head', (1 - isJaw) * (1 - nk) + 1e-4], ['jaw', isJaw], ['neck1', nk * (1 - isJaw)]],
    [len, ao, len ? 1 : 0, nose ? 1 : inMouth ? .7 : socket || rim > .5 ? .5 : 0], tint);
}
out.idx.push(...Array.from(Hd.I, i => i + base));

// Ears: a cupped leaf with bare skin inside and short fur behind.
const EW = 12, EH = 12;
for (const s of ['l', 'r']) {
  const sd = s === 'l' ? 1 : -1, M = rest['ear' + s], R = new THREE.Matrix3().setFromMatrix4(M);
  const shape = (u, v, k) => {                      // u across (outer edge is +), v up, k 0 inside / 1 back
    const w = .0235 * (1 - v ** 1.7) ** .8 * (1 + .1 * Math.sin(v * Math.PI));
    const cup = (1 - v * .55);
    const a = u * 1.25;
    const y = v * .043 - (1 - v) ** 2 * .012 * (1 - .25 * u);
    return V(sd * (w * Math.sin(a) / Math.sin(1.25) + v * v * .003), y, -.015 * cup * Math.cos(a) * (w / .0235) ** .5 + .006 - v * .004 - k * .0014 * (1 - Math.abs(u) ** 6)).multiplyScalar(HEAD_SCALE);
  };
  for (const k of [0, 1]) {
    const b0 = out.pos.length / 3;
    for (let j = 0; j <= EH; j++) for (let i = 0; i <= EW; i++) {
      const u = i / EW * 2 - 1, v = j / EH * .985, e = .01;
      const p = shape(u, v, k), n = V(0, 0, 0).crossVectors(shape(u + e, v, k).sub(shape(u - e, v, k)), shape(u, Math.min(.99, v + e), k).sub(shape(u, v - e, k))).multiplyScalar(k ? -sd : sd).normalize();
      const edge = Math.abs(u) ** 4;
      const len = k ? lerp(.006, .0022, step(0, .4, v)) : .0032 * edge;
      const lie = k ? V(0, 1, -.1) : V(sd * u * .6, 1, .3);
      put(p.applyMatrix4(M), n.applyMatrix3(R), lie.applyMatrix3(R), [['ear' + s, 1]], [len, k ? 1 : lerp(.55, 1, v), k ? 1 : edge, k ? 0 : .25], k ? [...FUR, 0] : [104, 70, 66, 0].map((c, q) => q < 3 ? lerp(c, FUR[q], edge * .85 + .15 * (1 - v)) : c));
    }
    for (let j = 0; j < EH; j++) for (let i = 0; i < EW; i++) {
      const a = b0 + j * (EW + 1) + i, b = a + 1, c = a + EW + 1, d = c + 1;
      if ((k === 1) === (sd === 1)) out.idx.push(a, c, b, b, c, d); else out.idx.push(a, b, c, b, d, c);
    }
  }
}

// ---------- pack ----------
const n = out.pos.length / 3; if (n > 65535) throw new Error('too many points');
const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
out.pos.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); });
const size = Math.max(...hi.map((v, i) => v - lo[i]));
const parts = {
  position: Uint16Array.from(out.pos, (v, i) => Math.round((v - lo[i % 3]) / size * 65535)),
  normal: Int8Array.from(out.nor, v => Math.round(v * 127)), comb: Int8Array.from(out.comb, v => Math.round(v * 127)),
  skinIndex: Uint8Array.from(out.bone), skinWeight: Uint8Array.from(out.weight),
  fur: Uint8Array.from(out.fur, (v, i) => Math.round(clamp(i % 4 ? v : v / .05) * 255)), tint: Uint8Array.from(out.tint, v => Math.round(v)),
  index: Uint16Array.from(out.idx),
};
const b64 = Object.entries(parts).map(([k, a]) => `  ${k}: '${Buffer.from(a.buffer).toString('base64')}',`).join('\n');
const f = a => a.map(v => +v.toFixed(6));
fs.writeFileSync(new URL('../js/pepin-mesh.js', import.meta.url), `// Pépin's shape, written by tools/build-pepin.mjs. Don't edit by hand.
export default {
  count: ${n}, origin: ${JSON.stringify(f(lo))}, size: ${size}, mouthOpen: ${MOUTH_OPEN},
  eye: ${JSON.stringify(EYE)},
  rest: ${JSON.stringify(Object.fromEntries(BONES.map(b => [b, f([...V(0, 0, 0).setFromMatrixPosition(rest[b]), ...new THREE.Quaternion().setFromRotationMatrix(rest[b])])])))},
${b64}
};
`);
console.log('points', n, 'triangles', out.idx.length / 3, 'kB', Math.round(b64.length / 1024));
