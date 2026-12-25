// Things for the Gare du Nord: iron columns and roof, the departures board, the clock, the photo booth, the sandwich stand and the trains.
import * as THREE from 'three';
import { clock, HOURS } from './night.js';
import { M, rng } from './materials.js';
import { surface, plain, metric } from './assets.js';
import { put, box, rbox, cyl, lathe, turned, tube, sheet, fuse, drapes } from './shapes.js';
import { drawing } from './props.js';
import { dots } from './vehicle.js';
import { board, lettering } from './rail.js';
import { loaf } from './bread.js';

const TAU = Math.PI * 2;
const IRON = () => plain('#8fa79a', { roughness: .45, metalness: .35 });

// ---------- the roof ----------
export const ROOF = { half: 18, eave: 8.2, ridge: 14.5 };
const roofY = x => ROOF.eave + (ROOF.ridge - ROOF.eave) * (1 - Math.abs(x) / ROOF.half);
const lattice = () => drawing('treillis-gare', 256, 256, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#fff'; c.lineWidth = 44; c.strokeRect(0, -20, 256, 296); c.lineWidth = 20; c.beginPath(); c.moveTo(0, 0); c.lineTo(256, 256); c.moveTo(256, 0); c.lineTo(0, 256); c.stroke(); });
// Iron trusses every `step` metres from z0 to z1, glass along the middle, boards at the sides.
export function roof(z0, z1, step) {
  const g = new THREE.Group(), iron = IRON(), lat = plain('#8fa79a', { roughness: .5, metalness: .3, alphaMap: lattice(), alphaTest: .4, side: THREE.DoubleSide }), wood = surface('oak', '#b9a184', { side: THREE.DoubleSide }), len = z1 - z0, H = ROOF.half;
  for (const s of [-1, 1]) {
    const at = (x) => [s * x, roofY(x)]; const strip = (a, b, m) => { const m1 = sheet(1, 1, (u, v) => { const x = a + (b - a) * u, p = at(x); return [p[0], p[1] + .22, z0 + len * v]; }, m, g, Math.hypot(b - a, roofY(a) - roofY(b)), len); return m1; };
    strip(10.5, H, wood); const gl = strip(0, 10.5, plain('#dfeaec', { roughness: .15, transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide })); gl.castShadow = false;
    for (let x = .0; x <= 10.6; x += 1.5) { const p = at(x); box(.045, .07, len, iron, p[0], p[1] + .17, z0 + len / 2, g); }
    for (const x of [12.5, 14.5, 16.5]) { const p = at(x); box(.09, .14, len, iron, p[0], p[1] + .06, z0 + len / 2, g); }
    for (let z = z0; z < z1; z += 2) { const a = at(0), b = at(10.5), l = Math.hypot(b[0] - a[0], b[1] - a[1]), q = box(l, .03, .035, iron, 0, 0, 0, g); q.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .23, z); q.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); }
  }
  for (let z = z0; z <= z1 + .01; z += step) { // a truss: top chord along the slope, a curved bottom chord, lattice between
    const n = 24, bot = x => 7.4 + 4.6 * Math.sqrt(Math.max(0, 1 - (x / H) ** 2)) * .98, top = x => roofY(Math.abs(x)) + .12;
    sheet(n, 1, (u, v) => { const x = -H + u * 2 * H; return [x, Math.min(top(x), bot(x)) * (1 - v) + top(x) * v, z]; }, lat, g, 26, 1).castShadow = true;
    for (const f of [top, x => Math.min(top(x), bot(x))]) sheet(n, 1, (u, v) => { const x = -H + u * 2 * H; return [x, f(x), z + (v - .5) * .16]; }, plain('#8fa79a', { roughness: .45, metalness: .35, side: THREE.DoubleSide }), g, 26, .16);
  }
  return g;
}
export function ironColumn(h = 9.6) {
  const g = new THREE.Group(), m = IRON(), base = surface('stone', '#cfc6b4'); rbox(.62, .5, .62, .03, base, 0, 0, 0, g);
  turned([[.24, .5], [.25, .58], [.19, .64], [.18, .8], [.15, .9]], m, 0, 0, 0, g, 28); const S = new THREE.Shape(); for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU, r = .138 + .012 * Math.abs(Math.sin(a * 8)); S[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const e = new THREE.ExtrudeGeometry(S, { depth: h - 1.8, bevelEnabled: false }); e.rotateX(-Math.PI / 2); put(metric(e), m, 0, .9, 0, g);
  turned([[.15, 0], [.19, .03], [.17, .08], [.16, .3], [.2, .42], [.3, .5], [.31, .56], [.24, .6]], m, 0, h - .95, 0, g, 28); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; tube([[Math.cos(a) * .16, h - .85, Math.sin(a) * .16], [Math.cos(a) * .2, h - .62, Math.sin(a) * .2], [Math.cos(a) * .3, h - .52, Math.sin(a) * .3], [Math.cos(a) * .29, h - .6, Math.sin(a) * .29]], .022, m, g, 12, 6); }
  for (const s of [-1, 1]) { tube([[0, h - 1.2, s * .16], [0, h - .5, s * .5], [0, h + .1, s * 1.5]], .05, m, g, 20, 8); put(new THREE.TorusGeometry(.2, .025, 8, 26), m, 0, h - .25, s * .42, g).rotation.y = Math.PI / 2; }
  rbox(.5, .14, .5, .02, m, 0, h - .32, 0, g); cyl(.07, .07, 1.0, m, 0, h - .2, 0, g, 12); return fuse(g);
}

// ---------- signs ----------
export const TRAINS = [[clock('gare', 7), 'LONDRES', '3', 'à l’heure'], [clock('gare', 14), 'LILLE', '5', 'à l’heure'], [clock('gare', 19), 'AMIENS', '9', 'retard 20 min'], [clock('gare', 25), 'CALAIS', '7', 'à l’heure'], [clock('gare', 41), 'DUNKERQUE', '12', 'supprimé'], [clock('gare', 47), 'BRUXELLES', '4', 'à l’heure']];
export function departures(w = 6.4) {
  const g = new THREE.Group(), h = w * .36, T = drawing('departs', 1536, 552, (c) => {
    c.fillStyle = '#0c0f16'; c.fillRect(0, 0, 1536, 552); c.fillStyle = '#1c3f8f'; c.fillRect(0, 0, 1536, 74); c.fillStyle = '#fff'; c.font = '700 48px Arial'; c.fillText('DÉPARTS', 28, 54); c.font = '30px Arial'; c.textAlign = 'right'; c.fillText('Grandes lignes', 1240, 50); c.font = '700 48px Arial'; c.fillText(clock('gare'), 1508, 54);
    TRAINS.forEach(([t, to, v, s], i) => { const y = 82 + i * 78; c.fillStyle = i % 2 ? '#141a26' : '#10151f'; c.fillRect(0, y, 1536, 74); c.textAlign = 'left'; const mono = '700 46px "Courier New", monospace'; c.font = mono; for (const [text, x, k] of [[t, 28, '#ffd257'], [to, 250, '#f4f2ea']]) [...text].forEach((ch, n) => { c.fillStyle = '#05070b'; c.fillRect(x + n * 40, y + 10, 36, 54); c.fillStyle = k; c.fillText(ch, x + n * 40 + 4, y + 52); }); c.fillStyle = i ? '#26324a' : '#e8b32e'; c.fillRect(820, y + 8, 96, 58); c.fillStyle = i ? '#fff' : '#111'; c.textAlign = 'center'; c.font = '700 44px Arial'; c.fillText(v, 868, y + 53); c.textAlign = 'left'; c.font = '34px Arial'; c.fillStyle = /retard|supp/.test(s) ? '#ff8a4a' : '#8fd6a0'; c.fillText(s, 980, y + 50); });
  });
  rbox(w + .2, h + .2, .34, .03, plain('#22262b', { roughness: .5, metalness: .4 }), 0, 0, 0, g); board(w, h, T, 0, h / 2 + .1, .173, g, { glow: 1.25, rough: .15 }); for (const s of [-1, 1]) cyl(.03, .03, 5, IRON(), s * w * .38, h + .2, 0, g, 8); return fuse(g);
}
export function stationClock() { // two faces on an iron post
  const [hr, min] = HOURS.gare.time;
  const g = new THREE.Group(), m = plain('#2c4a40', { roughness: .4, metalness: .4 }), T = drawing('horloge', 512, 512, (c) => { c.fillStyle = '#f6f1e2'; c.fillRect(0, 0, 512, 512); c.translate(256, 256); c.fillStyle = '#1b1c1e'; for (let i = 0; i < 60; i++) { c.save(); c.rotate(i / 60 * TAU); c.fillRect(-(i % 5 ? 2 : 5), -238, i % 5 ? 4 : 10, i % 5 ? 14 : 30); c.restore(); } c.font = '600 58px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { const a = i / 12 * TAU; c.fillText(t, Math.sin(a) * 172, -Math.cos(a) * 172); }); for (const [a, l, w] of [[(hr + min / 60) / 12, 118, 16], [min / 60, 190, 10]]) { c.save(); c.rotate(a * TAU); c.fillRect(-w / 2, -l, w, l + 34); c.restore(); } c.beginPath(); c.arc(0, 0, 14, 0, 7); c.fill(); });
  turned([[.3, 0], [.3, .12], [.2, .2], [.16, .5], [.1, .62], [.07, .8], [.07, 2.7], [.1, 2.76], [.06, 2.85], [.06, 3.0]], m, 0, 0, 0, g, 28); const d = put(new THREE.CylinderGeometry(.52, .52, .22, 48), m, 0, 3.48, 0, g); d.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { const f = put(new THREE.CircleGeometry(.45, 48), plain('#ffffff', { map: T, emissive: '#ffffff', emissiveMap: T, emissiveIntensity: .5, roughness: .1 }), 0, 3.48, s * .113, g, false); f.rotation.y = s > 0 ? 0 : Math.PI; put(new THREE.TorusGeometry(.48, .035, 10, 48), M.brass(), 0, 3.48, s * .105, g); } turned([[0, 0], [.05, .0], [.07, .06], [.02, .14], [.03, .2], [0, .26]], m, 0, 3.98, 0, g, 18); return fuse(g);
}

// ---------- in the hall ----------
export function photoBooth() { // faces +z; the seat and its curtain are on the left
  const g = new THREE.Group(), m = plain('#dfe3e4', { roughness: .3, clearcoat: .4 }), blue = plain('#1f4f9a', { roughness: .3, clearcoat: .5 }), dk = plain('#15171a');
  rbox(.62, 2.0, .8, .03, m, .5, 0, 0, g); rbox(1.62, .1, .8, .02, m, 0, 0, 0, g); rbox(.05, 2.0, .8, .01, m, -.78, 0, 0, g); rbox(1.62, 2.0, .04, .01, m, 0, 0, -.38, g); rbox(1.66, .3, .84, .03, blue, 0, 1.9, 0, g); board(1.5, .22, lettering('PHOTOMATON', 1.5, .22, { bg: '#1f4f9a', fg: '#ffffff', edge: null }), 0, 2.05, .422, g, { glow: .9 });
  drapes(.92, 1.3, .06, 9, M.fabric('#c2402f'), -.29, 1.86, .3, g); cyl(.012, .012, 1.0, M.steel(), 0, 0, 0, g, 8).position.set(-.29, 1.87, .3); g.children.at(-1).rotation.z = Math.PI / 2; cyl(.15, .15, .05, dk, -.3, .48, -.05, g, 26); cyl(.03, .03, .42, M.steel(), -.3, .1, -.05, g, 12);
  const T = drawing('identite', 384, 640, (c) => { const r = rng(5); c.fillStyle = '#f4f4f1'; c.fillRect(0, 0, 384, 640); for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { const x = 20 + k * 182, y = 20 + i * 154; c.fillStyle = '#c9d3d8'; c.fillRect(x, y, 164, 142); const skin = ['#e3b48f', '#a56d48', '#f0c9a8', '#7a4a30'][(i + k) % 4]; c.fillStyle = ['#2b2b38', '#5a2a2a', '#2f4a3a', '#6a5a3a'][(i * 2 + k) % 4]; c.beginPath(); c.ellipse(x + 82, y + 146, 60, 42, 0, Math.PI, 0); c.fill(); c.fillStyle = skin; c.beginPath(); c.ellipse(x + 82, y + 72, 27, 34, 0, 0, 7); c.fill(); c.fillStyle = ['#2a1a10', '#7a4a20', '#111', '#b98a4a'][(i + k * 2) % 4]; c.beginPath(); c.ellipse(x + 82, y + 50, 30, 22, 0, Math.PI, 0); c.fill(); c.fillStyle = '#1a1a1a'; for (const s of [-10, 10]) c.fillRect(x + 80 + s, y + 68, 4, 4); c.fillRect(x + 72, y + 90, 20, 3); } });
  board(.4, .66, T, .5, 1.35, .403, g); rbox(.12, .3, .02, .005, dk, .5, .62, .4, g); return fuse(g);
}
export function sandwichStand() { // faces +z
  const g = new THREE.Group(), gr = M.paint('#2c4a40'), wood = M.wood('#e6cfa8'), brass = M.brass(), W = 2.6;
  rbox(W, .95, .8, .01, gr, 0, 0, .1, g); rbox(W + .08, .04, .9, .008, M.marble('#efe9dd'), 0, .95, .1, g); for (const x of [-1, 1]) for (const z of [-.7, .45]) cyl(.025, .025, 2.4, brass, x * (W / 2 - .03), 0, z, g, 12); rbox(W, 2.35, .05, .01, gr, 0, 0, -.75, g);
  const aw = drawing('auvent', 512, 64, (c) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#f3ead6' : '#a5342a'; c.fillRect(i * 32, 0, 32, 64); } }); sheet(30, 6, (u, v) => { const x = (u - .5) * (W + .3), z = -.75 + v * 1.65; return [x, 2.55 - v * .42 - (v > .84 ? (v - .84) * 1.0 : 0) + Math.sin(v * 3) * .02, v > .84 ? .64 + (v - .84) * .1 : z]; }, plain('#ffffff', { map: aw, roughness: .9, side: THREE.DoubleSide }), g, 1, 1);
  board(W - .3, .3, lettering('Le Petit Casse-Croûte', W - .3, .3, { bg: '#2c4a40', fg: '#f3dfae', edge: null, font: 'italic 600 {}px Georgia, serif', size: .72 }), 0, .55, .503, g); for (const y of [1.3, 1.65]) rbox(W - .2, .03, .25, .005, wood, 0, y, -.6, g);
  const st = loaf(.3, .034, 3, 0, 30), ham = plain('#d98a84', { roughness: .4 }), leaf = plain('#5f8a3a', { roughness: .6 }), r = rng(7); for (let i = 0; i < 9; i++) { const q = new THREE.Group(); q.position.set(-1.0 + i * .25, .99, .22); q.rotation.y = Math.PI / 2 + .1; g.add(q); q.add(st.clone()); const t = st.clone(); t.position.y = .035; q.add(t); box(.26, .008, .075, ham, 0, .046, 0, q); box(.25, .006, .085, leaf, 0, .054, 0, q); }
  board(.3, .15, drawing('jambon', 256, 128, (c) => { c.fillStyle = '#20262a'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#f4ecd8'; c.textAlign = 'center'; c.font = 'italic 600 38px Georgia, serif'; c.fillText('Jambon-beurre', 128, 54, 240); c.font = '700 44px Georgia'; c.fillStyle = '#e8c679'; c.fillText('9,00 €', 128, 106); }), .2, 1.09, .46, g).rotation.x = -.2;
  for (let i = 0; i < 16; i++) turned([[0, 0], [.032, 0], [.032, .13], [.014, .17], [.014, .2], [0, .2]], plain(['#c8792f', '#2f6d8f', '#d9d2bc', '#7a2a2a'][(r() * 4) | 0], { roughness: .1, clearcoat: 1 }), -1.1 + i * .145, i % 2 ? 1.33 : 1.68, -.6, g, 14);
  box(W - .3, .02, .05, plain('#fff4dc', { emissive: '#ffe2b0', emissiveIntensity: 6 }), 0, 2.2, .3, g); return fuse(g);
}

// ---------- trains ----------
// A long train standing along z: its near end at z = 0, its nose a long way off at -len. The platform is on the side where x * side > 0.
export function express(len = 62, { body = '#ece8dd', band = '#5a1f3a', stripe = '#e8b32e', side = -1, dest = 'LONDRES', car = '3' } = {}) {
  const g = new THREE.Group(), W = 1.42, paint = plain(body, { roughness: .25, clearcoat: 1, clearcoatRoughness: .08, side: THREE.DoubleSide }), bd = plain(band, { roughness: .25, clearcoat: 1 }), st = plain(stripe, { roughness: .3 }), dk = plain('#16181b', { roughness: .5 }), glass = plain('#1a2126', { roughness: .04, envMapIntensity: 2 });
  const sec = [[-W * .92, -.7], [-W, -.45], [-W, 1.6], [-W * .96, 2.1], [-W * .78, 2.55], [-W * .4, 2.8], [0, 2.86], [W * .4, 2.8], [W * .78, 2.55], [W * .96, 2.1], [W, 1.6], [W, -.45], [W * .92, -.7]], C = new THREE.CatmullRomCurve3(sec.map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal');
  const n = 3, cl = 18, seat = drawing('voitures', 1024, 128, (c) => { c.fillStyle = '#10161a'; c.fillRect(0, 0, 1024, 128); const r = rng(6); for (let i = 0; i < 8; i++) { const x = 14 + i * 126, q = c.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#fff1cf'); q.addColorStop(.35, '#c9b48c'); q.addColorStop(1, '#5a3a44'); c.fillStyle = q; c.beginPath(); c.roundRect(x, 10, 104, 108, 12); c.fill(); c.fillStyle = '#6a2a42'; c.fillRect(x + 8, 74, 30, 44); c.fillRect(x + 66, 74, 30, 44); if (r() < .6) { c.fillStyle = ['#3a2a22', '#8a6a4a', '#c9b090'][(r() * 3) | 0]; c.beginPath(); c.arc(x + (r() < .5 ? 24 : 80), 66, 13, 0, 7); c.fill(); } } });
  for (let k = 0; k < n; k++) {
    const z0 = -k * cl - .15, z1 = z0 - cl + .5, mid = (z0 + z1) / 2, l = z0 - z1; sheet(30, 1, (u, v) => { const p = C.getPoint(u); return [p.x, p.y, z0 + (z1 - z0) * v]; }, paint, g, 9, l);
    for (const e of [z0, z1]) { const s = new THREE.Shape(sec.map(p => new THREE.Vector2(p[0], p[1]))); const q = put(new THREE.ShapeGeometry(s), k === 0 && e === z0 ? paint : dk, 0, 0, e, g); if (e === z1) q.rotation.y = Math.PI; }
    for (const s of [-1, 1]) { box(.03, .86, l, bd, s * (W + .012), -.14, mid, g); box(.034, .05, l, st, s * (W + .013), .75, mid, g); board(l - 4.6, .78, seat, s * (W + .022), 1.42, mid, g, { ry: s * Math.PI / 2, glow: s === side ? .9 : .3, rough: .06 });
      for (const z of [z0 - 1.35, z1 + 1.35]) { const D = put(new THREE.PlaneGeometry(.96, 2.08), bd, s * (W + .03), 1.03, z, g, false); D.rotation.y = s * Math.PI / 2; const w = put(new THREE.PlaneGeometry(.5, .8), glass, s * (W + .034), 1.45, z, g, false); w.rotation.y = s * Math.PI / 2; for (const q of [-.5, .5]) box(.05, 2.12, .03, dk, s * (W + .008), -.02, z + q, g); box(.25, .04, .9, dk, s * (W + .1), -.06, z, g); if (s === side) { board(.62, .2, dots(dest, .62, .2, .7), s * (W + .034), 1.75, z - .95, g, { ry: s * Math.PI / 2, glow: 2.2 }); board(.2, .2, lettering(String(+car + k), .2, .2, { bg: body, fg: band, edge: null, size: .9 }), s * (W + .034), 1.45, z - .75, g, { ry: s * Math.PI / 2 }); } } }
    box(2.2, .5, l - 1, dk, 0, -1.05, mid, g); for (const z of [z0 - 2.6, z1 + 2.6]) for (const d of [-.9, .9]) for (const s of [-1, 1]) { const w = cyl(.43, .43, .12, dk, 0, 0, 0, g, 22); w.rotation.z = Math.PI / 2; w.position.set(s * .74, -.62, z + d); }
    box(1.8, .2, .9, dk, 0, 2.78, mid, g); if (k) box(1.6, 2.1, .7, dk, 0, 0, z0 + .2, g);
  }
  for (const s of [-1, 1]) { const l = put(new THREE.SphereGeometry(.1, 18, 12), plain('#a01612', { emissive: '#ff2a18', emissiveIntensity: 3 }), s * 1.0, .55, -.14, g); l.scale.z = .35; } box(W * 1.98, .75, .02, bd, 0, -.4, -.14, g); box(W * 1.98, .05, .024, st, 0, .36, -.14, g); board(1.5, .24, dots(dest, 1.5, .24), 0, 2.2, -.13, g, { glow: 2.4 }); put(new THREE.PlaneGeometry(1.9, .8), glass, 0, 1.55, -.128, g, false); for (const s of [-1, 1]) turned([[0, 0], [.17, 0], [.17, .04], [.08, .07], [.08, .3], [0, .3]], dk, s * .85, -.35, .22, g, 22).rotation.x = -Math.PI / 2;
  fuse(g); g.userData.dynamic = true; g.userData.bake = true; return g;
}
export function buffers() { const g = new THREE.Group(), r = plain('#a5342a', { roughness: .5 }), dk = plain('#1c1d1f'); rbox(2.6, .32, .3, .03, r, 0, -.35, 0, g); for (const s of [-1, 1]) { rbox(.22, 1.1, .3, .02, r, s * .85, -1.05, .05, g); turned([[0, 0], [.17, 0], [.17, .04], [.08, .07], [.08, .35], [0, .35]], dk, s * .85, -.2, -.45, g, 22).rotation.x = Math.PI / 2; const l = put(new THREE.SphereGeometry(.07, 14, 10), plain('#a01612', { emissive: '#ff2a18', emissiveIntensity: 4 }), s * .4, -.03, -.16, g); l.scale.z = .4; } return fuse(g); }

// An old leather case, lying down. userData.lid turns: 0 shut, 1 open. Inside .66 x .42, .2 deep.
export function openCase(sticker, inside) {
  const g = new THREE.Group(), out = M.leather('#7a4a2a'), st = M.leather('#4a2c1a'), br = M.brass(), inn = M.fabric('#b9ae95'), W = .78, D = .52, H = .2; box(W, .014, D, out, 0, 0, 0, g); box(W - .03, .006, D - .03, inn, 0, .014, 0, g);
  for (const s of [-1, 1]) { rbox(.014, H, D, .004, out, s * (W / 2 - .007), 0, 0, g); rbox(W, H, .014, .004, out, 0, 0, s * (D / 2 - .007), g); box(.004, H - .01, D - .03, inn, s * (W / 2 - .017), .01, 0, g); box(W - .03, H - .01, .004, inn, 0, .01, s * (D / 2 - .017), g); for (const z of [-1, 1]) rbox(.06, .06, .06, .02, st, s * (W / 2 - .025), 0, z * (D / 2 - .025), g); rbox(.05, .035, .012, .003, br, s * .2, H - .05, D / 2 + .004, g); }
  tube([[-.09, H * .55, D / 2], [-.07, H * .5, D / 2 + .05], [.07, H * .5, D / 2 + .05], [.09, H * .55, D / 2]], .011, st, g, 18, 8);
  // a wool jumper, folded; walking boots; tea
  const wool = M.wool('#6f8a5a'), n = rng(3); for (let i = 0; i < 3; i++) rbox(.4, .035, .3, .017, i % 2 ? M.wool('#7d9866') : wool, -.13, .02 + i * .03, .04, g); rbox(.13, .11, .09, .01, plain('#b5231d', { roughness: .5 }), .28, .02, -.16, g); board(.12, .1, drawing('the', 256, 220, (c) => { c.fillStyle = '#b5231d'; c.fillRect(0, 0, 256, 220); c.fillStyle = '#fff4d8'; c.textAlign = 'center'; c.font = '700 60px Georgia, serif'; c.fillText('PROPER', 128, 84); c.fillText('TEA', 128, 148); c.font = '24px Arial'; c.fillText('240 bags', 128, 194); }), .28, .076, -.114, g);
  for (const s of [-1, 1]) { const b = new THREE.Group(); b.position.set(.27 + s * .055, .02, .08); g.add(b); const lt = M.leather('#6b4526'); rbox(.085, .025, .25, .01, plain('#1d1c1b', { roughness: .9 }), 0, 0, 0, b); rbox(.08, .055, .23, .026, lt, 0, .02, .005, b); rbox(.076, .1, .1, .024, lt, 0, .05, -.06, b); for (let i = 0; i < 3; i++) box(.05, .004, .006, plain('#c9502e'), 0, .078 - i * .004, .0 + i * .03, b); }
  const lid = new THREE.Group(); lid.position.set(0, H, -D / 2); g.add(lid); const L = new THREE.Group(); lid.add(L); box(W, .014, D, out, 0, .066, D / 2, L); box(W - .03, .004, D - .03, inn, 0, .061, D / 2, L); for (const s of [-1, 1]) { rbox(.014, .08, D, .004, out, s * (W / 2 - .007), 0, D / 2, L); rbox(W, .08, .014, .004, out, 0, 0, D / 2 + s * (D / 2 - .007), L); for (const z of [0, D]) rbox(.06, .06, .06, .02, st, s * (W / 2 - .025), .024, z + (z ? -.025 : .025), L); rbox(.04, .012, D + .004, .003, st, s * .2, .074, D / 2, L); }
  sticker.position.set(0, .0815, D / 2 + .1); sticker.rotation.set(-Math.PI / 2, 0, .12); L.add(sticker); if (inside) { inside.position.set(.02, .058, D / 2 - .15); inside.rotation.set(Math.PI / 2, 0, -.06); L.add(inside); } fuse(L); g.userData.dynamic = true; g.userData.lid = v => { lid.rotation.x = -v * 1.95; }; g.userData.lid(1); return g;
}
