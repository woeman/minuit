// The ride itself: what there is to do on the 38 while Théo sits on top of you.
// Five bits of mischief, each of which Théo gets the blame for, and people who might look round.
//
//   const ride = new Ride(game, level, { owner, mother, child, stander, student, seat });   // stander: the mime. seat: the group Théo sits on
//   ride.begin();       the player takes over; when the ride is done it calls level.arrive(ride)
//   ride.update(dt);    every frame
//   ride.pull           how hard the bus is speeding up or (below 0) slowing down, in m/s²
//
// Only the mime by the pole minds a cat; the others look, and shrug, but Lucas tells on him and Théo gives him away.
// Nobody watches all the time. Each person has something to look at (a phone, the river) and looks up now and then:
// head first, eyes half a second later, so there is always a moment to get under a seat. A seat hides him from everyone.
import * as THREE from 'three';
import { Mischief, Loose } from '../mischief.js';
import { POSES } from '../cat.js';
import { shopping } from '../mischief-props.js';
import { plain } from '../assets.js';
import { box, rbox, cyl, turned, tube, put } from '../shapes.js';
import { drawing } from '../props.js';
import { display, SEATS } from '../vehicle.js';
import { UI } from '../lines.js';
import { Airs, AIRS } from '../theo.js';

const V3 = THREE.Vector3, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const span = (t, a, b) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const CRIMES_HERE = ['laces', 'coffee', 'reblochon', 'bell', 'moquette'];
const LENGTH = 88;                          // seconds to the stop, if he isn't done sooner
const LIGHTS = [[17, 22], [50, 55]];        // when the bus is held at a red light
const CRUISE = 9, SEAT = .49;
const BELL = [1.28, .8, 1.128], FEET = [2.86, 0, .72];
const moving = (g = new THREE.Group()) => { g.userData.dynamic = true; return g; };

// ---------- what he can walk on, under and into ----------
export function furnish(world) {
  const wall = (a, b) => world.add(a, b, 'wall');
  wall([-5.6, 0, 1.13], [5.4, 2.42, 1.4]); wall([-5.6, 0, -1.4], [5.4, 2.42, -1.13]);
  wall([-5.6, 0, -1.4], [-5.28, 2.42, 1.4]); wall([5.05, 0, -1.4], [5.4, 2.42, 1.4]);
  wall([3.67, 0, -1.2], [5.2, 2.0, -.1]);                                                 // the driver's place
  for (const [z, s] of SEATS) { // the bus is built facing +z and turned to face +x
    const x = z, w = -s * .72;
    world.add([x - .22, .37, w - .45], [x + .22, SEAT, w + .45], 'seat');
    world.add([x - .3, .5, w - .45], [x - .17, 1.05, w + .45], 'back');
    world.addHide([x - .27, 0, w - .47], [x + .25, .2, w + .47], 'seat');
  }
  for (const x of [3.2, -3.3]) for (const s of [-1, 1]) world.add([x - .58, 0, s > 0 ? .75 : -1.2], [x + .58, .72, s > 0 ? 1.2 : -.75], 'wheel');
  for (const [x, z] of [[-3.35, .3], [-.75, 0], [.35, .45], [1.85, -.3], [3.6, .4]]) world.add([x - .02, 0, z - .02], [x + .02, 2.4, z + .02], 'pole');
}
// a body on the seat, and the shins in front of it. Like glass, nobody can go through it, but it doesn't stop anyone seeing past.
const sitter = (world, h, legs = 0) => {
  const { x, z } = h.root.position;
  world.add([x - .14, SEAT, z - .24], [x + .3, 2.4, z + .24], 'glass');
  world.add([x + .36, legs, z - .17], [x + .56, .5, z + .17], 'glass');
};

// ---------- things ----------
function cup() {
  const g = moving(), card = plain('#c79a66', { roughness: .9 }), lid = plain('#f3f1ec', { roughness: .4 });
  turned([[0, 0], [.026, 0], [.0345, .1], [.0335, .1], [0, .098]], card, 0, 0, 0, g, 32);
  turned([[.036, .097], [.0365, .103], [.034, .106], [.033, .114], [.029, .115], [.028, .111], [0, .111]], lid, 0, 0, 0, g, 32);
  const t = drawing('gobelet', 256, 128, (c) => { c.fillStyle = '#e9dcc4'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#3a2417'; c.font = 'italic 700 58px Georgia, serif'; c.textAlign = 'center'; c.fillText('Théo', 128, 62); c.font = '600 22px Georgia, serif'; c.fillText('allongé, sans sucre', 128, 100); });
  const band = new THREE.CylinderGeometry(.0338, .0302, .044, 32, 1, true, -1, 2); put(band, plain('#ffffff', { map: t, roughness: .8 }), 0, .056, 0, g, false); return g;
}
function orange() {
  const g = moving(), r = .036; put(new THREE.SphereGeometry(r, 26, 18), plain('#e07a14', { roughness: .55 }), 0, 0, 0, g);
  cyl(.004, .005, .003, plain('#5c7032'), 0, r - .001, 0, g, 8); return g;
}
function button() { // the red STOP button by the window
  const g = moving(), red = plain('#c4281d', { roughness: .3, emissive: '#ff2a14', emissiveIntensity: .25 });
  rbox(.085, .12, .02, .008, plain('#e3b21f', { roughness: .4 }), 0, -.06, 0, g);
  const b = cyl(.026, .026, .016, red, 0, -.012, -.014, g, 30); b.rotation.x = Math.PI / 2; b.position.set(0, .012, -.016);
  const t = drawing('stop', 128, 48, (c) => { c.fillStyle = '#e3b21f'; c.fillRect(0, 0, 128, 48); c.fillStyle = '#17130c'; c.font = '700 38px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('STOP', 64, 26); });
  const l = put(new THREE.PlaneGeometry(.066, .025), plain('#ffffff', { map: t, roughness: .5 }), 0, -.036, -.0112, g, false); l.rotation.y = Math.PI;
  g.userData.red = red; g.userData.knob = b; return g;
}
function phone() {
  const g = moving(); rbox(.075, .008, .15, .003, plain('#15161a', { roughness: .25, metalness: .3 }), 0, 0, 0, g);
  const s = put(new THREE.PlaneGeometry(.066, .14), plain('#0b0d12', { emissive: '#b9cbe6', emissiveIntensity: .9, roughness: .1 }), 0, .0086, 0, g, false); s.rotation.x = -Math.PI / 2; return g;
}
// His laces, three ways: pulled out of one shoe, out of both, and tied to each other.
function laces() {
  const cord = plain('#f2ede0', { roughness: .85 }), g = [moving(), moving(), moving()], R = .0034;
  const shoe = (s, parent) => { for (const k of [-1, 1]) tube([[-.03, .062, s * .105], [-.045, .05, s * .105 + k * .03], [-.02, .02, s * .105 + k * .052], [.03 + k * .02, .006, s * .105 + k * .07], [.075, .006, s * .105 + k * .04]], R, cord, parent, 26, 6); };
  shoe(-1, g[0]); shoe(-1, g[1]); shoe(1, g[1]);
  for (const k of [-1, 1]) tube([[-.03, .062, -.105], [-.01, .035, -.075 + k * .01], [.02 + k * .012, .02, -.03], [.02, .024, 0], [.02 - k * .012, .02, .03], [-.01, .035, .075 + k * .01], [-.03, .062, .105]], R, cord, g[2], 34, 6);
  for (const k of [-1, 1]) { tube([[.02, .024, 0], [.05, .045, k * .03], [.075, .03, k * .045], [.055, .012, k * .03], [.02, .024, 0]], R, cord, g[2], 24, 6); tube([[.02, .024, 0], [.05, .008, k * .012], [.1, .005, k * .03]], R, cord, g[2], 12, 6); }
  put(new THREE.SphereGeometry(.0095, 12, 10), cord, .02, .024, 0, g[2]);
  for (const q of g) q.visible = false; return g;
}

export class Ride {
  constructor(game, level, { owner, mother, child, stander, student, seat }) {
    Object.assign(this, { game, level, owner, mother, child, stander });
    this.on = false; this.over = false; this.t = 0; this.pull = 0; this.v = CRUISE; this.done = new Set(); this.rings = 0; this.tugs = 0; this.todo = [];
    const { world, scene } = level, add = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); return o; };
    level.spots = level.spots || [];
    for (const h of [owner, mother, student]) sitter(world, h); sitter(world, child, .12);
    { const p = stander.root.position; world.add([p.x - .13, 0, p.z - .13], [p.x + .13, 2.4, p.z + .13], 'glass'); world.add([p.x + .13, 0, -.02], [-.75, 2.4, p.z - .02], 'glass'); }   // and the gap to the pole, which a cat would only get wedged in

    const crimes = this.crimes = new Mischief(game, level);
    crimes.noise = () => { };                       // who looks, and when, is decided here
    crimes.done = (id) => { Mischief.prototype.done.call(crimes, id); this.did(id); };
    crimes.knock({ id: 'coffee', obj: cup(), at: [2.56, SEAT, -.375], rot: -60, out: [0, 1], edge: .1, kind: 'card', labels: ['Nudge his coffee', 'Look him in t\u2019eye', 'Whoops'], spill: ['#2a1608', .2, .86], lie: true });
    this.cup = crimes.things.at(-1);
    { const b = shopping(); add(b, .8, 0, -.6, 1.45); world.add([.64, 0, -.8], [.96, .2, -.4], 'shopping'); crimes.steal({ id: 'reblochon', cheese: 'camembert', line: 'reblochon', at: [.76, .172, -.64], rot: -70, floor: 0, r: .7, label: 'Nick t\u2019cheese' }); }
    crimes.scratch({ id: 'moquette', on: seat, from: [1.75, .72], to: [2.26, .72], y: .54, r: .42, label: 'Scratch t\u2019back of his seat' });

    this.lace = laces(); for (const l of this.lace) add(l, ...FEET);
    this.laceSpot = crimes.spot([2.52, 0, .66], .34, 'Undo a lace', () => this.tug(), { when: () => !crimes.mouth && this.tugs < 3 && !(this.rest > 12) });
    this.bell = add(button(), ...BELL); crimes.spot([BELL[0], SEAT, .88], .42, 'Press t\u2019button', () => this.ring(), { when: () => !crimes.mouth && this.rings < 3 });
    this.sign = moving(); display('ARRÊT DEMANDÉ', .9, .11, 0, 0, 0, this.sign, 0, 3.4); add(this.sign, 3.7, 2.07, 0, -Math.PI / 2); this.sign.visible = false;
    this.fallen = add(phone(), 2.74, .001, .3, .7); this.fallen.visible = false;
    this.fruit = new Loose(add(orange(), 1.75, .036, -.12), { roll: .036, bounce: .3 }); this.fruit.home = this.fruit.obj.position.clone();
    crimes.spot([0, 0, 0], 9, 'Have a kip till t\u2019stop', () => { game.say('rideKip'); this.finish(); }, { here: true, when: () => this.on && this.kippable });

    // who looks where when nothing is happening, and where they look when they look up
    const river = new V3(10, 1.4, 20);
    this.eyes = [
      { h: owner, down: .4, at: null, up: [[2.5, .5, -.8], [3.4, .3, -.5]] },
      { h: mother, down: 0, at: river, up: [[2.3, 0, .15], [1.7, .3, .7]] },
      { h: stander, down: 0, at: null, up: [[1.4, .3, .2], [1.2, .2, -.5], [1.9, .1, .4]] },
    ].map(e => ({ ...e, t: 0, wait: 0 }));
    owner.range = 3; mother.range = 3; stander.range = 4.2;
    stander.lines = ['mimeBus'];
    this.ray = new THREE.Raycaster();
    // seats the camera can't look through: see duck()
    this.screens = world.boxes.filter(b => b.tag === 'seat' || b.tag === 'back').map(b => { const m = new THREE.Mesh(new THREE.BoxGeometry(...[0, 1, 2].map(i => b.max[i] - b.min[i]))); m.position.set(...[0, 1, 2].map(i => (b.max[i] + b.min[i]) / 2)); m.updateMatrixWorld(true); return m; });
    level.humans = [owner, mother, stander];
    for (const h of level.humans) h.blind = true;
    // he holds forth, unless he is being blamed, looking round, about to drop his phone or nearly there
    this.airs = level.airs = new Airs(game, owner, { talks: AIRS.bus, crowd: () => [mother, child, stander], first: 5, every: 7, when: () => this.on && !this.over && !this.drop && !(this.blamed > 0) && !(this.eyes[0].t > 0)
      && !(this.t > 28 && this.t < 42 && !this.dropped) && this.t < this.length - 18 && !this.leaveAt });
    child.range = 3.4; child.fov = 1.7; child.meter = 0; this.told = 0; this.hush = 9; this.next = 7; this.turn = 0;
  }
  say(id, o) { this.game.say(id, o); }
  after(secs, fn) { this.todo.push({ at: this.t + secs, fn }); }
  get P() { return this.game.player; }
  get under() { const p = this.P.pos; return p.y < .3 ? this.level.world.hiddenAt(p.x, p.y, p.z) : null; }
  get kippable() { return this.rest > 9 && !!this.under && !this.drop && !this.crimes.mouth; }
  get length() { return LENGTH + (this.game.watch ? 30 : 0); }   // left to himself he takes his time, and does the lot
  // seconds until anybody next looks up; the autopilot waits for a long one
  get calm() { return this.eyes.some(e => e.t > 0) || this.drop || this.child.meter > .3 ? 0 : this.next; }

  begin() {
    const g = this.game; this.on = true; this.t = 0; this.level.cinematic = false;
    g.endIntro(); this.P.posed = false; this.P.locked = false;
    g.rig.yaw = Math.PI * .93; g.rig.pitch = .1; g.rig.dist = 1.05;   // out in the aisle, looking in at him under the seat
    this.count();
  }
  count() { const n = this.done.size; this.game.objective(n < CRIMES_HERE.length ? `${UI.objRide}: ${n}/${CRIMES_HERE.length}` : UI.objBus); }

  // ---------- the consequences ----------
  did(id) {
    const fresh = !this.done.has(id); this.done.add(id); if (fresh) this.count();
    if (id === 'coffee') { this.spill(); this.after(1.5, () => this.say('coffee')); this.alarm(this.owner, [2.5, 0, -.05], 2.3, 2.6); this.alarm(this.stander, [2.5, 0, -.05], 2.6, 1.8); }
    if (id === 'reblochon') this.after(2.2, () => { this.say('smell1', { plain: true }); this.say('smell2', { plain: true }); this.say('smell3'); this.blame(9); });
    if (id === 'moquette') { this.after(1.6, () => this.say('back')); this.alarm(this.stander, [2.1, .3, .72], 2.6, 1.8); }
    if (this.done.size === CRIMES_HERE.length) this.leaveAt = this.t + 9;
  }
  spill() { const p = this.cup.pool, o = this.cup.obj.position; p.position.set(o.x, .003, o.z + .06); p.visible = true; p.scale.setScalar(.12); (this.crimes.grow = this.crimes.grow || []).push({ p, t: 0 }); }
  // Somebody looks at a place, after so many seconds, for so long.
  alarm(h, at, wait, secs) { const e = this.eyes.find(e => e.h === h); e.wait = wait; e.t = secs; e.look = new V3(...at); this.next = Math.max(this.next, wait + secs + 2.5); }
  // Everybody looks at Théo, and nobody at anything else.
  blame(secs) { this.blamed = secs; for (const e of this.eyes) { e.t = 0; e.h.meter = 0; } this.next = Math.max(this.next, secs + 2.5); }

  // ---------- his laces ----------
  tug() {
    const c = this.crimes, n = this.tugs++, from = c.from(), last = n === 2, z = n === 1 ? .78 : n ? .7 : .63; let hit = false;
    this.laceSpot.label = n ? 'Tie \u2019em together' : 'Undo t\u2019other';
    c.drive((t) => {
      c.stepTo(from, 2.56, z, Math.PI / 2, t, .4); t -= .4; if (t < 0) { c.set(POSES.sneak, .2); return; }
      c.set(POSES.sneak, .3); const s = t * (last ? 3.4 : 2.6);
      for (const [p, o, k] of [['fl', 0, 1], ['fr', .5, -1]]) { const w = Math.sin((s + o) * Math.PI * 2), up = span(t, 0, .2) * (1 - span(t, last ? 1.8 : 1, last ? 2 : 1.2)); c.pose[p][0] = lerp(k * .034, k * (.012 + .03 * Math.abs(w)), up); c.pose[p][1] = lerp(.02, .06 + .035 * w, up); c.pose[p][2] = lerp(.14, .235, up); }
      c.pose.headP = .3; c.pose.tailUp = .5; c.pose.wiggle = last ? 0 : .3;
      if (!hit && t > (last ? 1.5 : .6)) { hit = true; c.sound('nudgeCard'); this.lace.forEach((l, i) => { l.visible = i === n; }); this.settleLaces(); if (last) c.done('laces'), c.later(.4, () => c.say('laces')); else if (n) { this.say('tickle'); this.alarm(this.owner, [2.95, 0, .72], .8, 1.8); } }
      return t < (last ? 2.1 : 1.3);
    });
  }
  // The laces go where his shoes really are, whichever pair he has on.
  settleLaces() {
    const B = this.owner.B; if (!B?.toesL) return; const l = B.toesL.getWorldPosition(new V3()), r = B.toesR.getWorldPosition(new V3());
    for (const g of this.lace) { g.position.set((l.x + r.x) / 2 - .055, .012, (l.z + r.z) / 2); g.scale.z = clamp(Math.abs(l.z - r.z) / .21, .6, 1.6); }
  }

  // ---------- the button ----------
  ring() {
    const c = this.crimes, from = c.from(), n = ++this.rings; let hit = false;
    c.drive((t) => {
      c.stepTo(from, BELL[0], .885, 0, t, .4); t -= .4; if (t < 0) { c.set(POSES.stand, .2); return; }
      c.set(POSES.stand, .3); const up = span(t, 0, .25) * (1 - span(t, .6, .85)), press = span(t, .3, .42) * (1 - span(t, .5, .6));
      c.pose.fl[0] = lerp(.03, .004, up); c.pose.fl[1] = lerp(.02, .325, up); c.pose.fl[2] = lerp(.125, .165 + .045 * press, up); c.pose.shY = lerp(.205, .235, up); c.pose.headY = lerp(.292, .34, up); c.pose.headP = -.1; c.pose.headYaw = lerp(0, -.25, up);
      this.bell.userData.knob.position.z = -.016 + .008 * press;
      if (!hit && t > .38) { hit = true; c.sound('ding'); this.sign.visible = true; this.bell.userData.red.emissiveIntensity = 2.2; this.rang(n); }
      return t < .95;
    });
  }
  rang(n) {
    this.after(.7, () => this.say('bell' + n));
    if (n === 3) { this.crimes.done('bell'); this.after(1, () => { this.say('bell4'); this.say('m:bell'); this.blame(9); }); return; }
    // they look at the driver first, then round for whoever did it
    this.alarm(this.stander, [1.3, .55, .85], 3, 1.6); if (n === 2) this.alarm(this.mother, [1.3, .55, .85], 3.4, 1.6);
  }

  // ---------- every frame ----------
  update(dt) {
    const g = this.game, P = this.P, play = this.on && !this.over && g.mode === 'play' && !g.switching;
    const was = this.v; if (this.on || this.level.flags.stopping) {
      const red = this.level.flags.stopping || play && LIGHTS.some(([a, b]) => this.t > a && this.t < b);
      this.v += clamp((red ? 0 : CRUISE) - this.v, -3.4 * dt, 2.1 * dt);
    }
    const pull = (this.v - was) / Math.max(dt, 1e-4); this.pull += (pull - this.pull) * Math.min(1, dt * 7);
    this.roll(dt); this.lean();
    this.crimes.update(dt);
    this.gaze(dt, play); this.airs.update(dt);
    this.duck(dt, play);
    if (!play) return;
    this.t += dt;
    for (const x of this.todo.filter(x => x.at <= this.t)) { this.todo.splice(this.todo.indexOf(x), 1); x.fn(); }
    // no jumping up through a seat; and in the aisle, hold on or slide
    if (this.under && P.arc && !P.locked && P.arc.phase !== 'air' && !this.crimes.act) P.arc = null;
    if (!P.arc && !P.locked && !P.sneaking && Math.abs(this.pull) > 1.4 && !this.under) P.slide(-this.pull * .13 * dt, 0, this.level.world);
    // there is no room to sit up under a seat, so he makes a loaf of himself
    this.rest = P.speed < .05 && !P.arc && !P.locked ? (this.rest || 0) + dt : 0;
    if (this.under && this.rest > 2.5) P.idle = Math.max(P.idle, 22.1);
    if (!this.warned && this.t > LIGHTS[0][0]) { this.warned = true; this.say('brake', { quiet: true }); }
    if (!this.hinted && this.t > 15 && !this.done.size && !this.tugs && !g.talking) { this.hinted = true; this.say('rideHint', { quiet: true }); }
    if (!this.dropped && this.t > 31 && this.calm > 1 && !g.talking && !this.crimes.act && (!g.watch || this.under && this.rest > .3)) { this.dropped = true; this.drop = { t: 0 }; }
    if (this.drop) this.fetch(dt);
    if (!this.told1 && this.t > this.length - 16 && !this.leaveAt) { this.told1 = true; this.say('soon', { quiet: true }); }
    this.tell(dt);
    if ((this.t > this.length || this.t > (this.leaveAt || 1e9)) && !P.arc && !P.locked && !this.drop && !g.talking || this.t > this.length + 12 && !P.locked) this.finish();
  }
  // The camera follows him under the seats. On the floor, with a seat in the way, it looks along underneath; up on a seat it goes over the top.
  duck(dt, play) {
    const g = this.game, rig = g.rig, P = this.P, O = this.level.camOpts, floor = P.pos.y < .3 && !P.arc; let low = false;
    if (play && !rig.fixed) {
      const c = Math.cos(rig.pitch); this.ray.set(rig.target, new V3(Math.sin(rig.yaw) * c, Math.sin(rig.pitch), Math.cos(rig.yaw) * c)); this.ray.far = rig.dist + .1;
      const hidden = this.ray.intersectObjects(this.screens, false).length > 0; low = floor && (!!this.under || hidden);
      if (floor && rig.manualT <= 0 && Math.abs(P.pos.z) > .3) { // between the seats it drifts round to the aisle side of him, clear of the seat legs
        const aisle = P.pos.z > 0 ? Math.PI : 0, off = Math.atan2(Math.sin(rig.yaw - aisle), Math.cos(rig.yaw - aisle)); if (Math.abs(off) > .75) rig.yaw -= (off - Math.sign(off) * .75) * Math.min(1, dt * 2.5);
      }
      if (hidden && !floor && rig.pitch < 1) rig.pitch += (1 - rig.pitch) * Math.min(1, dt * 3);
    }
    O.ceiling += ((low ? .47 : 2.42) - O.ceiling) * Math.min(1, dt * (low ? 9 : 3));
  }
  finish() {
    if (this.over) return; this.over = true; const g = this.game, L = this.level;
    for (const e of this.eyes) { e.h.blind = true; e.h.meter = 0; } g.ui.meter(0); g.ui.prompt(null); L.cinematic = true; g.input.enabled = false;
    g.ui.fade(1, .45, () => {
      if (g.level !== L || g.mode !== 'play') return;
      this.crimes.act = null; this.crimes.mouth && (this.crimes.mouth.obj.visible = false, this.crimes.mouth = null);
      L.arrive(this); g.ui.fade(0, .5);
    });
  }

  // Who is looking, and at what.
  gaze(dt, play) {
    if (this.blamed > 0) this.blamed -= dt;
    if (play) {
      if (!this.game.watch || this.P.hidden || this.next > .5) this.next -= dt;   // when he plays by himself, he gets the timing right
      if (this.next <= 0 && !this.eyes.some(e => e.t > 0) && !this.drop) { // somebody looks up
        const e = this.eyes[[2, 0, 2, 2, 1][this.turn++ % 5]], at = e.up[(Math.random() * e.up.length) | 0]; e.wait = 0; e.t = 2.1; e.look = new V3(...at); this.next = 5.5 + Math.random() * 2.5;
      }
    }
    if (!this.on) return;
    for (const e of this.eyes) {
      const h = e.h; if (h === this.owner && this.drop) continue;
      if (h === this.owner && this.airs.at && !(e.t > 0)) { h.head.rotation.x = 0; continue; }   // telling somebody something
      if (h.meter > .3 && play) e.t = Math.max(e.t, .4);      // he has seen something, and keeps looking
      if (e.t > 0 && play) {
        e.wait -= dt; if (e.wait <= 0) { e.t -= dt; h.blind = e.wait > -.55; if (h.meter < .42) h.lookAt = e.look; h.head.rotation.x = 0; continue; }
      } else e.wait = 0;
      if (h === this.stander && play && (this.actT = (this.actT ?? 1) - dt) < 0) { this.actT = 8; h.play(this.actN = this.actN === 'pull' ? 'wall' : 'pull'); }
      h.blind = true; h.head.rotation.x = this.blamed > 0 ? 0 : e.down;
      h.lookAt = this.blamed > 0 ? (h === this.owner ? this.mother : this.owner).root.position.clone().setY(1.15) : e.at;
    }
  }
  // Lucas sees him wherever he is not hidden, and says so. His mother looks. She never quite believes it.
  tell(dt) {
    const c = this.child, P = this.P, v = c.sees(P, this.level.world); this.hush -= dt;
    c.meter = clamp(c.meter + (v > 0 ? v * .8 : -.5) * dt, 0, 1);
    if (this.pointing > 0) { this.pointing -= dt; if (this.pointing <= 0) c.reach = 0; } else c.lookAt = c.meter > .25 ? P.pos.clone() : null;
    c.scanAmp = .85; c.scanRate = .7;
    if (c.meter < 1 || this.hush > 0 || this.drop || this.blamed > 0) return;
    const n = this.told++ % 3 + 1; this.hush = 15; c.meter = 0; c.reach = .7; this.pointing = 2.6; c.lookAt = P.pos.clone();
    this.say('spot' + n, { plain: true }); this.alarm(this.mother, P.pos.toArray(), 1.5, 2); this.alarm(this.stander, P.pos.toArray(), 1.8, 2);   // she can hear, she just doesn't speak
    this.after(3.7, () => { if (this.mother.meter < .4) this.say('mum' + n); });
  }
  // Théo drops his phone and comes down to look for it. Under the seat and still, a black cat is a shadow.
  fetch(dt) {
    const o = this.owner, d = this.drop, was = d.t, P = this.P, at = (t) => was < t && d.t >= t; d.t += dt; o.blind = true;
    if (at(.05)) { this.say('oups'); this.game.sound('nudge'); o.look.phone = false; this.fallen.visible = true; o.head.rotation.x = .3; }
    if (at(1.5)) { o.lookAt = this.fallen.position; o.stoop = 1; }
    if (at(2.2)) { o.reach = 1; o.lookAt = this.fallen.position.clone().setY(-.4); }
    const near = Math.hypot(P.pos.x - o.root.position.x, P.pos.z - o.root.position.z) < 1.25 && P.pos.y < .3;
    if (d.t > 2.3 && d.t < 4.4) { if (near) d.near = true; if (near && (!P.hidden || P.speed > .08)) o.meter = Math.min(1, o.meter + dt * 1.7); if (o.meter >= .6 && !d.saw) { d.saw = true; this.say('maybeO'); this.alarm(this.stander, P.pos.toArray(), .3, 3); } }   // no, he can't be: Pépin is at home. But she has seen him looking
    if (at(4.3)) { this.fallen.visible = false; o.look.phone = true; o.reach = 0; }
    if (at(4.6)) { o.stoop = 0; o.lookAt = null; o.head.rotation.x = .4; }
    if (d.t > 5.8) { this.drop = null; this.next = Math.max(this.next, 3); if (d.near) this.say('phew', { quiet: true }); }
  }
  // An orange, off somebody's shopping. It goes wherever the bus sends it, or he does.
  roll(dt) {
    const f = this.fruit, p = f.obj.position, P = this.P; if (!this.on) return;
    if (Math.abs(this.pull) > .4) { f.v.x -= this.pull * .32 * dt; f.awake = true; }
    const dx = p.x - P.pos.x, dz = p.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d < .17 && P.pos.y < .2 && !this.over) { const k = .45 + P.speed * .8; if (Math.hypot(f.v.x, f.v.z) < .3) this.game.sound('nudgeCard'); f.v.x = dx / (d || 1) * k; f.v.z = dz / (d || 1) * k; f.awake = true; }
    f.step(dt, this.level.world);
  }
  lean() { const a = clamp(-this.pull * .02, -.06, .07); for (const h of [this.owner, this.mother, this.child, this.stander]) if (!h.falling) { const u = h === this.stander ? 1 : .5; h.body.rotation.x = a * u; } }

  // Caught by Théo, he stands up in the aisle first, so there is room for the photo. Anyone else takes it from where they are.
  found(h) {
    this.over = true; const o = this.owner; for (const e of this.eyes) e.h.body.rotation.x = 0;
    if (h === o) { o.crouch = 0; o.stoop = 0; o.reach = 0; o.head.rotation.x = 0; o.root.position.set(2.2, 0, 0); this.fallen.visible = false; return null; }
    const e = h.eye, to = this.P.pos.clone().sub(e); return e.addScaledVector(to, Math.min(.4, .3 / to.length()));
  }
}

// ---------- "watch me play" ----------
const quiet = (secs) => ({ until: (g) => g.level.ride.calm > secs && !g.player.locked && !g.player.arc && g.level.ride.t > 1 });
const free = { until: (g) => !g.player.locked && !g.player.arc };
const act = [{ act: true }, { wait: .1 }, free, { wait: .25 }];
const press = [quiet(3.2), { go: [1.72, .28] }, { jump: [1.28, SEAT, .8] }, ...act, { jump: [1.7, 0, .3] }, { go: [1.25, .62] }, { wait: 5.2 }];
export const ROUTE = [
  { wait: 5 }, { go: [2.5, .66] }, ...act, ...act, { wait: 2.8 }, ...act,
  quiet(4.6), { go: [2.05, .12] }, { jump: [2.4, SEAT, -.56] }, ...act, ...act, ...act, { jump: [2.0, 0, .1] }, { go: [1.62, .5] }, { go: [1.25, .62] }, { wait: 4.5 },
  quiet(3.5), { go: [1.05, .02] }, { go: [.98, -.24], r: .14, timeout: 2 }, { act: true }, { wait: .1 }, free, { go: [1.1, .1] }, { go: [1.2, .62] }, { wait: 2 }, ...act,
  ...press, ...press, ...press,
  quiet(3), { go: [1.62, .5] }, { go: [1.8, .72] }, ...act, { go: [1.3, .66] }, { wait: 40 },
];
