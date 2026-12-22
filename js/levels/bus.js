// Level 4: on the bus. Pépin hides under a seat while Paris and the river go past.
import * as THREE from 'three';
import { World } from '../world.js';
import { Human, PEOPLE } from '../human.js';
import { lights, facade, tree, sky, sign } from './common.js';
import { box, rbox, cyl, lathe } from '../props.js';
import { std, M, stoneTex, tex } from '../materials.js';
import { UI } from '../lines.js';

function eiffel() {
  // A slim lattice tower silhouette made of tapered legs and platforms (seen far away).
  const g = new THREE.Group(), m = std('#6b5a4a', { roughness: .8, fog: true });
  const legs = 4;
  for (let i = 0; i < legs; i++) {
    const a = i / legs * Math.PI * 2 + Math.PI / 4;
    const pts = [];
    for (let k = 0; k <= 12; k++) { const t = k / 12, h = t * 300, r = 62 * Math.pow(1 - t, 2.1) + 2.5; pts.push(new THREE.Vector3(Math.cos(a) * r, h, Math.sin(a) * r)); }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 3.2, 6), m); g.add(tube);
  }
  for (const [h, w] of [[57, 70], [115, 40], [276, 12]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(w, 5, w), m); p.position.y = h; g.add(p); }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(34, 3, 6, 24, Math.PI), m); arch.position.y = 20; g.add(arch);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(3, 30, 6), m); tip.position.y = 312; g.add(tip);
  return g;
}

export function build(game) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#e2e1da', 60, 420);
  const world = new World();
  const g = new THREE.Group(); scene.add(g);
  sky(scene, '#86b6de', '#f0e3cc');
  const blockers = [];

  // The inside of the bus (it stays still; Paris moves past).
  const L = 11, W = 2.5, H = 2.45;
  const floorM = std('#4a4f55', { roughness: .8 }), wallM = std('#e9ebe8', { roughness: .5 }), seatM = std('#1f6f73', { roughness: .85 }), poleM = std('#e5b83a', { metalness: .5, roughness: .35 });
  box(L, .05, W, floorM, 0, -.05, 0, g);
  const roof = box(L, .08, W, wallM, 0, H, 0, g);
  for (const s of [-1, 1]) {
    box(L, .95, .06, wallM, 0, 0, s * W / 2, g);
    box(L, .35, .06, wallM, 0, H - .35, s * W / 2, g);
    for (let x = -L / 2; x <= L / 2; x += 1.5) box(.08, 1.15, .07, wallM, x, .95, s * W / 2, g);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(L, 1.15), new THREE.MeshPhysicalMaterial({ color: '#dfeef0', transparent: true, opacity: .1, roughness: .02, side: THREE.DoubleSide }));
    glass.position.set(0, 1.525, s * W / 2); g.add(glass);
  }
  box(.06, H, W, wallM, -L / 2, 0, 0, g); box(.06, 1.2, W, wallM, L / 2, 0, 0, g);
  // keep Pépin inside the bus if he walks about
  world.add([-L / 2, 0, -W / 2], [L / 2, H, -W / 2 + .08], 'wall');
  world.add([-L / 2, 0, W / 2 - .08], [L / 2, H, W / 2], 'wall');
  world.add([-L / 2, 0, -W / 2], [-L / 2 + .08, H, W / 2], 'wall');
  world.add([L / 2 - .08, 0, -W / 2], [L / 2, H, W / 2], 'wall');
  // seats: pairs facing forward (+x), and a pole every few rows
  const seats = [];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const x = -4 + i * 1.3;
    if (s === 1 && (i === 2 || i === 3)) continue; // the middle door
    const sg = new THREE.Group(); sg.position.set(x, 0, s * .72); g.add(sg);
    cyl(.035, .035, .42, std('#2a2a2a', { metalness: .5 }), 0, 0, 0, sg, 8);
    rbox(.48, .1, .9, .04, seatM, 0, .42, 0, sg);
    const back = rbox(.1, .5, .9, .04, seatM, -.24, .5, 0, sg); back.rotation.z = -.12;
    seats.push([x, s]);
    world.addHide([x - .28, 0, s * .72 - .38], [x + .28, .4, s * .72 + .38], 'seat');
  }
  for (const x of [-3.35, -.75, 1.85, 4.45]) cyl(.025, .025, H, poleM, x, 0, 0, g, 10);
  // the stop request strip and a ceiling light row
  for (let x = -4.5; x < 5; x += 1.8) box(.9, .03, .25, std('#fffbea', { emissive: '#fff1c8', emissiveIntensity: .7 }), x, H - .04, 0, g);
  const disp = sign('Prochain arrêt : Quai des Lumières', { w: 1.6, h: .2, bg: '#111', fg: '#ffb43a', border: false, glow: .9, font: 'monospace', size: .45 });
  disp.position.set(L / 2 - .2, H - .3, 0); disp.rotation.y = -Math.PI / 2; g.add(disp);
  const inner = new THREE.PointLight('#fff4dc', 2, 9, 1.2); inner.position.set(0, 2.2, 0); scene.add(inner);

  // Passengers.
  const mother = new Human(PEOPLE.mother); mother.role = 'mother'; mother.crouch = .5; mother.root.position.set(1.4, 0, -.72); mother.yaw = Math.PI / 2; mother.faceTo = mother.yaw;
  const child = new Human(PEOPLE.child); child.role = 'child'; child.crouch = .35; child.root.position.set(.1, 0, -.72); child.yaw = Math.PI / 2; child.faceTo = child.yaw;
  const stander = new Human(PEOPLE.student); stander.role = 'student'; stander.root.position.set(-.75, 0, .25); stander.yaw = Math.PI / 2 - .3;
  stander.reach = .9;
  const driver = new Human(PEOPLE.driver); driver.role = 'driver'; driver.crouch = .35; driver.root.position.set(4.7, 0, -.55); driver.yaw = Math.PI / 2; driver.faceTo = driver.yaw;
  const commuter = new Human(PEOPLE.commuter); commuter.role = 'commuter'; commuter.root.position.set(-1.55, 0, .62); commuter.yaw = -Math.PI / 2; commuter.faceTo = commuter.yaw;
  for (const h of [mother, child, stander, driver, commuter]) scene.add(h.root);

  // Paris going past: a row of buildings on the left, the river and the far bank on the right.
  const town = new THREE.Group(); g.add(town);
  const fronts = [];
  for (let i = 0; i < 7; i++) {
    const w = 9 + (i % 3) * 2;
    const f = facade(w, { seed: 20 + i, floors: 6, shop: i % 2 ? { name: ['Brasserie', 'Fromagerie', 'Opticien', 'Galerie'][i % 4], color: ['#5a2a2a', '#3f5f3f', '#23345e', '#6a4a2a'][i % 4], awning: '#c8b98f', lit: true } : null });
    f.position.set(-35 + i * 11, -.12, -9.5); town.add(f); fronts.push(f);
  }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 120), std('#5d7a83', { roughness: .15, metalness: .3 }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, -3.5, 70); g.add(water);
  const quay = new THREE.Mesh(new THREE.BoxGeometry(400, 3.4, 1.2), std('#cbbd9f', { map: tex(stoneTex(), 100, 1) })); quay.position.set(0, -1.8, 9.5); g.add(quay);
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(400, .9, .5), std('#d4c7aa', { map: tex(stoneTex(), 100, .3) })); parapet.position.set(0, .3, 9.3); g.add(parapet);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(400, 22), std('#3e3d3c')); road.rotation.x = -Math.PI / 2; road.position.set(0, -.12, 0); g.add(road);
  const trees = new THREE.Group(); g.add(trees);
  for (let i = 0; i < 12; i++) { const t = tree(i + 3); t.position.set(-60 + i * 11, -.12, 7.6); t.scale.setScalar(1.1); trees.add(t); }
  // the far bank and the tower
  for (let i = 0; i < 9; i++) { const f = facade(12, { seed: 40 + i }); f.position.set(-140 + i * 30, -3.5, 128); f.rotation.y = Math.PI; f.scale.setScalar(1.5); g.add(f); }
  const tower = eiffel(); tower.position.set(160, -3.5, 330); tower.scale.setScalar(.6); g.add(tower);
  // a stone bridge across the river
  const bridge = new THREE.Group(); bridge.position.set(40, -3.5, 60); g.add(bridge);
  box(14, 1.6, 120, std('#cfc2a5', { map: tex(stoneTex(), 4, 30) }), 0, 5.5, 0, bridge);
  for (let i = -2; i <= 2; i++) { const a = new THREE.Mesh(new THREE.TorusGeometry(9, 1.2, 8, 24, Math.PI), std('#c8bb9e')); a.position.set(0, 0, i * 22); a.rotation.y = Math.PI / 2; bridge.add(a); const p = box(14, 6, 4, std('#c8bb9e'), 0, 0, i * 22 + 11, bridge); }

  lights(scene, { sunPos: [30, 40, 30], sunAt: [0, 0, 0], sunI: 2.6, hemi: .9, shadowSize: 8, mapSize: game.low ? 1024 : 2048 });

  const level = {
    id: 'bus', scene, world, blockers, camOpts: { ceiling: H, floor: 0 },
    spawn: { x: 2.6, y: 0, z: .72, rot: -90 },
    objective: UI.objBus, humans: [], folk: [mother, child, stander, driver, commuter], flags: { ride: true }, cinematic: !!game.watch,
  };
  const ticket = new THREE.Mesh(new THREE.PlaneGeometry(.12, .06), std('#f4efe4'));
  ticket.rotation.x = -Math.PI / 2; ticket.position.set(1.1, .01, .05); g.add(ticket);
  const spots = [];
  const spot = (x, z, r, label, fn) => spots.push({ pos: new THREE.Vector3(x, 0, z), r, label, fn, once: true, used: false });
  spot(2.6, .72, .4, 'Se tapir', () => { game.say('doSeat'); game.posePlay('loaf', 2.2); });
  spot(2.2, 1.05, .4, 'Regarder dehors', () => { game.say('doWinB'); game.posePlay('sit', 2.4); });
  spot(1.85, .15, .4, 'Regarder le poteau', () => { game.say('doPole'); game.posePlay('tilt', 2); });
  spot(1.1, .05, .4, 'Pousser le ticket', () => {
    game.say('doTicket'); game.sound('clink');
    const t0 = game.time, x0 = ticket.position.x;
    game.anim(() => { const k = Math.min(1, (game.time - t0) / .6); ticket.position.x = x0 + k * .35; return k < 1; });
  });
  level.spots = spots;
  let t = 0, speed = 9;
  level.playUntil = 0;
  level.update = (dt) => {
    t += dt;
    if (!game.watch && !level.flags.free && t > 8 && game.mode === 'cut') {
      game.endIntro(); game.player.posed = false; game.player.locked = false;
      level.flags.free = true; level.playUntil = t + 25;
    }
    if (level.flags.free && t > level.playUntil && game.mode === 'play') {
      level.flags.free = false; level.cinematic = true;
      game.player.posed = true; game.say('smell');
      game.next('office');
    }
    // the city slides past; buildings wrap round
    const k = t > 32 ? Math.max(0, 1 - (t - 32) / 3) : 1;
    const v = speed * k;
    for (const f of fronts) { f.position.x -= v * dt; if (f.position.x < -45) f.position.x += 77; }
    trees.position.x -= v * dt; if (trees.position.x < -40) trees.position.x += 44;
    bridge.position.x -= v * dt * .35; tower.position.x -= v * dt * .02;
    // a little sway
    g.position.y = Math.sin(t * 7) * .004;
    for (const h of [mother, child, stander, driver, commuter]) h.update(dt);
    level.flags.lookWarn = 0;
    const out = game.player.pos.z < .35 && !game.player.hidden;
    if (!game.watch && level.flags.free && game.mode === 'play' && out) {
      mother.blind = false; mother.range = 3.5;
      mother.lookAt = game.player.pos.clone();
      // The eye shows at once, then about three seconds to get back under the seat.
      mother.meter = Math.min(1, (mother.meter || 0) + dt / 3.2);
      level.flags.lookWarn = Math.max(.5, mother.meter);
      if (mother.meter >= 1) game.caught(mother);
    } else {
      mother.meter = Math.max(0, (mother.meter || 0) - dt * .8);
      if (!out) mother.lookAt = null;
    }
    if (game.player && game.input.meow && !level.flags.kidMeow) { level.flags.kidMeow = true; game.meow(); }
  };
  level.intro = [
    { t: 0, fn: () => { game.player.posed = true; game.cat.setPose('loaf', 8); game.camShot([3.8, .32, -.2], [2.6, .18, .72]); game.say('aboard'); game.sound('busRide'); } },
    { t: 4.2, fn: () => game.camShot([-1.8, 1.4, .4], [3, 1.2, -6], { slide: [.6, 0, 0] }) },
    { t: 6.5, fn: () => { child.lookAt = new THREE.Vector3(2.6, 0, .72); child.reach = .7; game.say('kid1'); game.camShot([3.6, .9, -.2], [.4, .7, -.72]); } },
    { t: 9.5, fn: () => { mother.lookAt = new THREE.Vector3(10, 1, 20); game.say('kid2'); } },
    { t: 12.2, fn: () => { child.reach = 0; child.lookAt = new THREE.Vector3(10, 1, 20); game.camShot([-3.5, 1.25, -.9], [30, 3, 60], { slide: [.4, 0, 0] }); } },
    { t: 17.5, fn: () => { game.say('stop'); game.sound('ding'); game.camShot([3.8, .32, -.2], [2.6, .18, .72]); } },
    { t: 20.5, fn: () => { if (game.watch) game.say('smell'); } },
    { t: 24.5, fn: () => { if (game.watch) { game.player.posed = false; game.next('office'); } } },
  ];
  level.autopilot = [{ wait: 60 }];
  return level;
}
