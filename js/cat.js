// Pépin: model, animation and poses.
// The body, neck and tail are smooth tubes that bend every frame; the legs are tapered segments
// placed by simple two-joint IK, so every pose keeps his paws where they should be.
import * as THREE from 'three';
import { Loft, limbGeometry } from './loft.js';
import { eyeTex, furTex } from './materials.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = t => t * t * (3 - 2 * t);

// Pépin's look. Mirror mode changes these; later this is where unlockable looks plug in.
export const DEFAULT_LOOK = {
  fur: '#141414',      // coat colour
  sheen: '#5d5f6b',    // the soft shine on black fur
  eyes: '#d9a21b',     // amber
  collar: '#9e2a2b',   // red leather
  tag: '#c9a24c',      // brass tag
  socks: false,        // white paws (for later)
  locket: false,       // white chest patch (for later)
};

export const LOOK_OPTIONS = {
  eyes: [['Ambre', '#d9a21b'], ['Or', '#e7c33a'], ['Vert', '#7bb34a'], ['Cuivre', '#c96a22'], ['Noisette', '#a88a3a']],
  collar: [['Rouge', '#9e2a2b'], ['Bleu nuit', '#23345e'], ['Vert sapin', '#2f5b3d'], ['Moutarde', '#c79a2a'], ['Sans collier', null]],
  tag: [['Laiton', '#c9a24c'], ['Argent', '#cfd3d6'], ['Cuivre', '#b8693d']],
  socks: [['Non', false], ['Chaussettes blanches', true]],
  locket: [['Non', false], ['Médaillon blanc', true]],
};

// Pose parameters, in Pépin's own space (metres, radians; +z is forward, y is up).
const BASE = {
  hipY: .2, hipZ: -.11, shY: .205, shZ: .11, arch: .012,
  headY: .292, headZ: .182, headP: -.08, headYaw: 0, headRoll: 0,
  fl: [.03, .02, .125], fr: [-.03, .02, .125], bl: [.036, .012, -.112], br: [-.036, .012, -.112],
  hock: [.066, -.024], tailUp: .35, tailCurl: .1, tailSide: 0, tailWrap: 0, sway: .18,
  ears: 0, eyes: 1, jaw: 0, roll: 0, wiggle: 0, lick: 0, breathe: 1,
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
  curl: P({ roll: 1.5, hipY: .075, hipZ: -.08, shY: .075, shZ: .08, arch: .09, headY: .06, headZ: .1, headP: .55, headRoll: -.3, headYaw: .5,
    fl: [.02, .0, .1], fr: [-.02, -.01, .08], bl: [.03, .0, -.02], br: [-.03, -.01, -.04], hock: [.01, -.07],
    tailUp: -.4, tailCurl: .55, tailSide: -.6, eyes: 0, sway: 0, breathe: 1.6 }),
  side: P({ roll: 1.45, hipY: .08, hipZ: -.11, shY: .08, shZ: .11, arch: .015, headY: .1, headZ: .2, headP: -.05, headRoll: -.9,
    fl: [.04, -.02, .2], fr: [-.03, -.03, .18], bl: [.04, -.03, -.16], br: [-.03, -.04, -.18], hock: [.04, -.04],
    tailUp: 0, tailCurl: .05, eyes: .35, sway: .03 }),
  groom: P({ hipY: .078, hipZ: -.065, shY: .218, shZ: .062, headY: .31, headZ: .12, headP: .35, headYaw: -.25,
    fl: [.026, .02, .085], fr: [-.008, .272, .162], bl: [.046, .012, .02], br: [-.046, .012, .02], hock: [.012, -.074],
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
  hang: P({ hipY: .02, hipZ: -.05, shY: .27, shZ: .1, arch: -.02, headY: .31, headZ: .19, headP: -.2,
    fl: [.03, .33, .18], fr: [-.03, .33, .18], bl: [.04, -.05, -.02], br: [-.04, -.06, 0], hock: [.04, -.02],
    tailUp: -1.1, tailCurl: .1, sway: .4, ears: .2 }),
  carried: P({ hipY: .05, hipZ: -.07, shY: .2, shZ: .06, arch: -.01, headY: .29, headZ: .12, headP: -.05,
    fl: [.03, .14, .13], fr: [-.03, .14, .13], bl: [.04, -.02, -.02], br: [-.04, -.02, -.0], hock: [.03, -.03],
    tailUp: -1.0, tailCurl: .2, sway: .15, eyes: .6, ears: .1 }),
};

// The poses shown in the mirror, with their French names.
export const MIRROR_POSES = [
  ['sit', 'Assis'], ['statue', 'Statue égyptienne'], ['loaf', 'Pain de mie'], ['groom', 'Toilette'],
  ['stretch', 'Étirement'], ['arch', 'Dos rond'], ['meow', 'Miaou'], ['tilt', 'Tête penchée'],
  ['question', 'Point d\u2019interrogation'], ['hunt', 'Chasseur'], ['meerkat', 'Suricate'],
  ['roll', 'Roulade'], ['side', 'Allongé'], ['curl', 'Dodo'], ['stand', 'Debout'],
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

const DOWN = V(0, -1, 0);
function aim(mesh, from, to) { // point a -Y hanging segment from "from" towards "to"
  mesh.position.copy(from);
  const dir = new THREE.Vector3().subVectors(to, from).normalize();
  mesh.quaternion.setFromUnitVectors(DOWN, dir);
}

export class Cat {
  constructor(look = DEFAULT_LOOK) {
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
    this._mats();
    this._build();
    this.update(0);
  }

  _mats() {
    const L = this.look;
    const fur = furTex();
    this.mFur = new THREE.MeshPhysicalMaterial({ color: L.fur, roughness: .62, metalness: 0, sheen: 1, sheenColor: new THREE.Color(L.sheen), sheenRoughness: .42, roughnessMap: fur, bumpMap: fur, bumpScale: .4 });
    this.mInner = new THREE.MeshStandardMaterial({ color: '#4a3034', roughness: .8, side: THREE.DoubleSide });
    this.mNose = new THREE.MeshStandardMaterial({ color: '#2a1d1f', roughness: .3 });
    this.mMouth = new THREE.MeshStandardMaterial({ color: '#5c1f26', roughness: .5 });
    this.mEye = new THREE.MeshStandardMaterial({ color: '#ffffff', map: eyeTex(L.eyes), roughness: .25, emissive: new THREE.Color(L.eyes), emissiveIntensity: .12 });
    if (!this.mEye.map) this.mEye.color.set(L.eyes);
    this.mCornea = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .02, metalness: .1, transparent: true, opacity: .22 });
    this.mCollar = new THREE.MeshStandardMaterial({ color: L.collar || '#9e2a2b', roughness: .5 });
    this.mTag = new THREE.MeshStandardMaterial({ color: L.tag, metalness: .9, roughness: .25 });
    this.mWhite = new THREE.MeshPhysicalMaterial({ color: '#eeeae4', roughness: .7, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: .5 });
    this.mWhisker = new THREE.LineBasicMaterial({ color: '#d8d4cc', transparent: true, opacity: .55 });
  }

  setLook(look) {
    Object.assign(this.look, look);
    const L = this.look;
    this.mFur.color.set(L.fur); this.mFur.sheenColor.set(L.sheen);
    const t = eyeTex(L.eyes);
    if (t) { this.mEye.map = t; this.mEye.needsUpdate = true; } else this.mEye.color.set(L.eyes);
    this.mEye.emissive.set(L.eyes);
    this.collar.visible = !!L.collar; this.tag.visible = !!L.collar;
    if (L.collar) this.mCollar.color.set(L.collar);
    this.mTag.color.set(L.tag);
    for (const p of this.paws) p.material = L.socks ? this.mWhite : this.mFur;
    this.locket.visible = !!L.locket;
  }

  _build() {
    const B = this.body, fur = this.mFur;
    const add = (m, parent = B) => { m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
    // Torso, neck and tail tubes.
    this.torso = new Loft(28, 18, fur); add(this.torso.mesh);
    this.neck = new Loft(10, 14, fur); add(this.neck.mesh);
    this.tail = new Loft(24, 10, fur); add(this.tail.mesh);
    // Legs.
    const seg = (r0, r1, len) => add(new THREE.Mesh(limbGeometry(r0, r1, len), fur));
    this.legs = {};
    for (const s of ['l', 'r']) {
      const side = s === 'l' ? 1 : -1;
      const thigh = seg(.03, .02, .09);
      const muscle = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), fur);
      muscle.scale.set(.032, .046, .044); muscle.position.set(side * .003, -.022, .004); thigh.add(muscle); muscle.castShadow = true;
      const shin = seg(.019, .012, .088);
      const meta = seg(.012, .01, .07);
      const bpaw = add(new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), fur)); bpaw.scale.set(.015, .011, .022);
      const upper = seg(.026, .017, .08);
      const blade = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), fur);
      blade.scale.set(.024, .04, .03); blade.position.set(side * .002, -.012, 0); upper.add(blade); blade.castShadow = true;
      const fore = seg(.016, .012, .085);
      const fpaw = add(new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), fur)); fpaw.scale.set(.015, .011, .02);
      this.legs['b' + s] = { side, thigh, shin, meta, paw: bpaw, knee: V(0, 0, 0) };
      this.legs['f' + s] = { side, upper, fore, paw: fpaw, elbow: V(0, 0, 0) };
    }
    this.paws = [this.legs.bl.paw, this.legs.br.paw, this.legs.fl.paw, this.legs.fr.paw];
    // Head.
    const H = this.head = new THREE.Group(); B.add(H); H.scale.setScalar(1.14);
    const sph = (sx, sy, sz, x, y, z, mat = fur, parent = H) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), mat);
      m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
    };
    sph(.05, .045, .052, 0, 0, 0);               // skull
    sph(.032, .027, .03, .025, -.015, .016);     // cheeks
    sph(.032, .027, .03, -.025, -.015, .016);
    sph(.017, .015, .018, .0105, -.021, .043);   // muzzle pads
    sph(.017, .015, .018, -.0105, -.021, .043);
    sph(.02, .012, .02, 0, .02, .03);            // brow
    sph(.0075, .0055, .0065, 0, -.0085, .0575, this.mNose);
    this.jaw = new THREE.Group(); this.jaw.position.set(0, -.024, .012); H.add(this.jaw);
    sph(.016, .009, .022, 0, -.008, .022, fur, this.jaw);
    this.mouth = sph(.012, .007, .018, 0, -.004, .026, this.mMouth);
    // Eyes with a flat front projection so the slit pupil stays round-cornered and upright.
    const eyeGeo = new THREE.SphereGeometry(.0112, 20, 16);
    const p = eyeGeo.attributes.position, uv = eyeGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / .0112 * .46, .5 + p.getY(i) / .0112 * .46);
    this.eyes = [];
    for (const s of [1, -1]) {
      const g = new THREE.Group(); g.position.set(s * .0205, .006, .0385); g.rotation.set(-.05, s * .34, 0); H.add(g);
      const e = new THREE.Mesh(eyeGeo, this.mEye); g.add(e);
      const c = new THREE.Mesh(new THREE.SphereGeometry(.012, 16, 12), this.mCornea); g.add(c);
      const lid = new THREE.Mesh(new THREE.SphereGeometry(.0127, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), fur);
      g.add(lid); lid.rotation.x = -1.4;
      this.eyes.push({ g, lid });
    }
    // Ears: cupped half cones.
    this.ears = [];
    const earGeo = new THREE.ConeGeometry(.026, .05, 14, 1, true, Math.PI / 2, Math.PI);
    earGeo.translate(0, .025, 0);
    const innerGeo = new THREE.ConeGeometry(.02, .04, 12, 1, true, Math.PI / 2, Math.PI);
    innerGeo.translate(0, .02, .003);
    const earMat = this.mFur.clone(); earMat.side = THREE.DoubleSide;
    for (const s of [1, -1]) {
      const g = new THREE.Group(); g.position.set(s * .028, .03, -.004); H.add(g);
      const o = new THREE.Mesh(earGeo, earMat); o.castShadow = true; g.add(o);
      const i = new THREE.Mesh(innerGeo, this.mInner); g.add(i);
      this.ears.push({ g, s });
    }
    // Whiskers.
    const wv = [];
    for (const s of [1, -1]) for (let k = 0; k < 5; k++) {
      const y = -.018 - k * .0035, a = (k - 2) * .12;
      wv.push(s * .014, y, .05, s * (.014 + .075 * Math.cos(a)), y - .01 + Math.sin(a) * .02, .05 + .02 - k * .006);
    }
    for (const s of [1, -1]) wv.push(s * .02, .02, .045, s * .05, .045, .06); // brow whiskers
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wv, 3));
    H.add(new THREE.LineSegments(wg, this.mWhisker));
    // Collar, tag and an optional white chest patch.
    this.collar = add(new THREE.Mesh(new THREE.TorusGeometry(.04, .0055, 8, 28), this.mCollar));
    this.tag = new THREE.Mesh(new THREE.CylinderGeometry(.0085, .0085, .002, 18), this.mTag);
    this.tag.rotation.x = Math.PI / 2; this.collar.add(this.tag);
    this.locket = add(new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), this.mWhite));
    this.locket.scale.set(.018, .028, .012); this.locket.visible = false;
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
    const R = [[0, .026, .03], [.14, .05, .062], [.32, .053, .066], [.55, .046, .057], [.76, .05, .066], [.9, .045, .06], [1, .028, .036]];
    const rad = (u) => {
      let i = 0; while (i < R.length - 2 && u > R[i + 1][0]) i++;
      const a = R[i], b = R[i + 1], k = smooth(clamp((u - a[0]) / (b[0] - a[0]), 0, 1));
      const breath = 1 + Math.sin(t * 2.2) * .02 * p.breathe * Math.sin(Math.PI * u);
      return [lerp(a[1], b[1], k) * breath, lerp(a[2], b[2], k) * breath];
    };
    this.torso.update(pts, rad);
    // nose up or down round the middle of his body, .2 above the floor
    const nose = motion.pitch || 0;
    this.pivot.rotation.set(-nose, 0, p.roll);
    this.pivot.position.set(0, nose ? .2 - .125 * Math.cos(nose) : .075, .125 * Math.sin(nose));

    // Legs.
    const hint = V(0, 0, 1), hintF = V(0, 0, -1);
    for (const s of ['l', 'r']) {
      const L = this.legs['b' + s], F = this.legs['f' + s];
      const hipJ = V(L.side * .036 + wig, H.y - .02, H.z - .005);
      const paw = feet['b' + s];
      const hock = V(paw.x, paw.y + p.hock[0], paw.z + p.hock[1]);
      const kneeHint = V(0, .25, 1).normalize();
      const hk = solve2(hipJ, hock, .09, .088, kneeHint, L.knee);
      aim(L.thigh, hipJ, L.knee); aim(L.shin, L.knee, hk); aim(L.meta, hk, paw);
      L.paw.position.copy(paw).add(V(0, -.0, .008));
      const shJ = V(F.side * .03, S.y - .038, S.z - .005);
      const wrist = feet['f' + s];
      const wr = solve2(shJ, wrist, .08, .085, V(0, -.1, -1).normalize(), F.elbow);
      aim(F.upper, shJ, F.elbow); aim(F.fore, F.elbow, wr);
      F.paw.position.copy(wr).add(V(0, -.006, .008));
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
    this.neck.update([nb, nm, hb], (u) => [lerp(.044, .04, u), lerp(.052, .046, u)]);
    // collar sits round the neck
    const cpos = nb.clone().lerp(hb, .58);
    this.collar.position.copy(cpos);
    const nd = new THREE.Vector3().subVectors(hb, nb).normalize();
    this.collar.quaternion.setFromUnitVectors(V(0, 0, 1), nd);
    this.tag.position.set(0, -.046, .006);
    this.locket.position.copy(nb.clone().lerp(chest, .5)).add(V(0, -.02, .02));
    // ears and eyes
    for (const e of this.ears) {
      const twitch = Math.max(0, Math.sin(t * .7 + e.s * 2)) > .995 ? .4 : 0;
      e.g.rotation.set(-.15 - p.ears * .9, e.s * (.15 + p.ears * .5), e.s * (-.28 - p.ears * .6) + twitch * e.s * .3);
    }
    for (const e of this.eyes) {
      e.lid.rotation.x = lerp(-1.3, 1.45, 1 - blink);
    }
    this.jaw.rotation.x = p.jaw * .42 + (p.lick ? Math.max(0, Math.sin(t * 10)) * .18 : 0);
    this.mouth.visible = p.jaw > .1 || p.lick > .5;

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
    this.tail.update(pts2, (u) => { const r = lerp(.019, .009, u) * (1 - smooth(clamp((u - .9) / .1, 0, 1)) * .5); return [r, r]; },
      V(0, 1, 0));
  }

  _blink(dt) {
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blink = .18; this.blinkT = 2.5 + Math.random() * 4; }
    if (this.blink > 0) { this.blink -= dt; return 1 - Math.sin((this.blink / .18) * Math.PI) * .95; }
    return 1;
  }
}
