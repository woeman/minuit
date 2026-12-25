// Level 1: the apartment. Théo leaves for work; Pépin works out how to open the front door.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import L from '../../data/apartment.js';
import { buildApartment } from '../apartment.js';
import { World } from '../world.js';
import { Human, PEOPLE } from '../human.js';
import { lights, shaft } from './common.js';
import { sky } from '../town.js';
import { HOME_MODELS } from '../props.js';
import { UI } from '../lines.js';

export const MODELS = [...HOME_MODELS];

export function build(game) {
  const scene = new THREE.Scene();
  const world = new World();
  const { group, tags } = buildApartment(L, world);
  scene.add(group);
  const B = tags.bounds;

  // Morning sun through the street windows. Everything it bounces off is in art/light/home.bin.
  const SUN = [-2.5, 5.5, -8];
  lights(scene, { sun: '#ffe9cc', sunPos: [4 + SUN[0] * 1.6, 1 + SUN[1] * 1.6, 2.5 + SUN[2] * 1.6], sunAt: [4, 1, 2.5], sunI: 17, hemi: 2, sky: '#e9eef2', ground: '#7a5a40', shadowSize: 7.5, mapSize: game.low ? 2048 : 4096 });
  sky(scene, { sun: SUN });
  const shafts = [];
  for (const id of ['fenetre1', 'fenetre2', 'fenetre3']) { const o = tags.doors[id]; if (o) shafts.push(shaft(scene, [o.mid, .5 + (o.h - .5) / 2, -.05], o.w - .16, o.h - .55, SUN)); }

  // The tall mirror in the hall gets a real reflection.
  const mirror = tags.items.miroir?.tag?.mirror;
  let reflector = null;
  if (mirror && game.renderer) {
    const res = game.low ? 512 : 1024;
    reflector = new Reflector(new THREE.PlaneGeometry(mirror.w, mirror.h), { textureWidth: res, textureHeight: Math.round(res * mirror.h / mirror.w), color: 0xc7c4bc, clipBias: .003 });
    reflector.position.set(0, mirror.y, .03);
    mirror.group.add(reflector);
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
    light: { exposure: 1.2, adapt: .32, sun: SUN, sky: 2.3, lamps: L.items.filter(i => i.type === 'pendant' && i.on).map(i => ({ pos: [i.x, B.ceiling - Math.max(i.drop || .9, .75) + .1, i.z], color: [1, .86, .7], power: i.x > 7.5 ? 4 : 6.5, r: .17 })), box: [[-.5, 0, -1.5], [11.5, 3.12, 10.9]], cell: .125, probes: L.rooms.map(r => ({ pos: [r.x + r.w / 2 + (r.id === 'salon' ? .9 : 0), 1.45, r.z + r.d / 2 + (r.id === 'salon' ? 1.1 : 0)], min: [r.x, 0, r.z], max: [r.x + r.w, B.ceiling, r.z + r.d] })).concat({ pos: [5, 3, -5] }) },
    flags: {},
  };

  // Things to do around the flat.
  const it = tags.items;
  const ct = it.coffeeTable, glass = ct?.tag?.glass;
  const spots = [];
  const spot = (x, y, z, r, label, fn, once = true) => spots.push({ pos: new THREE.Vector3(x, y, z), r, label, fn, once, used: false });
  if (glass) {
    const gp = new THREE.Vector3(); glass.getWorldPosition(gp);
    spot(gp.x, .43, gp.z, .45, 'Pousser le verre', () => {
      game.say('glass');
      const t0 = game.time, start = glass.position.clone();
      game.anim(t => { // tip over the edge and fall
        const k = Math.min(1, (game.time - t0) / .9);
        glass.rotation.z = -k * 1.6; glass.position.x = start.x + k * .22; glass.position.y = start.y - Math.max(0, k - .3) / .7 * .43;
        return k < 1;
      });
      game.sound('clink');
    });
  }
  if (it.bowls) spot(it.bowls.x, 0, it.bowls.z, .5, 'Manger', () => { game.say('bowl'); game.posePlay('loaf', 2.5); game.sound('crunch'); });
  spot(1.6, 0, .45, .7, 'Regarder dehors', () => { game.say('window'); game.posePlay('sit', 3); game.sound('coo'); });
  spot(4.4, 0, .45, .7, 'Regarder dehors', () => { game.say('window'); game.posePlay('sit', 3); game.sound('coo'); });
  if (it.bed) spot(it.bed.x, .6, it.bed.z, 1.1, 'Faire une sieste', () => { game.say('bed'); game.posePlay('curl', 4); game.sound('purr'); });
  if (it.sofa) spot(it.sofa.x - .5, 0, it.sofa.z, .7, 'Faire ses griffes', () => { game.say('scratch'); game.posePlay('stretch', 2); game.sound('scratch'); });
  if (it.recordCabinet) spot(it.recordCabinet.x, .7, it.recordCabinet.z, .6, 'Sentir les disques', () => { game.say('record'); game.posePlay('tilt', 2.5); });
  if (mirrorSpot) spots.push({ pos: mirrorSpot.clone(), r: .45, label: 'Se regarder dans le miroir', fn: () => { game.say('mirror'); game.enterMirror(); }, once: false, used: false });
  // the front door: too high from the floor, reachable from the console
  const handleW = new THREE.Vector3(); front.handle.getWorldPosition(handleW);
  spots.push({ pos: new THREE.Vector3(handleW.x, 0, handleW.z - .4), r: .55, label: 'Miauler à la porte', fn: () => { game.say('tooHigh'); game.meow(); game.objective(UI.objDoor); }, once: false, used: false, floorOnly: true });
  spots.push({ pos: new THREE.Vector3(Math.min(handleW.x - .15, 4.75), .84, handleW.z - .2), r: .35, label: 'Sauter sur la poignée', fn: () => openDoor(), once: true, used: false, key: 'handle' });
  level.spots = spots;

  function openDoor() {
    const P = game.player;
    game.say('handle');
    const hangAt = new THREE.Vector3(handleW.x - .05, .6, handleW.z - .17);
    P.yaw = 0;
    P.jumpTo(hangAt, () => {
      P.hang = 1; P.locked = true; P.yaw = 0;
      game.sound('handle');
      const t0 = game.time;
      game.anim(() => {
        const k = Math.min(1, (game.time - t0) / 1.4);
        front.handle.rotation.z = -Math.min(1, k * 3) * .6 * front.op.inSign;
        if (k > .3) setDoor(Math.min(.45, (k - .3) / .7 * .45));
        if (k >= 1) {
          P.hang = 0; front.col.on = false; front.handle.rotation.z = 0;
          // drop down beside the door
          P.jumpTo(new THREE.Vector3(handleW.x - .02, 0, handleW.z - .35), () => { P.locked = false; P.yaw = 0; });
          game.say('doorOpen'); game.objective(UI.objHall); level.flags.open = true;
          game.sound('creak');
        }
        return k < 1;
      });
    });
  }

  // Intro: Théo grabs his things and goes.
  level.intro = [
    { t: 0, fn: () => { game.camShot([6.6, 1.35, 4.95], [5.2, .9, 7.4]); owner.setPath([{ x: 5.35, z: 6.2 }, { x: 5.35, z: 6.6, face: 180, wait: 3.8 }]); owner.lookAt = null; } },
    { t: 1.2, fn: () => game.say('leave1') },
    { t: 2.2, fn: () => { owner.lookAt = game.player.pos.clone(); } },
    { t: 3.4, fn: () => game.say('leave2') },
    { t: 5.4, fn: () => { owner.lookAt = null; owner.setPath([{ x: 5.4, z: 7.45, face: 0 }]); } },
    { t: 6.6, fn: () => { game.say('leave3'); game.sound('handle'); doorTarget.v = 1; } },
    { t: 7.4, fn: () => owner.setPath([{ x: 5.4, z: 8.4 }, { x: 5.4, z: 9.4 }]) },
    { t: 9.0, fn: () => { doorTarget.v = 0; } },
    { t: 9.8, fn: () => { game.sound('slam'); owner.root.visible = false; } },
    { t: 10.6, fn: () => { game.say('think1'); game.endIntro(); } },
    { t: 14.5, fn: () => game.say('think2') },
  ];

  level.update = (dt) => {
    owner.update(dt); for (const s of shafts) s.tick(game.time);
    if (!level.flags.open) {
      const k = front.open + (doorTarget.v - front.open) * Math.min(1, dt * 3);
      if (Math.abs(doorTarget.v - front.open) > .001) setDoor(k);
    }
    // the mirror only reflects when Pépin is near, to keep phones smooth
    if (reflector) reflector.visible = game.mode === 'mirror' || game.camera.position.distanceTo(mirrorSpot) < 3.2 && game.camera.position.z > mirrorSpot.z - .2;
    // out of the door
    if (level.flags.open && game.player.pos.z > handleW.z + .2) game.next('lobby');
  };

  // Watch-me-play route: explore a little, look in the mirror, knock the glass off, then the door.
  level.autopilot = [
    { wait: .8 },
    { go: [5.0, 4.0] }, { go: [4.5, 3.85] }, { go: [3.0, 3.75] }, { go: [2.92, 3.1] },
    { jump: [2.62, .43, 2.42] }, { wait: .4 }, { act: true }, { wait: 1.6 },
    { go: [2.35, 2.55], r: .2 }, { wait: .3 },
    { fn: g => g.player.jumpTo(new THREE.Vector3(2.0, 0, 2.95)) }, { wait: .9 },
    { go: [3.2, 3.7] }, { go: [4.7, 4.35] }, { go: [5.83, 5.33] }, { act: true }, { wait: 9.5 },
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
