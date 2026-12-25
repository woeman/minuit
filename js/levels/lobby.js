// Level 2: the building's hall. The concierge watches from her lodge; Pépin waits for someone to open the big door.
import * as THREE from 'three';
import { nightfall } from '../night.js';
import { World } from '../world.js';
import { Human, PEOPLE } from '../human.js';
import { lights, sign, facade, sky, shaft, tree } from './common.js';
import { box, rbox, cyl, plant, chair, books, drawing } from '../props.js';
import { put, turned, lathe, tube, frameGeo, curve, panelled, drapes, sheet, pillow } from '../shapes.js';
import { run, railing } from '../town.js';
import { M } from '../materials.js';
import { surface, plain, metric } from '../assets.js';
import { UI } from '../lines.js';
import { lobbyLive } from '../live-levels.js';
import { Mischief } from '../mischief.js';
import { addMime, unseen } from '../mime.js';
import { Lesson, firstSight, taught } from '../lesson.js';
import * as Props from '../mischief-props.js';

export const MODELS = ['chair.dining', 'plant.table', 'decor.vase-brass'];
const X0 = -3, X1 = 3, Z0 = 0, Z1 = 12, C = 4.2;

export function build(game) {
  const hour = nightfall('lobby'), scene = new THREE.Scene();
  const world = new World();
  const blockers = [];
  const g = new THREE.Group(); scene.add(g);
  const wallM = surface('paint', '#e2d3b3', { rough: 1.1 }), faux = surface('marble', '#d9bf92', { rough: .9 }), trim = M.paint('#ebe2d0', { rough: 1.1 }), dark = M.darkWood('#d2b49a'), brass = M.brass(), iron = M.iron();
  const flat = (w, d, m, x, y, z, up = true, p = g) => { const q = new THREE.PlaneGeometry(w, d); q.rotateX(up ? -Math.PI / 2 : Math.PI / 2); q.translate(x, 0, z); return put(metric(q), m, 0, y, 0, p, !up); };
  const at = (o, x, y, z, parent, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; parent?.add(o); return o; };

  // floor and ceiling, with a coffered moulding
  flat(X1 - X0, Z1 - Z0, surface('cabochon', '#ffffff', { rough: .85 }), 0, 0, 6);
  flat(X1 - X0, Z1 - Z0, surface('paint', '#f0eadc', { rough: 1.2 }), 0, C, 6, false);
  for (let i = 0; i < 3; i++) { const f = put(frameGeo(4.7, 3.3, curve([[0, 0], [.004, .02], [.03, .05], [.06, .03], [.08, .035], [.1, 0]], 16)), trim, 0, C, 2 + i * 4, g, false); f.rotation.x = Math.PI / 2; f.receiveShadow = true; }
  // the runner, held by brass rods, and a coir mat at the door
  const runner = drawing('runner', 256, 512, (c) => { c.fillStyle = '#6e2120'; c.fillRect(0, 0, 256, 512); for (const [x, w, k] of [[0, 12, '#3a1212'], [18, 8, '#b98f4c'], [32, 3, '#b98f4c']]) { c.fillStyle = k; c.fillRect(x, 0, w, 512); c.fillRect(256 - x - w, 0, w, 512); } c.fillStyle = '#7d2b28'; for (let y = 0; y < 8; y++) for (let x = 0; x < 3; x++) { c.save(); c.translate(68 + x * 60, 32 + y * 64 + (x % 2) * 32); c.rotate(.785); c.fillRect(-8, -8, 16, 16); c.restore(); } });
  const rg = new THREE.BoxGeometry(1.1, .01, 8.6, 1, 1, 1), ru = rg.attributes.uv; for (let i = 0; i < ru.count; i++) ru.setY(i, ru.getY(i) * 4); put(rg, surface('wool', '#b8aca8', { map: runner, span: [1.1, 2.15], ns: .8 }), -.2, .005, 4.6, g, false);
  rbox(1.5, .014, .8, .004, surface('wool', '#7d5f38', { rough: 1.1 }), 0, 0, .75, g);

  const wall = (x0, z0, x1, z1, y0 = 0, y1 = C, mat = wallM, t = .3) => {
    const alongX = z0 === z1, len = alongX ? x1 - x0 : z1 - z0;
    const m = new THREE.Mesh(metric(new THREE.BoxGeometry(alongX ? len : t, y1 - y0, alongX ? t : len), { ox: x0, oy: y0, oz: z0 }), mat);
    m.position.set(alongX ? (x0 + x1) / 2 : x0, (y0 + y1) / 2, alongX ? z0 : (z0 + z1) / 2); m.receiveShadow = true; m.castShadow = true; g.add(m);
    blockers.push(m);
    world.add(alongX ? [x0, y0, z0 - t / 2] : [x0 - t / 2, y0, z0], alongX ? [x1, y1, z0 + t / 2] : [x0 + t / 2, y1, z1], 'wall');
    return m;
  };
  // outer walls: faux-marble dado, painted panels, pilasters, a deep cornice. The stairs climb out through the back.
  wall(X0 - .15, 0, X0 - .15, Z1); wall(X1 + .15, 0, X1 + .15, Z1); wall(-1.2, Z1 + .15, X1, Z1 + .15); wall(X0, Z1 + .15, -1.2, Z1 + .15, 0, 2.04); wall(X0, Z1 + .15, -1.2, Z1 + .15, 3.85, C);
  const CORN = [[.0, -.3], [.02, -.29], [.025, -.26], [.045, -.25], [.05, -.22], ...curve([[.05, -.22], [.07, -.12], [.17, -.055], [.24, -.05]], 10), [.25, -.03], [.28, -.028], [.29, 0]], DADO = [[.0, 0], [.02, .005], [.03, .03], [.05, .04], [.05, .06], [.0, .075]], SK = [[.03, 0], [.03, .2], [.024, .215], [.012, .24], [0, .25]];
  for (const s of [-1, 1]) {
    const S = at(new THREE.Group(), s * 3, 0, 6, g, -s * Math.PI / 2);
    put(metric(new THREE.BoxGeometry(Z1, 1.08, .02)), faux, 0, .54, .01, S); run(Z1, SK, trim, 0, 0, .02, S); run(Z1, DADO, trim, 0, 1.08, .01, S); run(Z1, CORN, trim, 0, C, 0, S); for (let x = -5.9; x < 6; x += .2) box(.1, .07, .08, trim, x, C - .24, .06, S);
    for (let i = 0; i <= 4; i++) { const x = -5.8 + i * 2.9; box(.3, C - .3 - 1.14, .06, trim, x, 1.14, .03, S); rbox(.38, .1, .11, .01, trim, x, 1.14, .05, S); rbox(.38, .1, .11, .01, trim, x, C - .42, .05, S); put(frameGeo(.18, 2.2, [[0, 0], [.004, .006], [.014, .006], [.02, 0]]), trim, x, 2.5, .0605, S, false); if (i < 4) { put(frameGeo(2.2, 2.3, curve([[0, 0], [.004, .014], [.02, .024], [.035, .012], [.05, 0]], 12)), trim, x + 1.45, 2.52, .001, S, false); put(frameGeo(1.9, .72, [[0, 0], [.004, .008], [.02, .008], [.03, 0]]), faux, x + 1.45, .64, .0205, S, false); } }
  }
  run(4.2, CORN, trim, .9, C, Z1, g).rotation.y = Math.PI; run(X1 - X0, CORN, trim, 0, C, 0, g);
  // front wall with the big carriage door and a glazed panel above it
  wall(X0, -.15, -1.1, -.15); wall(1.1, -.15, X1, -.15); wall(-1.1, -.15, 1.1, -.15, 4.05, C);
  const doorM = M.paint('#26392f', { rough: .85 }), leafGeo = (w) => {
    const lf = panelled(w - .006, 3.38, .09, doorM, [[.24, 1.05], [1.22, 2.45], [2.62, 3.24]], { stile: .14, depth: .02, mould: curve([[0, 0], [0, .016], [.018, .026], [.028, .016], [.045, .01], [.06, 0]], 14) });
    for (const s of [1, -1]) { box(w - .01, .12, .012, brass, w / 2, .02, s * .051, lf); for (const y of [.35, 1.7, 3.0]) cyl(.016, .016, .2, iron, .0, y, s * .02, lf, 10); } return lf;
  };
  const leftPivot = new THREE.Group(); leftPivot.position.set(-1.1, 0, -.05); leftPivot.userData.dynamic = leftPivot.userData.bake = true; g.add(leftPivot);
  const left = leafGeo(1.1); leftPivot.add(left);
  const knob = turned([[0, 0], [.06, 0], [.055, .01], [.022, .02], [.02, .05], [.05, .065], [.058, .09], [.045, .115], [0, .125]], brass, .98, 1.35, .045, left, 30); knob.rotation.x = Math.PI / 2;
  const rightPivot = new THREE.Group(); rightPivot.position.set(1.1, 0, -.05); g.add(rightPivot);
  const right = leafGeo(1.1); right.scale.x = -1; rightPivot.add(right);
  box(.06, 3.36, .05, doorM, .0, .01, .05, rightPivot).position.x = -1.1; rbox(.12, .2, .05, .008, iron, -1.02, 1.2, .07, rightPivot);
  const doorCol = world.add([-1.1, 0, -.25], [0, 3.4, .1], 'door');
  world.add([0, 0, -.25], [1.1, 3.4, .1], 'door');
  for (const s of [-1, 1]) box(.12, 4.05, .07, trim, s * 1.16, 0, .03, g); box(2.44, .12, .09, trim, 0, 4.02, .035, g); box(2.2, .07, .2, doorM, 0, 3.39, -.1, g);
  put(new THREE.PlaneGeometry(2.2, .6), M.glass(.12), 0, 3.75, -.12, g, false); railing(2.2, .58, iron, 0, 3.465, -.08, g);

  // Outside, seen through the door: the pavement, a tree, the bakery opposite.
  flat(24, 4, surface('paving'), 0, -.01, -2.3); flat(24, 8, surface('asphalt'), 0, -.12, -8.2); box(24, .13, .2, surface('stone', '#cfc8ba'), 0, -.13, -4.3, g);
  const opp = facade(14, { seed: 3, shop: { name: 'Boulangerie Martin', color: '#6e2a2a', awning: '#8a2f2a', lit: true } }); opp.position.set(0, 0, -13); opp.userData.dynamic = true; g.add(opp);
  const tr = tree(4); tr.position.set(3.4, 0, -3.4); g.add(tr);
  sky(scene, hour); const beam = shaft(scene, [0, 3.75, -.1], 2.1, .55, hour.dir, 6.5, .03, hour.warm);

  // The concierge's lodge: glazed front, lace curtain, desk.
  const LX = 1.85, lz0 = 2.4, lz1 = 6.4, LC = 2.9;
  const lodge = M.darkWood('#c9a98c'), paper = surface('paint', '#b9a67e'), lw = (x0, z0, x1, z1, y0, y1) => wall(x0, z0, x1, z1, y0, y1, lodge, .12);
  lw(LX, lz0, LX, 3.6, 0, LC); lw(LX, 5.4, LX, lz1, 0, LC);
  lw(LX, 3.6, LX, 5.4, 0, 1.0); lw(LX, 3.6, LX, 5.4, 2.25, LC);
  lw(LX, lz1, X1, lz1, 0, LC);
  // Her door, at the end by the street: she only comes out of it if there is something to see (lure.js).
  const DX0 = 2.02, DX1 = 2.82, DH = 2.08; lw(LX, lz0, DX0, lz0, 0, LC); lw(DX1, lz0, X1, lz0, 0, LC); lw(DX0, lz0, DX1, lz0, DH, LC);
  const herPivot = new THREE.Group(); herPivot.position.set(DX1, 0, lz0); herPivot.userData.dynamic = true; g.add(herPivot);
  { const lf = panelled(DX1 - DX0 - .012, DH - .012, .05, lodge, [[.16, .92], [1.06, 1.94]], { stile: .1 }); lf.position.set(-(DX1 - DX0) + .006, .006, 0); herPivot.add(lf); for (const s of [-1, 1]) { const k = put(new THREE.SphereGeometry(.026, 18, 12), brass, .07, 1.0, s * .06, lf); k.castShadow = false; rbox(.04, .15, .008, .003, brass, .07, .93, s * .029, lf); } }
  const herDoorBox = world.add([DX0, 0, lz0 - .06], [DX1, DH, lz0 + .06], 'door'), herDoor = { v: 0, target: 0 };
  const LF = at(new THREE.Group(), LX - .06, 0, 4.4, g, -Math.PI / 2); // its panelled front, facing the hall
  { const F = curve([[0, 0], [.004, .012], [.018, .02], [.03, .01], [.045, 0]], 12); for (const [w, h, x, y] of [[1.0, .68, -1.4, .56], [1.0, 1.72, -1.4, 1.98], [.8, .68, -.42, .56], [.8, .68, .46, .56], [.8, .68, 1.5, .56], [.8, 1.72, 1.5, 1.98]]) { put(frameGeo(w, h, F), lodge, x, y, .001, LF, false); } run(4.0, SK, lodge, 0, 0, 0, LF); run(4.16, CORN.map(p => [p[0] * .6, p[1] * .6]), lodge, 0, LC + .02, 0, LF); }
  for (const [z, r] of [[lz1 + .06, 0]]) { const E = at(new THREE.Group(), (LX + X1) / 2, 0, z, g, r); put(frameGeo(.86, 1.72, curve([[0, 0], [.004, .012], [.018, .02], [.03, .01], [.045, 0]], 12)), lodge, 0, 1.98, .001, E, false); put(frameGeo(.86, .68, curve([[0, 0], [.004, .012], [.018, .02], [.03, .01], [.045, 0]], 12)), lodge, 0, .56, .001, E, false); }
  box(X1 - LX + .16, .06, lz1 - lz0 + .12, lodge, (LX + X1) / 2, LC, (lz0 + lz1) / 2, g);
  { const p = put(new THREE.PlaneGeometry(1.8, 1.25), M.glass(.1), LX, 1.625, 4.5, g, false); p.rotation.y = Math.PI / 2; }
  world.add([LX - .05, 1.0, 3.6], [LX + .05, 2.25, 5.4], 'glass');
  for (const z of [3.6, 4.2, 4.8, 5.4]) box(.05, 1.25, .04, lodge, LX, 1.0, z, g); box(.045, .03, 1.8, lodge, LX, 1.98, 4.5, g);
  rbox(.24, .04, 1.95, .01, lodge, LX - .08, .98, 4.5, g); const bell = turned([[0, 0], [.045, 0], [.045, .01], [.04, .03], [.02, .045], [.006, .048], [.006, .058], [0, .06]], brass, LX - .12, 1.02, 3.85, g, 28);
  // a lace curtain across the top of the window
  const laceT = drawing('lace', 256, 128, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#000'; for (let y = 0; y < 13; y++) for (let x = 0; x < 32; x++) { const k = Math.hypot(((x * 8) % 64) - 32, y * 8 - 56) < 26; if (!k && (x + y) % 2) { c.beginPath(); c.arc(x * 8 + 4, y * 8 + 4, 2.6, 0, 7); c.fill(); } } for (let x = 0; x < 9; x++) { c.beginPath(); c.moveTo(x * 32 - 6, 128); c.quadraticCurveTo(x * 32, 108, x * 32 + 6, 128); c.fill(); } });
  const lace = drapes(1.78, .42, .018, 14, plain('#f3eee2', { alphaMap: laceT, alphaTest: .4, side: THREE.DoubleSide, roughness: .95 }), LX + .06, 2.22, 4.5, g, { seed: 5 }); lace.rotation.y = -Math.PI / 2; { const U = lace.geometry.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 2, U.getY(i) / .42); } const lr = cyl(.006, .006, 1.8, brass, LX + .06, 2.235 - .9, 4.5, g, 10); lr.rotation.x = Math.PI / 2;
  // the sign on the lodge
  const sg = sign('LOGE', { w: .62, h: .2, bg: '#16211c', fg: '#d8c38a' }); sg.position.set(LX - .072, 2.52, 4.5); sg.rotation.y = -Math.PI / 2; g.add(sg); rbox(.012, .22, .64, .004, brass, LX - .064, 2.41, 4.5, g);
  // inside: wallpaper, desk, lamp, keys on their board, letters waiting, a calendar and a radio
  for (const [w, x, z, r] of [[4, X1 - .025, 4.4, -Math.PI / 2], [1.15, 2.42, lz1 - .066, Math.PI]]) { const p = put(metric(new THREE.PlaneGeometry(w, LC)), paper, x, LC / 2, z, g, false); p.rotation.y = r; }
  for (const [w, h, x, y] of [[DX0 - LX - .06, LC, (LX + .06 + DX0) / 2, LC / 2], [X1 - DX1, LC, (DX1 + X1) / 2, LC / 2], [DX1 - DX0, LC - DH, (DX0 + DX1) / 2, (LC + DH) / 2]]) put(metric(new THREE.PlaneGeometry(w, h)), paper, x, y, lz0 + .066, g, false);
  // he can get in there while she is out, and under her desk
  world.add([1.95, .7, 3.4], [2.55, .75, 5.0], 'desk'); for (const z of [3.5, 4.9]) world.add([1.98, 0, z - .03], [2.52, .7, z + .03], 'desk'); world.add([1.96, .2, 3.5], [2.02, .7, 4.9], 'desk'); world.addHide([2.0, 0, 3.5], [2.55, .6, 4.9], 'desk');
  rbox(.6, .035, 1.6, .008, lodge, 2.25, .715, 4.2, g); for (const z of [3.5, 4.9]) rbox(.54, .715, .05, .006, lodge, 2.25, 0, z, g); box(.02, .5, 1.4, lodge, 2.0, .2, 4.2, g);
  turned([[0, 0], [.08, 0], [.078, .012], [.03, .024], [.014, .05], [.02, .12], [.012, .2], [.012, .3], [0, .3]], brass, 2.28, .75, 3.62, g, 28); lathe([[.15, .25], [.135, .3], [.09, .345], [.03, .36]], plain('#23573c', { roughness: .12, side: THREE.DoubleSide, emissive: '#1d7a4a', emissiveIntensity: .7 }), 2.28, .75, 3.62, g, 36); put(new THREE.SphereGeometry(.032, 16, 12), plain('#fff3dc', { emissive: '#ffcf90', emissiveIntensity: 8 }), 2.28, 1.02, 3.62, g);
  for (let i = 0; i < 7; i++) { const e = box(.12, .0015, .2, plain(['#eee6d2', '#dfe6ea', '#e7d7b4'][i % 3], { roughness: .8 }), 2.18 + (i % 3) * .025, .751 + i * .0016, 4.35 + (i % 2) * .02, g); e.rotation.y = i * .4; }
  { const K = at(new THREE.Group(), X1 - .03, 1.35, 3.3, g, -Math.PI / 2); rbox(.7, .5, .02, .004, dark, 0, 0, .01, K); for (let i = 0; i < 12; i++) { const x = -.27 + (i % 6) * .108, y = .16 + (i > 5 ? 0 : .2); cyl(.003, .003, .03, brass, x, y + .08, .03, K, 6).rotation.x = Math.PI / 2; const r = put(new THREE.TorusGeometry(.011, .002, 6, 14), brass, x, y + .083, .036, K); rbox(.007, .05, .004, .001, brass, x, y + .02, .036, K); } }
  { const T = drawing('calendrier', 256, 360, (c) => { c.fillStyle = '#f2ecdd'; c.fillRect(0, 0, 256, 360); const q = c.createLinearGradient(0, 0, 0, 190); q.addColorStop(0, '#8fb6cf'); q.addColorStop(.55, '#e6e2cf'); q.addColorStop(.56, '#6c8a4a'); q.addColorStop(1, '#4b6a35'); c.fillStyle = q; c.fillRect(12, 12, 232, 180); c.fillStyle = '#8b2f25'; c.font = '700 26px Georgia'; c.textAlign = 'center'; c.fillText('MARS', 128, 222); c.fillStyle = '#2b2b2b'; c.font = '14px Georgia'; for (let i = 0; i < 31; i++) c.fillText(i + 1, 32 + (i % 7) * 32, 248 + ((i / 7) | 0) * 22); }); const p = put(new THREE.PlaneGeometry(.3, .42), plain('#ffffff', { map: T, roughness: .8 }), X1 - .034, 1.7, 5.3, g, false); p.rotation.y = -Math.PI / 2; }
  const st = chair(); st.g.position.set(2.75, 0, 4.4); st.g.rotation.y = -Math.PI / 2; g.add(st.g);

  // Letterboxes on the west wall, each with a name.
  const lb = new THREE.Group(); lb.position.set(X0 + .02, 0, 4.3); lb.rotation.y = Math.PI / 2; g.add(lb);
  rbox(2.0, 1.04, .2, .008, dark, 0, .98, .1, lb); run(2.06, [[0, 0], [.02, .005], [.03, .03], [.06, .04], [.06, .06], [0, .07]], dark, 0, 2.02, .2, lb); rbox(2.06, .05, .24, .01, dark, 0, .95, .11, lb);
  const names = ['MOREL', 'GARNIER', 'DUBOIS', 'LAURENT et PÉPIN', 'PETIT', 'ROUX', 'LEFÈVRE', 'BLANC', 'GIRARD', 'FAURE', 'ANDRÉ', 'MERCIER', 'LAMBERT', 'BONNET', 'FONTAINE', 'ROUSSEAU', 'VINCENT', 'MULLER', 'HENRY', 'NICOLAS', 'PERRIN', 'MORIN', 'GAUTIER', 'DUVAL'];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
    const x = -.8 + i * .32, y = 1.05 + j * .235; rbox(.302, .218, .016, .004, M.darkWood('#e6cbb0'), x, y, .206, lb); put(frameGeo(.27, .186, [[0, 0], [.003, .004], [.01, .004], [.014, 0]]), dark, x, y + .109, .2145, lb, false);
    rbox(.17, .026, .006, .002, brass, x, y + .15, .214, lb); box(.14, .009, .002, plain('#0c0a08'), x, y + .158, .2205, lb); put(new THREE.PlaneGeometry(.12, .026), plain('#ffffff', { map: drawing('nom' + (i * 4 + j), 240, 52, (c) => { c.fillStyle = '#efe7d3'; c.fillRect(0, 0, 240, 52); c.fillStyle = '#26221d'; c.font = '600 28px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(names[i * 4 + j], 120, 27, 220); }), roughness: .6 }), x - .05, y + .055, .2145, lb, false); const k = cyl(.009, .009, .006, brass, x + .1, y + .05, .216, lb, 14); k.rotation.x = Math.PI / 2;
  }
  world.add([X0, .95, 3.25], [X0 + .25, 2.05, 5.35], 'boxes');

  // Hiding places: two palms by the door, a bench, a pram, the shadow under the stairs.
  const hide = (x, z, r) => world.addHide([x - r, 0, z - r], [x + r, .7, z + r], 'hide');
  for (const [x, z] of [[-2.45, 1.0], [2.45, 1.0], [-2.45, 7.8], [-2.5, 3.3]]) {
    const p = plant({ h: 1.9, leaves: 16, potR: .3, potH: .55, pot: '#8a8f86', seed: (x * 10) | 0, leafScale: 1.3 });
    p.g.position.set(x, 0, z); g.add(p.g);
    world.add([x - .3, 0, z - .3], [x + .3, .55, z + .3], 'pot');
    hide(x, z, .62);
  }
  // bench, under a gilded mirror
  const bench = new THREE.Group(); bench.position.set(-2.6, 0, 6.2); bench.rotation.y = Math.PI / 2; g.add(bench);
  rbox(1.4, .04, .42, .008, dark, 0, .42, 0, bench); { const p = rbox(1.36, .055, .39, .026, M.leather('#5a1f1c'), 0, .455, 0, bench); p.scale.y = .9; } box(1.24, .07, .34, dark, 0, .355, 0, bench);
  for (const x of [-.62, .62]) for (const z of [-.15, .15]) turned([[0, 0], [.016, 0], [.026, .03], [.018, .06], [.03, .2], [.02, .3], [.028, .33], [.028, .36], [0, .36]], dark, x, 0, z, bench, 20);
  { const G = at(new THREE.Group(), X0 + .03, 2.05, 6.2, g, Math.PI / 2); put(frameGeo(1.0, 1.35, curve([[0, 0], [0, .02], [.012, .036], [.024, .03], [.045, .034], [.06, .016], [.068, .008]], 18)), M.gilt(), 0, 0, 0, G); put(metric(new THREE.PlaneGeometry(.87, 1.22)), M.mirror(), 0, 0, .008, G, false); }
  world.add([-2.81, .45, 5.5], [-2.39, .51, 6.9], 'bench');
  world.addHide([-2.85, 0, 5.55], [-2.35, .45, 6.85], 'bench');
  // pram: a coachbuilt body on leather straps, spoked wheels, a folded hood
  const pram = new THREE.Group(); pram.position.set(2.35, 0, 8.0); pram.rotation.y = .3; g.add(pram);
  { const navy = plain('#1c2a40', { roughness: .16, clearcoat: 1, side: THREE.DoubleSide }), hoodM = M.fabric('#26344b', { side: THREE.DoubleSide }), ch = M.chrome();
    sheet(40, 14, (u, v) => { const a = u * Math.PI * 2, t = v, k = Math.pow(Math.sin(t * Math.PI / 2), .6), e = p => Math.sign(p) * Math.pow(Math.abs(p), .7); return [e(Math.cos(a)) * .25 * k, .5 + Math.pow(t, 1.7) * .36 + Math.abs(Math.sin(a)) ** 3 * .05 * t, e(Math.sin(a)) * .46 * k]; }, navy, pram); pillow(.44, .1, .8, M.fabric('#e7dfcf'), 0, .72, 0, pram, 4);
    for (let i = 0; i < 5; i++) { const a0 = i / 5 * 1.75, a1 = (i + 1) / 5 * 1.75; sheet(20, 5, (u, v) => { const a = a0 + (a1 - a0) * v, b = (u - .5) * Math.PI, sag = 1 - .06 * Math.sin(v * Math.PI); return [Math.sin(b) * .262, .87 + Math.cos(b) * Math.sin(a) * .4 * sag, -.06 - Math.cos(b) * Math.cos(a) * .42 * sag]; }, hoodM, pram); }
    for (const [z, r] of [[-.34, .2], [.34, .2]]) for (const s of [-1, 1]) { const w = at(new THREE.Group(), s * .27, r + .02, z, pram, Math.PI / 2); put(new THREE.TorusGeometry(r, .011, 8, 40), surface('rubber', '#d9d4c8'), 0, 0, 0, w); put(new THREE.TorusGeometry(r - .014, .006, 6, 40), ch, 0, 0, 0, w); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; tube([[0, 0, 0], [Math.cos(a) * (r - .014), Math.sin(a) * (r - .014), 0]], .0016, ch, w, 1, 4); } const hb = cyl(.016, .016, .04, ch, 0, -.02, 0, w, 12); hb.rotation.x = Math.PI / 2; hb.position.y = 0; }
    for (const s of [-1, 1]) { tube([[s * .25, .22, .34], [s * .25, .38, .2], [s * .25, .4, 0], [s * .25, .38, -.2], [s * .25, .22, -.34]], .01, ch, pram, 24, 8); tube([[s * .25, .4, -.1], [s * .25, .52, -.4]], .008, ch, pram, 1, 6); tube([[s * .25, .4, .1], [s * .25, .52, .4]], .008, ch, pram, 1, 6); tube([[s * .25, .45, .3], [s * .25, .85, .6], [s * .24, 1.0, .74]], .009, ch, pram, 12, 8); } for (const z of [-.34, .34]) tube([[-.27, .22, z], [.27, .22, z]], .009, ch, pram, 1, 8); const hd = cyl(.017, .017, .48, plain('#efe8d8', { roughness: .3 }), 0, .76, .74, pram, 14); hd.rotation.z = Math.PI / 2; hd.position.y = 1.0; }
  world.add([2.0, .45, 7.5], [2.7, .95, 8.5], 'pram');
  world.addHide([1.95, 0, 7.4], [2.85, .45, 8.6], 'pram');

  // Stairs at the back on the west side: stone steps, a red runner on brass rods, an iron banister, and a coloured window on the half-landing.
  const stairM = surface('stone', '#ddd3c0'), wool = surface('wool', '#b8aca8', { map: runner, span: [1, 1], ns: .8 }), P = i => [(i + 1) * .17, 9.0 + i * .28];
  for (let i = 0; i < 12; i++) {
    const [y, z] = P(i); box(1.8, y, .28, stairM, -2.1, 0, z, g); rbox(1.83, .035, .32, .014, stairM, -2.1, y - .035, z - .015, g);
    const t = new THREE.BoxGeometry(1.0, .008, .3), u = t.attributes.uv; for (let k = 0; k < u.count; k++) u.setY(k, (u.getY(k) + i) * .28); put(t, wool, -2.1, y + .004, z - .01, g); const r = new THREE.BoxGeometry(1.0, .15, .008), q = r.attributes.uv; for (let k = 0; k < q.count; k++) q.setY(k, (q.getY(k) + i) * .28); put(r, wool, -2.1, y - .105, z - .146, g);
    const rod = cyl(.006, .006, 1.08, brass, 0, 0, 0, g, 10); rod.rotation.z = Math.PI / 2; rod.position.set(-2.1, y - .165, z - .152);
    for (const o of [-.07, .07]) { turned([[0, 0], [.016, 0], [.011, .03], [.011, .3], [.02, .36], [.011, .42], [.011, .86], [.011, .9]], iron, -1.24, y, z + o, g, 10, 16); } if (i < 11) { const s = put(new THREE.TorusGeometry(.055, .006, 6, 20), iron, -1.24, y + .52, z + .14, g); s.rotation.y = Math.PI / 2; }
  }
  tube([[-1.24, .98, 8.74], [-1.24, 1.02, 8.82], [-1.24, 1.12, 9.0], [-1.24, 1.12 + .17 * 5, 9 + .28 * 5], [-1.24, 1.12 + .17 * 11, 9 + .28 * 11]], .03, M.darkWood('#b08a70'), g, 40, 12);
  turned([[0, 0], [.1, 0], [.1, .1], [.06, .14], [.045, .2], [.07, .36], [.05, .6], [.06, .8], [.045, .86], [.075, .9], [.075, .94], [.03, .97], [.02, .98]], dark, -1.24, 0, 8.74, g, 28); put(new THREE.SphereGeometry(.065, 28, 20), M.glass(.5), -1.24, 1.045, 8.74, g).userData.keep = true;
  { // the half-landing
    const y = 2.04, z = Z1 + .3, D = 1.7; flat(1.8, D, stairM, -2.1, y, z + D / 2 - .1); flat(1.8, D, surface('paint', '#f0eadc'), -2.1, C - .02, z + D / 2, false); for (const x of [-3, -1.2]) box(.06, C - y, D, wallM, x + (x < -2 ? -.03 : .03), y, z + D / 2, g); box(1.86, C - y, .06, wallM, -2.1, y, z + D, g);
    for (const x of [-3, -1.2]) box(.1, 3.85 - y, .36, trim, x + (x < -2 ? .05 : -.05), y, Z1 + .15, g); box(1.8, .1, .36, trim, -2.1, 3.76, Z1 + .15, g);
    const glass = drawing('vitrail', 512, 640, (c) => { const r = ['#c9803a', '#3f7a73', '#e6cf8a', '#8b3a34', '#efe7c4', '#4a6fa0', '#7fa06a']; c.fillStyle = '#efe6c0'; c.fillRect(0, 0, 512, 640); const L = 7; c.strokeStyle = '#14110d'; c.lineWidth = L; for (let y = 0; y < 10; y++) for (let x = 0; x < 8; x++) { c.fillStyle = (x === 0 || x === 7 || y === 0 || y === 9) ? r[(x + y * 3) % 2 ? 1 : 0] : `hsl(${44 + ((x * 7 + y * 5) % 9)},52%,${80 + ((x * 3 + y) % 5) * 2}%)`; c.fillRect(x * 64, y * 64, 64, 64); c.strokeRect(x * 64, y * 64, 64, 64); } for (let k = 0; k < 3; k++) { c.save(); c.translate(256, 330); c.rotate(-.5 + k * .5); c.fillStyle = r[6]; c.beginPath(); c.moveTo(0, 230); c.quadraticCurveTo(-60, 40, 0, -120); c.quadraticCurveTo(60, 40, 0, 230); c.fill(); c.stroke(); c.restore(); } for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; c.fillStyle = k % 2 ? r[3] : '#c25a42'; c.beginPath(); c.ellipse(256 + Math.cos(a) * 58, 200 + Math.sin(a) * 58, 44, 30, a, 0, 7); c.fill(); c.stroke(); } c.fillStyle = r[2]; c.beginPath(); c.arc(256, 200, 34, 0, 7); c.fill(); c.stroke(); });
    put(new THREE.PlaneGeometry(1.2, 1.5), plain('#111111', { emissive: '#ffffff', emissiveMap: glass, emissiveIntensity: 2.6, roughness: .15 }), -2.1, 3.02, z + D - .035, g, false); put(frameGeo(1.34, 1.64, curve([[0, 0], [0, .03], [.03, .04], [.05, .02], [.07, .015]], 10)), trim, -2.1, 3.02, z + D - .03, g).rotation.y = Math.PI; }
  world.add([-3, 0, 8.85], [-1.2, 2.2, 12], 'stairs');
  world.addHide([-1.25, 0, 10.2], [-.6, .5, 12], 'shadow');

  // The old cage lift, with its polished cabin waiting on the ground floor.
  const liftG = new THREE.Group(); liftG.position.set(1.4, 0, 10.4); g.add(liftG);
  for (const [x, z, r] of [[0, -.72, 0], [-.72, 0, Math.PI / 2], [.72, 0, Math.PI / 2]]) { const S = at(new THREE.Group(), x, 0, z, liftG, r); for (let i = 0; i <= 14; i++) if (x || Math.abs(i - 7) > 3) cyl(.006, .006, C - .06, iron, -.7 + i * .1, .05, 0, S, 6); for (const y of [.06, 1.1, 2.2, 3.3, C - .06]) if (x || y > 2.1) box(1.46, .035, .02, iron, 0, y, 0, S); railing(1.44, .8, iron, 0, 2.28, 0, S); if (x) railing(1.44, .8, iron, 0, .2, 0, S); }
  for (const [x, z] of [[-.72, -.72], [.72, -.72], [-.72, .72], [.72, .72]]) { box(.05, C, .05, iron, x, 0, z, liftG); put(new THREE.SphereGeometry(.035, 14, 10), brass, x, 2.24, z - .03 * Math.sign(-z), liftG); }
  { const cab = M.darkWood('#ddb996'), S = .58; box(1.2, .06, 1.2, cab, 0, .05, 0, liftG); flat(1.14, 1.14, surface('wool', '#5a1e1c'), 0, .112, 0, true, liftG); for (const [x, z, r] of [[-S, 0, Math.PI / 2], [S, 0, -Math.PI / 2], [0, S, Math.PI]]) { const W = panelled(1.16, 2.1, .03, cab, [[.12, .95], [1.05, 1.98]], { stile: .1, cols: 2, parent: liftG }); W.rotation.y = r; const o = new THREE.Vector3(-.58, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), r); W.position.set(x + o.x, .1, z + o.z); }
    box(1.2, .05, 1.2, cab, 0, 2.2, 0, liftG); put(new THREE.PlaneGeometry(.5, .7), M.mirror(), 0, 1.62, .55, liftG, false).rotation.y = Math.PI; put(frameGeo(.56, .76, [[0, 0], [0, .012], [.02, .016], [.03, .004]]), brass, 0, 1.62, .555, liftG).rotation.y = Math.PI; rbox(.9, .05, .24, .02, M.velvet('#7b2a26'), 0, .5, .42, liftG); lathe([[0, 0], [.1, .01], [.12, .06]], plain('#fff1d8', { emissive: '#ffcf90', emissiveIntensity: 3, side: THREE.DoubleSide }), 0, 2.08, 0, liftG, 24);
    for (let i = 0; i < 9; i++) { const x = -.52 + i * .058; for (const q of [0, 1]) tube([[x, .15 + q, -.6], [x + .058, .65 + q, -.6], [x, 1.15 + q, -.6]], .005, brass, liftG, 1, 5); } for (const s of [-1, 1]) cyl(.007, .007, C - 2.2, iron, s * .06, 2.22, 0, liftG, 6); rbox(.09, .2, .02, .005, brass, -.62, 1.15, -.75, liftG); put(new THREE.SphereGeometry(.018, 14, 10), plain('#f2ead8', { roughness: .2 }), -.62, 1.27, -.765, liftG); }
  world.add([.65, 0, 9.65], [2.15, 2.5, 11.15], 'lift');

  // Sconces and a hanging lantern. Their light is part of art/light/lobby.bin.
  const lamps = [], glow = plain('#fff0d8', { emissive: '#ffca86', emissiveIntensity: 3.2, side: THREE.DoubleSide, roughness: .5 }); glow.userData.dims = true;
  for (const [x, z] of [[-2.9, 2.5], [-2.9, 8.5], [2.9, 8.5], [2.9, 1.2]]) {
    const s = Math.sign(x), G = at(new THREE.Group(), s * 2.94, 2.3, z, g, -s * Math.PI / 2); turned([[0, 0], [.06, 0], [.055, .015], [.02, .025], [0, .027]], brass, 0, 0, 0, G, 24).rotation.x = Math.PI / 2; tube([[0, 0, .01], [0, -.05, .08], [0, .0, .14], [0, .05, .14]], .009, brass, G, 18, 8); turned([[0, 0], [.035, .0], [.04, .014], [0, .016]], brass, 0, .05, .14, G, 20); lathe(curve([[.03, 0], [.07, .03], [.085, .09], [.075, .13], [.1, .17]], 16), glow, 0, .066, .14, G, 32);
    lamps.push({ pos: [s * 2.78, 2.46, z], color: [1, .86, .7], power: 5.5, r: .1 });
  }
  { const L = at(new THREE.Group(), 0, 2.95, 6, g); cyl(.006, .006, C - 3.5, iron, 0, .55, 0, L, 6); turned([[0, .56], [.02, .55], [.05, .5], [.16, .44], [.17, .42]], brass, 0, 0, 0, L, 6); for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * Math.PI * 2; tube([[Math.sin(a) * .165, .43, Math.cos(a) * .165], [Math.sin(a) * .13, .02, Math.cos(a) * .13]], .007, brass, L, 1, 6); } lathe([[.13, .02], [.163, .42]], M.glass(.22), 0, 0, 0, L, 6).castShadow = false; turned([[0, -.05], [.012, -.045], [.03, 0], [.14, .015], [.14, .03], [0, .03]], brass, 0, 0, 0, L, 6); for (let i = 0; i < 3; i++) { const a = i * 2.09; cyl(.009, .009, .08, plain('#efe7d2'), Math.sin(a) * .045, .1, Math.cos(a) * .045, L, 10); turned([[0, 0], [.011, .014], [.006, .035], [0, .05]], glow, Math.sin(a) * .045, .18, Math.cos(a) * .045, L, 10); } lamps.push({ pos: [0, 3.18, 6], color: [1, .86, .7], power: 11, r: .12 }); }
  lamps.push({ pos: [2.3, 1.04, 3.62], color: [1, .82, .62], power: 2.2, r: .06, dir: [0, -1, 0], edge: -.2 }, { pos: [2.45, 2.6, 4.6], color: [1, .82, .62], power: 2.6, r: .1 }, { pos: [1.4, 2.0, 10.4], color: [1, .86, .7], power: 1.6, r: .1 }, { pos: [-2.1, 3.0, 13.6], color: [1, .88, .62], power: 5, r: .4 });
  // the moon reaches in over the door, and through it when it opens
  lights(scene, { hour, sunPos: [hour.dir[0] * 2, 1 + hour.dir[1] * 2, 6 + hour.dir[2] * 2], sunAt: [0, 1, 6], hemi: 1.5, shadowSize: 10, mapSize: game.low ? 2048 : 4096 });

  // People.
  const concierge = new Human(PEOPLE.concierge);
  concierge.root.position.set(2.75, 0, 4.35); concierge.yaw = -Math.PI / 2; concierge.faceTo = -Math.PI / 2;
  concierge.crouch = .42; concierge.range = 7.5; concierge.fov = 95 * Math.PI / 180; concierge.scanRate = .55; concierge.eyeUp = .12;   // she cranes over the sill
  concierge.way = [{ x: 2.78, z: 3.2 }, { x: 2.45, z: 2.95, fn: () => herTurn() }, { x: 2.42, z: 1.9 }];   // out of her lodge, for lure.js
  const resident = new Human(PEOPLE.resident); resident.root.visible = false; resident.range = 5.5;
  const postman = new Human(PEOPLE.postman); postman.root.visible = false; postman.range = 5.5;
  const owner = new Human(PEOPLE.owner); owner.root.visible = false; owner.range = 6;   // of all the halls in Paris
  for (const h of [concierge, resident, postman, owner]) scene.add(h.root);

  const level = {
    id: 'lobby', scene, world, blockers, camOpts: { ceiling: C, floor: 0 },
    spawn: { x: -1.0, y: 0, z: 9.0, rot: 180 },
    objective: UI.objHall, humans: [concierge, resident, postman, owner], owner, flags: {},
    light: { exposure: hour.exposure, adapt: hour.adapt, sun: hour.dir, sky: 1.4, lamps, box: [[-3.2, 0, -5], [3.2, C, 14]], cell: .15, probes: [{ pos: [0, 1.7, 3.2], min: [X0, 0, 0], max: [X1, C, Z1] }, { pos: [-.2, 1.7, 8.2], min: [X0, 0, 0], max: [X1, C, Z1] }, { pos: [2.4, 1.8, 5.2], min: [LX, 0, lz0], max: [X1, LC, lz1] }, { pos: [0, 2.5, -3] }] },
  };

  // Nobody asked him to rehearse in here. He does his wall by the lantern with his back to the stairs, then his rope at the door end, facing up the hall.
  const mime = level.mime = addMime(game, level, 'mime', { range: 6.2, roam: [-2.7, .4, 2.7, 10.4], beats: [
    { x: .05, z: 7.0, face: 180, act: 'wall', secs: 9, look: 200 }, { x: 1.15, z: 1.75, face: 60, act: 'rope', secs: 9, look: -10 },
  ] });

  // Door: 0 shut, 1 open.
  const door = { v: 0, target: 0, holdUntil: 0 };
  const openDoor = (hold) => { door.target = 1; door.holdUntil = level.t + hold; door.warned = false; game.sound('bigdoor'); };
  level.door = door;
  // her own door opens in front of her and shuts behind her, but never on a cat
  const herTurn = () => { if (!herDoor.target) game.sound('creak'); herDoor.target = 1; };
  const lodgeTick = (dt) => {
    const c = concierge.root.position, p = game.player.pos, by = Math.hypot(c.x - 2.42, c.z - lz0) < .95, cat = p.x > LX - .1 && p.z > lz0 - .35 && p.z < lz1;
    if (herDoor.target && !by && !cat && !game.lure.away(concierge)) { herDoor.target = 0; game.sound('handle'); }
    herDoor.v += Math.sign(herDoor.target - herDoor.v) * Math.min(Math.abs(herDoor.target - herDoor.v), dt * 2); herPivot.rotation.y = -herDoor.v * 1.3; herDoorBox.on = herDoor.v < .4;
  };
  level.herDoor = herDoor;

  // The concierge reads her post, then looks up and watches the hall.
  let cyc = 0, letters = 0;
  const conciergeTick = (dt) => {
    if (game.lure?.away(concierge)) { level.readingLeft = level.watchingLeft = 0; return; }   // gone to see about a cat
    cyc += dt;
    const period = 13, reading = cyc % period < 5.5 && !(concierge.alarm > 0);
    concierge.blind = reading;
    level.readingLeft = reading ? 5.5 - cyc % period : 0; level.watchingLeft = reading ? 0 : period - cyc % period;
    concierge.scanAmp = reading ? 0 : .75;
    concierge.head.rotation.x = reading ? .55 : 0;
    if (Math.abs(cyc % period - .1) < dt && Math.random() < .5) game.say(letters++ % 2 ? 'read2' : 'read', { quiet: true });
  };

  // Comings and goings, on a loop.
  const S = [
    { t: 10, fn: () => { resident.root.visible = true; resident.active = true; resident.root.position.set(1.4, 0, 9.6); resident.yaw = Math.PI;
      resident.setPath([{ x: 1.0, z: 8.6 }, { x: .4, z: 5.0 }, { x: .2, z: 2.6, wait: 1.6, fn: () => { game.say('bye', { plain: true }); game.say('byeBack'); } }, { x: -.55, z: .9, fn: () => openDoor(6.5) }, { x: -.55, z: -1.2 }, { x: -.8, z: -5, fn: () => { resident.root.visible = false; resident.active = false; } }]); } },
    { t: 31, fn: () => { postman.root.visible = true; postman.active = true; postman.root.position.set(-.55, 0, -3.2); postman.yaw = 0; openDoor(4.2);
      postman.setPath([{ x: -.55, z: -.9, wait: .8, fn: () => game.say('post') }, { x: -.6, z: 1.5 }, { x: -2.2, z: 4.3, face: -90, wait: 6 }, { x: -.55, z: 1.2, fn: () => { openDoor(4.5); game.say('postBye'); } }, { x: -.55, z: -1.2 }, { x: -.5, z: -5, fn: () => { postman.root.visible = false; postman.active = false; } }]); } },
    { t: 58, fn: () => { owner.root.visible = true; owner.active = true; owner.carry = null; owner.reach = 0; owner.walk = 1.25; owner.root.position.set(-.55, 0, -3.2); owner.yaw = 0; openDoor(4.2);
      owner.setPath([{ x: -.55, z: -.9, wait: .5 }, { x: -.4, z: 1.6, fn: () => game.say('hallT1') }, { x: .95, z: 3.9, face: 70, wait: 7, fn: () => { game.say('hallT2'); concierge.lookAt = owner.root.position.clone(); concierge.keepLook = true; } }, { x: -2.05, z: 4.3, face: -90, wait: 3.5, fn: () => { game.say('hallT3'); concierge.lookAt = null; concierge.keepLook = false; } }, { x: -.55, z: 1.2, fn: () => openDoor(5) }, { x: -.55, z: -1.2 }, { x: -.8, z: -5, fn: () => { owner.root.visible = false; owner.active = false; } }]); } },
  ];
  const LOOP = 92;
  // carried in off the street and set down at the foot of the stairs
  level.returned = { from: [-.3, 4.6], line: 'backHome', cam: [-.35, 1.0, 10.35] };
  level.spots = [['boxes', -2.35, 4.4], ['lift', 1.2, 9.3], ['loge', 1.45, 4.4], ['pram', 1.75, 8.0]].map(([k, x, z]) => game.judgeSpot(k, x, z));
  // A game of boules left on the bench (they roll, and Madame Lefèvre can't help looking), somebody's shopping, and a delivery.
  const crimes = new Mischief(game, level);
  crimes.knock({ id: 'boule', obj: Props.boule(0), at: [-2.52, .51 + .0375, 5.78], out: [1, 0], edge: .13, stand: [0, 1], roll: .0375, shove: [.95, 1.35], kind: 'boule', heads: 5.5, labels: ['Nudge t\u2019boule', 'Bowl it'] });
  crimes.knock({ id: 'boule2', obj: Props.boule(1), at: [-2.52, .51 + .0375, 6.68], out: [1, 0], edge: .13, stand: [0, -1], roll: .0375, shove: [.95, 1.0], kind: 'boule', heads: 5.5, labels: ['Nudge t\u2019boule', 'Bowl it'] });
  crimes.scratch({ id: 'bench', on: bench, from: [-2.1, 5.62], to: [-2.45, 5.62], y: .475, label: 'Scratch t\u2019bench' });
  { const b = Props.shopping(); b.position.set(2.62, 0, 9.12); b.rotation.y = 1.45; g.add(b); world.add([2.45, 0, 8.93], [2.8, .2, 9.31], 'shopping'); crimes.steal({ id: 'comte', cheese: 'comte', line: 'nick2', at: [2.56, .172, 9.05], rot: -70, floor: 0, r: .55, label: 'Nick t\u2019cheese' }); }
  crimes.wearBox({ at: [2.3, 6.86], rot: 74 });
  level.t = 0;
  let si = 0;

  const lit = lobbyLive(game, level, { concierge });   // the light that goes out by itself
  level.update = (dt) => {
    beam.tick(game.time);
    const live = game.mode === 'cut' ? 0 : dt;   // nobody comes or goes until Pépin can move
    level.t += live;
    const lt = level.t % LOOP;
    if (si < S.length && lt >= S[si].t) { S[si].fn(); si++; }
    if (lt < live) si = 0;
    conciergeTick(live); lodgeTick(dt);
    crimes.update(dt);
    for (const h of level.humans) h.update(dt); lit(dt);
    // the door swings open, waits, then closes on its spring
    if (door.target === 1 && !door.warned && level.t > door.holdUntil - 1.3) { door.warned = true; game.say('closing', { now: true, only: () => game.player.pos.z < 4 }); }
    if (door.target === 1 && level.t > door.holdUntil) door.target = 0;
    const speed = door.target ? 1.6 : .55;
    door.v += Math.sign(door.target - door.v) * Math.min(Math.abs(door.target - door.v), dt * speed);
    leftPivot.rotation.y = -door.v * 1.45;
    doorCol.on = door.v < .55;
    level.doorRing = door.target === 0 && door.v > .02 ? door.v : (door.target === 1 ? 1 : 0);
    // the door won't close on a cat: it nudges him
    const P = game.player.pos;
    if (door.v > .02 && door.v < .55 && P.x > -1.1 && P.x < 0 && P.z > -.3 && P.z < .25) P.z = P.z < 0 ? -.35 : .3;
    if (P.z < -.4) { game.next('street'); }
  };

  const first = !game.watch && !taught();
  if (first) new Lesson(game, level, { hides: [[-2.45, 7.8], [-2.6, 6.2]], mime });
  level.intro = [
    { t: 0, fn: () => { game.camShot([-1.6, 1.6, 10.6], [.5, .6, 4.5]); } },
    { t: .4, fn: () => { game.say('hall1'); if (!first) game.say('hall2'); } },
    // the first time, the mime is pointed out before anybody has to dodge him; after that he says the rest with the player in charge
    ...(first ? [...firstSight(game, mime, 3.4), { t: 5.8, hush: true, fn: () => { game.endIntro(); game.say('hall2'); } }] : [{ t: 3.4, fn: () => game.endIntro() }]),
  ];

  // Watch-me-play: first a careless walk down the middle (and a mime, and a lost-and-found photo), then the patient way,
  // from hiding place to hiding place while Madame Lefèvre reads her post and the mime is busy.
  const reading = (s = 2.6) => g => g.level.readingLeft > s && unseen(g, s);
  level.autopilot = [
    { wait: .5 }, { until: g => g.level.watchingLeft > 6.5 }, { go: [0, 6.5] }, { go: [.2, 4.6] }, { wait: 8 },
  ];
  level.autopilotRetry = [
    { wait: .4 },
    { until: reading(3.5), sneak: true }, { go: [-1.95, 8.3] }, { go: [-1.95, 7.75] },
    { until: reading(), sneak: true }, { go: [-2.55, 6.2] }, { wait: .3 }, { act: true }, { wait: 1.2 }, { fn: g => g.moan() }, { wait: 9 },
    { until: reading(), sneak: true }, { go: [-2.2, 4.6] }, { go: [-2.0, 3.35] },
    { until: reading(), sneak: true }, { go: [-1.95, 1.05] },
    { until: g => { const [, r, p] = g.level.humans; return g.level.door.v > .8 && ((r.active && r.root.position.z < -.4) || (p.active && p.pi >= 4 && p.root.position.z < -.4)); }, sneak: true },
    { go: [-.9, .45] }, { go: [-.6, -1.0] },
  ];
  return level;
}
