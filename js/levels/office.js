// Level 5: the wrong end of the 38. There is a poster of Yorkshire in an office window, so there must be English people inside.
// Up onto the planter, up onto the window ledge, knock on the glass, and it is Théo's office.
import * as THREE from 'three';
import { nightfall } from '../night.js';
import { World } from '../world.js';
import { Human, PEOPLE } from '../human.js';
import { lights, facade, streetLamp, tree, planter, sky, shaft, bench, bin, bicycle, rack, bollard, marking, manhole } from './common.js';
import { box, rbox, cyl, desk, bistroChair, plant, picture, bookcase, drawing } from '../props.js';
import { put, turned } from '../shapes.js';
import { run } from '../town.js';
import { surface, plain, metric, model } from '../assets.js';
import { M } from '../materials.js';
import { dalesPicture } from '../yorkshire.js';
import { UI } from '../lines.js';
import { officeLive } from '../live-levels.js';
import { Life } from '../life/index.js';

export const MODELS = ['planter.box-long', 'light.pendant-industrial', 'plant.floor-tall', 'plant.floor-02', 'plant.table', 'decor.vase-ceramic', 'chair.dining'];
export function build(game) {
  const hour = nightfall('office'), scene = new THREE.Scene();
  scene.fog = new THREE.Fog(new THREE.Color(hour.fog[0]).multiplyScalar(hour.fog[1]), hour.fog[2], hour.fog[3]);
  const world = new World();
  const g = new THREE.Group(); scene.add(g);
  sky(scene, hour);
  const blockers = [];

  // the street
  const flat = (w, d, m, x, y, z, up = true, parent = g) => { const q = new THREE.PlaneGeometry(w, d); q.rotateX(up ? -Math.PI / 2 : Math.PI / 2); return put(metric(q, { ox: x, oz: z }), m, x, y, z, parent); };
  const paving = surface('paving'), tar = surface('asphalt'), granite = surface('stone', '#a3abb8', { rough: .9 }), stone = surface('ashlar', '#efe6d4'), trim = surface('stone', '#ece2cf', { scale: .7 });
  flat(64, 5.9, paving, 0, 0, -2.45); flat(64, 9, tar, 0, -.12, -9.8); flat(64, 4, paving, 0, 0, -16.3);
  for (const z of [-5.35, -14.35]) { for (let x = -30; x < 30; x += 1.5) rbox(1.492, .16, .2, .012, granite, x + .75, -.155, z, g); box(64, .01, .3, granite, 0, -.12, z + (z > -10 ? -.25 : .25), g); }
  for (let x = -28; x < 30; x += 4) marking(2, .12, 'dash', (c, W, H) => c.fillRect(0, 0, W, H), x, -.118, -9.8, g); manhole(3, -.117, -7.6, g); manhole(-5.5, .004, -2.6, g).scale.setScalar(.7);
  world.add([-20, 0, -5.4], [20, 1, -5.3], 'kerb'); // keep Pépin on the pavement
  for (const [x, o] of [[-12, { seed: 32, shop: { name: 'Boulangerie Martin', color: '#6e2a2a', awning: '#8a2f2a', lit: true } }], [-22, { seed: 33 }], [14, { seed: 34, shop: { name: 'Librairie Vasseur', color: '#23345e', awning: '#d8c9a3', lit: true } }], [24, { seed: 35 }]]) { const f = facade(10, o); f.position.set(x, 0, .35); f.rotation.y = Math.PI; g.add(f); }
  for (const [x, o] of [[-18, { seed: 8 }], [-7, { seed: 9, shop: { name: 'Café des Arts', color: '#24382f', awning: '#2f5a44', lit: true } }], [4, { seed: 10 }], [15, { seed: 11, shop: { name: 'Fleuriste', color: '#3f5f3f', awning: '#b8606e' } }], [26, { seed: 12 }]]) { const f = facade(11, o); f.position.set(x, 0, -18.4); g.add(f); }
  for (const [x, r, s] of [[33, -Math.PI / 2, 15], [-31, Math.PI / 2, 16]]) { const f = facade(24, { seed: s }); f.position.set(x, 0, -9); f.rotation.y = r; g.add(f); }

  // The office: a stone building with a big glass front on the ground floor.
  const bld = facade(16, { seed: 31, floors: 6, open: true }); bld.position.set(1, 0, .35); bld.rotation.y = Math.PI; g.add(bld);
  const glassM = M.glass(.1), frameM = plain('#23282a', { metalness: .6, roughness: .38 });
  const pier = (x0, x1, y0 = 0, y1 = 3.76) => { const w = x1 - x0; return put(metric(new THREE.BoxGeometry(w, y1 - y0, .35), { ox: x0, oy: y0 }), stone, (x0 + x1) / 2, (y0 + y1) / 2, .175, g); };
  pier(-7, -4); pier(5, 5.55); pier(6.85, 9); pier(5.55, 6.85, 2.72); pier(-4, 5, 3.0); pier(-4, 5, 0, .6);
  run(16, [[0, 0], [.03, .01], [.05, .06], [.13, .1], [.14, .18], [.02, .22]], trim, 1, 3.68, 0, g).rotation.y = Math.PI;
  for (const [a, b] of [[-7, 5.5], [6.9, 9]]) box(b - a, .22, .05, trim, (a + b) / 2, 0, -.02, g);
  rbox(9, .06, .34, .012, surface('stone', '#e6ddca'), .5, .56, -.12, g);
  world.add([-4, 0, -.29], [5, .62, .35], 'ledge');
  for (let i = 0; i < 6; i++) { const p = put(new THREE.PlaneGeometry(1.44, 2.34), glassM, -3.25 + i * 1.5, 1.8, .1, g, false); p.rotation.y = Math.PI; }
  for (let i = 0; i <= 6; i++) { rbox(.06, 2.4, .1, .006, frameM, -4 + i * 1.5, .6, .1, g); } for (const y of [.6, 2.35, 2.94]) rbox(9, .055, .09, .006, frameM, .5, y, .1, g);
  world.add([-4, .6, .05], [5, 3.0, .15], 'glass');
  world.add([-20, 0, .3], [20, 4, 1], 'wall'); world.add([-7, 0, -.05], [-4, 3.7, .35], 'wall'); world.add([6.88, 0, -.05], [9, 3.7, .35], 'wall'); world.add([5, 0, -.05], [5.55, 3.7, .35], 'wall'); world.add([5.55, 0, .11], [6.88, 2.7, .3], 'glass'); for (const x of [-19.5, 19]) world.add([x, 0, -5.4], [x + .5, 4, 1], 'wall');   // and in this bit of street
  { const T = drawing('atelier', 2048, 256, (c) => { c.clearRect(0, 0, 2048, 256); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 168px "Cormorant Garamond", Georgia, serif'; c.fillText('ATELIER MOREL', 1024, 104); c.font = '500 52px "Cormorant Garamond", Georgia, serif'; c.fillText('A R C H I T E C T U R E', 1024, 220); }); // painted on the lintel
    rbox(3.9, .56, .03, .006, frameM, .5, 3.08, -.005, g); const p = put(new THREE.PlaneGeometry(3.6, .45), plain('#e9e0c8', { map: T, alphaTest: .4, roughness: .5, metalness: .2 }), .5, 3.36, -.024, g, false); p.rotation.y = Math.PI; }
  // the door
  { const D = new THREE.Group(); D.position.set(6.2, 0, .16); g.add(D); for (const s of [-1, 1]) rbox(.08, 2.72, .12, .006, frameM, s * .61, 0, 0, D); rbox(1.3, .08, .12, .006, frameM, 0, 2.64, 0, D); rbox(1.14, .3, .05, .006, frameM, 0, .01, 0, D); rbox(1.14, .08, .05, .006, frameM, 0, 2.5, 0, D); for (const s of [-1, 1]) rbox(.08, 2.5, .05, .006, frameM, s * .53, .05, 0, D); put(new THREE.PlaneGeometry(1.0, 2.2), glassM, 0, 1.4, 0, D, false).rotation.y = Math.PI; cyl(.013, .013, .7, M.brass(), .42, .8, -.09, D, 14); for (const y of [.86, 1.44]) { const q = cyl(.008, .008, .07, M.brass(), .42, y, -.055, D, 8); q.rotation.x = Math.PI / 2; } box(1.5, .1, .5, granite, 0, -.02, -.05, D); }

  // inside: a warm drawing office with its plans, models and books
  const room = new THREE.Group(); g.add(room); const paint = surface('paint', '#e9dfcd', { rough: 1.1 }), white = surface('paint', '#f1ece2', { rough: 1.1 }), oak = M.wood('#d8b48c');
  flat(10, 6, surface('parquet', '#ffffff'), .5, .01, 3.2, true, room); flat(1.9, 6, surface('parquet', '#ffffff'), 6.4, .01, 3.2, true, room); flat(12, 6, white, 1.5, 3.1, 3.2, false, room);
  box(12, 3.2, .1, surface('paint', '#5d7466', { rough: 1.1 }), 1.5, 0, 6.2, room); box(.1, 3.2, 6, paint, -4.5, 0, 3.2, room); box(.1, 3.2, 6, paint, 7.4, 0, 3.2, room); 
  for (const [x0, x1, y0, y1] of [[-4.5, -4, 0, 3.1], [5, 5.55, 0, 3.1], [6.85, 7.4, 0, 3.1], [-4, 5, 0, .6], [-4, 5, 2.98, 3.1], [5.55, 6.85, 2.72, 3.1]]) box(x1 - x0, y1 - y0, .02, paint, (x0 + x1) / 2, y0, .36, room);
  run(11.8, [[.02, 0], [.02, .12], [.012, .14], [0, .15]], white, 1.5, 0, 6.15, room).rotation.y = Math.PI; run(11.8, [[0, -.14], [.02, -.13], [.05, -.05], [.1, -.03], [.11, 0]], white, 1.5, 3.1, 6.15, room).rotation.y = Math.PI;
  for (const [x, z, r, k] of [[1.4, 1.87, Math.PI, 1], [-2.2, 2.37, Math.PI, 2], [3.8, 3.6, Math.PI, 3]]) {
    const d = desk({ w: 1.4, on: true }); d.g.position.set(x, 0, z); d.g.rotation.y = r; room.add(d.g); const c = bistroChair(); c.g.position.set(x, 0, z - .62); room.add(c.g);
    for (let i = 0; i < 4; i++) { const t = cyl(.022, .022, .6, plain(['#efe9da', '#dfe6ea'][i % 2], { roughness: .85 }), 0, 0, 0, room, 14); t.rotation.set(0, .2 + k * .1, Math.PI / 2); t.position.set(x + .35 + (i % 2) * .01, .785 + (i > 2 ? .038 : 0), z + .1 + (i % 3) * .045); }
  }
  { const e = bookcase({ w: 2.6, h: 2.3 }); e.g.position.set(4.6, 0, 6.12 - .17); e.g.rotation.y = Math.PI; room.add(e.g); }
  // plans pinned to a cork board
  const plan = (i) => drawing('planche' + i, 700, 500, (c) => { c.fillStyle = i % 2 ? '#e9eef0' : '#f4f0e6'; c.fillRect(0, 0, 700, 500); c.strokeStyle = '#2b3540'; c.lineWidth = 2; c.strokeRect(18, 18, 664, 464); if (i % 3 === 0) { for (let f = 0; f < 5; f++) for (let w = 0; w < 9; w++) { c.strokeRect(90 + w * 58, 90 + f * 62, 26, 44); c.beginPath(); c.moveTo(103 + w * 58, 90 + f * 62); c.lineTo(103 + w * 58, 134 + f * 62); c.stroke(); } c.lineWidth = 3; c.strokeRect(70, 70, 540, 330); c.beginPath(); c.moveTo(70, 70); c.lineTo(110, 36); c.lineTo(570, 36); c.lineTo(610, 70); c.stroke(); } else { c.lineWidth = 7; c.strokeRect(80, 70, 420, 320); c.beginPath(); c.moveTo(80, 220); c.lineTo(290, 220); c.moveTo(290, 70); c.lineTo(290, 170); c.moveTo(290, 270); c.lineTo(290, 390); c.moveTo(380, 220); c.lineTo(500, 220); c.stroke(); c.lineWidth = 1.5; for (const [x, y] of [[290, 220], [380, 220]]) { c.beginPath(); c.arc(x, y, 50, 0, 1.57); c.stroke(); } for (let k = 0; k < 14; k++) { c.beginPath(); c.moveTo(80 + k * 30, 410); c.lineTo(80 + k * 30, 426); c.stroke(); } } c.fillStyle = '#2b3540'; c.font = '16px Arial'; c.fillText(['Façade sur rue', 'Plan du 4e étage', 'Coupe AA', 'Rez-de-chaussée'][i % 4] + '   1:50', 470, 465); });
  { const P = new THREE.Group(); P.position.set(-1.6, 1.62, 6.14); P.rotation.y = Math.PI; room.add(P); rbox(3.0, 1.5, .03, .004, oak, 0, -.75, 0, P); put(metric(new THREE.PlaneGeometry(2.9, 1.4)), surface('wool', '#b98a58', { rough: 1.1 }), 0, 0, .016, P, false); for (let i = 0; i < 6; i++) { const p = put(new THREE.PlaneGeometry(.78, .557), plain('#ffffff', { map: plan(i), roughness: .8 }), -.94 + (i % 3) * .93, .34 - (i > 2 ? .67 : 0), .02, P, false); p.rotation.z = Math.sin(i * 7) * .018; for (const s of [-1, 1]) put(new THREE.SphereGeometry(.008, 10, 8), plain(['#b8322a', '#2b5d8a'][i % 2], { roughness: .3 }), p.position.x + s * .37, p.position.y + .262, .026, P); } }
  // a white card model of a building on a low table
  { const T = new THREE.Group(); T.position.set(-3.55, 0, 4.4); room.add(T); rbox(1.1, .04, 1.5, .006, oak, 0, .82, 0, T); for (const a of [-1, 1]) for (const b of [-1, 1]) rbox(.05, .82, .05, .004, oak, a * .48, 0, b * .68, T); rbox(.9, .02, 1.2, .002, plain('#d9d4c8', { roughness: .9 }), 0, .86, 0, T); const card = plain('#f4f1ea', { roughness: .85 }); for (const [x, z, w, d, h] of [[-.2, -.3, .3, .5, .32], [.15, -.36, .28, .36, .2], [-.22, .28, .26, .42, .26], [.18, .2, .32, .5, .12], [.18, .32, .2, .2, .38]]) { box(w, h, d, card, x, .88, z, T); for (let f = 1; f * .06 < h; f++) box(w + .012, .005, d + .012, card, x, .88 + f * .06, z, T); } for (let i = 0; i < 9; i++) { const x = .4 - (i % 3) * .02, z = -.5 + i * .12; cyl(.002, .002, .06, card, x, .88, z, T, 5); put(new THREE.SphereGeometry(.026, 10, 8), card, x, .955, z, T); } }
  for (const [o, x, z] of [[{ h: 1.3, potR: .22, potH: .4, seed: 77 }, -3.9, .95], [{ h: .9, potR: .18, potH: .3, seed: 5 }, 6.9, 5.6]]) { const p = plant(o); p.g.position.set(x, 0, z); room.add(p.g); } { const p = plant({ h: .3, potR: .08, potH: .12, seed: 4 }); p.g.position.set(1.95, .76, 1.7); room.add(p.g); }
  const pic = picture({ w: 1.2, h: .8, y: 1.4, seed: 2 }); pic.g.position.set(1.7, 0, 6.13); pic.g.rotation.y = Math.PI; room.add(pic.g);
  const lamps = []; for (const [x, z] of [[1.4, 1.95], [-2.2, 2.4], [3.8, 3.7], [-.6, 4.7], [6.2, 2.6]]) { const m = model('light.pendant-industrial', { fit: [.42, null, null] }); if (m) { m.position.set(x, 1.98, z); room.add(m); } else turned([[.2, 0], [.05, .16], [0, .17]], frameM, x, 1.98, z, room); cyl(.003, .003, .9, frameM, x, 2.2, z, room, 6); put(new THREE.SphereGeometry(.045, 18, 12), plain('#fff3dc', { emissive: '#ffcf90', emissiveIntensity: 9 }), x, 2.03, z, room); lamps.push({ pos: [x, 1.95, z], color: [1, .82, .6], power: 7, r: .12, dir: [0, -1, 0], edge: -.1 }); }
  const beam = shaft(scene, [.5, 1.8, .1], 8.8, 2.3, hour.dir, 4.2, .008, hour.warm);

  // planter under the window: the first step up
  const pt = planter(1.4, .45); pt.position.set(1.4, 0, -.7); g.add(pt);
  world.add([.7, 0, -.93], [2.1, .45, -.47], 'planter');
  for (const x of [-9, 10]) { const t = tree(x + 50); t.position.set(x, 0, -4.6); g.add(t); world.add([x - .2, 0, -4.8], [x + .2, 3, -4.4], 'tree'); }
  for (const x of [-4, 13]) { const l = streetLamp(); l.position.set(x, 0, -4.9); g.add(l); }
  { const D = drawing('arret', 256, 256, (c) => { c.fillStyle = '#1b6f70'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#fff'; c.font = '700 150px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('38', 128, 140); c.font = '700 30px Arial'; c.fillText('BUS', 128, 40); }); cyl(.035, .035, 3, frameM, -9.6, 0, -4.95, g, 16); rbox(.076, .5, .5, .01, frameM, -9.6, 2.45, -4.95, g); for (const s of [-1, 1]) { const p = put(new THREE.PlaneGeometry(.46, .46), plain('#ffffff', { map: D, roughness: .3 }), -9.6 + s * .04, 2.7, -4.95, g, false); p.rotation.y = s * Math.PI / 2; } }
  { const R = rack(4); R.position.set(6.6, 0, -4.4); g.add(R); for (const [i, c] of [[0, '#2f5d50'], [2, '#8c3a2c']]) { const b = bicycle(c); b.position.set(6.75 + i * .9, 0, -4.4); b.rotation.set(-.06, 1.55, 0, 'YXZ'); g.add(b); world.add([6.65 + i * .9, 0, -5.28], [6.87 + i * .9, .9, -3.52], 'bicycle'); } const b = bin(); b.position.set(-2.6, 0, -4.9); g.add(b); const n = bench(); n.position.set(-13, 0, -4.4); g.add(n); }
  for (const x of [-26, -24, -22, 17, 19, 21, 23]) bollard(x, 0, -5.1, g); for (let x = -27; x < 28; x += 2.1) bollard(x, 0, -14.7, g); for (const x of [-12, 0, 11]) { const t = tree(x + 80); t.position.set(x, 0, -15.6); g.add(t); }

  // the bait: Théo's poster of Yorkshire, taped to the inside of the window
  { const p = dalesPicture(.92); p.position.set(-.25, 1.02, .088); p.rotation.y = Math.PI; g.add(p); }

  const sunlight = lights(scene, { hour, sunPos: hour.dir.map(v => v * 2), sunAt: [0, 0, 0], hemi: 2, shadowSize: 11, far: 110, mapSize: game.low ? 2048 : 4096 });

  const owner = new Human(PEOPLE.owner);
  owner.crouch = .45; owner.root.position.set(1.4, 0, 1.25); owner.yaw = 0; owner.faceTo = 0;
  const ines = new Human(PEOPLE.colleague); ines.crouch = .45; ines.root.position.set(-2.2, 0, 1.75); ines.yaw = 0; ines.faceTo = 0;
  scene.add(owner.root, ines.root);

  const level = {
    id: 'office', scene, world, blockers, camOpts: { floor: 0 },
    spawn: { x: -8.4, y: 0, z: -3.6, rot: 70 },
    objective: UI.objOffice, humans: [], people: [owner, ines], flags: {},
    light: { exposure: hour.exposure, adapt: hour.adapt, sun: hour.dir, sky: 2, lamps, box: [[-15, 0, -8.6], [12, 3.3, 6.2]], cell: .2, probes: [{ pos: [-7, 1.6, -3] }, { pos: [1.4, 1.5, -2.2] }, { pos: [8, 1.6, -3] }, { pos: [1.2, 1.7, 3], min: [-4.45, 0, .2], max: [7.35, 3.1, 6.15] }] },
  };
  level.spots = [{ pos: new THREE.Vector3(1.4, .62, -.12), r: .5, label: 'Knock for t\u2019English', once: true, used: false, when: () => !level.flags.knocked, fn: () => reunion() }];
  // knocking at the poster itself: he trots along the ledge to where the English must be sitting
  level.spots.push({ pos: new THREE.Vector3(-.25, .62, -.12), r: .7, label: 'Knock for t\u2019English', once: true, used: false, when: () => !level.flags.knocked, fn: () => reunion() });

  level.spots.push(...[['bakery', -11.8, -.5], ['bike', 7.2, -3.6], ['bstop', -9.2, -4.2]].map(([k, x, z]) => game.judgeSpot(k, x, z, .8)));

  function reunion() {
    const P = game.player;
    level.flags.knocked = true;
    if (Math.abs(P.pos.x - 1.4) > .55) { P.jumpTo(new THREE.Vector3(1.4, .62, -.13), () => reunion()); return; }
    P.locked = true; P.posed = true; P.yaw = 0; game.cat.setPose('meerkat', 5);
    game.say('tap'); game.sound('tap');
    game.cutscene([
      { t: .2, fn: () => game.camShot([3.2, 1.2, -2.8], [1.4, 1.0, .5]) },
      { t: 1.6, hush: true, fn: () => { owner.crouch = 0; owner.faceTo = Math.PI; game.camShot([2.95, 1.02, -.62], [1.3, 1.02, .55], { slide: [-.05, 0, 0] }); } },
      { t: 2.6, fn: () => { owner.lookAt = P.pos.clone(); game.cat.setPose('scorn', 5); } },
      { t: 3.0, fn: () => game.say('realise') },
      { t: 4.6, hush: true, fn: () => { owner.lookAt = null; owner.setPath([{ x: 3.6, z: 1.2 }, { x: 6.2, z: .6 }, { x: 6.2, z: -.6 }, { x: 2.42, z: -.62, face: 285 }]); owner.walk = 1.9; game.camShot([-.4, 1.0, -2.3], [2.4, .95, -.2]); } },
      { t: 8.8, fn: () => { owner.lookAt = P.pos.clone(); game.say('what'); game.sound('gasp'); game.camShot([-.55, 1.08, -.6], [1.95, .98, -.36]); } },
      { t: 10.4, fn: () => { ines.crouch = 0; ines.faceTo = Math.PI; ines.setPath([{ x: 3.8, z: 1.0 }, { x: 6.1, z: .3, face: 200 }]); } },
      { t: 11.4, hush: true, fn: () => { game.say('ines'); owner.reach = 1; owner.crouch = .25; } },
      { t: 12.6, fn: () => { owner.carry = true; owner.reach = 0; owner.crouch = 0; owner.lookAt = null; game.carry(owner); owner.faceTo = Math.PI * 1.12; } },
      { t: 13.6, hush: true, fn: () => { game.camShot([1.5, 1.38, -2.05], [2.32, 1.27, -.6], { slide: [.12, 0, 0] }); game.say('poster'); } },
      { t: 15.4, hush: true, fn: () => { game.say('home'); game.camShot([-8.2, 1.15, -3.2], [-3, 1.2, -2.4]); owner.faceTo = null; owner.walk = .95; owner.setPath([{ x: 1.4, z: -2.2 }, { x: -7, z: -2.5 }]); } },
      { t: 20.5, hush: true, fn: () => game.next('home', false, { scene: 'homecoming' }) },
    ]);
  }

  // The shower that wet the last street has just gone over; pigeons at the baker's door, a neighbour on his way. See js/life/
  const awn = [[-16.9, -7.1], [9.1, 18.9]].map(([a, b]) => [a, 2.79, -1.23, b]);
  const life = new Life(game, level, {
    weather: { light: sunlight, area: [-20, -18, 20, 6.4], after: true, drips: awn, roofs: [...awn.map(([a, , , b]) => [a, -1.25, b, .4]), [-4, 0, 5, 6]] },
    flock: { n: 13, homes: [[-6.6, -2.6, 1.0], [-5.2, -3.6, .8], [-1.4, -2.9, 1.0], [7.6, -2.6, 1.1]], perches: [-9.6, -8.4, -6.4, -5.9, -4.6, -2.9, -1.2, 1.1, 2.4, 3.0, 5.2, 7.1, 8.3, 10.6].map(x => [x, 8.545, -.38, Math.PI]) },
    crowd: (c) => { c.add({ who: 'postman', route: [[16, -2.3], [4, -2.0], [-5, -1.7], [-16, -1.6]], from: 1.5, walk: 1.25, says: 'postCat', does: 'nod' }); },
  });

  let t = 0; const lit = officeLive(game, level);   // the hotel sign
  level.update = (dt) => { t += dt; beam.tick(t); sunlight.follow(Math.max(-9, Math.min(4, game.player.pos.x + 1)), -.5); owner.update(dt); ines.update(dt); life.update(dt); lit(dt); };
  level.intro = [
    { t: 0, fn: () => { game.camShot([-7.5, .5, -2.6], [-8.4, .22, -3.6]); game.player.posed = true; game.cat.setPose('scorn', 20); } },
    { t: .4, fn: () => game.say('office1') },
    { t: 2.8, fn: () => { game.camShot([-2.3, .9, -3.6], [-.2, 1.5, .1], { slide: [.5, .1, .7] }); game.cat.setPose('question', 6); game.say('office2'); game.say('office3'); } },
    { t: 5.8, fn: () => { game.player.posed = false; game.endIntro(); } },
  ];
  level.autopilot = [
    { wait: .5 }, { go: [-3, -2.0] }, { go: [1.3, -1.2] },
    { jump: [1.35, .45, -.7] }, { wait: .4 }, { jump: [1.4, .62, -.13] }, { wait: .5 }, { act: true }, { wait: 30 },
  ];
  return level;
}
