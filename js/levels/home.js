// Level 1: the apartment. Théo leaves for work, calling Pépin a cabbage; Pépin works out how to open the front door,
// and finds Théo on the other side of it. It is also where every escape ends (level.homecoming).
import * as THREE from 'three';
import { nightfall } from '../night.js';
import { speed } from '../speed.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import L from '../../data/apartment.js';
import { buildApartment } from '../apartment.js';
import { World } from '../world.js';
import { Human, PEOPLE } from '../human.js';
import { lights, shaft } from './common.js';
import { sky } from '../town.js';
import { HOME_MODELS } from '../props.js';
import { dalesPicture } from '../yorkshire.js';
import { UI } from '../lines.js';
import { homeLive } from '../live-levels.js';
import { Mischief } from '../mischief.js';
import * as Props from '../mischief-props.js';
import { postcard } from '../coach.js';
import { NAME } from '../lines-cilla.js';
import { AIRS } from '../theo.js';

export const MODELS = [...HOME_MODELS];

export function build(game) {
  const hour = nightfall('home'), scene = new THREE.Scene();
  const world = new World();
  const { group, tags } = buildApartment(L, world);
  scene.add(group);
  const B = tags.bounds;

  // The last of the sun through the street windows. Everything it bounces off is in art/light/home.bin.
  lights(scene, { hour, sunPos: [4 + hour.dir[0] * 1.6, 1 + hour.dir[1] * 1.6, 2.5 + hour.dir[2] * 1.6], sunAt: [4, 1, 2.5], hemi: 2, shadowSize: 7.5, mapSize: game.low ? 2048 : 4096 });
  sky(scene, hour);
  const shafts = [];
  for (const id of ['fenetre1', 'fenetre2', 'fenetre3']) { const o = tags.doors[id]; if (o) shafts.push(shaft(scene, [o.mid, .5 + (o.h - .5) / 2, -.05], o.w - .16, o.h - .55, hour.dir, 5, 0.011, hour.warm)); }

  // The tall mirror in the hall gets a real reflection.
  const mirror = tags.items.miroir?.tag?.mirror;
  let reflector = null;
  if (mirror && game.renderer) {
    const res = game.low ? 512 : 1024;
    reflector = new Reflector(new THREE.PlaneGeometry(mirror.w, mirror.h), { textureWidth: res, textureHeight: Math.round(res * mirror.h / mirror.w), color: 0xc7c4bc, clipBias: .003 });
    reflector.position.set(0, mirror.y, .03);
    mirror.group.add(reflector);
    // passing by, slower devices refresh the reflection every second or third frame; standing in front of it, every frame
    const look = reflector.onBeforeRender; let n = 0; reflector.onBeforeRender = function (...a) { if (game.mode === 'mirror' || a[2] !== game.camera || n++ % speed.now.mirror === 0) look.apply(this, a); };
  }
  const mirrorItem = tags.items.miroir;
  const mirrorSpot = mirrorItem ? new THREE.Vector3(mirrorItem.x, 0, mirrorItem.z + .55) : null;

  // Théo, who is about to leave.
  const owner = new Human(PEOPLE.owner);
  owner.root.position.set(5.3, 0, 5.2); owner.yaw = Math.PI;
  scene.add(owner.root);
  const front = tags.front;
  const doorTarget = { v: 0 };
  const setDoor = (k) => { front.open = k; front.pivot.rotation.y = front.op.inSign * k * 95 * Math.PI / 180; };

  const level = {
    id: 'home', scene, world, blockers: tags.camBlockers,
    camOpts: { ceiling: B.ceiling, floor: 0 },
    spawn: { x: 4.95, y: 0, z: 5.75, rot: 160 },
    objective: UI.objHome, humans: [], people: [owner], tags, reflector, mirrorSpot, owner,
    light: { exposure: hour.exposure, adapt: hour.adapt, sun: hour.dir, sky: 2.3, lamps: L.items.filter(i => i.type === 'pendant' && i.on).map(i => ({ pos: [i.x, B.ceiling - Math.max(i.drop || .9, .75) + .1, i.z], color: [1, .86, .7], power: i.x > 7.5 ? 4 : 6.5, r: .17 })), box: [[-.5, 0, -1.5], [11.5, 3.12, 10.9]], cell: .125, probes: L.rooms.map(r => ({ pos: [r.x + r.w / 2 + (r.id === 'salon' ? .9 : 0), 1.45, r.z + r.d / 2 + (r.id === 'salon' ? 1.1 : 0)], min: [r.x, 0, r.z], max: [r.x + r.w, B.ceiling, r.z + r.d] })).concat({ pos: [5, 3, -5] }) },
    flags: {},
  };

  // Things to do around the flat.
  const it = tags.items;
  // home, in a frame, on the record cabinet
  if (it.recordCabinet) { const d = dalesPicture(.17, { frame: true }); d.position.set(it.recordCabinet.x + .08, .7, it.recordCabinet.z + .34); d.rotation.set(-.12, -Math.PI / 2 - .25, 0, 'YXZ'); scene.add(d); }
  const ct = it.coffeeTable, glass = ct?.tag?.glass;
  const spots = [];
  const spot = (x, y, z, r, label, fn, once = true) => spots.push({ pos: new THREE.Vector3(x, y, z), r, label, fn, once, used: false });
  if (it.bowls) spot(it.bowls.x, 0, it.bowls.z, .5, 'Eat, under protest', () => { game.say('bowl'); game.posePlay('loaf', 2.5); game.sound('crunch'); });
  spot(1.6, 0, .45, .7, 'Look out o\u2019 t\u2019window', () => { game.say('window'); game.posePlay('sit', 3); game.sound('coo'); });
  spot(4.4, 0, .45, .7, 'Look out o\u2019 t\u2019window', () => { game.say('window'); game.posePlay('sit', 3); game.sound('coo'); });
  if (it.bed) spot(it.bed.x, .6, it.bed.z, 1.1, 'Have a kip', () => { game.say('bed'); game.posePlay('curl', 4); game.sound('purr'); });
  if (it.recordCabinet) spot(it.recordCabinet.x, .7, it.recordCabinet.z, .6, 'Look at t\u2019picture', () => { game.say('record'); game.posePlay('tilt', 2.5); });
  // French things to turn his nose up at
  spots.push(...[['fire', .75, 2.3], ['books', 1.7, 4.0], ['guitar', 5.35, 2.95], ['tree', 5.1, .95], ['fridge', 2.85, 7.05], ['toilet', 8.0, 6.9], ['bath', 9.85, 6.4], ['brolly', 6.05, 7.3], ['coats', 6.7, 7.2]].map(([k, x, z]) => game.judgeSpot(k, x, z)));
  if (mirrorSpot) spots.push({ pos: mirrorSpot.clone(), r: .45, label: 'Look in t\u2019mirror', fn: () => { game.say('mirror'); game.enterMirror(); }, once: false, used: false });
  // the front door: too high from the floor, reachable from the console
  const handleW = new THREE.Vector3(); front.handle.getWorldPosition(handleW);
  spots.push({ pos: new THREE.Vector3(handleW.x, 0, handleW.z - .4), r: .55, label: 'Complain at t\u2019door', fn: () => { game.say('tooHigh'); game.meow(); game.objective(UI.objDoor); }, once: false, used: false, floorOnly: true, when: () => !level.flags.open });
  spots.push({ pos: new THREE.Vector3(Math.min(handleW.x - .15, 4.75), .84, handleW.z - .2), r: .35, label: 'Jump for t\u2019handle', fn: () => openDoor(), once: true, used: false, key: 'handle' });
  level.spots = spots;

  // Things to break, scratch, nick and hide in.
  const crimes = new Mischief(game, level);
  if (glass) crimes.knock({ id: 'glass', obj: glass, out: [1, 0], edge: .19, kind: 'glass', breaks: 12, spill: ['#8fa3a3', .13, .3], labels: ['Nudge t\u2019glass', 'Bit more', 'Off it goes'] });
  crimes.knock({ id: 'tower', obj: Props.tower(), at: [.36, 1.08, 2.02], out: [1, 0], edge: .11, stand: [0, 1], kind: 'metal', labels: ['Nudge t\u2019Eiffel Tower', 'Topple it'] });
  const ledge = Props.cockShelf(.54, .28); scene.add(ledge); ledge.position.set(5.8, 1.62, 1.36); ledge.rotation.y = -Math.PI / 2;
  world.add([5.66, 1.58, 1.09], [5.94, 1.62, 1.63], 'shelf');
  crimes.knock({ id: 'cockerel', obj: Props.cockerel(), at: [5.77, 1.62, 1.54], rot: -90, out: [-1, 0], edge: .11, stand: [0, -1], breaks: 16, labels: ['Prod t\u2019cockerel', 'Prod it again', 'See if it flies'] });
  crimes.knock({ id: 'perfume', obj: Props.perfume(), at: [4.42, .84, 7.71], rot: 180, out: [0, -1], edge: .08, stand: [-1, 0], kind: 'glass', breaks: 12, spill: ['#c98a3a', .15, .34], labels: ['Nudge t\u2019perfume', 'Off it goes'] });
  crimes.knock({ id: 'wine', obj: Props.wine(), at: [.75, .9, 7.52], rot: 180, out: [0, -1], edge: .15, kind: 'glass', breaks: 18, spill: ['#2a0209', .4, .9], labels: ['Nudge t\u2019wine', 'Bit more', 'Last orders'] });
  crimes.knock({ id: 'maquette', obj: Props.maquette(), at: [7.24, .78, 4.05], out: [0, -1], edge: .13, stand: [1, 0], kind: 'card', breaks: 18, labels: ['Nudge his homework', 'Bit more', 'Demolish it'] });
  if (it.sofa) crimes.scratch({ id: 'sofa', on: it.sofa.obj, from: [2.92, 2.98], to: [3.2, 2.98], label: 'Scratch t\u2019settee' });
  if (it.armchair) crimes.scratch({ id: 'armchair', on: it.armchair.obj, from: [2.2, .85], to: [1.7, 1.08], label: 'Scratch t\u2019armchair' });
  { const b = Props.cheeseBoard(); b.position.set(2.28, .9, 7.62); b.rotation.y = Math.PI + .25; scene.add(b); b.updateMatrixWorld(true);
    const p = b.localToWorld(new THREE.Vector3(-.075, .016, .014)); crimes.steal({ id: 'camembert', cheese: 'camembert', line: 'nick', at: p.toArray(), rot: 194, floor: .9, label: 'Nick t\u2019cheese' }); }
  crimes.sitBox({ at: [4.75, 2.4], rot: 90 });

  function openDoor() {
    const P = game.player;
    game.say('handle');
    const hangAt = new THREE.Vector3(handleW.x - .05, .6, handleW.z - .17);
    P.yaw = 0;
    P.jumpTo(hangAt, () => {
      P.hang = 1; P.locked = true; P.yaw = 0; level.flags.hanging = true;
      game.sound('handle');
      const t0 = game.time;
      game.anim(() => {
        const k = Math.min(1, (game.time - t0) / 1.4);
        front.handle.rotation.z = -Math.min(1, k * 3) * .6 * front.op.inSign;
        if (k > .3) setDoor(Math.min(.45, (k - .3) / .7 * .45));
        if (k >= 1) {
          P.hang = 0; level.flags.hanging = false; doorTarget.v = .45; front.col.on = false; front.handle.rotation.z = 0;
          // drop down beside the door
          P.jumpTo(new THREE.Vector3(handleW.x - .02, 0, handleW.z - .35), () => { P.yaw = 0; });
          game.say('doorOpen'); game.sound('creak');
          game.cutscene(caughtAtTheDoor(), true);
        }
        return k < 1;
      });
    });
  }

  // He has the door open. So does Théo, from the other side. Up he goes, back he goes, and down on the mat;
  // but Théo is late, and a man who forgets his keys can forget a door.
  const caughtAtTheDoor = () => [
    { t: 0, fn: () => game.camShot([4.75, .34, 5.75], [5.4, .75, 8.4], { slide: [.05, .1, .1] }) },
    { t: 1.6, hush: true, fn: () => {
      owner.root.visible = true; owner.carry = null; owner.reach = 0; owner.walk = 1.2; owner.faceTo = Math.PI; owner.yaw = Math.PI; owner.root.position.set(5.4, 0, 9.3);
      owner.setPath([{ x: 5.4, z: 8.2 }]); owner.lookAt = game.player.pos.clone(); doorTarget.v = 1;
      game.camShot([4.75, .36, 5.8], [5.4, .92, 8.5], { slide: [.05, .1, .1] });
    } },
    { t: 2.5, fn: () => game.say('forgot') },
    { t: 5.0, fn: () => { owner.reach = 1; owner.crouch = .25; } },
    { t: 5.6, hush: true, fn: () => {
      game.stats.caught++; owner.reach = 0; owner.crouch = 0; owner.carry = true; owner.lookAt = null; game.carry(owner); owner.walk = .8; owner.setPath([{ x: 5.38, z: 7.05 }]);
      game.camShot([5.75, 1.28, 5.7], [5.4, 1.24, 7.1], { slide: [0, 0, 0] }); game.say('daddy');
    } },
    { t: 8.4, hush: true, fn: () => { owner.carry = null; owner.reach = .8; game.putDown(5.1, 0, 6.35, 150); game.player.posed = game.player.locked = true; game.cat.setPose('scorn', 6); game.camShot([6.7, .85, 4.95], [5.15, .8, 7.1]); } },
    { t: 9.3, fn: () => { owner.reach = .55; owner.lookAt = new THREE.Vector3(4.6, .9, 7.8); owner.setPath([{ x: 4.95, z: 7.3, face: -40 }]); } },
    { t: 10.4, fn: () => game.sound('keys') },
    { t: 10.9, fn: () => { owner.reach = 0; owner.lookAt = null; game.say('leave4'); owner.setPath([{ x: 5.4, z: 7.5 }, { x: 5.4, z: 8.7 }, { x: 5.4, z: 9.7 }]); owner.walk = 1.4; } },
    { t: 13.4, fn: () => { doorTarget.v = .42; owner.root.visible = false; game.sound('creak'); } },
    { t: 14.2, hush: true, fn: () => {
      owner.setPath([]); owner.root.visible = false; owner.carry = null; doorTarget.v = .42; level.flags.open = true; game.player.posed = game.player.locked = false;
      game.say('ajar'); game.objective(UI.objLeave); game.endIntro();
    } },
  ];

  // Intro: Théo grabs his things and goes.
  level.intro = [
    { t: 0, fn: () => { game.camShot([6.6, 1.35, 4.95], [5.2, .9, 7.4]); owner.setPath([{ x: 5.35, z: 6.2 }, { x: 5.35, z: 6.6, face: 180 }]); owner.lookAt = null; } },
    { t: 1.2, fn: () => game.say('leave1') },
    { t: 1.8, fn: () => { owner.lookAt = game.player.pos.clone(); } },
    { t: 3.0, fn: () => { game.camShot([5.5, .42, 4.72], [4.92, .3, 5.8]); game.player.posed = true; game.cat.setPose('scorn', 4); } },
    { t: 3.3, hush: true, fn: () => { game.camShot([6.6, 1.35, 4.95], [5.2, .9, 7.4]); } },
    { t: 3.4, hush: true, fn: () => game.say('leave2') },
    { t: 5.4, hush: true, fn: () => { owner.lookAt = null; owner.setPath([{ x: 5.3, z: 6.95, face: 0 }]); } },
    { t: 6.6, fn: () => { game.say('leave3'); game.sound('handle'); doorTarget.v = 1; } },
    { t: 7.4, fn: () => owner.setPath([{ x: 5.4, z: 8.4 }, { x: 5.4, z: 9.4 }]) },
    { t: 9.0, fn: () => { doorTarget.v = 0; } },
    { t: 9.8, fn: () => { game.sound('slam'); owner.root.visible = false; } },
    { t: 10.6, hush: true, fn: () => { owner.root.visible = false; setDoor(doorTarget.v = 0); game.player.place(4.95, 0, 5.6, 8); game.player.posed = false; game.say('plan'); game.say('hint'); game.endIntro(); } },
  ];

  // The end of every escape: the two of them on the sofa, and only one of them pleased about it.
  level.homecoming = [
    { t: 0, fn: () => {
      crimes.restore(); level.flags.fire = true;
      const s = it.sofa, P = game.player;
      owner.carry = null; owner.look = { ...owner.look, hands: null }; owner.crouch = .43; owner.seat = .43; owner.root.position.set(s.x - .08, 0, s.z + .42); owner.yaw = owner.faceTo = -Math.PI / 2; owner.root.visible = true;
      P.place(s.x - .12, .43, s.z - .3, -78); P.posed = P.locked = true; game.cat.setPose('sulk', 50);
      owner.lookAt = P.pos.clone().setY(.18); game.camShot([s.x - 1.35, .86, s.z - .85], [s.x, .76, s.z + .02], { slide: [.1, -.02, .05] });
    } },
    { t: 1.4, fn: () => { if (game.stats.mischief.size > 1) game.say('damage'); game.say(game.plan?.home || 'coda1'); owner.reach = .55; if (game.plan?.id === 'quai') readCard();  } },
    // and then a selfie, for his followers: the photo at the end is the one he takes
    { t: 3.4, hush: true, fn: () => { owner.held?.removeFromParent(); owner.held = owner.lookAt = null; owner.reach = 0; owner.selfie = true; game.say(game.retort(AIRS.sofa)[0]); } },
    { t: 4.4, hush: true, fn: () => { const s = it.sofa, at = [s.x - 1.15, 1.2, s.z - .22]; owner.selfie = 'snap'; owner.mood = 'delighted'; owner.lookAt = new THREE.Vector3(...at); game.sound('shutter'); game.camShot(at, [s.x, .88, s.z + .08], { slide: [0, 0, 0] }); } },
    { t: 5.3, fn: () => game.finish() },
  ];

  // Cilla got home: there is a postcard, and he reads it.
  const readCard = () => {
    const card = owner.held = postcard(NAME), eye = new THREE.Vector3(); owner.body.add(card); owner.reach = 0; owner.lookAt = eye;
    game.anim(() => { card.getWorldPosition(eye); return owner.held === card; });
  };

  const lit = homeLive(game, level, [.2, .2, 2.3]);   // the fire, once he is back
  const free = g => !g.player.locked && !g.player.arc;
  level.update = (dt) => {
    owner.update(dt); for (const s of shafts) s.tick(game.time); crimes.update(dt); lit(dt);
    if (!level.flags.hanging && Math.abs(doorTarget.v - front.open) > .001) setDoor(front.open + (doorTarget.v - front.open) * Math.min(1, dt * 3));
    // the mirror only reflects when Pépin is near, to keep phones smooth
    if (reflector) reflector.visible = game.mode === 'mirror' || game.camera.position.distanceTo(mirrorSpot) < 3.2 && game.camera.position.z > mirrorSpot.z - .2;
    // out of the door
    if (level.flags.open && game.player.pos.z > handleW.z + .2) game.next('lobby');
  };

  // Watch-me-play route: explore a little, look in the mirror, knock the glass off, then the door.
  level.autopilot = [
    { wait: .8 },
    { go: [5.0, 4.0] }, { go: [4.5, 3.85] }, { go: [3.0, 3.75] }, { go: [2.92, 3.1] },
    { jump: [2.62, .43, 2.42] }, { wait: .4 }, ...[0, 1, 2].flatMap(() => [{ act: true }, { wait: .1 }, { until: free }, { wait: .15 }]), { wait: 1.4 },
    { jump: [2.9, 0, 2.95] }, { wait: .3 }, { act: true }, { wait: .1 }, { until: free }, { wait: .6 }, { act: true }, { wait: .1 }, { until: free }, { wait: .8 },
    { go: [2.95, 3.6] }, { go: [4.7, 3.6] }, { go: [4.75, 2.95] }, { act: true }, { wait: 4.6 }, { act: true }, { wait: .9 }, { go: [4.7, 4.35] }, { go: [5.83, 5.33] }, { act: true }, { wait: 6.5 },
    { fn: g => g.exitMirror() }, { wait: .5 },
    { go: [4.9, 6.1] }, { go: [4.2, 7.0] }, { wait: .3 },
    { jump: [3.68, .5, 7.1] }, { wait: .4 },
    { jump: [4.3, .84, 7.78] }, { wait: .3 },
    { go: [4.72, 7.8], r: .08 }, { wait: .3 }, { act: true },
    { until: g => g.level.flags.open && !g.player.arc && !g.player.locked },
    { wait: .6 }, { go: [5.32, 7.8] }, { go: [5.35, 8.7] },
  ];
  return level;
}
