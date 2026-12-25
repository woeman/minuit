// Furniture and fittings. Each builder returns { g, col, top, hide, tag } where
//   g    : the object (its origin is on the floor, facing +z),
//   col  : collision boxes in its own space [[minx,miny,minz],[maxx,maxy,maxz]] (things you can stand on use their top),
//   hide : boxes Pépin can hide in or under,
//   tag  : anything the game needs to find later (a mirror, the glass of water, the door handle...).
// Some pieces are scanned models (art/models); a level lists the ones it needs in its MODELS.
import * as THREE from 'three';
import { M, rng } from './materials.js';
import { model, picture as art, plain, surface, metric } from './assets.js';
import { put, box, rbox, cyl, lathe, turned, tube, frameGeo, curve, OGEE, panelled, noise2, sheet, cover, pillow, drapes } from './shapes.js';

export { box, rbox, cyl, lathe } from './shapes.js';
export const HOME_MODELS = ['sofa.three-seat', 'chair.arm-classic', 'table.coffee-rect', 'chair.dining', 'cabinet.wood-modern', 'table.side-low',
  'plant.floor-02', 'plant.floor-tall', 'plant.table', 'light.pendant-modern', 'light.pendant-industrial', 'decor.vase-brass', 'decor.vase-ceramic'];

const TAU = Math.PI * 2, V3 = THREE.Vector3, HAS_DOM = typeof document !== 'undefined';
const B = (x0, y0, z0, x1, y1, z1) => [[x0, y0, z0], [x1, y1, z1]];
const out = (g, col = [], extra = {}) => ({ g, col, ...extra });
const at = (o, x, y, z, parent, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; parent?.add(o); return o; };
const corners = (x, z, f) => { for (const a of [-1, 1]) for (const b of [-1, 1]) f(a * x, b * z, a, b); };
// A picture painted in code, once per key.
const drawn = new Map();
export function drawing(key, w, h, paint, srgb = true) {
  if (!HAS_DOM) return null;
  if (!drawn.has(key)) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.userData.keep = true; drawn.set(key, t);
  }
  return drawn.get(key);
}

// ---------- small things ----------
export function cup(mat, x, y, z, parent, s = 1, drink = '#2a160b') {
  const g = new THREE.Group(); at(g, x, y, z, parent, x * 9);
  turned([[0, .004], [.02, .003], [.024, 0], [.026, .006], [.037, .035], [.04, .066], [.0385, .067], [.035, .035], [.022, .009], [0, .008]].map(p => [p[0] * s, p[1] * s]), mat, 0, 0, 0, g, 28);
  tube([[.036 * s, .055 * s, 0], [.06 * s, .056 * s, 0], [.058 * s, .028 * s, 0], [.034 * s, .02 * s, 0]], .0042 * s, mat, g, 14, 6);
  if (drink) put(new THREE.CircleGeometry(.036 * s, 24).rotateX(-Math.PI / 2), plain(drink, { roughness: .08 }), 0, .052 * s, 0, g);
  return g;
}
const plate = (r, mat, x, y, z, parent) => turned([[0, .004], [r * .55, .003], [r * .62, .0], [r * .66, .004], [r, .015], [r * .99, .018], [r * .64, .009], [0, .008]], mat, x, y, z, parent, 36);

// Real books: a curved spine with its title, a cloth cover, and paper on the other three sides.
const TITLES = ['Les Toits', 'Le Fleuve', 'Voyage au Nord', 'La Nuit Bleue', 'Histoires de Chats', 'Le Jardin', 'Cartes et Plans', 'Le Vieux Pont', 'Mémoires', 'L’Hiver', 'Poèmes', 'La Traversée', 'Le Marché', 'Atlas', 'Rue des Martyrs', 'Le Phare', 'Contes', 'L’Orage', 'Petites Musiques', 'La Maison', 'Septembre', 'Le Canal', 'Une Fenêtre', 'Gares', 'Le Sel', 'Lumières', 'Théâtre I', 'Théâtre II', 'Le Carnet', 'Les Oiseaux', 'Minuit', 'Le Large'];
const CLOTH = ['#5c1f1c', '#1f3550', '#a9823f', '#2f4a34', '#d8cbb0', '#1d1c1b', '#6d4424', '#8d3c22', '#40566d', '#e6dfcd', '#e9e3d6', '#efe9dc', '#742f3b', '#39424a', '#c9b48a', '#efe6cf'];
const spines = () => drawing('spines', 2048, 1024, (g, W, H) => {
  const r = rng(77);
  for (let i = 0; i < 32; i++) {
    const x = (i % 16) * 128, y = (i >> 4) * 512, base = CLOTH[(i * 7 + (i >> 4) * 3) % 16], pale = parseInt(base.slice(1, 3), 16) > 170;
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, 128, 512); g.clip(); g.fillStyle = base; g.fillRect(0, 0, 128, 512);
    for (let k = 0; k < 700; k++) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${r() * .06})`; g.fillRect(r() * 128, r() * 512, 1 + r() * 3, 1); }
    const ink = pale ? ['#23201d', '#8a1f1a', '#1f3550'][i % 3] : ['#d9b566', '#e9dcc0'][i % 2]; g.strokeStyle = g.fillStyle = ink; g.lineWidth = 2;
    if (i % 3 === 0) for (const b of [40, 52, 440, 470]) g.fillRect(0, b, 128, b % 8 ? 2 : 4); else if (i % 3 === 1) g.strokeRect(14, 24, 100, 90);
    g.translate(64, 256); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `${i % 2 ? 'italic ' : ''}${i % 4 ? 500 : 700} ${pale ? 40 : 44}px "Cormorant Garamond", Georgia, serif`; g.fillText(TITLES[i], 10, 2, 330);
    g.restore(); const e = g.createLinearGradient(x, 0, x + 128, 0); e.addColorStop(0, 'rgba(0,0,0,.35)'); e.addColorStop(.18, 'rgba(0,0,0,0)'); e.addColorStop(.82, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = e; g.fillRect(x, y, 128, 512);
  }
});
const paperTex = () => drawing('paper', 64, 64, (g) => { const r = rng(5); for (let y = 0; y < 64; y++) { const t = 205 + r() * 40; g.fillStyle = `rgb(${t},${t - 8},${t - 28})`; g.fillRect(0, y, 64, 1); } });
// list: { x, y, z, w, h, d, tilt, k } with x, y at the lower left of the spine; spines face +z
export function books(list, parent) {
  const S = 5, p = [[], []], n = [[], []], u = [[], []];
  const q = new THREE.Quaternion(), e = new THREE.Euler(), a = new V3();
  for (const b of list) {
    const i = b.k % 32, u0 = (i % 16) / 16, v1 = 1 - (i >> 4) / 2, v0 = v1 - .5, c = Math.min(.006, b.w * .22), T = .0022; q.setFromEuler(e.set(b.rx || 0, b.ry || 0, b.tilt || 0));
    const vert = (s, P, N, U) => { a.set(...P).applyQuaternion(q); p[s].push(a.x + b.x, a.y + b.y, a.z + b.z); a.set(...N).applyQuaternion(q); n[s].push(a.x, a.y, a.z); u[s].push(...U); };
    const quad = (s, A, N, U) => { for (const k of [0, 1, 2, 0, 2, 3]) vert(s, A[k], Array.isArray(N[0]) ? N[k] : N, U[k]); };
    const arc = t => [t * b.w, c * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))], N = t => { const s = (2 * t - 1) * .75; return [s, 0, Math.sqrt(1 - s * s)]; };
    for (let k = 0; k < S; k++) { const [x0, z0] = arc(k / S), [x1, z1] = arc((k + 1) / S), n0 = N(k / S), n1 = N((k + 1) / S), U = t => u0 + (.004 + t * .992) / 16; quad(0, [[x0, 0, z0], [x1, 0, z1], [x1, b.h, z1], [x0, b.h, z0]], [n0, n1, n1, n0], [[U(k / S), v0], [U((k + 1) / S), v0], [U((k + 1) / S), v1], [U(k / S), v1]]); }
    const s0 = u0 + .3 / 16, s1 = u0 + .7 / 16, side = [[s0, v0 + .02], [s1, v0 + .02], [s1, v0 + .05], [s0, v0 + .05]], D = -b.d;
    quad(0, [[0, 0, D], [0, 0, 0], [0, b.h, 0], [0, b.h, D]], [-1, 0, 0], side); quad(0, [[b.w, 0, 0], [b.w, 0, D], [b.w, b.h, D], [b.w, b.h, 0]], [1, 0, 0], side);
    for (const x of [0, b.w - T]) quad(0, [[x, b.h, 0], [x + T, b.h, 0], [x + T, b.h, D], [x, b.h, D]], [0, 1, 0], side);
    const hh = b.h - .004, m = b.d * 40, W = [[0, 0], [0, b.w * 30], [m, b.w * 30], [m, 0]];
    quad(1, [[T, hh, 0], [b.w - T, hh, 0], [b.w - T, hh, D + .003], [T, hh, D + .003]], [0, 1, 0], W.map(v => [v[0], v[1]]));
    quad(1, [[b.w - T, 0, D + .003], [T, 0, D + .003], [T, hh, D + .003], [b.w - T, hh, D + .003]], [0, 0, -1], W.map(v => [v[0], v[1]]));
  }
  [surface('linen', '#ffffff', { map: spines(), rough: .85, ns: .3 }), plain('#ffffff', { map: paperTex(), roughness: .95 })].forEach((mat, s) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p[s], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n[s], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u[s], 2)); put(g, mat, 0, 0, 0, parent);
  });
}
const pile = (list, x, y, z, parent) => { let h = y; books(list.map(([w, d, t, ry, k]) => { const b = { x: x - d / 2, y: h, z: z - w / 2, w: t, h: w, d, k, rx: 0 }; h += t; return lay(b, ry); }), parent); return h; };
// a book lying flat: spine towards +x
const lay = (b, ry) => { // the spine quad runs up +y and thickness along +x; turn it onto its side
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), Math.PI / 2)), e = new THREE.Euler().setFromQuaternion(q);
  const c = new V3(b.w / 2, b.h / 2, -b.d / 2).applyQuaternion(q);
  return { ...b, rx: e.x, ry: e.y, tilt: e.z, x: b.x + b.d / 2 - c.x, y: b.y + b.w / 2 - c.y, z: b.z + b.h / 2 - c.z };
};

// ---------- living room ----------
export function sofa(o = {}) {
  const g = new THREE.Group(), w = o.w || 2.1, d = .92;
  const m = model('sofa.three-seat', { fit: [w + .04, .92, d + .02], turn: 180 });
  if (m) g.add(m); else rbox(w, .47, d, .05, M.leather('#6b4a33'), 0, 0, 0, g);
  // a wool blanket over one arm
  const n = noise2(8), wool = M.wool(o.throw || '#b9a27c', { side: THREE.DoubleSide });
  sheet(26, 40, (u, v) => { const t = v - .5, a = Math.min(1, Math.abs(t) * 3.2), side = Math.sign(t) || 1, drop = Math.max(0, Math.abs(t) - .16) * 1.0; return [w / 2 - .11 + side * (.135 * Math.sin(a * Math.PI / 2) + drop * .05) + n(u * 5, v * 6) * .008, .635 - .06 * (1 - Math.cos(a * Math.PI / 2)) - drop + n(u * 7, v * 4) * .006, .12 + (u - .5) * .42 + n(v * 4, u * 3) * .02]; }, wool, g, .42, 1);
  return out(g, [B(-w / 2, 0, -d / 2, w / 2, .47, d / 2), B(-w / 2, 0, -d / 2, w / 2, .82, -d / 2 + .32)], { hide: [B(-w / 2 + .1, 0, -d / 2 + .1, w / 2 - .1, .12, d / 2 - .05)] });
}

export function armchair(o = {}) {
  const g = new THREE.Group(), m = model('chair.arm-classic', { fit: [.82, .98, .8], turn: 180 });
  if (m) g.add(m); else rbox(.76, .5, .8, .05, M.fabric('#cfc6b4'), 0, 0, 0, g);
  return out(g, [B(-.41, 0, -.4, .41, .5, .4), B(-.41, 0, -.42, .41, .9, -.22)]);
}

export function coffeeTable(o = {}) {
  const g = new THREE.Group(), w = o.w || 1.05, d = o.d || .55;
  const m = model('table.coffee-rect', { fit: [w, .43, d] });
  if (m) { // the model is long the other way
    m.removeFromParent(); const k = model('table.coffee-rect', { fit: [d, .43, w] }); k.rotation.y = Math.PI / 2; g.add(k);
  } else rbox(w, .05, d, .015, M.wood(), 0, .38, 0, g);
  pile([[.27, .2, .026, .12, 8], [.25, .18, .022, .3, 2], [.21, .14, .018, .05, 11]], -.27, .43, -.05, g);
  const dish = M.ceramic('#d8d2c4'); turned([[0, .006], [.03, .004], [.034, 0], [.04, .004], [.07, .03], [.068, .033], [.036, .011], [0, .01]], dish, .02, .43, -.13, g, 32);
  const tag = {};
  // the glass of water that wants to be pushed off
  const glass = new THREE.Group(); glass.position.set(.3, .43, .08); glass.userData.dynamic = true; g.add(glass);
  lathe([[0, 0], [.028, 0], [.031, .004], [.034, .11], [.0325, .111], [.029, .012], [0, .01]], M.glass(.3), 0, 0, 0, glass).castShadow = false;
  lathe([[0, .0105], [.0285, .0125], [.0315, .08], [.031, .0805], [0, .08]], plain('#cfe3e6', { transparent: true, opacity: .32, roughness: .02, envMapIntensity: 2 }), 0, 0, 0, glass, 24).castShadow = false;
  tag.glass = glass;
  return out(g, [B(-w / 2, 0, -d / 2, w / 2, .43, d / 2)], { hide: [B(-w / 2 + .05, 0, -d / 2 + .05, w / 2 - .05, .1, d / 2 - .05)], tag });
}

export function bookcase(o = {}) {
  const g = new THREE.Group(), w = o.w || 2.2, h = o.h || 2.4, d = .34, wood = M.paint(o.color || '#e3dccd');
  const shelves = 6, r = rng(o.seed || 21), base = .62, bays = Math.max(1, Math.round(w / .9)), bw = (w - .04) / bays;
  box(w, .1, d - .03, wood, 0, 0, -.015, g);
  for (let i = 0; i <= bays; i++) box(.035, h - .14, d, wood, -w / 2 + .02 + i * bw, .1, 0, g);
  box(w, h, .015, wood, 0, 0, -d / 2 + .008, g);
  // cupboards below, open shelves above, a cornice on top
  for (let i = 0; i < bays; i++) for (const s of [0, 1]) {
    const lw = (bw - .045) / 2, x = -w / 2 + .043 + i * bw + s * (lw + .002);
    const p = panelled(lw - .004, base - .14, .022, wood, [[.055, base - .14 - .055]], { stile: .055, faces: [1], parent: g, depth: .007 }); p.position.set(x, .11, d / 2 - .012);
    turned([[0, 0], [.006, 0], [.005, .012], [.012, .02], [.009, .027], [0, .029]], M.brass(), x + (s ? .03 : lw - .034), .36, d / 2, g, 14).rotation.x = Math.PI / 2;
  }
  box(w + .02, .03, d + .015, wood, 0, base - .02, .004, g);
  const top = curve([[0, 0], [.012, .0], [.014, .02], [.04, .035], [.045, .06], [.06, .07], [.06, .085]], 14); // out, up
  for (const s of [0]) { const sh = new THREE.Shape([[-.0, 0], ...top.map(p => [p[0], p[1]]), [0, .085]].map(p => new THREE.Vector2(...p))); const cg = new THREE.ExtrudeGeometry(sh, { depth: w + .1, bevelEnabled: false }); cg.translate(0, 0, -(w + .1) / 2); cg.rotateY(-Math.PI / 2); put(metric(cg), wood, 0, h - .085, d / 2, g); }
  box(w, .04, d, wood, 0, h - .04, 0, g);
  const list = [], rows = shelves - 1, gap = (h - .09 - base - .01) / rows, z = d / 2 - .045;
  for (let i = 0; i < rows; i++) {
    const y0 = base + .01 + i * gap; if (i) box(w - .06, .022, d - .02, wood, 0, y0 - .022, -.005, g);
    for (let b = 0; b < bays; b++) {
      let x = -w / 2 + .045 + b * bw; const end = -w / 2 + .005 + (b + 1) * bw, run = r();
      if (run < .13) { // an object instead of books
        const cx = (x + end) / 2; const v = model(run < .07 ? 'decor.vase-brass' : 'decor.vase-ceramic', { fit: [null, gap * .72, null] }); if (v) at(v, cx, y0, -.02, g, i); x += .02;
        while (x < cx - .16) { const bwid = .018 + r() * .03; list.push({ x, y: y0, z: z - r() * .02, w: bwid, h: Math.min(gap - .05, .19 + r() * .12), d: .13 + r() * .06, k: (r() * 32) | 0 }); x += bwid + .001; }
        continue;
      }
      const setK = (r() * 32) | 0, stop = r() < .45 ? end - .08 - r() * .25 : end;
      while (x < stop - .05) {
        const set = r() < .25, k = (r() * 32) | 0, hh = Math.min(gap - .045, .175 + r() * .15), ww = .014 + r() * .034, dd = .12 + r() * .08, zz = z - r() * .025;
        for (let c = set ? 3 + ((r() * 3) | 0) : 1; c > 0 && x < stop - .05; c--) { list.push({ x, y: y0, z: set ? zz : z - r() * .025, w: ww, h: hh, d: dd, k }); x += ww + .0012; }
      }
      if (stop < end) { const bh = Math.min(gap - .06, .2 + r() * .06), a = .2 + r() * .1, ww = .024; list.push({ x: x + bh * Math.sin(a), y: y0, z, w: ww, h: bh, d: .15, k: setK, tilt: a }); }
    }
  }
  books(list, g);
  return out(g, [B(-w / 2, 0, -d / 2, w / 2, h, d / 2)]);
}

export function fireplace(o = {}) {
  const g = new THREE.Group(), marble = M.marble('#f3f1ed'), w = 1.4, h = 1.08, soot = plain('#0d0c0b', { roughness: .95 });
  // a Louis XV shelf with a curved front edge
  const sh = new THREE.Shape(); const W = w / 2 + .03, D = .25, by = -.2; sh.moveTo(-W, by); sh.lineTo(W, by); sh.lineTo(W, D - .09); sh.bezierCurveTo(W - .02, D - .02, W - .12, D - .05, W - .2, D - .06); sh.bezierCurveTo(.35, D - .07, .3, D, 0, D); sh.bezierCurveTo(-.3, D, -.35, D - .07, -W + .2, D - .06); sh.bezierCurveTo(-W + .12, D - .05, -W + .02, D - .02, -W, D - .09); sh.lineTo(-W, by);
  const top = new THREE.ExtrudeGeometry(sh, { depth: .028, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 4, curveSegments: 20 }); top.rotateX(Math.PI / 2); put(metric(top), marble, 0, h - .012, 0, g);
  for (const s of [-1, 1]) {
    box(.24, h - .06, .3, marble, s * (w / 2 - .12), 0, -.02, g);
    const pn = put(frameGeo(.15, .5, [[0, 0], [.004, .006], [.012, .008], [.018, .002], [.022, 0]]), marble, s * (w / 2 - .12), .42, .1305, g); pn.receiveShadow = true;
    rbox(.25, .1, .31, .012, marble, s * (w / 2 - .12), 0, -.015, g);
    const scroll = new THREE.Shape(curve([[0, 0], [.075, .0], [.095, -.05], [.06, -.1], [.035, -.16], [.045, -.22], [.02, -.26], [0, -.26]], 26).map(p => new THREE.Vector2(...p)));
    const sg = new THREE.ExtrudeGeometry(scroll, { depth: .13, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2, curveSegments: 12 }); sg.translate(0, 0, -.065); sg.rotateY(-Math.PI / 2); put(metric(sg), marble, s * (w / 2 - .12), h - .06, .125, g);
  }
  // the frieze, with an arched opening and a carved shell
  const fw = w - .48, fr = new THREE.Shape(); fr.moveTo(-fw / 2, h - .05); fr.lineTo(fw / 2, h - .05); fr.lineTo(fw / 2, h - .34); fr.bezierCurveTo(fw / 2 - .06, h - .24, fw / 4, h - .2, 0, h - .22); fr.bezierCurveTo(-fw / 4, h - .2, -fw / 2 + .06, h - .24, -fw / 2, h - .34); fr.lineTo(-fw / 2, h - .05);
  put(metric(new THREE.ExtrudeGeometry(fr, { depth: .2, bevelEnabled: true, bevelSize: .008, bevelThickness: .01, bevelSegments: 3, curveSegments: 20 })), marble, 0, 0, -.1, g);
  for (let i = -4; i <= 4; i++) { const a = i * .3, L = .085 - Math.abs(i) * .004, l = put(metric(new THREE.SphereGeometry(1, 12, 8)), marble, Math.sin(a) * L * .55, h - .17 + Math.cos(a) * L * .55 - .03, .113, g); l.scale.set(.011, L * .56, .016); l.rotation.z = -a; }
  // iron back, grate and logs
  const ow = w - .48; box(ow, h - .2, .02, surface('lacquer', '#1c1a19', { rough: 1.3, ns: 1.5, scale: 3 }), 0, 0, -.19, g);
  for (const s of [-1, 1]) box(.012, h - .2, .3, soot, s * (ow / 2 - .006), 0, -.04, g);
  box(ow, .01, .3, soot, 0, h - .24, -.05, g);
  for (const x of [-.2, 0, .2]) { tube([[x, .02, .08], [x, .09, .06], [x, .1, -.14]], .009, M.iron(), g, 12, 6); cyl(.008, .008, .1, M.iron(), x, 0, -.12, g, 6); }
  const log = surface('bark', '#8a7f74', { scale: 2.5 }), cut = surface('oak', '#d9b98c');
  for (const [x, y, z, L, R, a, b] of [[-.02, .15, -.02, .5, .05, .1, 0], [.03, .145, -.12, .46, .045, -.12, 0], [0, .235, -.07, .44, .046, .3, .06]]) { const l = cyl(R, R * .93, L, [log, cut, cut], x, y - L / 2, z, g, 18); l.rotation.set(0, a, Math.PI / 2 + b); }
  rbox(w + .1, .04, .5, .01, marble, 0, 0, .04, g);           // hearth
  const fen = M.brass(); for (const y of [.07, .15]) tube([[-ow / 2, y, .17], [-ow / 2 + .02, y, .24], [0, y, .27], [ow / 2 - .02, y, .24], [ow / 2, y, .17]], .006, fen, g, 24, 8);
  for (let i = 0; i <= 14; i++) { const t = i / 14 * 2 - 1; cyl(.003, .003, .1, fen, t * (ow / 2 - .01), .06, .27 - .07 * t * t * t * t, g, 6); }
  for (const s of [-1, 1]) {
    turned([[0, 0], [.045, 0], [.044, .012], [.02, .03], [.012, .06], [.018, .09], [.01, .12], [.012, .17], [.022, .19], [.024, .205], [.012, .207], [0, .206]], M.brass(), s * .5, h, .05, g, 24);
    turned([[0, 0], [.0105, 0], [.0105, .15], [.011, .165], [.006, .17], [0, .168]], plain('#f2ead6', { roughness: .45 }), s * .5, h + .2, .05, g, 16); cyl(.0008, .0008, .012, soot, s * .5, h + .367, .05, g, 5);
  }
  const clock = model('decor.vase-ceramic', { fit: [null, .3, null] }); if (clock) at(clock, -.24, h, .04, g);
  // gilded overmantel mirror
  const mw = 1.25, mh = 1.45, my = h + .03, gilt = M.gilt(), F = curve([[0, 0], [0, .03], [.02, .05], [.035, .042], [.05, .05], [.065, .034], [.075, .02], [.082, .022], [.09, .008]], 24), tag = {};
  put(frameGeo(mw, mh, F), gilt, 0, my + mh / 2, -.19, g); put(metric(new THREE.PlaneGeometry(mw - .17, mh - .17)), M.mirror(), 0, my + mh / 2, -.181, g, false);
  for (let i = 0; i < 64; i++) { const per = 2 * (mw + mh) - .56, t = i / 64 * per, a = mw - .14, b = mh - .14; let x, y; if (t < a) { x = t - a / 2; y = b / 2; } else if (t < a + b) { x = a / 2; y = b / 2 - (t - a); } else if (t < 2 * a + b) { x = a / 2 - (t - a - b); y = -b / 2; } else { x = -a / 2; y = -b / 2 + (t - 2 * a - b); } put(new THREE.SphereGeometry(.0075, 8, 6), gilt, x, my + mh / 2 + y, -.158, g); }
  // the crest: a shell between two leaf scrolls
  for (let i = -5; i <= 5; i++) { const a = i * .27, L = .12 - Math.abs(i) * .005, l = put(metric(new THREE.SphereGeometry(1, 10, 8)), gilt, Math.sin(a) * L * .5, my + mh + Math.cos(a) * L * .5 - .02, -.155, g); l.scale.set(.014, L * .52, .018); l.rotation.z = -a; }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const p = []; for (let k = 0; k <= 12; k++) { const t = k / 12, a = t * 4.4, R = (.055 - i * .01) * (1 - t * .72); p.push([s * (.12 + i * .09 + .03 - Math.cos(a) * R), my + mh + .012 + Math.sin(a) * R * .8, -.16]); } tube(p, .009 - i * .0015, gilt, g, 26, 7); }
  tag.overmantel = { w: mw - .17, h: mh - .17, pos: new V3(0, my + mh / 2, -.18) };
  return out(g, [B(-w / 2, 0, -.22, w / 2, h, .25)], { tag });
}

export function roundTable(o = {}) {
  const g = new THREE.Group(), wood = M.darkWood(), r = o.r || .55;
  lathe([[0, .76], [r - .012, .76], [r, .752], [r, .735], [r - .02, .724], [0, .724]], wood, 0, 0, 0, g, 56);
  turned([[0, 0], [.22, 0], [.22, .03], [.09, .06], [.04, .12], [.05, .3], [.035, .5], [.06, .66], [.13, .725]], wood, 0, 0, 0, g);
  const v = model('decor.vase-ceramic', { fit: [null, .26, null] }); if (v) at(v, 0, .76, 0, g);
  return out(g, [B(-r, .7, -r, r, .76, r), B(-.12, 0, -.12, .12, .72, .12)]);
}

export function chair(o = {}) {
  const g = new THREE.Group(), m = model('chair.dining', { fit: [.45, .97, .56], turn: 180 });
  if (m) g.add(m); else rbox(.44, .49, .44, .02, M.leather('#4a3022'), 0, 0, 0, g);
  return out(g, [B(-.22, 0, -.22, .22, .49, .22)], { hide: [B(-.2, 0, -.2, .2, .44, .2)] });
}

export function catTree(o = {}) {
  const g = new THREE.Group(), plush = M.wool('#cfc4b1'), rope = plain('#c2a273', { roughness: .95 });
  const pad = (w, d, x, y, z) => rbox(w, .05, d, .022, plush, x, y, z, g);
  rbox(.6, .06, .6, .025, plush, 0, 0, 0, g);
  for (const [x, z, y0, h] of [[-.18, -.18, .06, 1.24], [.18, .16, .06, .8]]) { // posts wound with sisal rope
    cyl(.047, .047, h, rope, x, y0, z, g, 16);
    const turns = Math.floor(h / .0105), p = []; for (let i = 0; i <= turns * 6; i++) { const a = i / 6 * TAU; p.push(new V3(x + Math.cos(a) * .05, y0 + .004 + i / (turns * 6) * (h - .008), z + Math.sin(a) * .05)); }
    const c = new THREE.CatmullRomCurve3(p); put(new THREE.TubeGeometry(c, turns * 8, .0052, 3), rope, 0, 0, 0, g);
  }
  pad(.5, .44, .05, .42, .05); pad(.42, .42, .12, .86, .14);
  turned([[0, 0], [.2, 0], [.235, .015], [.245, .06], [.235, .1], [.2, .105], [.175, .08], [.165, .05], [.1, .045], [0, .045]], plush, -.18, 1.3, -.18, g, 40);
  tube([[.32, .87, .05], [.322, .8, .052], [.318, .71, .05]], .0016, plain('#8a7a63'), g, 8, 5);
  const ball = put(new THREE.IcosahedronGeometry(.028, 3), M.wool('#b23b2c'), .32, .69, .05, g); ball.receiveShadow = true;
  return out(g, [B(-.3, 0, -.3, .3, .06, .3), B(-.2, .4, -.17, .3, .47, .27), B(-.09, .84, -.07, .33, .91, .35), B(-.4, 1.3, -.4, .04, 1.35, .04), B(-.235, .06, -.235, -.125, 1.3, -.125), B(.125, .06, .105, .235, .86, .215)]);
}

// A kentia palm: arching fronds, each with rows of narrow leaflets.
const PALM = ['#3f6431', '#2f5429', '#4d7038'];
export function palm(H, parent, seed = 1, n = 11) {
  const r = rng(seed * 31 + 7), p = [[], [], []], u = [[], [], []], c = new V3(), t = new V3(), s = new V3(), d = new V3(), e = new V3();
  const stem = plain('#5d7440', { roughness: .6 });
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r() * .5, L = H * (.72 + r() * .3), lean = .22 + (i / n) * .75 + r() * .12, dir = new V3(Math.cos(a), 0, Math.sin(a)), k = i % 3;
    const pt = q => [dir.x * L * (.04 + .95 * q * Math.sin(lean) * (.45 + .55 * q)), L * q * (1 - .42 * q * q * Math.sin(lean) * 1.25), dir.z * L * (.04 + .95 * q * Math.sin(lean) * (.45 + .55 * q))];
    const pts = [0, .2, .4, .6, .8, 1].map(pt); tube(pts, .0075, stem, parent, 16, 5);
    const cv = new THREE.CatmullRomCurve3(pts.map(q => new V3(...q)));
    for (let j = 0; j < 46; j++) {
      const q = .3 + .69 * j / 45; cv.getPoint(q, c); cv.getTangent(q, t); s.crossVectors(t, new V3(0, 1, 0)).normalize(); const sd = j % 2 ? 1 : -1, len = H * .27 * Math.sin(Math.PI * (.18 + .78 * (q - .3) / .7)) * (.9 + r() * .2), wid = .0165 * (.8 + r() * .4);
      d.copy(s).multiplyScalar(sd).addScaledVector(t, .75).normalize(); let prev = null; e.crossVectors(d, new V3(0, 1, 0)).normalize().addScaledVector(new V3(0, 1, 0), .35 * sd).normalize();
      for (let m = 0; m <= 3; m++) {
        const v = m / 3, w = wid * Math.sin(Math.PI * Math.min(.97, .16 + v * .84)), o = c.clone().addScaledVector(d, len * v); o.y -= len * (.1 * v + .5 * v * v) * (.8 + r() * .15);
        const row = [o.clone().addScaledVector(e, w), o.clone().addScaledVector(e, -w)];
        if (prev) for (const x of [prev[0], prev[1], row[1], prev[0], row[1], row[0]]) { p[k].push(x.x, x.y, x.z); u[k].push(0, 0); }
        prev = row;
      }
    }
  }
  p.forEach((q, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u[k], 2)); g.computeVertexNormals(); put(g, plain(PALM[k], { roughness: .42, side: THREE.DoubleSide }), 0, 0, 0, parent); });
}
export function plant(o = {}) {
  const g = new THREE.Group(), ph = o.potH || .35, pr = o.potR || .2, H = o.h || 1.1, col = [B(-pr, 0, -pr, pr, ph, pr)], ex = { hide: [B(-pr - .25, 0, -pr - .25, pr + .25, .5, pr + .25)] };
  const name = H < .45 ? 'plant.table' : H < 1 ? 'plant.floor-02' : H < 1.4 ? 'plant.floor-tall' : null;
  if (name === 'plant.floor-02') col[0] = B(-.21, 0, -.21, .21, ph, .21); // its pot is wider than the one asked for
  if (name) { const m = model(name, { fit: [null, H + ph * .4, null], turn: (o.seed || 0) * 77 }); if (m) { g.add(m); return out(g, col, ex); } }
  const pot = o.pot ? M.ceramic(o.pot) : surface('stone', '#b5653f', { rough: 1 });
  turned([[0, 0], [pr * .74, 0], [pr * .78, .012], [pr * .86, ph * .4], [pr, ph * .86], [pr * 1.05, ph * .9], [pr * 1.07, ph], [pr * .98, ph + .004], [pr * .93, ph - .03]], pot, 0, 0, 0, g, 40);
  put(new THREE.CircleGeometry(pr * .95, 28).rotateX(-Math.PI / 2), surface('asphalt', '#5a4636', { scale: 4 }), 0, ph - .035, 0, g);
  const top = new THREE.Group(); top.position.y = ph - .04; g.add(top); palm(H * .95, top, o.seed || 9, o.leaves ? Math.min(13, o.leaves) : 11);
  return out(g, col, ex);
}

const shade = (o = {}) => plain(o.color || '#efe2c6', { side: THREE.DoubleSide, roughness: .95, emissive: '#ffb866', emissiveIntensity: o.on ? 1.4 : 0 });
export function floorLamp(o = {}) {
  const g = new THREE.Group(), brass = M.brass();
  turned([[0, 0], [.15, 0], [.155, .008], [.14, .02], [.04, .032], [.018, .05], [.012, .08]], brass, 0, 0, 0, g, 40);
  cyl(.0095, .0095, 1.45, brass, 0, .04, 0, g, 14);
  turned([[0, 0], [.013, 0], [.018, .012], [.013, .024], [0, .024]], brass, 0, .78, 0, g, 16);
  const sh = M.fabric('#efe3ca', { side: THREE.DoubleSide, emissive: '#ffb866', emissiveIntensity: o.on ? .9 : 0 });
  lathe([[.21, 0], [.12, .27]], sh, 0, 1.44, 0, g, 48);
  for (const [r, y] of [[.21, 1.44], [.12, 1.71]]) { const t = put(new THREE.TorusGeometry(r, .0032, 6, 48), M.fabric('#cbb994'), 0, y, 0, g); t.rotation.x = Math.PI / 2; }
  return out(g, [B(-.08, 0, -.08, .08, 1.5, .08)]);
}

export function radiator(o = {}) { // cast iron, with rounded columns
  const g = new THREE.Group(), w = o.w || 1, h = o.h || .62, m = M.paint(o.color || '#ddd6c8', { rough: .9 }), n = Math.round(w / .058), s = w / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + s * (i + .5);
    for (const z of [-.042, 0, .042]) cyl(.0135, .0135, h - .16, m, x, .12, z, g, 10);
    for (const y of [.085, h - .075]) rbox(s * .86, .07, .125, .024, m, x, y, 0, g);
  }
  for (const a of [-1, 1]) { const x = a * (w / 2 - s / 2); turned([[0, 0], [.022, 0], [.016, .03], [.02, .1]], m, x, 0, .035, g, 12); turned([[0, 0], [.022, 0], [.016, .03], [.02, .1]], m, x, 0, -.035, g, 12); }
  tube([[w / 2 - .01, .11, 0], [w / 2 + .05, .11, 0], [w / 2 + .055, .08, 0], [w / 2 + .055, 0, 0]], .009, m, g, 16, 8);
  turned([[0, 0], [.02, 0], [.022, .015], [.018, .05], [0, .052]], M.brass(), w / 2 + .055, .11, 0, g, 18);
  return out(g, [B(-w / 2, 0, -.08, w / 2, h, .08)]);
}

export function recordCabinet(o = {}) {
  const g = new THREE.Group(), w = o.w || 1.3, d = .42, h = .7;
  const m = model('cabinet.wood-modern', { fit: [w, h, d], turn: 180 }); if (m) g.add(m); else rbox(w, h, d, .015, M.darkWood(), 0, 0, 0, g);
  // turntable
  const x = -.28; rbox(.44, .07, .34, .008, M.darkWood(), x + .03, h + .015, 0, g); corners(.18, .13, (a, b) => cyl(.018, .02, .016, plain('#111', { roughness: .8 }), x + .03 + a, h, b, g, 16));
  box(.425, .003, .325, M.steel(), x + .03, h + .085, 0, g);
  cyl(.15, .15, .014, M.steel(), x, h + .088, 0, g, 56);
  const vinyl = drawing('vinyl', 512, 512, (c) => { c.fillStyle = '#808080'; c.fillRect(0, 0, 512, 512); for (let r = 80; r < 252; r += 1.5) { const t = 90 + ((r * 7919) % 70); c.strokeStyle = `rgb(${t},${t},${t})`; c.lineWidth = 1; c.beginPath(); c.arc(256, 256, r, 0, 7); c.stroke(); } }, false);
  put(new THREE.CircleGeometry(.148, 64).rotateX(-Math.PI / 2), plain('#0a0a0b', { roughness: .55, roughnessMap: vinyl }), x, h + .104, 0, g);
  const label = drawing('label', 256, 256, (c) => { c.fillStyle = '#b8452f'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#f1e3c4'; c.textAlign = 'center'; c.font = '600 34px Georgia'; c.fillText('MINUIT', 128, 78); c.font = 'italic 20px Georgia'; c.fillText('Face A · 33 tours', 128, 196); c.beginPath(); c.arc(128, 128, 8, 0, 7); c.fillStyle = '#111'; c.fill(); });
  put(new THREE.CircleGeometry(.05, 40).rotateX(-Math.PI / 2), plain('#ffffff', { map: label, roughness: .6 }), x, h + .1048, 0, g); cyl(.0032, .0032, .014, M.chrome(), x, h + .104, 0, g, 10);
  turned([[0, 0], [.026, 0], [.026, .025], [.02, .03], [0, .03]], M.steel(), x + .2, h + .088, -.11, g, 24);
  tube([[x + .2, h + .128, -.11], [x + .2, h + .13, -.02], [x + .185, h + .126, .08], [x + .15, h + .117, .125]], .0045, M.chrome(), g, 24, 8); rbox(.018, .012, .034, .003, plain('#141414', { roughness: .4 }), x + .143, h + .106, .13, g).rotation.y = -.55;
  cyl(.017, .017, .03, M.steel(), x + .2, h + .115, -.15, g, 18).rotation.x = Math.PI / 2;
  // sleeves standing in a wooden crate
  const bx = .36; rbox(.4, .015, .34, .003, M.wood('#c79a68'), bx, h, 0, g); for (const s of [-1, 1]) { rbox(.4, .2, .012, .003, M.wood('#c79a68'), bx, h, s * .17, g); rbox(.012, .2, .34, .003, M.wood('#c79a68'), bx + s * .2, h, 0, g); }
  const r = rng(17), C = [['#c4502e', '#f0dfc0', 0], ['#1f4a66', '#e2b04a', 1], ['#d9b64f', '#26211d', 2], ['#171717', '#c9c2b4', 0], ['#5e3a63', '#e7c9a3', 1], ['#e8e0d0', '#2f5a46', 2]];
  for (let i = 0; i < 22; i++) {
    const c = C[(r() * 6) | 0], k = C.indexOf(c), t = drawing('sleeve' + k, 256, 256, (q) => { q.fillStyle = c[0]; q.fillRect(0, 0, 256, 256); q.fillStyle = c[1]; if (c[2] === 0) { q.beginPath(); q.arc(128, 150, 66, 0, 7); q.fill(); } else if (c[2] === 1) for (let a = 0; a < 6; a++) q.fillRect(30 + a * 34, 90 + a * 14, 20, 140 - a * 20); else { q.beginPath(); q.moveTo(20, 236); q.lineTo(128, 80); q.lineTo(236, 236); q.fill(); } q.font = '700 30px Georgia'; q.fillText(['NOCTURNE', 'LES QUAIS', 'ORAGE', 'SOLO', 'RUE BLEUE', 'MATIN'][k], 20, 46); });
    const s = put(new THREE.BoxGeometry(.3, .3, .0036), plain('#ffffff', { map: t, roughness: .55 }), bx, h + .163 + r() * .004, .135 - i * .0118, g); s.rotation.x = -.1 - r() * .08;
  }
  return out(g, [B(-w / 2, 0, -d / 2, w / 2, h, d / 2)]);
}

export function guitar(o = {}) {
  const g = new THREE.Group(), side = M.darkWood('#d8a070'), dark = M.darkWood('#6b5a50'), G = new THREE.Group(); G.position.set(0, .1, 0); G.rotation.x = -.16; g.add(G);
  const pts = curve([[0, 0], [.13, .012], [.19, .1], [.165, .2], [.122, .265], [.135, .34], [.142, .42], [.1, .475], [0, .488]], 40), all = [...pts, ...pts.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(p => new THREE.Vector2(...p)), S = new THREE.Shape(all);
  const b = new THREE.ExtrudeGeometry(S, { depth: .092, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 2 }); put(metric(b, { grain: false }), side, 0, 0, 0, G);
  const hole = new THREE.Path(); hole.absarc(0, .31, .046, 0, TAU); const T = new THREE.Shape(all); T.holes.push(hole); const tg = new THREE.ShapeGeometry(T, 24); metric(tg); const uv = tg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
  put(tg, M.wood('#e8b877'), 0, 0, .0965, G); put(new THREE.CircleGeometry(.05, 32), plain('#120c08'), 0, .31, .0958, G);
  for (const [r, c] of [[.052, '#2a1a10'], [.058, '#d8c39a'], [.063, '#2a1a10']]) put(new THREE.RingGeometry(r, r + .004, 48), plain(c), 0, .31, .0968, G, false);
  rbox(.17, .028, .009, .003, dark, 0, .115, .1, G); box(.075, .004, .012, plain('#efe8d8'), 0, .13, .101, G);
  box(.052, .47, .02, M.wood('#a9763f'), 0, .44, .084, G); box(.054, .56, .006, dark, 0, .355, .107, G);
  for (let i = 0; i < 17; i++) box(.054, .0014, .0018, M.steel(), 0, .355 + .56 * (1 - Math.pow(.944, 17 - i)) / .63, .1115, G);
  const hd = rbox(.072, .17, .016, .004, dark, 0, .905, .088, G); hd.rotation.x = -.14;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { cyl(.0035, .0035, .03, M.steel(), s * .02, .925 + i * .042, .085, G, 8).rotation.x = Math.PI / 2; const k = rbox(.018, .011, .008, .003, plain('#efe6d0', { roughness: .3 }), s * .051, .932 + i * .042, .078, G); k.position.z -= i * .004; }
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * .0078; tube([[x * 1.3, .125, .1105], [x, .905, .116]], .0005 + (5 - i) * .00012, M.steel(), G, 1, 4); }
  for (const s of [-1, 1]) { tube([[0, .5, -.1], [s * .1, .22, -.04], [s * .16, 0, -.1]], .007, M.iron(), g, 14, 7); tube([[s * .08, .28, -.055], [s * .1, .1, .02], [s * .1, .085, .13], [s * .1, .12, .14]], .007, M.iron(), g, 16, 7); }
  return out(g, [B(-.2, 0, -.15, .2, 1.1, .2)]);
}

// A knotted rug: borders, a medallion and small flowers, worn a little, with fringes at the ends.
export function rug(o = {}) {
  const w = o.w || 2.6, d = o.d || 1.8, a = o.a || '#7b2e2a', b = o.b || '#d9c39a', key = ['rug', a, b, w, d].join();
  const map = drawing(key, w > d ? 1536 : Math.round(1536 * w / d), w > d ? Math.round(1536 * d / w) : 1536, (g, W, H) => {
    const r = rng(31), navy = '#24304a', rose = '#b4694e', sage = '#7c8760', cream = '#e9dcc0', u = Math.min(W, H) / 100;
    g.fillStyle = a; g.fillRect(0, 0, W, H);
    const flower = (x, y, s, c1, c2, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); for (let k = 0; k < 8; k++) { g.rotate(Math.PI / 4); g.fillStyle = k % 2 ? c1 : c2; g.beginPath(); g.ellipse(0, -s * .55, s * .24, s * .46, 0, 0, 7); g.fill(); } g.fillStyle = cream; g.beginPath(); g.arc(0, 0, s * .26, 0, 7); g.fill(); g.restore(); };
    const leaf = (x, y, s, rot, c) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * .4, -s * .5, 0, -s); g.quadraticCurveTo(-s * .4, -s * .5, 0, 0); g.fill(); g.restore(); };
    // the field: scrolling vines and flowers, mirrored in four
    const cx = W / 2, cy = H / 2, quad = f => { for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.save(); g.translate(cx, cy); g.scale(sx, sy); f(); g.restore(); } };
    const spots = []; for (let i = 0; i < 26; i++) spots.push([r() * (cx - 16 * u), r() * (cy - 16 * u), r()]);
    quad(() => { g.strokeStyle = sage; g.lineWidth = u * .45; for (let i = 0; i < 9; i++) { const [x, y, t] = spots[i]; g.beginPath(); for (let k = 0; k < 40; k++) { const q = k / 40 * 6, R = 10 * u * (1 - k / 44); g.lineTo(x + Math.cos(q + t * 6) * R, y + Math.sin(q + t * 6) * R); } g.stroke(); } spots.forEach(([x, y, t], i) => { if (i % 3) flower(x, y, u * (2.2 + t * 2), i % 2 ? b : rose, navy, t * 3); else for (let k = 0; k < 4; k++) leaf(x, y, u * 3.4, k * 1.57 + t, k % 2 ? sage : b); }); });
    // the medallion and its corners
    const med = (x, y, R) => { for (const [k, c, n] of [[1, navy, 16], [.88, b, 16], [.82, navy, 16], [.6, rose, 12], [.54, cream, 12], [.5, a, 12]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= n * 8; i++) { const q = i / (n * 8) * TAU, rr = R * k * (1 + .09 * Math.abs(Math.sin(q * n / 2))); g.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr * Math.min(1.35, Math.max(.75, H / W))); } g.fill(); } };
    med(cx, cy, 25 * u); for (let i = 0; i < 12; i++) { const q = i / 12 * TAU; flower(cx + Math.cos(q) * 17.6 * u, cy + Math.sin(q) * 17.6 * u * Math.min(1.35, Math.max(.75, H / W)), 2.4 * u, b, rose, q); } flower(cx, cy, 8 * u, b, rose); 
    for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H]]) med(x, y, 30 * u);
    // borders
    const band = (o0, o1, c) => { g.strokeStyle = c; g.lineWidth = (o1 - o0) * u; const m = (o0 + o1) / 2 * u; g.strokeRect(m, m, W - 2 * m, H - 2 * m); };
    band(0, 1.2, a); band(1.2, 3.4, b); band(3.4, 12, navy); band(12, 14, b); band(14, 14.8, a);
    const along = (len, n, f) => { const k = Math.max(2, Math.round(len / n)); for (let i = 0; i < k; i++) f((i + .5) / k * len, i); };
    for (const [L, X] of [[W, true], [H, false]]) for (const side of [0, 1]) { along(L - 8 * u, 7.6 * u, (t, i) => { const q = 4 * u + t, e = 7.7 * u, x = X ? q : side ? W - e : e, y = X ? (side ? H - e : e) : q; if (i % 2) flower(x, y, 3.4 * u, rose, b, .4); else { flower(x, y, 2.2 * u, cream, sage); leaf(x, y, 3.6 * u, X ? 1.57 : 0, sage); leaf(x, y, 3.6 * u, X ? -1.57 : 3.14, sage); } }); along(L - 4 * u, 2.2 * u, (t, i) => { const q = 2 * u + t; g.fillStyle = i % 2 ? rose : navy; for (const e of [2.3 * u, 13 * u]) { const x = X ? q : side ? W - e : e, y = X ? (side ? H - e : e) : q; g.fillRect(x - .5 * u, y - .5 * u, u, u); } }); }
    // knots and wear
    g.globalCompositeOperation = 'overlay'; for (let y = 0; y < H; y += 3) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${.04 + r() * .1})`; g.fillRect(0, y, W, 2); }
    for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * H, R = (6 + r() * 20) * u, q = g.createRadialGradient(x, y, 0, x, y, R), c = r() < .6 ? '225,205,175' : '40,25,20'; q.addColorStop(0, `rgba(${c},.16)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(120,95,70,.12)'; g.fillRect(0, 0, W, H);
  });
  const g = new THREE.Group(), n = noise2(3), geo = new THREE.PlaneGeometry(w, d, Math.ceil(w * 12), Math.ceil(d * 12)); geo.rotateX(-Math.PI / 2);
  const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), e = Math.min(w / 2 - Math.abs(x), d / 2 - Math.abs(z)); P.setY(i, e < .004 ? .003 : .0095 + Math.max(0, n(x * 3, z * 3)) * .0025); } geo.computeVertexNormals();
  const m = put(geo, surface('wool', '#ffffff', { map, span: [w, d], rough: 1.1, ns: .8 }), 0, 0, 0, g); m.castShadow = false;
  const fr = plain('#ddcfae', { roughness: 1 }), long = w > d, L = long ? d : w, r = rng(9);
  for (const s of [-1, 1]) for (let i = 0; i < L / .013; i++) { const q = -L / 2 + (i + .5) * .013, len = .045 + r() * .02, b1 = new THREE.BoxGeometry(long ? len : .0045, .004, long ? .0045 : len); const e = s * ((long ? w : d) / 2 + len / 2 - .003); const k = put(b1, fr, long ? e : q, .003, long ? q : e, g, false); k.rotation.y = (r() - .5) * .35; }
  return out(g, []);
}
export function picture(o = {}) {
  const g = new THREE.Group(), w = o.w || .6, h = o.h || .8, y = (o.y || 1.4) + h / 2, gold = !!o.frame || o.seed === 3;
  const F = gold ? curve([[0, 0], [0, .02], [.012, .036], [.024, .03], [.04, .034], [.055, .016], [.062, .018], [.068, .008]], 18) : [[0, 0], [0, .03], [.018, .03], [.022, .012]];
  const e = gold ? .066 : .02; put(frameGeo(w, h, F), gold ? M.gilt() : M.darkWood('#8a7a70'), 0, y, 0, g);
  const p = put(new THREE.PlaneGeometry(w - e * 2, h - e * 2), plain('#ffffff', { map: art(`art/pictures/${((o.seed || 1) - 1) % 4 + 1}.webp`, { wrap: false }), roughness: .55 }), 0, y, .01, g, false); p.receiveShadow = true;
  return out(g, []);
}

// ---------- bedroom ----------
export function bed(o = {}) {
  const g = new THREE.Group(), w = o.w || 1.6, l = o.l || 2.05, wood = M.darkWood('#e0d0c0');
  const linen = M.fabric(o.linen || '#ece7dc'), duvet = M.fabric(o.duvet || '#c3cad1', { side: THREE.DoubleSide }), knit = M.wool(o.throw || '#a8743a', { side: THREE.DoubleSide }), head = M.fabric('#8f8a7c');
  corners(w / 2 - .06, l / 2 - .06, (x, z) => turned([[0, 0], [.018, 0], [.03, .1], [0, .1]], wood, x, 0, z, g, 16));
  for (const s of [-1, 1]) rbox(.035, .2, l, .008, wood, s * (w / 2 - .018), .08, 0, g); rbox(w, .22, .035, .008, wood, 0, .08, l / 2 - .018, g); box(w - .06, .04, l - .05, wood, 0, .14, 0, g);
  // a buttoned headboard
  rbox(w + .08, 1.05, .05, .02, head, 0, 0, -l / 2 - .03, g);
  const n = 8, m = 3; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const c = w / n, p = put(new THREE.SphereGeometry(1, 16, 10), head, -w / 2 + c * (i + .5), .66 + j * .13, -l / 2 - .008, g); p.scale.set(c * .56, .076, .026); metric(p.geometry); }
  rbox(w - .05, .2, l - .07, .055, linen, 0, .19, 0, g); rbox(w - .04, .15, l - .06, .06, linen, 0, .37, 0, g); // sprung base and mattress
  cover(w - .02, l, .525, .1, linen, g, { seed: 6, puff: .006, crease: .006, z0: -.47, z1: -.1 });
  cover(w + .02, l, .545, .3, duvet, g, { seed: 4, puff: .035, crease: .02, z0: -.17, z1: .505 });
  const fold = cover(w + .02, l, .578, .24, linen, g, { seed: 12, puff: .03, crease: .012, z0: -.2, z1: -.02 }); fold.material = M.fabric(o.linen || '#ece7dc', { side: THREE.DoubleSide });
  cover(w + .045, l, .588, .36, knit, g, { seed: 9, puff: .03, crease: .02, z0: .2, z1: .43 });
  for (const s of [-1, 1]) { const p = pillow(w / 2 - .06, .2, .46, linen, s * w / 4, .5, -l / 2 + .27, g, s + 3); p.rotation.x = .28; const q = pillow(w / 2 - .1, .17, .42, M.fabric('#d9d3c6'), s * w / 4, .56, -l / 2 + .2, g, s + 7); q.rotation.x = .85; }
  const c = pillow(.42, .16, .42, M.velvet('#6d3b2c'), .1, .6, -l / 2 + .42, g, 5); c.rotation.set(1.0, .2, 0);
  return out(g, [B(-w / 2, 0, -l / 2, w / 2, .6, l / 2), B(-w / 2 - .04, 0, -l / 2 - .06, w / 2 + .04, 1.05, -l / 2 + .02)],
    { hide: [B(-w / 2 + .05, 0, -l / 2 + .1, w / 2 - .05, .08, l / 2 - .05)] });
}

export function nightstand(o = {}) {
  const g = new THREE.Group(), m = model('table.side-low', { fit: [.46, .58, .38] });
  if (m) g.add(m); else rbox(.45, .58, .38, .02, M.wood(), 0, 0, 0, g);
  // lamp
  turned([[0, 0], [.055, 0], [.06, .008], [.05, .018], [.075, .07], [.082, .12], [.05, .185], [.02, .205], [.012, .24], [0, .24]], M.ceramic('#50695a'), .08, .58, -.04, g, 40);
  cyl(.005, .005, .08, M.brass(), .08, .8, -.04, g, 10);
  lathe([[.125, 0], [.075, .15]], M.fabric('#f0e6d0', { side: THREE.DoubleSide, emissive: '#ffb866', emissiveIntensity: o.on ? 1.2 : 0 }), .08, .84, -.04, g, 40);
  if (o.books) pile([[.21, .14, .028, .2, 14], [.18, .12, .02, -.1, 21]], -.09, .58, .05, g); else cup(M.ceramic('#e9e2d2'), -.12, .58, .08, g, .9, '#8a5a30');
  return out(g, [B(-.23, 0, -.19, .23, .58, .19)]);
}

export function armoire(o = {}) {
  const g = new THREE.Group(), wood = M.darkWood('#f0dcc6'), w = 1.2, h = 2.2, d = .6;
  box(w, h - .1, d - .04, wood, 0, .1, -.02, g); rbox(w + .05, .1, d + .01, .012, wood, 0, .06, 0, g);
  const cor = curve([[0, 0], [.01, .01], [.03, .02], [.035, .05], [.06, .06], [.065, .1]], 14);
  for (const [len, rot, x, z] of [[w, 0, 0, d / 2 - .04], [d, Math.PI / 2, w / 2, -.02], [d, -Math.PI / 2, -w / 2, -.02]]) { const s = new THREE.Shape([...cor.map(p => new THREE.Vector2(...p)), new THREE.Vector2(0, .1)]), c = new THREE.ExtrudeGeometry(s, { depth: len + .12, bevelEnabled: false }); c.translate(0, 0, -(len + .12) / 2); c.rotateY(-Math.PI / 2); const q = put(metric(c, { grain: true }), wood, x, h, z, g); q.rotation.y = rot; }
  box(w + .1, .02, d + .06, wood, 0, h + .08, 0, g);
  for (const s of [-1, 1]) {
    const lw = w / 2 - .035, p = panelled(lw, h - .28, .035, wood, [[.1, .78], [.87, h - .38]], { stile: .085, faces: [1], parent: g }); p.position.set(s < 0 ? -lw - .003 : .003, .2, d / 2 - .03);
    const e = put(new THREE.SphereGeometry(1, 18, 12), M.brass(), s * .045, 1.12, d / 2 - .009, g); e.scale.set(.016, .05, .004); if (s > 0) { cyl(.0035, .0035, .045, M.brass(), s * .045, 1.095, d / 2 + .012, g, 8).rotation.x = Math.PI / 2; put(new THREE.TorusGeometry(.011, .003, 6, 16), M.brass(), s * .045, 1.118, d / 2 + .036, g).rotation.y = Math.PI / 2; }
    for (const y of [.35, 1.95]) cyl(.007, .007, .09, M.brass(), s * (w / 2 - .03), y, d / 2 - .01, g, 10);
  }
  corners(w / 2 - .07, d / 2 - .07, (x, z) => turned([[0, 0], [.022, 0], [.038, .03], [.03, .06], [0, .062]], wood, x, 0, z, g, 18));
  return out(g, [B(-w / 2, 0, -d / 2, w / 2, h + .1, d / 2)]);
}

const screen = () => drawing('screen', 768, 512, (g) => { g.fillStyle = '#1e2227'; g.fillRect(0, 0, 768, 512); g.fillStyle = '#2a3037'; g.fillRect(0, 0, 768, 26); g.fillRect(0, 26, 130, 486); g.strokeStyle = '#8fb3c4'; g.lineWidth = 2; const r = rng(4); for (let i = 0; i < 22; i++) { const x = 160 + ((r() * 14) | 0) * 40, y = 50 + ((r() * 10) | 0) * 42; g.strokeRect(x, y, 40 * (1 + ((r() * 3) | 0)), 42 * (1 + ((r() * 2) | 0))); } g.fillStyle = '#8a939c'; for (let i = 0; i < 14; i++) g.fillRect(14, 48 + i * 30, 50 + r() * 50, 7); });
const keys = () => drawing('keys', 512, 256, (g) => { g.fillStyle = '#b9bcc0'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#17181a'; for (let y = 0; y < 5; y++) for (let x = 0; x < 13; x++) if (!(y === 4 && x > 3 && x < 8)) g.fillRect(20 + x * 36.6, 14 + y * 28, 32, 24); g.fillRect(20 + 4 * 36.6, 126, 142, 24); g.fillStyle = '#aeb1b5'; g.fillRect(170, 166, 172, 78); });
export function laptop(parent, x, y, z, on = false, ry = 0) {
  const g = at(new THREE.Group(), x, y, z, parent, ry), al = plain('#b9bcc0', { metalness: .85, roughness: .38 });
  rbox(.31, .011, .215, .004, al, 0, .002, 0, g); put(new THREE.PlaneGeometry(.29, .2).rotateX(-Math.PI / 2), plain('#ffffff', { map: keys(), roughness: .5 }), 0, .0134, 0, g, false);
  const s = at(new THREE.Group(), 0, .012, -.105, g); s.rotation.x = -.3; rbox(.31, .205, .005, .002, al, 0, 0, -.002, s); put(new THREE.PlaneGeometry(.296, .188), on ? plain('#000000', { emissive: '#ffffff', emissiveMap: screen(), emissiveIntensity: 1.1, roughness: .12 }) : plain('#060708', { roughness: .1 }), 0, .1035, .0012, s, false);
  return g;
}
export function desk(o = {}) {
  const g = new THREE.Group(), wood = M.wood('#d8b48c'), w = o.w || 1.2;
  rbox(w, .032, .6, .006, wood, 0, .728, 0, g); rbox(w - .1, .09, .5, .003, wood, 0, .638, 0, g);
  corners(w / 2 - .06, .24, (x, z, a, b) => { const l = turned([[0, 0], [.011, 0], [.021, .5], [.024, .68], [0, .68]], wood, x, .02, z, g, 18); l.rotation.set(b * -.05, 0, a * .05); cyl(.0115, .011, .03, M.brass(), x + a * .034, 0, z + b * .034, g, 14); });
  for (const s of [-1, 1]) { box(w / 2 - .09, .072, .008, wood, s * (w / 4 - .022), .647, .252, g); turned([[0, 0], [.007, 0], [.006, .01], [.012, .018], [0, .024]], M.brass(), s * (w / 4 - .022), .683, .256, g, 14).rotation.x = Math.PI / 2; }
  laptop(g, -.1, .76, .03, o.on, .06);
  const r = rng(3), paper = plain('#efebe1', { roughness: .9 }); for (let i = 0; i < 4; i++) { const p = put(new THREE.PlaneGeometry(.21, .297).rotateX(-Math.PI / 2), paper, .3 + r() * .02, .7615 + i * .0006, .07 + r() * .02, g, false); p.rotation.y = .3 - i * .09; }
  const pen = cyl(.0038, .0038, .135, M.paint('#1f3350'), .31, .7665 - .0675, .08, g, 10); pen.rotation.set(Math.PI / 2, 0, 1.1); pen.position.y = .7675;
  cup(M.ceramic('#e9e4d8'), .42, .76, -.17, g);
  // a jointed lamp
  const L = M.paint('#2d3a35', { metal: .2 }), x = -w / 2 + .15; turned([[0, 0], [.075, 0], [.075, .012], [.02, .022], [0, .024]], L, x, .76, -.17, g, 32);
  tube([[x, .78, -.17], [x - .03, .98, -.19]], .006, M.brass(), g, 2); tube([[x - .03, .98, -.19], [x + .12, 1.14, -.1]], .006, M.brass(), g, 2); for (const p of [[x, .79, -.17], [x - .03, .98, -.19], [x + .12, 1.14, -.1]]) put(new THREE.SphereGeometry(.012, 14, 10), M.brass(), ...p, g);
  const sh = at(new THREE.Group(), x + .13, 1.13, -.09, g); sh.rotation.set(.35, 0, .5); turned([[.075, -.09], [.066, -.045], [.03, 0], [.018, .03], [0, .032]], M.paint('#2d3a35', { metal: .2, side: THREE.DoubleSide }), 0, 0, 0, sh, 32);
  return out(g, [B(-w / 2, .7, -.3, w / 2, .78, .3)], { hide: [B(-w / 2 + .05, 0, -.28, w / 2 - .05, .6, .28)] });
}

export function basket(o = {}) { // woven willow
  const g = new THREE.Group(), will = [plain('#a9824e', { roughness: .75 }), plain('#8f6a3c', { roughness: .75 })], N = 26, R = y => .165 + y * .1;
  for (let i = 0; i < N; i++) { const a = i / N * TAU, p = []; for (let k = 0; k <= 5; k++) { const y = k * .08; p.push([Math.cos(a) * R(y), y + .005, Math.sin(a) * R(y)]); } tube(p, .004, will[1], g, 8, 5); }
  for (let j = 0; j < 30; j++) { const y = .008 + j * .013, p = []; for (let i = 0; i < N * 2; i++) { const a = (i + .5) / (N * 2) * TAU, rr = R(y) + ((((i >> 1) + j) % 2) ? .0062 : -.0062); p.push(new V3(Math.cos(a) * rr, y, Math.sin(a) * rr)); } put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), N * 2, .0068, 4, true), will[j % 5 ? 0 : 1], 0, 0, 0, g); }
  for (let k = 0; k < 2; k++) { const t = put(new THREE.TorusGeometry(.207, .009, 8, 40), will[0], 0, .4 + k * .012, 0, g); t.rotation.x = Math.PI / 2; }
  cyl(.16, .16, .01, will[1], 0, .004, 0, g);
  pillow(.36, .16, .34, M.fabric('#5e7896'), 0, .32, 0, g, 3); pillow(.28, .13, .3, M.fabric('#d8d2c5'), .03, .375, -.02, g, 8).rotation.y = .7;
  return out(g, [B(-.21, 0, -.21, .21, .45, .21)]);
}

// ---------- kitchen ----------
export function counter(o = {}) {
  const g = new THREE.Group(), w = o.w || 2.4, d = .62, h = .9, front = M.paint(o.front || '#5d7363'), top = M.marble('#ece8e0'), brass = M.brass();
  box(w, .1, d - .08, plain('#1f1f1e'), 0, 0, -.04, g);
  const n = Math.max(1, Math.round(w / .6)), cw = w / n;
  box(w, h - .14, d - .06, front, 0, .1, -.03, g);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + i * cw + .004, drawer = o.hob != null || i % 2 === 0;
    if (drawer) { const p = panelled(cw - .008, .15, .022, front, [[.03, .12]], { stile: .045, faces: [1], parent: g, depth: .006 }); p.position.set(x, h - .2, d / 2 - .018); const c = put(new THREE.SphereGeometry(1, 20, 12, 0, TAU, 0, Math.PI / 2), brass, x + cw / 2, h - .13, d / 2 - .007, g); c.scale.set(.042, .022, .024); }
    const dh = drawer ? h - .315 : h - .16, p = panelled(cw - .008, dh, .022, front, [[.06, dh - .06]], { stile: .06, faces: [1], parent: g, depth: .008 }); p.position.set(x, .105, d / 2 - .018);
    turned([[0, 0], [.009, 0], [.007, .012], [.015, .022], [.011, .03], [0, .032]], brass, x + (i % 2 ? .035 : cw - .043), .105 + dh - .1, d / 2 - .007, g, 18).rotation.x = Math.PI / 2;
  }
  const tag = {}, slab = (x0, x1, z0, z1) => { if (x1 - x0 > .002 && z1 - z0 > .002) box(x1 - x0, .035, z1 - z0, top, (x0 + x1) / 2, h - .035, (z0 + z1) / 2, g); };
  const X0 = -w / 2 - .01, X1 = w / 2 + .01, Z0 = -d / 2 - .01, Z1 = d / 2 + .01;
  if (o.sink != null) { // a stoneware basin let into the marble
    const x = o.sink, a = .27, z0 = -.17, z1 = .2, c = M.ceramic('#efece4'), y = h - .22; slab(X0, x - a, Z0, Z1); slab(x + a, X1, Z0, Z1); slab(x - a, x + a, Z0, z0); slab(x - a, x + a, z1, Z1);
    box(a * 2, .015, z1 - z0, c, x, y, (z0 + z1) / 2, g); for (const s of [-1, 1]) { box(.018, .2, z1 - z0, c, x + s * (a - .006), y, (z0 + z1) / 2, g); } for (const z of [z0 + .006, z1 - .006]) box(a * 2, .2, .018, c, x, y, z, g);
    cyl(.028, .028, .004, M.steel(), x, y + .014, .02, g, 24);
    const s = at(new THREE.Group(), x, h, 0, g), ch = M.chrome(); turned([[0, 0], [.026, 0], [.026, .006], [.016, .014], [.014, .05], [0, .05]], ch, 0, 0, -.235, s, 24); tube([[0, .04, -.235], [0, .24, -.235], [0, .31, -.19], [0, .315, -.12], [0, .27, -.07], [0, .235, -.066]], .0105, ch, s, 40, 12);
    for (const k of [-1, 1]) { cyl(.012, .015, .03, ch, k * .075, 0, -.235, s, 18); for (const q of [0, 1]) { const b = cyl(.0055, .0055, .05, ch, k * .075, .012, -.235, s, 10); b.rotation.set(q ? 0 : Math.PI / 2, 0, q ? Math.PI / 2 : 0); b.position.y = .037; } } tag.sink = s;
    // drying rack and a cloth
    const px = x + .5; for (let i = 0; i < 9; i++) tube([[px - .13 + i * .033, h + .008, -.16], [px - .13 + i * .033, h + .09, -.1], [px - .13 + i * .033, h + .09, .02], [px - .13 + i * .033, h + .008, .08]], .0022, ch, g, 14, 5); for (const z of [-.16, .08]) tube([[px - .15, h + .008, z], [px + .15, h + .008, z]], .003, ch, g, 1, 5);
    for (let i = 0; i < 3; i++) { const pl = plate(.105, M.ceramic(i % 2 ? '#e8e3d6' : '#c9d2d2'), px - .08 + i * .066, h + .11, -.04, g); pl.rotation.z = Math.PI / 2 - .12; }
  } else slab(X0, X1, Z0, Z1);
  if (o.hob != null) {
    const s = at(new THREE.Group(), o.hob, h, 0, g), ir = plain('#1a1a1a', { roughness: .6 }); rbox(.58, .008, .5, .003, plain('#101113', { roughness: .12 }), 0, 0, 0, s);
    corners(.14, .12, (x, z, a, b) => { const r = .032 + .008 * (a * b > 0 ? 1 : 0); turned([[0, 0], [r + .012, 0], [r + .01, .006], [r, .008], [r, .014], [0, .016]], M.steel(), x, .008, z, s, 28); cyl(r * .8, r * .8, .004, ir, x, .023, z, s, 24); for (let k = 0; k < 4; k++) { const q = k * Math.PI / 2 + Math.PI / 4; const f = box(.075, .008, .007, ir, x + Math.cos(q) * .062, .03, z + Math.sin(q) * .062, s); f.rotation.y = -q; } });
    for (const z of [-.12, .12]) for (const e of [-.105, .105]) box(.56, .008, .007, ir, 0, .03, z + e, s);
    for (let i = 0; i < 4; i++) turned([[0, 0], [.014, 0], [.012, .018], [0, .019]], M.steel(), .24, .008, -.12 + i * .08, s, 18);
    // an enamelled stew pot
    const pot = plain('#b9441f', { roughness: .18, clearcoat: 1, clearcoatRoughness: .08 }), pg = at(new THREE.Group(), -.14, .038, .12, s, .5);
    turned([[0, 0], [.095, 0], [.108, .012], [.113, .09], [.115, .094]], pot, 0, 0, 0, pg, 44); turned([[.117, .094], [.116, .1], [.09, .115], [.03, .125], [0, .126]], pot, 0, 0, 0, pg, 44); turned([[0, .125], [.008, .126], [.008, .135], [.018, .142], [.016, .15], [0, .152]], M.brass(), 0, 0, 0, pg, 20); for (const k of [-1, 1]) tube([[k * .11, .075, -.035], [k * .14, .08, -.025], [k * .14, .08, .025], [k * .11, .075, .035]], .007, pot, pg, 16, 8);
    // boards and a jar of spoons by the wall
    const bd = rbox(.24, .34, .018, .008, M.wood('#caa070'), -w / 2 + .17, h, -d / 2 + .06, g); bd.rotation.x = -.14; const jx = -w / 2 + .36; turned([[0, 0], [.045, 0], [.05, .01], [.05, .12], [.053, .13], [.046, .128], [.044, .02], [0, .018]], M.ceramic('#d9d0bd'), jx, h, -d / 2 + .1, g, 28);
    for (let i = 0; i < 5; i++) { const a = i * 1.3, lx = Math.cos(a) * .05, lz = Math.sin(a) * .04; tube([[jx + lx * .3, h + .03, -d / 2 + .1 + lz * .3], [jx + lx * 1.4, h + .26, -d / 2 + .1 + lz * 1.2]], .0045, M.wood('#c99a63'), g, 1, 6); const b = put(new THREE.SphereGeometry(1, 12, 8), M.wood('#c99a63'), jx + lx * 1.5, h + .28, -d / 2 + .1 + lz * 1.3, g); b.scale.set(.018, .03, .008); b.rotation.y = a; }
  }
  return out(g, [B(-w / 2, 0, -d / 2, w / 2, h, d / 2)], { tag });
}

export function fridge(o = {}) {
  const g = new THREE.Group(), m = plain(o.color || '#dcd5c2', { roughness: .22, clearcoat: .8, clearcoatRoughness: .1 }), ch = M.chrome();
  rbox(.6, 1.7, .52, .05, m, 0, .05, -.05, g); box(.52, .05, .48, plain('#161616'), 0, 0, -.05, g);
  rbox(.6, .57, .1, .045, m, 0, 1.18, .255, g); rbox(.6, 1.1, .1, .045, m, 0, .06, .255, g); box(.58, 1.66, .012, plain('#3a3835'), 0, .08, .208, g);
  for (const [y, l] of [[.86, .2], [1.24, .2]]) { for (const s of [0, 1]) cyl(.008, .008, .03, ch, -.235, y + s * l, .305, g, 10).rotation.x = Math.PI / 2; rbox(.022, l + .05, .014, .006, ch, -.235, y - .015, .335, g); }
  // a postcard, a note and a child's drawing under magnets
  const sea = drawing('postcard', 256, 180, (c) => { const q = c.createLinearGradient(0, 0, 0, 180); q.addColorStop(0, '#a9cde0'); q.addColorStop(.48, '#e9ebdd'); q.addColorStop(.5, '#3a7f97'); q.addColorStop(.8, '#6fa9a8'); q.addColorStop(.82, '#e4d3ab'); q.addColorStop(1, '#d6bd8c'); c.fillStyle = q; c.fillRect(0, 0, 256, 180); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(150, 90); c.lineTo(150, 54); c.lineTo(172, 88); c.fill(); });
  const note = drawing('note', 180, 240, (c) => { c.fillStyle = '#f3eedf'; c.fillRect(0, 0, 180, 240); c.fillStyle = '#2b3a58'; c.font = 'italic 21px Georgia'; ['Courses :', '- lait', '- croquettes', '- pain', '- tomates', '- pellicule'].forEach((t, i) => c.fillText(t, 16, 36 + i * 32)); });
  const cat = drawing('chat', 240, 180, (c) => { c.fillStyle = '#faf6ea'; c.fillRect(0, 0, 240, 180); c.strokeStyle = '#1b1b1f'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.ellipse(120, 115, 46, 30, 0, 0, 7); c.moveTo(168, 110); c.quadraticCurveTo(215, 100, 200, 56); c.stroke(); c.beginPath(); c.arc(76, 78, 24, 0, 7); c.moveTo(60, 62); c.lineTo(56, 40); c.lineTo(72, 54); c.moveTo(82, 54); c.lineTo(98, 42); c.lineTo(94, 64); c.stroke(); c.fillStyle = '#e0a020'; c.beginPath(); c.arc(68, 76, 5, 0, 7); c.arc(86, 76, 5, 0, 7); c.fill(); });
  for (const [t, w, h, x, y, r, c] of [[sea, .14, .1, .1, 1.52, .08, '#b0392b'], [note, .1, .135, .14, .98, -.05, '#d3a83a'], [cat, .16, .12, -.02, 1.0, .06, '#2f5f86']]) { const p = put(new THREE.PlaneGeometry(w, h), plain('#ffffff', { map: t, roughness: .6 }), x, y, .3065, g, false); p.rotation.z = r; const k = turned([[0, 0], [.012, 0], [.012, .005], [.009, .008], [0, .009]], plain(c, { roughness: .3 }), x, y + h * .42, .306, g, 20); k.rotation.x = Math.PI / 2; }
  // on top: a basket of eggs would fall; a radio won't
  rbox(.26, .16, .1, .015, M.darkWood(), .05, 1.75, -.02, g); rbox(.13, .11, .004, .001, M.fabric('#c9b48c'), -.005, 1.775, .031, g); turned([[0, 0], [.022, 0], [.02, .012], [0, .013]], M.brass(), .125, 1.83, .03, g, 24).rotation.x = Math.PI / 2;
  return out(g, [B(-.3, 0, -.31, .3, 1.77, .31)]);
}

export function bowls(o = {}) {
  const g = new THREE.Group(), r = rng(8);
  rbox(.42, .005, .26, .002, M.fabric('#a89468'), 0, 0, 0, g);
  for (const [x, c] of [[-.1, '#ddd5c3'], [.1, '#2c4a60']]) turned([[0, .006], [.06, .004], [.07, 0], [.076, .003], [.079, .04], [.077, .046], [.073, .042], [.062, .012], [0, .01]], M.ceramic(c), x, .005, 0, g, 40);
  const heap = new THREE.InstancedMesh(new THREE.SphereGeometry(.0055, 7, 5), plain('#6e4526', { roughness: .95 }), 170), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < 170; i++) { const a = r() * TAU, R = Math.sqrt(r()) * .062, y = .018 + (1 - (R / .066) ** 2) * .024 * Math.sqrt(r()); m4.compose(new V3(-.1 + Math.cos(a) * R, y + .003, Math.sin(a) * R), q.setFromEuler(e.set(r() * 3, r() * 3, 0)), new V3(1.2, .7, 1)); heap.setMatrixAt(i, m4); } heap.receiveShadow = true; g.add(heap);
  put(new THREE.CircleGeometry(.071, 36).rotateX(-Math.PI / 2), plain('#1f3340', { roughness: .02, envMapIntensity: 1.6 }), .1, .041, 0, g, false);
  return out(g, [], { tag: { bowls: g } });
}

export function bistroTable(o = {}) {
  const g = new THREE.Group(), iron = M.iron(), top = M.marble('#eeebe5');
  lathe([[0, .752], [.314, .752], [.314, .73], [0, .73]], top, 0, 0, 0, g, 56); lathe([[.314, .726], [.322, .728], [.323, .752], [.319, .756], [.313, .754]], M.brass(), 0, 0, 0, g, 56);
  turned([[0, .7], [.05, .7], [.03, .66], [.022, .6], [.028, .56], [.02, .5], [.021, .2], [.034, .17], [.03, .13], [.05, .1], [0, .1]].reverse(), iron, 0, 0, 0, g, 24);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5, c = Math.cos(a), s = Math.sin(a); tube([[c * .03, .14, s * .03], [c * .1, .16, s * .1], [c * .18, .07, s * .18], [c * .235, .012, s * .235]], .014, iron, g, 24, 8); const f = put(new THREE.SphereGeometry(.022, 14, 10), iron, c * .24, .012, s * .24, g); f.scale.y = .55; tube([[c * .03, .69, s * .03], [c * .12, .66, s * .12], [c * .2, .725, s * .2]], .01, iron, g, 14, 7); }
  if (!o.bare) { // a croissant on a plate, and the morning's coffee
    plate(.095, M.ceramic(), .09, .753, .06, g); const cr = croissant(); at(cr, .09, .768, .06, g, .6);
    plate(.065, M.ceramic('#efe9dc'), -.13, .753, -.05, g); cup(M.ceramic('#efe9dc'), -.13, .762, -.05, g, .85); const sp = tube([[-.1, .768, -.015], [-.17, .769, .0]], .0024, M.steel(), g, 1, 6); sp.castShadow = false;
  }
  return out(g, [B(-.32, .7, -.32, .32, .76, .32), B(-.08, 0, -.08, .08, .7, .08)]);
}
export function croissant(N = 70, S = 18) {
  const g = new THREE.Group(), pos = [], idx = [], uv = [], n = noise2(5);
  for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1, a = t * 1.35, R = .045, step = ((i / N * 9) % 1), r = (.0245 * Math.pow(1 - Math.abs(t) ** 2.4, .6) + .003) * (1 + .13 * (1 - step)); for (let j = 0; j <= S; j++) { const b = j / S * TAU, rr = r * (1 + n(b * 2, i * .2) * .05); pos.push(Math.sin(a) * (R + Math.cos(b) * rr), r * .85 + Math.sin(b) * rr * .92, Math.cos(a) * (R + Math.cos(b) * rr) - R); uv.push(i / N * 6, j / S); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx); G.computeVertexNormals();
  const map = drawing('croissant', 256, 64, (c) => { const r = rng(6), q = c.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#b06a28'); q.addColorStop(.3, '#8f4c18'); q.addColorStop(.5, '#c98a45'); q.addColorStop(.75, '#e4b878'); q.addColorStop(1, '#b06a28'); c.fillStyle = q; c.fillRect(0, 0, 256, 64); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${r() < .5 ? '90,40,10' : '240,200,140'},${r() * .2})`; c.fillRect(r() * 256, r() * 64, 1 + r() * 3, 3 + r() * 8); } });
  put(G, plain('#ffffff', { map, roughness: .42, side: THREE.DoubleSide }), 0, 0, 0, g); return g;
}

export function bistroChair(o = {}) { // bentwood, with a woven cane seat
  const g = new THREE.Group(), wood = M.darkWood(o.color || '#c9a184'), cane = drawing('cane', 256, 256, (c) => { c.fillStyle = '#3a2917'; c.fillRect(0, 0, 256, 256); const S = 32; for (let i = 0; i < 9; i++) { for (const [a, w, col] of [[0, 9, '#c9a468'], [1, 9, '#b8925a'], [2, 6, '#d6b57c'], [3, 6, '#c9a468']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); const p = i * S; if (a === 0) { c.moveTo(p, 0); c.lineTo(p, 256); } else if (a === 1) { c.moveTo(0, p); c.lineTo(256, p); } else if (a === 2) { c.moveTo(p, 0); c.lineTo(p + 256, 256); c.moveTo(p - 256, 0); c.lineTo(p, 256); } else { c.moveTo(p, 256); c.lineTo(p + 256, 0); c.moveTo(p - 256, 256); c.lineTo(p, 0); } c.stroke(); } } });
  lathe([[.185, .468], [.19, .478], [.205, .48], [.212, .468], [.205, .452], [.19, .45], [.185, .468]], wood, 0, 0, 0, g, 48);
  const seat = new THREE.CircleGeometry(.19, 40); seat.rotateX(-Math.PI / 2); const U = seat.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 5, U.getY(i) * 5); put(seat, plain('#ffffff', { map: cane, roughness: .6, side: THREE.DoubleSide }), 0, .471, 0, g);
  for (const s of [-1, 1]) tube([[s * .15, .46, .13], [s * .165, .22, .155], [s * .18, 0, .18]], .0125, wood, g, 16, 10);
  // one long bent rod makes the back legs and the hoop
  tube([[-.17, 0, -.21], [-.15, .25, -.175], [-.155, .46, -.165], [-.175, .66, -.185], [-.15, .84, -.215], [0, .905, -.23], [.15, .84, -.215], [.175, .66, -.185], [.155, .46, -.165], [.15, .25, -.175], [.17, 0, -.21]], .0125, wood, g, 80, 10);
  tube([[-.095, .465, -.17], [-.11, .62, -.185], [-.085, .75, -.205], [0, .795, -.215], [.085, .75, -.205], [.11, .62, -.185], [.095, .465, -.17]], .009, wood, g, 48, 8);
  const ring = put(metric(new THREE.TorusGeometry(.148, .0085, 8, 40)), wood, 0, .24, -.005, g); ring.rotation.x = Math.PI / 2;
  return out(g, [B(-.21, 0, -.21, .21, .49, .21)], { hide: [B(-.19, 0, -.19, .19, .44, .19)] });
}

export function shelf(o = {}) {
  const g = new THREE.Group(), w = o.w || 1.2, y = o.y || 1.5, wood = M.wood('#cfa97c'), r = rng(o.seed || 31);
  rbox(w, .032, .22, .005, wood, 0, y - .002, 0, g);
  for (const x of [-w / 2 + .15, 0, w / 2 - .15]) { tube([[x, y - .005, .09], [x, y - .012, -.04], [x, y - .06, -.1], [x, y - .16, -.105]], .007, M.brass(), g, 18, 8); }
  let i = 0; for (let x = -w / 2 + .08; x < w / 2 - .06; i++) {
    const k = i % 5;
    if (k === 4) { const p = model('plant.table', { fit: [null, .2, null], turn: i * 50 }); if (p) at(p, x + .03, y + .03, 0, g); x += .2; continue; }
    if (k === 2) { const c = M.ceramic(['#e8e2d3', '#b9c4bf'][i % 2]); for (let q = 0; q < 4; q++) turned([[0, .003], [.03, 0], [.06, .03], [.066, .045], [.064, .045], [.055, .028], [0, .01]], c, x + .03, y + .03 + q * .016, 0, g, 32); x += .19; continue; }
    const h = .12 + r() * .1, R = .036 + r() * .012, fill = ['#d9c08a', '#8a4a2a', '#e8ddc4', '#5d3420', '#a9b07a'][(r() * 5) | 0], lv = h * (.45 + r() * .35);
    cyl(R - .004, R - .004, lv, surface('stone', fill, { scale: 8, rough: 1.1 }), x, y + .036, 0, g, 22);
    lathe([[0, 0], [R - .004, 0], [R, .005], [R, h * .8], [R * .82, h * .9], [R * .82, h]], M.glass(.2), x, y + .031, 0, g, 28).castShadow = false; turned([[0, h * .93], [R * .78, h * .93], [R * .84, h + .012], [0, h + .016]], M.wood('#b98d5b'), x, y + .031, 0, g, 22); x += .115 + r() * .03;
  }
  return out(g, []);
}

// ---------- hall of the flat ----------
function shoe(mat, sole, parent, x, y, z, ry, s = 1) {
  const g = at(new THREE.Group(), x, y, z, parent, ry); g.scale.setScalar(s); const N = 26, S = 16, pos = [], idx = [], uv = [];
  const wide = t => .036 + .012 * Math.sin(Math.max(0, t - .35) / .65 * Math.PI) - .004 * Math.sin(t * Math.PI), high = t => t < .32 ? .082 - .01 * Math.sin(t / .32 * Math.PI) : .046 + .036 * Math.pow(1 - (t - .32) / .68, 1.6) * (1 - (t - .32) * .15);
  for (let i = 0; i <= N; i++) { const t = i / N, e = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, (t + .02) / 1.04))), .32), w = wide(t) * e, h = high(t) * (t > .9 ? Math.sqrt(1 - ((t - .9) / .115) ** 2) : 1); for (let j = 0; j <= S; j++) { const a = j / S * Math.PI, open = t < .42 && t > .05 ? Math.max(0, Math.sin(a) - .72) * 1.5 : 0; pos.push(Math.cos(a) * w * (1 - .12 * Math.sin(a)), .012 + Math.pow(Math.sin(a), .75) * h - open * .05, -.13 + t * .27); uv.push(t * .5, j / S * .3); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx); G.computeVertexNormals(); put(G, mat, 0, 0, 0, g);
  const p = []; for (let i = 0; i <= N; i++) p.push([wide(i / N) * 1.12 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, (i / N + .02) / 1.04))), .32), -(-.134 + i / N * .278)]); const sh = new THREE.Shape([...p, ...p.slice().reverse().map(q => [-q[0], q[1]])].map(q => new THREE.Vector2(...q))); const sg = new THREE.ExtrudeGeometry(sh, { depth: .012, bevelEnabled: false }); sg.rotateX(-Math.PI / 2); put(metric(sg), sole, 0, 0, 0, g); box(.066, .014, .07, sole, 0, 0, -.09, g);
  const dark = put(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), plain('#1a120c'), 0, .066, -.066, g, false); dark.scale.set(.028, 1, .05); return g;
}
export function shoeBench(o = {}) {
  const g = new THREE.Group(), wood = M.wood('#d4ae82'), w = o.w || .9;
  rbox(w, .035, .36, .006, wood, 0, .415, 0, g); for (const s of [-1, 1]) rbox(.035, .415, .34, .006, wood, s * (w / 2 - .018), 0, 0, g);
  for (let i = 0; i < 5; i++) rbox(w - .07, .014, .05, .004, wood, 0, .16, -.13 + i * .065, g); box(w - .07, .05, .016, wood, 0, .365, -.15, g);
  const brown = M.leather('#6b4128'), white = M.leather('#e6e3db'), black = M.leather('#26221f'), gum = plain('#8a6a45', { roughness: .8 }), wh = plain('#efece4', { roughness: .7 }), bl = plain('#18120e');
  shoe(brown, bl, g, -.29, .175, .01, .05); shoe(brown, bl, g, -.18, .175, .015, -.04); shoe(black, bl, g, .06, .175, 0, .02); shoe(black, bl, g, .17, .175, .005, -.05);
  shoe(white, gum, g, .1, 0, .02, .1); shoe(white, wh, g, .23, 0, .0, -.16);
  rbox(w - .05, .05, .33, .024, M.fabric('#3c566a'), 0, .448, 0, g);
  return out(g, [B(-w / 2, 0, -.18, w / 2, .5, .18)], { hide: [B(-w / 2 + .05, 0, -.16, w / 2 - .05, .15, .16)] });
}

export function consoleTable(o = {}) {
  const g = new THREE.Group(), wood = M.darkWood('#e8d2bd'), w = o.w || 1, d = .34, h = .84;
  rbox(w, .024, d, .009, wood, 0, h - .024, 0, g); box(w - .07, .1, d - .06, wood, 0, h - .124, 0, g);
  const dr = put(frameGeo(w - .2, .07, [[0, 0], [.003, .004], [.008, .004], [.01, 0]]), wood, 0, h - .075, d / 2 - .029, g); dr.receiveShadow = true; for (const x of [-.18, .18]) turned([[0, 0], [.009, 0], [.006, .01], [.012, .02], [0, .025]], M.brass(), x, h - .075, d / 2 - .03, g, 18).rotation.x = Math.PI / 2;
  corners(w / 2 - .055, d / 2 - .055, (x, z) => turned([[0, 0], [.011, 0], [.014, .02], [.012, .04], [.02, .32], [.017, .5], [.024, .62], [.018, .66], [.024, .69], [.024, .73], [0, .73]], wood, x, 0, z, g, 20));
  rbox(w - .09, .018, d - .08, .005, wood, 0, .18, 0, g);
  // key dish (empty: he took them), a letter, a small plant, a lamp
  turned([[0, .007], [.035, .005], [.04, 0], [.046, .006], [.088, .03], [.085, .034], [.045, .013], [0, .012]], plain('#28505f', { roughness: .15, clearcoat: 1 }), .25, h, 0, g, 40);
  const p = plant({ h: .3, seed: 4 }).g; at(p, -.36, h, -.04, g); const card = put(new THREE.PlaneGeometry(.15, .105).rotateX(-Math.PI / 2), plain('#e9dfc8', { roughness: .8 }), .02, h + .0012, .06, g, false); card.rotation.y = .35; put(new THREE.PlaneGeometry(.02, .024).rotateX(-Math.PI / 2), plain('#a33a2c'), .064, h + .0018, .015, g, false).rotation.y = .35;
  return out(g, [B(-w / 2, 0, -d / 2, w / 2, h, d / 2)], { hide: [B(-w / 2 + .05, 0, -d / 2 + .02, w / 2 - .05, .17, d / 2 - .02)] });
}

// Clothes on a hook: a flattened shell with folds that gather at the collar.
function garment(mat, w, len, deep, x, y, z, parent, { sleeves = true, seed = 3, flare = 1 } = {}) {
  const g = at(new THREE.Group(), x, y, z, parent), n = noise2(seed);
  sheet(72, 40, (u, v) => { const t = 1 - v, a = u * TAU, sho = Math.min(1, t / .16), W = w * (.2 + .8 * Math.pow(Math.sin(sho * Math.PI / 2), .8)) * (1 - .1 * Math.sin(Math.min(1, t * 1.5) * Math.PI) + (flare - 1) * t), D = deep * (.35 + .65 * Math.min(1, t * 4)), f = 1 + Math.min(1, t * 2) * (Math.sin(a * 9 + n(u * 7, t) * 2.5) * .12 + n(u * 12, t * 3) * .1); return [Math.cos(a) * W / 2 * (1 + n(3, t * 5 + a) * .03), -t * len + (Math.cos(a) ** 2) * -.03 * sho + n(u * 8, 7) * .012 * t, Math.sin(a) * D / 2 * f]; }, mat, g, w * 2.2, len);
  if (sleeves) for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([[s * w * .4, -.07, 0], [s * (w * .5), -.18, .015], [s * (w * .53), -.38, .03], [s * (w * .5), -.62, .035]].map(p => new V3(...p))), G = new THREE.TubeGeometry(c, 30, .05, 18), P = G.attributes.position, U = G.attributes.uv; for (let i = 0; i < P.count; i++) { const t = U.getX(i), q = c.getPointAt(Math.min(1, t)), k = (1.05 - t * .28) * (1 + n(t * 13, U.getY(i) * 5) * .16); P.setXYZ(i, q.x + (P.getX(i) - q.x) * k, P.getY(i), q.z + (P.getZ(i) - q.z) * k * .75); U.setXY(i, t * .6, U.getY(i) * .3); } G.computeVertexNormals(); put(G, mat, 0, 0, 0, g); }
  return g;
}
export function coatRack(o = {}) {
  const g = new THREE.Group(), wood = M.darkWood('#e0c8b2'), D = { side: THREE.DoubleSide };
  rbox(.9, .1, .022, .008, wood, 0, 1.65, -.035, g);
  for (let i = 0; i < 4; i++) { const x = -.33 + i * .22; turned([[0, 0], [.02, 0], [.018, .005], [0, .007]], M.brass(), x, 1.7, -.024, g, 18).rotation.x = Math.PI / 2; tube([[x, 1.7, -.02], [x, 1.69, .03], [x, 1.715, .055], [x, 1.745, .055]], .0055, M.brass(), g, 16, 8); put(new THREE.SphereGeometry(.009, 12, 8), M.brass(), x, 1.748, .055, g); tube([[x, 1.695, -.02], [x, 1.66, .0], [x, 1.665, .025], [x, 1.685, .028]], .005, M.brass(), g, 14, 8); }
  const coat = garment(M.fabric('#a98a5c', D), .42, .98, .17, -.27, 1.72, .055, g, { seed: 4, flare: 1.12 }); tube([[-.16, -.42, .075], [0, -.44, .098], [.16, -.42, .075]], .012, M.fabric('#96784c'), coat, 16, 6); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const b = cyl(.0095, .0095, .004, plain('#4a321c', { roughness: .35 }), s * .035, -.28 - i * .14, .1, coat, 14); b.rotation.x = Math.PI / 2; }
  const wool = M.wool('#7c2523', D); const scarf = drapes(.17, .82, .018, 2, wool, .33, 1.72, .06, g, { seed: 6 }); scarf.rotation.y = .1;
  const tote = garment(M.fabric('#ddd2bd', D), .34, .42, .09, .1, 1.36, .05, g, { sleeves: false, seed: 9 }); tote.children[0].scale.y = -1; tote.children[0].position.y = -.42; for (const z of [-.02, .025]) tube([[-.1, -.02, z], [-.06, .2, z * .5], [0, .33, 0], [.06, .2, z * .5], [.1, -.02, z]], .006, M.fabric('#cbbd9f'), tote, 28, 6);
  return out(g, [B(-.45, .75, -.05, .45, 1.75, .22)]);
}

function umbrella(mat, wood, parent, x, z, tx, tz) { const g = at(new THREE.Group(), x, .03, z, parent); g.rotation.set(tz, 0, tx); turned([[0, 0], [.004, 0], [.006, .05], [.016, .08], [.026, .3], [.03, .52], [.022, .6], [.01, .63]], mat, 0, 0, 0, g, 14); tube([[0, .6, 0], [0, .8, 0], [.004, .87, 0], [.035, .905, 0], [.07, .88, 0], [.072, .845, 0]], .009, wood, g, 30, 10); }
export function umbrellaStand(o = {}) {
  const g = new THREE.Group();
  turned([[0, .01], [.1, .01], [.105, 0], [.11, .006], [.118, .02], [.112, .25], [.12, .47], [.128, .495], [.122, .5], [.11, .47], [.104, .03], [0, .02]], plain('#23415c', { roughness: .14, clearcoat: 1 }), 0, 0, 0, g, 44);
  umbrella(M.fabric('#1d1f24'), M.darkWood(), g, -.03, .02, .09, -.06); umbrella(M.fabric('#5a1f24'), M.wood('#b98a58'), g, .035, -.02, -.1, .05);
  return out(g, [B(-.12, 0, -.12, .12, .5, .12)]);
}

// The tall mirror Pépin looks into. The reflection itself is added by the game (a real mirror surface).
export function tallMirror(o = {}) {
  const g = new THREE.Group(), w = o.w || .7, h = o.h || 1.8, gilt = M.gilt(), tilt = new THREE.Group(); tilt.rotation.x = -.08; tilt.position.z = -.02; g.add(tilt);
  box(w - .04, h - .04, .016, M.wood('#a88a68'), 0, .02, -.012, tilt);
  put(frameGeo(w, h, curve([[0, 0], [0, .024], [.008, .034], [.018, .028], [.03, .036], [.042, .022], [.047, .024], [.052, .016]], 18)), gilt, 0, h / 2, -.004, tilt);
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let i = 0; i < 3; i++) { const l = put(metric(new THREE.SphereGeometry(1, 12, 8)), gilt, x * (w / 2 - .03 - (i === 1 ? .035 : 0)), h / 2 + y * (h / 2 - .03 - (i === 2 ? .035 : 0)), .028, tilt); l.scale.set(i === 1 ? .034 : .014, i === 2 ? .034 : .014, .01); }
  return out(g, [B(-w / 2, 0, -.12, w / 2, h, .08)], { tag: { mirror: { w: w - .1, h: h - .1, group: tilt, y: h / 2 } } });
}

// ---------- bathroom ----------
export function tub(o = {}) {
  const g = new THREE.Group(), enamel = plain('#f3f0ea', { roughness: .1, clearcoat: 1 }), brass = M.brass();
  const shell = (pr, mat) => { const m = lathe(pr, mat, 0, 0, 0, g, 64); m.scale.set(.39, 1, .81); return m; };
  shell(curve([[0, .16], [.45, .165], [.72, .22], [.86, .38], [.93, .55], [.95, .585]], 30), M.paint('#2c4654'));
  shell(curve([[.94, .58], [.985, .585], [1.005, .6], [.99, .617], [.94, .618], [.9, .6]], 18), enamel); shell(curve([[.905, .605], [.88, .5], [.8, .34], [.66, .235], [.4, .2], [0, .195]], 30), enamel);
  corners(.24, .52, (x, z, a, b) => { tube([[x * .8, .24, z * .92], [x * 1.12, .18, z * 1.02], [x * 1.1, .08, z * 1.03], [x * 1.22, .02, z * 1.08]], .02, brass, g, 20, 10); const f = put(new THREE.SphereGeometry(.03, 16, 12), brass, x * 1.22, .02, z * 1.08, g); f.scale.set(1, .7, 1.2); });
  for (const s of [-1, 1]) { tube([[s * .075, .6, -.74], [s * .075, .72, -.74], [s * .04, .755, -.735]], .011, brass, g, 18, 10); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .3, q = tube([[s * .085, .74, -.74], [s * .085 + Math.cos(a) * .024 * .3 + s * .012, .74 + Math.sin(a) * .028, -.74 + Math.cos(a) * .028]], .0045, brass, g, 1, 7); } } rbox(.13, .032, .034, .012, brass, 0, .74, -.735, g); tube([[0, .75, -.735], [0, .765, -.69], [0, .74, -.63], [0, .705, -.62]], .0125, brass, g, 20, 12);
  cyl(.026, .026, .004, brass, 0, .197, -.4, g, 24);
  const towel = cover(.1, .42, .632, .24, M.fabric('#cfd6d3', { side: THREE.DoubleSide }), g, { seed: 5, puff: .004, crease: .004, round: .04 }); towel.position.set(-.375, 0, .2);
  return out(g, [B(-.4, 0, -.82, .4, .62, .82)], { hide: [B(-.35, 0, -.7, .35, .15, .7)] });
}

export function pedestalSink(o = {}) {
  const g = new THREE.Group(), c = plain('#f3f1ec', { roughness: .1, clearcoat: 1 }), brass = M.brass();
  turned([[0, 0], [.13, 0], [.132, .02], [.1, .06], [.078, .2], [.07, .4], [.085, .58], [.11, .66], [0, .66]], c, 0, 0, -.04, g, 40).scale.z = .85;
  const b = lathe(curve([[.08, .63], [.18, .66], [.25, .73], [.275, .8], [.285, .83], [.278, .842], [.25, .84], [.235, .82], [.19, .745], [.1, .715], [0, .71]], 40), c, 0, 0, 0, g, 56); b.scale.z = .78; rbox(.5, .05, .13, .02, c, 0, .79, -.17, g);
  cyl(.018, .018, .004, brass, 0, .712, 0, g, 20); turned([[0, 0], [.02, 0], [.018, .008], [.012, .015], [.012, .07], [0, .07]], brass, 0, .84, -.17, g, 18); tube([[0, .9, -.17], [0, .955, -.155], [0, .955, -.1], [0, .915, -.075]], .0095, brass, g, 20, 10);
  for (const s of [-1, 1]) { cyl(.011, .014, .03, brass, s * .1, .84, -.17, g, 14); for (const q of [0, 1]) { const k = cyl(.0045, .0045, .046, brass, s * .1, .85, -.17, g, 8); k.rotation.set(q ? 0 : Math.PI / 2, 0, q ? Math.PI / 2 : 0); k.position.y = .876; } }
  const soap = pillow(.075, .024, .05, plain('#e6d3b0', { roughness: .4 }), -.19, .84, -.15, g, 2); soap.rotation.y = .3; lathe([[0, 0], [.026, 0], [.03, .09]], M.glass(.28), .19, .84, -.16, g, 20).castShadow = false; for (const [a, k] of [[.3, '#3f7f95'], [-.35, '#c5523f']]) { const t = at(new THREE.Group(), .19, .845, -.16, g); t.rotation.z = a * .6; t.rotation.x = a * .3; rbox(.007, .16, .005, .002, plain(k, { roughness: .3 }), 0, 0, 0, t); rbox(.009, .022, .011, .002, plain('#f1eee6'), 0, .135, .007, t); }
  // mirrored cabinet
  rbox(.55, .65, .12, .006, M.paint('#e6e0d3'), 0, 1.25, -.2, g); put(frameGeo(.55, .65, [[0, 0], [0, .012], [.03, .012], [.036, .004]]), M.paint('#e6e0d3'), 0, 1.575, -.14, g); put(new THREE.PlaneGeometry(.48, .58), M.mirror(), 0, 1.575, -.1365, g, false);
  return out(g, [B(-.28, 0, -.22, .28, .84, .22)]);
}

export function toilet(o = {}) {
  const g = new THREE.Group(), c = plain('#f3f1ec', { roughness: .1, clearcoat: 1 }), wood = M.darkWood('#d9bda4'), br = M.brass();
  const b = lathe(curve([[0, 0], [.11, 0], [.115, .03], [.095, .1], [.1, .2], [.15, .32], [.185, .385], [.18, .4], [.15, .398], [.13, .35], [.08, .24], [0, .22]], 44), c, 0, 0, .1, g, 48); b.scale.z = 1.25; rbox(.2, .3, .2, .05, c, 0, .06, -.14, g);
  const seat = new THREE.Shape(); seat.absellipse(0, 0, .19, .235, 0, TAU); const h = new THREE.Path(); h.absellipse(0, 0, .115, .155, 0, TAU); seat.holes.push(h); const sg = new THREE.ExtrudeGeometry(seat, { depth: .012, bevelEnabled: true, bevelSize: .008, bevelThickness: .006, bevelSegments: 3, curveSegments: 32 }); sg.rotateX(-Math.PI / 2); put(metric(sg), wood, 0, .407, .1, g);
  const lid = new THREE.Shape(); lid.absellipse(0, 0, .19, .235, 0, TAU); const lg = new THREE.ExtrudeGeometry(lid, { depth: .012, bevelEnabled: true, bevelSize: .008, bevelThickness: .005, bevelSegments: 3, curveSegments: 32 }); const L = put(metric(lg, { grain: true }), wood, 0, .665, -.165, g); L.rotation.x = -.12;
  // the old high cistern, its pipe and pull chain
  rbox(.46, .27, .17, .02, c, 0, 1.86, -.21, g); rbox(.48, .025, .19, .01, c, 0, 2.12, -.21, g); tube([[0, 1.87, -.23], [0, 1.2, -.24], [0, .5, -.24], [0, .32, -.2]], .017, br, g, 30, 12); for (const y of [.8, 1.5]) cyl(.022, .022, .02, br, 0, y, -.24, g, 16);
  tube([[.15, 2.14, -.2], [.25, 2.14, -.19]], .005, br, g, 1, 6); for (let i = 0; i < 40; i++) { const t = put(new THREE.TorusGeometry(.005, .0013, 4, 8), br, .25, 2.13 - i * .0165, -.19, g); t.scale.y = 1.7; t.rotation.y = i % 2 * Math.PI / 2; } turned([[0, 0], [.013, .008], [.017, .035], [.01, .07], [.004, .078]], c, .25, 1.39, -.19, g, 18);
  const r = cyl(.052, .052, .1, plain('#f2efe8', { roughness: 1 }), -.33, .68, -.2, g, 28); r.rotation.z = Math.PI / 2; tube([[-.4, .73, -.29], [-.4, .735, -.2], [-.27, .735, -.2]], .005, br, g, 12, 7);
  return out(g, [B(-.2, 0, -.3, .2, .42, .35)]);
}

export function towelRail(o = {}) {
  const g = new THREE.Group(), brass = M.brass();
  for (let i = 0; i < 6; i++) { const c = cyl(.009, .009, .5, brass, 0, .15 + i * .15, 0, g, 12); c.rotation.z = Math.PI / 2; } for (const s of [-1, 1]) { cyl(.013, .013, 1.0, brass, s * .25, .3, 0, g, 14); for (const y of [.3, 1.3]) put(new THREE.SphereGeometry(.018, 16, 10), brass, s * .25, y, 0, g); for (const y of [.4, 1.2]) { const c = cyl(.007, .007, .08, brass, s * .25, y - .04, -.04, g, 8); c.rotation.x = Math.PI / 2; } }
  const t = M.fabric('#dcd3c1', { side: THREE.DoubleSide, scale: .6 }); const n = noise2(4); sheet(20, 50, (u, v) => { const q = (v - .44) * 1.1, r = .0135, a = Math.max(-1, Math.min(1, q / .02)) * Math.PI / 2; return [(u - .5) * .4 + n(v * 5, 1) * .004, 1.151 + r * Math.cos(a) - Math.max(0, Math.abs(q) - .02), r * Math.sin(a) * -1 + -Math.sign(q) * (n(u * 5, v * 3) * .008 + .003) * Math.min(1, Math.abs(q) * 5)]; }, t, g, .4, 1.1);
  return out(g, []);
}

// ---------- lighting ----------
export function pendant(o = {}) {
  const g = new THREE.Group(), drop = o.drop || .9, m = o.globe === false ? null : model('light.pendant-modern', { fit: [.34, null, null], swap: o.on ? m => /glass/.test(m.name) ? plain('#fff3df', { emissive: '#ffcf98', emissiveIntensity: 2.2, roughness: .25 }) : m : null });
  turned([[0, 0], [.05, 0], [.045, -.02], [.012, -.035], [0, -.035]], M.brass(), 0, 0, 0, g, 28);
  if (m) { const H = .95 * .34 / .43; at(m, 0, -Math.max(drop, H), 0, g); if (drop > H) cyl(.0025, .0025, drop - H, plain('#1b1a19'), 0, -(drop - H), 0, g, 6); return out(g, []); }
  cyl(.0025, .0025, drop, plain('#1b1a19'), 0, -drop, 0, g, 6);
  turned([[.19, -.19], [.186, -.17], [.15, -.09], [.06, -.03], [.025, 0], [.02, .03], [0, .032]], M.paint(o.color || '#1f3a2f', { side: THREE.DoubleSide, metal: .2 }), 0, -drop, 0, g, 48);
  put(new THREE.SphereGeometry(.04, 20, 14), plain('#fff1d6', { emissive: '#ffcf8f', emissiveIntensity: o.on ? 9 : .1, roughness: .2 }), 0, -drop - .11, 0, g);
  return out(g, []);
}

export function chandelier(o = {}) { // brass arms and cut-glass drops
  const g = new THREE.Group(), brass = M.brass(), drop = o.drop || .8, glass = M.glass(.42), on = o.on;
  turned([[0, 0], [.07, 0], [.06, -.03], [.015, -.05], [0, -.05]], brass, 0, 0, 0, g, 32);
  for (let i = 0; i < Math.floor((drop - .05) / .034); i++) { const t = put(new THREE.TorusGeometry(.012, .0028, 6, 14), brass, 0, -.06 - i * .034, 0, g); t.scale.y = 1.55; t.rotation.y = i % 2 * Math.PI / 2; }
  turned([[0, 0], [.02, -.01], [.045, -.05], [.02, -.09], [.03, -.14], [.06, -.19], [.045, -.24], [.015, -.27], [.02, -.3], [0, -.325]], brass, 0, -drop, 0, g, 36);
  const bead = new THREE.OctahedronGeometry(1, 0), N = 6, y0 = -drop - .2;
  const drip = (x, y, z, s) => { const d = put(bead, glass, x, y, z, g, false); d.scale.set(.011 * s, .024 * s, .011 * s); d.userData.keep = true; };
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, c = Math.cos(a), s = Math.sin(a), P = (r, y) => [c * r, y0 + y, s * r];
    tube([P(.05, 0), P(.12, -.075), P(.21, -.06), P(.27, .02), P(.275, .055)], .0075, brass, g, 34, 9); tube([P(.05, .06), P(.09, .11), P(.13, .07), P(.1, .03)], .0045, brass, g, 20, 7);
    turned([[0, 0], [.012, 0], [.038, .012], [.04, .017], [.012, .012], [.012, .03], [0, .03]], brass, c * .275, y0 + .05, s * .275, g, 24); cyl(.0095, .0095, .075, plain('#f3ecd9', { roughness: .5 }), c * .275, y0 + .065, s * .275, g, 14);
    turned([[0, 0], [.007, .003], [.0125, .018], [.009, .035], [.002, .055], [0, .056]], plain('#fff0d8', { emissive: '#ffc27a', emissiveIntensity: on ? 14 : .15, roughness: .1 }), c * .275, y0 + .14, s * .275, g, 14);
    for (let k = 0; k < 4; k++) { const b = a + k / 4 * TAU; drip(c * .275 + Math.cos(b) * .037, y0 + .033, s * .275 + Math.sin(b) * .037, .8); }
    const a2 = (i + 1) / N * TAU; for (let k = 1; k < 9; k++) { const t = k / 9, r = .275 - Math.sin(t * Math.PI) * .03, q = a + (a2 - a) * t; put(new THREE.SphereGeometry(.0052, 6, 4), glass, Math.cos(q) * r, y0 + .06 - Math.sin(t * Math.PI) * .07, Math.sin(q) * r, g, false).userData.keep = true; } drip(Math.cos((a + a2) / 2) * .245, y0 - .035, Math.sin((a + a2) / 2) * .245, 1.1);
  }
  drip(0, y0 - .15, 0, 1.5);
  return out(g, []);
}

export const BUILDERS = {
  sofa, armchair, coffeeTable, bookcase, fireplace, roundTable, chair, catTree, plant, floorLamp, radiator,
  recordCabinet, guitar, rug, picture, bed, nightstand, armoire, desk, basket, counter, fridge, bowls,
  bistroTable, bistroChair, shelf, shoeBench, consoleTable, coatRack, umbrellaStand, tallMirror, tub,
  pedestalSink, toilet, towelRail, pendant, chandelier,
};
