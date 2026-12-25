// The things Pépin breaks, nicks and hides in. Each builder returns a group standing on its origin.
// They move, so they are marked dynamic (look.js leaves them out of the joined-up room).
import * as THREE from 'three';
import { M, rng } from './materials.js';
import { plain } from './assets.js';
import { put, box, rbox, cyl, lathe, turned, tube, curve, sheet } from './shapes.js';
import { drawing } from './props.js';

const group = () => { const g = new THREE.Group(); g.userData.dynamic = true; return g; };
const ball = (r, sx, sy, sz, mat, x, y, z, g, n = 22) => { const m = put(new THREE.SphereGeometry(r, n, Math.round(n * .7)), mat, x, y, z, g); m.scale.set(sx, sy, sz); return m; };

// A painted faience cockerel, the sort sold in every tourist shop in the country.
export function cockerel() {
  const g = group(), glaze = (c) => plain(c, { roughness: .12, clearcoat: 1, side: THREE.DoubleSide }), white = glaze('#efe9da'), blue = glaze('#2b4c86'), red = glaze('#a8261f'), gold = glaze('#d29a2e');
  turned([[0, 0], [.05, 0], [.052, .008], [.03, .018], [.018, .035], [.02, .05], [0, .052]], blue, 0, 0, 0, g, 30);
  ball(.05, .85, .82, 1.15, white, 0, .09, 0, g, 28);
  const neck = turned([[0, 0], [.036, 0], [.03, .03], [.02, .06], [.019, .075], [0, .085]], white, 0, .1, .03, g, 26); neck.rotation.x = .18;
  ball(.021, 1, 1, 1.1, white, 0, .188, .049, g);
  const beak = put(new THREE.ConeGeometry(.008, .024, 10), gold, 0, .186, .078, g); beak.rotation.x = Math.PI / 2 + .25;
  for (let i = 0; i < 4; i++) ball(.009, .5, 1.25 - Math.abs(i - 1.4) * .2, 1, red, 0, .211 - Math.abs(i - 1.3) * .003, .066 - i * .012, g, 12);
  for (const s of [-1, 1]) {
    ball(.007, .6, 1.5, .8, red, s * .006, .168, .07, g, 12); ball(.0028, 1, 1, 1, plain('#0c0c0d', { roughness: .1 }), s * .0195, .193, .057, g, 10);
    const w = ball(.034, .22, .7, 1.1, blue, s * .041, .095, -.008, g, 20); w.rotation.x = .35;
  }
  for (let i = 0; i < 7; i++) { // tail feathers, arching over
    const s = (i - 3) * .0075, L = .085 + .018 * Math.sin(i * 2.1), m = [blue, red, gold][i % 3];
    sheet(4, 14, (u, v) => { const a = v * 1.9, w = .017 * Math.sin(Math.PI * Math.min(.96, .15 + v * .85)); return [s * (1 + v * 1.6) + (u - .5) * w, .1 + Math.sin(a) * L, -.045 - (1 - Math.cos(a)) * L * .62 - Math.abs(u - .5) * .004]; }, m, g);
  }
  return g;
}

// A brass Eiffel Tower. Does not break, sadly.
export function tower(h = .21) {
  const g = group(), m = M.brass(), w = (t) => .046 * Math.pow(1 - t, 1.9) + .0032;   // half width at height t (0 to 1)
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    tube([0, .1, .25, .45, .7, .92].map(t => [sx * w(t), t * h, sz * w(t)]), .0032, m, g, 18, 6);
    tube([0, .1, .25].map(t => [sx * w(t) * .62, t * h, sz * w(t) * .62]), .0022, m, g, 6, 5);
  }
  const N = 9, y = (i) => .27 + .6 * i / N;
  for (let i = 0; i < N; i++) for (const s of [1, -1]) for (const [a, b] of [[1, -1], [-1, 1]]) { const p = w(y(i)), q = w(y(i + 1)); tube([[a * p, y(i) * h, s * p], [b * q, y(i + 1) * h, s * q]], .0011, m, g, 1, 4); tube([[s * p, y(i) * h, a * p], [s * q, y(i + 1) * h, b * q]], .0011, m, g, 1, 4); }
  for (const s of [1, -1]) for (const t of [0, 1]) { const p = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI, x = Math.cos(a) * .031, e = s * w(.19); p.push(t ? [e, .012 + Math.sin(a) * .026, x] : [x, .012 + Math.sin(a) * .026, e]); } tube(p, .0016, m, g, 16, 5); }
  for (const [t, k] of [[.25, 1.25], [.45, 1.3], [.9, 2]]) box(w(t) * 2 * k, .0055, w(t) * 2 * k, m, 0, t * h, 0, g);
  cyl(.0008, .003, h * .1, m, 0, h * .92, 0, g, 8); rbox(.104, .007, .104, .002, M.darkWood('#6b5a50'), 0, -.0005, 0, g);
  return g;
}

export function perfume() {
  const g = group(), glass = M.glass(.35);
  rbox(.062, .075, .032, .007, glass, 0, 0, 0, g).castShadow = false; rbox(.052, .05, .023, .004, plain('#c98a3c', { transparent: true, opacity: .72, roughness: .05 }), 0, .006, 0, g).castShadow = false;
  cyl(.008, .008, .01, M.brass(), 0, .075, 0, g, 16); rbox(.026, .03, .026, .004, plain('#17120f', { roughness: .15, clearcoat: 1 }), 0, .085, 0, g);
  const t = drawing('parfum', 160, 128, (c) => { c.fillStyle = '#f0e6d0'; c.fillRect(0, 0, 160, 128); c.strokeStyle = '#a07c35'; c.lineWidth = 3; c.strokeRect(8, 8, 144, 112); c.fillStyle = '#2a1c12'; c.textAlign = 'center'; c.font = 'italic 600 40px Georgia'; c.fillText('Soupir', 80, 62); c.font = '13px Georgia'; c.fillText('EAU DE TOILETTE', 80, 92); });
  put(new THREE.PlaneGeometry(.036, .029), plain('#ffffff', { map: t, roughness: .6 }), 0, .034, .0165, g, false); return g;
}

export function wine() {
  const g = group(), glass = plain('#16261a', { roughness: .06, clearcoat: 1, side: THREE.DoubleSide });
  lathe(curve([[.0, .006], [.022, .0], [.036, .002], [.0375, .02], [.0375, .17], [.033, .2], [.017, .232], [.0145, .25], [.0145, .285], [.0165, .287], [.0165, .295], [.013, .297]], 34), glass, 0, 0, 0, g, 34);
  cyl(.0152, .0155, .038, plain('#5d1420', { roughness: .4, metalness: .3 }), 0, .26, 0, g, 24);
  const t = drawing('vin', 512, 300, (c) => { c.fillStyle = '#efe6d0'; c.fillRect(0, 0, 512, 300); c.strokeStyle = '#6d1a22'; c.lineWidth = 5; c.strokeRect(150, 16, 212, 268); c.fillStyle = '#6d1a22'; c.textAlign = 'center'; c.font = '600 34px Georgia'; c.fillText('Château', 256, 74); c.fillText('Grandmère', 256, 112); c.fillStyle = '#2a2018'; c.fillRect(216, 150, 80, 34); c.beginPath(); c.moveTo(206, 152); c.lineTo(256, 122); c.lineTo(306, 152); c.fill(); c.font = '22px Georgia'; c.fillText('Grand vin de table', 256, 224); c.fillText('2009', 256, 258); });
  const l = put(new THREE.CylinderGeometry(.0379, .0379, .085, 34, 1, true), plain('#ffffff', { map: t, roughness: .75 }), 0, .1, 0, g); l.rotation.y = Math.PI / 2; return g;
}

// Théo's work: a white card model of a very important building.
export function maquette() {
  const g = group(), card = plain('#f1eee6', { roughness: .9, side: THREE.DoubleSide }), r = rng(41), wood = M.wood('#d8b48c');
  rbox(.19, .008, .15, .002, wood, 0, 0, 0, g);
  const block = (w, h, d, x, y, z) => { box(w, h, d, card, x, y, z, g); for (let i = 1; i * .017 < h; i++) box(w + .004, .0014, d + .004, card, x, y + i * .017, z, g); };
  block(.06, .15, .05, -.045, .008, -.02); block(.075, .085, .045, .035, .008, -.025); block(.05, .045, .05, .05, .008, .04); block(.034, .05, .03, .04, .094, -.025);
  for (let i = 0; i < 5; i++) { const x = -.075 + i * .024, z = .045 + r() * .012, s = .009 + r() * .004; cyl(.0009, .0009, .014, wood, x, .008, z, g, 6); ball(s, 1, 1, 1, plain('#8da06f', { roughness: 1 }), x, .024 + s * .4, z, g, 10); }
  return g;
}

export function boule(i = 0) {
  const g = group(), m = plain('#a9adb1', { metalness: 1, roughness: .24 }), R = .0375;
  put(new THREE.SphereGeometry(R, 36, 26), m, 0, 0, 0, g);
  for (const [a, b] of i ? [[0, 0], [.35, 0]] : [[0, .9], [.3, .9], [-.3, .9]]) { const t = put(new THREE.TorusGeometry(R * Math.cos(a) + .0001, .0006, 5, 50), plain('#4b4e52', { metalness: 1, roughness: .5 }), 0, 0, 0, g); t.rotation.set(Math.PI / 2 + b, 0, 0); t.position.set(0, Math.sin(a) * R, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), b); }
  return g;
}

// ---------- cheese ----------
const rind = (c) => plain(c, { roughness: .95 });
// a wedge: slice of a round, r long, h high, a wide (radians), pointing at +z
function wedge(r, h, a, skin, paste, g, y = 0, holes = 0) {
  const s = new THREE.Shape(); s.moveTo(0, 0); for (let i = 0; i <= 12; i++) { const t = -a / 2 + a * i / 12; s.lineTo(Math.sin(t) * r, Math.cos(t) * r); } s.lineTo(0, 0);
  const e = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: .0012, bevelThickness: .0012, bevelSegments: 2, curveSegments: 12 }); e.rotateX(-Math.PI / 2); e.translate(0, 0, r * .6); e.computeVertexNormals();
  put(e, paste, 0, y, 0, g);
  const back = put(new THREE.CylinderGeometry(r + .0022, r + .0022, h + .003, 18, 1, true, Math.PI - a / 2, a), skin, 0, y + h / 2, r * .6, g); back.material = skin;
  const n = rng(5); for (let i = 0; i < holes; i++) ball(.0022 + n() * .003, 1, 1, .4, plain('#a9742c', { roughness: .8 }), (n() - .5) * .006, y + h * (.2 + n() * .6), 0, g, 8).position.set(Math.sin(a / 2) * r * .55 + .0008, y + h * (.2 + n() * .6), r * .6 - Math.cos(a / 2) * r * (.35 + n() * .4));
  return g;
}
export const CHEESE = {
  camembert() { const g = group(); wedge(.062, .026, .85, plain('#efeadd', { roughness: .95, side: THREE.DoubleSide }), plain('#ecd9a0', { roughness: .45 }), g); wedge(.0625, .0016, .85, rind('#f1ecdf'), rind('#f1ecdf'), g, .0262); return g; },
  comte() { return wedge(.085, .036, .55, plain('#a8793f', { roughness: .95, side: THREE.DoubleSide }), plain('#e4b65a', { roughness: .5 }), group(), 0, 5); },
};
// The board the camembert is nicked from: the rest of the round, a Roquefort and a knife.
export function cheeseBoard() {
  const g = new THREE.Group(); rbox(.32, .016, .2, .006, M.wood('#b98a58'), 0, 0, 0, g);
  const skin = rind('#f0ebde'), paste = plain('#ecd9a0', { roughness: .45, side: THREE.DoubleSide }), a = .85, G = new THREE.Group(); G.position.set(-.075, .016, 0); g.add(G);
  const c = put(new THREE.CylinderGeometry(.062, .062, .028, 40, 1, false, a / 2, Math.PI * 2 - a), skin, 0, .014, 0, G); c.castShadow = true;
  for (const s of [-1, 1]) { const f = put(new THREE.PlaneGeometry(.062, .028), paste, 0, 0, 0, G); f.position.set(Math.sin(s * a / 2) * .031, .014, Math.cos(a / 2) * .031); f.rotation.y = -Math.PI / 2 + s * a / 2; }
  const blue = drawing('roquefort', 128, 64, (k) => { const r = rng(12); k.fillStyle = '#efe9d6'; k.fillRect(0, 0, 128, 64); for (let i = 0; i < 90; i++) { k.fillStyle = `rgba(${50 + r() * 40},${80 + r() * 40},${95 + r() * 30},${.3 + r() * .5})`; k.beginPath(); k.ellipse(r() * 128, r() * 64, 1 + r() * 5, 1 + r() * 2.5, r() * 3, 0, 7); k.fill(); } });
  const b = rbox(.07, .05, .045, .004, plain('#ffffff', { map: blue, roughness: .7 }), .055, .016, -.035, g); const U = b.geometry.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 14, U.getY(i) * 18); b.rotation.y = .5;
  const kn = rbox(.1, .0015, .018, .0005, M.steel(), .06, .017, .05, g); kn.rotation.y = .12; rbox(.07, .012, .015, .005, M.darkWood(), .142, .0165, .04, g).rotation.y = .12;
  return g;
}
// Somebody's shopping, left by the lift: a wicker basket with a baguette, leeks and a bit of Comté on top.
export function shopping() {
  const g = new THREE.Group(), will = [plain('#b08a55', { roughness: .8 }), plain('#94703f', { roughness: .8 })], rx = (y) => .17 + y * .16, rz = (y) => .11 + y * .12;
  for (let j = 0; j < 17; j++) { const y = .008 + j * .012, p = []; for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2, k = (i + j) % 2 ? .004 : -.004; p.push(new THREE.Vector3(Math.cos(a) * (rx(y) + k), y, Math.sin(a) * (rz(y) + k))); } put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 88, .0064, 4, true), will[j % 4 ? 0 : 1], 0, 0, 0, g); }
  const bottom = cyl(.16, .16, .008, will[1], 0, .004, 0, g); bottom.scale.z = .66;
  const hoop = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; hoop.push([Math.cos(a) * .2, .19 + Math.sin(a) * .2, 0]); } tube(hoop, .0085, will[1], g, 30, 7);
  const cloth = M.fabric('#c9b9a0', { side: THREE.DoubleSide }), n = (u, v) => Math.sin(u * 13 + v * 5) * .006 + Math.sin(v * 17 - u * 4) * .005; sheet(24, 18, (u, v) => { const x = (u - .5) * .36, z = (v - .5) * .24, e = Math.hypot(x / .19, z / .125); return [x, .165 + n(u, v) - Math.max(0, e - .8) * .06, z]; }, cloth, g, .36, .24);
  const crust = drawing('baguette', 64, 512, (c) => { const r = rng(9); c.fillStyle = '#b87a35'; c.fillRect(0, 0, 64, 512); for (let i = 0; i < 9; i++) { c.save(); c.translate(32, 30 + i * 56); c.rotate(.6); c.fillStyle = '#e6c78e'; c.beginPath(); c.ellipse(0, 0, 9, 34, 0, 0, 7); c.fill(); c.restore(); } for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${r() < .5 ? '90,45,12' : '240,210,150'},.12)`; c.fillRect(r() * 64, r() * 512, 3, 3); } });
  const bag = lathe(curve([[0, 0], [.02, .01], [.029, .05], [.03, .25], [.028, .46], [.017, .51], [0, .52]], 24), plain('#ffffff', { map: crust, roughness: .75 }), -.1, .1, .03, g, 18); bag.rotation.z = .5; { const U = bag.geometry.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 6, U.getY(i) * 1.9); }
  for (let i = 0; i < 3; i++) tube([[-.05 + i * .02, .12, -.05], [.09 + i * .012, .22, -.055 + i * .01], [.2 + i * .02, .3 + i * .012, -.07 + i * .02]], .011 - i * .001, plain(i % 2 ? '#7c9a55' : '#a9bd7d', { roughness: .6 }), g, 10, 8);
  return g;
}

// ---------- cardboard ----------
const print = (key, draw) => drawing('carton' + key, 512, 320, (c) => {
  const r = rng(key.length * 7 + 3); c.fillStyle = '#b08a5c'; c.fillRect(0, 0, 512, 320);
  for (let y = 0; y < 320; y += 2) { c.fillStyle = `rgba(${r() < .5 ? '255,235,200' : '70,45,20'},${r() * .035})`; c.fillRect(0, y, 512, 2); }
  for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(80,52,25,${r() * .045})`; c.fillRect(r() * 512, r() * 320, 10 + r() * 60, 1 + r() * 2); }
  draw(c);
});
const ink = (c) => { c.fillStyle = c.strokeStyle = 'rgba(48,30,16,.85)'; c.textAlign = 'center'; c.lineWidth = 5; };
const FACES = {
  fragile: (c) => { ink(c); c.font = '700 86px "Oswald", Impact, sans-serif'; c.fillText('FRAGILE', 256, 232); c.strokeRect(70, 146, 372, 104); c.font = '600 26px "Jost", Arial'; c.fillText('HAUT ↑      NE PAS CULBUTER', 256, 288); },
  label: (c) => { c.save(); c.translate(146, 169); c.rotate(-.03); c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, 220, 150); c.fillStyle = '#26221d'; c.font = '600 20px "Jost", Arial'; c.fillText('Mme LEFÈVRE', 16, 40); c.font = '16px "Jost", Arial'; c.fillText('Loge — Rez-de-chaussée', 16, 64); c.fillText('75009 PARIS', 16, 86); for (let i = 0; i < 46; i++) c.fillRect(16 + i * 4, 102, 1 + (i * 7) % 3, 32); c.restore(); },
};
const wall = (w, h, face, g, x, y, z, ry, hole) => { // one side, with a hand hole he can see out of
  const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(p => new THREE.Vector2(...p)));
  if (hole) { const k = new THREE.Path(), a = .05, b = .017, y0 = hole; k.moveTo(-a + b, y0 - b); k.lineTo(a - b, y0 - b); k.absarc(a - b, y0, b, -Math.PI / 2, Math.PI / 2, false); k.lineTo(-a + b, y0 + b); k.absarc(-a + b, y0, b, Math.PI / 2, Math.PI * 1.5, false); s.holes.push(k); }
  const e = new THREE.ExtrudeGeometry(s, { depth: .0045, bevelEnabled: false, curveSegments: 6 }), P = e.attributes.position, U = e.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / w + .5, P.getY(i) / h);
  const m = put(e, plain('#ffffff', { map: print(face, FACES[face]), roughness: .95 }), x, y, z, g); m.rotation.y = ry;
  put(new THREE.ShapeGeometry(s, 6).translate(0, 0, -.0004), plain('#a17c50', { roughness: .95, side: THREE.DoubleSide }), x, y, z, g, false).rotation.y = ry; return m; // plain inside
};
// An open box to sit in: low sides, flaps folded out.
export const SIT = { w: .5, d: .4, h: .165 };
export function sitBox() {
  const g = group(), { w, d, h } = SIT, inside = plain('#a17c50', { roughness: .95 });
  box(w, .005, d, inside, 0, 0, 0, g);
  for (const s of [1, -1]) {
    wall(w, h, 'fragile', g, 0, 0, s * d / 2 - (s > 0 ? .0045 : -.0045), s > 0 ? 0 : Math.PI); wall(d, h, 'label', g, s * w / 2 - s * .0045, 0, 0, s * Math.PI / 2);
    for (const [L, x, z, ry] of [[w, 0, s * d / 2, s > 0 ? 0 : Math.PI], [d, s * w / 2, 0, s * Math.PI / 2]]) { const f = new THREE.Group(); f.position.set(x, h, z); f.rotation.y = ry; g.add(f); const q = box(L - .006, .0045, .13, inside, 0, 0, .065, f); f.rotation.order = 'YXZ'; f.rotation.x = .75 + (s > 0 ? .25 : 0) + (L === w ? .12 : 0); q.castShadow = true; }
  }
  return g;
}
// A delivery, open side down: just right for a cat who does not want to be seen.
export const WEAR = { w: .37, d: .56, h: .31 };
export function wearBox() {
  const g = group(), { w, d, h } = WEAR, inside = plain('#a17c50', { roughness: .95 });
  for (const s of [1, -1]) { wall(w, h, 'label', g, 0, 0, s * d / 2 - s * .0045, s > 0 ? 0 : Math.PI, .165); wall(d, h, 'fragile', g, s * w / 2 - s * .0045, 0, 0, s * Math.PI / 2, .2); }
  box(w, .0045, d, inside, 0, h - .0045, 0, g); box(.05, .001, d + .002, plain('#c9a46c', { roughness: .3, transparent: true, opacity: .85 }), 0, h + .0002, 0, g);
  return g;
}
// The shelf the cockerel lives on.
export function cockShelf(w, d) { const g = new THREE.Group(), wood = M.wood('#cfa97c'); rbox(w, .028, d, .006, wood, 0, -.028, 0, g); for (const s of [-1, 1]) tube([[s * (w / 2 - .07), -.03, d / 2 - .04], [s * (w / 2 - .07), -.05, -.02], [s * (w / 2 - .07), -.16, -d / 2 + .006]], .008, M.brass(), g, 16, 8); return g; }

// Four claws' worth of torn cloth, seen through the cover to the stuffing.
export const clawMarks = () => drawing('griffes', 256, 512, (c) => {
  const r = rng(23); c.clearRect(0, 0, 256, 512); c.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const x0 = 44 + i * 54 + r() * 8, top = 24 + Math.abs(i - 1.4) * 26 + r() * 20, len = 400 - Math.abs(i - 1.6) * 44, p = []; for (let k = 0; k <= 40; k++) { const t = k / 40; p.push([x0 + Math.sin(t * 2.4 + i) * 9 - t * 12 + (r() - .5) * 2, top + t * len, Math.pow(Math.sin(Math.PI * Math.min(.98, .06 + t * .94)), .55)]); }
    for (const [col, w] of [['rgba(28,16,9,.55)', 17], ['rgba(40,24,14,.95)', 11], ['#cdb58c', 6.5], ['#efe2c4', 3]]) for (let k = 0; k < 40; k++) { c.strokeStyle = col; c.lineWidth = Math.max(.6, w * p[k][2] * (.85 + r() * .3)); c.beginPath(); c.moveTo(p[k][0], p[k][1]); c.lineTo(p[k + 1][0], p[k + 1][1]); c.stroke(); }
    c.strokeStyle = 'rgba(235,222,192,.8)'; c.lineWidth = 1; for (let k = 3; k < 38; k += 2) { c.beginPath(); c.moveTo(p[k][0], p[k][1]); c.lineTo(p[k][0] + (r() - .5) * 26, p[k][1] + r() * 14); c.stroke(); }
  }
});
export function tuft(i) { const g = group(), m = plain('#efe8d8', { roughness: 1 }), r = rng(i + 60); 
  for (let k = 0; k < 16; k++) { const a = r() * 6.3, b = r() * 6.3, l = .008 + r() * .012, y = (r() - .4) * .012; tube([[Math.cos(a) * l * .3, y, Math.sin(a) * l * .3], [Math.cos(a + .8) * l, y + .004, Math.sin(a + .8) * l], [Math.cos(b) * l * .8, y * .5, Math.sin(b) * l * .8]], .0011 + r() * .0009, m, g, 6, 4); }
  return g;
}
// A spill, from its middle outwards.
export function puddle(color, R, seed = 1, thick = .82) {
  const r = rng(seed), f = [r() * 6, r() * 6, r() * 6], geo = new THREE.CircleGeometry(1, 64); geo.rotateX(-Math.PI / 2); const P = geo.attributes.position;
  for (let i = 1; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), k = 1 + .16 * Math.sin(a * 2 + f[0]) + .1 * Math.sin(a * 3 + f[1]) + .07 * Math.sin(a * 5 + f[2]); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); }
  const g = group(), m = put(geo, plain(color, { transparent: true, opacity: thick, roughness: .04, depthWrite: false, envMapIntensity: 1.4 }), 0, 0, 0, g, false); m.scale.set(R, 1, R); return g;
}
