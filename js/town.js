// Paris outdoors: stone fronts with iron balconies and zinc roofs, shops, plane trees, lamps, a kiosk, the sky.
import * as THREE from 'three';
import { M, rng } from './materials.js';
import { surface, plain, metric, picture, model, quality } from './assets.js';
import { put, box, rbox, cyl, lathe, turned, tube, frameGeo, curve, panelled, noise2, sheet, fuse } from './shapes.js';
import { drawing } from './props.js';
import { now, nightSky } from './night.js';

const TAU = Math.PI * 2, V3 = THREE.Vector3, V2 = THREE.Vector2;
const at = (o, x, y, z, parent, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; parent?.add(o); return o; };
// A flat panel facing +z with its own picture coordinates.
function panel(w, h, mat, x, y, z, parent, uv = null, shadow = false) {
  const g = new THREE.PlaneGeometry(w, h); if (uv) { const U = g.attributes.uv; for (let i = 0; i < 4; i++) U.setXY(i, uv[0] + (uv[2] - uv[0]) * U.getX(i), uv[1] + (uv[3] - uv[1]) * U.getY(i)); }
  return put(g, mat, x, y, z, parent, shadow);
}
// A moulding that runs along x for len, its profile given as [out, up].
export function run(len, profile, mat, x, y, z, parent) {
  const s = new THREE.Shape([[0, profile[0][1]], ...profile, [0, profile.at(-1)[1]]].map(p => new V2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
  g.translate(0, 0, -len / 2); g.rotateY(-Math.PI / 2); return put(metric(g), mat, x, y, z, parent);
}

// ---------- pictures ----------
// What you see behind the glass from outside: eight dim rooms with their curtains.
const rooms = () => drawing('rooms', 1024, 1024, (g) => {
  const r = rng(12);
  for (let i = 0; i < 8; i++) {
    const x = (i % 4) * 256, y = (i >> 2) * 512, lit = i === 2 || i === 5; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, 256, 512); g.clip();
    const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, lit ? '#6b4c2a' : '#1c1f22'); q.addColorStop(.5, lit ? '#8a6335' : '#23272a'); q.addColorStop(1, '#0f1011'); g.fillStyle = q; g.fillRect(0, 0, 256, 512);
    if (lit) { const c = g.createRadialGradient(150, 140, 4, 150, 140, 160); c.addColorStop(0, 'rgba(255,214,140,.95)'); c.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = c; g.fillRect(0, 0, 256, 512); }
    g.fillStyle = 'rgba(0,0,0,.45)'; for (let k = 0; k < 3; k++) g.fillRect(r() * 200, 300 + r() * 80, 40 + r() * 90, 200);
    const cloth = i % 4 === 3 ? '196,178,150' : i % 4 === 1 ? '150,160,160' : '226,222,212', full = i === 4 || i === 7, W = full ? 128 : 46 + r() * 34, dy = i === 6 ? 300 : 512;
    for (const s of [0, 1]) for (let k = 0; k < W; k += 2) { const f = .5 + .5 * Math.sin(k * .42 + Math.sin(k * .13) * 2), t = .28 + f * .34; g.fillStyle = `rgba(${cloth.split(',').map(v => v * t | 0).join()},${full ? .93 : .97})`; g.fillRect(s ? 256 - k - 2 : k, 0, 2, dy); }
    g.restore();
  }
});
// Wrought-iron balcony work, one bay 0.8 m wide.
const iron = () => drawing('ironwork', 512, 512, (g) => {
  g.clearRect(0, 0, 512, 512); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
  const L = (w, ...p) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }, spiral = (x, y, R, a0, d, w = 11) => { g.lineWidth = w; g.beginPath(); for (let k = 0; k <= 40; k++) { const t = k / 40, a = a0 + d * t * 8.2, r = R * (1 - t * .86); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke(); };
  L(16, 0, 14, 512, 14); L(12, 0, 74, 512, 74); L(12, 0, 440, 512, 440); L(16, 0, 500, 512, 500);
  for (let x = 0; x <= 512; x += 64) { L(9, x, 14, x, 74); L(9, x, 440, x, 500); } for (let x = 32; x < 512; x += 64) { g.beginPath(); g.arc(x, 44, 13, 0, 7); g.lineWidth = 7; g.stroke(); }
  L(13, 0, 74, 0, 440); L(13, 512, 74, 512, 440); L(12, 256, 74, 256, 130); L(12, 256, 390, 256, 440);
  for (const s of [-1, 1]) { spiral(256 + s * 62, 200, 66, s > 0 ? Math.PI : 0, s); spiral(256 + s * 62, 318, 66, s > 0 ? Math.PI : 0, -s); spiral(256 + s * 190, 258, 56, s > 0 ? 0 : Math.PI, s, 10); L(9, 256 + s * 190, 74, 256 + s * 190, 200); L(9, 256 + s * 190, 316, 256 + s * 190, 440); }
  g.lineWidth = 12; g.beginPath(); g.ellipse(256, 259, 34, 56, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(256, 259, 11, 24, 0, 0, 7); g.fill();
});
const ironMat = () => plain('#1b1c1d', { alphaMap: iron(), alphaTest: .42, side: THREE.DoubleSide, roughness: .55, metalness: .2 });
export function railing(w, h, mat, x, y, z, parent, ry = 0) { // a run of balcony ironwork, standing on y
  const g = at(new THREE.Group(), x, y, z, parent, ry), n = Math.max(1, Math.round(w / .8)); const p = panel(w, h, ironMat(), 0, h / 2, 0, g, [0, 0, n, 1], true);
  box(w + .03, .03, .045, mat, 0, h - .012, 0, g); box(w, .016, .02, mat, 0, .02, 0, g); return p;
}

// ---------- building fronts ----------
const STONE = ['#fbf1de', '#f1e6d2', '#efe9de', '#f7ead2', '#e9dfcd'];
// After dark some of the eight have somebody still up. The rest are black.
const awake = (which) => drawing('veille' + which, 512, 512, (g) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); const all = rooms().image;
  for (const i of which) { const x = (i % 4) * 128, y = (i >> 2) * 256; g.save(); g.beginPath(); g.rect(x, y, 128, 256); g.clip(); g.drawImage(all, (i % 4) * 256, (i >> 2) * 512, 256, 512, x, y, 128, 256); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(x + 70, y + 60, 4, x + 64, y + 110, 190); q.addColorStop(0, 'rgba(255,196,110,.95)'); q.addColorStop(.35, 'rgba(214,138,66,.6)'); q.addColorStop(1, 'rgba(70,34,12,.25)'); g.fillStyle = q; g.fillRect(x, y, 128, 256); g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(20,10,5,.55)'; if (i % 3 !== 1) { g.fillRect(x + 78, y + 150, 34, 106); g.fillRect(x + 12, y + 196, 46, 60); } g.restore(); }
});
const PANES = () => plain('#ffffff', { map: rooms(), roughness: .06, envMapIntensity: 1.5, ...now.panes && { emissive: '#ffffff', emissiveMap: awake(now.panes), emissiveIntensity: now.win } });
const wood = () => plain('#e4dfd3', { roughness: .6 });
// A tall casement window standing on y: reveal, two leaves with glazing bars, and the room behind.
function casement(w, h, k, stone, parent, x, y, z, deep = .26, bars = true) {
  const g = at(new THREE.Group(), x, y, z, parent), f = wood();
  for (const s of [-1, 1]) { const p = panel(deep, h, stone, s * w / 2, h / 2, -deep / 2, g); p.rotation.y = -s * Math.PI / 2; metric(p.geometry, { ox: k }); }
  const t = panel(w, deep, stone, 0, h, -deep / 2, g); t.rotation.x = Math.PI / 2; metric(t.geometry); const b = panel(w, deep, stone, 0, 0, -deep / 2, g); b.rotation.x = -Math.PI / 2; metric(b.geometry);
  panel(w, h, PANES(), 0, h / 2, -deep, g, [(k % 4) / 4 + .004, ((k >> 2) % 2) / 2 + .004, (k % 4 + 1) / 4 - .004, ((k >> 2) % 2 + 1) / 2 - .004]);
  const B = (bw, bh, bx, by, d = .05) => box(bw, bh, d, f, bx, by, -deep + d / 2, g);
  B(.05, h, -w / 2 + .025, 0); B(.05, h, w / 2 - .025, 0); B(.085, h, 0, 0, .07); B(w, .06, 0, h - .06); B(w, .11, 0, 0);
  if (bars) for (let i = 1, n = Math.round(h / .62); i < n; i++) B(w, .028, 0, h * i / n, .035);
  return g;
}
const CORNICE = curve([[.0, 0], [.06, .02], [.07, .08], [.16, .13], [.18, .2], [.3, .22], [.31, .3], [.36, .34], [.37, .38]], 22);
const STRING = [[0, 0], [.03, .01], [.05, .05], [.09, .06], [.09, .1], [.02, .13]];

// A Haussmann building front: ashlar, tall windows, iron balconies on the 2nd and 5th floors, a zinc mansard.
export function facade(w, o = {}) {
  const g = new THREE.Group(), floors = o.floors || 6, fh = 3.2, ground = 4.2, H = ground + (floors - 1) * fh, r = rng((o.seed || 5) * 131 + 7);
  const stone = surface('ashlar', STONE[(o.seed || 0) % 5]), trim = surface('stone', '#ece2cf', { scale: .7 }), zinc = surface('zinc', '#aeb8c0', { metal: .55, side: THREE.DoubleSide }), ir = plain('#1b1c1d', { roughness: .5, metalness: .3 });
  const gap = o.shop || o.open, cols = Math.max(2, Math.floor(w / 1.7)), step = w / cols, X = c => -w / 2 + step * (c + .5), shopH = 3.75;
  // the wall, with a hole for every window
  const wall = new THREE.Shape([[-w / 2, gap ? shopH : 0], [w / 2, gap ? shopH : 0], [w / 2, H], [-w / 2, H]].map(p => new V2(...p)));
  const hole = (x, y, ww, wh, arch = 0) => { const p = new THREE.Path(); p.moveTo(x - ww / 2, y); p.lineTo(x - ww / 2, y + wh); p.lineTo(x + ww / 2, y + wh); p.lineTo(x + ww / 2, y); p.closePath(); wall.holes.push(p); };
  for (let f = 1; f < floors; f++) {
    const top = f === floors - 1, y = ground + (f - 1) * fh + .22, wh = top ? 2.0 : f === 1 ? 2.2 : 2.45, ww = 1.02, grand = f === 2 || f === floors - 2 + (floors > 5 ? 0 : 1);
    for (let c = 0; c < cols; c++) {
      const x = X(c); hole(x, y, ww, wh); casement(ww, wh, (r() * 8) | 0, stone, g, x, y, 0);
      // surround
      const S = at(new THREE.Group(), x, y, 0, g); for (const s of [-1, 1]) box(.13, wh + .02, .05, trim, s * (ww / 2 + .065), 0, .025, S); box(ww + .26, .15, .055, trim, 0, wh, .0275, S);
      if (f < 4) { run(ww + .42, [[0, 0], [.03, .01], [.06, .05], [.13, .06], [.14, .11], [.02, .14]], trim, 0, wh + .16, 0, S); for (const s of [-1, 1]) box(.1, .3, .11, trim, s * (ww / 2 + .08), wh - .12, .055, S); }
      if (f === 2 && c % 2 === 0) { const p = new THREE.Shape([[-.68, 0], [.68, 0], [0, .3]].map(q => new V2(...q))); put(metric(new THREE.ExtrudeGeometry(p, { depth: .12, bevelEnabled: false })), trim, 0, wh + .3, 0, S); } else box(.16, .22, .1, trim, 0, wh - .03, .05, S);
      if (!grand) { box(ww + .3, .07, .2, trim, 0, -.1, .08, S); if (r() < .8) railing(ww + .06, .62, ir, 0, -.02, .13, S); }
      if (r() < .13 && !grand) { const p = shrub(.7, .24, (r() * 9) | 0); at(p, 0, .02, .1, S); box(.7, .13, .16, plain('#7d4a33', { roughness: .8 }), 0, -.02, .1, S); }
    }
    if (grand) { // the running balcony, on stone brackets
      box(w, .1, .78, trim, 0, y - .14, .39, g); run(w, [[0, 0], [.02, .0], [.05, .06], [.06, .08]], trim, 0, y - .22, .7, g); railing(w - .04, .95, ir, 0, y - .04, .73, g); for (const s of [-1, 1]) railing(.72, .95, ir, s * (w / 2 - .02), y - .04, .37, g, Math.PI / 2);
      for (let c = 0; c <= cols; c++) { const s = new THREE.Shape(curve([[0, 0], [.5, 0], [.52, -.08], [.3, -.13], [.16, -.26], [.1, -.42], [0, -.44]], 20).map(p => new V2(...p))), b = new THREE.ExtrudeGeometry(s, { depth: .15, bevelEnabled: false }); b.translate(0, 0, -.075); b.rotateY(-Math.PI / 2); put(metric(b), trim, Math.max(-w / 2 + .1, Math.min(w / 2 - .1, -w / 2 + c * step)), y - .14, 0, g); }
    } else run(w, STRING, trim, 0, y - .24, 0, g);
  }
  // ground floor
  if (o.shop) at(shopfront(w, shopH, o.shop, o.seed || 1), 0, 0, 0, g); else if (!o.open) {
    const door = o.door ?? (cols >> 1);
    for (let c = 0; c < cols; c++) if (c === door) { hole(X(c), 0, 1.5, 3.1); const d = at(new THREE.Group(), X(c), 0, -.3, g), m = M.paint(['#24382f', '#4a2a20', '#22303f'][(o.seed || 0) % 3]); for (const s of [0, 1]) panelled(.74, 3.05, .07, m, [[.2, 1.0], [1.15, 2.9]], { stile: .12, faces: [1], parent: d }).position.x = s ? .005 : -.745; for (const s of [-1, 1]) { const p = panel(.3, 3.1, stone, s * .75, 1.55, .15, d); p.rotation.y = -s * Math.PI / 2; metric(p.geometry); } put(new THREE.SphereGeometry(.05, 16, 12), M.brass(), .1, 1.2, .09, d); frameSurround(1.5, 3.1, trim, X(c), g); } else { hole(X(c), 1.0, .98, 2.2); casement(.98, 2.2, (r() * 8) | 0, stone, g, X(c), 1.0, 0); frameSurround(.98, 2.2, trim, X(c), g, 1.0); for (let i = 0; i < 7; i++) cyl(.009, .009, 2.2, ir, X(c) - .42 + i * .14, 1.0, -.04, g, 6); }
    box(w, .55, .06, trim, 0, 0, .03, g); for (let i = 1; i < 7; i++) box(w, .018, .004, plain('#8d8474', { roughness: 1 }), 0, .55 + i * .5, .0, g);
  }
  const wg = new THREE.ShapeGeometry(wall); put(metric(wg, { ox: (o.seed || 0) * .7 }), stone, 0, 0, 0, g);
  for (const s of [-1, 1]) { const p = panel(1.6, H, stone, s * w / 2, H / 2, -.8, g, null, true); p.rotation.y = s * Math.PI / 2; metric(p.geometry); }
  const b0 = o.hollow ? shopH : 0, back = panel(w, H - b0, stone, 0, (H + b0) / 2, -.6, g, null, true); back.rotation.y = Math.PI; back.material = plain('#55504a');
  // cornice, gutter, mansard with standing seams, dormers, chimneys
  run(w, CORNICE, trim, 0, H - .02, 0, g); for (let x = -w / 2 + .15; x < w / 2; x += .42) box(.15, .12, .2, trim, x, H + .06, .14, g); box(w, .07, .12, zinc, 0, H + .36, .3, g);
  const mh = 2.5, lean = .85, y0 = H + .36, slope = [[-w / 2, y0, .12], [w / 2, y0, .12], [w / 2, y0 + mh, -lean], [-w / 2, y0 + mh, -lean]];
  const quad = (q, m) => { const b = new THREE.BufferGeometry(), t = [0, 1, 2, 0, 2, 3]; b.setAttribute('position', new THREE.Float32BufferAttribute(t.flatMap(k => q[k]), 3)); b.computeVertexNormals(); return put(metric(b), m, 0, 0, 0, g); };
  const slate = surface('zinc', o.seed % 3 === 1 ? '#5b6470' : '#a7b1ba', { metal: o.seed % 3 === 1 ? .1 : .5, side: THREE.DoubleSide }); quad(slope, slate); const y1 = y0 + mh; quad([[-w / 2, y1, -lean], [w / 2, y1, -lean], [w / 2, y1 + .55, -5], [-w / 2, y1 + .55, -5]], zinc);
  const L = Math.hypot(mh, lean + .12), ang = -Math.atan2(lean + .12, mh); for (let x = -w / 2 + .3; x < w / 2; x += .6) { const b = box(.022, L, .03, slate, x, 0, 0, g); b.position.set(x, y0 + mh / 2, (.12 - lean) / 2 + .015); b.rotation.x = ang; } run(w, [[0, 0], [.09, .0], [.1, .06], [.0, .1]], zinc, 0, y1 - .03, -lean, g);
  for (let c = 0; c < cols; c++) { const D = at(new THREE.Group(), X(c), y0 + .25, 0, g); casement(.82, 1.35, (r() * 8) | 0, trim, D, 0, .1, .06, .12); for (const s of [-1, 1]) { box(.16, 1.5, .14, trim, s * .49, 0, .06, D); const q = panel(.95, 1.5, zinc, s * .56, .75, -.4, D); q.rotation.y = s * Math.PI / 2; } const a = new THREE.Shape(); a.moveTo(-.66, 0); a.quadraticCurveTo(-.6, .32, 0, .4); a.quadraticCurveTo(.6, .32, .66, 0); const e = new THREE.ExtrudeGeometry(a, { depth: 1.05, bevelEnabled: false, curveSegments: 10 }); e.translate(0, 0, -.85); put(metric(e), zinc, 0, 1.48, 0, D); box(1.3, .08, .18, trim, 0, 1.45, .1, D); box(1.14, .1, .2, trim, 0, 0, .06, D); }
  const brick = surface('stone', '#b98d72', { scale: 1.4 }), potM = plain('#a9573a', { roughness: .85 });
  for (const s of [-1, 1]) { const n = 4 + ((r() * 3) | 0), l = n * .34 + .15, cx = s * (w / 2 - .25), z = -1.7 - r(); box(.45, 2.4 + r() * .6, l, brick, cx, y0 + 1.3, z, g); const ty = y0 + 1.3 + 2.4 + .55; box(.55, .1, l + .1, trim, cx, ty - .62 + .5, z, g); for (let i = 0; i < n; i++) turned([[.1, 0], [.085, .28], [.11, .34], [.1, .44], [.075, .44]], potM, cx, ty - .05, z - l / 2 + .25 + i * .34, g, 10, 8); }
  if (r() < .6) { const x = (r() - .5) * w * .6; cyl(.012, .012, 1.6, ir, x, y1 + .3, -2, g, 5); for (let i = 0; i < 5; i++) box(.5 - i * .06, .012, .012, ir, x, y1 + 1.2 + i * .15, -2, g); }
  cyl(.05, .05, H - .3, zinc, w / 2 - .09, .3, .07, g, 10);
  g.userData.height = H; return fuse(g);
}
function frameSurround(w, h, trim, x, g, y = 0) { for (const s of [-1, 1]) box(.14, h, .05, trim, x + s * (w / 2 + .07), y, .025, g); box(w + .28, .2, .06, trim, x, y + h, .03, g); box(.2, .3, .12, trim, x, y + h - .03, .06, g); if (y) box(w + .3, .1, .16, trim, x, y - .1, .08, g); }

// ---------- shops ----------
const INSIDE = {
  bread: { wall: '#7a5230', row: ['#c98a45', '#b8742f', '#dca763', '#8f5522'], round: 1 }, cafe: { wall: '#5a3422', row: ['#8a5a2e', '#2f4f36', '#c9c0a8', '#7a2a22'], bottles: 1 },
  books: { wall: '#6a4d30', row: ['#7b2e2a', '#2c4a6b', '#c49a47', '#3f5f3f', '#d9cdb5'], books: 1 }, pharm: { wall: '#c9d6cd', row: ['#ffffff', '#cfe3da', '#5fae86', '#e8efe9'], boxes: 1 }, flower: { wall: '#4b5a44', row: ['#c9506a', '#e7b94a', '#e9e2d4', '#8b5fa0', '#d9694a'], round: 1 },
};
const kindOf = n => /pharm/i.test(n) ? 'pharm' : /caf|brass/i.test(n) ? 'cafe' : /boul|from/i.test(n) ? 'bread' : /fleur/i.test(n) ? 'flower' : 'books';
const inside = kind => drawing('in' + kind, 1024, 512, (g) => {
  const I = INSIDE[kind], r = rng(kind.length * 9); g.fillStyle = I.wall; g.fillRect(0, 0, 1024, 512); const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, 'rgba(255,225,170,.35)'); q.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = q; g.fillRect(0, 0, 1024, 512);
  for (let s = 0; s < 4; s++) { const y = 110 + s * 92; g.fillStyle = 'rgba(30,18,10,.55)'; g.fillRect(20, y - 78, 984, 78); for (let x = 30; x < 990;) { g.fillStyle = I.row[(r() * I.row.length) | 0]; const w = I.books ? 6 + r() * 10 : I.bottles ? 12 + r() * 6 : 26 + r() * 30, h = I.books ? 44 + r() * 24 : I.bottles ? 56 + r() * 12 : 24 + r() * 34; if (I.round) { g.beginPath(); g.ellipse(x + w / 2, y - h / 2, w / 2, h / 2, 0, 0, 7); g.fill(); } else { g.fillRect(x, y - h, w, h); if (I.bottles) g.fillRect(x + w * .3, y - h - 10, w * .4, 12); } g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + w * .7, y - h, w * .3, h); x += w + 2 + r() * 5; } g.fillStyle = '#3a2413'; g.fillRect(10, y, 1004, 8); g.fillStyle = 'rgba(255,220,160,.25)'; g.fillRect(10, y, 1004, 2); }
});
const lettering = (name, bg, fg, w, h, font) => drawing(['sign', name, bg, w, h].join(), 1024, Math.round(1024 * h / w), (c, W, H) => {
  const r = rng(4); c.fillStyle = bg; c.fillRect(0, 0, W, H); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${r() * .025})`; c.fillRect(r() * W, r() * H, 20 + r() * 90, 1); }
  let s = H * .56; c.textAlign = 'center'; c.textBaseline = 'middle'; do { c.font = `600 ${s}px ${font || '"Cormorant Garamond", Georgia, serif'}`; s *= .94; } while (c.measureText(name).width > W * .86);
  c.fillStyle = 'rgba(0,0,0,.5)'; c.fillText(name, W / 2 + H * .025, H * .53 + H * .03); const q = c.createLinearGradient(0, H * .25, 0, H * .8); q.addColorStop(0, fg); q.addColorStop(.5, '#fff6da'); q.addColorStop(.55, fg); q.addColorStop(1, fg); c.fillStyle = q; c.fillText(name, W / 2, H * .53);
});
function shopfront(w, H, s, seed) {
  const g = new THREE.Group(), paint = M.paint(s.color || '#22382d', { rough: .9 }), kind = kindOf(s.name), r = rng(seed + 50), fg = s.fg || '#d8b566', dark = plain('#2a221b', { roughness: .9 });
  const base = .55, head = 2.75, W = w - .1, dw = 1.0, dx = W / 2 - 1.15, glass = M.glass(.12), D = .95;
  // fascia with the shop's name, and a cornice above it
  box(W, H - head - .1, .22, paint, 0, head, .11, g); run(W + .1, [[0, 0], [.03, .02], [.05, .08], [.12, .1], [.13, .16], [0, .2]], paint, 0, H - .16, .2, g); panel(W - .5, .56, plain('#ffffff', { map: lettering(s.name, s.color || '#22382d', fg, W - .5, .56), roughness: .42 }), 0, head + .42, .2235, g); put(frameGeo(W - .44, .62, [[0, 0], [.006, .012], [.02, .012], [.03, 0]]), paint, 0, head + .42, .221, g);
  // pillars
  const xs = [-W / 2 + .13, dx - dw / 2 - .1, dx + dw / 2 + .1, W / 2 - .13]; for (const x of xs) { box(.2, head, .24, paint, x, 0, .12, g); put(frameGeo(.13, head - base - .3, [[0, 0], [.004, .006], [.014, .006], [.02, 0]]), paint, x, base + .15 + (head - base - .3) / 2, .2405, g); rbox(.24, .14, .28, .01, paint, x, 0, .13, g); rbox(.24, .1, .28, .01, paint, x, head - .1, .13, g); }
  // the window: panelled base, slim bars, goods on show, and the lit room behind
  const x0 = xs[0] + .1, x1 = xs[1] - .1, ww = x1 - x0, cx = (x0 + x1) / 2, n = Math.max(1, Math.round(ww / 1.6));
  const bs = panelled(ww, base, .08, paint, [[.1, base - .09]], { cols: n * 2, stile: .08, faces: [1], parent: g }); bs.position.set(x0, 0, .13); box(ww, .05, .2, paint, cx, base, .12, g);
  for (let i = 1; i < n; i++) box(.045, head - base, .06, paint, x0 + ww * i / n, base, .13, g); box(ww, .04, .06, paint, cx, 2.25, .13, g);
  panel(ww, head - base, glass, cx, (base + head) / 2, .12, g); const lit = (s.lit ? 1.1 : now.day ? .5 : .06) * (now.shop || 1);
  const inn = plain('#ffffff', { map: inside(kind), roughness: .8, emissive: '#ffffff', emissiveMap: inside(kind), emissiveIntensity: lit * .55 }), wall = plain(INSIDE[kind].wall, { roughness: .9, emissive: INSIDE[kind].wall, emissiveIntensity: lit * .25 });
  panel(W, head - .2, inn, 0, (head + .2) / 2 - .1, -D, g, [0, 0, Math.max(1, Math.round(W / 5)), 1]); for (const q of [-1, 1]) { const p = panel(D + .1, head, wall, q * W / 2, head / 2, -D / 2, g); p.rotation.y = -q * Math.PI / 2; } const fl = panel(W, D + .1, dark, 0, .01, -D / 2, g); fl.rotation.x = -Math.PI / 2; const ce = panel(W, D + .1, wall, 0, head, -D / 2, g); ce.rotation.x = Math.PI / 2;
  const sill = box(ww, .04, .55, M.wood('#b88a5c'), cx, base, -.2, g);
  for (let x = x0 + .25; x < x1 - .1; x += kind === 'books' ? .3 : .34) { const y = base + .04, z = -.12 - r() * .2; goods(kind, r, x, y, z, g); }
  for (let i = 0; i < n * 2; i++) { const lx = x0 + ww * (i + .5) / (n * 2); cyl(.004, .004, .3, plain('#111'), lx, head - .3, -.35, g, 5); put(new THREE.SphereGeometry(.055, 10, 7), plain('#fff0d6', { emissive: '#ffcf90', emissiveIntensity: s.lit ? 7 * (now.shop || 1) : now.day ? .2 : 0 }), lx, head - .34, -.35, g); }
  // the door, set back a little
  const d = at(new THREE.Group(), dx, 0, .02, g); box(dw, .08, .3, surface('stone', '#d8d0c0'), 0, 0, .05, d); for (const q of [-1, 1]) box(.09, 2.2, .05, paint, q * (dw / 2 - .045), .08, 0, d); box(dw, .1, .05, paint, 0, 2.2, 0, d); box(dw - .18, .62, .045, paint, 0, .08, 0, d); put(frameGeo(dw - .3, .42, [[0, 0], [.006, .008], [.02, .008], [.03, 0]]), paint, 0, .4, .023, d); panel(dw - .18, 1.5, glass, 0, 1.45, 0, d); box(dw, .04, .06, paint, 0, 2.7, 0, d); panel(dw, .42, glass, 0, 2.5, 0, d); tube([[-dw / 2 + .13, .95, .03], [-dw / 2 + .13, .97, .08], [-dw / 2 + .13, 1.38, .08], [-dw / 2 + .13, 1.4, .03]], .011, M.brass(), d, 24, 8);
  if (s.awning) awning(W - .15, s.awning, g, H - .35 - .62);
  if (kind === 'pharm') { const c = at(new THREE.Group(), -W / 2 - .02, 3.1, .75, g, Math.PI / 2), e = plain('#0f6b41', { emissive: '#18c26e', emissiveIntensity: 2.2, roughness: .4 }); for (const [a, b] of [[.62, .2], [.2, .62]]) rbox(a, b, .1, .012, e, 0, -b / 2, 0, c); box(.04, .04, .75, M.iron(), -W / 2 - .02, 3.08, .38, g); }
  return g;
}
function goods(kind, r, x, y, z, g) {
  const pick = a => a[(r() * a.length) | 0];
  if (kind === 'books') { const b = rbox(.17, .24, .022, .002, plain(pick(['#7b2e2a', '#23405e', '#c49a47', '#e6dfcd', '#2f4a34']), { roughness: .6 }), x, y, z, g); b.rotation.x = -.22; b.rotation.y = (r() - .5) * .4; }
  else if (kind === 'bread') { const l = put(new THREE.SphereGeometry(1, 18, 12), plain(pick(['#b9752f', '#a5622a', '#c98d48']), { roughness: .8 }), x, y + .06, z, g); l.scale.set(.09 + r() * .06, .06, .09); if (r() < .5) for (let i = 0; i < 4; i++) { const b = put(new THREE.CapsuleGeometry(.03, .5, 6, 12), plain('#b87a38', { roughness: .8 }), x + .1 + i * .05, y + .28, z - .1, g); b.rotation.z = (r() - .5) * .2; } }
  else if (kind === 'flower') { turned([[0, 0], [.07, 0], [.1, .24], [.092, .24], [.06, .02]], surface('zinc', '#c0c8cc', { metal: .6 }), x, y, z, g, 20); const c = pick(['#c03a58', '#e2ad35', '#f0ebe0', '#7e4f96', '#d05a3a']); for (let i = 0; i < 12; i++) { const a = i * 2.4, R = .03 + .02 * Math.sqrt(i) * 1.6, h = .34 + r() * .1; tube([[x, y + .15, z], [x + Math.cos(a) * R, y + h, z + Math.sin(a) * R]], .003, plain('#4a6a35'), g, 1, 4); const f = put(new THREE.IcosahedronGeometry(.03, 0), plain(c, { roughness: .7 }), x + Math.cos(a) * R, y + h + .01, z + Math.sin(a) * R, g); f.scale.y = .7; } }
  else if (kind === 'cafe') turned([[0, 0], [.036, 0], [.038, .17], [.03, .21], [.013, .24], [.014, .3], [0, .3]], plain(pick(['#1f3a26', '#4a2a14', '#c9b27a']), { roughness: .08 }), x, y, z, g, 12, 9);
  else { const b = rbox(.09 + r() * .06, .12 + r() * .1, .06, .003, plain(pick(['#f2f4f0', '#cfe0d6', '#4f9c78', '#e6d3a8']), { roughness: .5 }), x, y, z, g); b.rotation.y = r() - .5; }
}
function awning(w, color, g, y) { // striped canvas on an iron frame, with a scalloped edge
  const map = drawing('awning' + color, 256, 256, (c) => { const r = rng(2); c.fillStyle = color; c.fillRect(0, 0, 256, 256); c.fillStyle = '#ece4d2'; for (let i = 0; i < 2; i++) c.fillRect(i * 128, 0, 64, 256); for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(60,45,30,${r() * .06})`; c.fillRect(r() * 256, r() * 256, 2, 10 + r() * 60); } }), m = surface('linen', '#ffffff', { map, span: [128 / 1, 4], side: THREE.DoubleSide }), out = 1.35, drop = .55, n = Math.round(w / .5), rep = w / .5;
  const uv = (q, a) => { const U = q.geometry.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * rep / 2, U.getY(i) * a); };
  uv(sheet(n * 4, 8, (u, v) => { const t = 1 - v, sag = Math.sin(t * Math.PI) * .035 * (1 - Math.abs(Math.sin(u * n / 2 * Math.PI)) * .6); return [(u - .5) * w, y + drop * (1 - t) - sag, .22 + out * t]; }, m, g), 1);
  uv(sheet(n * 8, 3, (u, v) => { const t = 1 - v; return [(u - .5) * w, y - t * (.13 + .07 * Math.abs(Math.sin(u * n * Math.PI))), .22 + out + .004 + Math.sin(u * n * 6.28) * .006 * t]; }, m, g), .2);
  const ir = plain('#26282a', { roughness: .5, metalness: .4 }); const b = cyl(.016, .016, w, ir, 0, y - w / 2 - .01, .22 + out - .01, g, 10); b.rotation.z = Math.PI / 2; for (const s of [-1, 1]) tube([[s * (w / 2 - .03), y - .02, .22 + out - .02], [s * (w / 2 - .03), y - .02, .22]], .013, ir, g, 1, 8);
}

// ---------- green things ----------
const LEAF = () => drawing('twig', 512, 512, (g) => { // a twig of plane leaves
  const r = rng(21); g.clearRect(0, 0, 512, 512); g.strokeStyle = '#5d5a38'; g.lineWidth = 5; g.beginPath(); g.moveTo(256, 508); g.quadraticCurveTo(240, 300, 262, 90); g.stroke();
  for (let i = 0; i < 17; i++) { const t = i / 17, y = 470 - t * 390, s = i % 2 ? 1 : -1, x = 256 + s * (34 + r() * 120 * (1 - t * .4)), R = 44 + r() * 22; g.strokeStyle = '#66683c'; g.lineWidth = 3; g.beginPath(); g.moveTo(253, y + 20); g.lineTo(x, y); g.stroke();
    g.save(); g.translate(x, y); g.rotate(s * (.9 + r() * .7) + (r() - .5)); const k = .72 + r() * .45, c = `rgb(${(96 * k) | 0},${(124 * k) | 0},${(48 * k) | 0})`; g.fillStyle = c; g.beginPath(); for (let a = 0; a <= 60; a++) { const q = a / 60 * TAU - Math.PI / 2, lobe = .62 + .38 * Math.pow(Math.abs(Math.cos(q * 2.5 + Math.PI / 4 * 0)), .8) - .1 * Math.abs(Math.sin(q * 11)); g.lineTo(Math.cos(q) * R * lobe, Math.sin(q) * R * lobe); } g.fill(); g.strokeStyle = 'rgba(205,215,140,.5)'; g.lineWidth = 2; for (const q of [-Math.PI / 2, -2.4, -.75, -3.1, .05]) { g.beginPath(); g.moveTo(0, R * .35); g.lineTo(Math.cos(q) * R * .8, Math.sin(q) * R * .8); g.stroke(); } g.restore(); }
});
const leafMat = (c = '#ffffff') => plain(c, { map: LEAF(), alphaTest: .4, side: THREE.DoubleSide, roughness: .62 });
function cards(list, mat, parent, centre) { // leaf cards whose normals point out of the crown, so light wraps round it
  const p = [], n = [], u = [], q = new THREE.Quaternion(), e = new THREE.Euler(), v = new V3(), c = new V3(...centre), nn = new V3();
  for (const [x, y, z, s, a, b, d] of list) { q.setFromEuler(e.set(a, b, d)); nn.set(x, y, z).sub(c).normalize(); for (const [i, j] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 0], [.5, 1], [-.5, 1]]) { v.set(i * s, j * s, (Math.abs(i) * -.18 + (j - .5) ** 2 * -.2) * s).applyQuaternion(q); p.push(x + v.x, y + v.y, z + v.z); n.push(nn.x * .8 + v.x * .3, nn.y * .8 + .25, nn.z * .8 + v.z * .3); u.push(i + .5, j); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.normalizeNormals(); return put(g, mat, 0, 0, 0, parent);
}
export function shrub(w, h, seed = 1, color = '#c3d6b0') {
  const g = new THREE.Group(), r = rng(seed * 77 + 5), l = []; for (let i = 0; i < 26 + w * 40; i++) l.push([(r() - .5) * w * .85, r() * h * .5, (r() - .5) * Math.min(.3, w * .4), h * (.6 + r() * .5), (r() - .5) * 1.5, r() * TAU, (r() - .5) * 1.3]); cards(l, leafMat(color), g, [0, -.1, 0]); return g;
}
export function tree(seed = 1) { // a street plane tree, about 7 m tall
  const g = new THREE.Group(), r = rng(Math.abs(seed) * 57 + 11), bark = surface('bark', '#c9bfa9', { ns: .8 }), tips = [];
  const grow = (p, dir, len, rad, depth) => {
    const pts = [p.clone()], d = dir.clone(), n = depth ? 4 : 5; for (let i = 0; i < n; i++) { d.x += (r() - .5) * .22; d.z += (r() - .5) * .22; d.y += depth ? .07 : 0; d.normalize(); pts.push(pts.at(-1).clone().addScaledVector(d, len / n)); }
    const c = new THREE.CatmullRomCurve3(pts), seg = depth > 1 ? 5 : 12, rs = [14, 9, 6, 4][depth], G = new THREE.TubeGeometry(c, seg, 1, rs), P = G.attributes.position, U = G.attributes.uv, q = new V3(), end = depth === 0 ? .62 : .5;
    for (let i = 0; i < P.count; i++) { const t = U.getX(i); c.getPointAt(t, q); const R = rad * (1 - t * (1 - end)) * (depth === 0 && t < .12 ? 1 + (1 - t / .12) ** 2 * .45 : 1); P.setXYZ(i, q.x + (P.getX(i) - q.x) * R, q.y + (P.getY(i) - q.y) * R, q.z + (P.getZ(i) - q.z) * R); U.setXY(i, U.getY(i) * Math.max(.3, Math.round(rad * TAU / .3) * .3), t * len); } G.computeVertexNormals(); put(G, bark, 0, 0, 0, g, depth < 3);
    if (depth >= 2) for (let i = 1; i <= 3; i++) tips.push(c.getPointAt(i / 3)); if (depth === 3) return;
    const kids = [5, 4, 3][depth]; for (let i = 0; i < kids; i++) { const t = depth ? .4 + .6 * (i + r() * .6) / kids : .78 + .22 * i / (kids - 1), a = i * 2.4 + r() * .8, s = depth ? .8 : .72 - i * .05, nd = d.clone().multiplyScalar(.75).add(new V3(Math.cos(a) * s, .12, Math.sin(a) * s)).normalize(); grow(c.getPointAt(Math.min(1, t)), nd, len * [.62, .62, .6][depth] * (.85 + r() * .3), rad * [.5, .52, .5][depth], depth + 1); }
  };
  grow(new V3(0, -.05, 0), new V3(0, 1, 0), 3.4, .17, 0);
  const l = [], many = quality.low ? 2 : 4; for (const t of tips) for (let i = 0; i < many; i++) l.push([t.x + (r() - .5) * .7, t.y + (r() - .5) * .6 - .1, t.z + (r() - .5) * .7, .55 + r() * .4, (r() - .5) * 2.2, r() * TAU, (r() - .5) * 2]); cards(l, leafMat(['#ffffff', '#e6f0c8', '#f3f3cf'][Math.abs(Math.round(seed)) % 3]), g, [0, 4.4, 0]);
  // the iron grate and the soil round the base
  const grate = drawing('grate', 256, 256, (c) => { c.clearRect(0, 0, 256, 256); c.strokeStyle = '#fff'; c.lineWidth = 5; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; c.beginPath(); c.moveTo(128 + Math.cos(a) * 46, 128 + Math.sin(a) * 46); c.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); c.stroke(); } for (const R of [44, 82, 120]) { c.lineWidth = 7; c.beginPath(); c.arc(128, 128, R, 0, 7); c.stroke(); } });
  put(new THREE.CircleGeometry(.72, 36).rotateX(-Math.PI / 2), surface('asphalt', '#6b5844', { scale: 2 }), 0, .003, 0, g, false); put(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), plain('#2d2f30', { alphaMap: grate, alphaTest: .4, roughness: .6, metalness: .4 }), 0, .012, 0, g, false);
  return fuse(g);
}

// ---------- street furniture ----------
const GREEN = () => M.paint('#23382e', { rough: .9 });
export function streetLamp() {
  const g = new THREE.Group(), m = GREEN();
  turned([[0, 0], [.2, 0], [.2, .06], [.165, .08], [.16, .3], [.175, .33], [.15, .37], [.11, .42], [.085, .6], [.1, .64], [.075, .7], [.058, .95], [.066, .98], [.052, 1.02], [.04, 2.5], [.055, 2.54], [.042, 2.6], [.034, 3.15], [.05, 3.2], [.03, 3.28], [0, 3.28]], m, 0, 0, 0, g, 24, 90);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; const f = put(new THREE.SphereGeometry(1, 8, 6), m, Math.cos(a) * .075, .8, Math.sin(a) * .075, g); f.scale.set(.012, .15, .012); } const bar = cyl(.014, .014, .62, m, 0, 2.62, 0, g, 10); bar.rotation.z = Math.PI / 2; bar.position.y = 2.75; for (const s of [-1, 1]) put(new THREE.SphereGeometry(.026, 12, 8), m, s * .31, 2.75, 0, g);
  // the four-sided lantern
  const L = at(new THREE.Group(), 0, 3.28, 0, g, Math.PI / 4), four = (rb, rt, h, y, mat, open = false) => { const q = new THREE.CylinderGeometry(rt * Math.SQRT2, rb * Math.SQRT2, h, 4, 1, open, Math.PI / 4); const b = q.toNonIndexed(); b.computeVertexNormals(); return put(metric(b), mat, 0, y + h / 2, 0, L); };
  four(.06, .1, .05, 0, m); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a) * Math.SQRT2, s = Math.sin(a) * Math.SQRT2; tube([[c * .1, .05, s * .1], [c * .19, .5, s * .19]], .009, m, L, 1, 6); }
  const on = now.lamps; g.userData.lantern = true;
  const gl = four(.1, .19, .45, .05, plain('#f4ead0', { transparent: true, opacity: .35, roughness: .15, side: THREE.DoubleSide, depthWrite: false, ...on && { emissive: '#ffae5a', emissiveIntensity: 2.4 } }), true); gl.castShadow = false; four(.205, .2, .03, .5, m); four(.2, .07, .16, .53, m); four(.09, .075, .06, .69, m); turned([[0, 0], [.03, 0], [.02, .03], [.035, .06], [.01, .1], [0, .13]], m, 0, .75, 0, L, 14); put(new THREE.SphereGeometry(on ? .06 : .045, 14, 10), plain('#fff4dd', { roughness: .3, ...on && { emissive: '#ffc27a', emissiveIntensity: 40 } }), 0, .26, 0, L); cyl(.012, .012, .16, m, 0, .05, 0, L, 8);
  return fuse(g);
}
const posters = (kind, i) => drawing('poster' + kind + i, 512, 768, (x) => {
  const r = rng(i * 13 + kind.length), P = [['#e6d6ac', '#1d1a17', '#b5402c'], ['#a83a2c', '#f2e6cc', '#e2b445'], ['#27566f', '#f0e6cf', '#d98b3a'], ['#d9b04c', '#22201d', '#7a2f26'], ['#e9e3d6', '#26303c', '#5b7f6a'], ['#2c2a33', '#ece2cc', '#c25a48']][i % 6]; x.fillStyle = P[0]; x.fillRect(0, 0, 512, 768); x.fillStyle = P[1]; x.textAlign = 'center';
  const T = [['CONCERT', 'Salle Pleyère', 'vendredi 20 h'], ['THÉÂTRE', 'Le Misanthrope', 'tous les soirs'], ['EXPOSITION', 'Les Chats de Paris', 'entrée libre'], ['CIRQUE', 'Le Grand Chapiteau', 'jusqu’au 8 mars'], ['CINÉMA', 'La Ligne 38', 'en salle mercredi'], ['OPÉRA', 'La Nuit Bleue', 'première le 12']][i % 6];
  x.save(); x.translate(256, 420); if (i % 6 === 2) { x.beginPath(); x.ellipse(0, 70, 110, 150, 0, 0, 7); x.arc(0, -120, 82, 0, 7); x.moveTo(-76, -150); x.lineTo(-70, -250); x.lineTo(-14, -196); x.moveTo(76, -150); x.lineTo(70, -250); x.lineTo(14, -196); x.fill(); x.fillStyle = P[2]; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 32, -128, 15, 19, 0, 0, 7); x.fill(); } } else { for (let k = 0; k < 16; k++) { x.fillStyle = P[1 + (k % 2)]; x.globalAlpha = .85; x.beginPath(); if (i % 2) { const a = k / 16 * TAU; x.moveTo(0, 0); x.arc(0, 0, 190, a, a + TAU / 32); } else x.arc((r() - .5) * 280, (r() - .5) * 260, 20 + r() * 80, 0, 7); x.fill(); } } x.restore();
  x.globalAlpha = 1; x.fillStyle = P[1]; x.font = '700 76px Georgia'; let s = 76; while (x.measureText(T[0]).width > 460) x.font = `700 ${--s}px Georgia`; x.fillText(T[0], 256, 104); x.font = 'italic 44px Georgia'; x.fillText(T[1], 256, 690); x.font = '28px Georgia'; x.fillText(T[2], 256, 734);
  for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(${k % 2 ? '255,255,255' : '60,45,30'},${r() * .1})`; x.fillRect(r() * 512, r() * 768, 1 + r() * 2, r() * 200); }
});
export function kiosk() { // the old eight-sided newspaper kiosk with its dome
  const g = new THREE.Group(), m = GREEN(), S = 8, R = .95, side = 2 * R * Math.tan(Math.PI / S);
  const oct = (r0, r1, h, y, mat = m) => { const q = new THREE.CylinderGeometry(r1 / Math.cos(Math.PI / S), r0 / Math.cos(Math.PI / S), h, S, 1, false, Math.PI / S).toNonIndexed(); q.computeVertexNormals(); return put(metric(q), mat, 0, y + h / 2, 0, g); };
  oct(R + .06, R + .04, .12, 0); oct(R - .06, R - .06, 2.2, .1, plain('#17231d', { roughness: .9 })); oct(R + .02, R + .02, .1, 2.22); oct(R + .22, R + .26, .05, 2.42); oct(R + .02, R + .22, .1, 2.32);
  turned([[1.18, 0], [1.1, .1], [.85, .32], [.66, .42], [.5, .5], [.42, .66], [.2, .84], [.09, .9], [.07, .98], [.11, 1.04], [.05, 1.12], [.015, 1.4], [0, 1.4]], surface('zinc', '#51675a', { metal: .3 }), 0, 2.46, 0, g, 32, 60); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU, C = curve([[1.13, .1], [.86, .33], [.67, .435], [.51, .515], [.43, .675], [.21, .85]], 16); tube(C.map(p => [Math.cos(a) * p[0], 2.46 + p[1], Math.sin(a) * p[0]]), .014, m, g, 30, 6); }
  const cols = ['#c8463a', '#e4c25a', '#2f6d8f', '#f1ede2', '#7c3d6e', '#3a8f63', '#26262a', '#d98b5a'], r = rng(6), mag = k => drawing('mag' + k, 128, 176, (x) => { x.fillStyle = cols[k]; x.fillRect(0, 0, 128, 176); x.fillStyle = k === 3 || k === 1 ? '#1c1c1c' : '#fff'; x.font = '700 30px Georgia'; x.textAlign = 'center'; x.fillText(['LUNE', 'PARIS', 'CARTE', 'JARDIN', 'SCÈNE', 'VÉLO', 'FILM', 'TABLE'][k], 64, 34, 116); const q = x.createRadialGradient(64, 100, 6, 64, 110, 60); q.addColorStop(0, 'rgba(255,230,190,.9)'); q.addColorStop(1, 'rgba(60,40,40,.35)'); x.fillStyle = q; x.beginPath(); x.ellipse(64, 108, 40, 50, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 4; i++) x.fillRect(8, 128 + i * 9, 30 + r() * 40, 4); });
  for (let i = 0; i < S; i++) {
    const a = i / S * TAU, F = at(new THREE.Group(), Math.sin(a) * R, 0, Math.cos(a) * R, g, a); for (const s of [-1, 1]) { box(.05, 2.12, .05, m, s * (side / 2 - .01), .12, -.02, F); }
    if (Math.cos(a) > .5) { // the open front: racks of magazines and a counter of papers
      for (let y = 0; y < 5; y++) { const n = 3; for (let k = 0; k < n; k++) { const p = panel(.2, .27, plain('#ffffff', { map: mag((r() * 8) | 0), roughness: .35 }), -.22 + k * .22, 1.02 + y * .235, -.02 - y * .012, F); p.rotation.x = -.16; } box(side - .08, .02, .05, m, 0, .87 + y * .235, 0, F); }
      box(side + .02, .04, .36, m, 0, .78, .14, F); for (let k = 0; k < 3; k++) { const st = rbox(.2, .05 + r() * .06, .27, .002, plain('#e4dfd2', { roughness: .95 }), -.23 + k * .23, .82, .15, F); st.rotation.y = (r() - .5) * .1; } panelled(side - .06, .62, .04, m, [[.1, .52]], { stile: .07, faces: [1], parent: F, cols: 1 }).position.set(-side / 2 + .03, .12, 0);
    } else { panelled(side - .06, 2.05, .04, m, [[.1, .72]], { stile: .06, faces: [1], parent: F }).position.set(-side / 2 + .03, .14, -.01); panel(side - .17, 1.12, plain('#ffffff', { map: posters('k', i), roughness: .4 }), 0, 1.48, .016, F); put(frameGeo(side - .12, 1.18, [[0, 0], [0, .014], [.02, .014], [.025, .004]]), m, 0, 1.48, .012, F); }
    if (Math.cos(a) > .9) { panel(side - .06, .17, plain('#ffffff', { map: lettering('JOURNAUX', '#23382e', '#e2cf9a', side - .06, .17), roughness: .5 }), 0, 2.27, .035, F); }
  }
  return fuse(g);
}
export function column() { // an advertising column with invented posters
  const g = new THREE.Group(), m = GREEN(), R = .62;
  turned([[0, 0], [.74, 0], [.74, .1], [.7, .14], [.7, .34], [.66, .4], [.655, .46]], m, 0, 0, 0, g, 40); cyl(R, R, 2.4, m, 0, .4, 0, g, 40); turned([[.64, 2.72], [.68, 2.76], [.72, 2.82], [.8, 2.86], [.82, 2.94], [.7, 2.98], [.6, 3.0]], m, 0, 0, 0, g, 40);
  turned([[.72, 2.97], [.7, 3.05], [.56, 3.2], [.44, 3.27], [.36, 3.32], [.3, 3.45], [.2, 3.56], [.08, 3.6], [.06, 3.66], [.09, 3.71], [.03, 3.78], [0, 3.92]], surface('zinc', '#51675a', { metal: .3 }), 0, 0, 0, g, 40, 60);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; const c = put(new THREE.CylinderGeometry(R + .006, R + .006, 1.0 + (i % 2) * .75, 14, 1, true, a + .025, TAU / 6 - .05), plain('#ffffff', { map: posters('c', i), roughness: .75 }), 0, i % 2 ? 1.6 : 1.95, 0, g); if (!(i % 2)) put(new THREE.CylinderGeometry(R + .006, R + .006, .75, 14, 1, true, a + .025, TAU / 6 - .05), plain('#ffffff', { map: posters('c', i + 3), roughness: .75 }), 0, .98, 0, g); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; put(new THREE.SphereGeometry(.035, 10, 8), m, Math.cos(a) * .8, 2.9, Math.sin(a) * .8, g); }
  return fuse(g);
}
export function bench() { // slatted, on cast-iron legs
  const g = new THREE.Group(), w = surface('oak', '#4d6b57', { rough: .9 }), ir = M.iron();
  for (const s of [-1, 1]) { const x = s * .78; tube([[x, 0, .22], [x, .2, .16], [x, .42, .2], [x, .435, 0], [x, .42, -.2]], .017, ir, g, 24, 8); tube([[x, 0, -.24], [x, .2, -.15], [x, .42, -.2], [x, .62, -.25], [x, .88, -.3]], .017, ir, g, 24, 8); tube([[x, .2, .16], [x, .26, 0], [x, .2, -.15]], .012, ir, g, 16, 7); for (const z of [.22, -.24]) rbox(.05, .02, .09, .006, ir, x, 0, z, g); }
  for (let i = 0; i < 5; i++) rbox(1.8, .028, .072, .008, w, 0, .44, -.18 + i * .092, g); for (let i = 0; i < 3; i++) { const b = rbox(1.8, .08, .024, .008, w, 0, .56 + i * .11, -.245 - i * .018, g); b.rotation.x = -.16; }
  return g;
}
export function planter(w = 1, d = .5) {
  const g = new THREE.Group(), m = model('planter.box-long', { fit: [w, .45, d] }); if (m) g.add(m); else rbox(w, .45, d, .02, M.wood('#8a7256'), 0, 0, 0, g);
  put(new THREE.PlaneGeometry(w - .1, d - .1).rotateX(-Math.PI / 2), surface('asphalt', '#5a4836', { scale: 3 }), 0, .4, 0, g, false); const s = shrub(w, .46, Math.round(w * 10), '#b6c8a0'); s.position.y = .38; g.add(s); const s2 = shrub(w * .9, .3, Math.round(w * 10) + 3, '#d8dfb4'); s2.position.set(0, .38, .06); g.add(s2); return g;
}
export function scooter(color = '#93b3bd') {
  const g = new THREE.Group(), body = plain(color, { roughness: .22, metalness: .1, clearcoat: 1, clearcoatRoughness: .08 }), tyre = surface('rubber', '#1d1d1e'), ch = M.chrome(), seat = M.leather('#2b2320');
  const ball = (sx, sy, sz, x, y, z, m = body) => { const b = put(new THREE.SphereGeometry(1, 28, 18), m, x, y, z, g); b.scale.set(sx, sy, sz); return b; };
  for (const z of [-.5, .56]) { const w = put(new THREE.TorusGeometry(.17, .052, 14, 36), tyre, 0, .22, z, g); w.rotation.y = Math.PI / 2; const h = cyl(.115, .115, .05, ch, 0, .195, z, g, 24); h.rotation.z = Math.PI / 2; h.position.y = .22; }
  ball(.17, .2, .4, 0, .48, -.42); for (const s of [-1, 1]) ball(.1, .145, .27, s * .135, .42, -.42); // tail and cowls
  sheet(18, 26, (u, v) => { const t = v * 1.5, a = (u - .5) * 2, y = t < .5 ? .235 : .235 + (t - .5) * .72, z = t < .5 ? -.12 + t * .84 : .3 + Math.sin(Math.min(1, (t - .5) * 3) * 1.57) * .1 + (t - .5) * .06; return [a * (t < .5 ? .17 : .215 - Math.max(0, t - .9) * .16), y, z - a * a * (t < .5 ? 0 : .06)]; }, plain(color, { roughness: .22, clearcoat: 1, side: THREE.DoubleSide }), g);
  ball(.075, .1, .2, 0, .36, .56); const st = tube([[0, .32, .55], [0, .7, .45], [0, .98, .37]], .026, body, g, 12, 12); ball(.09, .075, .1, 0, 1.0, .37); const l = put(new THREE.SphereGeometry(.055, 20, 14), plain('#f3f0e2', { roughness: .05 }), 0, 1.005, .43, g); l.scale.z = .6; put(new THREE.TorusGeometry(.056, .008, 8, 28), ch, 0, 1.005, .445, g);
  for (const s of [-1, 1]) { tube([[0, 1.01, .35], [s * .14, 1.03, .33], [s * .3, 1.0, .24]], .013, ch, g, 14, 8); tube([[s * .21, 1.02, .3], [s * .32, .995, .23]], .02, plain('#1c1c1c', { roughness: .8 }), g, 2, 10); tube([[s * .2, 1.03, .32], [s * .25, 1.16, .33]], .004, ch, g, 2, 6); const m = put(new THREE.CylinderGeometry(.045, .045, .012, 22), ch, s * .26, 1.19, .33, g); m.rotation.x = Math.PI / 2; }
  const s1 = rbox(.24, .09, .58, .045, seat, 0, .665, -.38, g); s1.rotation.x = .04; const pl = panel(.17, .11, plain('#f1efe6', { map: lettering('ML-038-PA', '#f1efe6', '#20242a', .17, .11, 'Arial, sans-serif') }), 0, .42, -.83, g); pl.rotation.y = Math.PI; ball(.035, .03, .02, 0, .56, -.81, plain('#a3201a', { roughness: .1 })); tube([[.12, .2, -.3], [.14, .19, -.7]], .028, ch, g, 2, 12); tube([[-.05, .2, .02], [-.2, .02, .06]], .012, ch, g, 1, 8);
  return fuse(g);
}

// ---------- the sky ----------
// o: the level's hour from night.js, or { sun } for the painted daytime sky
export function sky(scene, o = {}) {
  if (o.sky) return nightSky(scene, o, quality.low);
  const map = picture('art/pictures/sky.webp', { wrap: true }), m = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, depthWrite: false, fog: false }));
  m.material.color.setScalar(2.6); if (o.sun) m.rotation.y = Math.atan2(o.sun[0], o.sun[2]); /* the painted sun sits at +z */ m.renderOrder = -1; m.frustumCulled = false; m.userData.sky = true; m.userData.dynamic = true; scene.add(m); return m;
}

// ---------- more of the street ----------
// Worn road paint, lying just above the ground. paint(ctx, w, h) draws in white.
export function marking(w, d, key, paint, x, y, z, parent, ry = 0) {
  const long = d > w * 8;   // a line down a platform: one stretch of it, repeated
  const map = drawing('mark' + key, long ? 128 : 512, long ? 1024 : Math.max(64, Math.round(512 * d / w)), (c, W, H) => { const r = rng(key.length * 7 + 3); c.clearRect(0, 0, W, H); c.fillStyle = c.strokeStyle = '#e9e6dc'; paint(c, W, H); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < W * H / 260; i++) { c.fillStyle = `rgba(0,0,0,${r() * .8})`; const s = r() ** 3 * 9 + .6; c.fillRect(r() * W, r() * H, s, s * (.4 + r())); } });
  const g = new THREE.PlaneGeometry(w, d); if (long) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * d / w / 8); } g.rotateX(-Math.PI / 2); const m = put(g, plain('#ffffff', { map, alphaTest: .45, roughness: .75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), x, y, z, parent, false); m.receiveShadow = true; m.rotation.y = ry; return m;
}
export function manhole(x, y, z, parent) {
  const map = drawing('regard', 256, 256, (c) => { c.fillStyle = '#4c4b49'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#2b2a29'; c.lineWidth = 6; for (const r of [122, 104, 60]) { c.beginPath(); c.arc(128, 128, r, 0, 7); c.stroke(); } c.fillStyle = '#6d6b67'; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) if ((i + j) % 2 && Math.hypot(i * 16 - 120, j * 16 - 120) < 98) c.fillRect(i * 16, j * 16, 10, 10); c.fillStyle = '#4c4b49'; c.fillRect(70, 108, 116, 40); c.fillStyle = '#8a8780'; c.font = '700 26px Arial'; c.textAlign = 'center'; c.fillText('PARIS', 128, 138); });
  const m = put(new THREE.CircleGeometry(.36, 40), plain('#ffffff', { map, roughness: .5, metalness: .4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), x, y, z, parent, false); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}
export function bollard(x, y, z, parent) { return turned([[0, 0], [.055, 0], [.055, .05], [.036, .07], [.034, .78], [.05, .8], [.05, .83], [.03, .85], [.052, .89], [.054, .94], [.03, .985], [0, .99]], plain('#3b2f28', { roughness: .45, metalness: .3 }), x, y, z, parent, 18, 22); }
export function bin() { // a green hoop with a clear green sack
  const g = new THREE.Group(), gr = plain('#3e5a47', { roughness: .4, metalness: .3 }); cyl(.03, .036, 1.12, gr, 0, 0, -.2, g, 14); rbox(.4, .05, .05, .01, gr, 0, .98, -.2, g); const t = put(new THREE.TorusGeometry(.19, .014, 10, 36), gr, 0, .98, .02, g); t.rotation.x = Math.PI / 2;
  sheet(40, 12, (u, v) => { const a = u * Math.PI * 2, k = 1 - .16 * Math.sin(v * 3) - Math.max(0, .18 - v) * 2.4, w = 1 + .05 * Math.sin(a * 7 + v * 9) + .03 * Math.sin(a * 13 - v * 14); return [Math.cos(a) * .185 * k * w, .22 + v * .76, .02 + Math.sin(a) * .185 * k * w]; }, plain('#8fb79b', { roughness: .22, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide }), g); put(new THREE.SphereGeometry(.13, 16, 10), plain('#b9b2a2', { roughness: .9 }), 0, .4, .02, g).scale.y = .8; return g;
}
export function bicycle(color = '#2f5d50') { // a town bike leaning on its stand; it points along +x
  const g = new THREE.Group(), p = plain(color, { roughness: .25, clearcoat: .8 }), ch = M.chrome(), rub = plain('#1a1a1b', { roughness: .8 }), hide = M.leather('#6b4226'); const F = [.52, .34], R = [-.52, .34], BB = [-.06, .28], ST = [-.18, .76], HD = [.36, .82];
  for (const [x, y] of [F, R]) { const w = at(new THREE.Group(), x, y, 0, g); put(new THREE.TorusGeometry(.33, .015, 10, 56), rub, 0, 0, 0, w); put(new THREE.TorusGeometry(.313, .008, 8, 56), ch, 0, 0, 0, w); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, b = a + (i % 2 ? .5 : -.5); tube([[Math.cos(b) * .02, Math.sin(b) * .02, i % 2 ? .025 : -.025], [Math.cos(a) * .31, Math.sin(a) * .31, 0]], .001, ch, w, 1, 3); } const h = cyl(.018, .018, .08, ch, 0, 0, 0, w, 12); h.rotation.x = Math.PI / 2; h.position.y = 0;
    const m = new THREE.TorusGeometry(.355, .024, 6, 28, x > 0 ? 1.9 : 2.5); m.rotateZ(x > 0 ? .9 : .7); m.scale(1, 1, 1.1); put(m, p, x, y, 0, g); }
  const T = (a, b, r, m = p, z0 = 0, z1 = 0) => tube([[...a, z0], [...b, z1]], r, m, g, 1, 10); T(BB, ST, .016); T(BB, [.37, .7], .018); T([-.12, .5], [.365, .78], .015); T([.34, .9], [.39, .64], .018); for (const s of [-1, 1]) { T([.39, .64], F, .011, p, 0, s * .045); T(BB, R, .009, p, s * .03, s * .05); T(ST, R, .008, p, s * .015, s * .05); }
  T(ST, [-.215, .92], .012, ch); tube([[-.36, .955, 0], [-.2, .94, 0], [-.05, .945, 0]], .03, hide, g, 10, 10); { const s = put(new THREE.SphereGeometry(.1, 20, 12), hide, -.28, .935, 0, g); s.scale.set(1.1, .35, .95); } T([.345, .88], [.325, 1.0], .012, ch); tube([[.16, 1.0, -.28], [.27, 1.03, -.26], [.35, 1.01, -.1], [.35, 1.01, .1], [.27, 1.03, .26], [.16, 1.0, .28]], .011, ch, g, 26, 8); for (const s of [-1, 1]) tube([[.13, .995, s * .285], [.23, 1.02, s * .272]], .016, hide, g, 2, 10);
  const c = cyl(.085, .085, .006, ch, BB[0], 0, .05, g, 28); c.rotation.x = Math.PI / 2; c.position.y = BB[1]; T(BB, [.1, .24], .008, ch, .06, .07); T(BB, [-.22, .32], .008, ch, -.06, -.07); rbox(.09, .02, .08, .006, rub, .1, .23, .11, g); rbox(.09, .02, .08, .006, rub, -.22, .31, -.11, g); T([-.3, .3], [-.36, .02], .008, ch, .05, .14); const l = turned([[0, 0], [.04, 0], [.035, .05], [0, .07]], ch, .43, .84, 0, g, 18); l.rotation.z = Math.PI / 2;
  for (let i = 0; i < 3; i++) T([-.75, .72], [-.3, .72], .005, ch, (i - 1) * .05, (i - 1) * .05); T([-.68, .72], R, .005, ch, .05, .05); T([-.68, .72], R, .005, ch, -.05, -.05); return g;
}
export function rack(n = 3) { const g = new THREE.Group(), m = plain('#8e9295', { roughness: .35, metalness: .7 }); for (let i = 0; i < n; i++) tube([[i * .9, 0, -.35], [i * .9, .68, -.35], [i * .9, .76, -.27], [i * .9, .76, .27], [i * .9, .68, .35], [i * .9, 0, .35]], .024, m, g, 30, 10); return g; }
// Ripples for the river, as a normal map that tiles.
export const ripples = () => drawing('ripples', 256, 256, (c) => { const r = rng(5), W = []; for (let i = 0; i < 26; i++) { const k = 2 + r() * 15, a = r() * 6.28; W.push([Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), r() * 6.28, 1 / (2 + k)]); } const d = c.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { let u = 0, v = 0; for (const [a, b, p, s] of W) { const q = Math.cos((a * x + b * y) / 256 * 6.2832 + p) * s; u += q * a; v += q * b; } const o = (y * 256 + x) * 4; d.data[o] = 128 - u * 16; d.data[o + 1] = 128 + v * 16; d.data[o + 2] = 250; d.data[o + 3] = 255; } c.putImageData(d, 0, 0); }, false);
// The tower, far away: four lattice legs that lean together, three platforms, and the mast.
export function eiffel() {
  const g = new THREE.Group(), R = [[0, 62], [57, 34], [115, 19], [190, 10], [276, 5], [300, 3]], W = [[0, 25], [57, 15], [115, 9.5], [190, 10], [276, 5], [300, 3]];
  const wide = (t, h) => { let i = 0; while (i < t.length - 2 && h > t[i + 1][0]) i++; const k = (h - t[i][0]) / (t[i + 1][0] - t[i][0]); return t[i][1] * (t[i + 1][1] / t[i][1]) ** k; };
  const lattice = drawing('treillis', 256, 256, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#fff'; c.lineWidth = 34; c.strokeRect(0, 0, 256, 256); c.lineWidth = 20; c.beginPath(); c.moveTo(0, 0); c.lineTo(256, 256); c.moveTo(256, 0); c.lineTo(0, 256); c.stroke(); c.lineWidth = 9; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 64, 128); c.lineTo(i * 64, 256); c.stroke(); } });
  const iron = plain('#6e5a48', { roughness: .8, alphaMap: lattice, alphaTest: .35, side: THREE.DoubleSide }), solid = plain('#64513f', { roughness: .8 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (let f = 0; f < 4; f++) sheet(1, 40, (u, v) => { const h = v * 300, r = wide(R, h), w = Math.min(wide(W, h), r), q = u, e = [[q, 0], [1, q], [1 - q, 1], [0, 1 - q]][f]; return [a * (r - e[0] * w), h, b * (r - e[1] * w)]; }, iron, g, 1, 26);
  for (const [h, w, t] of [[57, 74, 6], [115, 42, 5], [276, 14, 5]]) { box(w, t, w, iron, 0, h - t, 0, g); box(w + 2, 1.6, w + 2, solid, 0, h, 0, g); }
  for (let i = 0; i < 4; i++) { const arch = new THREE.Mesh(new THREE.TorusGeometry(37, 2.2, 6, 40, Math.PI), solid); arch.position.set(i % 2 ? 0 : (i - 1) * 52, 14, i % 2 ? (i - 2) * 52 : 0); arch.rotation.y = i % 2 ? 0 : Math.PI / 2; g.add(arch); }
  turned([[2.6, 0], [3.4, 6], [1.2, 12], [.5, 30], [0, 31]], solid, 0, 300, 0, g, 10); return g;
}
