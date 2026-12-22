// Level 3: the street. Slip past the people waiting at the stop and board the 38 by its middle door.
import * as THREE from 'three';
import { World } from '../world.js';
import { Human, PEOPLE } from '../human.js';
import { lights, facade, streetLamp, tree, kiosk, column, bench, planter, scooter, bus, sky, sign } from './common.js';
import { box, rbox, cyl, bistroTable, bistroChair } from '../props.js';
import { std, pavementTex, asphaltTex, tex } from '../materials.js';
import { UI } from '../lines.js';

export function build(game) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#dfe3e2', 25, 75);
  const world = new World(); world.floorY = -.12;
  const g = new THREE.Group(); scene.add(g);
  const blockers = [];
  sky(scene, '#7fb0db', '#f1e5cf');

  // pavement, kerb, road, and the far pavement
  const pave = new THREE.Mesh(new THREE.BoxGeometry(60, .12, 4.4), std('#a39d94', { map: tex(pavementTex(), 30, 2.2) }));
  pave.position.set(4, -.06, -1.9); pave.receiveShadow = true; g.add(pave);
  world.add([-26, -.12, -4.1], [34, 0, .3], 'pavement');
  const kerb = new THREE.Mesh(new THREE.BoxGeometry(60, .14, .16), std('#cfc8bb')); kerb.position.set(4, -.07, -4.1); g.add(kerb);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(60, 9), std('#3d3c3b', { map: tex(asphaltTex(), 20, 3), roughness: .9 }));
  road.rotation.x = -Math.PI / 2; road.position.set(4, -.12, -8.6); road.receiveShadow = true; g.add(road);
  for (let x = -24; x < 34; x += 4) { const l = new THREE.Mesh(new THREE.PlaneGeometry(2, .12), std('#e9e6dc')); l.rotation.x = -Math.PI / 2; l.position.set(x, -.115, -8.6); g.add(l); }
  const far = new THREE.Mesh(new THREE.BoxGeometry(60, .12, 4), std('#a39d94', { map: tex(pavementTex(), 30, 2) })); far.position.set(4, -.06, -15.1); g.add(far);
  // bus lane marking
  const bl = new THREE.Mesh(new THREE.PlaneGeometry(6, .9), std('#e9e6dc')); bl.rotation.x = -Math.PI / 2; bl.position.set(8.4, -.115, -6.2); g.add(bl);

  // Pépin's building behind him, and neighbours; the far side of the street.
  const fronts = [
    [-14, 9, { seed: 1, shop: { name: 'Pharmacie', color: '#2f6a4a', awning: '#2f6a4a', lit: true } }],
    [-4.5, 10, { seed: 2 }],
    [5.5, 10, { seed: 4, shop: { name: 'Café du Coin', color: '#7a2a2a', awning: '#b23a32', lit: true } }],
    [15.5, 10, { seed: 6, shop: { name: 'Librairie Vasseur', color: '#23345e', awning: '#d8c9a3', lit: true } }],
    [25.5, 10, { seed: 7 }],
  ];
  for (const [x, w, o] of fronts) { const f = facade(w, o); f.position.set(x, 0, .6); f.rotation.y = Math.PI; g.add(f); }
  // Pépin's own door, open behind him
  const door = new THREE.Group(); door.position.set(-4.5, 0, .32); g.add(door);
  box(2.4, 3.6, .1, std('#3d4a3c'), 0, 0, .05, door);
  box(1.1, 3.38, .1, std('#3d4a3c'), -.3, 0, -.4, door).rotation.y = 1.2;
  world.add([-26, 0, .3], [34, 6, .9], 'facade');
  // a chalk cat, almost washed off the pavement by his door
  const chalk = new THREE.Mesh(new THREE.CircleGeometry(.09, 10), std('#d8d2c4', { transparent: true, opacity: .35, roughness: 1 }));
  chalk.rotation.x = -Math.PI / 2; chalk.position.set(-4.15, .005, -.15); g.add(chalk);
  const chalk2 = new THREE.Mesh(new THREE.CircleGeometry(.05, 8), std('#d8d2c4', { transparent: true, opacity: .28, roughness: 1 }));
  chalk2.rotation.x = -Math.PI / 2; chalk2.position.set(-4.05, .005, -.05); g.add(chalk2);
  for (const [x, w, o] of [[-10, 10, { seed: 8 }], [0, 10, { seed: 9, shop: { name: 'Fleuriste', color: '#3f5f3f', awning: '#d48a9a' } }], [10, 10, { seed: 10 }], [20, 10, { seed: 11 }]]) {
    const f = facade(w, o); f.position.set(x, 0, -17.2); g.add(f);
  }

  // Street furniture: a café terrace, a kiosk, an advertising column, trees, lamps, a scooter.
  const terr = [];
  for (const [x, z] of [[-1.6, -1.2], [.4, -1.2]]) {
    const t = bistroTable(); t.g.position.set(x, 0, z); g.add(t.g);
    world.add([x - .32, .7, z - .32], [x + .32, .76, z + .32], 'table'); world.add([x - .08, 0, z - .08], [x + .08, .7, z + .08], 'table');
    world.addHide([x - .45, 0, z - .45], [x + .45, .6, z + .45], 'terrace');
    for (const s of [-1, 1]) { const c = bistroChair(); c.g.position.set(x + s * .55, 0, z); c.g.rotation.y = -s * Math.PI / 2; g.add(c.g); world.add([x + s * .55 - .21, .45, z - .21], [x + s * .55 + .21, .49, z + .21], 'chair'); }
    terr.push(t);
  }
  const k = kiosk(); k.position.set(3.4, 0, -2.4); g.add(k);
  const kioskBox = world.add([2.5, 0, -3.3], [4.3, 3.2, -1.5], 'kiosk');
  // Sight uses the round body, so the square corner no longer hides the front and the sides.
  kioskBox.cyl = { x: 3.4, z: -2.4, r: .98, y0: 0, y1: 3.2 };
  const col = column(); col.position.set(6.3, 0, -2.6); g.add(col);
  world.add([5.68, 0, -3.22], [6.92, 3.6, -1.98], 'column');
  for (const x of [-8, 14, 22]) { const t = tree(x + 30); t.position.set(x, 0, -3.3); g.add(t); world.add([x - .2, 0, -3.5], [x + .2, 3, -3.1], 'tree'); }
  for (const x of [-11, 1, 17]) { const l = streetLamp(); l.position.set(x, 0, -3.7); g.add(l); world.add([x - .15, 0, -3.85], [x + .15, 3, -3.55], 'lamp'); }
  const sc = scooter(); sc.position.set(-6.5, 0, -3.3); sc.rotation.y = 1.3; g.add(sc);
  world.add([-7.1, 0, -3.65], [-5.9, .9, -2.95], 'scooter'); world.addHide([-7.1, 0, -3.65], [-5.9, .5, -2.95], 'scooter');
  const pl = planter(1.6, .5); pl.position.set(12.4, 0, -.4); g.add(pl); world.add([11.6, 0, -.65], [13.2, .45, -.15], 'planter');

  // The bus shelter.
  const sh = new THREE.Group(); sh.position.set(9.4, 0, -3.3); g.add(sh);
  const frameM = std('#3a4240', { metalness: .5, roughness: .4 });
  for (const x of [-1.5, 1.5]) for (const z of [-.5, .6]) cyl(.04, .04, 2.5, frameM, x, 0, z, sh, 8);
  box(3.2, .08, 1.4, frameM, 0, 2.5, .05, sh);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(3, 2), new THREE.MeshPhysicalMaterial({ color: '#d8e6ea', transparent: true, opacity: .18, roughness: .05 })); gl.position.set(0, 1.2, .6); g.add(gl); sh.add(gl);
  const ad = sign('Minuit, Paris', { w: 1.1, h: 1.6, bg: '#1d2340', fg: '#f1d38a', size: .14, glow: .4 }); ad.position.set(1.52, 1.2, .05); ad.rotation.y = -Math.PI / 2; sh.add(ad);
  const bn = bench(); bn.scale.set(.8, 1, .8); bn.position.set(-.3, 0, .35); bn.rotation.y = Math.PI; sh.add(bn);
  const stopSign = sign('38', { w: .5, h: .5, bg: '#1f7a7a', fg: '#ffffff', size: .6 }); stopSign.position.set(-1.5, 2.9, -.5); sh.add(stopSign);
  world.add([7.85, 0, -2.75], [11, 2.5, -2.65], 'glass'); // glass back: blocks walking, not a look
  world.addHide([8.4, 0, -3.15], [10, .45, -2.8], 'shelter-bench');

  const { sun } = lights(scene, { sunPos: [-6, 12, 4], sunAt: [4, 0, -3], sunI: 3.0, hemi: .8, sky: '#dfe9f2', ground: '#6a5a4a', shadowSize: 14, mapSize: game.low ? 1024 : 2048 });
  sun.shadow.camera.far = 60;

  // People at the stop.
  const commuter = new Human(PEOPLE.commuter); commuter.role = 'commuter'; commuter.root.position.set(9.8, 0, -3.0); commuter.yaw = -Math.PI / 2 - .3; commuter.faceTo = commuter.yaw; commuter.scanAmp = .9; commuter.scanRate = .35; commuter.range = 6;
  const student = new Human(PEOPLE.student); student.role = 'student'; student.root.position.set(11.1, 0, -2.4); student.yaw = -Math.PI / 2 + .4; student.faceTo = student.yaw; student.range = 5;
  student.head.rotation.x = .5;
  const waiter = new Human({ ...PEOPLE.resident, name: 'Le serveur', coat: '#2a2a2a', apron: '#f2efe8', hat: null }); waiter.role = 'waiter';
  waiter.root.position.set(-.6, 0, -.2); waiter.yaw = Math.PI; waiter.faceTo = Math.PI; waiter.range = 2.6; waiter.fov = 110 * Math.PI / 180;
  waiter.blind = true;
  const seller = new Human({ ...PEOPLE.concierge, name: 'La marchande', coat: '#2d4a3a', glasses: false }); seller.role = 'kiosk';
  seller.root.position.set(4.55, 0, -1.7); seller.yaw = -Math.PI / 2; seller.faceTo = seller.yaw; seller.range = 3.4; seller.fov = 70 * Math.PI / 180;
  seller.blind = true;
  for (const h of [commuter, student, waiter, seller]) scene.add(h.root);
  // the bus and its driver
  const B = bus(); B.rotation.y = Math.PI / 2; B.position.set(-40, -.12, -5.55); g.add(B);
  const driver = new Human(PEOPLE.driver); driver.role = 'driver'; driver.crouch = .5; driver.root.position.set(4.2, .35, -.6); B.add(driver.root);
  const busFloor = world.add([0, -.12, -6.8], [0, .23, -4.3], 'bus'); busFloor.on = false;

  const STOP = 8.6, MID = STOP - .4;
  const state = { phase: 'wait', t: 0, x: -40, v: 0, doors: 0, buses: 0 };
  const level = {
    id: 'street', scene, world, blockers, camOpts: { floor: -.12 },
    spawn: { x: -4.5, y: 0, z: -.5, rot: 180 },
    objective: UI.objStreet, folk: [commuter, student, waiter, seller, driver], humans: [commuter, student, waiter, seller], flags: {}, bus: state,
  };
  const spots = [];
  const spot = (x, z, r, label, fn) => spots.push({ pos: new THREE.Vector3(x, 0, z), r, label, fn, once: true, used: false });
  spot(2.55, -1.2, .5, 'Regarder le kiosque', () => { game.say('doKiosk'); game.posePlay('sit', 2.3); });
  spot(6.3, -1.55, .5, 'Faire ses griffes', () => { game.say('doCol'); game.posePlay('stretch', 2); game.sound('scratch'); });
  spot(-2.2, -1.2, .45, 'S\u2019asseoir', () => { game.say('doCafe'); game.posePlay('sit', 2.4); });
  spot(-6.5, -2.55, .5, 'Sentir le scooter', () => { game.say('doScoot'); game.posePlay('tilt', 2.2); });
  spot(-8, -2.55, .5, 'Guetter les pigeons', () => { game.say('doTreeS'); game.posePlay('sit', 2.4); game.sound('coo'); });
  spot(12.4, -1.05, .5, 'Sentir le bac', () => { game.say('doPlantS'); game.posePlay('tilt', 2); });
  spot(9.1, -2.85, .45, 'S\u2019asseoir', () => { game.say('doShelter'); game.posePlay('sit', 2.4); });
  spot(-4.5, .05, .55, 'Sentir le pain', () => { game.say('doBakery'); game.posePlay('tilt', 2.2); });
  level.spots = spots;

  const resetPeople = () => {
    commuter.root.visible = student.root.visible = true; commuter.active = student.active = true;
    commuter.root.position.set(9.8, 0, -3.0); student.root.position.set(11.1, 0, -2.4);
    commuter.setPath([]); student.setPath([]);
  };
  let studentT = 0;
  level.update = (dt) => {
    const P = game.player;
    state.t += dt;
    // student mostly looks at the phone, glancing up now and then
    studentT += dt;
    const up = studentT % 9 > 6.8;
    student.blind = !up; student.head.rotation.x = up ? 0 : .5; student.scanAmp = up ? .6 : 0;
    if (state.phase === 'wait' && state.t > (state.buses ? 14 : 18)) { state.phase = 'arrive'; state.x = -40; state.v = 13; game.sound('bus'); if (!state.buses) game.say('late'); }
    if (state.phase === 'arrive') {
      const d = STOP - state.x;
      state.v = Math.min(13, Math.max(1.2, Math.sqrt(2 * 3.2 * Math.max(d, 0))));
      state.x += state.v * dt;
      if (d < .02) { state.x = STOP; state.phase = 'open'; state.t = 0; game.sound('doors'); if (P.pos.x > 2) game.say('busHere'); }
    }
    if (state.phase === 'open') {
      state.doors = Math.min(1, state.doors + dt * 1.5);
      if (state.t > .8 && !commuter.path.length && commuter.root.visible) {
        commuter.setPath([{ x: 12.6, z: -3.6 }, { x: 13.1, z: -4.6, fn: h => { h.root.visible = false; h.active = false; } }]);
        student.setPath([{ x: 12.6, z: -3.3 }, { x: 13.1, z: -4.6, fn: h => { h.root.visible = false; h.active = false; } }]);
      }
      if (state.t > 9) { state.phase = 'close'; state.t = 0; game.say('doors'); }
    }
    if (state.phase === 'close') {
      state.doors = Math.max(0, state.doors - dt * 1.2);
      if (state.doors === 0) { state.phase = 'leave'; state.t = 0; }
    }
    if (state.phase === 'leave') {
      state.v = Math.min(14, state.v + dt * 2.5); state.x += state.v * dt;
      if (state.x > 60) { state.phase = 'wait'; state.t = 0; state.buses++; resetPeople(); }
    }
    B.position.x = state.x; B.setDoors(state.doors); B.visible = state.phase !== 'wait';
    seller.blind = Math.hypot(P.pos.x - 4.55, P.pos.z + 1.7) > seller.range || P.sneaking;
    waiter.blind = P.pos.y < .4;
    waiter.yaw = Math.PI + Math.sin(state.t * .25) * .4;
    if (state.phase === 'open' && state.t > .5 && state.t < 1.8 && Math.abs(P.pos.x - MID) < 1.1 && P.pos.z < -3.4 && !P.hidden) {
      driver.meter = Math.min(1, (driver.meter || 0) + dt * .9);
      if (driver.meter >= 1) game.caught(driver);
    } else driver.meter = Math.max(0, (driver.meter || 0) - dt * .4);
    // boarding through the middle door
    busFloor.on = state.phase === 'open' || state.phase === 'close';
    busFloor.min[0] = state.x - 5.5; busFloor.max[0] = state.x + 5.5;
    if (state.doors > .7 && Math.abs(P.pos.x - MID) < .55 && P.pos.z < -3.75 && !level.flags.boarding) {
      level.flags.boarding = true;
      P.jumpTo(new THREE.Vector3(MID, .23, -5.0), () => game.next('bus'));
    }
    for (const h of level.humans) h.update(dt);
    driver.update(dt);
  };

  level.intro = [
    { t: 0, fn: () => game.camShot([-2.4, 1.3, -3.2], [-4.5, .4, -.4]) },
    { t: .8, fn: () => game.say('street1') },
    { t: 3.6, fn: () => game.endIntro() },
  ];

  // Watch-me-play: under the café tables, along to the kiosk, behind the column, then the middle door.
  // Rare: a pigeon on the kerb, and a shout about a concert.
  const pigeon = new THREE.Group(); pigeon.visible = Math.random() < .3; g.add(pigeon);
  const pb = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), std('#8a8680')); pb.scale.set(1, .8, 1.3); pb.position.y = .06; pigeon.add(pb);
  pigeon.position.set(-2.8, 0, -3.6);
  const rareStreet = { pigeon: pigeon.visible, band: Math.random() < .3, saidP: false, saidB: false };
  const prevUpdate = level.update;
  level.update = (dt) => {
    prevUpdate(dt);
    if (rareStreet.pigeon) {
      pigeon.position.x += Math.sin(state.t * 2) * dt * .15;
      if (!rareStreet.saidP && Math.hypot(game.player.pos.x - pigeon.position.x, game.player.pos.z - pigeon.position.z) < 1.1 && game.mode === 'play') {
        rareStreet.saidP = true; game.say('rarePigeon'); game.sound('coo');
      }
    }
    if (rareStreet.band && !rareStreet.saidB && state.t > 6 && game.mode === 'play') { rareStreet.saidB = true; game.say('rareBand'); }
  };

  level.autopilot = [
    { wait: .4 }, { go: [-2.6, -1.2] }, { go: [-1.6, -1.6] }, { go: [.4, -1.6] }, { go: [2.2, -1.2] },
    { go: [4.8, -1.2], sneak: true }, { go: [5.7, -1.7], sneak: true },
    { until: g => g.level.bus.phase === 'open' && g.level.bus.t > 2.2, sneak: true },
    { go: [7.3, -3.5] }, { go: [MID, -3.95] }, { wait: 3 },
  ];
  return level;
}
