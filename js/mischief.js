// Pépin's bad behaviour: knocking things off, scratching, stealing cheese and hiding in boxes.
// To use it in a level, once level.spots exists:
//
//   const mischief = new Mischief(game, level);                 // also becomes level.mischief
//   mischief.knock({ id, obj, at: [x, y, z], out: [1, 0], edge: .1, labels: [...], kind: 'china', breaks: true });
//   mischief.scratch({ id, from: [x, z], to: [x, z], on: sofaGroup, label });
//   mischief.steal({ id, cheese: 'camembert', at: [x, y, z], label });
//   mischief.sitBox({ at: [x, z], rot });   mischief.wearBox({ id, at: [x, z], rot });
//
// and call mischief.update(dt) at the end of level.update. Ids are the keys of CRIMES in mischief-lines.js, and
// what he says about each is the line called 'm:' + id. Anything heavy enough to make a noise turns heads (noise()).
import * as THREE from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { POSES } from './cat.js';
import { MUFFLED, CRIMES } from './mischief-lines.js';
import { BILL } from './record-words.js';
import { plain } from './assets.js';
import { put } from './shapes.js';
import { rng } from './materials.js';
import * as Props from './mischief-props.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, span = (t, a, b) => ease((t - a) / (b - a));
const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const pose = (o) => ({ ...POSES.stand, ...o }), copy = (p) => { const o = {}; for (const k in p) o[k] = Array.isArray(p[k]) ? p[k].slice() : p[k]; return o; };

// leaning over something with one paw free
const LEAN = pose({ shZ: .125, shY: .2, headY: .27, headZ: .2, headP: .28, grump: .75, ears: .2, tailUp: .5, tailCurl: .3, sway: .5 });
// looking over the edge at what he has done
const PEER = pose({ shZ: .13, shY: .17, headY: .2, headZ: .235, headP: .6, hipY: .205, tailUp: .9, tailCurl: .25, sway: .3, ears: -.1, grump: .3 });
// up on his back legs with his front claws in the furniture
const REAR = pose({ hipY: .165, hipZ: -.075, shY: .335, shZ: .02, arch: -.02, headY: .425, headZ: .075, headP: -.12, fl: [.036, .43, .165], fr: [-.036, .43, .165],
  bl: [.045, .012, -.055], br: [-.045, .012, -.055], hock: [.045, -.05], tailUp: -.35, tailCurl: .12, sway: .35, ears: .5, eyes: .7, grump: .8 });
// nose down to whatever smells
const SNIFF = pose({ hipY: .2, shY: .165, shZ: .125, headY: .135, headZ: .235, headP: .55, tailUp: 1.1, tailCurl: .2, ears: -.1 });
const EAT = pose({ hipY: .085, hipZ: -.1, shY: .115, shZ: .1, headY: .1, headZ: .2, headP: .6, fl: [.034, .02, .13], fr: [-.034, .02, .13], bl: [.05, .012, -.035], br: [-.05, .012, -.035],
  hock: [.012, -.074], tailWrap: .8, eyes: .45, ears: .15 });
// in a box: a loaf that sits up enough to see over the side, or right down
const BOXED = pose({ ...POSES.loaf, hipY: .09, shY: .115, headY: .215, headZ: .13, headP: 0, eyes: .8, tailWrap: 1, grump: .35, sway: .03 });
const DUCKED = pose({ ...POSES.loaf, headY: .125, headZ: .15, headP: .05, eyes: 1, tailWrap: 1, ears: .8, sway: 0 });
const UNDER = pose({ ...POSES.sneak, headY: .175, headZ: .185, headP: -.02, tailWrap: 1, eyes: 1, ears: .55 });

// What each kind of thing sounds like: [on being tapped, on landing]
const SOUND = { glass: ['nudge', 'smash'], china: ['nudge', 'crash'], metal: ['nudgeMetal', 'clang'], card: ['nudgeCard', 'crumple'], boule: ['nudgeMetal', 'clang'], box: ['crumple', 'crumple'] };

// ---------- things that fall ----------
// One loose thing: gravity, bounces, spin, then lying the way such a thing would lie.
export class Loose {
  // flat: the axis (in its own space) that ends up pointing up or down. lie: it ends up level instead, like a bottle. roll: it is a ball.
  constructor(obj, { flat = [0, 1, 0], lie = false, roll = 0, bounce = .25, light = false, onLand = null } = {}) {
    Object.assign(this, { obj, lie, roll, bounce, light, onLand, flat: new V3(...flat), v: new V3(), w: new V3(), awake: true, still: 0, pts: hull(obj) });
  }
  low() { let m = 0; const q = this.obj.quaternion, p = tmpA; for (const a of this.pts) { p.copy(a).applyQuaternion(q); if (p.y < m) m = p.y; } return m; }
  turn(axis, a) { if (Math.abs(a) > 1e-6) this.obj.quaternion.premultiply(tmpQ.setFromAxisAngle(axis, a)); }
  step(dt, world) {
    if (!this.awake) return;
    const { v, w } = this, p = this.obj.position;
    v.y -= 9.81 * dt; if (this.light) { v.y = Math.max(v.y, -.55); v.x *= 1 - dt * 3; v.z *= 1 - dt * 3; }
    p.addScaledVector(v, dt);
    const spin = w.length(); if (spin > .01) this.turn(tmpB.copy(w).divideScalar(spin), spin * dt);
    let low = this.roll ? -this.roll : this.low();
    // pushed out of anything it runs into, and sent back
    const R = this.roll || .02, b = world.blocked(p.x, p.z, p.y + low, R, .05);
    if (b) {
      const nx = p.x - clamp(p.x, b.min[0], b.max[0]), nz = p.z - clamp(p.z, b.min[2], b.max[2]), d = Math.hypot(nx, nz);
      if (d > 1e-5) { const k = (R - d) / d, into = (v.x * nx + v.z * nz) / d; p.x += nx * k; p.z += nz * k; if (into < 0) { v.x -= nx / d * into * 1.4; v.z -= nz / d * into * 1.4; if (into < -.4) this.onLand?.(-into * .6, this); } }
    }
    const g = world.groundAt(p.x, p.z, p.y + low);
    if (p.y + low <= g + .0005) {
      const hit = -v.y; p.y = g - low;
      if (hit > .45) { v.y = hit * this.bounce; if (!this.roll) { v.x *= .6; v.z *= .6; w.multiplyScalar(.55); } this.onLand?.(hit, this); }
      else {
        v.y = 0; const f = Math.exp(-dt * (this.roll ? .4 : 7)); v.x *= f; v.z *= f;
        if (this.roll) { w.set(v.z, 0, -v.x).divideScalar(this.roll); if (Math.hypot(v.x, v.z) < .05) { v.set(0, 0, 0); this.awake = false; } }
        else {
          w.multiplyScalar(Math.exp(-dt * 12));
          const up = tmpA.copy(this.flat).applyQuaternion(this.obj.quaternion), want = tmpB;
          if (this.lie) { want.set(up.x, 0, up.z); if (want.lengthSq() < 1e-4) want.set(1, 0, 0); want.normalize(); } else want.set(0, up.y < 0 ? -1 : 1, 0);
          const a = up.angleTo(want); if (a > .002) { tmpC.crossVectors(up, want).normalize(); if (tmpC.lengthSq() > .5) this.turn(tmpC, a * Math.min(1, dt * 11)); }
          p.y = g - this.low();
          if (a < .01 && Math.hypot(v.x, v.z) < .02 && (this.still += dt) > .1) this.awake = false;
        }
      }
    }
  }
}
const tmpA = new V3(), tmpB = new V3(), tmpC = new V3(), tmpQ = new THREE.Quaternion();
// A few dozen of an object's outermost points, for finding its lowest one however it lies.
function hull(obj) {
  const all = []; obj.updateMatrixWorld(true); const inv = obj.matrixWorld.clone().invert(), m = new THREE.Matrix4();
  obj.traverse(o => { if (!o.isMesh) return; m.multiplyMatrices(inv, o.matrixWorld); const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i += P.count > 3000 ? 3 : 1) all.push(new V3().fromBufferAttribute(P, i).applyMatrix4(m)); });
  if (all.length < 40) return all;
  const out = new Set(), n = 40; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = new V3(Math.cos(a) * r, y, Math.sin(a) * r); let best = null, k = -1e9; for (const p of all) { const q = p.dot(d); if (q > k) { k = q; best = p; } } out.add(best); }
  return [...out];
}
// Breaks a thing into n pieces of itself. They wait, unseen, until it lands.
function fracture(obj, n, seed) {
  const r = rng(seed), tris = [], m = new THREE.Matrix4(); obj.updateMatrixWorld(true); const inv = obj.matrixWorld.clone().invert();
  obj.traverse(o => {
    if (!o.isMesh) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; m.multiplyMatrices(inv, o.matrixWorld); const nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < P.count; i += 3) { const t = { mat: o.material, p: [], n: [], u: [], c: new V3() }; for (let k = 0; k < 3; k++) { const a = new V3().fromBufferAttribute(P, i + k).applyMatrix4(m); t.p.push(a); t.c.addScaledVector(a, 1 / 3); t.n.push(new V3().fromBufferAttribute(N, i + k).applyMatrix3(nm).normalize()); t.u.push(U ? [U.getX(i + k), U.getY(i + k)] : [0, 0]); } tris.push(t); }
  });
  const seeds = Array.from({ length: n }, () => tris[(r() * tris.length) | 0].c), cells = seeds.map(() => []);
  for (const t of tris) { let b = 0, d = 1e9; seeds.forEach((s, i) => { const q = s.distanceToSquared(t.c); if (q < d) { d = q; b = i; } }); cells[b].push(t); }
  return cells.filter(c => c.length > 2).map(c => {
    const g = new THREE.Group(), mid = new V3(); g.userData.dynamic = true; for (const t of c) mid.addScaledVector(t.c, 1 / c.length);
    for (const mat of new Set(c.map(t => t.mat))) {
      const p = [], q = [], u = []; for (const t of c) if (t.mat === mat) for (let k = 0; k < 3; k++) { p.push(t.p[k].x - mid.x, t.p[k].y - mid.y, t.p[k].z - mid.z); q.push(...t.n[k].toArray()); u.push(...t.u[k]); }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); put(G, mat, 0, 0, 0, g, !mat.transparent);
    }
    // the way it is thinnest is the way it will lie
    const pts = hull(g); let flat = UP, thin = 1e9; for (let i = 0; i < 60; i++) { const y = 1 - (i + .5) / 60, s = Math.sqrt(1 - y * y), a = i * 2.39996, d = new V3(Math.cos(a) * s, y, Math.sin(a) * s); let lo = 1e9, hi = -1e9; for (const t of pts) { const k = t.dot(d); lo = Math.min(lo, k); hi = Math.max(hi, k); } if (hi - lo < thin) { thin = hi - lo; flat = d; } }
    g.visible = false; return { g, mid, flat: flat.toArray() };
  });
}

export class Mischief {
  constructor(game, level) {
    this.game = game; this.level = level; this.scene = level.scene; level.mischief = this;
    this.loose = []; this.things = []; this.act = null; this.heads = []; this.t = 0; this.quiet = false;
    this.mouth = null; this.inBox = null; this.under = null; this.pose = copy(POSES.stand);
    const here = (label, when, fn) => level.spots.push({ here: true, pos: new V3(), r: 9, label, when, fn, once: false });
    here('Scoff t\u2019cheese', () => this.mouth && !this.inBox && !this.under, () => this.scoff());
    here('Get out o\u2019 t\u2019box', () => this.inBox, () => this.leaveBox());
    here('Drop t\u2019disguise', () => this.under, () => this.unmask());
  }
  get P() { return this.game.player; }
  say(id, opts) { if (!this.quiet) this.game.say('m:' + id, opts); }
  later(secs, fn) { const at = this.t + secs; (this.todo = this.todo || []).push({ at, fn }); }
  done(id) { this.game.stats.mischief.add(id); if (!this.quiet) this.game.havoc?.add(BILL[id] || 'Mischief', 25 + Math.min(200, (CRIMES[id] || 0) / 2), id); }
  sound(n) { if (!this.quiet) this.game.sound(n); }
  spot(at, r, label, fn, more) { const s = { pos: new V3(...at), r, label, fn, once: false, used: false, ...more }; this.level.spots.push(s); return s; }
  add(obj, at, rot = 0) { obj.position.set(...at); obj.rotation.y = rot * Math.PI / 180; this.scene.add(obj); return obj; }

  // ---------- moving Pépin through something ----------
  // fn(t, dt) runs every frame with this.pose to fill in, until it returns false. He can do nothing else meanwhile.
  drive(fn) { const P = this.P; this.act = { t: 0, fn }; P.locked = P.posed = true; P.speed = 0; Object.assign(this.pose, copy(this.game.cat.target)); this._wear(); }
  _wear(rate = 13) { const c = this.game.cat; c.target = this.pose; c.poseName = 'mischief'; c.poseRate = rate; }
  set(p, k = 1) { for (const key in p) { const a = p[key]; if (Array.isArray(a)) a.forEach((x, i) => { this.pose[key][i] = lerp(this.pose[key][i], x, k); }); else this.pose[key] = lerp(this.pose[key], a, k); } }
  // Walks him to (x, z) facing yaw over the first secs of a drive.
  stepTo(from, x, z, yaw, t, secs) {
    const P = this.P, k = ease(t / secs), far = Math.hypot(x - from.x, z - from.z);
    P.pos.x = lerp(from.x, x, k); P.pos.z = lerp(from.z, z, k); P.yaw = from.yaw + angDiff(from.yaw, yaw) * k; P.speed = t < secs ? Math.min(.28, far / secs) : 0;
  }
  from() { const P = this.P; return { x: P.pos.x, z: P.pos.z, yaw: P.yaw }; }
  // How far he must turn his head to look whoever is watching in the eye.
  lookBack() { const P = this.P, c = this.game.camera.position; return clamp(angDiff(P.yaw, Math.atan2(c.x - P.pos.x, c.z - P.pos.z)), -1.15, 1.15); }

  // ---------- knocking things off ----------
  // obj: the thing, standing at `at`. out: which way is off. edge: how far its middle is from the edge. labels: what the prompt
  // says for each pat. kind: see SOUND. breaks: into how many pieces. spill: [colour, radius, how thick]. roll: a ball's radius, and
  // shove: the way it rolls. stand: which end of it he stands ([dx, dz]), if there is only room at one.
  knock(o) {
    const k = { pats: 0, edge: .1, labels: ['Knock it off'], kind: 'china', heads: 4, ...o };
    if (k.at) this.add(k.obj, k.at, k.rot); else { this.scene.updateMatrixWorld(true); this.scene.attach(k.obj); }
    k.out = new V3(k.out[0], 0, k.out[1]).normalize(); k.home = k.obj.position.clone(); k.tall = new THREE.Box3().setFromObject(k.obj).getSize(new V3()).y;
    if (k.breaks) { k.shards = fracture(k.obj, k.breaks, k.id.length * 91 + 7); for (const s of k.shards) this.scene.add(s.g); }
    if (k.spill) { k.pool = Props.puddle(k.spill[0], k.spill[1], k.id.length, k.spill[2]); k.pool.visible = false; this.scene.add(k.pool); }
    k.spot = this.spot([k.home.x, k.home.y - (k.roll || 0), k.home.z], .5, k.labels[0], () => this.pat(k), { when: () => !this.mouth && !k.gone });
    this.things.push(k); return k;
  }
  // Where to stand for it: beside it along the edge, on whichever side there is room and he is nearer.
  stance(k) {
    const P = this.P, w = this.level.world, along = new V3(-k.out.z, 0, k.out.x), d = .2 + Math.max(0, k.tall - .14) * .45, best = [];
    for (const s of k.stand ? [Math.sign(along.x * k.stand[0] + along.z * k.stand[1])] : [1, -1]) for (const back of [0, .06, .12]) {
      const x = k.home.x + along.x * s * d - k.out.x * back, z = k.home.z + along.z * s * d - k.out.z * back, y = w.groundAt(x, z, P.pos.y);
      if (Math.abs(y - P.pos.y) < .03 && !w.blocked(x, z, P.pos.y, .07)) best.push({ x, z, s, d: Math.hypot(x - P.pos.x, z - P.pos.z) + back });
    }
    const b = best.sort((a, c) => a.d - c.d)[0] || { x: P.pos.x, z: P.pos.z };
    return { x: b.x, z: b.z, yaw: Math.atan2(k.home.x - b.x, k.home.z - b.z) };
  }
  pat(k) {
    const S = k.pats ? k.at1 : (k.at1 = this.stance(k)), from = this.from(), n = k.labels.length, last = ++k.pats >= n, step = last ? k.edge * (1 / n) + .035 : k.edge / n;
    const o0 = k.obj.position.clone(), far = Math.hypot(S.x - from.x, S.z - from.z), walk = clamp(far / .5, .16, .7);
    const side = Math.sign(k.out.x * Math.cos(S.yaw) - k.out.z * Math.sin(S.yaw)) || 1, paw = side > 0 ? 'fl' : 'fr';   // +x is his left
    const reach = Math.min(.235, Math.hypot(k.home.x - S.x, k.home.z - S.z) - .004), h = clamp(k.tall * .5, .035, .1), was = this.pose, back = this.lookBack();
    let hit = false; k.spot.label = k.labels[Math.min(k.pats, n - 1)];
    this.drive((t, dt) => {
      this.stepTo(from, S.x, S.z, S.yaw, t, walk); t -= walk; if (t < 0) { this.set(POSES.stand, .2); return; }
      this.set(LEAN, .3);
      const up = span(t, 0, .22) * (1 - span(t, .58, .8)), push = span(t, .3, .44);
      this.pose[paw][0] = lerp(side * .03, side * lerp(-.022, .075, push), up); this.pose[paw][1] = lerp(.02, h + .02 * (1 - push), up); this.pose[paw][2] = lerp(.125, reach, up);
      if (!k.gone) k.obj.position.copy(o0).addScaledVector(k.out, step * push);
      if (!k.roll && !k.gone) k.obj.rotation.z = Math.sin(t * 38) * .045 * push * Math.exp(-Math.max(0, t - .34) * 7); // it rocks, and thinks about it
      if (!hit && t > .32) { hit = true; this.sound(SOUND[k.kind][0]); }
      if (last) {
        if (t > .42 && !k.gone) { k.obj.rotation.z = 0; this.release(k); }
        if (t > .62) this.set(PEER, .35);
        return t < 1.9;
      }
      if (t > .72) { this.pose.headYaw = back; this.pose.headP = -.12; this.pose.headY = .29; this.pose.grump = 1; } // straight in the eye
      return t < 1.15;
    });
  }
  // Over it goes.
  release(k) {
    k.gone = true; const L = new Loose(k.obj, { roll: k.roll || 0, lie: k.lie || k.kind === 'metal' && !k.roll, bounce: k.roll ? .32 : .3 }); let landed = false;
    L.v.copy(k.out).multiplyScalar(.42); if (k.shove) L.v.set(k.shove[0], 0, k.shove[1]); L.w.crossVectors(UP, k.out).multiplyScalar(k.roll ? 0 : 3.2);
    L.onLand = (v) => {
      if (!landed) { landed = true; this.done(k.id); this.later(k.roll ? .9 : .55, () => this.say(k.id)); }
      else if (v < .5) return;
      this.sound(SOUND[k.kind][1]); this.noise(k.obj.position, k.heads);
      if (k.shards && v > 1.4) this.shatter(k, L);
    };
    this.loose.push(L); k.loose = L;
  }
  shatter(k, L) {
    const r = rng(k.id.length * 13 + 5), o = k.obj; o.updateMatrixWorld(true); L.awake = false; o.visible = false;
    for (const s of k.shards) {
      s.g.position.copy(s.mid).applyMatrix4(o.matrixWorld); s.g.quaternion.copy(o.quaternion); s.g.visible = true;
      const b = new Loose(s.g, { flat: s.flat, bounce: .22 }), a = Math.atan2(s.g.position.z - o.position.z, s.g.position.x - o.position.x) + (r() - .5) * 1.6, f = .25 + r() * 1.0;
      b.v.set(Math.cos(a) * f + L.v.x * .4, .35 + r() * 1.1, Math.sin(a) * f + L.v.z * .4); b.w.set(r() - .5, r() - .5, r() - .5).multiplyScalar(26); this.loose.push(b);
    }
    if (k.pool) { const p = k.pool, y = this.level.world.groundAt(o.position.x, o.position.z, o.position.y); p.position.set(o.position.x, y + (this.level.id === 'home' ? .004 : .003), o.position.z); p.visible = true; p.scale.setScalar(.12); this.grow = (this.grow || []).concat({ p, t: 0 }); }
  }

  // ---------- turning heads ----------
  // Everyone who can hear it looks at it, for a while. `at` may be moving, and they follow it.
  noise(at, secs = 4) {
    if (this.quiet || this.game.mode !== 'play') return;
    for (const h of this.level.humans || []) {
      if (!h.root.visible || h.root.position.distanceTo(at) > 11) continue;
      if (h.mime) { h.meter = Math.max(h.meter, .5); h.mime.hear(at); continue; }   // they come and see
      const old = this.heads.find(x => x.h === h); if (old) { old.at = at; old.t = Math.max(old.t, secs); continue; }
      if (h.keepLook) continue;    // in the middle of a chat
      this.heads.push({ h, at, t: secs, wait: .25 });
      if (h.id === 'concierge') this.game.say('bruit', { quiet: true });
    }
  }
  _heads(dt) {
    for (const x of this.heads) {
      if ((x.wait -= dt) > 0) continue;
      x.t -= dt; x.h.keepLook = true; x.h.blind = false; x.h.lookAt = x.at.clone(); x.h.head.rotation.x = .12;
      if (x.t <= 0) { x.h.keepLook = false; x.h.lookAt = null; x.h.head.rotation.x = 0; }
    }
    this.heads = this.heads.filter(x => x.t > 0);
  }

  // ---------- scratching ----------
  // from: where he stands, to: a point on the furniture he faces. on: the furniture, so the marks lie on its real surface.
  // y: how high the marks go, for something that only starts higher up, like a bench on legs.
  scratch(o) {
    const a = new V3(o.from[0], o.y || .33, o.from[1]), d = new V3(o.to[0] - o.from[0], 0, o.to[1] - o.from[1]), far = d.length(); d.normalize();
    o.on.updateWorldMatrix(true, true); const ray = new THREE.Raycaster(a.clone().addScaledVector(d, -.15), d, 0, far + .3), hit = ray.intersectObject(o.on, true).find(h => !h.object.material?.transparent);
    const at = hit ? hit.point : a.clone().addScaledVector(d, far), k = { ...o, stage: 0, marks: [], at, yaw: Math.atan2(d.x, d.z) }, side = new V3(d.z, 0, -d.x);
    const mat = plain('#ffffff', { map: Props.clawMarks(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: .95 }), face = new THREE.Euler(0, Math.atan2(-d.x, -d.z), 0);
    for (const [x, y, w, turn] of [[.035, .3, .085, .1], [-.04, .31, .085, -.08], [.0, .24, .09, .03], [.105, .27, .08, .16], [-.11, .26, .08, -.14], [.05, .2, .085, -.05]]) {
      const c = at.clone().addScaledVector(side, x); c.y = o.y ? o.y + (y - .26) * .1 : y; const e = face.clone(); e.z = turn; const g = new THREE.Group(); g.userData.dynamic = true; g.visible = false; this.scene.add(g);
      if (hit) o.on.traverse(m => { if (!m.isMesh) return; const G = new DecalGeometry(m, c, e, new V3(w, o.y ? .085 : .19, o.y ? .1 : .16)); if (G.attributes.position?.count) put(G, mat, 0, 0, 0, g, false).renderOrder = 2; });
      k.marks.push(g);
    }
    k.fluff = Array.from({ length: 5 }, (_, i) => { const t = Props.tuft(i); t.visible = false; this.scene.add(t); return t; });
    k.spot = this.spot([a.x, 0, a.z], o.r || .55, o.label, () => this.claw(k), { when: () => !this.mouth && k.stage < 2 });
    this.things.push(k); return k;
  }
  claw(k) {
    const P = this.P, from = this.from(), dx = Math.sin(k.yaw), dz = Math.cos(k.yaw), x = k.at.x - dx * .185, z = k.at.z - dz * .185, walk = clamp(Math.hypot(x - from.x, z - from.z) / .5, .16, .8), first = k.stage * 3; k.stage++;
    let rakes = 0; P.pos.y = this.level.world.groundAt(P.pos.x, P.pos.z, P.pos.y);
    k.spot.label = 'Finish t\u2019job';
    this.drive((t) => {
      this.stepTo(from, x, z, k.yaw, t, walk); t -= walk; if (t < 0) { this.set(POSES.stand, .2); return; }
      if (t > 2.4) { this.set(POSES.scorn, .3); return t < 3.1; }
      this.set(REAR, .3);
      const s = Math.max(0, t - .35) * 2.9; // rakes a second, one paw then the other
      for (const [p, o] of [['fl', 0], ['fr', .5]]) { const c = (s * .5 + o) % 1, down = c < .6 ? ease(c / .6) : 1 - ease((c - .6) / .4); this.pose[p][1] = lerp(.455, .3, down); this.pose[p][2] = c < .6 ? .178 : .155; }
      this.pose.headY = .425 + Math.sin(s * Math.PI) * .008; this.pose.hipZ = -.075 + Math.sin(s * Math.PI) * .008;
      if (Math.floor(s) > rakes && rakes < 5) {
        rakes = Math.floor(s); if (rakes % 2) this.sound('rake'); const m = rakes % 2 && k.marks[first + (rakes - 1) / 2]; if (m) m.visible = true;
        if (k.stage > 1 || rakes === 4) this.puff(k);
        if (rakes === 4) { this.done(k.id); this.later(.7, () => this.say(k.id + (k.stage > 1 ? '2' : ''))); }
      }
    });
  }
  puff(k) { // a bit of stuffing comes away
    const t = k.fluff.find(f => !f.visible); if (!t) return; const i = k.fluff.indexOf(t), a = k.yaw + Math.PI + (i % 3 - 1) * .8;
    t.visible = true; t.position.set(k.at.x + Math.sin(a) * .03, .3 + i * .02, k.at.z + Math.cos(a) * .03); const b = new Loose(t, { light: true, bounce: 0 }); b.v.set(Math.sin(a) * (.5 + i * .12), .5, Math.cos(a) * (.5 + i * .12)); b.w.set(2, i, 1); this.loose.push(b);
  }

  // ---------- cheese ----------
  steal(o) {
    const k = { ...o, obj: this.add(Props.CHEESE[o.cheese](), o.at, o.rot) };
    k.spot = this.spot([o.at[0], o.floor ?? o.at[1], o.at[2]], o.r || .45, o.label, () => this.nick(k), { when: () => !this.mouth && !k.gone });
    this.things.push(k); return k;
  }
  nick(k) {
    const from = this.from(), a = k.obj.position, d = Math.hypot(a.x - from.x, a.z - from.z) || 1, yaw = Math.atan2(a.x - from.x, a.z - from.z), go = Math.max(0, d - .27), x = from.x + (a.x - from.x) / d * go, z = from.z + (a.z - from.z) / d * go, walk = clamp(go / .5, .16, .8);
    k.gone = true; const ahead = (this.level.world.blocked(x, z, this.P.pos.y, .07)) ? from : { x, z };
    const y = a.y - this.P.pos.y;
    this.drive((t) => {
      this.stepTo(from, ahead.x, ahead.z, yaw, t, walk); t -= walk; if (t < 0) { this.set(POSES.stand, .2); return; }
      if (t < .55) { this.set(SNIFF, .35); this.pose.headY = lerp(this.pose.headY, clamp(y + .06, .08, .3), .5); return; }
      if (!this.mouth) { this.mouth = k; this.sound('pad'); this.done(k.id); this.say(k.line); }
      this.set(POSES.stand, .25); return t < 1;
    });
  }
  scoff() {
    const k = this.mouth, P = this.P, from = this.from(), f = P.forward; let bites = 0, down = false;
    this.drive((t) => {
      this.set(EAT, .2);
      if (t > .4 && !down) { down = true; this.mouth = null; k.obj.position.set(P.pos.x + f.x * .235, P.pos.y + .001, P.pos.z + f.z * .235); k.obj.rotation.set(0, from.yaw + 1.2, 0); }
      if (down) { const s = (t - .5) * 2.6; this.pose.headY = .1 + Math.max(0, Math.sin(s * Math.PI * 2)) * .022; this.pose.jaw = .25 + .3 * Math.sin(s * Math.PI * 4); }
      if (t > .7 + bites * .75 && bites < 3) { bites++; this.sound('crunch'); if (bites === 3) { k.obj.visible = false; } else k.obj.scale.setScalar(1 - bites * .3); }
      if (t > 2.4) { this.pose.jaw = 0; this.set(POSES.groom, .25); }
      if (t > 3.6) { this.say(this.level.id === 'home' ? 'scoff' : 'scoff2'); return false; }
    });
  }
  // A meow with his mouth full. The game asks here first.
  muffled() { if (!this.mouth) return null; this.mm = ((this.mm ?? -1) + 1) % MUFFLED.length; return MUFFLED[this.mm]; }
  _mouth() { // carried in his teeth, wherever his head goes, even into Théo's arms
    const k = this.mouth, c = this.game.cat; if (!k) return; c.body.updateWorldMatrix(true, false);
    k.obj.position.set(0, -.056, .056).applyEuler(c.head.rotation).add(c.head.position).applyMatrix4(c.body.matrixWorld);
    c.body.getWorldQuaternion(k.obj.quaternion).multiply(tmpQ.setFromEuler(c.head.rotation)).multiply(SIDEWAYS);
    if (!this.smelt) for (const h of this.level.humans || []) if (h.id === 'concierge' && h.root.visible && h.root.position.distanceTo(this.P.pos) < 3.6 && !this.game.talking) { this.smelt = true; this.game.say('whiff', { quiet: true }); }
  }

  // ---------- boxes ----------
  // One to sit in. From inside he can see out; sneaking, he ducks right down.
  sitBox({ at, rot = 0, label = 'Get in t\u2019box' }) {
    const { w, d, h } = Props.SIT, k = { id: 'box', at, obj: this.add(Props.sitBox(), [at[0], 0, at[1]], rot) }, T = .03;
    k.walls = this.level.world.addLocal([[[-w / 2, 0, -d / 2], [w / 2, h, -d / 2 + T]], [[-w / 2, 0, d / 2 - T], [w / 2, h, d / 2]], [[-w / 2, 0, -d / 2], [-w / 2 + T, h, d / 2]], [[w / 2 - T, 0, -d / 2], [w / 2, h, d / 2]]], { x: at[0], z: at[1] }, rot, 'col', 'carton');
    this.level.world.addLocal([[[-w / 2 + T, 0, -d / 2 + T], [w / 2 - T, .3, d / 2 - T]]], { x: at[0], z: at[1] }, rot, 'hide', 'carton');
    this.spot([at[0], 0, at[1]], .62, label, () => this.intoBox(k), { when: () => !this.inBox && !this.mouth });
    this.things.push(k); return k;
  }
  intoBox(k) {
    const P = this.P; for (const b of k.walls) b.on = false; P.locked = true;
    P.jumpTo(new V3(k.at[0], 0, k.at[1]), () => {
      P.locked = false; P.posed = true; P.speed = 0; this.inBox = k; k.t = 0; this.pose = copy(BOXED); this._wear(6); this.sound('crumple'); this.done('box'); this.say('box');
    });
  }
  leaveBox(dir) {
    const k = this.inBox, P = this.P, w = this.level.world; if (!k) return; this.inBox = null; P.posed = false; P.speed = 0; k.obj.rotation.z = 0;
    const a0 = dir ?? P.yaw; for (const a of [a0, a0 + .8, a0 - .8, a0 + 1.6, a0 - 1.6, a0 + 3.14]) {
      const x = k.at[0] + Math.sin(a) * .56, z = k.at[1] + Math.cos(a) * .56; if (w.blocked(x, z, 0, .11)) continue;
      P.jumpTo(new V3(x, 0, z), () => { for (const b of k.walls) b.on = true; }); return;
    }
  }
  // One to go about in. Standing still he is a box; moving, he is a box that moves, and people notice those.
  wearBox({ id = 'disguise', at, rot = 0, label = 'Get under t\u2019box' }) {
    const k = { id, obj: this.add(Props.wearBox(), [at[0], 0, at[1]], rot), k: 0 };
    k.spot = this.spot([at[0], 0, at[1]], .6, label, () => this.mask(k), { when: () => !this.under && !this.mouth && !k.fly?.awake });
    this.things.push(k); return k;
  }
  mask(k) {
    const o = k.obj, p0 = o.position.clone(), q0 = o.quaternion.clone(), from = this.from(); k.fly = null;
    this.drive((t) => { // he gets his nose under it and wriggles in
      const s = span(t, .1, .75), P = this.P; this.stepTo(from, lerp(from.x, p0.x, .5), lerp(from.z, p0.z, .5), Math.atan2(p0.x - from.x, p0.z - from.z) || from.yaw, t, .6); this.set(UNDER, .2);
      o.position.set(lerp(p0.x, P.pos.x, s), P.pos.y + Math.sin(s * Math.PI) * .16, lerp(p0.z, P.pos.z, s)); o.quaternion.copy(q0).slerp(tmpQ.setFromAxisAngle(UP, P.yaw), s);
      if (t < .8) return;
      this.under = k; P.cover = true; this.sound('crumple'); this.done(k.id); this.say(k.id); this.held = true; return false;
    });
  }
  unmask() { // off it comes, and lands beside him
    const k = this.under, P = this.P; if (!k) return; this.under = null; P.cover = null; P.posed = false;
    const L = k.fly = new Loose(k.obj, { bounce: .12 }), a = P.yaw + Math.PI * .5, w = this.level.world, s = w.blocked(P.pos.x + Math.sin(a) * .5, P.pos.z + Math.cos(a) * .5, P.pos.y, .2) ? -1 : 1;
    L.v.set(Math.sin(a) * 1.15 * s, 1.9, Math.cos(a) * 1.15 * s); L.w.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw)).multiplyScalar(1.2); let first = true; L.onLand = () => { if (first) { first = false; this.sound('crumple'); this.noise(k.obj.position, 2); } }; this.loose.push(L);
  }
  _boxes(dt) {
    const P = this.P, g = this.game, k = this.inBox;
    if (k) {
      k.t += dt; if (P.arc || (k.t > .5 && P.speed > .1)) { const out = P.arc; P.arc = null; P.pos.set(k.at[0], P.pos.y, k.at[1]); this.leaveBox(out ? undefined : P.yaw); }
      else { P.pos.x = k.at[0]; P.pos.z = k.at[1]; this.set(P.sneaking ? DUCKED : BOXED, .2); this.pose.headYaw = P.sneaking ? 0 : Math.sin(k.t * .5) * .55; k.obj.rotation.z = Math.sin(k.t * 21) * .02 * Math.exp(-k.t * 3); }
    }
    const u = this.under; if (!u) return;
    if (P.arc && !P.locked) { this.unmask(); return; }
    P.posed = true; if (this.held) { this.held = false; this.pose = copy(UNDER); this._wear(8); }
    // it goes where he goes, a step at a time
    const walk = Math.min(1, P.speed / .3), c = g.cat.gait * Math.PI * 4; u.obj.position.set(P.pos.x, P.pos.y + .001 + walk * (.018 + Math.abs(Math.sin(c)) * .012), P.pos.z); u.obj.rotation.set(Math.sin(c) * .022 * walk, P.yaw, Math.sin(c * .5) * .03 * walk); u.spot.pos.set(P.pos.x, P.pos.y, P.pos.z);
    // somebody saw it move, and then it was only a box
    const c1 = (this.level.humans || []).find(h => h.id === 'concierge'); if (c1 && !this.asked) { if (c1.meter > .3) this.saw = true; else if (this.saw && c1.meter < .15) { this.asked = true; g.say('carton', { quiet: true }); } }
  }

  // ---------- every frame ----------
  update(dt) {
    this.t += dt; const P = this.P, w = this.level.world;
    if (this.todo?.length) { const now = this.todo.filter(x => x.at <= this.t); this.todo = this.todo.filter(x => x.at > this.t); for (const x of now) x.fn(); }
    if (this.act) { const a = this.act; a.t += dt; if (a.fn(a.t, dt) === false) { if (this.act === a) this.act = null; P.locked = P.posed = false; P.speed = 0; } }
    this._fall(dt); this._boxes(dt); this._mouth(); this._heads(dt);
    if (this.grow) for (const q of this.grow) if (q.t < 2.5) { q.t += dt; q.p.scale.setScalar(lerp(.12, 1, 1 - Math.pow(1 - Math.min(1, q.t / 2.5), 3))); }
    for (const k of this.things) if (k.fly && !k.fly.awake && k.spot) k.spot.pos.copy(k.obj.position).setY(w.groundAt(k.obj.position.x, k.obj.position.z, k.obj.position.y));
  }
  _fall(dt) { const n = Math.ceil(dt / .009); for (const L of this.loose) for (let i = 0; i < n && L.awake; i++) L.step(dt / n, this.level.world); this.loose = this.loose.filter(L => L.awake); }

  // The flat as he left it: everything already in stats.mischief is broken, scratched or eaten.
  restore() {
    const had = this.game.stats.mischief; this.quiet = true;
    for (const k of this.things) if (had.has(k.id)) {
      if (k.marks) { k.stage = 2; for (const m of k.marks) m.visible = true; k.fluff.forEach(() => this.puff(k)); }
      else if (k.labels) { k.obj.position.addScaledVector(k.out, k.edge + .03); this.release(k); }
      else if (k.cheese) { k.gone = true; k.obj.visible = false; }
    }
    for (let i = 0; i < 400 && this.loose.length; i++) this._fall(.016);
    this.todo = []; for (const q of this.grow || []) { q.t = 3; q.p.scale.setScalar(1); } this.quiet = false;
  }
}
const SIDEWAYS = new THREE.Quaternion().setFromEuler(new THREE.Euler(.1, Math.PI / 2, 0));
