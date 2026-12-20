// Furniture and fittings. Each builder returns { g, col, top, hide, tag } where
//   g    : the object (its origin is on the floor, facing +z),
//   col  : collision boxes in its own space [[minx,miny,minz],[maxx,maxy,maxz]] (things you can stand on use their top),
//   hide : boxes Pépin can hide in or under,
//   tag  : anything the game needs to find later (a mirror, the glass of water, the door handle...).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M, std, marbleTex, rugTex, rng } from './materials.js';

const TAU = Math.PI * 2;

export function rbox(w, h, d, r, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2) * 0.999), mat);
  m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
export function box(w, h, d, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
export function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, parent, seg = 24) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
export function lathe(profile, mat, x = 0, y = 0, z = 0, parent, seg = 32) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(p[0], p[1])), seg), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
const B = (x0, y0, z0, x1, y1, z1) => [[x0, y0, z0], [x1, y1, z1]];
const out = (g, col = [], extra = {}) => ({ g, col, ...extra });

// ---------- living room ----------
export function sofa(o = {}) {
  const g = new THREE.Group(), w = o.w || 2.1, d = .92;
  const fab = M.fabric(o.color || '#6f7b58'), wood = M.darkWood();
  for (const s of [-1, 1]) for (const z of [-.35, .35]) cyl(.025, .02, .12, wood, s * (w / 2 - .1), 0, z, g, 10);
  rbox(w, .22, d, .05, fab, 0, .12, 0, g);                           // base
  rbox(w, .52, .24, .09, fab, 0, .3, -d / 2 + .12, g);                // back
  for (const s of [-1, 1]) rbox(.2, .32, d, .09, fab, s * (w / 2 - .1), .3, 0, g); // arms
  const n = 3, cw = (w - .44) / n;
  for (let i = 0; i < n; i++) {
    rbox(cw - .02, .13, d - .3, .06, fab, -w / 2 + .22 + cw * (i + .5), .34, .06, g);   // seat cushions
    rbox(cw - .04, .4, .16, .08, fab, -w / 2 + .22 + cw * (i + .5), .46, -d / 2 + .3, g); // back cushions
  }
  const throwM = M.fabric(o.throw || '#c8b27c');
  rbox(.5, .12, .14, .05, throwM, w / 2 - .45, .47, -d / 2 + .4, g).rotation.z = .4;
  return out(g, [B(-w / 2, 0, -d / 2, w / 2, .47, d / 2), B(-w / 2, 0, -d / 2, w / 2, .82, -d / 2 + .25)], { hide: [B(-w / 2 + .1, 0, -d / 2 + .1, w / 2 - .1, .12, d / 2 - .05)] });
}

export function armchair(o = {}) {
  const g = new THREE.Group(), fab = M.fabric(o.color || '#8c3b2e'), wood = M.darkWood();
  for (const [x, z] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) {
    const l = cyl(.02, .015, .2, wood, x, 0, z, g, 10); l.rotation.z = x * .25; l.rotation.x = -z * .25;
  }
  rbox(.74, .2, .78, .06, fab, 0, .18, 0, g);
  rbox(.68, .14, .62, .06, fab, 0, .36, .06, g);
  rbox(.72, .6, .2, .1, fab, 0, .3, -.32, g).rotation.x = -.12;
  for (const s of [-1, 1]) rbox(.12, .3, .72, .06, fab, s * .33, .32, 0, g);
  return out(g, [B(-.38, 0, -.4, .38, .5, .4), B(-.38, 0, -.42, .38, .9, -.22)]);
}

export function coffeeTable(o = {}) {
  const g = new THREE.Group(), wood = M.wood(), w = o.w || 1.05, d = o.d || .55;
  rbox(w, .05, d, .015, wood, 0, .38, 0, g);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(.022, .018, .38, wood, x * (w / 2 - .06), 0, z * (d / 2 - .06), g, 12);
  rbox(w - .14, .02, d - .14, .01, wood, 0, .1, 0, g);
  // books and a little dish
  const r = rng(13);
  for (let i = 0; i < 3; i++) box(.24 - i * .02, .03, .17, M.paint(['#2c4a6b', '#c49a47', '#8a2a2a'][i]), -.25, .43 + i * .03, -.05, g).rotation.y = r() * .3;
  const tag = {};
  // the glass of water that wants to be pushed off
  const glass = new THREE.Group(); glass.position.set(.3, .43, .08); g.add(glass);
  lathe([[0, 0], [.03, 0], [.032, .11], [.029, .11], [.027, .005], [0, .005]], new THREE.MeshPhysicalMaterial({ color: '#dfeff3', roughness: .05, transparent: true, opacity: .35 }), 0, 0, 0, glass);
  cyl(.026, .026, .07, new THREE.MeshStandardMaterial({ color: '#9cc6d6', transparent: true, opacity: .45, roughness: .1 }), 0, .005, 0, glass, 16);
  tag.glass = glass;
  return out(g, [B(-w / 2, 0, -d / 2, w / 2, .43, d / 2)], { hide: [B(-w / 2 + .05, 0, -d / 2 + .05, w / 2 - .05, .1, d / 2 - .05)], tag });
}

export function bookcase(o = {}) {
  const g = new THREE.Group(), w = o.w || 2.2, h = o.h || 2.4, d = .34, wood = M.paint(o.color || '#e8e1d3');
  box(w, .04, d, wood, 0, h - .04, 0, g); box(w, .08, d, wood, 0, 0, 0, g);
  for (const s of [-1, 1]) box(.04, h, d, wood, s * (w / 2 - .02), 0, 0, g);
  box(w, h, .02, wood, 0, 0, -d / 2 + .01, g);
  const shelves = 6, r = rng(o.seed || 21);
  const cols = ['#7b2e2a', '#2c4a6b', '#c49a47', '#3f5f3f', '#d9cdb5', '#232323', '#8a5a33', '#a84a2a', '#516a85', '#e4d7bb'];
  for (let i = 1; i < shelves; i++) box(w - .08, .025, d - .02, wood, 0, i * (h / shelves), 0, g);
  // the books are one instanced mesh, each with its own colour
  const books = [];
  for (let i = 0; i < shelves; i++) {
    let x = -w / 2 + .06;
    const y0 = i * (h / shelves) + (i ? .025 : .08), maxH = h / shelves - .06;
    while (x < w / 2 - .1) {
      if (r() < .08) { x += .12 + r() * .15; continue; }
      const bw = .02 + r() * .035, bh = Math.min(maxH, .18 + r() * .14), bd = .2 + r() * .06;
      const tilt = r() < .05;
      books.push({ x: x + bw / 2 + (tilt ? .03 : 0), y: y0 + bh / 2, z: .02, bw, bh, bd, tilt, c: cols[(r() * cols.length) | 0] });
      x += bw + .003;
    }
  }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std('#ffffff', { roughness: .8 }), books.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  books.forEach((b, i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), b.tilt ? .25 : 0);
    m4.compose(new THREE.Vector3(b.x, b.y, b.z), q, new THREE.Vector3(b.bw, b.bh, b.bd));
    im.setMatrixAt(i, m4); im.setColorAt(i, col.set(b.c));
  });
  im.receiveShadow = true; g.add(im);
  return out(g, [B(-w / 2, 0, -d / 2, w / 2, h, d / 2)]);
}

export function fireplace(o = {}) {
  const g = new THREE.Group(), marble = std('#f0ece6', { map: marbleTex(), roughness: .22 });
  const w = 1.4, h = 1.08;
  rbox(w, .06, .42, .01, marble, 0, h - .06, .02, g);        // mantel shelf
  for (const s of [-1, 1]) {
    rbox(.24, h - .06, .3, .01, marble, s * (w / 2 - .12), 0, 0, g);
    // scroll corbel
    const c = rbox(.18, .16, .26, .07, marble, s * (w / 2 - .12), h - .26, .03, g);
  }
  rbox(w - .48, .2, .3, .01, marble, 0, h - .26, 0, g);       // frieze
  box(w - .48, h - .26, .06, M.iron(), 0, 0, -.13, g);        // iron back
  rbox(w + .1, .04, .5, .01, marble, 0, 0, .04, g);           // hearth
  // brass fender and a pair of candlesticks
  box(w - .5, .05, .02, M.brass(), 0, .04, .2, g);
  for (const s of [-1, 1]) lathe([[0, 0], [.04, 0], [.04, .02], [.012, .04], [.01, .18], [.022, .2], [.016, .22], [0, .22]], M.brass(), s * .45, h, .05, g, 16);
  // gilded overmantel mirror
  const tag = {};
  const frameM = M.brass(); frameM.color.set('#b8913f'); frameM.roughness = .35;
  const mw = 1.25, mh = 1.45, my = h + .08;
  rbox(mw, mh, .05, .02, frameM, 0, my, -.16, g);
  const glassPos = new THREE.Vector3(0, my + mh / 2, -.13);
  tag.overmantel = { w: mw - .16, h: mh - .16, pos: glassPos };
  const crest = rbox(.5, .12, .05, .04, frameM, 0, my + mh - .02, -.16, g);
  return out(g, [B(-w / 2, 0, -.22, w / 2, h, .25)], { tag });
}

export function roundTable(o = {}) {
  const g = new THREE.Group(), wood = M.wood(), r = o.r || .55;
  cyl(r, r, .04, wood, 0, .72, 0, g, 40);
  lathe([[0, 0], [.22, 0], [.22, .03], [.05, .08], [.035, .4], [.06, .62], [.12, .72], [0, .72]], wood, 0, 0, 0, g, 24);
  // a little vase of tulips
  lathe([[0, 0], [.05, 0], [.06, .08], [.035, .18], [.04, .2], [0, .2]], M.ceramic('#3e6f8e'), 0, .76, 0, g, 20);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU, st = cyl(.004, .004, .25, M.paint('#4c7a3a'), Math.cos(a) * .015, .9, Math.sin(a) * .015, g, 6);
    st.rotation.set(Math.sin(a) * .25, 0, -Math.cos(a) * .25);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(.022, 12, 8), M.paint(['#d9483b', '#f2b134', '#e86f8a'][i % 3]));
    fl.scale.y = 1.4; fl.position.set(Math.cos(a) * .07, 1.16, Math.sin(a) * .07); g.add(fl);
  }
  return out(g, [B(-r, .7, -r, r, .76, r), B(-.12, 0, -.12, .12, .72, .12)]);
}

export function chair(o = {}) {
  const g = new THREE.Group(), wood = M.darkWood(), cane = M.fabric('#c9a96b');
  for (const [x, z] of [[-.19, -.19], [.19, -.19], [-.19, .19], [.19, .19]]) cyl(.016, .013, .45, wood, x, 0, z, g, 10);
  rbox(.44, .04, .44, .02, cane, 0, .45, 0, g);
  for (const s of [-1, 1]) cyl(.016, .016, .45, wood, s * .19, .45, -.2, g, 10);
  rbox(.42, .12, .03, .015, wood, 0, .76, -.2, g);
  rbox(.4, .04, .02, .01, wood, 0, .6, -.2, g);
  return out(g, [B(-.22, 0, -.22, .22, .49, .22)], { hide: [B(-.2, 0, -.2, .2, .44, .2)] });
}

export function catTree(o = {}) {
  const g = new THREE.Group(), sisal = M.fabric('#c3a676'), plush = M.fabric('#d9d1c3');
  rbox(.6, .06, .6, .02, plush, 0, 0, 0, g);
  const posts = [[-.18, 0, -.18, 1.25], [.18, 0, .16, .82]];
  for (const [x, , z, h] of posts) cyl(.055, .055, h, sisal, x, .06, z, g, 16);
  rbox(.5, .05, .44, .02, plush, .05, .42, .05, g);
  rbox(.42, .05, .42, .02, plush, .12, .86, .14, g);
  // the top bed
  const bed = lathe([[0, 0], [.22, 0], [.24, .04], [.22, .1], [.18, .1], [.17, .05], [0, .05]], plush, -.18, 1.3, -.18, g, 28);
  // dangling toy
  cyl(.003, .003, .2, M.paint('#bbb'), .32, .7, .05, g, 4);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.03, 12, 8), M.fabric('#d14c3d')); ball.position.set(.32, .68, .05); g.add(ball);
  return out(g, [B(-.3, 0, -.3, .3, .06, .3), B(-.2, .4, -.17, .3, .47, .27), B(-.09, .84, -.07, .33, .91, .35), B(-.4, 1.3, -.4, .04, 1.35, .04)]);
}

export function plant(o = {}) {
  const g = new THREE.Group(), pot = M.ceramic(o.pot || '#c96f4a'), leaf = std('#2f5f2e', { roughness: .6, side: THREE.DoubleSide }), r = rng(o.seed || 9);
  const ph = o.potH || .35, pr = o.potR || .2;
  lathe([[0, 0], [pr * .75, 0], [pr, ph], [pr * 1.06, ph], [pr * 1.06, ph + .03], [pr * .95, ph + .03], [pr * .9, ph - .02], [0, ph - .02]], pot, 0, 0, 0, g, 28);
  cyl(pr * .92, pr * .92, .01, M.paint('#3b2a1e'), 0, ph - .03, 0, g, 20);
  const n = o.leaves || 11, H = o.h || 1.1;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0); shape.bezierCurveTo(.16, .05, .2, .3, 0, .42); shape.bezierCurveTo(-.2, .3, -.16, .05, 0, 0);
  const lg = new THREE.ShapeGeometry(shape, 8);
  // a gentle cup in each leaf
  const lp = lg.attributes.position;
  for (let i = 0; i < lp.count; i++) lp.setZ(i, -Math.abs(lp.getX(i)) * .35 + Math.sin(lp.getY(i) * 4) * .02);
  lg.computeVertexNormals();
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + r() * .5, hgt = H * (.45 + r() * .55), lean = .25 + r() * .5;
    const stem = new THREE.Group(); stem.position.set(0, ph, 0); stem.rotation.set(0, a, 0); g.add(stem);
    const s = cyl(.006, .008, hgt, std('#3d6b2d'), 0, 0, 0, stem, 6); s.rotation.x = lean;
    s.position.set(0, hgt / 2 * Math.cos(lean) - hgt / 2, hgt / 2 * Math.sin(lean));
    const L = new THREE.Mesh(lg, leaf); L.castShadow = true;
    const sc = (o.leafScale || 1) * (.8 + r() * .5); L.scale.setScalar(sc);
    L.position.set(0, hgt * Math.cos(lean), hgt * Math.sin(lean)); L.rotation.set(-.9 + r() * .4, r() * .6 - .3, 0);
    stem.add(L);
  }
  return out(g, [B(-pr, 0, -pr, pr, ph, pr)], { hide: [B(-pr - .25, 0, -pr - .25, pr + .25, .5, pr + .25)] });
}

export function floorLamp(o = {}) {
  const g = new THREE.Group(), brass = M.brass();
  lathe([[0, 0], [.16, 0], [.16, .02], [.03, .05], [0, .05]], brass, 0, 0, 0, g, 24);
  cyl(.012, .012, 1.45, brass, 0, .04, 0, g, 10);
  lathe([[.07, 0], [.2, -.22], [.21, -.23], [.08, -.01]], std('#efe6d2', { side: THREE.DoubleSide, roughness: .9, emissive: '#ffcf8a', emissiveIntensity: o.on ? .6 : 0 }), 0, 1.72, 0, g, 28);
  return out(g, [B(-.08, 0, -.08, .08, 1.5, .08)]);
}

export function radiator(o = {}) {
  const g = new THREE.Group(), w = o.w || 1, h = o.h || .62, m = M.paint(o.color || '#e9e4da'), n = Math.round(w / .065);
  for (let i = 0; i < n; i++) rbox(.05, h - .08, .13, .02, m, -w / 2 + .035 + i * (w / n), .08, 0, g);
  for (const y of [.12, h - .06]) cyl(.018, .018, w, m, 0, 0, 0, g, 10).position.set(0, y, 0), g.children.at(-1).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) cyl(.018, .016, .1, m, s * (w / 2 - .04), 0, 0, g, 8);
  return out(g, [B(-w / 2, 0, -.08, w / 2, h, .08)]);
}

export function recordCabinet(o = {}) {
  const g = new THREE.Group(), wood = M.wood(), w = o.w || 1.3, d = .42, h = .7;
  rbox(w, h - .12, d, .015, wood, 0, .12, 0, g);
  for (const s of [-1, 1]) cyl(.016, .01, .14, M.brass(), s * (w / 2 - .08), 0, d / 2 - .08, g, 10), cyl(.016, .01, .14, M.brass(), s * (w / 2 - .08), 0, -d / 2 + .08, g, 10);
  for (let i = 0; i < 2; i++) box(w / 2 - .04, h - .2, .01, M.darkWood(), -w / 4 + i * w / 2, .16, d / 2 + .002, g);
  // turntable
  const tt = rbox(.44, .09, .34, .02, M.darkWood(), -.25, h, 0, g);
  cyl(.15, .15, .01, M.iron(), -.28, h + .09, 0, g, 40);
  cyl(.05, .05, .012, M.paint('#b33d2e'), -.28, h + .095, 0, g, 20);
  const arm = box(.012, .012, .22, M.chrome(), -.1, h + .12, -.02, g); arm.rotation.y = .35;
  // sleeves leaning on it
  const r = rng(17);
  for (let i = 0; i < 6; i++) box(.31, .31, .005, M.paint(['#d65f3a', '#24577a', '#e3c35a', '#1a1a1a', '#8b4a8f', '#f2ede2'][i]), .3 + i * .01, h, -.08 + i * .012, g).rotation.x = -.2;
  return out(g, [B(-w / 2, 0, -d / 2, w / 2, h, d / 2)]);
}

export function guitar(o = {}) {
  const g = new THREE.Group(), body = std('#9a5a2a', { roughness: .35 }), dark = M.darkWood();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0); shape.bezierCurveTo(.2, 0, .2, .22, .12, .28); shape.bezierCurveTo(.16, .34, .16, .48, 0, .48);
  shape.bezierCurveTo(-.16, .48, -.16, .34, -.12, .28); shape.bezierCurveTo(-.2, .22, -.2, 0, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: .09, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 3, curveSegments: 20 });
  const gb = new THREE.Group(); gb.position.set(0, .12, 0); gb.rotation.x = -.18; g.add(gb);
  const m = new THREE.Mesh(geo, body); m.castShadow = true; gb.add(m);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(.045, 24), M.iron()); hole.position.set(0, .3, .101); gb.add(hole);
  box(.05, .45, .025, dark, 0, .46, .06, gb);
  box(.07, .16, .02, dark, 0, .9, .06, gb);
  // stand
  for (const s of [-1, 1]) { const l = cyl(.008, .008, .5, M.iron(), s * .12, 0, .05, g, 6); l.rotation.z = s * .2; }
  return out(g, [B(-.2, 0, -.15, .2, 1.1, .2)]);
}

export function rug(o = {}) {
  const w = o.w || 2.6, d = o.d || 1.8;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, .012, d), std('#7b2e2a', { map: rugTex(o.a, o.b, 'rug' + (o.a || '')), roughness: 1 }));
  m.position.y = .006; m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m);
  return out(g, []);
}

export function picture(o = {}) {
  const g = new THREE.Group(), w = o.w || .6, h = o.h || .8;
  const frame = M.brass(); frame.color.set(o.frame || '#2a2622'); frame.metalness = o.frame ? .8 : .1;
  rbox(w, h, .04, .01, frame, 0, o.y || 1.4, 0, g);
  const c = paintArt(o.seed || 1, w, h);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w - .08, h - .08), std('#c9b991', { map: c, roughness: .8 }));
  art.position.set(0, (o.y || 1.4) + h / 2, .021); g.add(art);
  return out(g, []);
}
// Little abstract paintings and an old Paris map, painted in code until real art arrives.
function paintArt(seed, w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w);
  const g = c.getContext('2d'), r = rng(seed * 97);
  const pal = [['#e8dcc0', '#c65d3b', '#2e4a62', '#d9a441', '#1d1d1d'], ['#efe8da', '#4f7a8c', '#a7c4a0', '#e7b26b', '#7a3b2e'], ['#20262b', '#e3b04b', '#c94f3d', '#e8e1d3', '#5d7f99']][seed % 3];
  g.fillStyle = pal[0]; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 14; i++) {
    g.fillStyle = pal[1 + ((r() * 4) | 0)]; g.globalAlpha = .55 + r() * .4;
    if (r() < .5) { g.beginPath(); g.arc(r() * c.width, r() * c.height, 10 + r() * 60, 0, TAU); g.fill(); }
    else g.fillRect(r() * c.width, r() * c.height, 20 + r() * 90, 8 + r() * 70);
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- bedroom ----------
export function bed(o = {}) {
  const g = new THREE.Group(), w = o.w || 1.6, l = o.l || 2.05, wood = M.darkWood();
  const linen = M.fabric(o.linen || '#eae6dd'), duvet = M.fabric(o.duvet || '#c9cfd8'), throwM = M.fabric(o.throw || '#b9813c');
  rbox(w, .25, l, .03, wood, 0, .08, 0, g);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(.03, .025, .1, wood, x * (w / 2 - .06), 0, z * (l / 2 - .06), g, 10);
  rbox(w + .08, 1.05, .07, .03, wood, 0, 0, -l / 2 - .02, g);             // headboard
  rbox(w - .04, .2, l - .06, .06, linen, 0, .32, 0, g);                    // mattress
  rbox(w, .1, l * .7, .07, duvet, 0, .5, l * .14, g);                     // duvet
  rbox(w * .9, .06, .5, .03, throwM, 0, .58, l * .36, g);                // throw at the foot
  for (const s of [-1, 1]) rbox(w / 2 - .12, .14, .4, .07, linen, s * w / 4, .5, -l / 2 + .3, g); // pillows
  return out(g, [B(-w / 2, 0, -l / 2, w / 2, .6, l / 2), B(-w / 2 - .04, 0, -l / 2 - .06, w / 2 + .04, 1.05, -l / 2 + .02)],
    { hide: [B(-w / 2 + .05, 0, -l / 2 + .1, w / 2 - .05, .08, l / 2 - .05)] });
}

export function nightstand(o = {}) {
  const g = new THREE.Group(), wood = M.wood();
  rbox(.45, .5, .38, .02, wood, 0, .08, 0, g);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(.015, .012, .08, wood, x * .19, 0, z * .15, g, 8);
  box(.36, .14, .01, M.darkWood(), 0, .4, .19, g);
  cyl(.012, .012, .02, M.brass(), 0, .46, .2, g, 8).rotation.x = Math.PI / 2;
  // lamp
  lathe([[0, 0], [.07, 0], [.08, .1], [.04, .2], [.015, .22], [0, .22]], M.ceramic('#5f7f6b'), .08, .58, -.04, g, 24);
  lathe([[.06, 0], [.12, -.14], [.125, -.15], [.065, -.005]], std('#f1e9d6', { side: THREE.DoubleSide }), .08, .98, -.04, g, 24);
  if (o.books) for (let i = 0; i < 2; i++) box(.2, .03, .14, M.paint(['#2c4a6b', '#c45f3a'][i]), -.1, .58 + i * .03, .05, g);
  return out(g, [B(-.23, 0, -.19, .23, .58, .19)]);
}

export function armoire(o = {}) {
  const g = new THREE.Group(), wood = std('#7a5534', { roughness: .45 }), w = 1.2, h = 2.2, d = .6;
  rbox(w, h - .1, d, .02, wood, 0, .1, 0, g);
  rbox(w + .08, .1, d + .06, .02, wood, 0, h, 0, g);             // cornice
  for (const s of [-1, 1]) {
    for (const y of [.25, 1.15]) rbox(.42, y > 1 ? .8 : .7, .03, .02, std('#6a472b', { roughness: .4 }), s * w / 4, y, d / 2, g);
    cyl(.012, .012, .06, M.brass(), s * .05, 1.15, d / 2 + .03, g, 8);
  }
  for (const s of [-1, 1]) cyl(.03, .02, .1, wood, s * (w / 2 - .06), 0, 0, g, 8);
  return out(g, [B(-w / 2, 0, -d / 2, w / 2, h + .1, d / 2)]);
}

export function desk(o = {}) {
  const g = new THREE.Group(), wood = M.wood(), w = o.w || 1.2;
  rbox(w, .04, .6, .01, wood, 0, .72, 0, g);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(.022, .016, .72, wood, x * (w / 2 - .05), 0, z * .25, g, 10);
  rbox(.4, .12, .5, .01, wood, w / 2 - .25, .6, 0, g);
  // laptop, papers, a coffee cup
  rbox(.32, .015, .22, .005, M.chrome(), -.15, .76, .05, g);
  const scr = rbox(.32, .21, .01, .005, M.chrome(), -.15, .77, -.06, g); scr.rotation.x = -.25;
  box(.21, .005, .29, M.paint('#f4f1ea'), .25, .76, .08, g).rotation.y = .3;
  lathe([[0, 0], [.035, 0], [.04, .08], [.037, .08], [.032, .004], [0, .004]], M.ceramic('#f2efe8'), .35, .76, -.15, g, 16);
  return out(g, [B(-w / 2, .7, -.3, w / 2, .78, .3)], { hide: [B(-w / 2 + .05, 0, -.28, w / 2 - .05, .6, .28)] });
}

export function basket(o = {}) {
  const g = new THREE.Group();
  lathe([[0, 0], [.18, 0], [.21, .4], [.2, .4], [.17, .01], [0, .01]], M.fabric('#b89a6a'), 0, 0, 0, g, 24);
  const cl = new THREE.Mesh(new THREE.SphereGeometry(.17, 14, 8, 0, TAU, 0, Math.PI / 2), M.fabric('#6d87a8')); cl.position.y = .36; cl.scale.y = .5; g.add(cl);
  return out(g, [B(-.21, 0, -.21, .21, .45, .21)]);
}

// ---------- kitchen ----------
export function counter(o = {}) {
  const g = new THREE.Group(), w = o.w || 2.4, d = .62, h = .9, front = M.paint(o.front || '#5d7363'), top = std('#efeae1', { map: marbleTex('#efeae1', '120,120,120', 'counter'), roughness: .25 });
  box(w, .1, d - .06, M.paint('#2a2a2a'), 0, 0, -.03, g);
  const n = Math.max(1, Math.round(w / .6));
  for (let i = 0; i < n; i++) {
    rbox(w / n - .01, h - .15, .025, .005, front, -w / 2 + (i + .5) * w / n, .1, d / 2 - .03, g);
    box(.12, .012, .012, M.brass(), -w / 2 + (i + .5) * w / n, h - .17, d / 2 - .005, g);
  }
  box(w, h - .1, d - .05, front, 0, .1, -.03, g);
  rbox(w + .02, .04, d + .02, .005, top, 0, h - .04, 0, g);
  const tag = {};
  if (o.sink != null) {
    const s = new THREE.Group(); s.position.set(o.sink, h, 0); g.add(s);
    box(.5, .02, .4, M.chrome(), 0, -.005, 0, s);
    const tap = new THREE.Mesh(new THREE.TorusGeometry(.12, .012, 8, 16, Math.PI), M.chrome()); tap.position.set(0, .14, -.18); tap.rotation.y = Math.PI / 2; s.add(tap);
    cyl(.012, .012, .14, M.chrome(), 0, 0, -.18 - .12, s, 8);
    tag.sink = s;
  }
  if (o.hob != null) {
    const s = new THREE.Group(); s.position.set(o.hob, h, 0); g.add(s);
    box(.58, .01, .5, M.iron(), 0, 0, 0, s);
    for (const [x, z] of [[-.14, -.12], [.14, -.12], [-.14, .12], [.14, .12]]) cyl(.07, .07, .012, M.paint('#3a3a3a'), x, .005, z, s, 20);
    // the Le Creuset-ish pot (no brand)
    lathe([[0, 0], [.11, 0], [.12, .12], [.115, .12], [.105, .01], [0, .01]], std('#d0582e', { roughness: .3 }), .14, .02, .12, s, 24);
  }
  return out(g, [B(-w / 2, 0, -d / 2, w / 2, h, d / 2)], { tag });
}

export function fridge(o = {}) {
  const g = new THREE.Group(), m = std(o.color || '#e7e3d8', { roughness: .3 });
  rbox(.6, 1.75, .62, .05, m, 0, .02, 0, g);
  rbox(.58, .02, .01, .005, M.paint('#bfb9ab'), 0, 1.1, .312, g);
  for (const y of [.4, 1.25]) rbox(.025, .3, .03, .01, M.chrome(), -.24, y, .33, g);
  // magnets and a postcard of the sea
  box(.1, .14, .003, M.paint('#4b86a8'), .1, 1.35, .312, g);
  for (const [x, y, c] of [[-.05, 1.5, '#d84a3a'], [.15, 1.2, '#e5c04a']]) cyl(.015, .015, .008, M.paint(c), x, y, .315, g, 12).rotation.x = Math.PI / 2;
  return out(g, [B(-.3, 0, -.31, .3, 1.77, .31)]);
}

export function bowls(o = {}) {
  const g = new THREE.Group();
  rbox(.42, .012, .26, .005, M.fabric('#c7b48a'), 0, 0, 0, g);
  for (const [x, c, fill] of [[-.1, '#e8e2d6', '#7a4a2a'], [.1, '#2d4f6b', '#9cc6d6']]) {
    lathe([[0, 0], [.07, 0], [.08, .045], [.07, .045], [.06, .008], [0, .008]], M.ceramic(c), x, .012, 0, g, 20);
    const f = cyl(.062, .062, .01, M.paint(fill), x, .04, 0, g, 18); f.material.roughness = fill === '#9cc6d6' ? .05 : .9;
  }
  return out(g, [], { tag: { bowls: g } });
}

export function bistroTable(o = {}) {
  const g = new THREE.Group(), iron = M.iron(), top = std('#e6e1d7', { map: marbleTex(), roughness: .25 });
  cyl(.32, .32, .03, top, 0, .72, 0, g, 36);
  lathe([[0, 0], [.2, 0], [.2, .02], [.03, .06], [.018, .7], [.06, .72], [0, .72]], iron, 0, 0, 0, g, 20);
  // croissant on a plate, and the morning's coffee
  cyl(.1, .09, .012, M.ceramic(), .08, .75, .05, g, 24);
  const cr = new THREE.Mesh(new THREE.TorusGeometry(.04, .02, 10, 16, Math.PI * 1.1), std('#c98a3f', { roughness: .6 }));
  cr.rotation.x = -Math.PI / 2; cr.position.set(.08, .775, .05); g.add(cr);
  lathe([[0, 0], [.035, 0], [.04, .07], [.036, .07], [.03, .005], [0, .005]], M.ceramic('#f4efe6'), -.12, .75, -.05, g, 16);
  return out(g, [B(-.32, .7, -.32, .32, .76, .32), B(-.08, 0, -.08, .08, .7, .08)]);
}

export function bistroChair(o = {}) {
  const g = new THREE.Group(), wood = std('#5b3b24', { roughness: .5 });
  for (const [x, z] of [[-.17, -.15], [.17, -.15], [-.17, .17], [.17, .17]]) cyl(.013, .011, .45, wood, x, 0, z, g, 8);
  cyl(.21, .21, .04, M.fabric('#b8945c'), 0, .45, 0, g, 28);
  const back = new THREE.Mesh(new THREE.TorusGeometry(.18, .014, 8, 24, Math.PI), wood);
  back.position.set(0, .68, -.17); g.add(back);
  for (const s of [-1, 1]) cyl(.012, .012, .25, wood, s * .17, .45, -.17, g, 8);
  return out(g, [B(-.21, 0, -.21, .21, .49, .21)], { hide: [B(-.19, 0, -.19, .19, .44, .19)] });
}

export function shelf(o = {}) {
  const g = new THREE.Group(), w = o.w || 1.2, y = o.y || 1.5, wood = M.wood();
  box(w, .03, .22, wood, 0, y, 0, g);
  const r = rng(o.seed || 31);
  for (let x = -w / 2 + .08; x < w / 2 - .06; x += .16 + r() * .08) {
    const h = .12 + r() * .12;
    lathe([[0, 0], [.04, 0], [.045, h * .8], [.03, h], [0, h]], new THREE.MeshPhysicalMaterial({ color: ['#e6dcc4', '#d8cfb8', '#c9a86a', '#a6c0a0'][(r() * 4) | 0], roughness: .2, transparent: true, opacity: .85 }), x, y + .03, 0, g, 14);
  }
  return out(g, []);
}

// ---------- hall of the flat ----------
export function shoeBench(o = {}) {
  const g = new THREE.Group(), wood = M.wood(), w = o.w || .9;
  rbox(w, .04, .36, .01, wood, 0, .41, 0, g);
  for (const s of [-1, 1]) box(.04, .41, .34, wood, s * (w / 2 - .02), 0, 0, g);
  box(w - .08, .02, .32, wood, 0, .16, 0, g);
  // shoes: rounded little loafers and a pair of trainers
  for (let i = 0; i < 4; i++) {
    const c = ['#5a3a24', '#5a3a24', '#f1efe9', '#f1efe9'][i];
    const s = rbox(.1, .08, .26, .04, M.leather(c), -w / 2 + .14 + i * .12 + (i > 1 ? .08 : 0), i < 2 ? .18 : 0, 0, g);
  }
  // a seat cushion
  rbox(w - .06, .05, .32, .025, M.fabric('#3f5a6e'), 0, .45, 0, g);
  return out(g, [B(-w / 2, 0, -.18, w / 2, .5, .18)], { hide: [B(-w / 2 + .05, 0, -.16, w / 2 - .05, .15, .16)] });
}

export function consoleTable(o = {}) {
  const g = new THREE.Group(), wood = M.darkWood(), w = o.w || 1, d = .34, h = .84;
  rbox(w, .04, d, .01, wood, 0, h - .04, 0, g);
  rbox(w - .06, .1, d - .04, .01, wood, 0, h - .14, 0, g);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const l = cyl(.018, .012, h - .14, wood, x * (w / 2 - .05), 0, z * (d / 2 - .05), g, 10);
  }
  box(w - .1, .02, d - .08, wood, 0, .18, 0, g);
  // key dish (empty: he took them), a postcard, a small plant
  lathe([[0, 0], [.06, 0], [.09, .03], [.085, .03], [.055, .006], [0, .006]], M.ceramic('#2d5c6e'), .25, h, 0, g, 20);
  const p = plant({ potR: .06, potH: .1, h: .25, leaves: 7, leafScale: .3, pot: '#e8e1d3', seed: 4 }).g; p.position.set(-.32, h, 0); g.add(p);
  box(.1, .14, .005, M.paint('#e0b44a'), 0, h, -.12, g).rotation.x = -.15;
  return out(g, [B(-w / 2, 0, -d / 2, w / 2, h, d / 2)], { hide: [B(-w / 2 + .05, 0, -d / 2 + .02, w / 2 - .05, .17, d / 2 - .02)] });
}

export function coatRack(o = {}) {
  const g = new THREE.Group(), wood = M.darkWood();
  rbox(.9, .1, .04, .01, wood, 0, 1.65, -.02, g);
  for (let i = 0; i < 4; i++) cyl(.008, .008, .08, M.brass(), -.33 + i * .22, 1.65, .02, g, 8).rotation.x = Math.PI / 2;
  // a trench coat and a scarf
  const coat = new THREE.Mesh(new THREE.CapsuleGeometry(.16, .7, 6, 14), M.fabric('#b49565'));
  coat.scale.z = .45; coat.position.set(-.2, 1.2, .06); coat.castShadow = true; g.add(coat);
  const scarf = new THREE.Mesh(new THREE.CapsuleGeometry(.04, .55, 4, 8), M.fabric('#8b2b2b')); scarf.position.set(.25, 1.35, .05); scarf.castShadow = true; g.add(scarf);
  const tote = rbox(.3, .35, .08, .03, M.fabric('#e5dccb'), .05, 1.15, .06, g);
  return out(g, [B(-.45, .75, -.05, .45, 1.75, .22)]);
}

export function umbrellaStand(o = {}) {
  const g = new THREE.Group();
  lathe([[0, 0], [.11, 0], [.12, .5], [.115, .5], [.105, .02], [0, .02]], M.ceramic('#25486b'), 0, 0, 0, g, 24);
  for (let i = 0; i < 2; i++) { const u = cyl(.01, .01, .85, M.iron(), (i - .5) * .06, .05, 0, g, 6); u.rotation.z = (i - .5) * .2; }
  const hook = new THREE.Mesh(new THREE.TorusGeometry(.04, .01, 6, 12, Math.PI), M.darkWood()); hook.position.set(-.06, .92, 0); g.add(hook);
  return out(g, [B(-.12, 0, -.12, .12, .5, .12)]);
}

// The tall mirror Pépin looks into. The reflection itself is added by the game (a real mirror surface).
export function tallMirror(o = {}) {
  const g = new THREE.Group(), frame = M.brass(); frame.color.set('#a7823d'); frame.roughness = .35;
  const w = o.w || .7, h = o.h || 1.8;
  const tilt = new THREE.Group(); tilt.rotation.x = -.08; tilt.position.z = -.02; g.add(tilt);
  rbox(w, h, .05, .02, frame, 0, 0, 0, tilt);
  rbox(w * .5, .14, .05, .06, frame, 0, h - .04, 0, tilt);
  return out(g, [B(-w / 2, 0, -.12, w / 2, h, .08)], { tag: { mirror: { w: w - .1, h: h - .1, group: tilt, y: h / 2 } } });
}

// ---------- bathroom ----------
export function tub(o = {}) {
  const g = new THREE.Group(), enamel = M.ceramic('#f5f3ee'), outer = std('#2f4c5c', { roughness: .4 });
  const shape = new THREE.Shape(); shape.absellipse(0, 0, .38, .8, 0, TAU);
  const hole = new THREE.Path(); hole.absellipse(0, 0, .32, .74, 0, TAU); shape.holes.push(hole);
  const rim = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .04, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 2, curveSegments: 32 }), enamel);
  rim.rotation.x = -Math.PI / 2; rim.position.y = .58; g.add(rim); rim.castShadow = true;
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, TAU, Math.PI / 2, Math.PI / 2), outer);
  body.scale.set(.38, .45, .8); body.position.y = .6; body.castShadow = true; g.add(body);
  const inner = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, TAU, Math.PI / 2, Math.PI / 2), std('#f5f3ee', { roughness: .15, side: THREE.BackSide }));
  inner.scale.set(.33, .4, .75); inner.position.y = .6; g.add(inner);
  for (const [x, z] of [[-.25, -.55], [.25, -.55], [-.25, .55], [.25, .55]]) lathe([[0, 0], [.04, 0], [.025, .06], [.03, .2], [0, .2]], M.brass(), x, 0, z, g, 12);
  const tap = new THREE.Mesh(new THREE.TorusGeometry(.08, .012, 8, 16, Math.PI), M.brass()); tap.position.set(0, .7, -.72); tap.rotation.y = Math.PI / 2; g.add(tap);
  return out(g, [B(-.4, 0, -.82, .4, .62, .82)], { hide: [B(-.35, 0, -.7, .35, .15, .7)] });
}

export function pedestalSink(o = {}) {
  const g = new THREE.Group(), c = M.ceramic();
  lathe([[0, 0], [.12, 0], [.08, .1], [.07, .62], [0, .62]], c, 0, 0, 0, g, 24);
  const basin = lathe([[0, .62], [.25, .66], [.28, .82], [.26, .84], [.22, .7], [0, .68]], c, 0, 0, 0, g, 32);
  basin.scale.z = .75;
  const tap = new THREE.Mesh(new THREE.TorusGeometry(.06, .01, 8, 12, Math.PI), M.brass()); tap.position.set(0, .9, -.17); tap.rotation.y = Math.PI / 2; g.add(tap);
  // mirror cabinet and a toothbrush glass
  rbox(.55, .65, .12, .02, M.paint('#e9e4da'), 0, 1.25, -.2, g);
  box(.5, .6, .005, M.chrome(), 0, 1.275, -.135, g);
  return out(g, [B(-.28, 0, -.22, .28, .84, .22)]);
}

export function toilet(o = {}) {
  const g = new THREE.Group(), c = M.ceramic();
  lathe([[0, 0], [.14, 0], [.12, .25], [.18, .38], [0, .38]], c, 0, 0, .1, g, 24).scale.z = 1.3;
  rbox(.38, .04, .42, .15, M.paint('#3b2a1e'), 0, .38, .12, g);
  rbox(.4, .4, .18, .03, c, 0, .4, -.2, g);
  // the old pull-chain cistern above
  rbox(.42, .2, .16, .03, c, 0, 1.9, -.22, g);
  cyl(.004, .004, .6, M.brass(), .18, 1.3, -.18, g, 6);
  return out(g, [B(-.2, 0, -.3, .2, .42, .35)]);
}

export function towelRail(o = {}) {
  const g = new THREE.Group(), brass = M.brass();
  for (let i = 0; i < 6; i++) cyl(.012, .012, .5, brass, 0, .4 + i * .15, 0, g, 8).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) cyl(.015, .015, 1.0, brass, s * .25, .3, 0, g, 8);
  rbox(.42, .55, .04, .02, M.fabric('#e7dfd0'), 0, .65, .03, g);
  return out(g, []);
}

// ---------- lighting ----------
export function pendant(o = {}) {
  const g = new THREE.Group();
  cyl(.004, .004, o.drop || .9, M.iron(), 0, -(o.drop || .9), 0, g, 6);
  lathe([[.02, 0], [.18, -.16], [.19, -.18], [.03, -.01]], std(o.color || '#1f3a2f', { side: THREE.DoubleSide, roughness: .4, metalness: .3 }), 0, -(o.drop || .9), 0, g, 28);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.04, 12, 8), std('#fff4dc', { emissive: '#ffd79a', emissiveIntensity: o.on ? 2 : .2 }));
  bulb.position.y = -(o.drop || .9) - .12; g.add(bulb);
  return out(g, []);
}

export function chandelier(o = {}) {
  const g = new THREE.Group(), brass = M.brass(), drop = o.drop || .8;
  cyl(.005, .005, drop, brass, 0, -drop, 0, g, 6);
  lathe([[0, 0], [.06, -.05], [.03, -.2], [.05, -.25], [0, -.3]], brass, 0, -drop, 0, g, 16);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU;
    const arm = new THREE.Mesh(new THREE.TorusGeometry(.14, .008, 6, 12, Math.PI * .7), brass);
    arm.position.set(Math.cos(a) * .12, -drop - .2, Math.sin(a) * .12); arm.rotation.set(0, -a, Math.PI * .9); g.add(arm);
    const cand = cyl(.012, .012, .08, M.ceramic(), Math.cos(a) * .26, -drop - .17, Math.sin(a) * .26, g, 8);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(.014, 8, 6), std('#fff3d6', { emissive: '#ffcf8a', emissiveIntensity: .6 }));
    fl.position.set(Math.cos(a) * .26, -drop - .07, Math.sin(a) * .26); fl.scale.y = 1.6; g.add(fl);
  }
  return out(g, []);
}

export const BUILDERS = {
  sofa, armchair, coffeeTable, bookcase, fireplace, roundTable, chair, catTree, plant, floorLamp, radiator,
  recordCabinet, guitar, rug, picture, bed, nightstand, armoire, desk, basket, counter, fridge, bowls,
  bistroTable, bistroChair, shelf, shoeBench, consoleTable, coatRack, umbrellaStand, tallMirror, tub,
  pedestalSink, toilet, towelRail, pendant, chandelier,
};
