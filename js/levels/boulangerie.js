// The boulangerie: in with the customers, through to the back, and into the basket for the van to Calais. It goes to Théo.
import * as THREE from 'three';
import { nightfall } from '../night.js';
import { World } from '../world.js';
import { Human, PEOPLE } from '../human.js';
import { addMime, unseen } from '../mime.js';
import { lights, facade, sky, shaft, streetLamp, tree, bollard, sign, marking } from './common.js';
import { drawing, bistroTable, bistroChair, umbrellaStand } from '../props.js';
import { put, box, rbox, cyl, frameGeo, tube, turned, fuse } from '../shapes.js';
import { surface, plain, metric } from '../assets.js';
import { M, rng } from '../materials.js';
import { vitrine, breadWall, oven, breadRack, flour, worktable, hamper, van, loaf } from '../bread.js';
import { board, lettering } from '../rail.js';
import { UI } from '../lines.js';
import { breadLive } from '../live-levels.js';

export const MODELS = [];
const X0 = -4.1, X1 = 4.1, MID = 5, BACK = 10.2, H = 3.3;       // the shop is z 0..5, the bakehouse 5..10.2
const DOOR = -2.6, COUNTER = { x: 1.2, z: 2.6, w: 3.6 };

export function build(game) {
  const hour = nightfall('boulangerie'), scene = new THREE.Scene(); scene.fog = new THREE.Fog(new THREE.Color(hour.fog[0]).multiplyScalar(hour.fog[1]), hour.fog[2], hour.fog[3]);
  const world = new World(), g = new THREE.Group(); scene.add(g); sky(scene, hour);
  const blockers = [];
  const block = (min, max) => { const s = max.map((v, i) => v - min[i]), m = new THREE.Mesh(new THREE.BoxGeometry(...s)); m.position.set(...min.map((v, i) => v + s[i] / 2)); m.updateMatrixWorld(true); blockers.push(m); };
  const solid = (min, max, tag) => { world.add(min, max, tag); block(min, max); };
  const flat = (x0, x1, z0, z1, m, y = 0, up = 1) => { const q = new THREE.PlaneGeometry(x1 - x0, z1 - z0); q.rotateX(-Math.PI / 2 * up); return put(metric(q), m, (x0 + x1) / 2, y, (z0 + z1) / 2, g); };
  const slab = (x0, x1, y0, y1, z0, z1, m) => put(metric(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0)), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, g);

  // ---------- the street ----------
  const paving = surface('paving'), tar = surface('asphalt'), granite = surface('stone', '#a3abb8', { rough: .9 });
  flat(-30, 30, -3.2, -.02, paving); flat(-30, 30, -9.4, -3.2, tar, -.12); flat(-30, 30, -13, -9.4, paving);
  for (const z of [-3.25, -9.35]) for (let x = -24; x < 24; x += 1.5) rbox(1.492, .16, .2, .012, granite, x + .75, -.155, z, g);
  for (let x = -22; x < 24; x += 4) marking(2, .12, 'dash', (c, w, h) => c.fillRect(0, 0, w, h), x, -.118, -6.3, g);
  const front = facade(9, { seed: 3, open: true, hollow: true, floors: 5 }); front.position.set(0, 0, 0); front.rotation.y = Math.PI; g.add(front);
  for (const [x, w, o] of [[-9.5, 10, { seed: 1, shop: { name: 'Fromagerie', color: '#28503c', awning: '#d8c9a3', lit: true } }], [9.5, 10, { seed: 6, shop: { name: 'Fleuriste', color: '#3f5f3f', awning: '#d48a9a', lit: true } }], [-19, 9, { seed: 2 }], [19, 9, { seed: 7 }]]) { const f = facade(w, o); f.position.set(x, 0, 0); f.rotation.y = Math.PI; g.add(f); }
  for (const [x, o] of [[-15, { seed: 8 }], [-5, { seed: 9, shop: { name: 'Café du Coin', color: '#7a2a2a', awning: '#b23a32', lit: true } }], [5, { seed: 11 }], [15, { seed: 10, shop: { name: 'Librairie', color: '#23345e', awning: '#d8c9a3', lit: true } }]]) { const f = facade(10, o); f.position.set(x, 0, -13); g.add(f); }
  for (const x of [-7.6, 6.4]) { const t = tree(x > 0 ? 33 : 34); t.position.set(x, 0, -2.5); g.add(t); world.add([x - .2, 0, -2.7], [x + .2, 3, -2.3], 'tree'); }
  { const l = streetLamp(); l.position.set(3.6, 0, -2.85); g.add(l); } for (let x = -5.4; x < 3; x += 1.4) bollard(x, 0, -2.95, g);
  world.add([-30, -1, -3.4], [30, 3, -3.05], 'glass'); world.add([-9.6, 0, -4], [-9.2, 3, 1], 'glass'); world.add([7.2, 0, -4], [7.6, 3, 1], 'glass');
  solid([-9.6, 0, -.28], [X0 - .1, 3, .4]); solid([X1 + .1, 0, -.28], [9, 3, .4]);
  world.add([3.42, 0, -3.05], [3.78, 3, -2.67], 'lamp'); for (let x = -5.4; x < 3; x += 1.4) world.add([x - .05, 0, -3.05], [x + .05, .98, -2.9], 'bollard');

  // ---------- the shop front ----------
  const teal = M.paint('#23404a'), brass = M.brass(), glass = M.glass(.12), trim = surface('stone', '#ece2cf', { scale: .7 });
  const D0 = DOOR - .52, D1 = DOOR + .52;
  for (const [a, b] of [[-4.5, D0], [X1 - .3, 4.5]]) { slab(a, b, 0, 3.05, -.12, .14, teal); const w = b - a; for (const [y, h] of [[.5, .7], [1.85, 1.7]]) if (w > .3) put(frameGeo(w - .22, h, [[0, 0], [0, .014], [.02, .02], [.03, .006]]), brass, (a + b) / 2, y, -.121, g).rotation.y = Math.PI; }
  slab(-4.5, 4.5, 3.02, 3.8, -.14, .16, teal); slab(-4.56, 4.56, 3.76, 3.86, -.24, .16, teal); slab(D1, X1 - .3, 0, .5, -.1, .14, teal); slab(D1, D1 + .12, .5, 3.05, -.1, .14, teal); slab(D0, D1, 2.38, 2.5, -.08, .12, teal);
  board(5.6, .5, lettering('BOULANGERIE', 5.6, .5, { bg: '#23404a', fg: '#e9cf8e', edge: null, font: '600 {}px "Cormorant Garamond", Georgia, serif', size: .92 }), 0, 3.4, -.145, g, { ry: Math.PI, rough: .35 });
  { const w = X1 - .3 - D1 - .12, x = D1 + .12 + w / 2; put(new THREE.PlaneGeometry(w, 2.5), glass, x, 1.77, 0, g, false); for (const k of [-1 / 6, 1 / 6]) slab(x + k * w - .02, x + k * w + .02, .5, 3.02, -.03, .03, brass); put(new THREE.PlaneGeometry(1.04, .5), glass, DOOR, 2.77, 0, g, false);
    const gold = drawing('vitre-pain', 1024, 256, (c) => { c.clearRect(0, 0, 1024, 256); c.fillStyle = '#f0d391'; c.textAlign = 'center'; c.font = 'italic 600 120px "Cormorant Garamond", Georgia, serif'; c.fillText('Maison Tournier', 512, 120); c.font = '600 44px "Cormorant Garamond", Georgia, serif'; c.fillText('PAINS  ·  VIENNOISERIES  ·  PÂTISSERIES', 512, 200); });
    put(new THREE.PlaneGeometry(2.3, .575), plain('#ffffff', { map: gold, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .3, metalness: .4 }), x, 2.2, -.012, g, false).rotation.y = Math.PI;
    // what is in the window: baskets of sticks and round loaves on a low shelf
    slab(D1 + .12, X1 - .3, .5, .54, 0, .62, M.wood('#b8895a')); for (const s of [D1 + .2, X1 - .4]) slab(s - .03, s + .03, 0, .5, .5, .58, M.wood('#9c7248'));
    const r = rng(3); for (let b = 0; b < 4; b++) { const q = new THREE.Group(); q.position.set(D1 + .7 + b * 1.4, .54, .3); g.add(q); const wk = plain('#a9824e', { roughness: .75 }); for (let j = 0; j < 7; j++) { const t = put(new THREE.TorusGeometry(.2 + j * .006, .011, 6, 28), wk, 0, .01 + j * .018, 0, q); t.rotation.x = Math.PI / 2; t.scale.set(1.4, .85, 1); } const L = b % 2 ? loaf(.2, .04, 3, 1, 30) : loaf(.5, .031, 5, 0, 44); for (let i = 0; i < (b % 2 ? 9 : 6); i++) { const c = L.clone(); if (b % 2) { c.position.set((i % 3 - 1) * .13, .03 + (i / 3 | 0) * .05, (r() - .5) * .16); c.rotation.y = r() * 6; } else { c.position.set((i % 3 - 1) * .02, .09 + (i / 3 | 0) * .05, (i % 3 - 1) * .075); c.rotation.set(0, (r() - .5) * .3, .06); } q.add(c); } }
  }
  world.add([-4.6, 0, -.12], [D0, 3.2, .14], 'wall'); block([-4.6, 0, -.12], [D0, 3.2, .14]); world.add([D1, 0, -.1], [4.6, .54, .62], 'window'); world.add([D1, .5, -.1], [4.6, 3.2, .1], 'glass'); block([D1, 0, -.1], [4.6, .54, .6]);
  const doorBox = world.add([D0, 0, -.06], [D1, 2.4, .08], 'glass');
  const door = new THREE.Group(); door.position.set(D0, 0, .02); door.userData.dynamic = true; g.add(door);
  { const w = 1.03; for (const [x, y, a, b] of [[.05, 0, .1, 2.36], [w - .05, 0, .1, 2.36], [w / 2, 0, w, .34], [w / 2, 2.24, w, .12]]) rbox(a, b, .05, .008, teal, x, y, 0, door); put(new THREE.PlaneGeometry(w - .2, 1.9), glass, w / 2, 1.29, 0, door, false); for (const s of [-1, 1]) { tube([[w - .1, .85, s * .03], [w - .1, .87, s * .075], [w - .1, 1.28, s * .075], [w - .1, 1.3, s * .03]], .011, brass, door, 24, 8); } board(.3, .13, lettering('POUSSEZ', .3, .13, { bg: '#23404a', fg: '#e9cf8e' }), w / 2, 1.5, -.012, door, { ry: Math.PI }); board(.3, .13, lettering('TIREZ', .3, .13, { bg: '#23404a', fg: '#e9cf8e' }), w / 2, 1.5, .012, door); }
  { const b = turned([[0, .06], [.02, .06], [.03, .03], [.045, 0]], brass, D0 + .3, 2.5, .2, g, 20); tube([[D0 + .3, 2.62, .14], [D0 + .3, 2.62, .2], [D0 + .3, 2.55, .2]], .005, M.iron(), g, 10, 6); }

  // ---------- inside ----------
  const cream = surface('paint', '#efe4cd'), white = surface('metro', '#f6f3ea'), ceil = surface('paint', '#f4efe4');
  flat(X0, X1, 0, MID, surface('cabochon')); flat(X0, X1, MID, BACK + .1, surface('tomette')); flat(X0 - .2, X1 + .2, 0, BACK + .2, ceil, H, -1).castShadow = true; slab(X0 - .3, X1 + .3, H + .01, H + .12, .1, BACK + .2, ceil);
  for (const s of [-1, 1]) { const a = s < 0 ? X0 - .2 : X1, b = a + .2; slab(a, b, 0, H, 0, MID, cream); slab(a, b, 0, H, MID, BACK + .1, white); solid([a, 0, 0], [b, 3.2, BACK + .1]); const f = s < 0 ? X0 : X1 - .02; slab(f, f + .02, 0, .16, .15, MID, teal); slab(f, f + .02, .98, 1.03, .15, MID, brass); }
  // the wall between, with a way through on the left
  const G0 = -2.95, G1 = -1.75; for (const [z, m] of [[MID - .08, cream], [MID + .01, white]]) { slab(X0, G0, 0, H, z, z + .08, m); slab(G1, X1, 0, H, z, z + .08, m); slab(G0, G1, 2.2, H, z, z + .08, m); } for (const x of [G0, G1]) slab(x - .04, x + .04, 0, 2.24, MID - .11, MID + .12, teal); slab(G0 - .04, G1 + .04, 2.18, 2.28, MID - .11, MID + .12, teal);
  solid([X0, 0, MID - .1], [G0, 3.2, MID + .1]); solid([G1, 0, MID - .1], [X1, 3.2, MID + .1]);
  board(.9, .16, lettering('PRIVÉ', .9, .16, { bg: '#efe4cd', fg: '#7c2a22', edge: null }), (G0 + G1) / 2, 2.4, MID - .1, g, { ry: Math.PI });
  const V = vitrine(COUNTER.w); V.position.set(COUNTER.x, 0, COUNTER.z); g.add(V); solid([COUNTER.x - 1.82, 0, COUNTER.z - .37], [COUNTER.x + 1.82, 1.2, COUNTER.z + .37]);
  slab(COUNTER.x + 1.82, X1, 0, 1.17, COUNTER.z - .2, COUNTER.z + .2, teal); solid([COUNTER.x + 1.8, 0, COUNTER.z - .2], [X1, 1.2, COUNTER.z + .2]);
  { const t = new THREE.Group(); t.position.set(2.62, 1.2, 2.72); t.rotation.y = .2; g.add(t); rbox(.3, .1, .34, .015, plain('#2a2c2e', { roughness: .4 }), 0, 0, 0, t); const s = rbox(.28, .2, .03, .008, plain('#1a1c1e', { roughness: .3 }), 0, .1, .05, t); s.rotation.x = -.3; const p = rbox(.14, .015, .14, .004, M.steel(), -.42, .05, .05, t); rbox(.12, .05, .12, .01, plain('#e5e2da'), -.42, 0, .05, t); }
  const W = breadWall(COUNTER.w); W.position.set(COUNTER.x, 0, MID - .33); g.add(W); solid([COUNTER.x - 1.85, 0, MID - .56], [COUNTER.x + 1.85, 2.5, MID]);
  { const t = bistroTable(); t.g.position.set(-3.45, 0, 2.0); g.add(t.g); world.add([-3.77, .7, 1.68], [-3.13, .76, 2.32], 'table'); world.add([-3.53, 0, 1.92], [-3.37, .7, 2.08], 'table'); world.addHide([-3.95, 0, 1.45], [-2.98, .6, 2.55], 'table'); const c = bistroChair(); c.g.position.set(-3.5, 0, 2.68); c.g.rotation.y = Math.PI; g.add(c.g); world.add([-3.71, .45, 2.47], [-3.29, .49, 2.89], 'chair'); world.addHide([-3.75, 0, 2.45], [-3.25, .45, 2.9], 'chair'); }
  // the bakehouse
  const O = oven(); O.position.set(3.5, 0, 7.35); O.rotation.y = -Math.PI / 2; g.add(O); solid([2.92, 0, 6.33], [X1, 2.5, 8.37]);
  const T = worktable(); T.position.set(.3, 0, 7.45); g.add(T); world.add([-.85, .72, 6.95], [1.45, .9, 7.95], 'worktable'); for (const x of [-.77, 1.37]) for (const z of [7.03, 7.87]) world.add([x - .04, 0, z - .04], [x + .04, .72, z + .04], 'leg'); world.addHide([-.85, 0, 6.95], [1.45, .6, 7.95], 'worktable');
  for (const [x, z, s, ry] of [[-1.35, 9.75, 1, 0], [-.5, 9.75, 2, 0], [2.1, 5.5, 4, 0], [2.9, 5.5, 3, 0]]) { const q = breadRack(s); q.position.set(x, 0, z); q.rotation.y = ry; g.add(q); solid([x - .33, 0, z - .26], [x + .33, 1.85, z + .26]); }
  for (const [z, n] of [[5.75, 2], [6.45, 4]]) { const q = flour(n); q.position.set(-3.62, 0, z); q.rotation.y = Math.PI / 2; g.add(q); world.add([-3.9, 0, z - .36], [-3.34, .12 + n * .17, z + .36], 'flour'); }
  { const wood = M.wood('#b8895a'); slab(X0, X0 + .38, 1.5, 1.54, 6.2, 9.0, wood); for (const z of [6.4, 7.6, 8.8]) tube([[X0 + .01, 1.2, z], [X0 + .1, 1.3, z], [X0 + .3, 1.49, z]], .014, M.iron(), g, 12, 6); world.add([X0, 1.46, 6.2], [X0 + .38, 1.54, 9.0], 'shelf'); world.addHide([X0, 1.5, 6.2], [X0 + .4, 1.9, 9.0], 'shelf');   /* nobody looks up */ const tin = M.steel(); for (let i = 0; i < 3; i++) { const q = turned([[0, 0], [.085, 0], [.1, .1], [.095, .1], [.08, .008], [0, .008]], tin, X0 + .2, 1.54 + i * .03, 8.65, g, 30); } for (let i = 0; i < 3; i++) turned([[0, 0], [.06, 0], [.068, .02], [.068, .2], [.05, .23], [0, .235]], plain(['#c9c2b0', '#a5342a', '#23404a'][i], { roughness: .3 }), X0 + .16, 1.54, 8.0 + i * .17 - .02, g, 24); }
  // the back wall, with the door to the yard standing open
  const B0 = 1.35, B1 = 2.45; slab(X0, B0, 0, H, BACK, BACK + .2, white); slab(B1, X1, 0, H, BACK, BACK + .2, white); slab(B0, B1, 2.2, H, BACK, BACK + .2, white); solid([X0, 0, BACK], [B0, 3.2, BACK + .2]); solid([B1, 0, BACK], [X1, 3.2, BACK + .2]); world.add([B0, 0, BACK], [B1, 2.2, BACK + .3], 'glass');
  { const d = rbox(1.06, 2.16, .05, .01, teal, 0, 0, 0, g); d.position.set(B1 + .02, 1.08, BACK + .75); d.rotation.y = Math.PI / 2 - .15; for (const x of [B0, B1]) slab(x - .04, x + .04, 0, 2.24, BACK - .03, BACK + .23, teal); slab(B0 - .04, B1 + .04, 2.18, 2.26, BACK - .03, BACK + .23, teal); board(1.5, .24, lettering('LIVRAISONS  ·  CALAIS 6 h', 1.5, .24, { bg: '#f6f3ea', fg: '#23404a', edge: '#23404a' }), 1.9, 2.5, BACK - .004, g, { ry: Math.PI }); }
  flat(-6, 10, BACK + .1, 17, paving, -.01); slab(-6, 10, 0, 4.6, 16.6, 17, surface('ashlar', '#e6d8bd')); for (const x of [-6.2, 10]) slab(x, x + .2, 0, 4.6, BACK + .2, 17, surface('ashlar', '#e6d8bd'));
  const truck = van(); truck.position.set(2.3, 0, 13.0); truck.rotation.y = Math.PI; g.add(truck);
  const basket = hamper(); scene.add(basket); const HOME = [3.15, 0, 9.3]; basket.position.set(...HOME); const basketBox = world.add([2.68, 0, 9.0], [3.62, .5, 9.6], 'basket'); basket.userData.tag.visible = true;
  // the tin that wants knocking off
  const pan = new THREE.Group(); pan.userData.dynamic = true; g.add(pan); { const st = M.steel(); turned([[0, 0], [.09, 0], [.115, .075], [.123, .08], [.121, .085], [.108, .078], [.084, .008], [0, .008]], st, 0, 0, 0, pan, 40); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, q = rbox(.012, .075, .012, .004, st, Math.cos(a) * .104, 0, Math.sin(a) * .104, pan); q.rotation.set(Math.sin(a) * -.28, 0, Math.cos(a) * -.28); } } const TIN = [X0 + .26, 1.54, 7.35]; pan.position.set(...TIN); pan.rotation.z = -.08;
  // light
  const lamps = [], globe = plain('#fff6e2', { emissive: '#ffdba0', emissiveIntensity: 7 });
  for (const x of [-.2, 1.2, 2.6]) { cyl(.006, .006, .9, M.iron(), x, H - .9, 2.55, g, 6); put(new THREE.SphereGeometry(.1, 24, 16), globe, x, H - .98, 2.55, g, false); turned([[0, .06], [.04, .055], [.05, .02], [.055, 0]], brass, x, H - .92, 2.55, g, 20); lamps.push({ pos: [x, H - .98, 2.55], color: [1, .84, .62], power: 5, r: .12 }); }
  for (const x of [-1.6, 1.4]) { rbox(1.3, .06, .14, .02, plain('#e6e6e2'), x, H - .1, 7.4, g); box(1.22, .02, .08, plain('#fffaf0', { emissive: '#fff0d8', emissiveIntensity: 8 }), x, H - .12, 7.4, g).castShadow = false; lamps.push({ pos: [x, H - .2, 7.4], color: [1, .93, .82], power: 8, r: .2 }); }
  lamps.push({ pos: [2.75, 1.2, 7.35], color: [1, .5, .18], power: 1.6, r: .2 });
  const beams = [shaft(scene, [1.3, 1.8, .05], 4.6, 2.3, hour.dir, 5, .006, hour.warm), shaft(scene, [DOOR, 1.3, .05], .8, 1.9, hour.dir, 4, .006, hour.warm)];
  const sun = lights(scene, { hour, sunPos: hour.dir.map(v => v * 3.4), sunAt: [0, 0, 0], hemi: 1.6, shadowSize: 8.5, far: 60, mapSize: game.low ? 2048 : 4096 });

  // ---------- people ----------
  const person = (p, x, z, face, o = {}) => { const h = new Human(p); h.root.position.set(x, 0, z); h.yaw = h.faceTo = face * Math.PI / 180; Object.assign(h, o); scene.add(h.root); return h; };
  const seller = person(PEOPLE.seller, .5, 3.6, 180, { range: 5, scanAmp: .45, scanRate: .7, walk: .9, caughtLine: 'caughtV' });
  const baker = person(PEOPLE.baker, 2.2, 7.35, 90, { range: 4.6, scanAmp: .25, scanRate: .5, walk: 1, caughtLine: 'caughtB' });
  const first = person(PEOPLE.commuter, -5.6, -1.7, 90, { range: 3, walk: 1.15, caughtLine: 'caughtQ' }), second = person(PEOPLE.resident, 7, -1.7, -90, { range: 3, walk: 1.05, caughtLine: 'caughtQ' });
  const owner = person(PEOPLE.owner, 1.2, 1.7, 0, { blind: true }); owner.root.visible = false;

  const state = { door: 0, tin: null, served: 0 };
  const level = {
    id: 'boulangerie', scene, world, blockers, camOpts: { floor: 0 },
    spawn: { x: -4.7, y: 0, z: -1.15, rot: 90 },
    objective: UI.objBread, humans: [seller, baker, first, second], people: [seller, baker, first, second, owner], owner, flags: {}, shop: state,
    light: { exposure: hour.exposure, adapt: hour.adapt, sun: hour.dir, sky: 2, lamps, box: [[-8, -.12, -5], [8, 4, 14]], cell: .17, probes: [{ pos: [-3, 1.5, -2] }, { pos: [-1.4, 1.5, 1.6], min: [X0, 0, 0], max: [X1, H, MID] }, { pos: [0, 1.6, 6.3], min: [X0, 0, MID], max: [X1, H, BACK] }, { pos: [2, 1.6, 11.6] }] },
  };
  // He does his wall against the shop window, and it isn't clear that he knows it is a real one.
  addMime(game, level, 'mime', { range: 4.2, roam: [-7.4, -2.5, 6.4, -.62], beats: [{ x: 1.2, z: -.75, face: 0, act: 'wall', secs: 9, look: -90 }, { x: 4.4, z: -1.3, face: 90, act: 'rope', secs: 8, look: 260 }] });

  // ---------- comings and goings ----------
  const buy = (h, lines) => ({ fn: () => { if (level.flags.ending) return; for (const l of lines) game.say(l, { quiet: l === lines[0] }); } });
  const sells = [{ x: .4, z: 3.6, face: 180, wait: 6 }, { x: 1.9, z: 3.75, face: 0, wait: 5 }, { x: 1.9, z: 3.55, face: 180, wait: 5 }, { x: .2, z: 3.75, face: 0, wait: 4.5 }];
  const bakes = [{ x: 2.2, z: 7.35, face: 90, wait: 7.5, fn: h => { h.reach = .7; if (!level.flags.sung && game.player.pos.z > 4) { level.flags.sung = true; game.say('bakerSing', { quiet: true }); } } }, { x: 2.1, z: 8.45, fn: h => { h.reach = 0; } }, { x: .3, z: 8.4, face: 180, wait: 5.5, fn: h => { h.reach = .45; } }, { x: 2.0, z: 8.5, fn: h => { h.reach = 0; } }];
  const trip = (from, X, lines, home, wait) => [{ x: from, z: -1.75 }, { x: DOOR + .05, z: -1.3 }, { x: DOOR + .05, z: .95 }, { x: X, z: 1.72, face: 0, wait: 9, ...buy(null, lines) }, { x: DOOR + .3, z: 1.2 }, { x: DOOR + .05, z: -1.25 }, { x: home, z: -1.8, fn: h => { h.root.visible = h.active = false; }, wait }, { x: home, z: -1.8, fn: h => { h.root.visible = h.active = true; } }];
  const open = (o) => {
    for (const h of [seller, baker, first, second]) { h.crouch = 0; h.reach = 0; h.blind = false; h.lookAt = null; h.carry = null; h.root.visible = true; }
    seller.root.position.set(.4, 0, 3.6); seller.yaw = Math.PI; seller.setPath(sells, true); baker.root.position.set(2.2, 0, 7.35); baker.yaw = Math.PI / 2; baker.setPath(bakes, true);
    first.root.position.set(-9 + (o || 0), 0, -1.75); first.setPath(trip(-9, .9, ['shopHi', 'shopA'], 9.5, 5), true); second.root.position.set(15.5, 0, -1.8); second.setPath(trip(9, 2.2, ['shopB', 'shopBye'], -11, 6), true);
    state.tin = null; pan.position.set(...TIN); pan.rotation.set(0, 0, -.08); level.flags.sung = false; tinSpot.used = false;
  };
  const knock = () => {
    game.posePlay('scratch', .5); let v = 0, y = TIN[1], n = 0; level.flags.tin = true; state.tin = 0;
    game.anim(dt => { v -= 9.8 * dt; y += v * dt; pan.position.x = Math.min(-3.3, pan.position.x + dt * .9); pan.rotation.x += dt * 9 * (n < 3 ? 1 : 0); if (y < .02) { y = .02; v = -v * .42; n++; game.sound(n === 1 ? 'clink' : 'tap'); } pan.position.y = y; if (n >= 4) { pan.position.y = 0; pan.rotation.set(0, 0, 0); return false; } return true; });
    game.say('bakerHuh'); baker.reach = 0;
    const p = baker.root.position, way = p.z < 8 && p.x > 1.6 ? [{ x: 2.1, z: 8.45 }] : [];
    baker.setPath([...way, { x: -1.5, z: 8.5 }, { x: -2.65, z: 7.45, face: -90, wait: 11, fn: h => { h.crouch = .25; h.reach = .6; h.blind = true; game.say('bakerWhere'); } }, { x: -1.5, z: 8.5, fn: h => { h.crouch = 0; h.reach = 0; h.blind = false; } }, { x: 2.0, z: 8.5, fn: h => { h.setPath(bakes, true); } }]);
  };
  const tinSpot = { pos: new THREE.Vector3(X0 + .2, 1.54, 7.05), r: .5, label: 'Knock t’tin off', once: true, used: false, fn: knock };
  open();

  // ---------- the ending: the order for Atelier Morel ----------
  const pack = () => {
    const P = game.player, F = level.flags; F.ending = true; game.input.enabled = false; P.locked = true; for (const h of level.humans) h.blind = true; game.objective(null);
    const [bx, , bz] = HOME, over = (x, y, z) => { basket.position.set(x, y, z); };
    const rock = (k) => { const c = game.camera; let t = 0; game.rig.fixed = (dt) => { t += dt; const p = basket.getWorldPosition(new THREE.Vector3()); c.position.set(p.x + 1.05 + Math.sin(t * 2.1) * .03, p.y + .95 + Math.sin(t * 5.2) * .012, p.z - 1.15 * k); c.lookAt(p.x, p.y + .4, p.z); c.rotateZ(Math.sin(t * 2.6) * .025); }; };
    game.cutscene([
      { t: 0, fn: () => { basketBox.on = false; game.camShot([bx - .75, 1.25, bz - 1.35], [bx, .42, bz], { slide: [.08, -.05, .1] }); P.jumpTo(new THREE.Vector3(bx, .3, bz), () => { P.place(bx, .3, bz, 200); P.posed = true; game.cat.setPose('meerkat', 6); }); } },
      { t: 1.0, fn: () => { P.place(bx, .3, bz, 200); P.posed = true; game.cat.setPose('loaf', 4); game.sound('pad'); game.say('inBasket'); } },
      { t: 3.6, hush: true, fn: () => { game.camShot([bx - .42, .72, bz - .72], [bx - .02, .5, bz], { slide: [.03, 0, .03] }); game.say('smellsNice'); } },
      { t: 6.0, hush: true, fn: () => { // the cloth goes on, and up he goes
        basket.userData.cloth.visible = true; game.cat.root.visible = false; baker.reach = baker.crouch = 0; baker.carry = true; baker.root.position.set(-1.35, 0, 7.0); baker.yaw = Math.PI; baker.first = true; baker.walk = .85; baker.setPath([{ x: -2.35, z: 5.9 }, { x: -2.35, z: 3.3 }, { x: -1.6, z: 3.2 }]); baker.update(0); baker.chest.add(basket); basket.position.set(0, -.33, .42); basket.rotation.set(0, 0, 0);
        game.camShot([-2.9, 1.5, 1.7], [-2.25, 1.12, 5], { slide: [.05, 0, 0] }); game.sound('creak'); } },
      { t: 6.8, fn: () => game.say('moving') },
      { t: 10.6, hush: true, fn: () => { // on the counter, in front of a customer
        baker.carry = null; scene.add(basket); over(1.2, 1.2, 2.72); basket.rotation.set(0, 0, 0); baker.setPath([]); baker.root.position.set(-2.35, 0, 6.2); baker.yaw = baker.faceTo = 0; baker.setPath([{ x: -1.5, z: 8.4 }]);
        first.root.visible = second.root.visible = false; first.setPath([]); second.setPath([]); seller.setPath([]); seller.root.position.set(1.25, 0, 3.5); seller.yaw = seller.faceTo = Math.PI; seller.first = true; seller.lookAt = new THREE.Vector3(1.2, 1.55, 1.8); owner.root.visible = true; owner.root.position.set(1.2, 0, 1.78); owner.yaw = owner.faceTo = 0; owner.first = true; game.sound('thump');
        game.camShot([-.75, 1.72, 1.15], [1.35, 1.36, 2.85], { slide: [.12, 0, .02] }); game.say('order'); } },
      { t: 13.6, hush: true, fn: () => { owner.reach = 1; owner.lookAt = new THREE.Vector3(1.2, 1.5, 2.72); game.camShot([-.35, 1.86, 2.5], [1.2, 1.5, 2.2], { slide: [.05, .02, 0] }); } },
      { t: 14.5, fn: () => { let k = 0; const c = basket.userData.cloth; game.anim(dt => { k += dt * 2.2; c.position.set(0, Math.sin(Math.min(1, k) * 1.6) * .3, -k * .4); c.rotation.x = -k * .9; if (k > 1) { c.visible = false; return false; } return true; });
        game.cat.root.visible = true; P.place(1.2, 1.5, 2.72, 180); P.posed = true; game.cat.setPose('loaf', 40); game.sound('soft'); } },
      { t: 15.0, fn: () => { game.cat.setPose('disgust', 3); game.say('breadT1'); } },
      { t: 17.0, hush: true, fn: () => { owner.reach = .5; seller.lookAt = new THREE.Vector3(1.2, 1.5, 2.72); game.camShot([2.0, 2.12, 1.25], [1.1, 1.55, 2.8], { slide: [-.06, 0, 0] }); game.say('breadS'); } },
      { t: 19.0, hush: true, fn: () => { // over his shoulder, the van to Calais goes by
        owner.reach = 0; owner.lookAt = null; owner.carry = true; game.carry(owner); owner.yaw = owner.faceTo = Math.PI - .5; owner.first = true; owner.root.position.set(1.0, 0, 1.55); seller.lookAt = null; game.camShot([-.55, 1.5, 2.3], [1.3, 1.25, .2], { slide: [0, .01, .04] }); game.say('breadT2');
        truck.rotation.y = 0; truck.position.set(-15, -.12, -4.7); F.van = 0; } },
      { t: 24.5, hush: true, fn: () => game.next('home', false, { scene: 'homecoming' }) },
    ]);
  };
  level.finale = pack;

  let t = 0; const seen = {}, once = (k, when, fn) => { if (!seen[k] && when) { seen[k] = true; fn(); } };
  const lit = breadLive(game, level, { truck });   // the ovens, the sign, the van's headlamps
  level.update = (dt) => {
    t += dt; const P = game.player, p = P.pos; sun.follow(Math.max(-3, Math.min(3, p.x)), Math.max(0, Math.min(7.5, p.z))); for (const b of beams) b.tick(t);
    const near = [first, second].some(h => h.root.visible && Math.abs(h.root.position.x - DOOR) < .6 && h.root.position.z > -1.25 && h.root.position.z < 1.5), was = state.door;
    state.door = Math.max(0, Math.min(1, state.door + (near ? 1.6 : -.75) * dt)); if (!was && state.door) game.sound('ding'); door.rotation.y = -state.door * 1.5; doorBox.on = state.door < .35 && Math.abs(p.z) > .2;
    if (level.flags.van != null) { level.flags.van += dt; truck.position.x += 4.4 * dt; truck.userData.roll(4.4 * dt); }
    for (const h of [first, second]) h.blind = !!level.flags.ending || h.root.position.z < .3;   // out in the street nobody looks at a cat
    for (const h of level.people) h.update(dt); lit(dt);
    if (game.mode !== 'play' || level.flags.ending) return;
    once('in', p.z > .4, () => { game.objective(UI.objBread2); });
    once('tin', p.y > 1.2 && p.z > 5, () => game.say('tin', { quiet: true }));
    if (p.y > .4 && p.y < .7 && Math.abs(p.x - HOME[0]) < .45 && Math.abs(p.z - HOME[2]) < .3 && !P.arc) pack();
  };

  level.intro = [
    { t: 0, fn: () => { game.player.posed = true; game.cat.setPose('sit', 5); game.camShot([-2.2, 1.0, -3.9], [-1.5, 1.35, 0], { slide: [.3, .05, 0] }); game.say('bread1'); } },
    { t: 3.0, fn: () => { game.camShot([-.4, 1.1, 14.9], [2.6, 1.1, 12.9], { slide: [.2, 0, 0] }); game.say('bread2'); game.say('bread3'); } },
    { t: 6.4, fn: () => { game.player.posed = false; open(1.5); game.endIntro(); } },
  ];
  level.returned = { from: [-7.4, -1.7], line: 'backBread', cam: [-2.9, 1.15, -2.55] };
  level.afterReturn = () => open(1.5);
  level.spots = [['eclair', 1.8, 1.95], ['stick', .1, 4.1], ['leaves', 2.7, 1.95], ['oven', 2.6, 7.9]].map(([k, x, z]) => game.judgeSpot(k, x, z, .6)).concat([tinSpot, { pos: new THREE.Vector3(HOME[0] - .1, 0, HOME[2] - .5), r: .62, label: 'Get in t’basket', once: true, used: false, fn: pack }]);

  // Watch-me-play: he strolls up to have a look at the mime, and is carried off; the second time he thinks first.
  const inside = g => state.door > .7 && [first, second].some(h => h.root.visible && h.root.position.z > .5 && h.root.position.x < -1.6 && h.pi <= 3);
  level.autopilot = [{ go: [-3.4, -.6] }, { go: [-1.2, -1.3] }, { go: [.2, -1.4] }, { pose: 'sit', for: 40 }];
  const sellerAway = () => seller.pi === 2 && Math.abs(Math.cos(seller.yaw) - 1) < .3 || seller.pi === 0 && Math.abs(Math.cos(seller.yaw) - 1) < .3;
  level.autopilotRetry = [
    { go: [-3.4, -.6] }, { until: inside }, { go: [DOOR - .2, -.4] }, { go: [DOOR - .2, .8], sneak: true }, { go: [-3.3, 1.75], sneak: true }, { until: sellerAway, sneak: true, timeout: 20 }, { go: [-2.5, 3.0], sneak: true }, { go: [-2.4, 5.4] },
    { go: [-2.9, 5.75] }, { jump: [-3.6, .46, 5.75] }, { wait: .5 }, { jump: [-3.6, .8, 6.4] }, { wait: .4 }, { jump: [X0 + .2, 1.54, 6.55] }, { go: [X0 + .2, 7.02], sneak: true }, { wait: 2.2 }, { act: true }, { until: () => baker.crouch > .2 }, { wait: .5 },
    { jump: [-3.6, .8, 6.5] }, { jump: [-3.0, 0, 6.2] }, { go: [-1.4, 6.4] }, { go: [1.9, 6.5] }, { go: [2.2, 8.6] }, { go: [2.95, 8.75] }, { act: true }, { wait: 40 },
  ];
  return level;
}
