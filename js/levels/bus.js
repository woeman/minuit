// Level 4: on the bus. Pépin hides under a seat, Théo sits on it, and Paris and the river go past: the wrong way.
import * as THREE from 'three';
import { nightfall } from '../night.js';
import { World } from '../world.js';
import { Human, PEOPLE } from '../human.js';
import { lights, facade, tree, streetLamp, sky, shell, cabin, marking, ripples } from './common.js';
import { box, rbox, drawing } from '../props.js';
import { put, sheet, turned, fuse } from '../shapes.js';
import { surface, plain, metric } from '../assets.js';
import { UI } from '../lines.js';

export const MODELS = [];

// The tower, far away: four lattice legs that lean together, three platforms, and the mast.
function eiffel() {
  const g = new THREE.Group(), R = [[0, 62], [57, 34], [115, 19], [190, 10], [276, 5], [300, 3]], W = [[0, 25], [57, 15], [115, 9.5], [190, 10], [276, 5], [300, 3]];
  const at = (t, h) => { let i = 0; while (i < t.length - 2 && h > t[i + 1][0]) i++; const k = (h - t[i][0]) / (t[i + 1][0] - t[i][0]); return t[i][1] * (t[i + 1][1] / t[i][1]) ** k; };
  const lattice = drawing('treillis', 256, 256, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#fff'; c.lineWidth = 34; c.strokeRect(0, 0, 256, 256); c.lineWidth = 20; c.beginPath(); c.moveTo(0, 0); c.lineTo(256, 256); c.moveTo(256, 0); c.lineTo(0, 256); c.stroke(); c.lineWidth = 9; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 64, 128); c.lineTo(i * 64, 256); c.stroke(); } });
  const iron = plain('#6e5a48', { roughness: .8, alphaMap: lattice, alphaTest: .35, side: THREE.DoubleSide }), solid = plain('#64513f', { roughness: .8 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (let f = 0; f < 4; f++) sheet(1, 40, (u, v) => { const h = v * 300, r = at(R, h), w = Math.min(at(W, h), r), q = u, e = [[q, 0], [1, q], [1 - q, 1], [0, 1 - q]][f]; return [a * (r - e[0] * w), h, b * (r - e[1] * w)]; }, iron, g, 1, 26);
  for (const [h, w, t] of [[57, 74, 6], [115, 42, 5], [276, 14, 5]]) { box(w, t, w, iron, 0, h - t, 0, g); box(w + 2, 1.6, w + 2, solid, 0, h, 0, g); }
  for (let i = 0; i < 4; i++) { const arch = new THREE.Mesh(new THREE.TorusGeometry(37, 2.2, 6, 40, Math.PI), solid); arch.position.set(i % 2 ? 0 : (i - 1) * 52, 14, i % 2 ? (i - 2) * 52 : 0); arch.rotation.y = i % 2 ? 0 : Math.PI / 2; g.add(arch); }
  turned([[2.6, 0], [3.4, 6], [1.2, 12], [.5, 30], [0, 31]], solid, 0, 300, 0, g, 10); return g;
}

export function build(game) {
  const hour = nightfall('bus'), scene = new THREE.Scene();
  scene.fog = new THREE.Fog(new THREE.Color(hour.fog[0]).multiplyScalar(hour.fog[1]), hour.fog[2], hour.fog[3]);
  const world = new World();
  const g = new THREE.Group(); scene.add(g);
  sky(scene, hour);
  const blockers = [], H = 2.42, GROUND = -.35;

  // The bus itself stays still and Paris moves past. It faces +x here.
  const bus = new THREE.Group(); bus.rotation.y = Math.PI / 2; g.add(bus);
  const out = shell({ inside: true }); out.position.y = GROUND; bus.add(out, cabin());
  // things people leave behind, and what Pépin sees from under the seat
  { const T = drawing('ticket', 256, 128, (c) => { c.fillStyle = '#e9e3f0'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#5c3b7a'; c.fillRect(0, 0, 256, 26); c.fillRect(0, 96, 256, 10); c.font = '700 30px Arial'; c.fillText('Ticket t+', 16, 66); }); for (const [x, z, r] of [[2.95, .2, .5], [-2.1, -.35, 2.2]]) { const t = new THREE.PlaneGeometry(.066, .03); t.rotateX(-Math.PI / 2); const m = put(t, plain('#ffffff', { map: T, roughness: .7 }), x, .004, z, g, false); m.rotation.y = r; } }

  // Passengers.
  const mother = new Human(PEOPLE.mother); mother.seat = .49; mother.crouch = .5; mother.root.position.set(1.4, 0, -.72); mother.yaw = Math.PI / 2; mother.faceTo = mother.yaw;
  const child = new Human(PEOPLE.child); child.seat = .49; child.crouch = .35; child.root.position.set(.1, 0, -.72); child.yaw = Math.PI / 2; child.faceTo = child.yaw;
  const stander = new Human(PEOPLE.student); stander.root.position.set(-1.08, 0, .24); stander.yaw = stander.faceTo = Math.PI / 2 + .25;
  stander.grip = new THREE.Vector3(-.75, 1.42, .02);   // holds the pole
  const driver = new Human(PEOPLE.driver); driver.crouch = .5; driver.seat = .57; driver.root.position.set(4.13, 0, -.62); driver.yaw = driver.faceTo = Math.PI / 2;
  // forty seats, and he picks the one with Pépin under it
  const owner = new Human(PEOPLE.owner); owner.look = { ...PEOPLE.owner, hands: null, phone: true }; owner.root.visible = false;
  for (const h of [mother, child, stander, driver, owner]) scene.add(h.root);

  // Paris going past: building fronts on the left, the river and the far bank on the right.
  const town = new THREE.Group(); town.userData.dynamic = town.userData.bake = true; g.add(town); // everything that slides at the bus's own speed
  const flat = (w, d, m, x, y, z, parent = town) => { const q = new THREE.PlaneGeometry(w, d); q.rotateX(-Math.PI / 2); return put(metric(q, { oz: z }), m, x, y, z, parent); };
  const names = ['Brasserie', 'Fromagerie', 'Opticien', 'Galerie'], kinds = [0, 1, 2, 3, 4].map(i => facade(11, { seed: 20 + i, shop: i % 2 || i === 4 ? { name: names[i % 4], color: ['#5a2a2a', '#3f5f3f', '#23345e', '#6a4a2a'][i % 4], awning: ['#c8b98f', '#7a2a2a', '#c8b98f', '#2f4a63'][i % 4], lit: true } : null })), fronts = [];
  for (let i = 0; i < 10; i++) { const f = i < 5 ? kinds[i] : kinds[i - 5].clone(); f.position.set(-49.5 + i * 11, GROUND + .14, -10.5); f.userData.dynamic = f.userData.bake = true; g.add(f); fronts.push(f); }
  const LONG = 640, X = 220, stone = surface('ashlar', '#e6d8bd'), cap = surface('stone', '#ddd0b8'), granite = surface('stone', '#a3abb8', { rough: .9 }), paving = surface('paving');
  flat(LONG, 14.6, surface('asphalt'), X, GROUND, .6); flat(LONG, 4.2, paving, X, GROUND + .14, -8.7); flat(LONG, 3, paving, X, GROUND + .14, 8.3);
  for (const z of [-6.6, 6.8]) box(LONG, .16, .2, granite, X, GROUND - .01, z, town);
  for (let x = -60; x < 260; x += 6) marking(2.4, .13, 'dash', (c, w, h) => c.fillRect(0, 0, w, h), x, GROUND + .004, 1.9, town);
  // the river wall, with its parapet
  put(metric(new THREE.BoxGeometry(LONG, .82, .42)), stone, X, GROUND + .55, 9.8, town); box(LONG, .13, .56, cap, X, GROUND + .94, 9.8, town); put(metric(new THREE.BoxGeometry(LONG, 5, .5)), stone, X, GROUND - 2.4, 9.9, town);
  const planes = [0, 1, 2, 3].map(i => { const t = tree(i + 3); t.scale.setScalar(1.12); return t; }), trees = [];
  for (let i = 0; i < 12; i++) { const t = i < 4 ? planes[i] : planes[i % 4].clone(); t.position.set(-55 + i * 11, GROUND + .14, 7.8); t.userData.dynamic = true; g.add(t); trees.push(t); }
  const lamp = streetLamp(), posts = []; for (let i = 0; i < 4; i++) { const l = i ? lamp.clone() : lamp; l.position.set(-49.5 + i * 33, GROUND + .14, 7.5); l.userData.dynamic = true; g.add(l); posts.push(l); }
  // the river: green, rippled, moving
  const rip = ripples(); if (rip) { rip.repeat.set(90, 26); }
  const water = put(new THREE.PlaneGeometry(1100, 122), plain('#33463c', { roughness: .1, metalness: 0, normalMap: rip, normalScale: new THREE.Vector2(.55, .55), envMapIntensity: 1.3 }), 0, -4.6, 71, g, false); water.rotation.x = -Math.PI / 2; water.userData.dynamic = true;
  // the far bank: a quay wall, trees and more fronts; it slides more slowly the further it is
  const far = new THREE.Group(); far.userData.dynamic = true; g.add(far);
  put(metric(new THREE.BoxGeometry(1100, 5.6, 2)), stone, 0, -2.6, 133, far, false); flat(1100, 40, paving, 0, .2, 153, far);
  const rows = [0, 1, 2, 3, 4, 5].map(() => { const r = new THREE.Group(); far.add(r); return r; });   // five fronts each, joined up below
  for (let i = 0; i < 30; i++) { const f = kinds[(i * 3) % 5].clone(); f.userData.dynamic = false; f.position.set(-160 + i * 11, .2, 152); f.rotation.y = Math.PI; f.scale.setScalar(1.05); for (const m of [...f.children]) if (m.material?.color?.getHex() < 0x202020) m.removeFromParent(); /* no ironwork at this distance */ rows[i / 5 | 0].add(f); if (i % 2 || i % 3) { const t = planes[i % 4].clone(); t.position.set(-160 + i * 11, .2, 137 + (i % 3)); t.scale.setScalar(1.5); for (const m of [...t.children]) if (!m.castShadow && m.material.normalMap && !m.material.alphaTest) m.removeFromParent(); /* nor twigs */ far.add(t); } }
  for (const r of [...rows, ...fronts]) fuse(r, true);
  far.traverse(o => { o.castShadow = false; });
  const tower = eiffel(); tower.position.set(170, 0, 420); tower.scale.setScalar(.72); tower.userData.dynamic = true; g.add(tower);
  // a stone bridge across the river
  const bridge = new THREE.Group(); bridge.position.set(62, 0, 72); bridge.userData.dynamic = true; g.add(bridge);
  { const S = new THREE.Shape(); S.moveTo(-61, -5.5); S.lineTo(-61, 1.2); S.quadraticCurveTo(0, 4.2, 61, 1.2); S.lineTo(61, -5.5); for (let i = 2; i >= -2; i--) { const x = i * 24; S.lineTo(x + 10, -5.5); S.absellipse(x, -4.8, 10, 6.4 - Math.abs(i) * .5, 0, Math.PI, false); S.lineTo(x - 10, -5.5); } S.closePath();
    const e = new THREE.ExtrudeGeometry(S, { depth: 13, bevelEnabled: false, curveSegments: 24 }); e.rotateY(-Math.PI / 2); put(metric(e), stone, 6.5, 0, 0, bridge);
    for (const x of [-6.6, 6.6]) { sheet(40, 1, (u, v) => { const z = (u - .5) * 122; return [x, 1.2 + 1.5 * (1 - (z / 61) ** 2) + .2 + v * 1.05, z]; }, surface('stone', '#ddd0b8', { side: THREE.DoubleSide }), bridge, 122, 1); for (let i = -2; i < 2; i++) { const p = turned([[2.6, -5.6], [2.6, -2.5], [2.2, -1.6], [0, -1]], cap, x, 0, i * 24 + 12, bridge, 16); p.scale.z = .7; } } }

  lights(scene, { hour, sunPos: hour.dir.map(v => v * 3.2), sunAt: [0, 0, 0], hemi: 2, shadowSize: 9, far: 70, mapSize: game.low ? 2048 : 4096 });

  // the bus's own ceiling lights (js/vehicle.js, cabin)
  const ceiling = []; for (const z of [-.5, .5]) for (let x = -4.5; x < 5; x += 1.5) ceiling.push({ pos: [x, 2.3, z], color: [1, .93, .8], power: 2.1, r: .12, dir: [0, -1, 0], edge: -.1 });

  const level = {
    id: 'bus', scene, world, blockers, camOpts: { ceiling: H, floor: 0 },
    spawn: { x: 2.42, y: 0, z: .72, rot: -90 },
    objective: UI.objBus, humans: [], people: [mother, child, stander, driver, owner], owner, flags: { ride: true }, cinematic: true,
    light: { exposure: hour.exposure, adapt: hour.adapt, sun: hour.dir, sky: 1.6, lift: .05, lamps: ceiling, box: [[-5.7, -.3, -10.4], [5.7, 2.6, 11.6]], cell: .19, probes: [{ pos: [0, 1.5, 0], min: [-5.4, 0, -1.2], max: [5.4, 2.42, 1.2] }, { pos: [0, 2, 5.4] }] },
  };
  let t = 0, speed = 9, braking = 0;
  level.update = (dt) => {
    t += dt;
    // the city slides past; buildings wrap round
    if (level.flags.stopping) braking += dt;
    const k = Math.max(0, 1 - braking / 3);
    const v = speed * k; level.speed = v;
    town.position.x -= v * dt;
    for (const [list, wrap] of [[fronts, 110], [trees, 132], [posts, 132]]) for (const f of list) { f.position.x -= v * dt; if (f.position.x < -wrap / 2) f.position.x += wrap; }
    bridge.position.x -= v * dt * .55; far.position.x -= v * dt * .3; tower.position.x -= v * dt * .04;
    if (rip) rip.offset.set(t * .012, t * .02);
    // a little sway
    g.position.y = Math.sin(t * 7) * .004;
    for (const h of [mother, child, stander, driver, owner]) h.update(dt);
    // nothing to do on the bus but moan, so he can
    if (!game.watch && game.mode === 'cut' && (game.input.hit?.('m') || game.input.tapped?.has('meow'))) game.moan();
  };
  const low = () => game.camShot([1.7, .17, .42], [2.35, .16, .68]), river = new THREE.Vector3(10, 1, 20);
  const sitDown = () => { owner.root.visible = true; owner.seat = .49; owner.crouch = .5; owner.root.position.set(2.42, 0, .72); owner.yaw = owner.faceTo = Math.PI / 2; owner.first = true; };
  level.intro = [
    { t: 0, fn: () => { game.player.posed = true; game.cat.setPose('sulk', 8); low(); game.say('aboard'); } },
    { t: 3.6, hush: true, fn: () => { sitDown(); game.sound('thump'); game.cat.setPose('sulk', 5); } },
    { t: 4.8, fn: () => game.say('shoes') },
    { t: 6.4, hush: true, fn: () => { owner.lookAt = new THREE.Vector3(1.4, 1.1, -.72); owner.head.rotation.x = .4; mother.lookAt = new THREE.Vector3(2.42, 1.1, .72); game.camShot([3.5, 1.35, -.35], [1.95, .95, .3]); game.say('myCat'); } },
    { t: 9.0, hush: true, fn: () => { game.camShot([2.75, 1.18, -.12], [1.35, 1.05, -.72]); game.say('aww'); } },
    { t: 11.0, hush: true, fn: () => { child.lookAt = new THREE.Vector3(2.42, 0, .72); child.reach = .7; game.say('kid1'); game.camShot([1.3, 1.12, .66], [.6, .78, -.72]); } },
    { t: 13.0, hush: true, fn: () => { mother.lookAt = river; game.say('kid2'); } },
    { t: 14.6, fn: () => { child.reach = 0; child.lookAt = river; game.camShot([-3.5, 1.25, -.9], [30, 3, 60], { slide: [.4, 0, 0] }); } },
    { t: 18.0, hush: true, fn: () => { game.say('stop'); game.sound('ding'); low(); } },
    { t: 20.0, hush: true, fn: () => { level.flags.stopping = true; game.say('myStop'); owner.lookAt = null; owner.head.rotation.x = 0; owner.crouch = 0; owner.walk = 1; owner.setPath([{ x: 2.35, z: .1 }, { x: .4, z: .05 }]); } },
    { t: 23.4, hush: true, fn: () => { game.player.posed = false; game.next('office'); } },
  ];
  level.autopilot = [{ wait: 60 }];
  return level;
}
