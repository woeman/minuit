// The quay, one Sunday at sunrise: a café, a ginger cat in a picnic basket, and the coach to Liverpool.
// Pépin lets Cilla out, she keeps the driver busy, he opens the door. She gets away. He doesn't.
import * as THREE from 'three';
import { nightfall } from '../night.js';
import { World } from '../world.js';
import { Human, PEOPLE } from '../human.js';
import { addMime, unseen } from '../mime.js';
import { lights, facade, streetLamp, tree, kiosk, column, bench, planter, sky, marking, manhole, bin, bicycle, ripples, eiffel } from './common.js';
import { put, box, cyl, turned, sheet, fuse } from '../shapes.js';
import { bistroTable, bistroChair, drawing } from '../props.js';
import { surface, plain, metric } from '../assets.js';
import { suitcase } from '../rail.js';
import { coach, COACH, basket, bookbox, barrier, slate } from '../coach.js';
import { Cilla } from '../cilla.js';
import { Life } from '../life/index.js';
import { seeOff } from '../life/marcel.js';
import { UI } from '../lines.js';

export const MODELS = ['planter.box-long'];
const ROAD = -.06, WEST = -12, EAST = 15;                       // where he can go
const FRONT = -7, KERB = -1.6, QUAY = 4.2, WALL = 8, TOP = .92;  // the café fronts, the road's two edges, the river wall
const HOME = { x: -5.75, z: -5.55 };                             // the basket
const BUS = { x: 3, z: 2.72 }, DOOR = BUS.x + (COACH.door[0] + COACH.door[1]) / 2, SIDE = BUS.z + COACH.w / 2, KNOB = BUS.x + COACH.button[0];   // the coach, pointing along +x

// The sign on the barriers.
const rue = () => drawing('barree', 704, 320, (c) => { c.fillStyle = '#f3c02c'; c.fillRect(0, 0, 704, 320); c.strokeStyle = '#17181a'; c.lineWidth = 12; c.strokeRect(14, 14, 676, 292); c.fillStyle = '#17181a'; c.textAlign = 'center'; c.font = '700 84px Arial'; c.fillText('ROUTE BARRÉE', 352, 138, 640); c.font = '600 44px Arial'; c.fillText('Dimanche : quai aux piétons', 352, 236, 640); });

export function build(game) {
  const hour = nightfall('quai'), scene = new THREE.Scene(); scene.fog = new THREE.Fog(new THREE.Color(hour.fog[0]).multiplyScalar(hour.fog[1]), hour.fog[2], hour.fog[3]);
  const world = new World(), g = new THREE.Group(); world.floorY = ROAD; scene.add(g); sky(scene, hour);
  const blockers = [], block = (min, max) => { const s = max.map((v, i) => v - min[i]), m = new THREE.Mesh(new THREE.BoxGeometry(...s)); m.position.set(...min.map((v, i) => v + s[i] / 2)); m.updateMatrixWorld(true); blockers.push(m); return m; };
  const solid = (min, max, tag) => { world.add(min, max, tag); return block(min, max); };

  // ---------- ground, river wall and river ----------
  const paving = surface('paving'), granite = surface('stone', '#a3abb8', { rough: .9 }), stone = surface('ashlar', '#e6d8bd'), cap = surface('stone', '#ddd0b8'), LONG = 200, cast = plain('#3a3c3d', { roughness: .55, metalness: .5 });
  const flat = (w, d, m, x, y, z, parent = g) => { const q = new THREE.PlaneGeometry(w, d); q.rotateX(-Math.PI / 2); return put(metric(q, { ox: x, oz: z }), m, x, y, z, parent); };
  flat(LONG, KERB - FRONT + 1, paving, 0, 0, (KERB + FRONT - 1) / 2); flat(LONG, QUAY - KERB, surface('asphalt'), 0, ROAD, (KERB + QUAY) / 2); flat(LONG, WALL - QUAY, paving, 0, 0, (WALL + QUAY) / 2);
  world.add([WEST, ROAD - .1, FRONT], [EAST, 0, KERB], 'pavement'); world.add([WEST, ROAD - .1, QUAY], [EAST, 0, WALL], 'pavement');
  for (const z of [KERB, QUAY]) for (let x = -30; x < 34; x += 1.5) box(1.492, .1, .2, granite, x + .75, -.096, z, g);
  for (let x = -40; x < 60; x += 4) marking(2, .11, 'dash', (c, W, H) => c.fillRect(0, 0, W, H), x, ROAD + .004, .1, g); manhole(-7.4, ROAD + .005, 1.4, g); manhole(10.8, ROAD + .005, -.7, g);
  for (let i = 0; i < 9; i++) marking(.5, 3.4, 'zebra', (c, W, H) => c.fillRect(0, 0, W, H), -10.6 + i * .95, ROAD + .004, 1.2, g);
  for (const x of [-4, 6, 18]) { box(.7, .012, .34, cast, x, ROAD, KERB + .3, g); for (let i = 0; i < 8; i++) box(.03, .004, .28, plain('#0b0b0b'), x - .29 + i * .083, ROAD + .012, KERB + .3, g); }
  put(metric(new THREE.BoxGeometry(LONG, TOP - .1, .44)), stone, 0, (TOP - .1) / 2, WALL + .24, g); box(LONG, .13, .6, cap, 0, TOP - .13, WALL + .24, g); put(metric(new THREE.BoxGeometry(LONG, 5, .5)), stone, 0, -2.5, WALL + .3, g);
  world.add([WEST, 0, WALL], [EAST, TOP, WALL + .52], 'parapet'); world.add([WEST, TOP, WALL + .5], [EAST, 9, WALL + .7], 'facade');   // he may walk along the top; the river is another matter
  const rip = ripples(); if (rip) rip.repeat.set(90, 26);
  const water = put(new THREE.PlaneGeometry(1100, 122), plain('#35453a', { roughness: .1, metalness: 0, normalMap: rip, normalScale: new THREE.Vector2(.6, .6), envMapIntensity: 1.3 }), 0, -4.6, 69.5, g, false); water.rotation.x = -Math.PI / 2; water.userData.dynamic = true;

  // ---------- the café side ----------
  const seeds = [[-44, 24], [-33, 21], [-22, 22, 'Librairie du Pont'], [-11, 23], [0, 20, 'Café du Quai'], [11, 25], [22, 26, 'Fromagerie'], [33, 27], [44, 28], [55, 24]], fronts = seeds.map(([x, seed, name]) => { const f = facade(11, { seed, shop: name ? { name, color: name[0] === 'C' ? '#6a2424' : name[0] === 'L' ? '#23345e' : '#28503c', awning: name[0] === 'C' ? '#8f2f2a' : '#d8c9a3', lit: true } : null }); f.position.set(x, 0, FRONT); g.add(f); return f; });
  solid([WEST - 1, 0, FRONT - .6], [EAST + 1, 9, FRONT + .24], 'facade');
  let his = null; const tables = []; for (const [x, bare] of [[-3.6, 1], [-1.5, 0], [.6, 1], [2.7, 0]]) {
    const z = -4.55, t = bistroTable({ bare: !!bare }); t.g.position.set(x, 0, z); g.add(t.g); tables.push(x); if (x === .6) { t.g.userData.dynamic = true; his = t.g; }
    world.add([x - .32, .7, z - .32], [x + .32, .76, z + .32], 'table'); world.add([x - .08, 0, z - .08], [x + .08, .7, z + .08], 'table'); world.addHide([x - .5, 0, z - .5], [x + .5, .6, z + .5], 'terrace');
    for (const s of [-1, 1]) { const c = bistroChair(); c.g.position.set(x + s * .56, 0, z); c.g.rotation.y = -s * Math.PI / 2; g.add(c.g); world.add([x + s * .56 - .21, .45, z - .21], [x + s * .56 + .21, .49, z + .21], 'chair'); }
  }
  for (const [x, z] of [[-7.4, -3.4], [4.7, -3.6]]) { const p = planter(1.6, .5); p.position.set(x, 0, z); g.add(p); world.add([x - .8, 0, z - .25], [x + .8, .45, z + .25], 'planter'); }
  const menu = slate(); menu.position.set(3.95, 0, -5.6); menu.rotation.y = -.35; g.add(menu); world.add([3.65, 0, -5.85], [4.25, 1, -5.35], 'slate');
  const kio = kiosk(); kio.position.set(-10.2, 0, -2.75); g.add(kio); solid([-11.1, 0, -3.65], [-9.3, 3.2, -1.85], 'kiosk');
  const col = column(); col.position.set(8.2, 0, -2.9); g.add(col); solid([7.58, 0, -3.52], [8.82, 3.6, -2.28], 'column');
  for (const x of [-5.2, 5.9, 13]) { const t = tree(x + 41); t.position.set(x, 0, -2.45); g.add(t); world.add([x - .2, 0, -2.65], [x + .2, 3, -2.25], 'tree'); } { const b = bicycle('#7c2f2b'); b.position.set(10.8, 0, -6.35); b.rotation.set(-.06, .06, 0, 'YXZ'); g.add(b); world.add([10, 0, -6.6], [11.6, .9, -6.1], 'bicycle'); }

  // ---------- the river side ----------
  const planes = [-16, -5.8, 4.6, 16.5, 27, -27].map((x, i) => { const t = tree(i + 3); t.position.set(x, 0, 7.0); g.add(t); world.add([x - .2, 0, 6.8], [x + .2, 3, 7.2], 'tree'); return t; });
  const lamp = streetLamp(); for (const x of [-21, -8.6, 10.6, 22]) { const l = x === -21 ? lamp : lamp.clone(); l.position.set(x, 0, 7.45); g.add(l); if (x > WEST && x < EAST) world.add([x - .15, 0, 7.3], [x + .15, 3, 7.6], 'lamp'); }
  for (const [x, o, s] of [[-9.6, 1, 1], [-7.4, 1, 2], [-3.6, 0, 3], [-1.4, 1, 4], [.8, 0, 5], [12.4, 0, 6], [20, 0, 7], [22.2, 1, 8]]) { const b = bookbox(!!o, s); b.position.set(x, TOP, WALL + .3); g.add(b); if (x > WEST && x < EAST) world.add([x - .98, TOP, WALL - .1], [x + .98, TOP + (o ? 1.2 : .42), WALL + .7], 'wall'); }
  for (const x of [1.6, 8.6]) { const b = bench(); b.position.set(x, 0, 7.35); b.rotation.y = Math.PI; g.add(b); world.add([x - .9, .4, 7.05], [x + .9, .48, 7.65], 'bench'); world.addHide([x - .95, 0, 7.0], [x + .95, .42, 7.7], 'bench'); }
  for (const [x, z, r] of [[-3.9, 7.4, Math.PI], [6.8, -2.3, 0]]) { const b = bin(); b.position.set(x, 0, z); b.rotation.y = r; g.add(b); world.add([x - .2, 0, z - .22], [x + .2, 1.1, z + .22], 'bin'); }

  // no cars on the quay on a Sunday: barriers at both ends
  const gate = new THREE.Group(); gate.userData.dynamic = true; g.add(gate); { const b = barrier(), sign = (x, r) => { const T = put(new THREE.PlaneGeometry(1.1, .5), plain('#ffffff', { map: rue(), roughness: .4, side: THREE.DoubleSide }), x, .72, .1, null, false); T.rotation.y = r; return T; };
    for (const X of [WEST - .3, EAST + .3]) for (let z = FRONT + 1.4; z < WALL; z += 2.12) { const q = b.clone(); q.position.set(X, z > KERB && z < QUAY ? ROAD : 0, z); q.rotation.y = Math.PI / 2 + (Math.sin(z * 7) * .05); (X > 0 && z > KERB - 1 && z < QUAY + 1 ? gate : g).add(q); }
    const s = sign(EAST + .22, -Math.PI / 2); s.position.z = 1.0; gate.add(s); const w = sign(WEST - .22, Math.PI / 2); w.position.z = 1.0; g.add(w); }
  world.add([WEST - .5, ROAD, FRONT], [WEST, 9, WALL + 1], 'facade'); world.add([EAST, ROAD, FRONT], [EAST + .5, 9, WALL + 1], 'facade');

  // ---------- across the river ----------
  const far = new THREE.Group(); g.add(far); put(metric(new THREE.BoxGeometry(900, 5.6, 2)), stone, 0, -2.6, 131, far, false); flat(900, 40, paving, 0, .2, 151, far);
  const rows = [0, 1, 2, 3, 4, 5].map(() => { const r = new THREE.Group(); far.add(r); return r; });
  for (let i = 0; i < 30; i++) { const f = fronts[[0, 1, 3, 5, 7][(i * 3) % 5]].clone(); f.position.set(-160 + i * 11, .2, 150); f.rotation.y = Math.PI; f.scale.setScalar(1.05); for (const m of [...f.children]) if (m.material?.color?.getHex() < 0x202020) m.removeFromParent(); rows[i / 5 | 0].add(f); if (i % 2 || i % 3) { const t = planes[i % 4].clone(); t.position.set(-160 + i * 11, .2, 135 + (i % 3)); t.scale.setScalar(1.5); for (const m of [...t.children]) if (!m.castShadow && m.material.normalMap && !m.material.alphaTest) m.removeFromParent(); far.add(t); } }
  for (const r of rows) fuse(r); far.traverse(o => { o.castShadow = false; });
  const tower = eiffel(); tower.position.set(-105, 0, 300); tower.scale.setScalar(.72); g.add(tower);
  const bridge = new THREE.Group(); bridge.position.set(46, 0, 70); g.add(bridge);
  { const S = new THREE.Shape(); S.moveTo(-61, -5.5); S.lineTo(-61, 1.2); S.quadraticCurveTo(0, 4.2, 61, 1.2); S.lineTo(61, -5.5); for (let i = 2; i >= -2; i--) { const x = i * 24; S.lineTo(x + 10, -5.5); S.absellipse(x, -4.8, 10, 6.4 - Math.abs(i) * .5, 0, Math.PI, false); S.lineTo(x - 10, -5.5); } S.closePath();
    const e = new THREE.ExtrudeGeometry(S, { depth: 13, bevelEnabled: false, curveSegments: 24 }); e.rotateY(-Math.PI / 2); put(metric(e), stone, 6.5, 0, 0, bridge);
    for (const x of [-6.6, 6.6]) { sheet(40, 1, (u, v) => { const z = (u - .5) * 122; return [x, 1.2 + 1.5 * (1 - (z / 61) ** 2) + .2 + v * 1.05, z]; }, surface('stone', '#ddd0b8', { side: THREE.DoubleSide }), bridge, 122, 1); for (let i = -2; i < 2; i++) { const p = turned([[2.6, -5.6], [2.6, -2.5], [2.2, -1.6], [0, -1]], cap, x, 0, i * 24 + 12, bridge, 16); p.scale.z = .7; } } bridge.traverse(o => { o.castShadow = false; }); }

  // ---------- the coach, and the luggage still to go in it ----------
  const C = coach(); C.userData.bake = true; C.position.set(BUS.x, ROAD, BUS.z); C.rotation.y = Math.PI / 2; g.add(C); const B = COACH.len / 2;
  const hull = [world.add([BUS.x - B, .2, BUS.z - COACH.w / 2], [BUS.x + B, 3.6, SIDE], 'wall')], wall = block([BUS.x - B, .25, BUS.z - COACH.w / 2], [BUS.x + B, 3.6, SIDE]); world.addHide([BUS.x - B + .2, ROAD - .1, BUS.z - 1.1], [BUS.x + B - .2, .15, BUS.z + 1.1], 'under');
  for (const x of [BUS.x - 2.9, BUS.x + 3.45]) for (const s of [-1, 1]) hull.push(world.add([x - .5, ROAD, BUS.z + s * 1.1 - .16], [x + .5, 1, BUS.z + s * 1.1 + .16], 'wall'));
  const cases = [[5.55, 4.66, [.62, .3, .44, '#6d3a24', 'old']], [6.2, 4.62, [.58, .3, .42, '#24485a', 'old']], [6.18, 4.62, [.56, .28, .4, '#8a8d5a', 'old'], .3], [6.88, 4.6, [.62, .3, .44, '#4a2c1a', 'old']], [6.9, 4.6, [.6, .28, .42, '#7a2f3a', 'old'], .3], [6.86, 4.6, [.56, .28, .4, '#b0803a', 'old'], .58]];
  for (const [x, z, a, y = 0] of cases) { const s = suitcase(...a); s.position.set(x, y, z); s.rotation.y = (x * 37 % 1 - .5) * .16; g.add(s); } for (const [x, w, y] of [[5.55, .62, .3], [6.2, .58, .58], [6.88, .6, .86]]) world.add([x - w / 2, 0, 4.4], [x + w / 2, y, 4.84], 'luggage'); block([5.3, 0, 4.4], [7.1, .5, 4.84]);

  const sunlight = lights(scene, { hour, sunPos: hour.dir.map(v => v * 4), sunAt: [0, 0, 0], hemi: 1.8, shadowSize: 11, far: 90, mapSize: game.low ? 2048 : 4096 });

  // ---------- people ----------
  const person = (p, x, z, face, o = {}) => { const h = new Human(p); h.root.position.set(x, 0, z); h.yaw = h.faceTo = face * Math.PI / 180; Object.assign(h, o); scene.add(h.root); return h; };
  const waitress = person(PEOPLE.waitress, HOME.x + .55, -5.2, -120, { range: 5, walk: 1.15, caughtLine: 'caughtW' }), driver = person(PEOPLE.coachman, DOOR + .8, 5.0, -90, { range: 4.4, scanAmp: .5, scanRate: .6, walk: 1.2, caughtLine: 'caughtD' });
  const student = person(PEOPLE.student, 2.7 + .56, -4.55, -90, { seat: .49, crouch: .5, blind: true }), owner = person(PEOPLE.owner, DOOR, 7.2, 180, { blind: true }); owner.root.visible = false; student.head.rotation.x = .5;

  const level = {
    id: 'quai', scene, world, blockers, camOpts: { floor: 0 },
    spawn: { x: -8.7, y: 0, z: -4.9, rot: 90 },
    objective: UI.objQuai, humans: [waitress, driver], people: [waitress, driver, student, owner], owner, flags: {}, coach: C,
    bus: { phase: 'wait', v: 0, x: BUS.x, z: BUS.z },   // what the engine you hear follows
    light: { exposure: hour.exposure, adapt: hour.adapt, sun: hour.dir, sky: 1.9, box: [[WEST - 2, ROAD, FRONT - .3], [EAST + 3, 5.6, WALL + 1.2]], cell: .3, probes: [{ pos: [-5, 1.6, -4.4] }, { pos: [2, 1.6, -3.4] }, { pos: [4.6, 1.5, 5.8] }, { pos: [-7, 1.7, 3] }] },
  };
  addMime(game, level, 'mimette', { range: 5, roam: [-5.2, -3.7, 5.6, -1.2], beats: [{ x: .2, z: -3.2, face: 90, act: 'wall', secs: 8, look: -90 }, { x: 3.2, z: -2.2, face: 0, act: 'brolly', secs: 8, look: 250 }] });
  const kitty = level.cilla = new Cilla(game, level, [HOME.x, HOME.z + .06, 20]);
  const nest = basket(); nest.userData.bake = true; nest.position.set(HOME.x, 0, HOME.z); nest.rotation.y = 20 * Math.PI / 180; g.add(nest); world.add([HOME.x - .29, 0, HOME.z - .31], [HOME.x + .29, .44, HOME.z + .3], 'basket');
  const life = new Life(game, level, { flock: { n: 9, homes: [[-1.4, -2.9, 1.1], [-8.2, 5.8, 1.0], [10.6, 5.4, .8]], perches: [-5.4, 3.4, 5.2, 14.2].map(x => [x, TOP, WALL + .2, Math.PI]) },
    // Marcel has a second terrace, and a second chance at you
    marcel: { seat: [1.5, -3.85, -60], off: [[2.05, -3.5], [2.1, -3.95]], way: [-1.2, -3.8, 1.4, -2.7], near: (p) => p.z < -1.6, says: ['quaiMarcel1', 'quaiMarcel2'], mine: 'marcel2', ring: [-2.4, -4.05, 1.8, -2.55], table: { g: his, x: .6, z: -4.55, y: .757 }, view: 1, plan: ['slap', 'table'], title: 'By the river', lift: .06 } });
  // Cilla wouldn't miss it: from her basket, or from a seat at the end.
  life.marcel.onDuel = (e) => {
    const say = (k) => game.say(k, { quiet: e === 'hit' }), out = kitty.state !== 'caged';
    if (e === 'start') { heckled = 0; if (out) { kitty.busy = true; kitty.go([[-2.85, -3.4]], 2.2, () => { kitty.yaw = Math.PI / 2; kitty.act('sit', 5); }); } game.anim((() => { let t = 0; return dt => { t += dt; if (!life.marcel.duel.on) return false; if (t > 4 && !game.talking) { say('ringside1'); return false; } return true; }; })()); }
    else if (e === 'hit') { if (++heckled === 4) say('ringside2'); else if (heckled === 6) say('ringside3'); }
    else { say(e === 'won' ? 'ringside4' : 'ringside5'); if (out) { kitty.busy = false; kitty.follow(); } }
  };

  let heckled = 0;
  // ---------- the waitress goes to and fro; the driver minds his door ----------
  const F = level.flags, atNest = () => { const L = level.freed; if (F.ending || game.mode !== 'play') return; if (!L) game.say('waitGo', { quiet: true }); else if (!F.missed) { F.missed = true; game.say('waitGone', { quiet: true }); } };
  const rounds = [{ x: HOME.x + .62, z: -5.05, face: -125, wait: 5.5, fn: atNest }, { x: HOME.x + 1.2, z: -5.75 }, { x: 1.9, z: -5.75 }, { x: 2.55, z: -5.45, face: 12, wait: 9.5, fn: () => { if (!F.ending) game.say('waitCoffee', { quiet: true }); } }, { x: 1.6, z: -5.8 }, { x: HOME.x + 1.2, z: -5.75 }];
  const POST = { x: DOOR + .85, z: 5.0 };
  const reset = () => {
    level.freed = false; F.missed = F.near = F.met = false; F.kick = 0; nest.userData.door(0); kitty.reset(); life.marcel.reset();
    waitress.root.position.set(HOME.x + .62, 0, -5.05); waitress.yaw = -125 * Math.PI / 180; waitress.setPath(rounds, true); driver.root.position.set(POST.x, 0, POST.z); driver.yaw = driver.faceTo = -Math.PI / 2; driver.setPath([]); driver.crouch = driver.reach = 0; driver.lookAt = null; driver.keepLook = false; knock.used = true; latch.used = false; press.used = false; seen = {};
  };

  // Let her out.
  const undo = () => {
    const P = game.player; P.locked = P.posed = true; P.yaw = Math.atan2(HOME.x - P.pos.x, HOME.z - P.pos.z); game.cat.setPose('question', 5); game.sound('latch');
    let k = 0; game.anim(dt => { k = Math.min(1, k + dt * 1.6); nest.userData.door(k); return k < 1; });
    game.anim((() => { let t = 0; return dt => { t += dt; if (t < .55) return true; kitty.go([[HOME.x + .2, HOME.z + .62], [HOME.x + .34, HOME.z + 1.15]], .9, () => { kitty.act('stretch', 4); let s = 0; game.anim(dt => { if (kitty.state !== 'act') return false; if ((s += dt) < 1.6) return true; kitty.follow(); return false; }); }); P.locked = P.posed = false; return false; }; })());
    level.freed = true; F.missed = false; game.sound('meow'); game.lineQ = []; game.chat(['free1', 'free2', 'free3', 'free4']); game.objective(UI.objQuai2);
  };
  const latch = { key: 'latch', pos: new THREE.Vector3(HOME.x + .2, 0, HOME.z + .62), r: .62, label: 'Undo the latch', once: true, used: false, fn: undo };

  // She makes a show of herself at the front of the coach, and the driver can't resist.
  const SHOW = [11.5, 5.9], SPELL = 17;
  const kick = () => { F.kick = .001; knock.used = true; game.lineQ = []; game.say('kick', { now: true }); game.sound('yowl'); kitty.busy = true; kitty.go([[Math.max(kitty.p.x, 3), 6.35], [7.6, 6.45], SHOW], 2.4, () => { kitty.yaw = -2.2; kitty.act('roll', 5); }); game.objective(UI.objQuai3); };
  const knock = { key: 'kick', pos: new THREE.Vector3(0, 0, 99), r: 1.7, label: 'Tell her to kick off', once: true, used: true, fn: kick };
  const show = (dt) => {
    const was = F.kick, t = F.kick += dt, hit = (at) => was < at && t >= at;
    if (hit(1.4)) { driver.blind = driver.keepLook = true; driver.lookAt = new THREE.Vector3(SHOW[0], .2, SHOW[1]); driver.setPath([{ x: SHOW[0] - .72, z: SHOW[1] - .3, face: 68 }]); }
    if (hit(3.6)) game.say('fuss'); if (t > 3.6 && t < SPELL && !driver.path.length) { driver.crouch = .25; driver.reach = 1; } if (hit(11)) game.say('fuss2', { quiet: true }); if (hit(8) || hit(13)) game.sound('purr');
    if (hit(SPELL)) { driver.crouch = driver.reach = 0; driver.lookAt = null; driver.keepLook = false; driver.setPath([{ x: POST.x, z: POST.z, face: -90 }]); game.say('fussEnd', { quiet: true }); }
    if (hit(SPELL + 1)) { kitty.go([[10.4, 6.6], [6.4, 6.5], [3.4, 6.2]], 2, () => { kitty.follow(); kitty.busy = false; F.kick = 0; }); } if (hit(SPELL + 2)) driver.blind = false;
  };

  // ---------- the ending ----------
  const finale = () => {
    const P = game.player, X = DOOR, floor = ROAD + .92; F.ending = true; game.input.enabled = false; for (const h of level.humans) h.blind = true; game.objective(null); kitty.busy = true; knock.used = true;
    let k = 0, want = 0, v = 0, off = false; const shut = () => { want = 0; };
    game.anim(dt => { k += Math.sign(want - k) * Math.min(Math.abs(want - k), dt * .85); C.userData.door(k); if (off) { v = Math.min(9, v + dt * 1.5); C.position.x += v * dt; C.userData.roll(v * dt); Object.assign(level.bus, { phase: 'leave', v, x: C.position.x }); } return !F.done; });
    const cam = (a, b, s = [.04, 0, 0]) => game.camShot(a, b, { slide: s });
    P.locked = P.posed = true;
    game.cutscene([
      { t: 0, fn: () => { P.place(KNOB - .1, .86, 4.6, 180); P.locked = P.posed = true; game.cat.setPose('question', 5); cam([KNOB - 1.0, 1.34, 5.75], [KNOB + .1, 1.08, 4.2]); game.say('button', { now: true }); } },
      { t: 1.4, hush: true, fn: () => { want = 1; game.sound('doors'); cam([X - 1.5, .95, 6.9], [X, 1.1, 4.1], [.1, 0, -.05]); driver.crouch = driver.reach = 0; driver.lookAt = null; driver.keepLook = false; driver.setPath([]); driver.root.position.set(SHOW[0] + .9, 0, SHOW[1] - .5); driver.yaw = driver.faceTo = 1.9; } },
      { t: 2.6, fn: () => { P.locked = false; P.posed = false; P.place(P.pos.x, P.pos.y, P.pos.z, 90); P.jumpTo(new THREE.Vector3(X - .05, 0, 5.75), () => { P.place(X - .05, 0, 5.75, 180); P.locked = P.posed = true; game.cat.setPose('stand', 6); });
        kitty.place(X + 2.2, 0, 5.9, -90); kitty.go([[X + .5, 5.0], [X, 4.45], [X, 3.98, ROAD + .4], [X, 3.62, ROAD + .68], [X, 3.3, floor]], 1.7, () => { kitty.place(X, floor, 3.3, 0); kitty.act('sit', 5); }); game.say('fin1'); } },
      { t: 6.0, hush: true, fn: () => { P.arc = null; P.place(X - .05, 0, 5.75, 180); P.locked = P.posed = true; kitty.place(X, floor, 3.3, 0); kitty.act('sit', 6); game.cat.setPose('tilt', 4); cam([X + .62, .62, 6.75], [X - .02, .72, 3.6], [-.03, 0, -.05]); game.say('fin2'); } },
      { t: 7.0, hush: true, fn: () => { cam([X + .28, 1.06, 4.42], [X, 1.12, 3.3], [-.02, 0, 0]); game.say('fin3'); } },
      { t: 8.0, hush: true, fn: () => { game.cat.setPose('scorn', 4); cam([X - .45, .42, 4.75], [X - .04, .22, 5.8], [.02, 0, 0]); game.say('fin4'); } },
      { t: 9.0, hush: true, fn: () => { kitty.act('meow', 7); game.sound('yowl'); cam([X + .3, 1.02, 4.35], [X, 1.12, 3.3], [-.03, 0, 0]); game.say('fin5'); } },
      { t: 10.0, hush: true, fn: () => { kitty.act('sit', 5); game.cat.setPose('stand', 4); cam([X + 1.7, .3, 5.95], [X - .05, .24, 6.05], [-.02, 0, .03]); game.say('fin6'); let z = 5.75; game.anim(dt => { if (F.shoe) return false; z = Math.min(6.62, z + dt * .3); P.place(X - .05, 0, z, 180); return z < 6.62; });
        owner.root.position.set(X - .05, 0, 7.02); owner.yaw = owner.faceTo = Math.PI; owner.first = true; } },
      { t: 13.2, hush: true, fn: () => { F.shoe = true; P.place(X - .05, 0, 6.66, 180); game.cat.setPose('statue', 9); owner.root.visible = true; owner.lookAt = new THREE.Vector3(X, .2, 6.6); cam([X + 1.05, .2, 6.35], [X - .05, .17, 6.82], [0, 0, 0]); game.sound('thud'); game.say('fin7'); } },
      { t: 15.0, hush: true, fn: () => { owner.crouch = .25; owner.reach = .8; cam([X + .85, .36, 5.2], [X - .06, .86, 7.0], [-.02, .02, 0]); game.say('finT1'); } },
      { t: 16.6, fn: () => { owner.crouch = owner.reach = 0; owner.lookAt = null; owner.carry = true; game.carry(owner); owner.root.position.set(X - .05, 0, 6.95); owner.faceTo = Math.PI; owner.first = true; cam([X + .95, 1.5, 5.35], [X - .05, 1.22, 6.95], [-.03, 0, .02]); } },
      { t: 18.6, hush: true, fn: () => { driver.root.position.set(X + .55, 0, 4.75); driver.yaw = driver.faceTo = -.35; driver.first = true; cam([X - 1.6, 1.35, 7.5], [X + .4, 1.2, 4.4], [.06, 0, 0]); game.say('finT2'); } },
      { t: 21.2, hush: true, fn: () => { shut(); game.sound('doors'); driver.root.visible = false; gate.visible = false; kitty.sit = true; C.add(kitty.cat.root); kitty.place(...COACH.back, 180); kitty.act('meow', 6); cam([X - 1.9, 1.5, 7.35], [X + .6, 1.4, 4.0], [.1, 0, 0]); owner.faceTo = Math.PI / 2 + .15; } },
      { t: 23.0, fn: () => { off = true; C.position.x = Math.max(C.position.x, X + 5.2 - .8); v = Math.max(v, 1.4); game.rig.fixed = () => { game.camera.position.set(C.position.x - B - 1.25, 1.98, BUS.z - .16); game.camera.lookAt(C.position.x - B + .4, 2.1, BUS.z - .4); }; game.say('bye1'); game.sound('yowl'); } },
      { t: 25.6, hush: true, fn: () => { kitty.act('sit', 3); C.position.x = Math.max(C.position.x, X + 14); cam([X - 1.35, 1.72, 7.35], [X + 7, 1.5, 3.6], [.05, 0, 0]); game.say('bye2'); } },
      { t: 28.0, hush: true, fn: () => { cam([X + 1.25, 1.42, 6.45], [X + .1, 1.36, 6.98], [-.03, 0, 0]); game.say('finT3'); } },
      { t: 31.0, hush: true, fn: () => { F.done = true; game.next('home', false, { scene: 'homecoming' }); } },
    ]);
  };
  level.finale = finale;
  const press = { key: 'button', pos: new THREE.Vector3(KNOB - .1, .86, 4.6), r: .55, label: 'Press the green button', once: true, used: false, fn: finale };

  // ---------- every frame ----------
  let t = 0, seen = {}; const once = (k, when, fn) => { if (!seen[k] && when) { seen[k] = true; fn(); } };
  level.update = (dt) => {
    t += dt; const P = game.player, p = P.pos; sunlight.follow(Math.max(-9, Math.min(11, p.x)), Math.max(-3, Math.min(4, p.z)));
    if (rip) rip.offset.x = t * .004; for (const h of level.people) h.update(dt); kitty.update(dt); life.update(dt);
    if (game.mode !== 'play' || F.ending) return;
    if (!level.freed) {
      const d = Math.hypot(p.x - HOME.x, p.z - HOME.z); once('stuck', t > 40 && d > 1.5, () => game.say('stuck', { quiet: true })); latch.used = Math.hypot(waitress.root.position.x - HOME.x, waitress.root.position.z - HOME.z) < 1.4;
    } else {
      once('near', p.z > QUAY && p.x > -3 && !kitty.busy, () => { game.chat(['atCoach1', 'atCoach2', 'atCoach3', 'atCoach4']); kitty.hush = 20; });
      knock.used = !(kitty.out && !F.kick && p.z > QUAY - .2 && p.x > -3.4 && p.x < 5.3 && kitty.d < 1.7); knock.pos.copy(kitty.p).setY(p.y);
    }
    if (F.kick) show(dt);
  };

  level.intro = [
    { t: 0, fn: () => { game.player.posed = true; game.cat.setPose('meerkat', 5); game.camShot([-7.4, 1.35, -1.0], [9, 1.9, 4.4], { slide: [.25, .02, .1] }); } },
    { t: .8, fn: () => game.say('quai1') },
    { t: 3.0, hush: true, fn: () => { game.camShot([12.6, 1.15, 5.6], [8.6, 1.75, 2.9], { slide: [.12, .03, .05] }); game.say('quai2'); } },
    { t: 5.0, hush: true, fn: () => { game.cat.setPose('tilt', 5); game.camShot([-7.95, .34, -4.25], [-8.65, .23, -4.9], { slide: [.02, 0, 0] }); game.chat(['hey1', 'hey2']); } },
    { t: 7.0, hush: true, fn: () => { game.camShot([HOME.x + .5, .27, HOME.z + .98], [HOME.x + .08, .19, HOME.z + .2], { slide: [-.05, 0, -.03] }); game.chat(['hey3', 'hey4', 'hey5']); } },
    { t: 9.0, hush: true, fn: () => { waitress.first = true; game.camShot([-7.6, .75, -3.2], [-4.6, .95, -5.4], { slide: [.05, 0, 0] }); } },
    { t: 11.0, fn: () => { game.player.posed = false; reset(); game.endIntro(); } },
  ];
  level.returned = { from: [-11.2, -4.6], line: 'backQuai', cam: [-7.3, 1.15, -3.0] };
  level.afterReturn = () => { reset(); game.say('heyAgain'); };
  level.spots = [latch, knock, press, ...[['tour', -5.0, 7.2], ['bouquin', -7.4, 7.3], ['soupe', 3.8, -4.95], ['seine', 2.9, 7.45]].map(([k, x, z]) => game.judgeSpot(k, x, z, .75)), ...(level.spots || [])];
  reset();

  // Watch-me-play: wait for the waitress to turn her back, let Cilla out, round the back of the coach, and up the suitcases.
  const busy = () => waitress.pi >= 3 && waitress.pi < 5 && waitress.root.position.x > .5;
  level.autopilot = [
    { go: [-8.2, -4.3] }, { go: [-7.6, -3.9], sneak: true }, { until: busy, sneak: true }, { go: [-6.2, -4.4] }, { go: [HOME.x + .2, HOME.z + .72], r: .18 }, { act: true }, { wait: 2.6 },
    { go: [-6.6, -4.2] }, { go: [-4.4, -3.3] }, { go: [-1.1, -3.1] }, ...seeOff(life.marcel), { go: [-4.4, -2.9] }, { go: [-6.4, -2.2] }, { go: [-5.4, .8] }, { go: [-5.0, 4.6] }, { go: [-5.0, 6.7] }, { act: true }, { wait: 3 }, { go: [-1.4, 6.3] }, { until: g => !g.talking && kitty.d < 1.5 },
    { go: [1.4, 5.9] }, { until: () => !knock.used }, { act: true }, { until: () => F.kick > 5 && driver.crouch }, { go: [4.9, 5.3] }, { go: [5.5, 5.25] }, { jump: [5.55, .3, 4.62] }, { wait: .25 }, { jump: [6.2, .58, 4.62] }, { wait: .25 }, { jump: [6.86, .86, 4.6] }, { wait: .5 }, { act: true }, { wait: 60 },
  ];
  return level;
}
