// Pépin: animation and poses.
// Works out where his spine, head, tail and legs are every frame (the legs by simple two-joint IK, so
// every pose keeps his paws where they should be) and hands those joints to pepin-model.js, which draws him.
import * as THREE from 'three';
import { PepinModel } from './pepin-model.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = t => t * t * (3 - 2 * t);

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
// grump: how far his upper lids come down and in, from 0 (wide eyed) to 1 (furious).
const BASE = {
  hipY: .2, hipZ: -.11, shY: .205, shZ: .11, arch: .012,
  headY: .292, headZ: .182, headP: -.08, headYaw: 0, headRoll: 0,
  fl: [.03, .02, .125], fr: [-.03, .02, .125], bl: [.036, .012, -.112], br: [-.036, .012, -.112],
  hock: [.066, -.024], tailUp: .35, tailCurl: .1, tailSide: 0, tailWrap: 0, sway: .18,
  ears: .12, eyes: 1, grump: .5, jaw: 0, roll: 0, wiggle: 0, lick: 0, breathe: 1,
};

const P = (o) => ({ ...BASE, ...o });

export const POSES = {
  stand: P({}),
  sneak: P({ hipY: .14, shY: .125, shZ: .12, headY: .17, headZ: .215, headP: .02, tailUp: -.05, tailCurl: .05, ears: .35, sway: .05,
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
    tailUp: -.12, tailCurl: .02, ears: -.15, wiggle: 1, sway: .25 }),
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
  scorn: P({ hipY: .078, hipZ: -.065, shY: .222, shZ: .058, headY: .338, headZ: .092, headP: -.16, headYaw: .6, headRoll: .08,
    fl: [.026, .02, .085], fr: [-.026, .02, .085], bl: [.046, .012, .02], br: [-.046, .012, .02], hock: [.012, -.074],
    tailWrap: .8, sway: .12, eyes: .65, ears: .8, grump: .9 }),
  // a loaf, but a bitter one
  sulk: P({ hipY: .085, hipZ: -.1, shY: .09, shZ: .1, arch: .03, headY: .15, headZ: .165, headP: .12,
    fl: [.024, .03, .055], fr: [-.024, .03, .055], bl: [.05, .012, -.035], br: [-.05, .012, -.035], hock: [.012, -.074],
    tailWrap: .75, tailUp: -.1, eyes: .6, ears: .85, sway: .06, grump: .95 }),
};

// The poses shown in the mirror, with his names for them.
export const MIRROR_POSES = [
  ['scorn', 'Not impressed'], ['sit', 'Sat'], ['sulk', 'Sulking'], ['statue', 'Town hall statue'], ['loaf', 'Loaf'], ['groom', 'Quick wash'],
  ['stretch', 'Stretch'], ['arch', 'Come any closer'], ['meow', 'Complaint'], ['tilt', 'You what?'],
  ['question', 'Question mark'], ['hunt', 'After a pigeon'], ['meerkat', 'Looking for t\u2019exit'],
  ['roll', 'Belly (don\u2019t)'], ['side', 'Lie-down'], ['curl', 'Kip'], ['stand', 'Stood up'],
];

function lerpPose(cur, tgt, k) {
  for (const key in tgt) {
    const t = tgt[key];
    if (Array.isArray(t)) { const c = cur[key]; for (let i = 0; i < t.length; i++) c[i] = lerp(c[i], t[i], k); }
    else cur[key] = lerp(cur[key], t, k);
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
    this.time = 0; this.gait = 0; this.speed = 0; this.blinkT = 2; this.blink = 0;
    this.poseRate = 6;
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
  setPose(name, rate = 6) { this.target = POSES[name] || POSES.stand; this.poseName = name; this.poseRate = rate; }

  // motion: { speed (m/s), crouch, hang, turn, jump, pitch, give }
  //   air: his paws are off the ground
  //   jump: a ready-made pose for this instant of a jump, pitch: nose up (radians), give: his Suspension
  update(dt, motion = {}) {
    this.time += dt;
    const t = this.time;
    let p = this.pose;
    const speed = motion.speed || 0;
    this.speed = lerp(this.speed, speed, clamp(dt * 8, 0, 1));
    const sp = this.speed;
    // Target pose for locomotion.
    let tgt = this.target;
    if (motion.jump) tgt = motion.jump;
    else if (motion.hang) tgt = POSES.hang;
    if (motion.jump) {
      // the jump sets every joint itself; only his tail follows late, like the rope it is
      const { tailUp, tailCurl, tailWrap } = p, k = clamp(dt * 11, 0, 1);
      lerpPose(p, tgt, 1);
      p.tailUp = lerp(tailUp, tgt.tailUp, k); p.tailCurl = lerp(tailCurl, tgt.tailCurl, k); p.tailWrap = lerp(tailWrap, 0, k);
    } else lerpPose(p, tgt, dt ? clamp(dt * this.poseRate, 0, 1) : 1);
    if (motion.give) p = motion.give.apply(p, motion.pitch);

    // Gait: lateral walk at low speed, trot when fast. Feet plant and slide back in his own space.
    const moving = sp > .03 && !motion.jump && !motion.hang && !this.target.roll;
    const freq = clamp(.9 + sp * 2.1, .9, 4.4);
    this.gait += dt * freq * (moving ? 1 : 0);
    const trot = smooth(clamp((sp - .8) / .6, 0, 1));
    const duty = lerp(.62, .45, trot);
    const stance = sp * duty / freq;
    const lift = (motion.crouch ? .022 : .034) + trot * .02;
    const off = { bl: 0, fl: lerp(.25, .5, trot), br: .5, fr: lerp(.75, 0, trot) };
    const feet = {};
    for (const k of ['fl', 'fr', 'bl', 'br']) {
      const base = V(p[k][0], p[k][1], p[k][2]);
      if (moving) {
        const c = ((this.gait + off[k]) % 1 + 1) % 1;
        let dz, dy = 0;
        if (c < duty) dz = stance * (.5 - c / duty);
        else { const s = (c - duty) / (1 - duty); dz = stance * (-.5 + smooth(s)); dy = Math.sin(s * Math.PI) * lift; }
        const w = clamp(sp / .15, 0, 1);
        base.z += dz * w; base.y += dy * w;
      }
      feet[k] = base;
    }
    this.feet = feet;
    const bob = moving ? Math.sin(this.gait * Math.PI * 4) * .006 * clamp(sp, 0, 1.5) : 0;
    const breathe = Math.sin(t * 2.2) * .0025 * p.breathe;
    const wig = p.wiggle ? Math.sin(t * 9) * .012 * p.wiggle : 0;

    // Spine.
    const H = V(wig, p.hipY + bob * .7 + breathe * .4, p.hipZ);
    const S = V(0, p.shY + bob + breathe, p.shZ);
    const M = H.clone().lerp(S, .5); M.y += p.arch;
    const rump = H.clone().add(V(wig * .5, -.022, -.045));
    const chest = S.clone().add(V(0, -.028, .046));
    // a little side bend into turns
    const bend = clamp((motion.turn || 0) * .02, -.03, .03);
    M.x += bend;
    const pts = [rump, H.clone().lerp(M, .1), H.clone().lerp(M, .55), M, M.clone().lerp(S, .5), S, chest];
    // nose up or down round the middle of his body, .2 above the floor
    const nose = motion.pitch || 0;
    this.pivot.rotation.set(-nose, 0, p.roll);
    this.pivot.position.set(0, nose ? .2 - .125 * Math.cos(nose) : .075, .125 * Math.sin(nose));

    // Legs.
    for (const s of ['l', 'r']) {
      const L = this.legs['b' + s], F = this.legs['f' + s];
      const hipJ = V(L.side * .036 + wig, H.y - .02, H.z - .005);
      const paw = feet['b' + s];
      const hock = V(paw.x, paw.y + p.hock[0], paw.z + p.hock[1]);
      const kneeHint = V(0, .25, 1).normalize();
      const hk = solve2(hipJ, hock, .09, .088, kneeHint, L.knee);
      L.hip.copy(hipJ); L.hock.copy(hk); L.foot.copy(paw);
      const shJ = V(F.side * .03, S.y - .038, S.z - .005);
      const wrist = feet['f' + s];
      const wr = solve2(shJ, wrist, .08, .085, V(0, -.1, -1).normalize(), F.elbow);
      F.shoulder.copy(shJ); F.foot.copy(wr);
    }

    // Neck and head.
    const blink = this._blink(dt) * p.eyes;
    const head = this.head;
    const lickBob = p.lick ? Math.sin(t * 10) * .006 * p.lick : 0;
    head.position.set(wig * .3, p.headY + bob * .6 + breathe + lickBob, p.headZ);
    head.rotation.set(p.headP + lickBob * 6, p.headYaw + (motion.look || 0), p.headRoll, 'YXZ');
    const nb = S.clone().add(V(0, .012, -.006));
    const hb = new THREE.Vector3(0, -.025, -.03).applyEuler(head.rotation).add(head.position);
    const nm = nb.clone().lerp(hb, .5); nm.y += .006;
    // ears and eyes
    for (const e of this.ears) {
      const twitch = Math.max(0, Math.sin(t * .7 + e.s * 2)) > .995 ? .4 : 0;
      e.g.rotation.set(-.15 - p.ears * .9, e.s * (.28 + p.ears * .5), e.s * (-.42 - p.ears * .6) + twitch * e.s * .3);
    }
    this.jaw.rotation.x = p.jaw * .42 + (p.lick ? Math.max(0, Math.sin(t * 10)) * .18 : 0);

    // Tail: a free curve blended with one wrapped round the paws.
    const n = 10, len = .29, base = rump.clone().add(V(0, .01, .005));
    const free = [base.clone()], wrap = [base.clone()];
    let pitch = p.tailUp, yaw = p.tailSide;
    const dir = new THREE.Vector3(), cur = base.clone();
    for (let i = 1; i < n; i++) {
      const u = i / (n - 1);
      const sw = Math.sin(t * 1.6 - i * .55) * p.sway * (.2 + u) + (moving ? Math.sin(this.gait * Math.PI * 2 - i * .5) * .08 * u : 0);
      pitch += p.tailCurl * (i > 1 ? 1 : 0) * (i / n) * 1.6;
      dir.set(Math.sin(yaw + sw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw + sw) * Math.cos(pitch));
      cur.addScaledVector(dir, len / (n - 1));
      free.push(cur.clone());
      // wrapped: down to the floor behind the hips, then round his side towards the front paws
      const cz = p.hipZ + .045;
      if (u < .25) wrap.push(base.clone().lerp(V(0, .014, cz - .1), u / .25));
      else { const a = (u - .25) / .75 * Math.PI * .88; wrap.push(V(Math.sin(a) * .095, .013, cz - Math.cos(a) * .1)); }
    }
    const pts2 = free.map((f, i) => f.lerp(wrap[i], p.tailWrap));

    this.model.update(dt, {
      torso: pts, neck: [nb, nm, hb], head, jaw: this.jaw, ears: this.ears, tail: pts2, legs: this.legs,
      open: blink, grump: p.grump * (this.look.grump ?? 1), lick: p.lick, breath: 1 + Math.sin(t * 2.2) * .02 * p.breathe, speed: sp, pose: this.poseName, motion,
    });
  }

  _blink(dt) {
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blink = .18; this.blinkT = 2.5 + Math.random() * 4; }
    if (this.blink > 0) { this.blink -= dt; return 1 - Math.sin((this.blink / .18) * Math.PI) * .95; }
    return 1;
  }
}
