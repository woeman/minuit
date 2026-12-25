// For the riverside: the coach to Liverpool, Cilla's basket, the booksellers' boxes, crowd barriers and the café's blackboard.
import * as THREE from 'three';
import { M, rng } from './materials.js';
import { surface, plain, metric } from './assets.js';
import { put, box, rbox, cyl, turned, tube, sheet, fuse, curve } from './shapes.js';
import { drawing } from './props.js';
import { wheel, display } from './vehicle.js';
import { board, lettering, suitcase } from './rail.js';

const TAU = Math.PI * 2, V2 = THREE.Vector2;
const at = (o, x, y, z, parent, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; parent?.add(o); return o; };
const hole = (S, a, b, y0, y1, r) => { const p = new THREE.Path(); p.moveTo(a + r, y0); p.lineTo(b - r, y0); p.quadraticCurveTo(b, y0, b, y0 + r); p.lineTo(b, y1 - r); p.quadraticCurveTo(b, y1, b - r, y1); p.lineTo(a + r, y1); p.quadraticCurveTo(a, y1, a, y1 - r); p.lineTo(a, y0 + r); p.quadraticCurveTo(a, y0, a + r, y0); S.holes.push(p); };

// ---------- the coach ----------
// It faces +z and its door is on its right (-x), at the front, as on every French coach. The seats are above the luggage.
export const COACH = { len: 12, w: 2.55, top: 3.5, floor: 1.2, door: [4.3, 5.25], button: [4.0, 1.3], hold: [-1.5, .7], back: [.42, 1.98, -5.62] };
const FRONT = 3.45, REAR = -2.9;   // the wheels
export function coach() {
  const g = new THREE.Group(), S = new THREE.Group(); g.add(S); g.userData.dynamic = true;
  const { len, w, floor } = COACH, side = w / 2, end = len / 2, BODY = '#f1ede2';
  const paint = plain(BODY, { roughness: .24, clearcoat: 1, clearcoatRoughness: .05 }), green = plain('#1d5546', { roughness: .24, clearcoat: 1 }), red = plain('#b6352a', { roughness: .24, clearcoat: 1 }), rub = plain('#121314', { roughness: .75 }), dark = plain('#0e0f10', { roughness: .5 }), ch = M.chrome();
  const tint = plain('#141a1b', { roughness: .03, transparent: true, opacity: .66, depthWrite: false, envMapIntensity: 2 }), clear = plain('#26302f', { roughness: .02, transparent: true, opacity: .26, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 2 });
  const face = (W, H, mat, x, y, z, ry, parent = S) => { const m = put(new THREE.PlaneGeometry(W, H), mat, x, y, z, parent, false); m.rotation.y = ry; return m; };

  // the sides, cut for wheels, windows, the door and the luggage hold
  const BAYS = [[-5.55, -4.15], [-4.05, -2.55], [-2.45, -.95], [-.85, .65], [.75, 2.25], [2.35, 4.05]];
  for (const s of [-1, 1]) {
    const O = new THREE.Shape(); O.moveTo(-end + .06, .34); for (const z of [REAR, FRONT]) { O.lineTo(z - .58, .34); O.absarc(z, .5, .58, Math.PI, 0, true); O.lineTo(z + .58, .34); } O.lineTo(end - .2, .34); O.lineTo(end - .2, 3.2); O.lineTo(-end + .06, 3.2); O.closePath();
    for (const [a, b] of BAYS) hole(O, a, b, 1.72, 2.98, .06);
    if (s < 0) { hole(O, ...COACH.door, .36, 3.0, .05); hole(O, ...COACH.hold, .5, 1.18, .03); } else hole(O, 4.2, 5.45, 1.5, 2.8, .08);
    const e = new THREE.ExtrudeGeometry(O, { depth: .05, bevelEnabled: false, curveSegments: 22 }); e.rotateY(-Math.PI / 2); put(metric(e), paint, s > 0 ? side : -side + .05, 0, 0, S);
    for (const [a, b] of BAYS) { face(b - a, 1.26, tint, s * (side - .018), 2.35, (a + b) / 2, s * Math.PI / 2); }
    for (const [a] of BAYS.slice(1)) box(.02, 1.3, .1, dark, s * (side - .004), 1.7, a - .05, S);          // the black posts between the windows
    if (s > 0) face(1.25, 1.3, clear, side - .02, 2.15, 4.825, Math.PI / 2);
    // stripes along the skirt, broken at the door and the hold
    const runs = s < 0 ? [[-end + .18, COACH.hold[0] - .03], [COACH.hold[1] + .03, COACH.door[0] - .03], [COACH.door[1] + .03, end - .22]] : [[-end + .18, end - .22]];
    for (const [a, b] of runs) { box(.006, .1, b - a, green, s * (side + .003), 1.44, (a + b) / 2, S); box(.006, .028, b - a, red, s * (side + .003), 1.38, (a + b) / 2, S); } box(.006, .06, len - .4, green, s * (side + .003), 3.06, 0, S);
    for (const z of [REAR, FRONT]) { const a = new THREE.Shape(); a.absarc(0, 0, .62, 0, Math.PI, false); a.absarc(0, 0, .57, Math.PI, 0, true); const q = new THREE.ExtrudeGeometry(a, { depth: .02, bevelEnabled: false, curveSegments: 24 }); q.rotateY(Math.PI / 2); put(q, rub, s > 0 ? side - .002 : -side - .018, .5, z, S); }
    // seams of the locker doors, and the little orange side lamps
    for (const z of [-5.0, -4.2, -1.55, .75, 1.9, 2.7]) box(.004, .82, .008, dark, s * (side + .001), .36, z, S); for (const z of [-4.6, -1.8, .95, 2.5, 5.45]) rbox(.012, .035, .1, .004, plain('#d8791c', { roughness: .2 }), s * (side + .006), .62, z, S);
  }
  // the firm's name, painted on both sides
  const name = drawing('dubreuil', 2048, 300, (c) => { c.fillStyle = BODY; c.fillRect(0, 0, 2048, 300); c.fillStyle = '#1d5546'; c.textAlign = 'center'; c.font = 'italic 700 168px "Cormorant Garamond", Georgia, serif'; c.fillText('Voyages Dubreuil', 1024, 150, 1500); c.fillStyle = '#b6352a'; c.font = '700 74px Jost, Arial, sans-serif'; c.fillText('PARIS   ·   CALAIS   ·   LIVERPOOL', 1024, 258, 1700); }), paintName = plain('#ffffff', { map: name, roughness: .24, clearcoat: 1 });
  face(3.4, .5, paintName, side + .004, 1.06, .3, Math.PI / 2); face(3.4, .5, paintName, -side - .004, 1.06, 2.05 - .02, -Math.PI / 2).scale.setScalar(.5);

  // the roof, rounded over at the edges, with its air unit and two hatches
  const sec = curve([[side - .001, 3.18], [side - .02, 3.32], [side - .12, 3.43], [side - .4, 3.485], [0, 3.51], [-side + .4, 3.485], [-side + .12, 3.43], [-side + .02, 3.32], [-side + .001, 3.18]], 32);
  sheet(32, 20, (u, v) => { const p = sec[Math.round(u * 32)], t = v * 2 - 1, k = Math.pow(Math.abs(t), 16); return [p[0] * (1 - k * .08), p[1] - k * .2 * Math.max(0, (p[1] - 3.18) / .33), t * (end - .02)]; }, plain(BODY, { roughness: .24, clearcoat: 1, side: THREE.DoubleSide }), S);
  rbox(1.8, .17, 2.6, .07, paint, 0, 3.49, -1.2, S); for (let i = 0; i < 10; i++) box(1.4, .012, .06, dark, 0, 3.662, -2.2 + i * .22, S); for (const z of [-4.4, 2.8]) rbox(.7, .05, .7, .02, plain('#dcd8cc', { roughness: .4 }), 0, 3.5, z, S);

  // the front: one tall windscreen, the destination, lamps and hanging mirrors
  const skin = (y0, y1, mat, sgn, k, lean, off = 0) => sheet(26, 8, (u, v) => { const x = u * 2 - 1, y = y0 + (y1 - y0) * v; return [sgn * x * (side - .002), y, sgn * (end + off - k * Math.pow(Math.abs(x), 4) - Math.max(0, y - 1.2) ** 2 * lean)]; }, mat, S);
  skin(.34, 1.26, paint, 1, .2, .045); skin(1.26, 1.36, green, 1, .2, .045); skin(2.86, 3.3, plain('#0c0d0e', { roughness: .1, clearcoat: 1 }), 1, .2, .045); skin(1.36, 2.86, clear, 1, .2, .045).castShadow = false;
  display('LIVERPOOL', 1.7, .3, 0, 3.06, end - .12, S); box(2.2, .1, .05, rub, 0, .32, end + .005, S);
  face(1.5, .3, plain('#ffffff', { map: drawing('dubreuilnez', 1024, 200, c => { c.fillStyle = BODY; c.fillRect(0, 0, 1024, 200); c.fillStyle = '#1d5546'; c.textAlign = 'center'; c.font = 'italic 700 150px "Cormorant Garamond", Georgia, serif'; c.fillText('Dubreuil', 512, 142); }), roughness: .24, clearcoat: 1 }), 0, 1.02, end + .004, 0);
  for (const s of [-1, 1]) {
    for (const [x, r, b] of [[1.0, .09, .115], [.79, .072, .05]]) { const c0 = turned([[0, 0], [r, 0], [r + .012, .02], [r + .012, .03], [r, .032], [r * .9, .012], [0, .004]], ch, s * x, .74, end - b, S, 28); c0.rotation.x = Math.PI / 2; const l = put(new THREE.SphereGeometry(r * .95, 22, 10, 0, 7, 0, 1.1), plain('#eef4f6', { roughness: .04, emissive: '#fff3d8', emissiveIntensity: 1.6 }), s * x, .74, end - b - .03, S); l.rotation.x = Math.PI / 2; l.scale.y = .6; }
    rbox(.12, .06, .03, .012, plain('#d8791c', { roughness: .15 }), s * 1.12, .55, end - .16, S);
    tube([[s * (side - .1), 3.2, end - .22], [s * (side + .02), 3.28, end + .2], [s * (side + .1), 3.1, end + .36]], .022, rub, S, 18, 8); rbox(.22, .46, .1, .045, rub, s * (side + .1), 2.62, end + .36, S); face(.18, .4, M.mirror(), s * (side + .1), 2.85, end + .307, Math.PI);
    tube([[s * .2, 1.38, end + .012], [s * .6, 1.5, end + .0], [s * .98, 2.2, end - .2]], .01, rub, S, 14, 6);
  }
  const plate = plain('#ffffff', { map: lettering('VD-062-LP', .52, .11, { bg: '#f1f0ea', fg: '#17181a', edge: '#1d3f94' }), roughness: .35 }); face(.52, .11, plate, 0, .55, end + .012, 0);

  // the back: a wide window she can be seen through, lamps, and the engine's grille
  const B = new THREE.Shape([[-side, .34], [side, .34], [side, 3.3], [-side, 3.3]].map(p => new V2(...p))); hole(B, -1.02, 1.02, 1.78, 2.86, .12); const be = new THREE.ExtrudeGeometry(B, { depth: .05, bevelEnabled: false }); put(metric(be), paint, 0, 0, -end + .02, S);
  face(2.04, 1.08, plain('#26302f', { roughness: .03, transparent: true, opacity: .16, depthWrite: false, envMapIntensity: 1.4 }), 0, 2.32, -end + .03, Math.PI);
  for (let i = 0; i < 10; i++) box(1.5, .03, .014, dark, 0, .62 + i * .055, -end + .014, S); display('LIVERPOOL', .9, .17, 0, 3.05, -end + .012, S, Math.PI, 2); face(.52, .11, plate, 0, .47, -end + .012, Math.PI);
  face(1.7, .26, plain('#ffffff', { map: drawing('dubreuildos', 1024, 156, c => { c.fillStyle = BODY; c.fillRect(0, 0, 1024, 156); c.fillStyle = '#1d5546'; c.textAlign = 'center'; c.font = 'italic 700 112px "Cormorant Garamond", Georgia, serif'; c.fillText('Voyages Dubreuil', 512, 112, 980); }), roughness: .24 }), 0, 1.5, -end + .015, Math.PI);
  for (const s of [-1, 1]) { rbox(.2, .5, .05, .025, plain('#7d1212', { roughness: .1, emissive: '#a51616', emissiveIntensity: .35 }), s * 1.1, 1.0, -end + .015, S); rbox(.2, .12, .05, .025, plain('#c4641a', { roughness: .12 }), s * 1.1, .85, -end + .012, S); }
  box(w - .1, .1, len - .3, dark, 0, .26, 0, S);

  // inside: the floor, rows of tall seats, the racks and the back shelf
  const cloth = surface('velvet', '#2b5a50'), cloth2 = surface('velvet', '#8d3b2f'), grey = plain('#c9c6bd', { roughness: .6 });
  box(w - .12, .04, len - 1.9, plain('#4a4c4d', { roughness: .9 }), 0, floor - .04, -.6, S); const ceil = new THREE.PlaneGeometry(w - .12, len - .3); ceil.rotateX(Math.PI / 2); put(ceil, grey, 0, 3.16, 0, S, false);
  for (const s of [-1, 1]) { rbox(.5, .07, len - 2.2, .03, grey, s * (side - .32), 2.86, -.5, S); for (let z = -4.6; z < 3.6; z += .86) { if (s < 0 && z > 3.4) continue; for (const k of [-.24, .24]) { const x = s * .72 + k; rbox(.44, .12, .44, .05, cloth, x, floor + .32, z, S); const b = rbox(.44, .74, .1, .045, cloth, x, floor + .4, z - .22, S); b.rotation.x = -.13; const h = rbox(.28, .16, .1, .04, cloth2, x, floor + 1.06, z - .31, S); h.rotation.x = -.13; } rbox(.05, .3, .4, .015, dark, s * .72, floor, z, S); } }
  rbox(w - .2, .52, .36, .05, cloth, 0, floor + .22, -end + .42, S);                                       // the back seat, wide enough to stand on
  { const D = at(new THREE.Group(), 0, 0, end - 1.0, S); rbox(1.5, .46, .5, .1, dark, .35, 1.12, .42, D); const wh = put(new THREE.TorusGeometry(.24, .015, 10, 40), dark, .62, 1.72, .12, D); wh.rotation.x = -.9; tube([[.62, 1.72, .12], [.62, 1.5, .3]], .03, dark, D, 1, 10); rbox(.5, .13, .5, .05, cloth, .62, 1.2, -.36, D); const b = rbox(.5, .86, .11, .05, cloth, .62, 1.32, -.62, D); b.rotation.x = -.1; }
  // three steps up, with a strip of light along each
  const [d0, d1] = COACH.door, dz = (d0 + d1) / 2, dw = d1 - d0; for (let i = 0; i < 3; i++) { const y = .36 + i * .28; box(.34, .04, dw - .04, plain('#3a3c3d', { roughness: .85 }), -side + .2 + i * .32, y, dz, S); box(.02, .26, dw - .04, grey, -side + .38 + i * .32, y + .03, dz, S); box(.012, .018, dw - .06, plain('#ffffff', { emissive: '#ffd9a0', emissiveIntensity: 2.2 }), -side + .035 + i * .32, y + .025, dz, S); }
  for (const z of [d0 + .01, d1 - .01]) box(1.0, 2.6, .02, grey, -side + .55, .38, z, S); tube([[-side + .16, 1.15, d0 + .06], [-side + .75, 1.75, d0 + .06], [-side + .75, 2.1, d0 + .06]], .016, plain('#d6a92c', { roughness: .3 }), S, 20, 10);

  // the hold, open, half full of other people's luggage
  { const [a, b] = COACH.hold, m = (a + b) / 2, W = b - a, H = at(new THREE.Group(), 0, 0, 0, S), felt = plain('#3b3d3e', { roughness: .95 }); box(1.7, .02, W, felt, -side + .87, .48, m, H); box(1.7, .02, W, felt, -side + .87, 1.17, m, H); box(.02, .7, W, felt, -side + 1.7, .48, m, H); for (const z of [a, b]) box(1.7, .7, .02, felt, -side + .87, .48, z, H);
    for (const [x, z, r, c] of [[-.95, -1.1, .1, [.62, .24, .46, '#7a4a2c', 'old']], [-.95, -.4, -.12, [.62, .3, .42, '#24485a', 'old']], [-.9, .3, .05, [.6, .3, .34, '#6a2f38', 'bag']], [-.45, -.7, .2, [.62, .44, .4, '#8a8d5a', 'old']]]) { const q = suitcase(...c); q.position.set(x, .5, z); q.rotation.y = Math.PI / 2 + r; H.add(q); }
    const f = at(new THREE.Group(), -side + .01, 1.2, m, S); f.rotation.z = 1.32; box(.03, .68, W - .02, paint, 0, -.68, 0, f); box(.006, .08, W - .02, green, -.018, -.12, 0, f); for (const z of [-1, 1]) tube([[-side + .03, .95, m + z * (W / 2 - .06)], [-side - .42, 1.1, m + z * (W / 2 - .06)]], .012, ch, S, 1, 8); }

  // the button that opens the door, in its own round plate
  const [bz, by] = COACH.button; { const q = at(new THREE.Group(), -side - .002, by, bz, S, -Math.PI / 2); const c0 = cyl(.062, .062, .012, plain('#d9dad6', { roughness: .3, metalness: .6 }), 0, 0, 0, q, 32); c0.rotation.x = Math.PI / 2; c0.position.set(0, 0, .006); board(.13, .035, lettering('PORTE', .13, .035, { bg: '#1c1d1f', edge: null }), 0, -.085, .004, q); }
  const lit = plain('#1f8a48', { roughness: .25, emissive: '#35e07a', emissiveIntensity: 1.6 }).clone(); lit.userData = {}; const knob = turned([[0, 0], [.04, 0], [.038, .014], [.02, .02], [0, .021]], lit, -side - .012, by, bz, g, 28); knob.rotation.z = Math.PI / 2; knob.userData.dynamic = true;

  // the door: one leaf, glazed, that swings out and slides back along the side
  const D = at(new THREE.Group(), -side + .02, 0, dz, g); D.userData.dynamic = true; for (const s of [-1, 1]) rbox(.045, 2.6, .07, .012, rub, 0, .37, s * (dw / 2 - .04), D); for (const [y, h] of [[.37, .42], [1.5, .08], [2.89, .08]]) box(.045, h, dw - .1, y < 1 ? paint : rub, 0, y, 0, D); for (const [y, h] of [[1.145, .72], [2.235, 1.32]]) { const p = put(new THREE.PlaneGeometry(dw - .12, h), plain('#2a3436', { roughness: .03, transparent: true, opacity: .4, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 2 }), 0, y, 0, D, false); p.rotation.y = -Math.PI / 2; } tube([[.04, 1.1, -.3], [.07, 1.2, -.3], [.07, 2.0, -.3], [.04, 2.1, -.3]], .013, plain('#d6a92c', { roughness: .3 }), D, 16, 8); fuse(D);
  g.userData.door = k => { D.position.x = -side + .02 - Math.sin(Math.min(1, k * 2.2) * Math.PI / 2) * .11; D.position.z = dz - Math.max(0, k - .25) / .75 * (dw + .02); lit.emissiveIntensity = k > .02 ? 3.4 : 1.6; };

  fuse(S); const wheels = []; for (const s of [-1, 1]) for (const z of [REAR, FRONT]) { const h = at(new THREE.Group(), 0, 0, 0, g); wheel(h, s, z, side); fuse(h.children[0]); h.children[0].userData.dynamic = h.userData.dynamic = true; wheels.push([h.children[0], s]); }
  g.userData.roll = d => { for (const [q, s] of wheels) q.children.forEach(m => { m.rotation.y -= s * d / .5; }); };
  return g;
}

// ---------- the picnic basket she is kept in ----------
// Woven willow, lying on its side like a barrel cut flat underneath, with a wire door at the front (+z). userData.door(0..1) opens it.
export function basket() {
  const g = new THREE.Group(), S = new THREE.Group(); g.add(S); g.userData.dynamic = true; const will = [plain('#b98f58', { roughness: .75 }), plain('#8f6a3a', { roughness: .75 })], W = .27, H = .43, D = .6;
  // one hoop: up one side, over the top and down the other
  const hoop = (z, k, out, big = 1) => { const p = [], n = 34; for (let i = 0; i <= n; i++) { const t = i / n, a = Math.PI * t, o = ((i + k) % 2 ? 1 : -1) * out, c = Math.cos(a), s = Math.sin(a), q = 2.6, m = Math.pow(Math.pow(Math.abs(c), q) + Math.pow(Math.abs(s), q), -1 / q); p.push(new THREE.Vector3(c * m * (W * big + o), .02 + s * m * (H * big - .02 + o), z)); } return new THREE.CatmullRomCurve3(p); };
  for (let j = 0; j < 38; j++) put(new THREE.TubeGeometry(hoop(-D / 2 + .008 + j * .0158, j, .006), 72, .0088, 5), will[j % 7 ? 0 : 1], 0, 0, 0, S); for (const z of [-D / 2, D / 2, D / 2 + .016]) put(new THREE.TubeGeometry(hoop(z, 0, 0, 1.015), 60, .015, 7), will[1], 0, 0, 0, S);
  for (let i = 0; i < 9; i++) { const y = .04 + i * .045, x = W * Math.pow(Math.max(0, 1 - Math.pow((y - .02) / (H - .02), 2.6)), 1 / 2.6); tube([[-x, y, -D / 2 + .012], [0, y, -D / 2 - .004], [x, y, -D / 2 + .012]], .014, will[i % 3 ? 0 : 1], S, 14, 6); }   // the back
  rbox(W * 2 + .03, .025, D + .03, .01, will[1], 0, 0, 0, S); tube([[0, H, -.12], [0, H + .07, -.1], [0, H + .09, 0], [0, H + .07, .1], [0, H, .12]], .014, will[1], S, 26, 8);
  const cloth = M.fabric('#c9574a', { side: THREE.DoubleSide }); rbox(W * 2 - .06, .05, D - .06, .025, cloth, 0, .025, 0, S);
  board(.15, .075, drawing('clementine', 384, 192, (c) => { c.fillStyle = '#f5ecd8'; c.fillRect(0, 0, 384, 192); c.strokeStyle = '#d9792a'; c.lineWidth = 8; c.strokeRect(10, 10, 364, 172); c.fillStyle = '#7a3a1a'; c.font = 'italic 600 62px "Cormorant Garamond", Georgia, serif'; c.textAlign = 'center'; c.fillText('Clémentine', 192, 114); }), .0, H + .012, D / 2 + .034, S, { rough: .9 });
  // the wire door, hinged on its left
  const G = at(new THREE.Group(), -W + .02, 0, D / 2 + .012, g), wire = plain('#b9bdbf', { roughness: .3, metalness: .9 }); G.userData.dynamic = true;
  const topAt = x => .02 + (H - .035) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / W, 2.6)), 1 / 2.6); const rim = []; for (let i = 0; i <= 30; i++) { const x = -W + .02 + (2 * W - .04) * i / 30; rim.push([x + W - .02, topAt(x), 0]); }
  tube([[0, .035, 0], ...rim, [2 * W - .04, .035, 0]], .0055, wire, G, 60, 6); tube([[0, .035, 0], [2 * W - .04, .035, 0]], .0055, wire, G, 1, 6); for (let i = 1; i < 10; i++) { const x = -W + .02 + (2 * W - .04) * i / 10; tube([[x + W - .02, .035, 0], [x + W - .02, topAt(x), 0]], .0028, wire, G, 1, 5); } tube([[.02, .2, 0], [2 * W - .06, .2, 0]], .0028, wire, G, 1, 5); rbox(.05, .028, .016, .005, M.brass(), 2 * W - .06, .19, .006, G); fuse(G);
  fuse(S); g.userData.door = k => { G.rotation.y = -k * 1.9; }; return g;
}

// ---------- the quay ----------
// A bookseller's box on the river wall, painted the green they all have to be. It hangs over a wall whose top is at y = 0; the street is at -z.
export function bookbox(open = true, seed = 1) {
  const g = new THREE.Group(), gr = M.paint('#24412f', { rough: .9 }), r = rng(seed * 31 + 7), W = 1.9, D = .72;
  rbox(W, .34, D, .012, gr, 0, .02, 0, g); for (const x of [-.7, .7]) { box(.06, .05, D + .1, M.iron(), x, -.03, 0, g); box(.03, .3, .05, M.iron(), x, -.28, -D / 2 - .03, g); }
  if (!open) { const l = rbox(W + .05, .05, D + .06, .015, gr, 0, .36, 0, g); l.rotation.x = -.06; for (const x of [-.6, .6]) rbox(.05, .09, .03, .006, M.brass(), x, .29, -D / 2 - .02, g); return fuse(g); }
  const lid = at(new THREE.Group(), 0, .36, D / 2, g); lid.rotation.x = .22; rbox(W + .05, .74, .045, .012, gr, 0, 0, 0, lid); for (const s of [-1, 1]) tube([[s * (W / 2 - .02), .36, -.1], [s * (W / 2 - .02), .86, D / 2 + .08]], .008, M.iron(), g, 1, 6);
  // books spine up along the front, prints and maps pegged inside the lid
  for (let x = -W / 2 + .06; x < W / 2 - .06;) { const t = .014 + r() * .03, h = .15 + r() * .08; const b = rbox(t, h, .16, .002, plain(['#7b2e2a', '#23405e', '#c49a47', '#e6dfcd', '#2f4a34', '#8a6a4a', '#4a3a5a'][(r() * 7) | 0], { roughness: .7 }), x + t / 2, .3, -.2 + r() * .02, g); b.rotation.z = (r() - .5) * .08; x += t + .002; }
  for (let x = -W / 2 + .06; x < W / 2 - .06;) { const t = .016 + r() * .035; rbox(t, .17 + r() * .1, .17, .002, plain(['#d9cdb5', '#5a2f28', '#38506a', '#a8843c', '#6d7a55'][(r() * 5) | 0], { roughness: .7 }), x + t / 2, .31, .08, g); x += t + .002; }
  const prints = drawing('estampes', 1024, 384, (c) => { const q = rng(9); c.fillStyle = '#24412f'; c.fillRect(0, 0, 1024, 384); for (let i = 0; i < 6; i++) { const x = 24 + i * 166, y = 40 + q() * 30, w = 142, h = 210 + q() * 70; c.fillStyle = ['#efe6cf', '#e2d3b0', '#d7c39a', '#f2ecdd'][i % 4]; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(60,45,30,.65)'; c.lineWidth = 2; for (let k = 0; k < 26; k++) { c.beginPath(); const X = x + 14 + q() * 110, Y = y + 30 + q() * (h - 70); c.moveTo(X, Y); c.lineTo(X + (q() - .5) * 60, Y + (q() - .5) * 60); c.stroke(); } c.fillStyle = ['#a5442f', '#3a5a72', '#c08a34'][i % 3]; c.globalAlpha = .55; c.beginPath(); c.arc(x + 71, y + h * .42, 34, 0, 7); c.fill(); c.globalAlpha = 1; c.fillStyle = '#4a3828'; c.font = '600 18px Georgia'; c.textAlign = 'center'; c.fillText(['Paris', 'La Seine', 'Montmartre', 'Le Pont', 'Les Halles', 'Un chat'][i], x + 71, y + h - 14); } });
  board(W - .06, .66, prints, 0, .37, -.026, lid, { ry: Math.PI, rough: .9 }); return fuse(g);
}
// A steel crowd barrier, two metres long, on its two flat feet.
export function barrier() {
  const g = new THREE.Group(), m = plain('#aeb4b7', { roughness: .4, metalness: .8 }); tube([[-1, .2, 0], [-1, 1.0, 0], [-.93, 1.08, 0], [.93, 1.08, 0], [1, 1.0, 0], [1, .2, 0]], .019, m, g, 60, 8); tube([[-1, .2, 0], [1, .2, 0]], .016, m, g, 1, 8); for (let i = 1; i < 16; i++) cyl(.007, .007, .87, m, -1 + i / 8, .2, 0, g, 6); for (const x of [-.72, .72]) { box(.05, .012, .6, m, x, 0, 0, g); cyl(.016, .016, .2, m, x, 0, 0, g, 8); } return fuse(g);
}
// The café's folding blackboard.
export function slate() {
  const g = new THREE.Group(), w = M.darkWood('#b98a5c'), T = drawing('ardoise', 512, 768, (c) => { const r = rng(3); c.fillStyle = '#20262a'; c.fillRect(0, 0, 512, 768); for (let i = 0; i < 240; i++) { c.fillStyle = `rgba(230,235,235,${r() * .04})`; c.fillRect(r() * 512, r() * 768, 60 + r() * 90, 14); } c.fillStyle = '#f0ece0'; c.textAlign = 'center'; c.font = 'italic 700 74px "Cormorant Garamond", Georgia, serif'; c.fillText('Café du Quai', 256, 96); c.fillStyle = '#e8b84a'; c.fillRect(120, 122, 272, 3); c.textAlign = 'left'; ['Soupe du jour    7€', 'Croque-madame   11€', 'Tarte aux poireaux   10€', 'Andouillette   16€', 'Île flottante    8€'].forEach((t, i) => { c.fillStyle = i === 3 ? '#e59a8a' : '#efe9dc'; c.font = '600 46px "Cormorant Garamond", Georgia, serif'; c.fillText(t, 42, 220 + i * 92, 430); }); c.textAlign = 'center'; c.fillStyle = '#a8c8b0'; c.font = 'italic 600 40px Georgia, serif'; c.fillText('fait maison, avec amour', 256, 716); });
  for (const s of [-1, 1]) { const p = at(new THREE.Group(), 0, 0, s * .2, g); p.rotation.x = -s * .2; for (const x of [-.3, .3]) rbox(.045, 1.0, .03, .006, w, x, 0, 0, p); for (const y of [.12, .955]) rbox(.6, .045, .03, .006, w, 0, y, 0, p); board(.56, .8, T, 0, .555, s * .008, p, { ry: s > 0 ? 0 : Math.PI, rough: .95 }); } return fuse(g);
}
// The postcard, 14 cm wide: the front has a ferry on the Mersey, the back has her handwriting.
export function postcard(name) {
  const g = new THREE.Group(), front = drawing('carteA', 768, 512, (c) => { const q = c.createLinearGradient(0, 0, 0, 330); q.addColorStop(0, '#7fa8c4'); q.addColorStop(1, '#f0d9b4'); c.fillStyle = q; c.fillRect(0, 0, 768, 512); c.fillStyle = '#6b6f78'; for (const [x, w, h] of [[60, 90, 120], [165, 120, 90], [300, 110, 150], [430, 80, 80], [520, 130, 110]]) c.fillRect(x, 330 - h, w, h); c.beginPath(); c.moveTo(300, 180); c.lineTo(325, 110); c.lineTo(350, 180); c.moveTo(360, 180); c.lineTo(385, 110); c.lineTo(410, 180); c.fill(); c.fillStyle = '#5f7f86'; c.fillRect(0, 330, 768, 182); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; for (let i = 0; i < 22; i++) { c.beginPath(); c.moveTo((i * 137) % 700, 350 + (i * 53) % 140); c.lineTo((i * 137) % 700 + 60, 350 + (i * 53) % 140); c.stroke(); } c.fillStyle = '#f4f1e8'; c.fillRect(430, 330, 220, 46); c.fillStyle = '#b6352a'; c.fillRect(520, 280, 34, 52); c.fillStyle = '#23384f'; c.beginPath(); c.moveTo(405, 372); c.lineTo(680, 372); c.lineTo(650, 412); c.lineTo(430, 412); c.fill(); c.fillStyle = '#fff'; c.font = 'italic 700 92px Georgia, serif'; c.textAlign = 'center'; c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 10; c.fillText('Liverpool', 384, 476); });
  const back = drawing('carteB' + name, 768, 512, (c) => { c.fillStyle = '#f7f1e2'; c.fillRect(0, 0, 768, 512); c.strokeStyle = '#8a8070'; c.lineWidth = 2; c.beginPath(); c.moveTo(430, 40); c.lineTo(430, 470); for (let i = 0; i < 4; i++) { c.moveTo(470, 270 + i * 52); c.lineTo(730, 270 + i * 52); } c.stroke(); c.fillStyle = '#a5342a'; c.fillRect(630, 34, 100, 124); c.fillStyle = '#f3dfae'; c.font = '700 40px Arial'; c.textAlign = 'center'; c.fillText('1st', 680, 110); c.strokeStyle = 'rgba(40,40,50,.55)'; c.lineWidth = 4; for (const r of [44, 34]) { c.beginPath(); c.arc(600, 130, r, 0, 7); c.stroke(); } c.fillStyle = '#26355a'; c.textAlign = 'left'; c.font = '600 40px "Comic Sans MS", "Segoe Print", cursive'; ['ALL RIGHT LA!', 'GOT ME BUTTY.', 'IT’S ONE HILL.', 'COME ’EAD.'].forEach((t, i) => c.fillText(t, 34, 92 + i * 66, 380)); c.fillText(name + '  x', 34, 390); c.fillText('PÉPIN', 474, 262); c.fillText('PARIS', 474, 314); c.font = '600 30px cursive'; c.fillText('(THE BLACK ONE)', 474, 366, 250); c.fillStyle = '#6a4a34'; for (const [x, y] of [[330, 420]]) { c.beginPath(); c.ellipse(x, y + 14, 22, 18, 0, 0, 7); c.fill(); for (const k of [-1.5, -.5, .5, 1.5]) { c.beginPath(); c.ellipse(x + k * 15, y - 14 + Math.abs(k) * 5, 8, 11, 0, 0, 7); c.fill(); } } });
  board(.15, .1, front, 0, 0, .0006, g, { rough: .35 }); board(.15, .1, back, 0, 0, -.0006, g, { ry: Math.PI, rough: .8 }); g.userData.dynamic = true; return g;
}
