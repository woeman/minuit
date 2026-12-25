// Level 4: on the bus. Pépin hides under a seat, Théo sits on it, and Paris and the river go past: the wrong way.
// This file has the bus, the city outside, and the scenes at each end. What there is to do in between is in bus-ride.js.
import * as THREE from 'three';
import { nightfall } from '../night.js';
import { World } from '../world.js';
import { Human, PEOPLE } from '../human.js';
import { lights, facade, tree, streetLamp, sky, shell, cabin, marking, ripples, eiffel } from './common.js';
import { box, rbox, drawing } from '../props.js';
import { put, sheet, turned, fuse } from '../shapes.js';
import { surface, plain, metric } from '../assets.js';
import { UI } from '../lines.js';
import { busLive } from '../live-levels.js';
import { Ride, ROUTE, CRIMES_HERE, furnish } from './bus-ride.js';

export const MODELS = [];

export function build(game) {
  const hour = nightfall('bus'), scene = new THREE.Scene();
  scene.fog = new THREE.Fog(new THREE.Color(hour.fog[0]).multiplyScalar(hour.fog[1]), hour.fog[2], hour.fog[3]);
  const world = new World();
  const g = new THREE.Group(); scene.add(g);
  sky(scene, hour);
  const blockers = [], H = 2.42, GROUND = -.35;

  // The bus itself stays still and Paris moves past. It faces +x here.
  const bus = new THREE.Group(); bus.rotation.y = Math.PI / 2; g.add(bus);
  const out = shell({ inside: true }); out.position.y = GROUND; const inside = cabin(); bus.add(out, inside); furnish(world);
  const hisSeat = inside.children.find(o => o.isGroup && Math.abs(o.position.z - 2.5) < .01 && o.position.x < 0);
  // things people leave behind, and what Pépin sees from under the seat
  { const T = drawing('ticket', 256, 128, (c) => { c.fillStyle = '#e9e3f0'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#5c3b7a'; c.fillRect(0, 0, 256, 26); c.fillRect(0, 96, 256, 10); c.font = '700 30px Arial'; c.fillText('Ticket t+', 16, 66); }); for (const [x, z, r] of [[2.95, .2, .5], [-2.1, -.35, 2.2]]) { const t = new THREE.PlaneGeometry(.066, .03); t.rotateX(-Math.PI / 2); const m = put(t, plain('#ffffff', { map: T, roughness: .7 }), x, .004, z, g, false); m.rotation.y = r; } }

  // Passengers.
  const mother = new Human(PEOPLE.mother); mother.seat = .49; mother.crouch = .5; mother.root.position.set(1.4, 0, -.72); mother.yaw = Math.PI / 2; mother.faceTo = mother.yaw;
  const child = new Human(PEOPLE.child); child.seat = .49; child.crouch = .35; child.root.position.set(.1, 0, -.72); child.yaw = Math.PI / 2; child.faceTo = child.yaw;
  const stander = new Human(PEOPLE.mimette); stander.root.position.set(-1.08, 0, .24); stander.yaw = stander.faceTo = Math.PI / 2 + .25;
  // there is a pole right in front of her, and she holds on to one that isn't there
  const student = new Human(PEOPLE.student); student.seat = .49; student.crouch = .5; student.root.position.set(-2.5, 0, -.72); student.yaw = student.faceTo = Math.PI / 2; student.head.rotation.x = .5; student.blind = true;
  const driver = new Human(PEOPLE.driver); driver.crouch = .5; driver.seat = .57; driver.root.position.set(4.13, 0, -.62); driver.yaw = driver.faceTo = Math.PI / 2;
  // forty seats, and he picks the one with Pépin under it
  const owner = new Human(PEOPLE.owner); owner.look = { ...PEOPLE.owner, hands: null, phone: true }; owner.root.visible = false;
  for (const h of [mother, child, stander, student, driver, owner]) scene.add(h.root);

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
    objective: UI.objBus, humans: [], people: [mother, child, stander, student, driver, owner], owner, flags: { ride: true }, cinematic: true,
    light: { exposure: hour.exposure, adapt: hour.adapt, sun: hour.dir, sky: 1.6, lift: .05, lamps: ceiling, box: [[-5.7, -.3, -10.4], [5.7, 2.6, 11.6]], cell: .19, probes: [{ pos: [0, 1.5, 0], min: [-5.4, 0, -1.2], max: [5.4, 2.42, 1.2] }, { pos: [0, 2, 5.4] }] },
  };
  const again = game.mode === 'caught';   // caught on the way: he is soon back where he was
  const ride = level.ride = new Ride(game, level, { owner, mother, child, stander, student, seat: hisSeat });
  level.found = h => ride.found(h);
  let t = 0;
  const lit = busLive(game, level, { posts, fronts });   // the street going by, along the seats
  level.update = (dt) => {
    t += dt;
    ride.update(dt);
    // the city slides past; buildings wrap round
    const v = level.speed = ride.v;
    town.position.x -= v * dt;
    for (const [list, wrap] of [[fronts, 110], [trees, 132], [posts, 132]]) for (const f of list) { f.position.x -= v * dt; if (f.position.x < -wrap / 2) f.position.x += wrap; }
    bridge.position.x -= v * dt * .55; far.position.x -= v * dt * .3; tower.position.x -= v * dt * .04;
    if (rip) rip.offset.set(t * .012, t * .02);
    // a little sway
    g.position.y = Math.sin(t * 7) * .004 * Math.min(1, v / 4 + .2);
    for (const h of [mother, child, stander, student, driver, owner]) h.update(dt); lit(dt);
    // he can always moan, whoever is talking
    if (!game.watch && game.mode === 'cut' && (game.input.hit?.('m') || game.input.tapped?.has('meow'))) game.moan();
  };
  const low = () => game.camShot([1.7, .17, .42], [2.35, .16, .68]), river = new THREE.Vector3(10, 1, 20);
  const sitDown = () => { owner.root.visible = true; owner.seat = .49; owner.crouch = .5; owner.root.position.set(2.42, 0, .72); owner.yaw = owner.faceTo = Math.PI / 2; owner.first = true; };
  sitDown(); owner.root.visible = again;
  const settle = () => { game.player.posed = true; game.cat.setPose('sulk', 8); low(); };
  level.intro = again ? [
    { t: 0, fn: () => { settle(); sitDown(); game.say('rideAgain'); } },
    { t: 1.2, hush: true, fn: () => ride.begin() },
  ] : [
    { t: 0, fn: () => { settle(); game.say('aboard'); } },
    { t: 3.6, hush: true, fn: () => { sitDown(); game.sound('thump'); game.cat.setPose('sulk', 5); } },
    { t: 4.8, fn: () => game.say('shoes') },
    { t: 6.4, hush: true, fn: () => { owner.lookAt = new THREE.Vector3(1.4, 1.1, -.72); owner.head.rotation.x = .4; mother.lookAt = new THREE.Vector3(2.42, 1.1, .72); game.camShot([3.5, 1.35, -.35], [1.95, .95, .3]); game.say('myCat'); } },
    { t: 9.0, hush: true, fn: () => { game.camShot([2.75, 1.18, -.12], [1.35, 1.05, -.72]); game.say('aww'); } },
    { t: 11.6, fn: () => { ride.begin(); game.say('ridePlan'); game.say('rideList'); } },   // he says the rest of it with the player in charge
  ];
  // The stop. If his laces are tied together, he finds out here.
  level.arrive = () => {
    const P = game.player, tied = ride.done.has('laces'), n = ride.done.size;
    P.arc = null; P.place(2.42, 0, .72, -90); P.posed = true; P.locked = true; game.cat.setPose('sulk', 20);
    for (const h of [mother, stander, child]) { h.lookAt = null; h.reach = 0; } mother.lookAt = river; child.lookAt = river; owner.lookAt = null; owner.stoop = 0; owner.reach = 0; owner.look.phone = true;
    // flat on his face in the aisle, all in one piece, like a wardrobe
    const topple = () => { let k = 0; owner.falling = true; owner.setPath([]); owner.reach = 1; game.anim(dt => { k += dt; const a = Math.min(1, k / .62); owner.body.rotation.x = a * a * 1.46; if (a >= 1 && k - dt < .62) { game.sound('slam'); game.sound('crumple'); stander.lookAt = mother.lookAt = child.lookAt = new THREE.Vector3(1.4, .1, .05); } return a < 1 && game.level === level; }); };
    const getUp = () => { let k = 0; owner.reach = 0; ride.lace.forEach(l => { l.visible = false; }); game.anim(dt => { k += dt; const a = 1 - Math.min(1, k / .9); owner.body.rotation.x = a * a * (3 - 2 * a) * 1.46; return a > 0 && game.level === level; }); };
    const off = () => { owner.walk = tied ? 1.5 : 1; owner.setPath([{ x: 1.6, z: .05 }, { x: .1, z: .05 }]); };
    game.cutscene([
      { t: 0, fn: () => { game.camShot([-3.5, 1.25, -.9], [30, 3, 60], { slide: [.4, 0, 0] }); game.say('seine'); } },
      { t: 3.2, hush: true, fn: () => { game.say('stop'); game.sound('ding'); low(); } },
      { t: 5.0, hush: true, fn: () => { level.flags.stopping = true; owner.head.rotation.x = 0; owner.crouch = 0; owner.faceTo = null; if (!tied) { game.say('myStop'); off(); } else { owner.walk = .55; owner.setPath([{ x: 2.3, z: .12 }]); game.camShot([3.35, .3, -.42], [1.7, .5, .15]); } } },
      ...tied ? [
        { t: 6.1, fn: () => { game.say('trip1'); owner.faceTo = -Math.PI / 2; } },
        { t: 6.9, fn: () => { ride.lace.forEach(l => { l.visible = false; }); topple(); } },
        { t: 8.4, hush: true, fn: () => { game.say('trip2'); } },
        { t: 9.6, hush: true, fn: getUp },
        { t: 10.7, fn: off },
      ] : [],
      { t: tied ? 11.6 : 7.6, hush: true, fn: () => { low(); if (n) game.say(n === CRIMES_HERE.length ? 'rideAll' : 'rideSome'); } },
      { t: tied ? 13 : 9, hush: true, fn: () => { P.posed = false; P.locked = false; game.next('office'); } },
    ], true);
  };
  level.autopilot = ROUTE;
  return level;
}
