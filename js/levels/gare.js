// The Gare du Nord: a ride on the luggage past the gate, and a suitcase for Yorkshire. It is Théo's.
import * as THREE from 'three';
import { nightfall } from '../night.js';
import { World } from '../world.js';
import { Human, PEOPLE } from '../human.js';
import { addMime, unseen } from '../mime.js';
import { lights, sky, bench, bin, shaft, marking } from './common.js';
import { put, box, rbox, cyl, frameGeo, fuse } from '../shapes.js';
import { surface, plain, metric } from '../assets.js';
import { M, rng } from '../materials.js';
import { run } from '../town.js';
import { trolley, TROLLEY, suitcase, board, lettering } from '../rail.js';
import { roof, ironColumn, departures, stationClock, photoBooth, sandwichStand, express, buffers, openCase } from '../station.js';
import { drawing } from '../props.js';
import { dalesPicture } from '../yorkshire.js';
import { visit } from '../life/marcel.js';
import { UI } from '../lines.js';
import { gareLive } from '../live-levels.js';

export const MODELS = [];
const HALL = 10, TRACK = -6, GATE = -4.4, END = -62;      // the hall is z -6..10; the platforms run away to -62
const LON = 4.75, OTHER = -4.75;                           // the tracks either side of platform 3

// What shows in the ticket windows and on the newspaper stall.
const ticketWindow = (i) => drawing('guichet' + i, 384, 384, (c) => { const q = c.createLinearGradient(0, 0, 0, 384); q.addColorStop(0, '#f6e3b8'); q.addColorStop(1, '#a98a5c'); c.fillStyle = q; c.fillRect(0, 0, 384, 384); c.fillStyle = '#8a6a44'; c.fillRect(0, 60, 384, 10); c.fillStyle = '#1c3f7c'; c.fillRect(96, 14, 192, 40); c.fillStyle = '#fff'; c.font = '700 28px Arial'; c.textAlign = 'center'; c.fillText('Guichet ' + (i + 1), 192, 44); if (i !== 1 && i !== 2) { c.fillStyle = '#e9dcc0'; c.fillRect(40, 84, 304, 300); c.strokeStyle = '#c8b48c'; c.lineWidth = 6; for (let y = 96; y < 384; y += 22) { c.beginPath(); c.moveTo(40, y); c.lineTo(344, y); c.stroke(); } c.fillStyle = '#a5342a'; c.fillRect(92, 190, 200, 56); c.fillStyle = '#fff'; c.font = '700 34px Arial'; c.fillText('FERMÉ', 192, 230); } else { c.fillStyle = i === 1 ? '#2c4a5a' : '#5a2c3a'; c.beginPath(); c.ellipse(192, 350, 92, 92, 0, Math.PI, 0); c.fill(); c.fillStyle = i === 1 ? '#d9a884' : '#8a5a3c'; c.beginPath(); c.ellipse(192, 210, 40, 52, 0, 0, 7); c.fill(); c.fillStyle = '#2a1c14'; c.beginPath(); c.ellipse(192, 182, 45, 34, 0, Math.PI, 0); c.fill(); } });
const papers = (i) => drawing('journaux' + i, 384, 384, (c) => { const r = rng(i * 17 + 3); c.fillStyle = '#4a3020'; c.fillRect(0, 0, 384, 384); const T = ['Le Matin gris', 'Potins', 'Grève !', 'Fromages', 'Météo', 'La Rive', 'Vélo', 'Mots croisés']; for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) { const X = 10 + x * 93, Y = 12 + y * 124; c.fillStyle = ['#efe9da', '#d9423a', '#2f6d8f', '#e8b84a', '#5a8a5a', '#7c3d6e'][(r() * 6) | 0]; c.fillRect(X, Y, 84, 108); c.fillStyle = 'rgba(0,0,0,.72)'; c.font = '700 15px Georgia, serif'; c.fillText(T[(r() * 8) | 0], X + 5, Y + 20, 74); c.fillStyle = `rgba(${r() * 255 | 0},${r() * 200 | 0},${r() * 160 | 0},.75)`; c.fillRect(X + 6, Y + 30, 72, 48); c.fillStyle = 'rgba(0,0,0,.35)'; for (let k = 0; k < 3; k++) c.fillRect(X + 6, Y + 84 + k * 7, 40 + r() * 30, 3); } });

export function build(game) {
  const hour = nightfall('gare'), scene = new THREE.Scene(); scene.fog = new THREE.Fog(new THREE.Color(hour.fog[0]).multiplyScalar(hour.fog[1]), hour.fog[2], hour.fog[3]);
  const world = new World(), g = new THREE.Group(); scene.add(g); sky(scene, hour);
  const blockers = [], block = (min, max) => { const s = max.map((v, i) => v - min[i]), m = new THREE.Mesh(new THREE.BoxGeometry(...s)); m.position.set(...min.map((v, i) => v + s[i] / 2)); m.updateMatrixWorld(true); blockers.push(m); };
  const solid = (min, max, tag) => { world.add(min, max, tag); block(min, max); };
  const slab = (x0, x1, y0, y1, z0, z1, m) => put(metric(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0)), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, g);

  // ---------- the floor, the platforms and the tracks between them ----------
  const floor = surface('marble', '#cfc8ba', { rough: 1.2 }), plat = surface('stone', '#94989f', { rough: 1 }), edge = surface('stone', '#ddd6c8'), ash = surface('ashlar', '#e6d8bd'), trim = surface('stone', '#ece2cf', { scale: .7 }), steel = plain('#a9adaf', { roughness: .35, metalness: .85 });
  slab(-18, 18, -.6, 0, TRACK, HALL + 1, floor);
  { const dk = plain('#7d766a', { roughness: .35 }); for (let x = -18; x <= 18; x += 3) box(.09, .003, HALL - TRACK, dk, x, 0, (HALL + TRACK) / 2, g); for (let z = TRACK + 1; z <= HALL; z += 3) box(36, .003, .09, dk, 0, 0, z, g); }
  const plats = [[-3.25, 3.25], [6.25, 18], [-18, -6.25]]; for (const [a, b] of plats) { slab(a, b, -1.2, 0, END, TRACK, plat); for (const x of [a, b]) if (Math.abs(x) < 17) { const s = x === a ? 1 : -1; slab(Math.min(x, x + s * .34), Math.max(x, x + s * .34), -.12, .004, END, TRACK, edge); marking(.1, TRACK - END, 'filet', (c, w, h) => c.fillRect(0, 0, w, h), x + s * .46, .007, (END + TRACK) / 2, g); } }
  slab(-7, 7, -1.35, -1.3, END, TRACK, surface('stone', '#6a635a', { rough: 1 })); { const sl = surface('oak', '#5a4838'); for (const X of [LON, OTHER]) { for (let z = TRACK - .4; z > END; z -= .65) box(2.3, .07, .24, sl, X, -1.3, z, g); for (const s of [-.72, .72]) box(.06, .11, TRACK - END, steel, X + s, -1.24, (END + TRACK) / 2, g); const b = buffers(); b.position.set(X, 0, TRACK - .35); g.add(b); } }

  // ---------- iron and glass ----------
  g.add(roof(END + 2, HALL, 8)); const col = ironColumn(); for (const x of [-9, 9]) for (let z = HALL - 8 - .01; z > END; z -= 8) { const c = col.clone(); c.position.set(x, 0, z); g.add(c); if (z > TRACK - 1) solid([x - .31, 0, z - .31], [x + .31, 3, z + .31], 'column'); }
  // the walls: stone, with arches; behind him the great windows to the street
  for (const s of [-1, 1]) { const x = s * 18; slab(Math.min(x, x + s * .8), Math.max(x, x + s * .8), 0, 8.8, END, HALL + .8, ash); for (let z = HALL - 4; z > END; z -= 8) { const S = new THREE.Shape(); S.moveTo(-2.4, 0); S.lineTo(-2.4, 3.6); S.absarc(0, 3.6, 2.4, Math.PI, 0, true); S.lineTo(2.4, 0); const q = put(new THREE.ShapeGeometry(S, 24), plain('#2b3436', { roughness: .4, envMapIntensity: .8, emissive: s < 0 ? '#ffbf96' : '#9fb0cc', emissiveIntensity: s < 0 ? .75 : .5 }), x - s * .012, 0, z, g, false); q.rotation.y = -s * Math.PI / 2; for (const k of [-1.2, 0, 1.2]) slab(x - s * .05 - .03, x - s * .05 + .03, 0, 5.9 - Math.abs(k) * .35, z + k - .04, z + k + .04, M.paint('#2c4a40')); slab(x - .06, x + .06, 3.5, 3.62, z - 2.4, z + 2.4, M.paint('#2c4a40')); slab(Math.min(x, x - s * .25), Math.max(x, x - s * .25), 0, 7.4, z - 4.35, z - 3.65, trim); } const c = run(HALL - END, [[0, 0], [.05, .03], [.12, .1], [.14, .18], [.26, .22], [.28, .32]], trim, x, 7.4, (HALL + END) / 2, g); if (c) c.rotation.y = -s * Math.PI / 2; }
  { const S = new THREE.Shape(); S.moveTo(-18.8, 0); S.lineTo(-18.8, 8.6); S.lineTo(0, 15.2); S.lineTo(18.8, 8.6); S.lineTo(18.8, 0); S.closePath(); const wins = [[-11, 2.6, 5.2], [0, 4, 6.4], [11, 2.6, 5.2]]; for (const [x, r, y] of wins) { const p = new THREE.Path(); p.moveTo(x - r, 0); p.lineTo(x - r, y); p.absarc(x, y, r, Math.PI, 0, true); p.lineTo(x + r, 0); p.closePath(); S.holes.push(p); } const w = put(metric(new THREE.ExtrudeGeometry(S, { depth: .8, bevelEnabled: false, curveSegments: 28 })), ash, 0, 0, HALL, g);
    const fr = M.paint('#2c4a40'); for (const [x, r, y] of wins) { put(new THREE.PlaneGeometry(r * 2, y + r), M.glass(.2), x, (y + r) / 2, HALL + .4, g, false); for (let k = 1; k < 5; k++) { const X = x - r + k * r * 2 / 5, h = y + Math.sqrt(Math.max(0, r * r - (X - x) ** 2)); slab(X - .04, X + .04, 0, h, HALL + .35, HALL + .47, fr); } for (let Y = 2.6; Y < y + r * .8; Y += 1.5) { const hw = Y < y ? r : Math.sqrt(r * r - (Y - y) ** 2); slab(x - hw, x + hw, Y - .035, Y + .035, HALL + .36, HALL + .46, fr); } } board(3.6, .5, lettering('SORTIE  ·  Rue de Dunkerque', 3.6, .5, { bg: '#1c3f7c' }), 0, 2.95, HALL + .33, g, { ry: Math.PI, glow: .6 }); }
  solid([-18.4, 0, HALL - .02], [18.4, 3, HALL + .5]); solid([-18.5, 0, TRACK - 1], [-17.98, 3, HALL]); for (const s of [-1, 1]) world.add([s > 0 ? 17.74 : -18, 0, TRACK - .36], [s > 0 ? 18 : -17.74, 3, TRACK + .36], 'wall'); solid([17.98, 0, TRACK - 1], [18.5, 3, HALL]);

  // ---------- the gate to platform 3 ----------
  const glass = M.glass(.2), dark = plain('#22262b', { roughness: .5, metalness: .4 }), blue = plain('#1c3f7c', { roughness: .4 });
  for (const [a, b] of [[-18, -1.25], [1.25, 18]]) { const n = Math.round((b - a) / 1.5); put(new THREE.PlaneGeometry(b - a, 1.75), glass, (a + b) / 2, 1.0, GATE, g, false); box(b - a, .06, .08, steel, (a + b) / 2, 1.86, GATE, g); box(b - a, .1, .08, steel, (a + b) / 2, .04, GATE, g); box(b - a, .16, .012, blue, (a + b) / 2, 1.2, GATE + .012, g); for (let i = 0; i <= n; i++) rbox(.06, 1.9, .08, .01, steel, a + i * (b - a) / n, 0, GATE, g); world.add([a, 0, GATE - .06], [b, 2, GATE + .06], 'glass'); }
  for (const s of [-1, 1]) rbox(.12, 2.75, .16, .02, blue, s * 1.25, 0, GATE, g); rbox(2.62, .42, .18, .02, blue, 0, 2.6, GATE, g); board(2.4, .34, lettering('3   LONDRES', 2.4, .34, { bg: '#1c3f7c', fg: '#ffffff', edge: null, size: .8 }), 0, 2.81, GATE + .095, g, { glow: .9 }); board(.9, .24, lettering('CONTRÔLE', .9, .24, { bg: '#e8b32e', fg: '#1b1c1e', edge: null }), 1.9, 1.62, GATE + .05, g);
  { const q = new THREE.Group(); q.position.set(1.75, 0, GATE - .75); g.add(q); rbox(.7, 1.05, .45, .02, M.paint('#1c3f7c'), 0, 0, 0, q); rbox(.78, .035, .52, .01, M.wood('#e6cfa8'), 0, 1.05, 0, q); const s = rbox(.32, .24, .03, .008, dark, .1, 1.1, -.05, q); s.rotation.x = -.2; world.add([1.38, 0, GATE - 1], [2.12, 1.12, GATE - .5], 'desk'); }
  const board1 = departures(6.4); board1.position.set(0, 4.1, GATE + 1.1); g.add(board1);
  world.add([-18, -1, TRACK - .4], [-3.0, 3, TRACK + .1], 'glass'); world.add([3.0, -1, TRACK - .4], [18, 3, TRACK + .1], 'glass'); world.add([-3.6, -1, END], [-3.12, 3, TRACK], 'glass'); world.add([3.12, -1, END], [3.6, 3, TRACK], 'glass'); world.add([-3.2, 0, -30], [3.2, 3, -29.6], 'glass');

  // ---------- trains ----------
  const london = express(56, { side: -1, dest: 'LONDRES', car: '3' }); london.position.set(LON, 0, TRACK - 1.0); g.add(london);
  const lille = express(56, { side: 1, dest: 'LILLE', car: '11', body: '#c9d0d4', band: '#1f5a7a', stripe: '#e6e9ea' }); lille.position.set(OTHER, 0, TRACK - 1.0); g.add(lille);

  // ---------- the hall's furniture ----------
  const CL = { x: 3.4, z: 1.6 }, clock = stationClock(); clock.position.set(CL.x, 0, CL.z); g.add(clock); solid([CL.x - .28, 0, CL.z - .28], [CL.x + .28, 3, CL.z + .28]);
  const booth = photoBooth(); booth.position.set(9.4, 0, -2.4); booth.rotation.y = -Math.PI / 2; g.add(booth); world.add([9.0, .55, -3.25], [9.85, 2.2, -1.55], 'booth'); world.add([9.7, 0, -3.25], [9.85, .6, -1.55]); world.add([9.0, 0, -2.2], [9.85, .6, -1.55]); world.addHide([8.95, 0, -3.2], [9.75, .5, -2.2], 'booth'); block([9.0, 0, -3.25], [9.85, 2.2, -1.55]);
  const stand = sandwichStand(); stand.position.set(-9.6, 0, -2.6); stand.rotation.y = Math.PI / 2; g.add(stand); solid([-10.4, 0, -3.95], [-9.05, 1.0, -1.25]); world.add([-10.5, 0, -4], [-10.3, 2.4, -1.2]);
  const benches = [[-3.6, 6.2, Math.PI], [5.6, 5.2, Math.PI], [-6.2, .3, Math.PI / 2], [0, -13, Math.PI / 2], [0, -21, Math.PI / 2]]; for (const [x, z, r] of benches) { const b = bench(); b.position.set(x, 0, z); b.rotation.y = r; g.add(b); const w = Math.abs(Math.cos(r)) > .5 ? [.9, .3] : [.3, .9]; world.add([x - w[0], .4, z - w[1]], [x + w[0], .48, z + w[1]], 'bench'); world.addHide([x - w[0], 0, z - w[1]], [x + w[0], .4, z + w[1]], 'bench'); }
  for (const [x, z] of [[-8.4, 5], [7.4, .8], [2.2, -10.4]]) { const b = bin(); b.position.set(x, 0, z); g.add(b); world.add([x - .2, 0, z - .22], [x + .2, 1.1, z + .22], 'bin'); }
  { // other people's luggage, waiting
    const L = [[-1.9, 3.0, [[.45, .66, .26, '#5a7a4a'], [.42, .56, .24, '#a5542a'], [.62, .24, .46, '#4a2c1a', 'old']]], [-2.35, -9.6, [[.62, .24, .46, '#6d3a24', 'old'], [.45, .66, .26, '#24485a']]], [6.9, 5.4, [[.45, .62, .26, '#8a2f3a'], [.5, .3, .3, '#3a4a5a', 'bag']]]]; for (const [x, z, l] of L) { l.forEach((a, i) => { const s = suitcase(...a); s.position.set(x + i * .56 - .3, 0, z + (i % 2) * .12); s.rotation.y = i * .35 - .2; g.add(s); }); const w = l.length * .28; world.add([x - .55, 0, z - .16], [x - .55 + w * 2, .72, z + .28], 'luggage'); } }
  for (const [x, r, key] of [[-14.5, 1, 'BILLETS'], [14.5, -1, 'JOURNAUX']]) { const q = new THREE.Group(); q.position.set(Math.sign(x) * 16.9, 0, 1); q.rotation.y = r * Math.PI / 2; g.add(q); rbox(6, 2.7, 1.8, .02, M.paint(r > 0 ? '#2c4a40' : '#7a2a2a'), 0, 0, 0, q); board(5.4, .5, lettering(key, 5.4, .5, { bg: r > 0 ? '#2c4a40' : '#7a2a2a', fg: '#f3dfae', edge: null }), 0, 2.4, .905, q, { glow: .5 }); for (let i = 0; i < 4; i++) { board(1.2, 1.2, r > 0 ? ticketWindow(i) : papers(i), -2.1 + i * 1.4, 1.45, .903, q, { glow: .8, rough: .12 }); put(frameGeo(1.26, 1.26, [[0, 0], [0, .03], [.05, .035], [.06, 0]]), M.brass(), -2.1 + i * 1.4, 1.45, .9, q); } rbox(6.1, .06, .3, .01, M.wood('#e6cfa8'), 0, .78, 1.0, q); solid([Math.min(Math.sign(x) * 15.6, Math.sign(x) * 18), 0, -2.1], [Math.max(Math.sign(x) * 15.6, Math.sign(x) * 18), 2.8, 4.1]); }

  // the case with YORKSHIRE on it, by the door of the London train
  const CASE = { x: 2.05, z: -14.2 }, sticker = dalesPicture(.2), chest = openCase(sticker, dalesPicture(.25)); chest.position.set(CASE.x, 0, CASE.z); chest.rotation.y = -Math.PI / 2; scene.add(chest); world.add([CASE.x + .26, 0, CASE.z - .4], [CASE.x + .5, .5, CASE.z + .4], 'lid');

  // ---------- light ----------
  const lamps = []; for (const z of [6, -2, -10, -18]) for (const x of [-9, 9]) { const q = new THREE.Group(); q.position.set(x - Math.sign(x) * .7, 5.2, z); g.add(q); cyl(.02, .02, .7, dark, Math.sign(x) * .35, .28, 0, q, 8).rotation.z = Math.PI / 2; put(new THREE.SphereGeometry(.2, 24, 16), plain('#fff6e2', { emissive: '#ffdba0', emissiveIntensity: 4 }), 0, 0, 0, q, false); lamps.push({ pos: [q.position.x, 5.2, z], color: [1, .85, .64], power: 6, r: .2 }); }
  const beams = [shaft(scene, [-7, 10.6, 4], 7, .1, hour.dir, 12, .0022, hour.warm), shaft(scene, [-6, 10.6, -10], 8, .1, hour.dir, 12, .0022, hour.warm)];
  const sun = lights(scene, { hour, sunPos: hour.dir.map(v => v * 7), sunAt: [0, 0, 0], hemi: 1.9, shadowSize: 16, far: 150, mapSize: game.low ? 2048 : 4096 });

  // ---------- people ----------
  const person = (p, x, z, face, o = {}) => { const h = new Human(p); h.root.position.set(x, 0, z); h.yaw = h.faceTo = face * Math.PI / 180; Object.assign(h, o); scene.add(h.root); return h; };
  const agent = person(PEOPLE.agent, 1.0, GATE - .75, 0, { range: 6, scanAmp: .55, scanRate: .7, caughtLine: 'caughtGA' });
  const porter = person(PEOPLE.porter, -9, 4, 90, { range: 3.2, walk: 1.05, caughtLine: 'caughtGP' });
  const commuter = person(PEOPLE.commuter, 1.9, 1.0, 180, { range: 3.4, scanAmp: .3 }), resident = person(PEOPLE.resident, 8, 7.2, -90, { range: 4.2, walk: .95, caughtLine: 'caughtQ' });
  const mother = person(PEOPLE.mother, 5.25, 5.2, 180, { seat: .47, crouch: .5 }), child = person(PEOPLE.child, 6.0, 5.2, 180, { seat: .47, crouch: .35 });
  const owner = person(PEOPLE.owner, 1.4, -12, 180, { blind: true }); owner.root.visible = false; commuter.lookAt = new THREE.Vector3(0, 5, GATE + 1); commuter.keepLook = true;

  // ---------- the porter and his trolley ----------
  const T = trolley(); T.userData.dynamic = true; scene.add(T); const ride = { on: false, t: 0 }, REST = { x: -6.6, z: 3.6 };
  const route = [
    { x: REST.x - 1.45, z: REST.z, face: 90, wait: 13, fn: () => { ride.rest = true; } }, { x: -4.4, z: 3.4, fn: () => { ride.rest = false; game.say('garePorter', { quiet: true }); } }, { x: -.5, z: 1.3 }, { x: 0, z: -1.6 }, { x: 0, z: GATE + 1.5, fn: () => { if (!level.flags.ending) game.say('garePass', { quiet: !ride.on }); } }, { x: 0, z: -8.6 }, { x: -.9, z: -9.8, face: 180, wait: 7, fn: () => { ride.end = true; } },
    { x: -1.3, z: -11.6 }, { x: -2.1, z: -11.0 }, { x: -1.7, z: -8 }, { x: -.55, z: GATE - 1 }, { x: -.6, z: -1 }, { x: -5.4, z: 1.2 }, { x: -9.4, z: 1.9 }, { x: -9.6, z: 3.2 },
  ];
  const push = () => { const a = porter.yaw, d = TROLLEY.len / 2 + .52, p = porter.root.position; T.position.set(p.x + Math.sin(a) * d, 0, p.z + Math.cos(a) * d); T.rotation.y = a - Math.PI / 2; };
  const level = {
    id: 'gare', scene, world, blockers, camOpts: { floor: 0 },
    spawn: { x: -1.2, y: 0, z: 8.7, rot: 180 },
    objective: UI.objGare, humans: [agent, porter, commuter, resident], people: [agent, porter, commuter, resident, mother, child, owner], owner, flags: {}, ride,
    light: { exposure: hour.exposure, adapt: hour.adapt, sun: hour.dir, sky: 1.9, lamps, box: [[-18.4, -1.3, -30], [18.4, 13, 10.6]], cell: .36, probes: [{ pos: [0, 2.2, 4] }, { pos: [-9, 2, 0] }, { pos: [9, 2, 0] }, { pos: [0, 1.6, -12] }, { pos: [0, 1.6, -22] }] },
  };
  addMime(game, level, 'mimette', { range: 5.5, roam: [-6, -2.5, 10, 8.4], beats: [{ x: -.4, z: 2.0, face: 180, act: 'brolly', secs: 8, look: -20 }, { x: 3.0, z: 4.6, face: 90, act: 'rope', secs: 8, look: -60 }] });
  const reset = () => { ride.on = ride.in = ride.end = false; ride.spot && (ride.spot.used = false); ride.rest = true; porter.root.position.set(REST.x - 1.45, 0, REST.z); porter.yaw = Math.PI / 2; porter.setPath(route, true); resident.root.position.set(8, 0, 7.2); resident.setPath([{ x: 1.8, z: 7.0 }, { x: .4, z: 4.0, face: 180, wait: 6 }, { x: 5, z: 3.0 }, { x: 12, z: 5.0, face: 180, wait: 5 }], true); push(); };
  reset();

  const hop = () => { const P = game.player; if (ride.on) return; ride.on = true; ride.t = 0; P.locked = P.posed = true; game.sound('leap'); P.locked = false; P.jumpTo(new THREE.Vector3(T.position.x, .127, T.position.z), () => { P.locked = P.posed = true; ride.in = true; game.cat.setPose('loaf', 6); }); };
  const off = (x, z) => { const P = game.player; ride.on = ride.in = false; ride.grace = 11; game.rig.dist = 1.35; game.rig.pitch = .32; ride.spot.used = false; P.place(P.pos.x, .02, P.pos.z, 180); P.locked = P.posed = false; P.jumpTo(new THREE.Vector3(x, 0, z), () => { }); };
  ride.spot = { pos: new THREE.Vector3(), r: 1.25, label: 'Hitch a ride', once: false, fn: hop };

  // ---------- the ending: the case is Théo's ----------
  const climb = () => {
    const P = game.player, F = level.flags; F.ending = true; game.input.enabled = false; for (const h of level.humans) h.blind = true; game.objective(null);
    const { x, z } = CASE, L = chest.userData.lid; let lid = 1, want = 1; game.anim(dt => { lid += Math.sign(want - lid) * Math.min(Math.abs(want - lid), dt * 1.7); L(lid); return !F.done; });
    P.posed = true; const pop = (a, slide) => game.camShot([x - 1.05, .62, z + .55], [x, a, z], { slide: slide || [.05, 0, -.02] });
    game.cutscene([
      { t: 0, fn: () => { pop(.2); P.locked = false; P.jumpTo(new THREE.Vector3(x - .04, .1, z - .04), () => { P.place(x - .04, .1, z - .04, -90); P.locked = P.posed = true; game.cat.setPose('question', 5); }); } },
      { t: 1.2, fn: () => { P.place(x - .04, .1, z - .04, -90); P.locked = P.posed = true; game.cat.setPose('question', 5); game.say('caseIn'); } },
      { t: 4.4, hush: true, fn: () => { game.cat.setPose('curl', 2.4); game.camShot([x - .72, .46, z + .22], [x - .02, .12, z - .03], { slide: [.05, -.02, 0] }); game.say('casePurr'); } },
      { t: 6.6, hush: true, fn: () => { game.sound('purr'); } },
      { t: 8.0, fn: () => { want = 0; game.sound('creak'); owner.root.visible = true; owner.root.position.set(x - .62, 0, z + .1); owner.yaw = owner.faceTo = Math.PI / 2; owner.crouch = .25; owner.reach = 1; owner.lookAt = new THREE.Vector3(x, .2, z); owner.first = true; game.camShot([x - 1.7, .75, z + 1.5], [x - .3, .62, z], { slide: [.06, 0, 0] }); } },
      { t: 9.2, fn: () => { game.cat.root.visible = false; owner.crouch = 0; owner.reach = 0; game.sound('purr'); } },
      { t: 10.2, hush: true, fn: () => { game.camShot([x - .75, .2, z - 1.5], [x - .45, .92, z + .1], { slide: [0, .03, .04] }); game.sound('purr'); game.say('gareT1'); } },
      { t: 13.0, hush: true, fn: () => { want = 1; game.cat.root.visible = true; game.sound('creak'); owner.crouch = .25; game.cat.setPose('disgust', 3); game.camShot([x - 1.15, .7, z - 1.05], [x - .15, .38, z], { slide: [.03, 0, .04] }); } },
      { t: 14.0, fn: () => { owner.reach = 1; game.say('gareT2'); } },
      { t: 16.0, hush: true, fn: () => { owner.crouch = owner.reach = 0; owner.lookAt = null; owner.carry = true; game.carry(owner); owner.root.position.set(x - .7, 0, z + .2); owner.yaw = owner.faceTo = -Math.PI / 2 + .35; owner.first = true; game.camShot([x - 2.35, 1.42, z + .15], [x - .55, 1.26, z + .2], { slide: [.12, 0, 0] }); game.say('gareT3'); } },
      { t: 19.0, hush: true, fn: () => { F.away = 0; game.sound('doors'); owner.faceTo = Math.PI - .25; game.camShot([x - 1.75, 1.5, z + 2.3], [x + .5, 1.35, z - 3], { slide: [0, .02, 0] }); } },
      { t: 21.2, hush: true, fn: () => game.say('gareGone') },
      { t: 25.6, hush: true, fn: () => { F.done = true; game.next('home', false, { scene: 'homecoming' }); } },
    ]);
  };
  level.finale = climb;

  let t = 0; const seen = {}, once = (k, when, fn) => { if (!seen[k] && when) { seen[k] = true; fn(); } }; let call = 0;
  const lit = gareLive(game, level, { trolley: T, booth });   // the trolley's lamp, the photo booth
  level.update = (dt) => {
    t += dt; const P = game.player, p = P.pos; sun.follow(p.x, Math.max(-22, p.z - 2)); for (const b of beams) b.tick(t);
    ride.grace = Math.max(0, (ride.grace || 0) - dt); porter.blind = ride.grace > 0 || ride.rest || !!level.flags.ending || ride.on; agent.blind = !!level.flags.ending || ride.on; commuter.blind = resident.blind = ride.on || !!level.flags.ending;
    for (const h of level.people) h.update(dt); marcel.update(dt); push(); lit(dt); ride.spot.pos.set(T.position.x, p.y < .2 ? p.y : 0, T.position.z);
    if (level.flags.away != null) { const v = Math.min(9, (level.flags.away += dt) * 1.1); london.position.z -= v * dt; }
    if (game.mode !== 'play' || level.flags.ending) return;
    if (ride.on) {
      ride.t += dt;
      if (ride.in) { // under the cases, moving with them
        p.set(T.position.x + Math.cos(porter.yaw) * .17, .127, T.position.z - Math.sin(porter.yaw) * .17); P.yaw = porter.yaw; P.sync(0);
        { const R = game.rig; if (R.manualT <= 0) { const want = porter.yaw + 1.9, d = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw)); R.yaw += d * Math.min(1, dt * 1.6); R.dist += (1.9 - R.dist) * Math.min(1, dt * 1.5); R.pitch += (.05 - R.pitch) * Math.min(1, dt * 1.5); } }
        const m = game.watch ? { x: 0, y: 0 } : game.input.move();
        const through = p.z < GATE - 1.4;
        if (ride.end || ride.t > 1.2 && Math.hypot(m.x, m.y) > .5) { const s = p.z < GATE ? 1 : -1; off(p.x + Math.cos(porter.yaw) * s * -.95, p.z + Math.sin(porter.yaw) * .95 * s); }
        if (through) once('on', true, () => { game.say('gareOn'); game.objective(UI.objGare2); });
      }
    }
    if (!ride.rest && porter.pi === 7) ride.end = false; if (porter.pi < 5) ride.end = false;
    once('call', t > 9, () => game.say('gareCall', { quiet: true })); if ((call += dt) > 70) { call = 0; game.say('gareJingle', { quiet: true }); }
    once('kid', ride.in && p.z < 3.3, () => { child.lookAt = T.position.clone(); game.say('gareKid1'); game.say('gareKid2'); });
    once('case', p.z < -9 && Math.hypot(p.x - CASE.x, p.z - CASE.z) < 3.2 && !ride.on, () => game.say('caseHint'));
  };

  level.intro = [
    { t: 0, fn: () => { game.player.posed = true; game.cat.setPose('meerkat', 5); game.camShot([-6.8, 1.0, 9.1], [2, 6.4, -14], { slide: [.4, .1, -.3] }); } },
    { t: .4, fn: () => game.say('gare1') },
    { t: 3.2, fn: () => { game.camShot([.9, 3.0, 3.9], [.3, 5.1, GATE + 1], { slide: [0, .03, -.25] }); game.say('gare2'); } },
    { t: 5.8, fn: () => { agent.first = true; game.say('gare3'); game.camShot([-4.2, .75, 5.6], [-6.7, .5, 3.6], { slide: [-.1, 0, -.05] }); } },
    { t: 8.2, fn: () => { game.player.posed = false; reset(); game.endIntro(); } },
  ];
  level.returned = { from: [3.6, 6.4], line: 'backGare', cam: [-2.9, 1.2, 7.1] };
  level.afterReturn = () => { reset(); marcel.reset(); };
  level.spots = [['board', -2.6, .4], ['horloge', CL.x - .1, CL.z + .75], ['booth', 8.5, -2.4], ['butty', -8.6, -2.6]].map(([k, x, z]) => game.judgeSpot(k, x, z, .8)).concat([ride.spot, { pos: new THREE.Vector3(CASE.x - .3, 0, CASE.z), r: .85, label: 'Climb in', once: true, used: false, fn: climb }]);

  // Marcel is leaving as well, he says. He is in the corner by the big window, for anybody who wants him.
  const marcel = visit(game, level, { seat: [-7.0, 8.6, 100], off: [[-8.4, 9.1]], way: [-7.4, 7.6, -4.8, 8.6], near: (p) => p.z > 5.6 && !game.autopilot, says: ['gareMarcel1', 'gareHate'], ring: [-8.4, 7.3, -4.6, 8.9], view: -1, plan: ['slap', 'war'], title: 'On the concourse' });   // watch-me-play has a trolley to catch

  // Watch-me-play: behind the benches to the trolley, through the gate among the cases, and into the one that says YORKSHIRE.
  level.autopilot = [
    { go: [-3.6, 7.4] }, { go: [-3.6, 6.2], sneak: true }, { wait: 1.2, sneak: true }, { go: [-5.4, 5.2] }, { go: [-6.3, 4.5], sneak: true }, { act: true }, { until: () => ride.in }, { until: () => !ride.on }, { wait: 1.2 },
    { go: [.9, -11.2] }, { go: [1.2, -13.4] }, { pose: 'question', for: 2 }, { go: [1.35, -14.1] }, { act: true }, { wait: 40 },
  ];
  return level;
}
