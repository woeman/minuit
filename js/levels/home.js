// Level 1: the apartment. Théo leaves for work; Pépin works out how to open the front door.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import L from '../../data/apartment.js';
import { buildApartment } from '../apartment.js';
import { World } from '../world.js';
import { Human, PEOPLE } from '../human.js';
import { lights } from './common.js';
import { box, rbox, cyl, lathe } from '../props.js';
import { std, M } from '../materials.js';
import { LINES, UI } from '../lines.js';

export function build(game) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#cfd8dc');
  const world = new World();
  const { group, tags } = buildApartment(L, world);
  scene.add(group);
  const B = tags.bounds;

  // Morning light through the street windows, plus a soft fill in each room.
  const { sun, hemi } = lights(scene, { sunPos: [1.5, 8.5, -7.5], sunAt: [4, 0, 3.5], sunI: 3.4, hemi: .75, sky: '#e9eef2', ground: '#7a5a40', shadowSize: 8, mapSize: game.low ? 1024 : 2048 });
  for (const r of L.rooms) {
    const p = new THREE.PointLight('#ffe9cf', r.w * r.d > 10 ? 3.2 : 1.6, Math.max(r.w, r.d) * 1.6, 1.2);
    p.position.set(r.x + r.w / 2, B.ceiling - .5, r.z + r.d / 2); scene.add(p);
  }
  // soft beams of light from the windows
  const beamMat = new THREE.MeshBasicMaterial({ color: '#fff1d6', transparent: true, opacity: .055, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  for (const id of ['fenetre1', 'fenetre2', 'fenetre3']) {
    const o = tags.doors[id]; if (!o) continue;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(o.w, 2.6, 3.2), beamMat);
    beam.position.set(o.mid, 1.3, 1.1); beam.rotation.x = -.62; beam.position.z = 1.45; beam.position.y = 1.0;
    scene.add(beam);
  }

  // The tall mirror in the hall gets a real reflection.
  const mirror = tags.items.miroir?.tag?.mirror;
  let reflector = null;
  if (mirror && game.renderer) {
    const res = game.low ? 384 : 768;
    reflector = new Reflector(new THREE.PlaneGeometry(mirror.w, mirror.h), { textureWidth: res, textureHeight: Math.round(res * mirror.h / mirror.w), color: 0xc7c4bc, clipBias: .003 });
    reflector.position.set(0, mirror.y, .03);
    mirror.group.add(reflector);
  }
  // Quiet traces of Théo and Pépin. Nothing here is explained.
  const story = new THREE.Group(); scene.add(story);
  // a spare red collar in the empty key dish
  const collar = new THREE.Mesh(new THREE.TorusGeometry(.035, .008, 8, 16), std('#9e2a2b', { roughness: .6 }));
  collar.rotation.x = Math.PI / 2; collar.position.set(4.55, .86, 7.8); story.add(collar);
  // a small photo of a black cat, turned toward the pillow
  const frame = rbox(.12, .16, .02, .005, M.darkWood(), 10.55, .58, .82, story);
  frame.rotation.y = .4;
  box(.09, .12, .005, std('#1a1a1a'), 10.55, .6, .83, story).rotation.y = .4;
  box(.03, .025, .004, std('#e0a84a'), 10.56, .64, .835, story).rotation.y = .4;
  // a drawing of a facade, with a small black mark on the ledge
  const plan = box(.28, .004, .2, std('#f4f0e6'), 7.35, .765, 4.05, story);
  plan.rotation.y = .2;
  box(.08, .005, .01, std('#cbbfa6'), 7.35, .77, 4.12, story);
  box(.012, .006, .01, std('#111'), 7.38, .772, 4.12, story);
  // a card on the fridge, and a shopping list with one word underlined
  box(.09, .12, .004, std('#f7f1e4'), 3.12, 1.15, 7.33, story);
  box(.06, .012, .003, std('#3a3a3a'), 3.12, 1.18, 7.328, story);
  box(.11, .14, .004, std('#fffdf6'), 2.88, 1.05, 7.33, story);
  box(.07, .008, .003, std('#9e2a2b'), 2.88, 1.02, 7.328, story);
  // a grey jumper on the sofa, worn in one corner
  const jumper = rbox(.38, .06, .28, .03, std('#6a7380', { roughness: .95 }), 3.85, .48, 2.15, story);
  jumper.rotation.y = -.3;
  // a lint roller by the door, dark with fur
  cyl(.018, .018, .12, std('#d8d2c6'), 6.35, .02, 7.55, story, 10).rotation.z = Math.PI / 2;
  cyl(.02, .02, .08, std('#2a2a2a'), 6.35, .02, 7.55, story, 10).rotation.z = Math.PI / 2;

  const mirrorItem = tags.items.miroir;
  const mirrorSpot = mirrorItem ? new THREE.Vector3(mirrorItem.x, 0, mirrorItem.z + .55) : null;

  // Théo, who is about to leave.
  const owner = new Human(PEOPLE.owner); owner.role = 'owner';
  owner.root.position.set(5.3, 0, 5.2); owner.yaw = Math.PI;
  scene.add(owner.root);
  const front = tags.front;
  const doorTarget = { v: 0 };
  const setDoor = (k) => { front.open = k; front.pivot.rotation.y = front.op.inSign * k * 95 * Math.PI / 180; };

  const level = {
    id: 'home', scene, world, blockers: tags.camBlockers,
    camOpts: { ceiling: B.ceiling, floor: 0 },
    spawn: { x: 4.95, y: 0, z: 5.75, rot: 160 },
    objective: UI.objHome, humans: [], folk: [owner], tags, reflector, mirrorSpot, owner,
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
  // more small things, using furniture already in the flat
  if (it.catTree) spot(it.catTree.x - .45, 0, it.catTree.z + .15, .5, 'Faire ses griffes', () => { game.say('doTree'); game.posePlay('stretch', 2); game.sound('scratch'); });
  spot(2.15, 0, 1.2, .5, 'S\u2019asseoir', () => { game.say('doArm'); game.posePlay('sit', 2.5); });
  spot(5.15, 0, 3.05, .5, 'Sentir la guitare', () => { game.say('doGuit'); game.posePlay('tilt', 2.2); });
  if (it.fridge) spot(it.fridge.x - .5, 0, it.fridge.z - .45, .5, 'Sentir le frigo', () => { game.say('doFridge'); game.posePlay('tilt', 2.2); });
  spot(6.9, 0, 3.15, .5, 'Sentir le linge', () => { game.say('doBasket'); game.posePlay('loaf', 2.4); game.sound('purr'); });
  spot(3.0, 0, .72, .5, 'Se chauffer', () => { game.say('doRad'); game.posePlay('loaf', 3); game.sound('purr'); });
  if (it.umbrellaStand) {
    const umb = it.umbrellaStand.obj;
    spot(it.umbrellaStand.x - .4, 0, it.umbrellaStand.z - .35, .45, 'Renverser le parapluie', () => {
      game.say('doUmb'); game.sound('clink');
      const t0 = game.time;
      game.anim(() => { const k = Math.min(1, (game.time - t0) / .7); umb.rotation.z = k * .9; umb.position.x = it.umbrellaStand.x + k * .12; return k < 1; });
    });
  }
  spot(6.15, 0, 7.45, .5, 'Sentir le manteau', () => { game.say('doCoat'); game.posePlay('tilt', 2.2); });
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

  // One extra goodbye line, chosen fresh each game. The rest of Théo's new lines stay unused here.
  const extras = ['ppl01', 'ppl02', 'ppl03', 'ppl04', 'ppl05', 'ppl06'];
  const goodbye = ['leave1', extras[Math.floor(Math.random() * extras.length)], 'leave2', 'leave3'];
  const lineSecs = key => Math.max(2.2, LINES[key].fr.length * .055 + 1);
  let goodbyeAt = 0.6, goodbyeEnd = 0.6;
  for (const key of goodbye) { goodbyeEnd += lineSecs(key); }
  level.goodbye = goodbye;
  level.flags.talkOff = true;

  // Intro: Théo grabs his things and goes. His lines finish before the door shuts.
  level.intro = [
    { t: 0, fn: () => { game.camShot([6.6, 1.35, 4.95], [5.2, .9, 7.4]); owner.setPath([{ x: 5.35, z: 6.2 }, { x: 5.35, z: 6.6, face: 180, wait: 8 }]); owner.lookAt = null; } },
    { t: 0.6, fn: () => game.say(goodbye[0]) },
    { t: 2.2, fn: () => { owner.lookAt = game.player.pos.clone(); } },
    { t: goodbyeAt + lineSecs(goodbye[0]), fn: () => game.say(goodbye[1]) },
    { t: goodbyeAt + lineSecs(goodbye[0]) + lineSecs(goodbye[1]), fn: () => game.say(goodbye[2]) },
    { t: goodbyeAt + lineSecs(goodbye[0]) + lineSecs(goodbye[1]) + lineSecs(goodbye[2]), fn: () => { game.say(goodbye[3]); owner.lookAt = null; game.sound('handle'); doorTarget.v = 1; } },
    { t: goodbyeEnd + 0.15, fn: () => owner.setPath([{ x: 5.4, z: 8.4 }, { x: 5.4, z: 9.4 }]) },
    { t: goodbyeEnd + 0.35, fn: () => { doorTarget.v = 0; } },
    { t: goodbyeEnd + 1.1, fn: () => { game.sound('slam'); owner.root.visible = false; game.hush('owner'); level.flags.talkOff = false; } },
    { t: goodbyeEnd + 1.6, fn: () => { game.say('think1'); game.endIntro(); } },
    { t: goodbyeEnd + 4.2, fn: () => game.say('think2') },
  ];

  level.update = (dt) => {
    owner.update(dt);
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
