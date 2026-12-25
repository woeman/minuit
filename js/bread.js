// Things for the boulangerie: loaves and cakes, the glass counter, the oven, racks, flour, the big basket and the van.
import * as THREE from 'three';
import { M, rng } from './materials.js';
import { surface, plain, metric } from './assets.js';
import { put, box, rbox, cyl, lathe, turned, tube, sheet, fuse, frameGeo, pillow, noise2 } from './shapes.js';
import { drawing, croissant } from './props.js';
import { board, lettering } from './rail.js';

const TAU = Math.PI * 2;
const at = (o, x, y, z, parent, ry = 0, rx = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); parent?.add(o); return o; };

const crust = (key, dark = 0) => drawing('croute' + key, 512, 128, (c) => {
  const r = rng(key.length * 7 + dark * 3 + 2), q = c.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#7a4218'); q.addColorStop(.3, dark ? '#a35e24' : '#bd7a34'); q.addColorStop(.5, dark ? '#b8752f' : '#d69a50'); q.addColorStop(.75, '#a8662a'); q.addColorStop(1, '#7a4218'); c.fillStyle = q; c.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${r() < .5 ? '80,36,10' : '245,214,160'},${r() * .22})`; c.fillRect(r() * 512, r() * 128, 1 + r() * 6, 1 + r() * 3); }
  c.fillStyle = 'rgba(248,236,214,.5)'; for (let i = 0; i < 260; i++) c.fillRect(r() * 512, 40 + r() * 50, 2 + r() * 4, 1 + r() * 2);
});
// A loaf lying along x: length, thickness, how many slashes. Sits on y = 0.
export function loaf(len = .62, r = .033, cuts = 5, dark = 0, NU = 60) {
  const n = noise2(cuts + 3), geo = (u, v) => { const t = u * 2 - 1, a = v * TAU, end = Math.pow(1 - Math.pow(Math.abs(t), 5), .5), f = ((u * cuts) % 1 + 1) % 1, top = Math.max(0, Math.sin(a)), slash = u > .06 && u < .94 ? Math.sin(f * Math.PI) ** .5 * top ** 6 * .22 : 0, rr = r * (end * .97 + .03) * (1 + (n(u * 9, v * 6) - .5) * .06 + slash); return [t * len / 2, r * .8 + Math.sin(a) * rr * (Math.sin(a) < 0 ? .72 : .92), Math.cos(a) * rr]; };
  return sheet(NU, 14, geo, plain('#ffffff', { map: crust('pain' + dark, dark), roughness: .6, side: THREE.DoubleSide }), null, 1, 1);
}
let CR = null; const LF = {};
const crois = () => { if (!CR) CR = croissant(34, 10); return CR.clone(); };
const pain = (k, ...a) => { if (!LF[k]) LF[k] = loaf(...a); return LF[k].clone(); };

// ---------- cakes ----------
export const cakes = {
  eclair(c = '#3a1d10') { const g = new THREE.Group(); const b = loaf(.13, .021, 1, 0, 26); g.add(b); sheet(20, 8, (u, v) => { const t = u * 2 - 1, e = Math.pow(1 - Math.pow(Math.abs(t), 6), .4), a = Math.PI * (.2 + .6 * v); return [t * .058, .0185 + Math.sin(a) * .0215 * e, Math.cos(a) * .0225 * e]; }, plain(c, { roughness: .1, clearcoat: 1, side: THREE.DoubleSide }), g); return g; },
  tart(c = '#c22a30') { const g = new THREE.Group(); lathe([[0, 0], [.036, 0], [.043, .018], [.04, .018], [.036, .012], [0, .012]], plain('#c98a45', { roughness: .7 }), 0, 0, 0, g, 28); for (let i = 0; i < 9; i++) { const a = i / 8 * TAU, r = i === 8 ? 0 : .024, b = put(new THREE.SphereGeometry(.0105, 12, 9), plain(c, { roughness: .15, clearcoat: 1 }), Math.cos(a) * r, .02, Math.sin(a) * r, g); b.scale.y = 1.1; } return g; },
  feuille() { const g = new THREE.Group(), p = plain('#b8762f', { roughness: .8 }), cr = plain('#f3dfae', { roughness: .4 }); for (let i = 0; i < 3; i++) box(.1, .009, .045, p, 0, i * .021, 0, g); for (let i = 0; i < 2; i++) rbox(.097, .013, .043, .005, cr, 0, .0085 + i * .021, 0, g); box(.1, .003, .045, plain('#fbf6ea', { roughness: .15 }), 0, .051, 0, g); for (let i = 0; i < 6; i++) box(.0016, .0008, .044, plain('#3a1d10'), -.04 + i * .016, .054, 0, g); return g; },
  nun() { const g = new THREE.Group(), p = plain('#c08a4a', { roughness: .7 }), i = plain('#4a2614', { roughness: .1, clearcoat: 1 }); turned([[0, 0], [.03, .002], [.037, .018], [.028, .034], [0, .036]], p, 0, 0, 0, g); turned([[.034, .022], [.029, .034], [0, .039]].reverse(), i, 0, 0, 0, g); turned([[0, 0], [.017, .002], [.02, .012], [.014, .022], [0, .024]], p, 0, .037, 0, g); turned([[0, .025], [.013, .022], [.0195, .014]], i, 0, .037, 0, g); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; put(new THREE.SphereGeometry(.0042, 8, 6), plain('#fff3d8'), Math.cos(a) * .02, .04, Math.sin(a) * .02, g); } return g; },
};
const tray = (w, d, parent, x, y, z) => { const t = at(new THREE.Group(), x, y, z, parent); rbox(w, .008, d, .004, plain('#d9dadb', { metalness: .85, roughness: .3 }), 0, 0, 0, t); return t; };
const label = (text, price, x, y, z, parent) => board(.088, .044, drawing('prix' + text, 256, 128, (c) => { c.fillStyle = '#20262a'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#d9b46a'; c.lineWidth = 5; c.strokeRect(6, 6, 244, 116); c.fillStyle = '#f4ecd8'; c.textAlign = 'center'; let s = 46; do c.font = `italic 600 ${s--}px Georgia, serif`; while (c.measureText(text).width > 224); c.fillText(text, 128, 56); c.font = '700 36px Georgia, serif'; c.fillStyle = '#e8c679'; c.fillText(price, 128, 102); }), x, y, z, parent);

// The glass counter, w long, customers on the -z side. Its top is at 1.2.
export function vitrine(w = 3.6) {
  const g = new THREE.Group(), wood = M.paint('#23404a'), brass = M.brass(), marble = M.marble('#f1ece2'), d = .72, glass = M.glass(.1);
  box(w, .1, d - .1, plain('#17191a'), 0, 0, .02, g); rbox(w, .36, d, .01, wood, 0, .08, 0, g); const n = Math.round(w / .6); for (let i = 0; i < n; i++) put(frameGeo(w / n - .08, .26, [[0, 0], [0, .008], [.012, .013], [.02, .004]]), brass, -w / 2 + (i + .5) * w / n, .26, -d / 2 - .001, g).rotation.y = Math.PI;
  rbox(w + .04, .03, d + .04, .008, marble, 0, .44, 0, g); rbox(w + .04, .035, d * .62, .008, marble, 0, 1.165, d * .19, g);
  const f = put(new THREE.PlaneGeometry(w, .74), glass, 0, .82, -d / 2 + .07, g, false); f.rotation.set(-.1, Math.PI, 0, 'YXZ'); for (const s of [-1, 1]) { const q = put(new THREE.PlaneGeometry(d - .08, .7), glass, s * w / 2, .82, .02, g, false); q.rotation.y = s * Math.PI / 2; cyl(.009, .009, .7, brass, s * (w / 2 - .01), .47, -d / 2 + .02, g, 10); cyl(.009, .009, .7, brass, s * (w / 2 - .01), .47, d / 2 - .02, g, 10); }
  tube([[-w / 2, 1.18, -d / 2 + .1], [w / 2, 1.18, -d / 2 + .1]], .01, brass, g, 2, 10); box(w - .06, .008, .3, M.glass(.25), 0, .8, .1, g).castShadow = false;
  box(w - .1, .012, .03, plain('#fff4dc', { emissive: '#ffe2b0', emissiveIntensity: 7 }), 0, 1.15, -.1, g).castShadow = false;
  const S = [['éclair', '3,20 €', () => cakes.eclair(), 5, .15, 2], ['mille-feuille', '4,10 €', () => cakes.feuille(), 5, .12, 3], ['tarte fraise', '4,50 €', () => cakes.tart(), 4, .11, 3], ['religieuse', '4,30 €', () => cakes.nun(), 5, .1, 3], ['éclair café', '3,20 €', () => cakes.eclair('#b57a3c'), 5, .15, 2], ['tarte myrtille', '4,50 €', () => cakes.tart('#2a2f5e'), 4, .11, 3]];
  const k = Math.floor((w - .1) / .58); for (let i = 0; i < k; i++) { const [name, price, mk, cols, , rows] = S[i % S.length], x = w / 2 - .05 - (i + .5) * (w - .1) / k, t = tray(.5, .42, g, x, .475, -.06), one = fuse(mk()), turn = rows === 2; for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) { const c = one.clone(); at(c, turn ? -.2 + a * .1 : -.18 + a * .36 / (cols - 1), .008, turn ? -.09 + b * .18 : -.13 + b * .13, t, turn ? Math.PI / 2 : 0); } label(name, price, x, .53, -.3, g).rotation.set(-.25, Math.PI, 0, 'YXZ'); }
  for (let i = 0; i < k; i++) { const x = -w / 2 + .05 + (i + .5) * (w - .1) / k, t = tray(.5, .26, g, x, .81, .1); for (let a = 0; a < 4; a++) for (let b = 0; b < 2; b++) if (i % 2) at(crois(), -.17 + a * .115, .008, -.02 + b * .11, t, 1.2 + a * .1); else at(pain('petit', .12, .026, 3), -.17 + a * .115, .008, -.055 + b * .11, t, Math.PI / 2); label(i % 2 ? 'croissant' : 'pain choc.', i % 2 ? '1,30 €' : '1,50 €', x, .86, -.055, g).rotation.set(-.25, Math.PI, 0, 'YXZ'); }
  return fuse(g);
}
// The wall of bread behind it: sticks standing in racks, big round loaves on shelves. Faces -z.
export function breadWall(w = 3.6, h = 2.5) {
  const g = new THREE.Group(), wood = M.wood('#b8895a'), brass = M.brass(), r = rng(21);
  box(w, h, .03, M.wood('#7d5735'), 0, 0, .2, g); for (const x of [-w / 2, 0, w / 2]) rbox(.05, h, .4, .006, wood, x, 0, 0, g); rbox(w + .1, .06, .44, .01, wood, 0, h - .03, 0, g); rbox(w, .7, .4, .008, M.paint('#23404a'), 0, 0, 0, g); rbox(w + .04, .035, .44, .008, wood, 0, .7, 0, g);
  // sticks, standing
  const kinds = [['trad', .56, .031, 5, 1], ['bag', .6, .029, 6, 0], ['epi', .54, .027, 9, 1]]; for (let i = 0; i < 34; i++) { const x = -w / 2 + .1 + i * (w - .2) / 33; if (Math.abs(x) < .06) continue; const b = pain(kinds[(i / 5 | 0) % 3][0], ...kinds[(i / 5 | 0) % 3].slice(1)); at(b, x, 1.04 + r() * .02, .02 + r() * .05, g, 0, -.14 + r() * .06, Math.PI / 2 + (r() - .5) * .08); }
  for (const s of [-1, 1]) tube([[s * .04, .98, -.13], [s * (w / 2 - .03), .98, -.13]], .008, brass, g, 2, 8);
  for (const y of [1.5, 1.95]) { rbox(w, .03, .36, .006, wood, 0, y, .02, g); for (let i = 0; i < 9; i++) { const x = -w / 2 + .24 + i * (w - .48) / 8; if (Math.abs(x) < .1) continue; if ((i + (y > 1.6 ? 1 : 0)) % 3 === 2) for (let k = 0; k < 3; k++) at(pain('batard', .26, .045, 3, 1), x + (k - 1) * .1, y + .03, 0, g, Math.PI / 2 + r() * .1); else at(boule(), x, y + .03, 0, g, r() * 6); } }
  board(1.7, .26, drawing('ardoise-pain', 1024, 160, (c) => { c.fillStyle = '#1d2326'; c.fillRect(0, 0, 1024, 160); c.fillStyle = '#efe7d3'; c.font = 'italic 600 74px Georgia, serif'; c.textAlign = 'center'; c.fillText('Tradition 1,30 €   ·   Seigle 3,20 €', 512, 104); }), 0, h - .2, -.19, g, { ry: Math.PI });
  return fuse(g);
}
let BO = null;
function boule() { if (!BO) { BO = new THREE.Group(); const m = plain('#ffffff', { map: crust('boule', 1), roughness: .7, side: THREE.DoubleSide }), n = noise2(9); sheet(36, 12, (u, v) => { const a = u * TAU, t = v * Math.PI * .5, c = Math.cos(a) * Math.cos(t), s = Math.sin(a) * Math.cos(t), cross = Math.min(Math.abs(c), Math.abs(s)) < .1 && v > .3 ? .008 : 0, q = 1 + (n(u * 8 % 8, v * 4) - .5) * .05; return [c * .115 * q, .005 + Math.sin(t) * .088 * q + cross, s * .115 * q]; }, m, BO); } return BO.clone(); }

// ---------- the bakehouse ----------
// A deck oven, w wide, its three glowing windows facing +z.
export function oven() {
  const g = new THREE.Group(), st = plain('#b9bdbf', { roughness: .32, metalness: .85 }), dk = plain('#17191b', { roughness: .4 }), W = 2.0; rbox(W, 2.15, 1.1, .02, st, 0, .12, 0, g); box(W - .1, .12, 1.0, dk, 0, 0, 0, g);
  const glow = drawing('four', 512, 128, (c) => { const q = c.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#7a2a06'); q.addColorStop(.6, '#e8832a'); q.addColorStop(1, '#ffbe62'); c.fillStyle = q; c.fillRect(0, 0, 512, 128); for (let i = 0; i < 9; i++) { c.fillStyle = '#6b3410'; c.beginPath(); c.ellipse(36 + i * 55, 92, 24, 19, 0, 0, 7); c.fill(); c.fillStyle = '#c47a34'; c.beginPath(); c.ellipse(36 + i * 55, 84, 21, 11, 0, 0, 7); c.fill(); } });
  for (let i = 0; i < 3; i++) { const y = .62 + i * .46; rbox(W - .24, .3, .05, .012, dk, -.05, y, .55, g); board(W - .44, .19, glow, -.05, y + .16, .578, g, { glow: 1.6, rough: .08 }); const h = tube([[-.8, y + .02, .6], [-.8, y + .02, .63], [.7, y + .02, .63], [.7, y + .02, .6]], .011, st, g, 30, 8); }
  rbox(.14, 1.3, .03, .008, dk, .89, .64, .545, g); for (let i = 0; i < 6; i++) { const k = cyl(.022, .025, .025, plain('#d8d9da', { metalness: .6, roughness: .3 }), 0, 0, 0, g, 18); k.rotation.x = Math.PI / 2; k.position.set(.89, .78 + i * .18, .572); } board(.1, .05, drawing('240', 128, 64, (c) => { c.fillStyle = '#100403'; c.fillRect(0, 0, 128, 64); c.fillStyle = '#ff4a24'; c.font = '700 50px monospace'; c.fillText('240', 18, 50); }), .89, 1.86, .562, g, { glow: 2 });
  rbox(W + .1, .35, 1.25, .02, st, 0, 2.3, .06, g); return fuse(g);
}
// A tall trolley of trays. full: what is on them.
export function breadRack(seed = 1) {
  const g = new THREE.Group(), st = plain('#c1c5c7', { roughness: .3, metalness: .85 }), r = rng(seed); for (const x of [-.32, .32]) for (const z of [-.24, .24]) { rbox(.025, 1.75, .025, .004, st, x, .1, z, g); const w = cyl(.045, .045, .03, plain('#1b1c1d'), 0, 0, 0, g, 18); w.rotation.z = Math.PI / 2; w.position.set(x, .045, z); }
  for (let i = 0; i < 7; i++) { const y = .22 + i * .23; box(.62, .006, .48, plain('#6c6f71', { metalness: .7, roughness: .5 }), 0, y, 0, g); for (const z of [-.24, .24]) box(.66, .02, .012, st, 0, y - .012, z, g); if (r() < .15) continue; if ((i + seed) % 3) for (let k = 0; k < 6; k++) at(pain('court', .46, .03, 5, (k + i) % 2), -.255 + k * .102, y + .006, 0, g, Math.PI / 2); else for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) at(crois(), -.24 + a * .12, y + .006, -.12 + b * .15, g, 1.4 + r() * .3); }
  return fuse(g);
}
// Flour, in paper sacks. n high.
export function flour(n = 2) {
  const g = new THREE.Group(), T = drawing('farine', 512, 320, (c) => { const r = rng(3); c.fillStyle = '#e6dcc6'; c.fillRect(0, 0, 512, 320); for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '120,100,70'},${r() * .1})`; c.fillRect(r() * 512, r() * 320, 30 * r(), 2); } c.fillStyle = '#7c2a22'; c.textAlign = 'center'; c.font = '700 72px Georgia, serif'; c.fillText('FARINE', 256, 150); c.font = 'italic 34px Georgia, serif'; c.fillText('Moulin des Prés · T65 · 25 kg', 256, 204); c.strokeStyle = '#7c2a22'; c.lineWidth = 6; c.strokeRect(40, 60, 432, 186); });
  const m = plain('#ffffff', { map: T, roughness: .95 }); for (let i = 0; i < n; i++) { const p = pillow(.78, .2, .5, m, (i % 2 - .5) * .04, .1 + i * .17, (i % 2 - .5) * .03, g, i + 3); p.rotation.y = (i % 2 - .5) * .12; } return g;
}
export function worktable(w = 2.3, d = 1.0) {
  const g = new THREE.Group(), wood = M.wood('#f3e2c4'), leg = M.wood('#d9bd92'), fl = plain('#f7f1e4', { roughness: 1 }); rbox(w, .07, d, .012, wood, 0, .83, 0, g); for (const x of [-1, 1]) for (const z of [-1, 1]) rbox(.08, .83, .08, .008, leg, x * (w / 2 - .08), 0, z * (d / 2 - .08), g); for (const z of [-1, 1]) rbox(w - .1, .1, .03, .004, leg, 0, .72, z * (d / 2 - .08), g);
  const T = drawing('poudre', 512, 256, (c) => { const r = rng(6); c.clearRect(0, 0, 512, 256); for (let i = 0; i < 70; i++) { const x = 110 + r() * 300, y = 60 + r() * 140, s = 14 + r() * 46, q = c.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, 'rgba(252,247,236,.35)'); q.addColorStop(1, 'rgba(252,247,236,0)'); c.fillStyle = q; c.fillRect(0, 0, 512, 256); } }); const p = new THREE.PlaneGeometry(w - .04, d - .04); p.rotateX(-Math.PI / 2); put(p, plain('#ffffff', { map: T, transparent: true, roughness: 1, depthWrite: false }), 0, .9025, 0, g, false);
  const dough = plain('#efe0bf', { roughness: .55, sheen: .3 }); for (let i = 0; i < 6; i++) { const q = put(new THREE.SphereGeometry(.075, 22, 14), dough, -.75 + i * .17, .925, -.28 + (i % 2) * .05, g); q.scale.set(1, .62, 1); } const big = put(new THREE.SphereGeometry(.16, 28, 18), dough, .2, .94, .17, g); big.scale.set(1.35, .5, 1);
  const pin = turned([[0, -.24], [.013, -.235], [.013, -.17], [.024, -.16], [.026, 0], [.024, .16], [.013, .17], [.013, .235], [0, .24]], M.wood('#c49a68'), .72, .927, -.1, g); pin.rotation.set(0, .5, Math.PI / 2);
  const bowl = lathe([[0, .0], [.07, 0], [.13, .07], [.15, .12], [.143, .12], [.12, .07], [.065, .012], [0, .01]], M.steel(), .85, .9, .25, g, 34); return g;
}
// The big delivery basket, open at the top. Inside: .84 x .5, its rim at .5. userData.cloth covers it.
export function hamper() {
  const g = new THREE.Group(), S = new THREE.Group(); g.add(S); const W = .92, D = .6, H = .5, will = [plain('#b38a54', { roughness: .75 }), plain('#94703f', { roughness: .75 })];
  const ring = (y, k, out) => { const p = [], a = W / 2 * (.9 + y * .2), b = D / 2 * (.9 + y * .2), r = .07, n = 48; for (let i = 0; i < n; i++) { const t = i / n * TAU, c = Math.cos(t), s = Math.sin(t), q = 5, m = Math.pow(Math.pow(Math.abs(c), q) + Math.pow(Math.abs(s), q), -1 / q), o = ((i + k) % 2 ? 1 : -1) * out; p.push(new THREE.Vector3(c * m * (a + o), y, s * m * (b + o))); } return new THREE.CatmullRomCurve3(p, true); };
  for (let j = 0; j < 31; j++) put(new THREE.TubeGeometry(ring(.012 + j * .0158, j, .006), 96, .0088, 5, true), will[j % 6 ? 0 : 1], 0, 0, 0, S); for (let k = 0; k < 2; k++) put(new THREE.TubeGeometry(ring(H + .004 + k * .012, 0, 0), 96, .014, 7, true), will[1], 0, 0, 0, S);
  rbox(W * .86, .02, D * .84, .008, will[1], 0, .005, 0, S); for (const s of [-1, 1]) tube([[s * .47, .4, -.12], [s * .52, .5, -.1], [s * .53, .56, 0], [s * .52, .5, .1], [s * .47, .4, .12]], .013, will[1], S, 24, 8);
  const lin = M.fabric('#f1ece0', { side: THREE.DoubleSide }), n = noise2(4); sheet(40, 8, (u, v) => { const t = u * TAU, c = Math.cos(t), s = Math.sin(t), m = Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), -.2), k = .955 + Math.sin(t * 13) * .006, up = v < .5 ? .3 + v * .44 : .52 - (v - .5) * .16, o = v < .5 ? -.022 : .02; return [c * m * (W / 2 * k * 1.0 + o), up + n(u * 7, v) * .006, s * m * (D / 2 * k * 1.0 + o)]; }, lin, S);
  const r = rng(5), pile = at(new THREE.Group(), 0, 0, 0, S); for (let i = 0; i < 46; i++) { const e = i % 23, x = -.36 + (e % 8) * .103 + r() * .02, z = -.19 + (e / 8 | 0) * .18 + r() * .02; at(crois(), x, .23 + (i / 23 | 0) * .045 + r() * .02, z, pile, r() * 6, (r() - .5) * .5, (r() - .5) * .5); } fuse(pile); rbox(.8, .2, .48, .05, plain('#a87434', { roughness: .8 }), 0, .03, 0, S);
  const tag = board(.24, .12, drawing('commande', 512, 256, (c) => { c.fillStyle = '#f3ead6'; c.fillRect(0, 0, 512, 256); c.strokeStyle = '#7c2a22'; c.lineWidth = 8; c.strokeRect(12, 12, 488, 232); c.fillStyle = '#2a2018'; c.font = 'italic 600 58px Georgia, serif'; c.textAlign = 'center'; c.fillText('Atelier Morel', 256, 112); c.font = '600 40px Georgia, serif'; c.fillText('40 croissants', 256, 184); }), 0, .3, -.315, g, { ry: Math.PI, rough: .9 }); tag.visible = false; fuse(S);
  const cloth = sheet(34, 26, (u, v) => { const x = (u - .5) * 1.12, z = (v - .5) * .8, ex = Math.max(0, Math.abs(x) - .45), ez = Math.max(0, Math.abs(z) - .3), up = .56 + (n(u * 5, v * 5) - .5) * .05 + Math.exp(-(((x - .06) / .2) ** 2 + (z / .16) ** 2)) * .05; return [x - Math.sign(x) * ex * .7, up - (ex + ez) * 1.2, z - Math.sign(z) * ez * .6]; }, M.fabric('#c9d6de', { side: THREE.DoubleSide }), g, 1.1, .8); cloth.visible = false;
  g.userData.cloth = cloth; g.userData.tag = tag; g.userData.dynamic = true; return g;
}
// The delivery van, pointing along +x, wheels on y = 0.
export function van() {
  const g = new THREE.Group(), paint = plain('#efe9da', { roughness: .25, clearcoat: 1, clearcoatRoughness: .08 }), blue = plain('#23404a', { roughness: .25, clearcoat: 1 }), rub = plain('#151617', { roughness: .8 }), glass = plain('#1c2526', { roughness: .04, envMapIntensity: 2 }), ch = M.chrome(), W = 1.78;
  const S = new THREE.Shape(), arch = x => { S.lineTo(x - .41, .3); S.absarc(x, .34, .41, Math.PI, 0, true); S.lineTo(x + .41, .3); }; S.moveTo(-2.3, .3); arch(-1.5); arch(1.42); S.lineTo(2.2, .3); S.quadraticCurveTo(2.32, .32, 2.32, .5); S.lineTo(2.28, .86); S.quadraticCurveTo(2.24, 1.02, 2.05, 1.08); S.lineTo(1.5, 1.2); S.lineTo(.86, 1.86); S.quadraticCurveTo(.76, 1.96, .6, 1.98); S.lineTo(-2.18, 1.98); S.quadraticCurveTo(-2.3, 1.97, -2.31, 1.8); S.closePath();
  const e = new THREE.ExtrudeGeometry(S, { depth: W - .14, bevelEnabled: true, bevelSize: .07, bevelThickness: .07, bevelSegments: 4, curveSegments: 20 }); e.translate(0, 0, -(W - .14) / 2); put(metric(e), paint, 0, 0, 0, g);
  const T = drawing('camionnette', 1024, 512, (c) => { c.fillStyle = '#efe9da'; c.fillRect(0, 0, 1024, 512); c.fillStyle = '#23404a'; c.textAlign = 'center'; c.font = 'italic 600 118px Georgia, serif'; c.fillText('Maison Tournier', 512, 170, 960); c.font = '600 58px Georgia, serif'; c.fillText('BOULANGERIE', 512, 262); c.fillStyle = '#a5342a'; c.font = '700 64px Arial'; c.fillText('PARIS  →  CALAIS', 512, 390); c.font = '40px Arial'; c.fillText('livraison tous les jours', 512, 452); });
  for (const s of [-1, 1]) { board(2.1, 1.05, T, -1.0, 1.3, s * (W / 2 + .003), g, { ry: s > 0 ? 0 : Math.PI, rough: .25 }); const q = new THREE.Shape([[.35, 1.2], [1.38, 1.2], [.82, 1.78], [.35, 1.78]].map(p => new THREE.Vector2(...p))); const w = put(new THREE.ShapeGeometry(q), s > 0 ? glass : plain('#1c2526', { roughness: .04, envMapIntensity: 2, side: THREE.DoubleSide }), 0, 0, s * (W / 2 + .003), g); box(1.9, .05, .02, blue, -.04, .62, s * (W / 2 + .002), g); for (const x of [.28, 1.42]) box(.008, 1.0, .006, rub, x === 1.42 ? 1.36 : x, .66, s * (W / 2), g); rbox(.14, .025, .03, .008, ch, .45, 1.06, s * (W / 2 + .01), g); rbox(.09, .17, .06, .03, rub, 1.3, 1.28, s * (W / 2 + .13), g); }
  { const w = put(new THREE.PlaneGeometry(W - .22, .84), glass, 1.215, 1.545, 0, g); w.rotation.set(0, Math.PI / 2, 0); w.rotateX(-.8); w.position.set(1.245, 1.585, 0); }
  for (const s of [-1, 1]) { const l = put(new THREE.SphereGeometry(.13, 22, 14), plain('#f6f7f4', { roughness: .05, clearcoat: 1 }), 2.33, .8, s * .62, g); l.scale.set(.35, .8, 1.05); rbox(.03, .24, .1, .01, plain('#a51616', { roughness: .15 }), -2.375, .95, s * .8, g); } rbox(.12, .16, W + .02, .05, rub, 2.36, .34, 0, g); rbox(.1, .16, W, .04, rub, -2.38, .34, 0, g); board(.52, .11, lettering('CP-262-TN', .52, .11, { bg: '#f1f0ea', fg: '#17181a', edge: '#1d3f94' }), 2.425, .44, 0, g, { ry: Math.PI / 2 }); rbox(.02, .16, .9, .01, rub, 2.39, .62, 0, g);
  const wheels = [];
  for (const x of [-1.5, 1.42]) for (const s of [-1, 1]) { const w = at(new THREE.Group(), x, .33, s * (W / 2 - .1), g, 0, s * Math.PI / 2); turned([[.2, -.1], [.3, -.1], [.33, -.06], [.33, .06], [.3, .1], [.2, .1]], rub, 0, 0, 0, w, 40); turned([[.21, .09], [.19, .05], [.08, .07], [0, .075]], plain('#c9ccce', { metalness: .7, roughness: .35 }), 0, 0, 0, w, 30); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; cyl(.02, .02, .02, rub, Math.cos(a) * .13, .065, Math.sin(a) * .13, w, 10); } cyl(.2, .2, .01, rub, 0, -.09, 0, w, 20); fuse(w); w.userData.dynamic = true; wheels.push(w); }
  g.userData.dynamic = true; g.userData.roll = d => { for (const w of wheels) w.children.forEach(c => { c.rotation.y -= d / .33 * Math.sign(w.rotation.x); }); };
  return g;
}
