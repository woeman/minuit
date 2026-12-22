// Level 5: Théo's office. Up onto the planter, up onto the window ledge, knock on the glass.
import * as THREE from 'three';
import { World } from '../world.js';
import { Human, PEOPLE } from '../human.js';
import { lights, facade, streetLamp, tree, planter, sky, sign } from './common.js';
import { box, rbox, cyl, lathe, desk, bistroChair, plant, picture } from '../props.js';
import { std, M, pavementTex, asphaltTex, stoneTex, plasterTex, herringboneTex, tex } from '../materials.js';
import { UI } from '../lines.js';

export function build(game) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#e3e2da', 25, 80);
  const world = new World();
  const g = new THREE.Group(); scene.add(g);
  sky(scene, '#8ab8de', '#f3e2c8');
  const blockers = [];

  const pave = new THREE.Mesh(new THREE.PlaneGeometry(40, 6), std('#a39d94', { map: tex(pavementTex(), 20, 3) }));
  pave.rotation.x = -Math.PI / 2; pave.position.set(0, 0, -2.5); pave.receiveShadow = true; g.add(pave);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(40, 9), std('#3d3c3b', { map: tex(asphaltTex(), 14, 3) })); road.rotation.x = -Math.PI / 2; road.position.set(0, -.12, -10); g.add(road);
  world.add([-20, 0, -5.4], [20, 1, -5.3], 'kerb'); // keep Pépin on the pavement

  // The office: a stone building with a big glass front on the ground floor.
  const bld = facade(16, { seed: 31, floors: 6 }); bld.position.set(1, 3.1, .35); bld.rotation.y = Math.PI; g.add(bld);
  const glassM = new THREE.MeshPhysicalMaterial({ color: '#dbe8ec', transparent: true, opacity: .16, roughness: .03, metalness: .1 });
  const frameM = std('#2b2f33', { metalness: .6, roughness: .35 });
  // wall below and above the glass, and the ledge
  box(9, .6, .35, std('#cbbfa6', { map: tex(stoneTex(), 4, .5) }), .5, 0, .18, g);
  box(9, 1.2, .35, std('#cbbfa6', { map: tex(stoneTex(), 4, .5) }), .5, 3.0, .18, g);
  const ledge = rbox(9, .06, .34, .015, std('#ddd3be', { roughness: .5 }), .5, .6, -.12, g);
  world.add([-4, 0, -.29], [5, .62, .35], 'ledge');
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.4), glassM); gl.position.set(.5, 1.8, .1); g.add(gl);
  for (let x = -4; x <= 5; x += 1.5) box(.07, 2.4, .1, frameM, x, .6, .1, g);
  world.add([-4, .6, .05], [5, 3.0, .15], 'glass');
  // The front stays solid to walk into, but the window opening does not hide the ledge.
  world.add([-20, 0, .3], [-4, 4, 1], 'wall');
  world.add([5, 0, .3], [20, 4, 1], 'wall');
  world.add([-4, 0, .3], [5, .58, 1], 'wall');
  world.add([-4, 3.0, .3], [5, 4, 1], 'wall');
  const sg = sign('Atelier Morel · Architecture', { w: 3.6, h: .4, bg: '#1d1f22', fg: '#e9e2d0', border: false, size: .45 }); sg.position.set(.5, 3.5, -.02); sg.rotation.y = Math.PI; g.add(sg);
  // the door
  const door = new THREE.Group(); door.position.set(6.2, 0, .1); g.add(door);
  box(1.3, 2.6, .08, frameM, 0, 0, 0, door);
  const dg = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.4), glassM); dg.position.set(0, 1.3, -.05); door.add(dg);
  // inside: warm room, desks, Théo with his back to the window
  const room = new THREE.Group(); g.add(room);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), std('#9a6a42', { map: tex(herringboneTex(), 6, 4), roughness: .4 })); fl.rotation.x = -Math.PI / 2; fl.position.set(.5, .01, 3.2); room.add(fl);
  box(10, 3.2, .1, std('#ece4d6', { map: plasterTex('#ece4d6', 'office') }), .5, 0, 6.2, room);
  box(.1, 3.2, 6, std('#ece4d6'), -4.5, 0, 3.2, room); box(.1, 3.2, 6, std('#ece4d6'), 5.5, 0, 3.2, room);
  box(10, .1, 6, std('#f3efe6'), .5, 3.1, 3.2, room);
  for (const [x, z, r] of [[1.4, 1.9, 0], [-2.2, 2.4, 0], [3.8, 3.6, 0]]) { const d = desk({ w: 1.4 }); d.g.position.set(x, 0, z); d.g.rotation.y = r; room.add(d.g); }
  const pl = plant({ h: 1.6, leaves: 12, potR: .22, potH: .4, seed: 77 }); pl.g.position.set(-3.8, 0, 1.0); room.add(pl.g);
  const pic = picture({ w: 1.4, h: .9, y: 1.4, seed: 2 }); pic.g.position.set(.5, 0, 6.1); pic.g.rotation.y = Math.PI; room.add(pic.g);
  const lamp = new THREE.PointLight('#ffe2b8', 4, 9, 1.2); lamp.position.set(.5, 2.8, 3); scene.add(lamp);
  // under Théo's desk: a folded jumper and a small bed, kept just in case
  rbox(.4, .08, .32, .03, std('#6a7380', { roughness: .95 }), 1.4, .02, 2.15, room);
  const nest = lathe([[0, 0], [.16, 0], [.18, .05], [.14, .07], [0, .05]], std('#c9b79a', { roughness: .9 }), 1.15, 0, 2.35, room, 16);
  // a photo of a black cat on his desk, and a spare collar by the glass
  box(.08, .1, .015, M.darkWood(), 1.55, .78, 1.72, room);
  box(.06, .07, .004, std('#1a1a1a'), 1.55, .8, 1.71, room);
  const spare = new THREE.Mesh(new THREE.TorusGeometry(.03, .007, 8, 14), std('#9e2a2b'));
  spare.rotation.x = Math.PI / 2; spare.position.set(1.7, .64, .05); room.add(spare);
  // planter under the window: the first step up
  const pt = planter(1.4, .45); pt.position.set(1.4, 0, -.7); g.add(pt);
  world.add([.7, 0, -.93], [2.1, .45, -.47], 'planter');
  for (const x of [-9, 10]) { const t = tree(x + 50); t.position.set(x, 0, -4.6); g.add(t); world.add([x - .2, 0, -4.8], [x + .2, 3, -4.4], 'tree'); }
  for (const x of [-4, 13]) { const l = streetLamp(); l.position.set(x, 0, -4.9); g.add(l); }
  const stop = sign('38', { w: .45, h: .45, bg: '#1f7a7a', fg: '#fff', size: .6 }); stop.position.set(-9, 2.6, -4.9); stop.rotation.y = Math.PI; g.add(stop);
  cyl(.04, .04, 2.4, frameM, -9, 0, -4.9, g, 8);

  lights(scene, { sunPos: [-8, 12, -10], sunAt: [0, 0, 0], sunI: 2.8, hemi: .85, shadowSize: 12, mapSize: game.low ? 1024 : 2048 });

  const owner = new Human(PEOPLE.owner); owner.role = 'owner';
  owner.crouch = .45; owner.root.position.set(1.4, 0, 2.55); owner.yaw = 0; owner.faceTo = 0;
  const ines = new Human(PEOPLE.colleague); ines.role = 'colleague'; ines.crouch = .45; ines.root.position.set(-2.2, 0, 3.05); ines.yaw = 0; ines.faceTo = 0;
  scene.add(owner.root, ines.root);

  const level = {
    id: 'office', scene, world, blockers, camOpts: { floor: 0 },
    spawn: { x: -8.4, y: 0, z: -3.6, rot: 70 },
    objective: UI.objOffice, humans: [ines], folk: [owner, ines], flags: {},
  };
  ines.range = 6; ines.fov = 80 * Math.PI / 180; ines.blind = true;
  let glance = 0;
  const ledgeLook = new THREE.Vector3(1.4, .9, -.05);
  level.spots = [
    { pos: new THREE.Vector3(1.4, .62, -.12), r: .5, label: 'Taper à la vitre', once: true, used: false, fn: () => reunion() },
    { pos: new THREE.Vector3(1.4, 0, -1.2), r: .5, label: 'Sentir le bac', once: true, used: false, fn: () => { game.say('doPlantO'); game.posePlay('tilt', 2); } },
    { pos: new THREE.Vector3(6.2, 0, -.7), r: .55, label: 'Regarder la porte', once: true, used: false, fn: () => { game.say('doDoorO'); game.posePlay('sit', 2.3); } },
    { pos: new THREE.Vector3(-4, 0, -4.35), r: .5, label: 'Regarder le lampadaire', once: true, used: false, fn: () => { game.say('doLampO'); game.posePlay('sit', 2); } },
  ];

  function reunion() {
    level.flags.talkOff = true;
    const P = game.player;
    P.locked = true; P.posed = true; game.cat.setPose('meerkat', 5);
    game.say('tap'); game.sound('tap');
    game.cutscene([
      { t: .2, fn: () => game.camShot([3.2, 1.2, -2.8], [1.4, 1.0, .5]) },
      { t: 1.2, fn: () => { owner.faceTo = Math.PI; owner.crouch = 0; } },
      { t: 2.2, fn: () => { game.cat.setPose('meow', 6); game.meow(); } },
      { t: 3.0, fn: () => { owner.setPath([{ x: 3.6, z: 1.2 }, { x: 6.2, z: .6 }, { x: 6.2, z: -.6 }, { x: 2.0, z: -.75, face: 180 }]); owner.walk = 1.9; } },
      { t: 6.0, fn: () => { game.camShot([-.2, 1.15, -2.6], [1.6, .9, -.3]); } },
      { t: 7.2, fn: () => { owner.lookAt = P.pos.clone(); game.say('what'); game.sound('gasp'); } },
      { t: 10.4, fn: () => { ines.crouch = 0; ines.faceTo = Math.PI; ines.setPath([{ x: 3.8, z: 1.0 }, { x: 6.1, z: .3, face: 200 }]); } },
      { t: 11.2, fn: () => { owner.reach = 1; owner.crouch = .25; } },
      { t: 12.4, fn: () => { game.say('ines'); } },
      { t: 13.0, fn: () => { owner.carry = true; owner.reach = 0; owner.crouch = 0; game.carry(owner); } },
      { t: 15.4, fn: () => { game.say('home'); game.camShot([.8, 1.6, -3.4], [2.4, 1.2, -.6]); } },
      { t: 18.6, fn: () => { owner.lookAt = null; owner.setPath([{ x: -2, z: -2.6 }, { x: -9, z: -3.6 }]); owner.walk = 1.1; game.say('end'); } },
      { t: 21.5, fn: () => game.finish() },
    ]);
  }

  level.update = (dt) => {
    owner.update(dt); ines.update(dt);
    if (game.mode !== 'play') return;
    glance += dt;
    // She warns, then turns toward the window. A cat left on the ledge can be noticed.
    const cycle = glance < 9 ? -1 : (glance - 9) % 12;
    level.flags.lookWarn = 0;
    if (cycle < 0 || cycle >= 5.2) {
      ines.blind = true; ines.faceTo = 0; ines.crouch = .45; ines.lookAt = null;
      if (cycle >= 5.2) level.flags.lookSaid = false;
    } else if (cycle < 1.6) {
      ines.blind = true; ines.faceTo = 0; ines.crouch = .2; ines.lookAt = null;
      level.flags.lookWarn = .55;
      if (!level.flags.lookSaid) { level.flags.lookSaid = true; game.say('inesLook'); }
    } else {
      ines.blind = false; ines.crouch = 0; ines.lookAt = ledgeLook;
      ines.faceTo = Math.atan2(ledgeLook.x - ines.root.position.x, ledgeLook.z - ines.root.position.z);
    }
  };
  level.intro = [
    { t: 0, fn: () => game.camShot([-6.2, 1.0, -4.6], [1.4, 1.1, .6]) },
    { t: .6, fn: () => game.say('office1') },
    { t: 3.2, fn: () => game.endIntro() },
  ];
  level.autopilot = [
    { wait: .5 }, { go: [-3, -2.0] }, { go: [1.3, -1.2] },
    { jump: [1.35, .45, -.7] }, { wait: .4 }, { jump: [1.4, .62, -.13] }, { wait: .5 }, { act: true }, { wait: 30 },
  ];
  return level;
}
