// Things for the Métro and the Gare du Nord: the Métro train, the London express, seats, machines, luggage and signs.
import * as THREE from 'three';
import { M, rng } from './materials.js';
import { surface, plain, metric } from './assets.js';
import { put, box, rbox, cyl, turned, tube, sheet, fuse, frameGeo, pillow } from './shapes.js';
import { drawing } from './props.js';
import { display } from './vehicle.js';

const TAU = Math.PI * 2;
const at = (o, x, y, z, parent, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; parent?.add(o); return o; };
const shapeOf = (pts) => new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
// A rounded rectangle, as a hole or a shape of its own.
function round(P, x, y, w, h, r) {
  P.moveTo(x - w / 2 + r, y); P.lineTo(x + w / 2 - r, y); P.quadraticCurveTo(x + w / 2, y, x + w / 2, y + r); P.lineTo(x + w / 2, y + h - r); P.quadraticCurveTo(x + w / 2, y + h, x + w / 2 - r, y + h);
  P.lineTo(x - w / 2 + r, y + h); P.quadraticCurveTo(x - w / 2, y + h, x - w / 2, y + h - r); P.lineTo(x - w / 2, y + r); P.quadraticCurveTo(x - w / 2, y, x - w / 2 + r, y); return P;
}
// A flat panel with its own picture, facing +z.
export function board(w, h, map, x, y, z, parent, { ry = 0, glow = 0, rough = .3 } = {}) {
  const m = put(new THREE.PlaneGeometry(w, h), plain('#ffffff', glow ? { map, roughness: rough, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: glow } : { map, roughness: rough }), x, y, z, parent, false); m.rotation.y = ry; return m;
}
// Enamelled station lettering.
export const lettering = (text, w, h, { bg = '#1c3f7c', fg = '#f4f2ea', size = .62, font = '600 {}px Jost, "Helvetica Neue", Arial, sans-serif', edge = '#f4f2ea', left = false } = {}) =>
  drawing(['gare', text, w, h, bg, size].join(), 1024, Math.round(1024 * h / w), (c, W, H) => {
    c.fillStyle = bg; c.fillRect(0, 0, W, H); if (edge) { c.strokeStyle = edge; c.lineWidth = H * .035; c.strokeRect(H * .07, H * .07, W - H * .14, H - H * .14); }
    c.fillStyle = fg; c.textAlign = left ? 'left' : 'center'; c.textBaseline = 'middle'; let s = H * size; do c.font = font.replace('{}', Math.round(s--)); while (c.measureText(text).width > W - H * .5); c.fillText(text, left ? H * .3 : W / 2, H * .54);
  });

// ---------- the Métro train ----------
export const CAR = { len: 10.1, w: 2.35, doors: [-2.6, 2.6], h: 1.95 };
// One carriage along x, its floor at y = 0. userData.doors(v) slides the doors on the +z side: 0 shut, 1 open.
export function metroCar({ front = false, dest = 'GARE DU NORD' } = {}) {
  const g = new THREE.Group(), S = new THREE.Group(); g.add(S);
  const L = CAR.len - .3, W = CAR.w / 2, T = 2.12, D = 1.36;
  const cream = plain('#e9e6da', { roughness: .28, clearcoat: .6, clearcoatRoughness: .15 }), jade = plain('#2f8f80', { roughness: .28, clearcoat: .6, clearcoatRoughness: .15 }), dark = plain('#1b1e20', { roughness: .6 }), alu = plain('#b9bdbf', { roughness: .35, metalness: .8 });
  const lining = plain('#d9d4c6', { roughness: .55 }), seatM = M.fabric('#3a5f8a'), pole = plain('#d9b13b', { roughness: .22, metalness: .3 }), glass = M.glass(.14), rub = surface('rubber', '#5a5d60');
  for (const s of [1, -1]) {
    // the side: sheet metal with openings for windows and doors
    const wall = shapeOf([[-L / 2, -.32], [L / 2, -.32], [L / 2, T], [-L / 2, T]]);
    for (const x of CAR.doors) wall.holes.push(round(new THREE.Path(), x, 0, D, CAR.h, .09));
    const wins = [[-4.15, 1.2], [0, 3.1], [4.15, 1.2]]; for (const [x, w] of wins) wall.holes.push(round(new THREE.Path(), x, .86, w, .92, .1));
    const G = new THREE.ExtrudeGeometry(wall, { depth: .05, bevelEnabled: false }); const F = at(new THREE.Group(), 0, 0, 0, S, s > 0 ? 0 : Math.PI);
    put(metric(G), cream, 0, 0, W - .05, F);
    for (const [a, b] of [[-L / 2, -2.6 - D / 2], [-2.6 + D / 2, 2.6 - D / 2], [2.6 + D / 2, L / 2]]) { rbox(b - a - .01, .42, .012, .004, jade, (a + b) / 2, .16, W + .004, F); box(b - a, .015, .016, alu, (a + b) / 2, .62, W + .002, F); }
    box(L, .14, .012, jade, 0, T - .12, W + .003, F);
    for (const [x, w] of wins) { put(new THREE.PlaneGeometry(w, .92), glass, x, 1.32, W - .025, F, false); const f = put(frameGeo(w + .05, .97, [[0, 0], [0, .014], [.04, .014], [.045, 0]]), dark, x, 1.32, W + .001, F, false); f.renderOrder = 0; if (w > 2) for (const k of [-.5, .5]) box(.045, .92, .05, dark, x + k, .86, W - .025, F); box(w - .06, .03, .03, alu, x, 1.5, W - .06, F); }
    for (const x of CAR.doors) { const p = new THREE.Shape(); round(p, x, -.02, D + .1, CAR.h + .07, .11); p.holes.push(round(new THREE.Path(), x, 0, D, CAR.h, .09)); put(metric(new THREE.ExtrudeGeometry(p, { depth: .07, bevelEnabled: false })), alu, 0, 0, W - .055, F); box(D, .02, .1, alu, x, -.02, W - .07, F); put(new THREE.SphereGeometry(.028, 14, 8), plain('#d8781e', { emissive: '#ff8a20', emissiveIntensity: 1.2 }), x, 2.05, W + .01, F); }
  }
  // roof, floor, ceiling lights
  sheet(1, 18, (u, v) => { const a = v * Math.PI; return [(u - .5) * L, T + Math.sin(a) ** .6 * .33, -Math.cos(a) * W]; }, plain('#c9c8bf', { roughness: .5, side: THREE.DoubleSide }), S);
  box(L, .06, W * 2 - .12, rub, 0, -.06, 0, S); box(L, .26, W * 2 - .3, dark, 0, -.34, 0, S);
  const ceil = new THREE.PlaneGeometry(L - .1, W * 2 - .1); ceil.rotateX(Math.PI / 2); put(ceil, lining, 0, T + .02, 0, S, false);
  for (const s of [-1, 1]) box(L - .4, .03, .16, plain('#fff8ea', { emissive: '#fff1d6', emissiveIntensity: 3.2 }), 0, T - .02, s * .55, S);
  for (const e of [-1, 1]) { // the ends, with their doors
    if (front && e > 0) continue; const P = shapeOf([[-W, -.32], [W, -.32], [W, T], [.8, T + .28], [-.8, T + .28], [-W, T]]); P.holes.push(round(new THREE.Path(), 0, 1.0, .6, .8, .08));
    const q = put(metric(new THREE.ExtrudeGeometry(P, { depth: .05, bevelEnabled: false })), cream, e * (L / 2 - (e > 0 ? .05 : 0)), 0, 0, S); q.rotation.y = Math.PI / 2; const w = put(new THREE.PlaneGeometry(.6, .8), glass, e * (L / 2 - .03), 1.4, 0, S, false); w.rotation.y = e * Math.PI / 2; box(.34, .5, 1.3, dark, e * (L / 2 + .1), -.3, 0, S);
  }
  if (front) { // the driver's end: a raked face, a big windscreen, lamps, and where it is going
    const P = (u, v) => { const y = -.32 + v * (T + .55), z = (u - .5) * 2, k = 1 - Math.pow(Math.abs(z), 6), up = Math.max(0, y - .75); return [L / 2 - .02 + .3 * k - up * .2 * k, Math.min(y, T + .32 - Math.pow(Math.abs(z), 3) * .3), z * W]; };
    sheet(28, 22, P, plain('#e9e6da', { roughness: .28, clearcoat: .6, side: THREE.DoubleSide }), S);
    sheet(24, 4, (u, v) => { const p = P(u, .10 + v * .17); return [p[0] + .006, p[1], p[2] * 1.003]; }, plain('#2f8f80', { roughness: .28, side: THREE.DoubleSide }), S);
    sheet(24, 10, (u, v) => { const p = P(.09 + u * .82, .47 + v * .31); return [p[0] + .01, p[1], p[2]]; }, plain('#0d1114', { roughness: .04, envMapIntensity: 2, side: THREE.DoubleSide }), S);
    const d = display(dest, 1.25, .17, L / 2 + .115, 2.1, 0, S, Math.PI / 2, 3); d.rotation.z = 0;
    for (const s of [-1, 1]) { const l = put(new THREE.SphereGeometry(.085, 18, 12), plain('#fffbe8', { emissive: '#fff2cf', emissiveIntensity: 9 }), L / 2 + .235, .52, s * .78, S); l.scale.x = .3; const r = put(new THREE.SphereGeometry(.05, 14, 10), plain('#7c1512', { roughness: .1 }), L / 2 + .245, .52, s * .56, S); r.scale.x = .3; }
  }
  if (front) { const x = L / 2 - .95; for (const [z, w] of [[-.72, .8], [.72, .8]]) box(.04, T, w, lining, x, 0, z, S); box(.05, T, .64, jade, x, 0, 0, S); for (const z of [-.72, 0, .72]) put(new THREE.PlaneGeometry(.42, .6), dark, x - .027, 1.4, z, S, false).rotation.y = -Math.PI / 2; }   // the driver's door
  // inside: benches back to back, grab poles, a line map over each door
  for (const s of [-1, 1]) for (const x of [-4.2, -1.3, -.45, .45, 1.3, 4.2]) { if (x > 4 && front) continue; const q = at(new THREE.Group(), x, 0, s * .72, S, Math.sign(-x || 1) * (Math.abs(x) === .45 || Math.abs(x) > 4 ? -1 : 1) * Math.PI / 2); rbox(.82, .08, .42, .03, seatM, 0, .4, 0, q); const b = rbox(.82, .5, .07, .03, seatM, 0, .48, -.2, q); b.rotation.x = -.1; rbox(.1, .4, .3, .01, alu, 0, 0, -.02, q); }
  for (const x of CAR.doors) { cyl(.017, .017, T, pole, x, 0, 0, S, 14); for (const s of [-1, 1]) for (const e of [-1, 1]) cyl(.015, .015, T, pole, x + e * .82, 0, s * .68, S, 12); }
  for (const s of [-1, 1]) { const b = cyl(.014, .014, L - 1, pole, 0, 0, 0, S, 10); b.rotation.z = Math.PI / 2; b.position.set(0, 1.85, s * .5); }
  const line = drawing('ligne', 1024, 96, (c) => { c.fillStyle = '#f2f0e8'; c.fillRect(0, 0, 1024, 96); c.strokeStyle = '#2f8f80'; c.lineWidth = 9; c.beginPath(); c.moveTo(60, 66); c.lineTo(970, 66); c.stroke(); c.font = '600 17px Arial'; ['Gare du Nord', 'Poissonnière', 'Rue des Martyrs', 'Trinité', 'Opéra', 'Pont Neuf', 'Jardins', 'Lumières'].forEach((t, i) => { const x = 60 + i * 130; c.fillStyle = '#fff'; c.strokeStyle = '#1b1b1b'; c.lineWidth = 4; c.beginPath(); c.arc(x, 66, 9, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#1b2430'; c.save(); c.translate(x - 4, 48); c.rotate(-.22); c.fillText(t, 0, 0); c.restore(); }); });
  for (const s of [-1, 1]) for (const x of CAR.doors) board(1.3, .13, line, x, 2.03, -s * (W - .056), S, { ry: s > 0 ? 0 : Math.PI });
  fuse(S);
  // the doors on the platform side slide; the others stay shut
  const leaf = (side, parent, zs) => { const w = D / 2, q = new THREE.Group(); parent.add(q); const p = new THREE.Shape(); round(p, side * w / 2, 0, w - .004, CAR.h, .03); p.holes.push(round(new THREE.Path(), side * w / 2, .82, w - .22, .98, .09)); put(metric(new THREE.ExtrudeGeometry(p, { depth: .03, bevelEnabled: false })), jade, 0, 0, zs, q); put(new THREE.PlaneGeometry(w - .22, .98), glass, side * w / 2, 1.31, zs + .015, q, false); box(.016, CAR.h, .034, dark, side * .008, 0, zs + .015, q); return q; };
  const halves = [-1, 1].map(s => { const h = new THREE.Group(); g.add(h); for (const x of CAR.doors) { const q = leaf(s, h, W - .105); q.position.x = x; } fuse(h); h.traverse(o => { o.frustumCulled = false; }); return h; });
  const back = new THREE.Group(); back.rotation.y = Math.PI; g.add(back); for (const x of CAR.doors) for (const s of [-1, 1]) leaf(s, back, W - .105).position.x = x; fuse(back);
  const wheels = new THREE.Group(); g.add(wheels); for (const x of [-3.4, -2.4, 2.4, 3.4]) for (const s of [-1, 1]) { const w = cyl(.4, .4, .12, dark, 0, 0, 0, wheels, 26); w.rotation.x = Math.PI / 2; w.position.set(x, -.72, s * .75); } box(1.9, .3, 1.7, dark, -2.9, -.8, 0, wheels); box(1.9, .3, 1.7, dark, 2.9, -.8, 0, wheels); fuse(wheels);
  g.userData.dynamic = true; g.userData.doors = v => { halves[0].position.x = -v * D * .47; halves[1].position.x = v * D * .47; };
  return g;
}

// ---------- on the platform ----------
// A row of moulded shell seats on a beam. Facing +z, centred, standing on y = 0.
export function shellSeats(n = 5, color = '#d9702a') {
  const g = new THREE.Group(), sh = plain(color, { roughness: .25, clearcoat: .7, side: THREE.DoubleSide }), leg = plain('#4a4d4f', { roughness: .4, metalness: .6 }), w = .56;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w, q = at(new THREE.Group(), x, 0, 0, g);
    sheet(16, 26, (u, v) => { const a = (u - .5) * 2, t = v * 2.2; let y, z; if (t < 1) { z = .24 - t * .4; y = .43 - Math.sin(t * Math.PI / 2) * .03; } else { const k = t - 1; z = -.16 - Math.sin(k * 1.1) * .1 - k * .05; y = .40 + k * .36; } const e = Math.pow(Math.abs(a), 3), hw = .245 * (1 - .22 * Math.max(0, t - 1.7) - .1 * Math.max(0, .15 - t)); return [a * hw, y + e * (t < 1 ? .065 : .01), z + e * (t < 1 ? 0 : .075)]; }, sh, q);
    cyl(.03, .03, .16, leg, 0, .23, -.02, q, 12);
  }
  rbox(n * w + .1, .07, .09, .012, leg, 0, .19, -.02, g); for (const s of [-1, 1]) { rbox(.07, .2, .09, .01, leg, s * (n * w / 2 - .3), 0, -.02, g); rbox(.12, .015, .34, .005, leg, s * (n * w / 2 - .3), 0, -.02, g); }
  return fuse(g);
}
// A lit machine full of crisps and pop.
export function vending(seed = 1, color = '#8e2430') {
  const g = new THREE.Group(), m = plain(color, { roughness: .3, clearcoat: .6 }), dark = plain('#15171a', { roughness: .4 });
  rbox(.98, 1.86, .74, .03, m, 0, .04, 0, g); box(.9, .05, .66, dark, 0, 0, 0, g);
  const T = drawing('distributeur' + seed, 640, 1200, (c) => {
    const r = rng(seed * 31 + 5); c.fillStyle = '#0e1114'; c.fillRect(0, 0, 640, 1200); const q = c.createLinearGradient(0, 0, 0, 900); q.addColorStop(0, '#dfe7ea'); q.addColorStop(1, '#8d9aa0'); c.fillStyle = q; c.fillRect(24, 24, 592, 900);
    const cols = ['#c8392e', '#e3b23c', '#2f6d8f', '#3f8a4f', '#7c3d6e', '#d98b3a', '#f0ead8', '#26262a'], names = ['Chips', 'Zou', 'Miam', 'Bulles', 'Choco', 'Croc', 'Pom', 'Noix'];
    for (let y = 0; y < 6; y++) { c.fillStyle = '#5b666b'; c.fillRect(24, 160 + y * 150, 592, 12); for (let x = 0; x < 6; x++) { const k = (r() * 8) | 0, X = 40 + x * 97, can = y > 3; c.fillStyle = cols[k]; if (can) { c.beginPath(); c.roundRect(X + 16, 52 + y * 150, 52, 106, 9); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(X + 24, 58 + y * 150, 7, 94); } else { c.beginPath(); c.moveTo(X, 62 + y * 150); c.quadraticCurveTo(X + 42, 50 + y * 150, X + 84, 62 + y * 150); c.lineTo(X + 80, 158 + y * 150); c.lineTo(X + 4, 158 + y * 150); c.fill(); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(X + 10, 66 + y * 150, 14, 86); } c.save(); c.translate(X + 42, 112 + y * 150); if (can) c.rotate(-Math.PI / 2); c.fillStyle = k === 6 || k === 1 ? '#222' : '#fff'; c.font = `700 ${can ? 22 : 24}px Arial`; c.textAlign = 'center'; c.fillText(names[k], 0, 6); c.restore(); } }
    c.fillStyle = '#1b1f23'; c.fillRect(120, 990, 400, 130); c.fillStyle = '#31383d'; c.fillRect(130, 1000, 380, 60);
  });
  board(.68, 1.28, T, -.1, 1.14, .3725, g, { glow: 1.1, rough: .08 }); put(frameGeo(.72, 1.32, [[0, 0], [0, .012], [.018, .012], [.02, .004]]), dark, -.1, 1.14, .371, g);
  rbox(.13, .5, .012, .004, dark, .36, 1.0, .372, g); rbox(.1, .05, .006, .002, plain('#0a0f0c', { emissive: '#58ff9a', emissiveIntensity: .7 }), .36, 1.4, .379, g); for (let i = 0; i < 12; i++) rbox(.022, .022, .006, .003, plain('#c9cdd0'), .33 + (i % 3) * .03, 1.33 - (i / 3 | 0) * .034, .378, g);
  return fuse(g);
}
// The gates: steel cabinets with tall glass flaps that stop well short of the floor.
export function gates(n = 3, pitch = 1.0) {
  const g = new THREE.Group(), st = plain('#b4b8ba', { roughness: .3, metalness: .85 }), dk = plain('#1d2124', { roughness: .4 }), jade = plain('#2f8f80', { roughness: .35 });
  for (let i = 0; i <= n; i++) { const x = (i - n / 2) * pitch; rbox(.2, 1.02, 1.35, .05, st, x, 0, 0, g); rbox(.205, .1, 1.36, .02, jade, x, .82, 0, g); for (const s of [-1, 1]) { rbox(.12, .02, .16, .008, dk, x, 1.015, s * .5, g); } const p = rbox(.05, .85, .5, .015, st, x, 1.0, 0, g); p.castShadow = true;
    if (i < n) { for (const s of [-1, 1]) board(.13, .13, drawing('fleche' + s, 128, 128, (c) => { c.fillStyle = '#0c1210'; c.fillRect(0, 0, 128, 128); c.strokeStyle = s > 0 ? '#5dff9b' : '#ff5a48'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); if (s > 0) { c.moveTo(64, 104); c.lineTo(64, 28); c.moveTo(34, 56); c.lineTo(64, 26); c.lineTo(94, 56); } else { c.moveTo(36, 36); c.lineTo(92, 92); c.moveTo(92, 36); c.lineTo(36, 92); } c.stroke(); }), x, .62, s * .677, g, { ry: s < 0 ? Math.PI : 0, glow: 1.4 }); } }
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = (i + .5 - n / 2) * pitch; const f = put(new THREE.PlaneGeometry(pitch / 2 - .13, 1.4), M.glass(.3), x + s * (pitch / 4 - .06), 1.0, .05, g, false); f.material.side = THREE.DoubleSide; box(pitch / 2 - .13, .03, .03, jade, x + s * (pitch / 4 - .06), .3, .05, g); box(pitch / 2 - .13, .03, .03, jade, x + s * (pitch / 4 - .06), 1.69, .05, g); }
  return fuse(g);
}

// ---------- luggage ----------
// Standing on y = 0, its big face towards +z. kind: 'hard' (ribbed shell on wheels), 'old' (leather with straps), 'bag' (soft holdall).
export function suitcase(w = .45, h = .66, d = .26, color = '#2f4a63', kind = 'hard') {
  const g = new THREE.Group(), dk = plain('#1c1d1f', { roughness: .5 });
  if (kind === 'hard') { const m = plain(color, { roughness: .35, clearcoat: .5 }); rbox(w, h, d, .05, m, 0, .05, 0, g); const n = Math.round(w / .07); for (let i = 1; i < n; i++) for (const s of [-1, 1]) rbox(.022, h - .12, .012, .006, m, -w / 2 + i * w / n, .11, s * (d / 2 + .002), g); box(w + .004, h - .08, .008, dk, 0, .09, 0, g); for (const x of [-1, 1]) for (const z of [-1, 1]) { const q = cyl(.025, .025, .03, dk, 0, 0, 0, g, 14); q.rotation.z = Math.PI / 2; q.position.set(x * (w / 2 - .05), .026, z * (d / 2 - .04)); } for (const x of [-.08, .08]) cyl(.007, .007, .3, plain('#c9cccd', { metalness: .8, roughness: .3 }), x, h + .05, -d / 2 + .05, g, 8); rbox(.2, .025, .03, .01, dk, 0, h + .34, -d / 2 + .05, g); }
  else if (kind === 'old') { const m = M.leather(color), st = M.leather('#5a3a22'), br = M.brass(); rbox(w, h, d, .025, m, 0, 0, 0, g); for (const x of [-w * .28, w * .28]) { rbox(.035, h + .008, d + .008, .004, st, x, -.002, 0, g); rbox(.05, .04, .01, .004, br, x, h * .7, d / 2 + .006, g); } for (const x of [-1, 1]) for (const y of [0, 1]) for (const z of [-1, 1]) { const q = rbox(.05, .05, .05, .02, st, x * (w / 2 - .02), y ? h - .045 : -.003, z * (d / 2 - .02), g); q.scale.setScalar(1.1); } tube([[-.08, h, 0], [-.06, h + .045, 0], [.06, h + .045, 0], [.08, h, 0]], .011, st, g, 16, 8); }
  else { const m = M.fabric(color); const p = pillow(w, h, d, m, 0, 0, 0, g, 7); p.scale.y = 1; for (const x of [-w * .25, w * .25]) tube([[x, h * .5, d / 2 + .004], [x, h * .86, d * .3], [x * .8, h + .12, 0], [x, h * .86, -d * .3], [x, h * .5, -d / 2 - .004]], .012, M.leather('#3a2a20'), g, 24, 6); }
  return g;
}
// The porter's trolley, pushed along +x: a low deck with cases on top, and room underneath for a cat.
export const TROLLEY = { len: 1.7, w: .82, deck: .56 };
export function trolley() {
  const g = new THREE.Group(), fr = plain('#8c2f2a', { roughness: .35, metalness: .3 }), rub = plain('#1a1b1c', { roughness: .85 }), st = plain('#c4c7c9', { roughness: .3, metalness: .85 }), L = TROLLEY.len, W = TROLLEY.w, D = TROLLEY.deck;
  rbox(L, .05, W, .012, M.wood('#a8845c'), 0, D - .05, 0, g); for (const s of [-1, 1]) { rbox(L + .04, .06, .035, .008, fr, 0, D - .06, s * W / 2, g); } for (const x of [-L / 2, L / 2]) rbox(.035, .06, W, .008, fr, x, D - .06, 0, g);
  rbox(L - .16, .025, W - .12, .006, fr, 0, .1, 0, g);          // the shelf he rides on
  for (const x of [-L / 2 + .12, L / 2 - .12]) for (const z of [-1, 1]) { rbox(.03, D - .1, .03, .005, fr, x, .08, z * (W / 2 - .03), g); const w = cyl(.085, .085, .045, rub, 0, 0, 0, g, 24); w.rotation.x = Math.PI / 2; w.position.set(x, .085, z * (W / 2 + .03)); const h = cyl(.035, .035, .05, st, 0, 0, 0, g, 16); h.rotation.x = Math.PI / 2; h.position.copy(w.position); }
  tube([[-L / 2, D, -W / 2 + .05], [-L / 2 - .05, .8, -W / 2 + .06], [-L / 2 - .16, 1.02, -W / 2 + .1], [-L / 2 - .18, 1.03, 0], [-L / 2 - .16, 1.02, W / 2 - .1], [-L / 2 - .05, .8, W / 2 - .06], [-L / 2, D, W / 2 - .05]], .016, st, g, 60, 10);
  const put2 = (o, x, y, z, ry = 0, rx = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, 0); g.add(o); };
  put2(suitcase(.62, .24, .46, '#8a5a34', 'old'), -.45, D, -.12, .05); put2(suitcase(.54, .2, .4, '#6d2f2a', 'old'), -.46, D + .24, -.1, -.08); put2(suitcase(.44, .62, .26, '#2f5d63'), .1, D, .12, .1); put2(suitcase(.42, .56, .24, '#b88a2f'), .12, D, -.22, .06); put2(suitcase(.5, .3, .3, '#3b3f4a', 'bag'), .58, D, .1, 1.5); put2(suitcase(.44, .18, .32, '#4a5a3a', 'old'), -.45, D + .44, -.1, .2);
  return fuse(g);
}
