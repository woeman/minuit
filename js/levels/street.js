// Level 3: the street. Slip past the people waiting at the stop and board the 38 by its middle door.
import * as THREE from 'three';
import { nightfall } from '../night.js';
import { World } from '../world.js';
import { Human, PEOPLE } from '../human.js';
import { addMime, unseen } from '../mime.js';
import { lights, facade, streetLamp, tree, kiosk, column, bench, planter, scooter, bus, sky, display, marking, manhole, bollard, bin, bicycle, rack } from './common.js';
import { box, rbox, cyl, bistroTable, bistroChair, drawing, plant } from '../props.js';
import { put, frameGeo, turned } from '../shapes.js';
import { surface, plain, metric, picture } from '../assets.js';
import { M } from '../materials.js';
import { UI } from '../lines.js';
import { Life } from '../life/index.js';
import { streetLive } from '../live-levels.js';
import { Airs, AIRS } from '../theo.js';
import { streetEnds, placeBus, topSpeed, START, END } from './street-ends.js';

export const MODELS = ['planter.box-long'];
export function build(game) {
  const hour = nightfall('street'), scene = new THREE.Scene();
  scene.fog = new THREE.Fog(new THREE.Color(hour.fog[0]).multiplyScalar(hour.fog[1]), hour.fog[2], hour.fog[3]);
  const world = new World(); world.floorY = -.12;
  const g = new THREE.Group(); scene.add(g);
  const blockers = [];
  sky(scene, hour);

  // pavement, granite kerb, gutter, road, and the far pavement
  const flat = (w, d, m, x, y, z) => { const q = new THREE.PlaneGeometry(w, d); q.rotateX(-Math.PI / 2); return put(metric(q, { ox: x, oz: z }), m, x, y, z, g); };
  const paving = surface('paving'), tar = surface('asphalt'), granite = surface('stone', '#a3abb8', { rough: .9 }), cast = plain('#3a3c3d', { roughness: .55, metalness: .5 });
  flat(62, 4.7, paving, 4, 0, -1.75); world.add([-26, -.12, -4.1], [34, 0, .3], 'pavement');
  flat(66, 9, tar, 4, -.12, -8.6); flat(62, 4.1, paving, 4, 0, -15.15);
  for (const z of [-4.03, -13.12]) for (let x = -29; x < 36.9; x += 1.5) rbox(1.492, .16, .2, .012, granite, x + .75, -.155, z, g);
  for (const z of [-4.3, -12.88]) box(66, .01, .3, granite, 4, -.12, z, g);
  marking(6, .8, 'busword', (c, W, H) => { c.font = `700 ${H * 1.05}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BUS', W * .2, H * .54); c.fillText('BUS', W * .8, H * .54); }, 8.4, -.118, -7.35, g);
  for (let x = -24; x < 34; x += 4) marking(2, .12, 'dash', (c, W, H) => c.fillRect(0, 0, W, H), x, -.118, -8.6, g);
  for (const z of [-4.75, -6.75]) marking(7, .12, 'dash', (c, W, H) => c.fillRect(0, 0, W, H), 8.4, -.118, z, g);
  for (let i = 0; i < 9; i++) marking(.5, 3.2, 'zebra', (c, W, H) => c.fillRect(0, 0, W, H), -14.5 + i * 1.0, -.117, -8.6, g);
  manhole(-2.4, -.117, -7.4, g); manhole(12.6, -.117, -9.6, g); manhole(-7, .004, -1.7, g).scale.setScalar(.7);
  for (const x of [-9, 3, 21]) { box(.7, .012, .34, cast, x, -.118, -4.32, g); for (let i = 0; i < 8; i++) box(.03, .004, .28, plain('#0b0b0b'), x - .29 + i * .083, -.106, -4.32, g); } // drains
  { // dry leaves blown against the kerb and the walls
    const L = [[], []], q = new THREE.Object3D(), geo = new THREE.CircleGeometry(.035, 6); geo.rotateX(-Math.PI / 2); let n = 7; const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) { const k = r(), gutter = k < .45; q.position.set(-24 + r() * 56, gutter ? -.108 : .006, gutter ? -4.18 - r() ** 2 * .5 : k < .7 ? .22 - r() ** 2 * .7 : -3.9 + r() * 4); q.rotation.set(r() * .5 - .25, r() * 6, r() * .5 - .25); q.scale.set(.6 + r() * .8, 1, .4 + r() * .5); q.updateMatrix(); L[i % 2].push(q.matrix.clone()); }
    L.forEach((l, i) => { const m = new THREE.InstancedMesh(geo, plain(['#8a6a2c', '#6f4a22'][i], { roughness: .8, side: THREE.DoubleSide }), l.length); l.forEach((x, k) => m.setMatrixAt(k, x)); m.receiveShadow = true; g.add(m); });
  }

  // Pépin's building behind him, and neighbours; the far side of the street.
  const fronts = [
    [-14, 9, { seed: 1, shop: { name: 'Pharmacie', color: '#2f6a4a', awning: '#2f6a4a', lit: true } }],
    [-4.5, 10, { seed: 2 }],
    [5.5, 10, { seed: 4, shop: { name: 'Café du Coin', color: '#7a2a2a', awning: '#b23a32', lit: true } }],
    [15.5, 10, { seed: 6, shop: { name: 'Librairie Vasseur', color: '#23345e', awning: '#d8c9a3', lit: true } }],
    [25.5, 10, { seed: 7 }], [32.75, 4.5, { seed: 17 }], [-22.75, 8.5, { seed: 18 }],   // the last two are the corners
  ];
  for (const [x, w, o] of fronts) { const f = facade(w, o); f.position.set(x, 0, .6); f.rotation.y = Math.PI; g.add(f); }
  world.add([-26, 0, .3], [34, 6, .9], 'facade');
  // the ends of the street, and the far side
  world.add([-26.5, -.12, -18], [-25.9, 6, .9], 'facade'); world.add([33.9, -.12, -18], [34.5, 6, .9], 'facade'); world.add([-26, -.12, -18], [34, 6, -17.02], 'facade');
  world.add([-26, -.12, -17.2], [34, 0, -13.2], 'pavement');
  for (const [x, w, o] of [[-10, 10, { seed: 8 }], [0, 10, { seed: 9, shop: { name: 'Fleuriste', color: '#3f5f3f', awning: '#d48a9a' } }], [10, 10, { seed: 10 }], [20, 10, { seed: 11 }]]) {
    const f = facade(w, o); f.position.set(x, 0, -17.2); g.add(f);
  }
  for (const [x, w, o] of [[29.8, 10.4, { seed: 12, shop: { name: 'Fromagerie', color: '#28503c', awning: '#d8c9a3' } }], [-20.8, 12.4, { seed: 13 }]]) { const f = facade(w, o); f.position.set(x, 0, -17.2); g.add(f); }
  streetEnds(g, game);   // a cross street at each end, which the bus comes in by

  // Street furniture: a café terrace, a kiosk, an advertising column, trees, lamps, a scooter.
  const terr = [];
  for (const [x, z] of [[-1.6, -1.2], [.4, -1.2]]) {
    const his = x > 0, t = bistroTable({ bare: his }); t.g.position.set(x, 0, z); g.add(t.g); t.g.userData.dynamic = his;   // Marcel's own table, which gets knocked about (life/duel.js)
    world.add([x - .32, .7, z - .32], [x + .32, .76, z + .32], 'table'); world.add([x - .08, 0, z - .08], [x + .08, .7, z + .08], 'table');
    world.addHide([x - .45, 0, z - .45], [x + .45, .6, z + .45], 'terrace');
    for (const s of [-1, 1]) { const c = bistroChair(); c.g.position.set(x + s * .55, 0, z); c.g.rotation.y = -s * Math.PI / 2; g.add(c.g); world.add([x + s * .55 - .21, .45, z - .21], [x + s * .55 + .21, .49, z + .21], 'chair'); }
    terr.push(t);
  }
  const k = kiosk(); k.position.set(3.4, 0, -2.4); g.add(k);
  world.add([2.5, 0, -3.3], [4.3, 3.2, -1.5], 'kiosk');
  const col = column(); col.position.set(6.3, 0, -2.6); g.add(col);
  world.add([5.56, 0, -3.34], [7.04, 3.6, -1.86], 'column');
  for (const x of [-8, 14, 22]) { const t = tree(x + 30); t.position.set(x, 0, -3.3); g.add(t); world.add([x - .2, 0, -3.5], [x + .2, 3, -3.1], 'tree'); }
  for (const x of [-11, 1, 17]) { const l = streetLamp(); l.position.set(x, 0, -3.7); g.add(l); world.add([x - .15, 0, -3.85], [x + .15, 3, -3.55], 'lamp'); }
  const sc = scooter(); sc.position.set(-6.5, 0, -3.3); sc.rotation.y = 1.3; g.add(sc);
  world.add([-7.1, 0, -3.65], [-5.9, .9, -2.95], 'scooter'); world.addHide([-7.1, 0, -4.1], [-5.9, .5, -3.6], 'scooter');
  const pl = planter(1.6, .5); pl.position.set(12.4, 0, -.4); g.add(pl); world.add([11.6, 0, -.65], [13.2, .45, -.15], 'planter');

  { const R = rack(4); R.position.set(-13.6, 0, -3.3); g.add(R); for (const [i, c, y] of [[0, '#7c2f2b', 1.62], [2, '#23384f', 1.5]]) { const b = bicycle(c); b.position.set(-13.45 + i * .9, 0, -3.3); b.rotation.set(-.06, y, 0, 'YXZ'); g.add(b); } }
  { const R = rack(4); R.position.set(-3, 0, -13.9); g.add(R); for (const [i, c, y] of [[0, '#2f5d50', 1.55], [1, '#b8902f', 1.62], [3, '#1d1f21', 1.5]]) { const b = bicycle(c); b.position.set(-2.85 + i * .9, 0, -13.9); b.rotation.set(.06, y, 0, 'YXZ'); g.add(b); } }
  for (const x of [-22, -20, -18, 18.6, 20.4, 24, 25.8, 27.6]) bollard(x, 0, -3.78, g); for (let x = -23; x < 33; x += 1.9) if (Math.abs(x + 1.6) > 2.6) bollard(x, 0, -13.4, g);
  for (const [x, z, r] of [[-9.6, -3.5, 0], [16, -3.5, 0], [7, -13.7, Math.PI]]) { const b = bin(); b.position.set(x, 0, z); b.rotation.y = r; g.add(b); }
  for (const x of [-16, -4.8, 6.4, 17.6]) { const t = tree(x + 60); t.position.set(x, 0, -14.2); g.add(t); } for (const x of [-10, 12]) { const l = streetLamp(); l.position.set(x, 0, -13.6); g.add(l); }
  { const c2 = scooter('#7d2f2b'); c2.position.set(1.4, 0, -14.0); c2.rotation.y = 1.4; g.add(c2); }
  for (const x of [-8, 14, 22]) { const m = new THREE.RingGeometry(.2, .75, 40, 1); m.rotateX(-Math.PI / 2); put(m, cast, x, .006, -3.3, g, false); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, b = box(.42, .004, .022, plain('#0c0c0b'), 0, 0, 0, g); b.position.set(x + Math.cos(a) * .49, .009, -3.3 + Math.sin(a) * .49); b.rotation.y = -a; } } // iron grilles round the trees

  // The bus shelter: a slim steel frame, glass, a lit poster, the line map and the next bus.
  const sh = new THREE.Group(); sh.position.set(9.4, 0, -3.3); g.add(sh);
  const frameM = plain('#33403d', { metalness: .55, roughness: .38 }), glassM = M.glass(.16);
  for (const x of [-1.5, 1.5]) for (const z of [-.5, .6]) { rbox(.07, 2.46, .07, .012, frameM, x, 0, z, sh); rbox(.16, .015, .16, .005, frameM, x, 0, z, sh); }
  rbox(3.4, .09, 1.5, .03, frameM, 0, 2.46, .05, sh); rbox(3.44, .05, 1.54, .02, plain('#c9cfcc', { roughness: .4, metalness: .3 }), 0, 2.54, .05, sh); rbox(2.7, .02, .09, .006, plain('#ffffff', { emissive: '#fff1dc', emissiveIntensity: 4 }), 0, 2.445, .1, sh);
  for (const x of [-.75, .75]) { put(new THREE.PlaneGeometry(1.4, 1.95), glassM, x, 1.27, .6, sh, false); for (const y of [.28, 2.25]) box(1.46, .035, .04, frameM, x, y, .6, sh); for (let i = 0; i < 9; i++) box(1.4, .008, .001, plain('#e8efee', { roughness: .9 }), x, 1.32 + i * .022, .603, sh); } box(.04, 2.0, .04, frameM, 0, .28, .6, sh);
  { const A = new THREE.Group(); A.position.set(1.5, 0, .05); A.rotation.y = -Math.PI / 2; sh.add(A); rbox(1.12, 1.86, .12, .02, frameM, 0, .32, 0, A); // the poster, lit from behind
    const paintP = (T, S, y0, bg, fg, img) => drawing('affiche' + T, 700, 1160, (c) => { c.fillStyle = bg; c.fillRect(0, 0, 700, 1160); const q = c.createLinearGradient(0, y0, 0, 900); img(c, q); c.fillStyle = fg; c.textAlign = 'center'; let s = 104; do c.font = `600 ${s--}px "Cormorant Garamond", Georgia, serif`; while (c.measureText(T).width > 620); c.fillText(T, 350, 990); c.font = '500 34px "Cormorant Garamond", Georgia, serif'; S.forEach((t, i) => c.fillText(t, 350, 1050 + i * 42)); });
    const night = paintP('Nuit des Musées', ['le samedi 17 mai', 'entrée libre jusqu’à minuit'], 0, '#131a33', '#f3dba0', (c, q) => { q.addColorStop(0, '#16204a'); q.addColorStop(1, '#4d4a78'); c.fillStyle = q; c.fillRect(0, 0, 700, 900); c.fillStyle = '#f6e6b4'; c.beginPath(); c.arc(480, 220, 92, 0, 7); c.fill(); c.fillStyle = '#0c1024'; for (let i = 0; i < 9; i++) { const h = 150 + ((i * 73) % 120); c.fillRect(i * 80 - 10, 900 - h, 84, h); c.fillRect(i * 80 + 20, 870 - h, 12, 40); } c.fillStyle = '#f2c877'; for (let i = 0; i < 26; i++) c.fillRect((i * 137) % 690, 770 + (i * 53) % 110, 10, 16); c.fillStyle = '#05070f'; c.beginPath(); c.ellipse(210, 742, 44, 56, 0, 0, 7); c.fill(); c.beginPath(); c.arc(210, 672, 32, 0, 7); c.fill(); c.beginPath(); c.moveTo(184, 660); c.lineTo(186, 618); c.lineTo(208, 646); c.moveTo(236, 660); c.lineTo(234, 618); c.lineTo(212, 646); c.fill(); c.lineWidth = 12; c.strokeStyle = '#05070f'; c.beginPath(); c.moveTo(246, 780); c.quadraticCurveTo(320, 770, 300, 700); c.stroke(); });
    const jazz = paintP('Festival de Jazz', ['Jardins du Quai', 'du 3 au 12 juin'], 0, '#a63f28', '#f6e7cd', (c) => { for (const [x, y, r, k] of [[250, 330, 210, '#c9552f'], [470, 560, 260, '#e0a03c'], [180, 700, 150, '#23384f'], [520, 230, 110, '#f1dfba']]) { c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.strokeStyle = '#1b1512'; c.lineWidth = 16; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(60, 380 + i * 46); c.bezierCurveTo(260, 250 + i * 46, 430, 620 + i * 30, 650, 400 + i * 46); c.stroke(); } });
    for (const [s, m] of [[1, night], [-1, jazz]]) { const p = put(new THREE.PlaneGeometry(1.0, 1.66), plain('#ffffff', { map: m, roughness: .12, emissive: '#ffffff', emissiveMap: m, emissiveIntensity: .9 }), 0, 1.25, s * .0605, A, false); if (s < 0) p.rotation.y = Math.PI; } }
  { const P = new THREE.Group(); P.position.set(-.75, 1.62, .57); P.rotation.y = Math.PI; sh.add(P); rbox(.62, .84, .03, .008, frameM, 0, -.42, 0, P); // timetable and line map
    const T = drawing('horaires', 512, 720, (c) => { c.fillStyle = '#f3f3ee'; c.fillRect(0, 0, 512, 720); c.fillStyle = '#1b6f70'; c.fillRect(0, 0, 512, 92); c.fillStyle = '#fff'; c.font = '700 58px Arial'; c.fillText('38', 24, 66); c.font = '600 26px Arial'; c.fillText('Rue des Martyrs', 120, 40); c.fillText('Quai des Lumières', 120, 74); c.strokeStyle = '#1b6f70'; c.lineWidth = 8; c.beginPath(); c.moveTo(54, 140); c.lineTo(54, 420); c.stroke(); c.font = '20px Arial'; ['Rue des Martyrs', 'Opéra', 'Les Halles', 'Pont Neuf', 'Saint-Michel', 'Jardins', 'Quai des Lumières'].forEach((t, i) => { const y = 140 + i * 46.5; c.fillStyle = '#fff'; c.beginPath(); c.arc(54, y, 10, 0, 7); c.fill(); c.lineWidth = 5; c.stroke(); c.fillStyle = '#222'; c.fillText(t, 84, y + 7); }); c.font = '13px Arial'; for (let r = 0; r < 14; r++) for (let k = 0; k < 11; k++) c.fillText(String((r * 13 + k * 7) % 60).padStart(2, '0'), 40 + k * 40, 470 + r * 17); });
    put(new THREE.PlaneGeometry(.55, .775), plain('#ffffff', { map: T, roughness: .15 }), 0, 0, .0165, P, false); }
  rbox(.62, .2, .08, .012, frameM, -.9, 2.2, -.3, sh); display('38  3 min', .56, .14, -.9, 2.3, -.342, sh, Math.PI, 3); display('38  3 min', .56, .14, -.9, 2.3, -.258, sh, 0, 3);
  const bn = bench(); bn.scale.set(.8, 1, .8); bn.position.set(-.3, 0, .35); bn.rotation.y = Math.PI; sh.add(bn);
  { cyl(.035, .035, 3.0, frameM, -1.95, 0, -.42, sh, 16); const D = drawing('arret', 256, 256, (c) => { c.fillStyle = '#1b6f70'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#fff'; c.font = '700 150px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('38', 128, 140); c.font = '700 30px Arial'; c.fillText('BUS', 128, 40); }); for (const s of [-1, 1]) { const p = put(new THREE.PlaneGeometry(.46, .46), plain('#ffffff', { map: D, roughness: .3 }), -1.95, 2.72, -.42 + s * .042, sh, false); p.rotation.y = s < 0 ? Math.PI : 0; } rbox(.5, .5, .076, .01, frameM, -1.95, 2.47, -.42, sh); }
  world.add([7.85, 0, -2.75], [11, 2.5, -2.65], 'shelter-back');
  // a bay tree in a tub, between the kiosk and the column
  { const p = plant({ h: 1.7, leaves: 18, potR: .29, potH: .5, pot: '#4a5a4e', seed: 9, leafScale: 1.1 }); p.g.position.set(4.85, 0, -2.75); g.add(p.g); world.add([4.57, 0, -3.03], [5.13, .5, -2.47], 'pot'); world.addHide([4.25, 0, -3.35], [5.45, .7, -2.1], 'hide'); }
  world.addHide([8.4, 0, -3.15], [10, .45, -2.8], 'shelter-bench');

  const sunlight = lights(scene, { hour, sunPos: [4 + hour.dir[0] * 3.6, hour.dir[1] * 3.6, -3 + hour.dir[2] * 3.6], sunAt: [4, 0, -3], hemi: 2, shadowSize: 13, far: 110, mapSize: game.low ? 2048 : 4096 });

  // People at the stop.
  const commuter = new Human(PEOPLE.commuter); commuter.root.position.set(9.8, 0, -3.0); commuter.yaw = -Math.PI / 2 - .3; commuter.faceTo = commuter.yaw; commuter.scanAmp = .9; commuter.scanRate = .35; commuter.range = 6;
  const student = new Human(PEOPLE.student); student.root.position.set(11.1, 0, -2.4); student.yaw = -Math.PI / 2 + .4; student.faceTo = student.yaw; student.range = 5;
  student.head.rotation.x = .5;
  // Théo, on his way to work through the night by way of a coffee, and by way of Pépin's bus
  const owner = new Human(PEOPLE.owner); owner.look = { ...PEOPLE.owner, phone: true }; owner.root.visible = false; owner.range = 6; owner.scanAmp = .55; owner.scanRate = .5;
  const STAND = { x: 12.2, z: -2.9 };
  for (const h of [commuter, student, owner]) scene.add(h.root);
  // the bus and its driver
  const B = bus(); B.position.y = -.12; placeBus(B, START); g.add(B);
  const driver = new Human(PEOPLE.driver); driver.crouch = .5; driver.seat = .57; driver.root.position.set(.62, .35, 4.13); B.add(driver.root); B.userData.dynamic = B.userData.bus = true;
  const busFloor = world.add([0, -.12, -6.8], [0, .23, -4.3], 'bus'); busFloor.on = false;   // solid, until he gets on
  busFloor.max[1] = 2.6;

  const STOP = 8.6, MID = STOP - .4;
  const state = { phase: 'wait', t: 0, x: START, v: 0, doors: 0, buses: 0 };
  const level = {
    id: 'street', scene, world, blockers, camOpts: { floor: -.12 },
    spawn: { x: -4.5, y: 0, z: -.8, rot: 90 },
    objective: UI.objStreet, humans: [commuter, student, owner], people: [commuter, student, owner, driver], owner, flags: {}, bus: state,
    glows: [{ at: [-9.4, 3.1, -.3], color: [.10, 1, .42], power: 3, halo: .10 }, { at: [-14, 1.9, -.25], color: [.35, 1, .66], power: 5, halo: .02 }, { at: [5.5, 1.9, -.25], color: [1, .56, .24], power: 7, halo: .04 }, { at: [15.5, 1.9, -.25], color: [1, .66, .36], power: 6 }],   // shops, spilling on to the pavement
    light: { exposure: hour.exposure, adapt: hour.adapt, sun: hour.dir, sky: 2.1, box: [[-34, -.12, -17.4], [42, 6.2, .7]], cell: .3, probes: [{ pos: [-6, 1.6, -2.4] }, { pos: [2, 1.6, -5] }, { pos: [9, 1.4, -4.6] }, { pos: [18, 1.8, -5] }] },
  };
  // Two mimes work this pavement: him between the café tables and the kerb, and her by the bus stop.
  addMime(game, level, 'mime', { range: 5, roam: [-5.2, -3.9, 5.2, -.35], beats: [{ x: .4, z: -3.1, face: 180, act: 'brolly', secs: 9, look: 285 }, { x: -3.3, z: -2.9, face: 270, act: 'rope', secs: 9, look: 70 }] });
  const her = addMime(game, level, 'mimette', { range: 5.2, roam: [5.6, -3.9, 13.4, -.35], beats: [{ x: 10.7, z: -1.3, face: 0, act: 'wall', secs: 8, look: 265 }, { x: 7.7, z: -1.1, face: 60, act: 'glassBox', secs: 8, look: 200 }] });

  const resetPeople = () => {
    commuter.root.visible = student.root.visible = true; commuter.active = student.active = true;
    atTheStop();
    // three more, walking up from the far end of the street
    commuter.root.position.set(21, 0, -2.3); commuter.setPath([{ x: 11.6, z: -2.3 }, { x: 9.8, z: -3.0 }]);
    student.root.position.set(23, 0, -2.0); student.setPath([{ x: 11.1, z: -2.4 }]);
    owner.root.position.set(25, 0, -1.7); owner.setPath([{ x: 12.8, z: -1.9 }, { ...STAND, face: 180 }]);
  };
  const atTheStop = () => { owner.root.visible = owner.active = true; owner.blind = false; owner.carry = null; owner.reach = 0; owner.head.rotation.x = 0; owner.walk = 1.3; owner.setPath([]); owner.root.position.set(STAND.x, 0, STAND.z); owner.yaw = owner.faceTo = Math.PI; };
  // he has a captive audience until the bus comes
  const airs = level.airs = new Airs(game, owner, { talks: AIRS.street, crowd: () => [commuter, student], first: 3, every: 9, when: () => (state.phase === 'wait' || state.phase === 'arrive') && !owner.path.length });
  let studentT = 0;
  level.update = (dt) => {
    const P = game.player; sunlight.follow(P.pos.x + 2, -4);
    if (!(life.marcel.duel.on && (state.phase === 'wait' || state.phase === 'open'))) state.t += dt;   // the 38 can wait
    // student mostly looks at the phone, glancing up now and then
    studentT += dt;
    const up = studentT % 9 > 6.8;
    student.blind = !up; student.head.rotation.x = up ? 0 : .5; student.scanAmp = up ? .6 : 0;
    if (state.phase === 'wait' && game.mode !== 'cut' && state.t > (state.buses ? 4 : 16)) { state.phase = 'arrive'; state.x = START; state.v = 6; }
    if (state.phase === 'arrive') {
      const d = STOP - state.x;
      state.v = Math.min(state.v + dt * 2.6, topSpeed(state.x), Math.max(1.2, Math.sqrt(2 * 3.2 * Math.max(d, 0))));
      state.x += state.v * dt;
      if (!state.buses && !state.late && state.x > -34) { state.late = true; game.say('late'); }   // as it comes round the corner
      if (d < .02) { state.x = STOP; state.phase = 'open'; state.t = 0; game.sound('doors'); if (P.pos.x > 2 && !state.buses) game.say('busHere'); her.turn('wall', 9, 180); }   // she does the doors as they open
    }
    if (state.phase === 'open') {
      state.doors = Math.min(1, state.doors + dt * 1.5);
      if (state.t > .8 && !commuter.path.length && commuter.root.visible) {
        commuter.setPath([{ x: 10.2, z: -4.02 }, { x: 11.6, z: -4.02 }, { x: 12.6, z: -3.8 }, { x: 13.1, z: -4.6, fn: h => { h.root.visible = false; h.active = false; } }]);
        student.setPath([{ x: 12.6, z: -3.3 }, { x: 13.1, z: -4.6, fn: h => { h.root.visible = false; h.active = false; } }]);
      }
      if (state.t > 1.4 && owner.root.visible && !owner.path.length) owner.setPath([{ x: 13.0, z: -3.6 }, { x: 13.1, z: -4.6, fn: h => { h.root.visible = false; h.active = false; } }]);
      if (state.t > 9) { state.phase = 'close'; state.t = 0; game.say('doors'); }
    }
    if (state.phase === 'close') {
      state.doors = Math.max(0, state.doors - dt * 1.2);
      if (state.doors === 0) { state.phase = 'leave'; state.t = 0; }
    }
    if (state.phase === 'leave') {
      state.v = Math.min(topSpeed(state.x), state.v + dt * 2.5); state.x += state.v * dt;
      if (state.x > END) { state.phase = 'wait'; state.t = 0; state.buses++; resetPeople(); }
    }
    placeBus(B, state.x); B.setDoors(state.doors); B.visible = state.phase !== 'wait';
    // boarding through the middle door
    busFloor.on = state.phase !== 'wait' && !level.flags.boarding;
    busFloor.min[0] = state.x - 5.5; busFloor.max[0] = state.x + 5.5;
    if (state.doors > .7 && Math.abs(P.pos.x - MID) < .55 && P.pos.z < -3.75 && P.pos.z > -4.5 && !P.locked && !level.flags.boarding) {
      level.flags.boarding = level.cinematic = true; busFloor.max[1] = .23; busFloor.on = true;   // nobody can stop him now
      P.jumpTo(new THREE.Vector3(MID, .23, -5.0), () => game.next('bus'));
    }
    // he gets out of the way of a bus, whichever side is nearer
    else if (state.v > .5 && (state.phase === 'arrive' || state.phase === 'leave') && !P.arc && !P.locked && P.pos.z < -4.1 && P.pos.z > -7.1 && P.pos.x > state.x - 6.2 && P.pos.x < state.x + 6.2 + state.v * .5)
      P.jumpTo(P.pos.z > -5.55 ? new THREE.Vector3(P.pos.x, 0, -3.8) : new THREE.Vector3(P.pos.x, -.12, -7.5));
    for (const h of level.humans) h.update(dt);
    driver.update(dt);
    life.update(dt); airs.update(dt); live(dt);
    // up the step at the front door
    for (const h of level.people) if (h !== driver && Math.abs(h.root.position.x - 13.1) < 1) { const z = h.root.position.z; h.root.position.y = h.root.visible && z < -4 ? Math.min(.23, (-4 - z) * .5) : 0; }
  };

  level.intro = [
    { t: 0, fn: () => game.camShot([-2.4, 1.3, -3.2], [-4.5, .4, -.4]) },
    { t: .4, fn: () => game.say('street1') },
    { t: 3.0, fn: () => { // out of the café, on the phone, and going nowhere
      owner.root.visible = owner.active = true; owner.blind = true; owner.root.position.set(5.6, 0, -.2); owner.yaw = Math.PI; owner.walk = 1.2; owner.head.rotation.x = .4;
      owner.setPath([{ x: 5.6, z: -.95, face: 195, wait: 12 }, { x: 5.6, z: -1.35 }, { x: 11.4, z: -1.75 }, { ...STAND, face: 180 }]);
      game.camShot([4.9, .75, -3.7], [5.8, 1.15, -.6], { slide: [.12, 0, 0] });
    } },
    { t: 3.4, fn: () => { game.say('call'); game.say('street2'); } },
    { t: 6.6, fn: () => { atTheStop(); state.t = 9; game.endIntro(); } },   // Théo is still talking, and Pépin has yet to answer
  ];
  // carried back up the street to his own front door
  level.returned = { from: [-1.6, -2.6], line: 'backStreet', cam: [-6.6, 1.0, .02] };
  level.afterReturn = () => { atTheStop(); state.t = 11; life.reset(); };
  level.spots = [['menu', -.6, -.95], ['papers', 3.4, -1.15], ['shop', 15.5, -.4], ['chemist', -13.8, -.4]].map(([k, x, z]) => game.judgeSpot(k, x, z, .8));

  // Everything else that lives here: see js/life/
  const awn = [[-18.5, -9.5], [.6, 10.4], [10.6, 20.4]].map(([a, b]) => [a, 2.79, -.98, b]);
  const life = new Life(game, level, {
    weather: { light: sunlight, area: [-26, -17.6, 34, .7], drips: [...awn, [7.68, 2.5, -4.02, 11.12], [7.68, 2.5, -2.48, 11.12]], roofs: [...awn.map(([a, , , b]) => [a, -1.0, b, .4]), [7.7, -4.0, 11.1, -2.5]] },
    flock: { n: 16, homes: [[-3.2, -2.9, .9], [-.6, -2.7, 1.1], [4.9, -.9, .7], [15.2, -2.3, 1.2], [-9.6, -1.8, 1.1]],
      perches: [...[-7.2, -6.7, -3.4, -1.7, -1.2, 1.4, 1.8, 3.1, 6.4, 8.9, 9.3, 12.2].map(x => [x, 8.545, -.13, Math.PI]), ...[8.2, 8.55, 9.4, 10.5].map(x => [x, 2.59, -3.95, Math.PI]), [3.0, 2.47, -3.45, 2.6], [3.5, 2.47, -3.52, 3.1], [-7.4, 8.545, -.13, Math.PI], [-9.0, 8.545, -.13, Math.PI]] },
    marcel: { seat: [2.5, -.08, 215], off: [[-2.9, -1.95], [-3.4, -.04], [-7.0, -.04]], way: [1.55, -1.75, 2.2, -.75], near: (p) => p.z > -3.6, mine: 'marcel2', ring: [-3.1, -3.3, 1.0, -1.62], table: { g: terr[1].g, x: .4, z: -1.2, y: .757 } },
    crowd: (c) => {
      // Camille and Lucas are off to catch the bus as well
      const bus = () => state.phase === 'open' && state.t > 1.8 && state.t < 5, ride = [[11.9, -1.7], [12.6, -3.5], [13.1, -4.6]], mum = c.add({ who: 'mother', bus, ride, route: [[-17, -.62], [-3.2, -.5], [4.6, -.5], [7.2, -1.15], [10.6, -1.3]], from: 1, walk: .98, umbrella: '#7a2f36' });
      const kid = c.add({ who: 'child', bus, ride, route: [[-16.4, -1.05], [-3.0, -.8], [4.8, -.82], [7.4, -1.6], [10.2, -1.75]], from: 1, walk: 1.0, says: 'kidCat', reply: 'mumCat', does: 'reach', onPat: () => game.say('patted') }); kid.friend = mum;
      c.add({ who: 'resident', route: [[24, -.75], [14.2, -1.15], [11, -.62], [7.6, -.5], [5.2, -1.2], [2.0, -1.28], [1.3, -2.05], [-3, -2.1], [-20, -1.7]], from: 7, walk: 1.15, umbrella: '#20242c', says: 'blackCat', does: 'round' });
      if (!game.low) c.add({ who: 'postman', route: [[26, -1.2], [15.4, -1.4], [9, -1.2], [4.9, -1.2], [2.0, -1.28], [1.3, -2.05], [-4, -2.0], [-18, -1.2]], from: 34, walk: 1.3, says: 'postCat', does: 'nod' });
    },
  });

  const live = streetLive(game, level, { bus: B });   // headlights, neon and the chemist's cross

  // Watch-me-play: under the café tables, past the kiosk to the bay tree, then the middle door.
  level.autopilot = [
    { until: g => unseen(g, 3) }, { go: [-2.6, -1.2] }, { go: [-1.6, -1.6] }, { until: g => unseen(g), sneak: true }, { go: [.4, -1.6] }, { until: g => unseen(g), sneak: true }, { go: [1.95, -1.3] },
    { until: () => life.marcel.done || !life.marcel.spot.used }, { act: true }, { wait: .3 }, { until: g => !life.marcel.busy && !g.player.locked },   // see Marcel off
    { go: [.45, -1.45] }, { until: g => unseen(g, 4.5), sneak: true },
    { go: [4.7, -1.3] }, { go: [4.85, -2.25] },
    { until: g => g.level.bus.phase === 'open' && g.level.bus.t > 2.2 && g.level.bus.t < 4.6 && unseen(g, 3), sneak: true },   // between the column and the newspapers, and round the back: she hears a cat go by
    { go: [5.35, -2.3] }, { go: [5.35, -3.45] }, { go: [7.6, -3.65] }, { go: [MID, -3.95] }, { wait: 3 },
  ];
  return level;
}
