// Pépin: animation and poses.
// Works out where his spine, head, tail and legs are every frame (the legs by simple two-joint IK, so
// every pose keeps his paws where they should be) and hands those joints to pepin-model.js, which draws him.
import * as THREE from 'three';
import { PepinModel } from './pepin-model.js';
import { STANCES } from './stances.js';
import { Paws, Tail, Habits, wash } from './cat-moves.js';
import { TANTRUM_POSES, tantrum, fume, STOMP } from './tantrums.js';

const AFLAT = [-.5, .3, -1];     // his ears when he is angry: out sideways and back, but still showing above the fur
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = t => t * t * (3 - 2 * t);
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

// Pépin's look. Mirror mode changes these; later this is where unlockable looks plug in.
export const DEFAULT_LOOK = {
  fur: '#1f1917',      // black, a soft brown-black where light reaches it
  warm: '#46301f',     // the rusty brown in the sun
  sheen: '#8d93a3',    // the cool shine along the hairs
  eyes: '#b3ab58',     // yellow-green
  collar: '#9e2a2b',   // red leather
  tag: '#c9a24c',      // brass tag
  socks: false,        // white paws
  locket: false,       // white chest patch
  hat: null,           // what he is wearing, from WARDROBE in outfits.js, such as 'cap:grey'
  scarf: null,
};

// [name, value], and for the collar its French name, for the lost-and-found poster
export const LOOK_OPTIONS = {
  eyes: [['Mushy pea', '#b3ab58'], ['Bitter', '#d9a21b'], ['Mustard', '#e7c33a'], ['Dales green', '#7bb34a'], ['Copper kettle', '#c96a22'], ['Strong tea', '#a88a3a']],
  collar: [['Red', '#9e2a2b', 'rouge'], ['Navy', '#23345e', 'bleu'], ['Bottle green', '#2f5b3d', 'vert'], ['Mustard', '#c79a2a', 'moutarde'], ['No collar', null]],
  tag: [['Brass', '#c9a24c'], ['Silver', '#cfd3d6'], ['Copper', '#b8693d']],
  socks: [['No', false], ['White socks', true]],
  locket: [['No', false], ['White bib', true]],
};

// Pose parameters, in Pépin's own space (metres, radians; +z is forward, y is up).
// elbow: how far his elbows stand up beside his back, as they do when he stalks, rather than folding behind him.
// grump: how far his upper lids come down and in, from 0 (wide eyed) to 1 (furious).
const BASE = {
  hipY: .2, hipZ: -.11, shY: .205, shZ: .11, arch: .012,
  headY: .292, headZ: .182, headP: -.08, headYaw: 0, headRoll: 0,
  fl: [.03, .02, .125], fr: [-.03, .02, .125], bl: [.036, .012, -.112], br: [-.036, .012, -.112],
  hock: [.066, -.024], tailUp: .35, tailCurl: .1, tailSide: 0, tailWrap: 0, sway: .18,
  ears: .12, eyes: 1, grump: .5, jaw: 0, roll: 0, wiggle: 0, lick: 0, breathe: 1, elbow: 0,
};

const P = (o) => ({ ...BASE, ...o });

export const POSES = {
  stand: P({}),
  sneak: P({ hipY: .14, shY: .125, shZ: .12, headY: .17, headZ: .215, headP: .02, tailUp: -.05, tailCurl: .05, ears: .35, sway: .05, elbow: .6,
    fl: [.034, .02, .14], fr: [-.034, .02, .14], bl: [.04, .012, -.1], br: [-.04, .012, -.1], hock: [.05, -.04] }),
  sit: P({ hipY: .078, hipZ: -.065, shY: .218, shZ: .062, arch: 0, headY: .33, headZ: .1, headP: -.04,
    fl: [.026, .02, .085], fr: [-.026, .02, .085], bl: [.046, .012, .02], br: [-.046, .012, .02], hock: [.012, -.074],
    tailWrap: 1, sway: .04 }),
  loaf: P({ hipY: .085, hipZ: -.1, shY: .092, shZ: .1, arch: .02, headY: .168, headZ: .168, headP: .06,
    fl: [.024, .03, .055], fr: [-.024, .03, .055], bl: [.05, .012, -.035], br: [-.05, .012, -.035], hock: [.012, -.074],
    tailWrap: .75, tailUp: -.1, eyes: .5, ears: .1, sway: .02 }),
  curl: P({ roll: 1.5, hipY: .075, hipZ: -.08, shY: .075, shZ: .08, arch: .09, headY: .06, headZ: .1, headP: .05, headRoll: -1.45, headYaw: -.2,
    fl: [.02, .0, .1], fr: [-.02, -.01, .08], bl: [.03, .0, -.02], br: [-.03, -.01, -.04], hock: [.01, -.07],
    tailUp: -.4, tailCurl: .55, tailSide: -.6, eyes: 0, sway: 0, breathe: 1.6 }),
  side: P({ roll: 1.45, hipY: .08, hipZ: -.11, shY: .08, shZ: .11, arch: .015, headY: .1, headZ: .2, headP: -.05, headRoll: -.9,
    fl: [.04, -.02, .2], fr: [-.03, -.03, .18], bl: [.04, -.03, -.16], br: [-.03, -.04, -.18], hock: [.04, -.04],
    tailUp: 0, tailCurl: .05, eyes: .35, sway: .03 }),
  groom: P({ hipY: .078, hipZ: -.065, shY: .218, shZ: .062, headY: .31, headZ: .12, headP: .35, headYaw: -.25,
    fl: [.026, .02, .085], fr: [-.016, .246, .192], bl: [.046, .012, .02], br: [-.046, .012, .02], hock: [.012, -.074],
    tailWrap: 1, sway: .02, lick: 1, eyes: .7 }),
  stretch: P({ hipY: .235, hipZ: -.12, shY: .1, shZ: .17, arch: -.035, headY: .14, headZ: .27, headP: -.3,
    fl: [.03, .015, .29], fr: [-.03, .015, .29], bl: [.036, .012, -.13], br: [-.036, .012, -.13], hock: [.07, -.02],
    tailUp: .95, tailCurl: .05, eyes: .4, jaw: .8, sway: .05 }),
  arch: P({ hipY: .215, hipZ: -.085, shY: .215, shZ: .085, arch: .1, headY: .25, headZ: .17, headP: .18,
    fl: [.026, .02, .1], fr: [-.026, .02, .1], bl: [.03, .012, -.085], br: [-.03, .012, -.085], hock: [.075, -.015],
    tailUp: 1.45, tailCurl: -.05, ears: 1, jaw: .55, sway: 0 }),
  meow: P({ hipY: .078, hipZ: -.065, shY: .218, shZ: .062, headY: .335, headZ: .105, headP: -.45,
    fl: [.026, .02, .085], fr: [-.026, .02, .085], bl: [.046, .012, .02], br: [-.046, .012, .02], hock: [.012, -.074],
    tailWrap: .6, tailUp: .6, jaw: 1, sway: .1 }),
  tilt: P({ hipY: .078, hipZ: -.065, shY: .218, shZ: .062, headY: .33, headZ: .105, headP: -.12, headRoll: .42, headYaw: .18,
    fl: [.026, .02, .085], fr: [-.026, .02, .085], bl: [.046, .012, .02], br: [-.046, .012, .02], hock: [.012, -.074],
    tailWrap: .8, sway: .08 }),
  question: P({ tailUp: 1.48, tailCurl: .42, headP: -.18, sway: .06 }),
  statue: P({ hipY: .078, hipZ: -.055, shY: .238, shZ: .045, headY: .352, headZ: .085, headP: -.02,
    fl: [.015, .02, .075], fr: [-.015, .02, .075], bl: [.042, .012, .02], br: [-.042, .012, .02], hock: [.012, -.074],
    tailWrap: 1, sway: 0 }),
  hunt: P({ hipY: .135, hipZ: -.1, shY: .09, shZ: .12, arch: -.01, headY: .135, headZ: .22, headP: -.05,
    fl: [.036, .02, .15], fr: [-.036, .02, .15], bl: [.045, .012, -.06], br: [-.045, .012, -.06], hock: [.035, -.06],
    tailUp: -.12, tailCurl: .02, ears: -.15, wiggle: 1, sway: .25, elbow: .6 }),
  meerkat: P({ hipY: .08, hipZ: -.045, shY: .31, shZ: .0, arch: -.01, headY: .405, headZ: .045, headP: -.05,
    fl: [.026, .245, .055], fr: [-.026, .245, .055], bl: [.045, .012, .02], br: [-.045, .012, .02], hock: [.012, -.074],
    tailUp: -.3, tailCurl: .1, tailWrap: .4, ears: -.1, sway: .1 }),
  roll: P({ roll: 3.05, hipY: .08, hipZ: -.11, shY: .08, shZ: .11, arch: -.02, headY: .1, headZ: .2, headP: -.6, headRoll: .2,
    fl: [.04, -.03, .15], fr: [-.04, -.05, .13], bl: [.05, -.04, -.07], br: [-.05, -.02, -.1], hock: [.03, -.02],
    tailUp: -.1, tailCurl: .2, tailSide: .4, sway: .2, eyes: .8 }),
  hang: P({ hipY: .02, hipZ: -.05, shY: .27, shZ: .1, arch: -.02, headY: .295, headZ: .168, headP: -.2,
    fl: [.052, .33, .18], fr: [-.052, .33, .18], bl: [.04, -.05, -.02], br: [-.04, -.06, 0], hock: [.04, -.02],
    tailUp: -1.1, tailCurl: .1, sway: .4, ears: .2 }),
  carried: P({ hipY: .05, hipZ: -.07, shY: .2, shZ: .06, arch: -.01, headY: .29, headZ: .12, headP: -.05,
    fl: [.03, .14, .13], fr: [-.03, .14, .13], bl: [.04, -.02, -.02], br: [-.04, -.02, -.0], hock: [.03, -.03],
    tailUp: -.75, tailCurl: .05, tailSide: 1.25, sway: .15, eyes: .6, ears: .1 }),
  // in Théo's arms, and wishing he weren't: stiff, ears flat, leaning away with his face turned from all of it
  disgust: P({ hipY: .05, hipZ: -.07, shY: .2, shZ: .06, arch: -.025, headY: .305, headZ: .135, headP: -.2, headYaw: .75, headRoll: .1,
    fl: [.045, .15, .165], fr: [-.045, .15, .165], bl: [.05, -.03, -.01], br: [-.05, -.035, .015], hock: [.03, -.03],
    tailUp: -.75, tailCurl: .05, tailSide: 1.25, sway: .3, eyes: .6, ears: 1, grump: 1 }),
  // sat with his back up and his head turned: he has seen it, and he thinks nothing of it
  // he has seen somebody he can't stand
  glare: P({ hipY: .085, hipZ: -.075, shY: .185, shZ: .085, arch: .015, headY: .262, headZ: .152, headP: .1,
    fl: [.026, .02, .1], fr: [-.026, .02, .1], bl: [.048, .012, .005], br: [-.048, .012, .005], hock: [.012, -.074],
    tailUp: .1, tailCurl: .1, sway: .9, ears: .85, eyes: .8, jaw: .12, grump: 1 }),
  scorn: P({ hipY: .078, hipZ: -.065, shY: .222, shZ: .058, headY: .338, headZ: .092, headP: -.16, headYaw: .6, headRoll: .08,
    fl: [.026, .02, .085], fr: [-.026, .02, .085], bl: [.046, .012, .02], br: [-.046, .012, .02], hock: [.012, -.074],
    tailWrap: .8, sway: .12, eyes: .65, ears: .8, grump: .9 }),
  // a loaf, but a bitter one
  sulk: P({ hipY: .085, hipZ: -.1, shY: .09, shZ: .1, arch: .03, headY: .15, headZ: .165, headP: .12,
    fl: [.024, .03, .055], fr: [-.024, .03, .055], bl: [.05, .012, -.035], br: [-.05, .012, -.035], hock: [.012, -.074],
    tailWrap: .75, tailUp: -.1, eyes: .6, ears: .85, sway: .06, grump: .95 }),
};

// The four stances, stood up ('creepy') and sat down ('creepySit').
for (const k in STANCES) { POSES[k] = P(STANCES[k].stand); POSES[k + 'Sit'] = P(STANCES[k].sit); }
for (const k in TANTRUM_POSES) POSES[k] = P(TANTRUM_POSES[k]);   // losing his temper

// The poses shown in the mirror, with his names for them.
export const MIRROR_POSES = [
  ['scorn', 'Not impressed'], ['sit', 'Sat'], ['sulk', 'Sulking'], ['statue', 'Town hall statue'], ['loaf', 'Loaf'], ['groom', 'Quick wash'],
  ['stretch', 'Stretch'], ['arch', 'Come any closer'], ['meow', 'Complaint'], ['tilt', 'You what?'],
  ['question', 'Question mark'], ['hunt', 'After a pigeon'], ['meerkat', 'Looking for t\u2019exit'],
  ['roll', 'Belly (don\u2019t)'], ['side', 'Lie-down'], ['curl', 'Kip'], ['stand', 'Stood up'],
  ...Object.keys(STANCES).map(k => [k, STANCES[k].mirror]),
];

function lerpPose(cur, tgt, k) {
  for (const key in tgt) {
    const t = tgt[key];
    if (Array.isArray(t)) { const c = cur[key]; for (let i = 0; i < t.length; i++) c[i] = lerp(c[i], t[i], k); }
    else cur[key] = lerp(cur[key], t, k);
  }
}
// The same, but he gathers speed and settles instead of setting off at full tilt, and his head goes before his haunches.
const LEAD = { headY: 1.25, headZ: 1.25, headP: 1.4, headYaw: 1.4, headRoll: 1.2, ears: 1.9, eyes: 1.8, jaw: 1.8, grump: 1.5, lick: 1.8, hipY: .85, hipZ: .9, hock: .85, tailUp: .7, tailCurl: .7, tailWrap: .6 };
function easePose(cur, tgt, vel, rate, dt) {
  const go = (a, b, v, w) => { const e = Math.exp(-w * dt), d = a - b, k = (v + w * d) * dt; return [b + (d + k) * e, (v - w * k) * e]; };
  for (const key in tgt) {
    const t = tgt[key], w = rate * 1.75 * (LEAD[key] || 1);
    if (Array.isArray(t)) { const c = cur[key], v = vel[key] || (vel[key] = t.map(() => 0)); for (let i = 0; i < t.length; i++) [c[i], v[i]] = go(c[i], t[i], v[i], w); }
    else [cur[key], vel[key]] = go(cur[key], t, vel[key] || 0, w);
  }
}
function clonePose(p) { const o = {}; for (const k in p) o[k] = Array.isArray(p[k]) ? p[k].slice() : p[k]; return o; }

// Two-joint IK in 3D: returns the middle joint.
function solve2(A, T, l1, l2, hint, out) {
  const d = new THREE.Vector3().subVectors(T, A);
  let dist = d.length();
  const maxd = (l1 + l2) * 0.999;
  if (dist > maxd) { d.multiplyScalar(maxd / dist); dist = maxd; T = A.clone().add(d); }
  if (dist < 1e-4) dist = 1e-4;
  const dir = d.clone().divideScalar(dist);
  const ca = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
  const sa = Math.sqrt(1 - ca * ca);
  const perp = hint.clone().sub(dir.clone().multiplyScalar(hint.dot(dir)));
  if (perp.lengthSq() < 1e-8) perp.set(0, 0, 1);
  perp.normalize();
  out.copy(A).addScaledVector(dir, l1 * ca).addScaledVector(perp, l1 * sa);
  return T;
}

export class Cat {
  constructor(look = DEFAULT_LOOK, Model = PepinModel) {
    this.look = { ...look };
    this.root = new THREE.Group();          // world position and facing
    this.pivot = new THREE.Group();         // rolls round its centre for lying poses
    this.body = new THREE.Group();
    this.pivot.position.y = .075; this.body.position.y = -.075;
    this.root.add(this.pivot); this.pivot.add(this.body);
    this.pose = clonePose(POSES.stand);
    this.target = POSES.stand;
    this.time = 0; this.speed = 0; this.turn = 0; this.push = 0; this.live = 0; this.blinkT = 2; this.blink = 0;
    this.poseRate = 6; this.poseTime = 0; this.vel = {};
    this.paws = new Paws(); this.tail = new Tail(10); this.habits = new Habits();
    this.blade = {};
    this.fury = 0; this.anger = 0; this.song = null;         // how cross he should look, how cross he looks, and the noise he is making
    this.at = new THREE.Vector3(); this.placed = false;     // where he was last frame
    this._build();
    this.model = new Model(this);
    this.model.setLook(this.look);
    this.update(0);
  }

  setLook(look) { Object.assign(this.look, look); this.model.setLook(this.look); }

  _build() {
    // The joints. The model (pepin-model.js) hangs his skin and fur on them.
    const leg = (side) => ({ side, hip: V(0, 0, 0), knee: V(0, 0, 0), hock: V(0, 0, 0), foot: V(0, 0, 0) });
    const arm = (side) => ({ side, shoulder: V(0, 0, 0), elbow: V(0, 0, 0), foot: V(0, 0, 0) });
    this.legs = { bl: leg(1), br: leg(-1), fl: arm(1), fr: arm(-1) };
    this.head = new THREE.Object3D();
    this.jaw = new THREE.Object3D(); this.jaw.position.set(0, -.016, .008);
    this.ears = [1, -1].map(s => { const g = new THREE.Object3D(); g.position.set(s * .0285, .0255, -.007); return { g, s }; });
  }

  // Choose what Pépin is doing. name is a key of POSES.
  setPose(name, rate = 6) {
    if (name !== this.poseName) this.poseTime = 0;
    this.target = POSES[name] || POSES.stand; this.poseName = name; this.poseRate = rate;
  }
  // Something at this point in the world has caught his attention, for so many seconds.
  notice(point, secs) { this.habits.notice(point, secs); }
  // He is making a noise: his mouth opens this wide (0 to 1) for so many seconds.
  mouth(open, secs) { this.song = { open, secs, t: 0 }; }
  get gait() { return this.paws.gait; }

  // motion: { speed (m/s), crouch, hang, turn, jump, pitch, give }
  //   His paws follow how far his root has really moved; speed only says that he is walking, and is the most it can be.
  //   stance: which of STANCES he is walking in, if any
  //   air: his paws are off the ground
  //   room: how much space there is behind him; short of it, his tail goes up instead of through the wall
  //   jump: a ready-made pose for this instant of a jump, pitch: nose up (radians), give: his Suspension
  update(dt, motion = {}) {
    this.time += dt; this.poseTime += dt;
    const t = this.time;
    let p = this.pose;
    const own = !motion.jump && !motion.hang, still = own ? 1 : 0;   // is he moving himself, or is the jump moving him?
    const move = this._moved(dt, motion.speed || 0);
    const before = this.speed;
    this.speed = lerp(this.speed, move.speed, clamp(dt * 10, 0, 1));
    const sp = this.speed;
    this.turn = lerp(this.turn, own ? motion.turn || 0 : 0, clamp(dt * 9, 0, 1));
    this.push = lerp(this.push, dt && own ? clamp((sp - before) / dt, -5, 5) : 0, clamp(dt * 8, 0, 1));
    this.live = dt ? lerp(this.live, still, clamp(dt * (own ? 5 : 14), 0, 1)) : this.live;
    // Target pose for locomotion.
    let tgt = this.target;
    if (motion.jump) tgt = motion.jump;
    else if (motion.hang) tgt = POSES.hang;
    else if (this.poseName === 'groom') { tgt = clonePose(tgt); wash(tgt, this.poseTime); }
    else if (this.poseName === 'prancy' && !(this.going > .1)) {                       // he can't keep his feet still
      tgt = clonePose(tgt); const beat = Math.sin(this.poseTime * 6.5) * smooth(clamp(Math.sin(this.poseTime * 1.1) * 3 + 1, 0, 1)), high = STANCES.prancy.tap;
      tgt.fl[1] += Math.max(0, beat) * high; tgt.fr[1] += Math.max(0, -beat) * high; tgt.fl[2] += Math.max(0, beat) * .012; tgt.fr[2] += Math.max(0, -beat) * .012;
    }
    else if (this.poseName in TANTRUM_POSES) { tgt = clonePose(tgt); tantrum(this.poseName, tgt, this.poseTime); }
    const angry = this.anger = dt ? lerp(this.anger, this.fury, clamp(dt * 3.5, 0, 1)) : this.anger;
    if (angry > .62) this.stomping = true; else if (angry < .45) this.stomping = false;
    const style = own && !motion.crouch ? STANCES[motion.stance]?.walk || (this.stomping ? STOMP : null) : null;
    if (motion.jump) {
      // the jump sets every joint itself; only his tail follows late, like the rope it is
      const { tailUp, tailCurl, tailWrap } = p, k = clamp(dt * 11, 0, 1);
      lerpPose(p, tgt, 1);
      p.tailUp = lerp(tailUp, tgt.tailUp, k); p.tailCurl = lerp(tailCurl, tgt.tailCurl, k); p.tailWrap = lerp(tailWrap, 0, k);
      this.vel = {};
    } else if (!dt || this.poseRate >= 20 || this.poseName === 'mischief') { lerpPose(p, tgt, dt ? clamp(dt * this.poseRate, 0, 1) : 1); this.vel = {}; }
    else easePose(p, tgt, this.vel, this.poseRate, dt);
    const settled = p; if (motion.give) p = motion.give.apply(p, motion.pitch);
    if (angry > .01 && own) p = fume(p, angry);

    // Paws: planted on the floor, or picked up and moved.
    const walk = sp > .035 && move.speed > .02 && own && !this.target.roll;
    const loose = !own || Math.abs(p.roll) > .1 || p.hipY < .06 || this.poseName === 'mischief';
    const at = this.paws.update(dt, settled, {
      dx: move.dx, dz: move.dz, turn: move.turn, rate: motion.turn || 0, speed: sp, crouch: motion.crouch, style,
      walk, free: loose && !walk, snap: !dt || !own || (this.poseRate >= 20 && this.poseTime < .1),
    });
    const feet = {}; for (const k of ['fl', 'fr', 'bl', 'br']) feet[k] = V(at[k].x, at[k].y, at[k].z);
    this.feet = feet;
    const { trot, duty, lag, run } = this.paws.g, ph = this.paws.gait * Math.PI * 2, mid = duty * Math.PI;
    const going = this.going = lerp(this.going || 0, walk ? 1 : 0, clamp(dt * 9, 0, 1)), low = motion.crouch ? .35 : 1;
    // his weight goes over whichever side is holding him up; walking he rises over each leg, trotting he bounces between them
    const side = lerp(.0065, .003, trot) * going * (style?.sway ?? 1), rise = lerp(.0035, -.007, trot) * going * low * (style?.bounce ?? 1), fore = ph - lag * Math.PI * 2 - mid;
    const hipX = Math.cos(ph - mid) * side, shX = Math.cos(fore) * side * .8, hipBob = Math.cos((ph - mid) * 2) * rise, bob = Math.cos(fore * 2) * rise;
    const H0 = this.habits, live = this.live, idle = live * (1 - going);
    H0.update(dt, this.poseName || 'stand', this.root, live * lerp(1, .35, going));
    const shift = Math.sin(t * .43) * Math.sin(t * .19 + 1) * .004 * idle * (p.tailWrap > .5 || p.roll > .1 ? .3 : 1);
    const breathe = (Math.sin(t * 2.2) * .0025 * p.breathe * (1 - H0.sink) + H0.breathIn * .007 - H0.sink * .004 * live);
    // before a pounce the back end shuffles, stops, and shuffles again
    const itch = motion.jump ? 1 : smooth(clamp(Math.sin(this.poseTime * 1.9 - .6) * 2.2, 0, 1));
    const wig = p.wiggle ? Math.sin(t * (motion.jump ? 9 : 13)) * .012 * p.wiggle * itch : 0;
    const bend = clamp(this.turn * .008, -.03, .03) * live;           // he curves into a turn, nose first
    const dig = this.push * .0022 * live * low;                         // back end down to set off, front end down to stop

    // Galloping, he folds in the middle as his back feet come through, and stretches out as they push.
    const gal = run * going, folds = Math.cos(ph - TAU * .95), rock = Math.sin(ph) * .016 * gal;

    // Spine.
    const H = V(wig + hipX + shift + bend * .3, p.hipY + hipBob * (1 - gal) - rock - gal * .012 + breathe * .4 - Math.max(0, dig), p.hipZ + folds * .026 * gal);
    const S = V(shX + shift * .6 + bend * .5, p.shY + bob * (1 - gal) + rock - gal * .012 + breathe + Math.min(0, dig), p.shZ - folds * .014 * gal);
    const M = H.clone().lerp(S, .5); M.y += p.arch + folds * .028 * gal; M.x -= bend * .7;
    const rump = H.clone().add(V(wig * .5 + hipX * .5 + bend * .5, -.022, -.045));
    const chest = S.clone().add(V(bend * .6, -.028, .046));
    const pts = [rump, H.clone().lerp(M, .1), H.clone().lerp(M, .55), M, M.clone().lerp(S, .5), S, chest];
    // nose up or down round the middle of his body, .2 above the floor
    const nose = motion.pitch || 0;
    this.pivot.rotation.set(-nose, 0, p.roll);
    this.pivot.position.set(0, nose ? .2 - .125 * Math.cos(nose) : .075, .125 * Math.sin(nose));

    // Legs. The hips and, much more, the shoulder blades swing with them: most of a cat's reach in front is shoulder blade.
    for (const s of ['l', 'r']) {
      const L = this.legs['b' + s], F = this.legs['f' + s], b = at['b' + s], f = at['f' + s];
      const back = (b.z - p['b' + s][2]) * going, ahead = (f.z - p['f' + s][2]) * going;
      const hipJ = V(H.x + L.side * .036, H.y - .02 - (b.up ? .004 : -.002) * going, H.z - .005 + clamp(back * .12, -.014, .014));
      const paw = feet['b' + s];
      // the heel lifts as the leg pushes off behind him, and folds up as it swings through
      const roll = b.gait ? (clamp(-back * 5.5, -.15, .6) + (b.up ? Math.sin(Math.PI * clamp((b.y - .012) / .04, 0, .5)) * .35 : 0)) * going : 0;
      const cr = Math.cos(roll), sr = Math.sin(roll), hock = V(paw.x, paw.y + p.hock[0] * cr - p.hock[1] * sr, paw.z + p.hock[1] * cr + p.hock[0] * sr);
      const kneeHint = V(0, .25, 1).normalize();
      const hk = solve2(hipJ, hock, .09, .088, kneeHint, L.knee);
      L.hip.copy(hipJ); L.hock.copy(hk); L.foot.copy(paw);
      const blade = this.blade[s] = lerp(this.blade[s] || 0, f.up ? -.005 : .007, clamp(dt * 14, 0, 1));
      const shJ = V(S.x + F.side * .03, S.y - .038 + blade * going * (motion.crouch ? 1.6 : 1), S.z - .005 + clamp(ahead * .42, -.048, .048));
      const wrist = feet['f' + s];
      const wr = solve2(shJ, wrist, .08, .085, V(F.side * p.elbow * .1, -.1 + p.elbow, -1).normalize(), F.elbow);
      F.shoulder.copy(shJ); F.foot.copy(wr);
    }

    // Neck and head.
    const blink = this._blink(dt) * p.eyes * (1 - H0.sleepy * .85 * live) * (1 - H0.narrow * live);
    const head = this.head;
    const lickBob = p.lick && this.poseName !== 'groom' ? Math.sin(t * 10) * .006 * p.lick : 0;
    // on the move his neck goes forward and his head stays level, whatever the rest of him is doing
    const go = going * low * (style && !style.low ? .3 : 1), nod = (H0.sink * .012 + H0.sleepy * .01) * live;
    const look = clamp(p.headYaw + (H0.yaw + clamp(this.turn * .11, -.55, .55)) * live, -1.25, 1.25);
    head.position.set(wig * .3 + bend * 1.5 + shift * .3 + Math.sin(look) * .012 * live, p.headY + bob * .2 + rock * .4 - gal * .03 + breathe * .6 + lickBob - go * lerp(.02, .012, trot) - nod, p.headZ + go * lerp(.012, .022, trot) + gal * .012);
    head.rotation.set(p.headP + lickBob * 6 + H0.pitch * live + go * .05 + nod * 6, look + (motion.look || 0), p.headRoll - bend * 2.5 + H0.roll * live, 'YXZ');
    const nb = S.clone().add(V(0, .012, -.006));
    const hb = new THREE.Vector3(0, -.025, -.03).applyEuler(head.rotation).add(head.position);
    const nm = nb.clone().lerp(hb, .5); nm.y += .006;
    // ears and eyes
    this.ears.forEach((e, i) => {
      const w = H0.ear[i], back = p.ears + (H0.sink * .25 - w.turn * .55) * live, snap = w.snap * live;
      e.g.rotation.set(lerp(-.15 - back * .9, AFLAT[0], this.anger) + snap * .12, e.s * (lerp(.28 + back * .5, AFLAT[1], this.anger) - w.turn * .35 * live), e.s * (lerp(-.42 - p.ears * .6, AFLAT[2], this.anger) - snap * .3));
    });
    const S0 = this.song; let sung = 0; if (S0) { S0.t += dt; if (S0.t < S0.secs) sung = S0.open * Math.sin(Math.PI * (S0.t / S0.secs) ** .6); else this.song = null; }
    this.jaw.rotation.x = Math.max(p.jaw, sung) * .42 + (p.lick ? Math.max(0, Math.sin(t * 10)) * .18 : 0);

    // Tail: a free curve blended with one wrapped round the paws.
    const n = 10, len = .29, base = rump.clone().add(V(0, .01, .005));
    const cross = clamp((p.grump - .55) / .4, 0, 1) * (p.eyes < .1 ? 0 : 1);
    const T = this.tail; T.update(dt, { side: p.tailSide, sway: p.sway, cross: cross * live, rage: this.anger * live, walk: going, swing: Math.sin(ph), turn: this.turn });
    const free = [base.clone()], wrap = [base.clone()];
    // no room behind him: up it goes, as far as it has to
    const up = Math.max(p.tailUp - gal * .25, motion.room < len ? Math.min(1.45, Math.acos(clamp(motion.room / len, 0, 1)) + .1) : -9);
    this.tailLift = lerp(this.tailLift || 0, up - p.tailUp, clamp(dt * 11, 0, 1));
    let pitch = p.tailUp + this.tailLift + clamp(-this.push * .03, -.12, .12) * live;
    const dir = new THREE.Vector3(), cur = base.clone();
    for (let i = 1; i < n; i++) {
      const u = i / (n - 1), yaw = T.yaw(i, p.tailSide);
      pitch += p.tailCurl * (i > 1 ? 1 : 0) * (i / n) * 1.6;
      dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
      cur.addScaledVector(dir, len / (n - 1));
      free.push(cur.clone());
      // wrapped: down to the floor behind the hips, then round his side towards the front paws, where the end of it drums
      const cz = p.hipZ + .045, end = clamp((u - .62) / .38, 0, 1), drum = Math.abs(T.a[i] - p.tailSide) * .055 + Math.abs(T.tip) * .03;
      if (u < .25) wrap.push(base.clone().lerp(V(0, .014, cz - .1), u / .25));
      else { const a = (u - .25) / .75 * Math.PI * .88; wrap.push(V(Math.sin(a) * (.095 + end * drum * .5), .013 + end * end * drum, cz - Math.cos(a) * .1)); }
    }
    const pts2 = free.map((f, i) => f.lerp(wrap[i], p.tailWrap));

    this.model.update(dt, {
      torso: pts, neck: [nb, nm, hb], head, jaw: this.jaw, ears: this.ears, tail: pts2, legs: this.legs,
      open: blink, grump: p.grump * (this.look.grump ?? 1), lick: p.lick, breath: 1 + Math.sin(t * 2.2) * .02 * p.breathe * (1 - H0.sink) + H0.breathIn * .045, speed: sp, pose: this.poseName, motion,
    });
  }

  // How far he has really travelled over the floor since last frame, in his own space. A wall in the way means no distance,
  // so he doesn't march on the spot; being picked up, or put somewhere else, doesn't count as walking.
  _moved(dt, speed) {
    const r = this.root, k = r.scale, a = r.rotation.y, c = Math.cos(a), s = Math.sin(a);
    const x = r.position.x - this.at.x, z = r.position.z - this.at.z, turn = this.placed ? angDiff(this.yaw, a) : 0;
    this.at.copy(r.position); this.yaw = a;
    const known = this.placed; this.placed = true;
    if (!known || !dt || speed < .005) return { dx: 0, dz: 0, turn: Math.abs(turn) < 12 * dt ? turn : 0, speed: 0 };
    const most = speed * 1.3 * dt + .001, far = Math.hypot(x, z);
    if (far > most * 2) return { dx: 0, dz: speed * dt / k.z, turn: 0, speed: speed / k.z };
    return { dx: (x * c - z * s) / k.x, dz: (x * s + z * c) / k.z, turn, speed: Math.min(far / dt, speed * 1.3) / k.z };
  }

  _blink(dt) {
    this.blinkT -= dt;
    if (this.poseName?.startsWith('creepy')) this.blinkT = Math.max(this.blinkT, .4);   // he doesn't
    if (this.blinkT < 0) { this.blink = .18; this.blinkT = 2.5 + Math.random() * 4; }
    if (this.blink > 0) { this.blink -= dt; return 1 - Math.sin((this.blink / .18) * Math.PI) * .95; }
    return 1;
  }
}
