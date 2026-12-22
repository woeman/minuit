// Level 2: the building's hall. The concierge watches from her lodge; Pépin waits for someone to open the big door.
import * as THREE from 'three';
import { World } from '../world.js';
import { Human, PEOPLE } from '../human.js';
import { lights, sign, facade, sky } from './common.js';
import { box, rbox, cyl, lathe, plant, chair } from '../props.js';
import { M, std, lobbyTileTex, marbleTex, plasterTex, tex, pavementTex } from '../materials.js';
import { UI } from '../lines.js';
import { canHear } from '../chatter.js';

const X0 = -3, X1 = 3, Z0 = 0, Z1 = 12, C = 4.2;

export function build(game) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#c7d0d6');
  const world = new World();
  const blockers = [];
  const g = new THREE.Group(); scene.add(g);
  const wallM = std('#e3d3b4', { map: plasterTex('#e3d3b4', 'hall'), roughness: .9 });
  const dado = std('#cbb894', { map: tex(marbleTex('#d8c7a4', '120,95,60', 'faux'), 3, 1), roughness: .3 });
  const trim = std('#efe6d4', { roughness: .5 });

  // floor and ceiling
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), std('#e8e4dc', { map: tex(lobbyTileTex(), (X1 - X0) / 1.2, (Z1 - Z0) / 1.2), roughness: .25 }));
  fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 6); fl.receiveShadow = true; g.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), std('#efe8da')); ce.rotation.x = Math.PI / 2; ce.position.set(0, C, 6); ce.castShadow = true; g.add(ce);
  // a runner from the stairs to the door
  const run = new THREE.Mesh(new THREE.BoxGeometry(1.1, .01, 8.6), std('#7a2424', { roughness: 1 })); run.position.set(-.2, .005, 4.6); run.receiveShadow = true; g.add(run);

  const wall = (x0, z0, x1, z1, y0 = 0, y1 = C, mat = wallM, t = .3) => {
    const alongX = z0 === z1, len = alongX ? x1 - x0 : z1 - z0;
    const m = new THREE.Mesh(new THREE.BoxGeometry(alongX ? len : t, y1 - y0, alongX ? t : len), mat);
    m.position.set(alongX ? (x0 + x1) / 2 : x0, (y0 + y1) / 2, alongX ? z0 : (z0 + z1) / 2); m.receiveShadow = true; m.castShadow = true; g.add(m);
    blockers.push(m);
    world.add(alongX ? [x0, y0, z0 - t / 2] : [x0 - t / 2, y0, z0], alongX ? [x1, y1, z0 + t / 2] : [x0 + t / 2, y1, z1], 'wall');
    return m;
  };
  // outer walls with the dado
  wall(X0 - .15, 0, X0 - .15, Z1); wall(X1 + .15, 0, X1 + .15, Z1); wall(X0, Z1 + .15, X1, Z1 + .15);
  for (const [x, rot] of [[X0 + .01, Math.PI / 2], [X1 - .01, -Math.PI / 2]]) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(Z1, 1.1), dado); d.position.set(x, .55, 6); d.rotation.y = rot; g.add(d);
    const r = new THREE.Mesh(new THREE.BoxGeometry(.04, .06, Z1), trim); r.position.set(x, 1.12, 6); g.add(r);
  }
  // front wall with the big carriage door
  wall(X0, -.15, -1.1, -.15); wall(1.1, -.15, X1, -.15);
  wall(-1.1, -.15, 1.1, -.15, 3.4, C);
  // the door: two carved leaves, the left one opens inward
  const doorM = std('#3d4a3c', { roughness: .45 });
  const leafGeo = (w) => {
    const lf = new THREE.Group();
    rbox(w, 3.38, .1, .01, doorM, w / 2, 0, 0, lf);
    for (const [y, h] of [[.2, .9], [1.3, 1.1], [2.6, .6]]) for (const s of [1, -1]) rbox(w - .25, h, .03, .01, doorM, w / 2, y, s * .06, lf);
    return lf;
  };
  const leftPivot = new THREE.Group(); leftPivot.position.set(-1.1, 0, -.05); g.add(leftPivot);
  const left = leafGeo(1.1); leftPivot.add(left);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.06, 14, 10), M.brass()); knob.position.set(1.02, 1.5, .08); left.add(knob);
  const rightPivot = new THREE.Group(); rightPivot.position.set(1.1, 0, -.05); g.add(rightPivot);
  const right = leafGeo(1.1); right.scale.x = -1; rightPivot.add(right);
  const doorCol = world.add([-1.1, 0, -.25], [0, 3.4, .1], 'door');
  world.add([0, 0, -.25], [1.1, 3.4, .1], 'door');
  // fanlight over the door
  const fan = new THREE.Mesh(new THREE.CircleGeometry(1.0, 24, 0, Math.PI), std('#f6eedc', { emissive: '#fff1d0', emissiveIntensity: .8, side: THREE.DoubleSide }));
  fan.position.set(0, 3.4, -.1); g.add(fan);
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.03, 1.0, .03), M.iron()); const a = Math.PI * i / 8; b.position.set(Math.cos(a) * .5, 3.4 + Math.sin(a) * .5, -.08); b.rotation.z = a - Math.PI / 2; g.add(b); }

  // Outside, seen through the door: pavement and the building opposite.
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), std('#9a958c', { map: tex(pavementTex(), 8, 6) })); pave.rotation.x = -Math.PI / 2; pave.position.set(0, -.01, -6.2); pave.receiveShadow = true; g.add(pave);
  const opp = facade(14, { seed: 3, shop: { name: 'Boulangerie Martin', color: '#6e2a2a', awning: '#d8c9a3', lit: true } }); opp.position.set(0, 0, -10); g.add(opp);
  sky(scene, '#86b4dc', '#f2e7d4');

  // The concierge's lodge: glazed front, lace curtain, desk.
  const LX = 1.85, lz0 = 2.4, lz1 = 6.4, LC = 2.9;
  const lw = (x0, z0, x1, z1, y0, y1) => wall(x0, z0, x1, z1, y0, y1, std('#d9c6a0', { roughness: .8 }), .12);
  lw(LX, lz0, LX, 3.6, 0, LC); lw(LX, 5.4, LX, lz1, 0, LC);
  lw(LX, 3.6, LX, 5.4, 0, 1.0); lw(LX, 3.6, LX, 5.4, 2.25, LC);
  lw(LX, lz0, X1, lz0, 0, LC); lw(LX, lz1, X1, lz1, 0, LC);
  const lroof = box(X1 - LX + .1, .1, lz1 - lz0, std('#cdb892'), (LX + X1) / 2, LC, (lz0 + lz1) / 2, g);
  const lglass = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.25), new THREE.MeshPhysicalMaterial({ color: '#dceaf0', transparent: true, opacity: .12, roughness: .05 }));
  lglass.rotation.y = Math.PI / 2; lglass.position.set(LX, 1.625, 4.5); g.add(lglass);
  world.add([LX - .05, 1.0, 3.6], [LX + .05, 2.25, 5.4], 'glass');
  for (const z of [3.6, 4.5, 5.4]) box(.06, 1.25, .06, trim, LX, 1.0, z, g);
  box(.3, .05, 1.9, trim, LX - .08, .97, 4.5, g);
  // a lace curtain across the top of the window
  const lace = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .35, 24, 1), std('#f4efe4', { transparent: true, opacity: .8, side: THREE.DoubleSide }));
  lace.rotation.y = Math.PI / 2; lace.position.set(LX + .04, 2.05, 4.5); g.add(lace);
  // the sign on the lodge
  const sg = sign('LOGE', { w: .7, h: .22, bg: '#1d2a26', fg: '#d8c38a' }); sg.position.set(LX - .07, 2.45, 4.5); sg.rotation.y = -Math.PI / 2; g.add(sg);
  // inside the lodge
  box(.6, .75, 1.6, std('#5a3b25'), 2.25, 0, 4.2, g);
  const lamp = lathe([[0, 0], [.08, 0], [.02, .3], [.12, .3], [.06, .45], [0, .45]], std('#2f5b3d'), 2.3, .75, 3.6, g, 16);
  const ll = new THREE.PointLight('#ffd49a', 1.6, 3.5, 1.4); ll.position.set(2.3, 1.4, 3.8); scene.add(ll);
  const st = chair(); st.g.position.set(2.75, 0, 4.4); st.g.rotation.y = -Math.PI / 2; g.add(st.g);

  // Letterboxes on the west wall.
  const lb = new THREE.Group(); lb.position.set(X0 + .02, 0, 4.3); lb.rotation.y = Math.PI / 2; g.add(lb);
  rbox(2.0, 1.0, .2, .02, std('#6a4428', { roughness: .4 }), 0, 1.0, .1, lb);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
    rbox(.3, .22, .02, .01, std('#7a5232', { roughness: .4 }), -.8 + i * .32, 1.05 + j * .24, .21, lb);
    box(.16, .015, .01, M.brass(), -.8 + i * .32, 1.22 + j * .24, .225, lb);
  }
  world.add([X0, .95, 3.25], [X0 + .25, 2.05, 5.35], 'boxes');
  // one letterbox has a small brass plate, and a dish of water by the lodge step
  const plate = sign('MOREL', { w: .22, h: .06, bg: '#8a7040', fg: '#f3e6c2', border: false, size: .7 });
  plate.position.set(X0 + .28, 1.42, 4.62); plate.rotation.y = Math.PI / 2; g.add(plate);
  lathe([[0, 0], [.05, 0], [.055, .025], [.05, .025], [.045, .006], [0, .006]], std('#d8e4ea', { roughness: .2 }), 1.55, 0, 3.55, g, 16);
  // a flattened cardboard square under the stairs, and a faded ribbon
  box(.42, .012, .32, std('#c4a574', { roughness: 1 }), -.95, .005, 11.05, g);
  const ribbon = new THREE.Mesh(new THREE.TorusGeometry(.03, .006, 6, 12), std('#9e2a2b'));
  ribbon.rotation.x = Math.PI / 2; ribbon.position.set(-.82, .02, 10.95); g.add(ribbon);

  // Hiding places: two palms by the door, a bench, a pram, the shadow under the stairs.
  const hide = (x, z, r) => world.addHide([x - r, 0, z - r], [x + r, .7, z + r], 'hide');
  for (const [x, z] of [[-2.45, 1.0], [2.45, 1.0], [-2.45, 7.8], [-2.5, 3.3]]) {
    const p = plant({ h: 1.9, leaves: 16, potR: .3, potH: .55, pot: '#8a8f86', seed: (x * 10) | 0, leafScale: 1.3 });
    p.g.position.set(x, 0, z); g.add(p.g);
    world.add([x - .3, 0, z - .3], [x + .3, .55, z + .3], 'pot');
    hide(x, z, .62);
  }
  // bench
  const bench = new THREE.Group(); bench.position.set(-2.6, 0, 6.2); bench.rotation.y = Math.PI / 2; g.add(bench);
  rbox(1.4, .06, .42, .02, std('#5a3b25'), 0, .45, 0, bench);
  for (const s of [-1, 1]) box(.06, .45, .4, M.iron(), s * .62, 0, 0, bench);
  world.add([-2.81, .45, 5.5], [-2.39, .51, 6.9], 'bench');
  world.addHide([-2.85, 0, 5.55], [-2.35, .45, 6.85], 'bench');
  // pram
  const pram = new THREE.Group(); pram.position.set(2.35, 0, 8.0); pram.rotation.y = .3; g.add(pram);
  const pb = new THREE.Mesh(new THREE.SphereGeometry(.45, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std('#2a3a52', { side: THREE.DoubleSide })); pb.position.y = .85; pb.scale.set(.75, .8, 1.15); pb.castShadow = true; pram.add(pb);
  const hood = new THREE.Mesh(new THREE.SphereGeometry(.42, 16, 10, 0, Math.PI, 0, Math.PI / 2), std('#2a3a52', { side: THREE.DoubleSide })); hood.position.set(0, .86, -.25); hood.rotation.y = Math.PI / 2; hood.scale.set(1.2, .9, .8); pram.add(hood);
  for (const [x, z] of [[-.3, -.35], [.3, -.35], [-.3, .35], [.3, .35]]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.13, .025, 6, 18), M.iron()); w.position.set(x, .14, z); w.rotation.y = Math.PI / 2; pram.add(w); }
  world.add([2.0, .45, 7.5], [2.7, .95, 8.5], 'pram');
  world.addHide([1.95, 0, 7.4], [2.85, .45, 8.6], 'pram');

  // Stairs at the back on the west side, with a red runner and an iron banister.
  const stairM = std('#cfc4b2', { map: tex(marbleTex('#d8cfbf', '120,110,100', 'stair'), 1, 1), roughness: .35 });
  for (let i = 0; i < 12; i++) {
    const y = (i + 1) * .17, z = 9.0 + i * .28;
    box(1.8, .17, .3, stairM, -2.1, y - .17, z, g);
    box(1.0, .02, .3, std('#7a2424', { roughness: 1 }), -2.1, y, z, g);
    box(1.0, .01, .01, M.brass(), -2.1, y, z - .14, g);
    cyl(.012, .012, .9, M.iron(), -1.22, y, z, g, 6);
  }
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 3.9, 8), std('#4a2e1c', { roughness: .4 }));
  rail.position.set(-1.22, 1.1 + 1.02, 10.55); rail.rotation.x = -Math.atan2(.17, .28) + Math.PI / 2; g.add(rail);
  const newel = lathe([[0, 0], [.1, 0], [.08, .2], [.05, .9], [.08, 1.0], [0, 1.1]], std('#4a2e1c'), -1.22, 0, 8.75, g, 12);
  world.add([-3, 0, 8.85], [-1.2, 2.2, 12], 'stairs');
  world.addHide([-1.25, 0, 10.2], [-.6, .5, 12], 'shadow');
  const under = new THREE.Mesh(new THREE.PlaneGeometry(.7, 1.8), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .35, depthWrite: false }));
  under.rotation.x = -Math.PI / 2; under.position.set(-.92, .01, 11.1); g.add(under);

  // The old cage lift.
  const liftG = new THREE.Group(); liftG.position.set(1.4, 0, 10.4); g.add(liftG);
  const bars = new THREE.InstancedMesh(new THREE.CylinderGeometry(.008, .008, 2.4, 5), M.iron(), 60);
  const m4 = new THREE.Matrix4(); let k = 0;
  for (let i = 0; i < 15; i++) for (const [x, z] of [[-.7 + i * .1, -.7], [-.7 + i * .1, .7], [-.7, -.7 + i * .1], [.7, -.7 + i * .1]]) { if (k < 60) { m4.makeTranslation(x, 1.2, z); bars.setMatrixAt(k++, m4); } }
  liftG.add(bars);
  box(1.45, .08, 1.45, std('#4a2e1c'), 0, 0, 0, liftG); box(1.45, .08, 1.45, M.iron(), 0, 2.4, 0, liftG);
  box(1.4, 2.4, .02, std('#3a2a1f', { roughness: .6 }), 0, 0, .68, liftG);
  world.add([.65, 0, 9.65], [2.15, 2.5, 11.15], 'lift');

  // Sconces.
  for (const [x, z] of [[-2.9, 2.5], [-2.9, 8.5], [2.9, 8.5], [2.9, 1.2]]) {
    const s = lathe([[0, 0], [.07, .02], [.1, .2], [0, .22]], std('#f6ead0', { emissive: '#ffd39a', emissiveIntensity: .9 }), x, 2.3, z, g, 12);
    const p = new THREE.PointLight('#ffcf92', 2.4, 5.5, 1.5); p.position.set(x + (x < 0 ? .3 : -.3), 2.4, z); scene.add(p);
  }
  // daylight from outside through the door
  const { sun } = lights(scene, { sunPos: [-3, 6, -9], sunAt: [0, 0, 3], sunI: 2.2, hemi: .55, sky: '#d9e2e8', ground: '#5a4a3a', shadowSize: 8, mapSize: game.low ? 1024 : 2048 });

  // People.
  const concierge = new Human(PEOPLE.concierge); concierge.role = 'concierge';
  concierge.root.position.set(2.75, 0, 4.35); concierge.yaw = -Math.PI / 2; concierge.faceTo = -Math.PI / 2;
  concierge.crouch = .42; concierge.range = 7.5; concierge.fov = 95 * Math.PI / 180; concierge.scanRate = .55;
  const resident = new Human(PEOPLE.resident); resident.role = 'resident'; resident.root.visible = false; resident.range = 5.5;
  const postman = new Human(PEOPLE.postman); postman.role = 'postman'; postman.root.visible = false; postman.range = 5.5;
  for (const h of [concierge, resident, postman]) scene.add(h.root);

  const level = {
    id: 'lobby', scene, world, blockers, camOpts: { ceiling: C, floor: 0 },
    spawn: { x: -1.0, y: 0, z: 9.0, rot: 180 },
    objective: UI.objHall, humans: [concierge, resident, postman], folk: [concierge, resident, postman], flags: {},
  };
  const spots = [];
  const spot = (x, z, r, label, fn) => spots.push({ pos: new THREE.Vector3(x, 0, z), r, label, fn, once: true, used: false });
  spot(-2.35, 4.3, .5, 'Sentir les boîtes', () => { game.say('doBoxes'); game.posePlay('tilt', 2.2); });
  spot(-2.15, 6.2, .45, 'S\u2019asseoir', () => { game.say('doBench'); game.posePlay('sit', 2.5); });
  spot(-1.85, 3.3, .5, 'Sentir le palmier', () => { game.say('doPalm'); game.posePlay('tilt', 2); });
  spot(.2, 10.2, .55, 'Regarder l\u2019ascenseur', () => { game.say('doLift'); game.posePlay('sit', 2.4); });
  spot(-.35, 9.15, .5, 'Regarder l\u2019escalier', () => { game.say('doStair'); game.posePlay('sit', 2.2); });
  spot(1.7, 8.0, .5, 'Regarder le landau', () => { game.say('doPram'); game.posePlay('tilt', 2.2); });
  spot(1.25, 4.5, .45, 'Guetter la loge', () => { game.say('doLodge'); game.posePlay('sit', 2); });
  level.spots = spots;

  // Door: 0 shut, 1 open.
  const door = { v: 0, target: 0, holdUntil: 0 };
  const openDoor = (hold) => { door.target = 1; door.holdUntil = level.t + hold; game.sound('bigdoor'); };
  level.door = door;

  // The concierge reads her post, then looks up and watches the hall.
  let cyc = 0;
  const conciergeTick = (dt) => {
    cyc += dt;
    const period = 13, reading = cyc % period < 5.5;
    concierge.blind = reading;
    level.readingLeft = reading ? 5.5 - cyc % period : 0;
    concierge.scanAmp = reading ? 0 : .75;
    concierge.head.rotation.x = reading ? .55 : 0;
    if (Math.abs(cyc % period - .1) < dt && Math.random() < .5) game.say('read', { quiet: true });
  };

  // Comings and goings, on a loop.
  const S = [
    { t: 10, fn: () => { resident.root.visible = true; resident.active = true; resident.root.position.set(1.4, 0, 9.6); resident.yaw = Math.PI;
      resident.setPath([{ x: 1.0, z: 8.6, fn: () => { if (canHear(game, 'ppl16')) game.say('ppl16'); } }, { x: .4, z: 5.0, fn: () => { if (canHear(game, 'ppl13')) game.say('ppl13'); } }, { x: .2, z: 2.6, wait: 1.6, fn: () => { game.say('bye'); if (canHear(game, 'ppl15')) game.say('ppl15'); setTimeout(() => game.say('byeBack'), 1500); } }, { x: -.55, z: .9, fn: () => { if (canHear(game, 'ppl14')) game.say('ppl14'); if (canHear(game, 'ppl17')) game.say('ppl17'); openDoor(6.5); } }, { x: -.55, z: -1.2 }, { x: -.8, z: -5, fn: () => { resident.root.visible = false; resident.active = false; } }]); } },
    { t: 31, fn: () => { postman.root.visible = true; postman.active = true; postman.root.position.set(-.55, 0, -3.2); postman.yaw = 0; openDoor(4.2);
      postman.setPath([{ x: -.55, z: -.9, wait: .8, fn: () => { game.say('post'); if (canHear(game, 'ppl18')) game.say('ppl18'); } }, { x: -.6, z: 1.5, fn: () => { if (canHear(game, 'ppl21')) game.say('ppl21'); } }, { x: -2.2, z: 4.3, face: -90, wait: 6, fn: () => { if (canHear(game, 'ppl19')) game.say('ppl19'); if (canHear(game, 'ppl20')) game.say('ppl20'); if (canHear(game, 'ppl22')) game.say('ppl22'); } }, { x: -.55, z: 1.2, fn: () => { openDoor(4.5); game.say('postBye'); if (canHear(game, 'ppl56')) game.say('ppl56'); } }, { x: -.55, z: -1.2 }, { x: -.5, z: -5, fn: () => { postman.root.visible = false; postman.active = false; } }]); } },
  ];
  const LOOP = 58;
  level.t = 0;
  let si = 0;

  // Rare: another cat on the stairs, and the cage lift coming down empty.
  const other = new THREE.Group(); other.visible = false; g.add(other);
  const fur = std('#3a332c', { roughness: .8 });
  const ob = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), fur); ob.scale.set(1.1, .7, 1.6); ob.position.y = .08; other.add(ob);
  const oh = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), fur); oh.position.set(0, .14, .1); other.add(oh);
  other.position.set(-2.1, 1.02, 10.1);
  const rare = { cat: Math.random() < .28, lift: Math.random() < .28, catSaid: false, liftSaid: false, liftY: 0 };
  level.rare = rare;

  level.update = (dt) => {
    level.t += dt;
    const lt = level.t % LOOP;
    if (si < S.length && lt >= S[si].t) { S[si].fn(); si++; }
    if (lt < dt) si = 0;
    conciergeTick(dt);
    for (const h of level.humans) h.update(dt);
    // the door swings open, waits, then closes on its spring
    if (door.target === 1 && level.t > door.holdUntil) { door.target = 0; game.say('closing', { only: () => game.player.pos.z < 4 }); }
    const speed = door.target ? 1.6 : .55;
    door.v += Math.sign(door.target - door.v) * Math.min(Math.abs(door.target - door.v), dt * speed);
    leftPivot.rotation.y = -door.v * 1.45;
    doorCol.on = door.v < .55;
    level.doorRing = door.target === 0 && door.v > .02 ? door.v : (door.target === 1 ? 1 : 0);
    // the door won't close on a cat: it nudges him
    const P = game.player.pos;
    if (door.v > .02 && door.v < .55 && P.x > -1.1 && P.x < 0 && P.z > -.3 && P.z < .25) P.z = P.z < 0 ? -.35 : .3;
    if (P.z < -.4) { game.next('street'); }
    if (rare.cat) {
      other.visible = true;
      other.position.x = -2.1 + Math.sin(level.t * .7) * .08;
      if (!rare.catSaid && game.player.pos.z > 8.4 && game.mode === 'play') { rare.catSaid = true; game.say('rareCat'); }
    }
    if (rare.lift) {
      rare.liftY = (Math.sin(level.t * .35) * .5 + .5) * 1.6;
      liftG.position.y = rare.liftY;
      if (!rare.liftSaid && rare.liftY < .08 && game.mode === 'play') { rare.liftSaid = true; game.say('rareLift'); game.sound('ding'); }
    }
  };

  level.intro = [
    { t: 0, fn: () => { game.camShot([-1.6, 1.6, 10.6], [.5, .6, 4.5]); } },
    { t: .6, fn: () => game.say('hall1') },
    { t: 3.6, fn: () => { game.say('hall2'); } },
    { t: 5.8, fn: () => game.endIntro() },
  ];

  // Watch-me-play: first a careless walk down the middle (and a lost-and-found photo), then the patient way,
  // from hiding place to hiding place while Madame Lefèvre reads her post.
  const reading = (s = 2.6) => g => g.level.readingLeft > s;
  level.autopilot = [
    { wait: .5 }, { until: g => !g.level.humans[0].blind }, { go: [0, 6.5] }, { go: [.2, 4.6] }, { wait: 8 },
  ];
  level.autopilotRetry = [
    { wait: .4 },
    { until: reading(3.5), sneak: true }, { go: [-1.95, 8.3] }, { go: [-1.95, 7.75] },
    { until: reading(), sneak: true }, { go: [-2.55, 6.2] },
    { until: reading(), sneak: true }, { go: [-2.2, 4.6] }, { go: [-2.0, 3.35] },
    { until: reading(), sneak: true }, { go: [-1.95, 1.05] },
    { until: g => { const [, r, p] = g.level.humans; return g.level.door.v > .8 && ((r.active && r.root.position.z < -.4) || (p.active && p.pi >= 4 && p.root.position.z < -.4)); }, sneak: true },
    { go: [-.9, .45] }, { go: [-.6, -1.0] },
  ];
  return level;
}
