// Pépin's jump, from the crouch to the landing.
// A real cat gathers itself over its back feet, pushes off, flies on a fixed curve (nothing can
// change that once the feet leave the ground), then lands front paws first and soaks up the weight.
//   coil  he looks at the target, lowers his haunches and steps his back feet under him
//   push  back paws stay planted while the body speeds up from nothing to take-off speed
//   air   real gravity; body stretched, then tucked, then reaching for the landing
//   land  front paws hold, back paws come down, the spine gives (see Suspension)
// Everything here is in his own space: +z forward, y up, metres.
import * as THREE from 'three';
import { POSES } from './cat.js';
import { STEP } from './world.js';

export const GRAVITY = 9.8;
export const MID = .2;          // the height of the middle of his body, which he pitches around
const HIND_REACH = .236, FRONT_REACH = .162, FOOT = .07;
const ROOM = .27;               // how far back from an edge he likes to jump from
const LAND = .17;               // seconds from first paw down to all four under him

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

const copy = (p) => { const o = {}; for (const k in p) o[k] = Array.isArray(p[k]) ? p[k].slice() : p[k]; return o; };
function mix(a, b, t) {
  const o = {};
  for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, b[k][i], t)) : lerp(a[k], b[k], t);
  return o;
}
const S = POSES.stand;
const pose = (o) => ({ ...S, sway: .03, tailWrap: 0, roll: 0, wiggle: 0, ...o });

// Gathering for a jump up: haunches right down, chest still fairly high, eyes on the target.
const COIL_UP = pose({ hipY: .118, hipZ: -.088, shY: .165, shZ: .095, arch: .024, headY: .262, headZ: .165, headP: -.34,
  bl: [.04, .012, -.082], br: [-.04, .012, -.072], hock: [.048, -.05], tailUp: -.18, tailCurl: .12, ears: -.1 });
// Peering over an edge before dropping down: the front goes low instead.
const COIL_DOWN = pose({ hipY: .168, hipZ: -.085, shY: .122, shZ: .135, arch: .012, headY: .175, headZ: .225, headP: .4,
  bl: [.04, .012, -.075], br: [-.04, .012, -.065], hock: [.05, -.045], tailUp: .3, tailCurl: .08, ears: -.1 });
// Just off the ground: one long line from back toes to nose.
const STRETCH = pose({ hipY: .195, hipZ: -.135, shY: .213, shZ: .147, arch: -.012, headY: .292, headZ: .238, headP: .1,
  fl: [.028, .16, .278], fr: [-.028, .135, .262], bl: [.034, .03, -.292], br: [-.034, .04, -.28], hock: [.05, .049],
  tailUp: -.3, tailCurl: .16, ears: .25 });
// A dash: the same line, but flat to the floor, ears back.
const DART = pose({ hipY: .168, hipZ: -.14, shY: .172, shZ: .15, arch: -.014, headY: .222, headZ: .252, headP: .04,
  fl: [.028, .1, .29], fr: [-.028, .08, .275], bl: [.034, .03, -.3], br: [-.034, .045, -.285], hock: [.05, .049],
  tailUp: .05, tailCurl: .04, ears: .7, grump: .9 });
// Top of the flight: feet gathered under a rounded back.
const TUCK = pose({ hipY: .197, hipZ: -.1, shY: .208, shZ: .112, arch: .03, headY: .285, headZ: .195, headP: .1,
  fl: [.026, .108, .15], fr: [-.026, .098, .165], bl: [.038, .098, -.075], br: [-.038, .088, -.09], hock: [.045, -.054],
  tailUp: .3, tailCurl: .13, ears: .1 });
// Arriving on something high: front paws out for the edge, back feet already drawn up.
const REACH_UP = pose({ hipY: .19, hipZ: -.105, shY: .205, shZ: .13, arch: .018, headY: .278, headZ: .218, headP: .12,
  fl: [.032, .05, .235], fr: [-.032, .06, .225], bl: [.04, .085, -.06], br: [-.04, .075, -.075], hock: [.045, -.054],
  tailUp: .45, tailCurl: .1, ears: -.1 });
// Coming down: front legs out like struts, back legs trailing behind.
const REACH_DOWN = pose({ hipY: .205, hipZ: -.13, shY: .2, shZ: .135, arch: -.006, headY: .275, headZ: .225, headP: .05,
  fl: [.034, .045, .225], fr: [-.034, .055, .215], bl: [.038, .065, -.2], br: [-.038, .078, -.185], hock: [.054, -.045],
  tailUp: 1.0, tailCurl: -.13, ears: .15 });

// How far he can rise before his ears touch something, such as the underside of a table.
function headroom(p, world) {
  let room = 2;
  for (const b of world.boxes) {
    if (!b.on || b.min[1] < p.y + .2 || p.x < b.min[0] - .08 || p.x > b.max[0] + .08 || p.z < b.min[2] - .08 || p.z > b.max[2] + .08) continue;
    room = Math.min(room, b.min[1] - p.y - .33);
  }
  return Math.max(0, room);
}

// Speeds and timings for a jump that rises to "top" above the start and comes down at height "end".
// push is how long the back legs drive for: the body covers v * push / 2 of the way in that time.
function solve(rise, end, dist, push) {
  const h = push / 2;
  const vy = GRAVITY * (-h + Math.sqrt(h * h + 2 * rise / GRAVITY));
  const air = (vy + Math.sqrt(Math.max(0, vy * vy - 2 * GRAVITY * (end - vy * h)))) / GRAVITY;
  return { vy, air, vh: dist / (h + air) };
}

export class Jump {
  // spec: { to } a surface to land on, or { hop: true }, or { fall: true } for walking off an edge.
  //   dash: a hop that is all forwards, low and quick, towards dir (or straight ahead).
  //   hang: he ends hanging by his front paws. drop: he starts from hanging, and keeps facing the same way.
  constructor(player, spec) {
    Object.assign(this, { to: null, hop: false, fall: false, dash: false, dir: null, hang: false, drop: false, done: null }, spec);
    const P = player, cat = P.cat;
    this.from = P.pos.clone();
    this.start = copy(cat.pose);
    if (cat.feet) for (const k in cat.feet) this.start[k] = cat.feet[k].toArray();
    this.pose = copy(this.start); this.pitch = 0;
    this.t = 0; this.phase = 'coil';
    this.v0 = P.speed;                        // speed he carries in from a run
    this.vel = new THREE.Vector3();
    this.airT = 0; this.wantYaw = P.yaw; this.spin = this.dash ? 24 : 10;
    const running = clamp(P.speed / P.walkSpeed, 0, 1);
    if (this.to) {
      const dy = this.to.y - this.from.y, d = Math.hypot(this.to.x - this.from.x, this.to.z - this.from.z);
      this.down = dy < -.1;
      this.effort = clamp(Math.max(dy, 0) * .9 + d * .3 + .15, .2, 1);
      if (!this.drop && d > .02) this.wantYaw = Math.atan2(this.to.x - this.from.x, this.to.z - this.from.z);
      this.coil = (.15 + this.effort * .2) * lerp(1, .7, running);
      // too close to go up without hitting his nose: he backs off a little as he crouches
      if (!this.down && !this.drop) {
        this.back = clamp(ROOM - this.edgeAhead(P.pos, P.world), 0, .18); this.coil += this.back * .8;
      }
      this.coil = Math.max(this.coil, Math.abs(angDiff(P.yaw, this.wantYaw)) / 9);
    } else {
      this.down = false; this.effort = .35;
      this.coil = lerp(.13, .07, running);
      if (this.dash) { if (this.dir) this.wantYaw = Math.atan2(this.dir.x, this.dir.z); this.effort = .5; this.push = .055; this.coil = Math.max(.04, Math.abs(angDiff(P.yaw, this.wantYaw)) / 24); }
    }
    if (this.fall) { this.phase = 'air'; this.pitch0 = 0; this.push = 0; this.vel.copy(P.forward).multiplyScalar(P.speed); this.takeoffPose = this.start; }
    if (this.drop) { this.coil = 0; this.effort = .2; }
    this.push = this.push ?? lerp(.075, .1, this.effort);
  }

  // How far ahead the side of whatever he is jumping onto starts.
  edgeAhead(p, world) {
    const dx = this.to.x - p.x, dz = this.to.z - p.z, d = Math.hypot(dx, dz);
    if (!world || d < .02) return 9;
    for (let s = 0; s < d; s += .01) {
      const x = p.x + dx / d * s, z = p.z + dz / d * s;
      for (const b of world.boxes) if (b.on && b.max[1] > p.y + STEP && Math.abs(b.max[1] - this.to.y) < .02 && x > b.min[0] && x < b.max[0] && z > b.min[2] && z < b.max[2]) return s;
    }
    return 9;
  }

  // Move the player and pose him. Returns false once the jump is over.
  update(dt, P, ctrlDir, world) {
    let left = dt;
    for (let guard = 0; left > 1e-6 && guard < 6; guard++) left = this[this.phase + 'Step'](left, P, ctrlDir, world);
    return this.phase !== 'over';
  }

  coilStep(dt, P, ctrlDir, world) {
    const use = Math.min(dt, Math.max(0, this.coil - this.t)); this.t += use;
    // the run dies away into the crouch, or carries through it when he is only hopping
    if (use > 0) {
      if (this.to) P.speed *= Math.exp(-11 * use);
      const f = P.forward, step = P.speed * use;
      const ahead = this.to ? (this.to.x - P.pos.x) * f.x + (this.to.z - P.pos.z) * f.z : 9;
      if (step > 0 && ahead > .15) P.slide(f.x * step, f.z * step, world);
      if (this.back) {
        const dx = this.to.x - P.pos.x, dz = this.to.z - P.pos.z, l = Math.hypot(dx, dz) || 1, b = this.back * use / this.coil;
        P.slide(-dx / l * b, -dz / l * b, world);
      }
      const d = angDiff(P.yaw, this.wantYaw); P.yaw += clamp(d, -use * this.spin, use * this.spin);
    }
    const k = this.coil ? smooth(this.t / this.coil) : 1;
    this.pose = mix(this.start, this.down ? COIL_DOWN : this.coilPose(), k);
    // a big jump gets the little shuffle of the back end first
    this.pose.wiggle = this.effort > .55 ? Math.sin(Math.PI * k) * .7 : 0;
    // back feet step in rather than sliding: one, then the other
    for (const [f, o] of [['bl', 0], ['br', .35]]) this.pose[f][1] += Math.sin(clamp((k - o) / .65, 0, 1) * Math.PI) * .012;
    if (this.back) for (const [f, o] of [['fl', 0], ['fr', .5]]) this.pose[f][1] += Math.abs(Math.sin((k + o) * Math.PI * 2)) * this.back * .1 * (1 - k);
    if (this.t < this.coil - 1e-6) return 0;
    this.launch(P, ctrlDir, world);
    return dt - use;
  }
  // small jumps need less of a crouch
  coilPose() { return mix(S, COIL_UP, this.to ? lerp(.75, 1, this.effort) : .7); }

  launch(P, ctrlDir, world) {
    this.from.copy(P.pos); this.phase = 'push'; this.t = 0;
    if (this.to) {
      P.yaw = this.wantYaw;
      const dx = this.to.x - this.from.x, dz = this.to.z - this.from.z, dist = Math.hypot(dx, dz), dy = this.to.y - this.from.y;
      this.dir = new THREE.Vector3(dx, 0, dz).divideScalar(dist || 1);
      if (this.drop) this.push = 0;
      // the lowest curve that clears the edge and anything else on the way
      const base = Math.max(0, dy) + (this.drop || this.hang ? .015 : this.down ? .05 : .07 + dist * .05);
      let best = null;
      for (let c = 0; c <= .5; c += .03) {
        const s = solve(base + c, dy, dist, this.push);
        if (!best) best = s;
        if (this.drop || this.hang || this.clears(s, world)) { best = s; break; }
      }
      this.edge = this.down || this.drop || this.hang ? 9 : this.edgeAhead(this.from, world);
      this.vel.copy(this.dir).multiplyScalar(best.vh); this.vel.y = best.vy; this.airTotal = best.air;
    } else if (this.dash) {
      this.dir = P.forward; this.vel.copy(this.dir).multiplyScalar(4.7); this.vel.y = Math.min(.92, Math.sqrt(2 * GRAVITY * headroom(P.pos, world)));
    } else {
      // no target: straight up from standing, or a proper leap forward with a direction held
      const go = ctrlDir ? Math.max(1.5, P.speed * 1.2) : P.speed;
      this.dir = P.forward;
      this.vel.copy(this.dir).multiplyScalar(go); this.vel.y = Math.min(2.35, Math.sqrt(2 * GRAVITY * headroom(P.pos, world)));
    }
    this.vh0 = Math.hypot(this.vel.x, this.vel.z);
    // he points his body along the curve, though never quite as steeply
    this.pitch0 = this.drop ? 0 : clamp(Math.atan2(this.vel.y, this.vh0 + .35) * .85, 0, 1.0) * clamp(this.vel.y / 2.6, .25, 1);
    if (this.hop) this.pitch0 *= clamp(.5 + this.vh0 * .4, 0, 1);
    this.takeoffPose = copy(this.pose);
    if (!this.drop) P.onJump?.('leap', this.effort);
  }

  // Does this curve pass over the front edge of what he is jumping onto, and everything before it?
  clears(s, world) {
    if (!world) return true;
    const h = this.push / 2, m = .05;
    for (let i = 1; i < 24; i++) {
      const t = s.air * i / 24, d = s.vh * (h + t), y = this.from.y + s.vy * (h + t) - GRAVITY * t * t / 2;
      const x = this.from.x + this.dir.x * d, z = this.from.z + this.dir.z * d;
      for (const b of world.boxes) {
        if (!b.on || b.min[1] > y + .25 || b.max[1] > Math.max(this.from.y, this.to.y) + .3) continue;
        if (x < b.min[0] - m || x > b.max[0] + m || z < b.min[2] - m || z > b.max[2] + m) continue;
        if (y < b.max[1] - .015) return false;
      }
    }
    return true;
  }

  pushStep(dt, P, ctrlDir, world) {
    const use = Math.min(dt, Math.max(0, this.push - this.t)); this.t += use;
    const k = this.push ? this.t / this.push : 1, run = this.push * k * k / 2;
    if (this.to) P.pos.copy(this.from).addScaledVector(this.vel, run);
    else {
      P.slide(this.from.x + this.vel.x * run - P.pos.x, this.from.z + this.vel.z * run - P.pos.z, world);
      P.pos.y = this.from.y + this.vel.y * run;
    }
    this.pitch = this.pitch0 * smooth(k);
    const e = smooth(k), a = this.takeoffPose;
    this.pose = mix(a, this.stretchPose(), e);
    if (!this.drop) this.plantHind(P, a, 1, k);
    this.fitLegs(); this.keepOut(P);
    if (this.t < this.push - 1e-6) return 0;
    this.phase = 'air'; this.airT = 0; this.release = P.pos.clone(); this.leftAt = copy(this.pose);
    return dt - use;
  }
  stretchPose() { return this.dash ? DART : this.drop ? POSES.hang : mix(TUCK, STRETCH, clamp(this.vel.y / 3.2, .45, 1)); }

  // Hold the back paws where they were on the ground, heels rising as the legs straighten.
  plantHind(P, a, w, k) {
    const back = (P.pos.x - this.from.x) * this.dir.x + (P.pos.z - this.from.z) * this.dir.z, up = P.pos.y - this.from.y;
    for (const f of ['bl', 'br']) {
      const [y, z] = this.toBody(a[f][1] - up, a[f][2] - back);
      this.pose[f][0] = a[f][0]; this.pose[f][1] = lerp(this.pose[f][1], y, w); this.pose[f][2] = lerp(this.pose[f][2], z, w);
    }
    const hy = lerp(a.hock[0], .068, k), hz = lerp(a.hock[1], .02, k), c = Math.cos(this.pitch), s = Math.sin(this.pitch);
    this.pose.hock = [lerp(this.pose.hock[0], hy * c - hz * s, w), lerp(this.pose.hock[1], hy * s + hz * c, w)];
  }

  // From his upright space (where the ground is flat) into the space of his pitched body.
  toBody(y, z) {
    const c = Math.cos(this.pitch), s = Math.sin(this.pitch), v = y - MID;
    return [MID + v * c - z * s, v * s + z * c];
  }

  airStep(dt, P, ctrlDir, world) {
    let ground, hit = false, use = dt;
    if (this.to) {
      use = Math.min(dt, Math.max(0, this.airTotal - this.airT)); this.airT += use;
      const t = this.airT;
      P.pos.copy(this.release).addScaledVector(this.vel, t); P.pos.y -= GRAVITY * t * t / 2;
      this.vy = this.vel.y - GRAVITY * t; ground = this.to.y;
      if (t >= this.airTotal - 1e-6) { hit = true; P.pos.copy(this.to); }
    } else {
      this.airT += dt;
      // a cat can twist in the air but can hardly change where it is going
      if (ctrlDir) { this.vel.x += ctrlDir.x * 2 * dt; this.vel.z += ctrlDir.z * 2 * dt; }
      const vh = Math.hypot(this.vel.x, this.vel.z), max = Math.max(this.vh0 ?? 0, .8);
      if (vh > max) { this.vel.x *= max / vh; this.vel.z *= max / vh; }
      P.slide(this.vel.x * dt, this.vel.z * dt, world, this.vel);
      ground = world.groundAt(P.pos.x, P.pos.z, P.pos.y, 0);
      P.pos.y += this.vel.y * dt - GRAVITY * dt * dt / 2; this.vel.y -= GRAVITY * dt;
      if (this.vel.y > 0 && headroom(P.pos, world) <= 0) this.vel.y = 0;
      this.vy = this.vel.y;
      if (P.pos.y <= ground && this.vy <= 0) { P.pos.y = ground; hit = true; }
    }
    // time still to fly tells him when to tuck and when to reach
    const high = Math.max(0, P.pos.y - ground);
    const togo = this.to ? this.airTotal - this.airT : (this.vy + Math.sqrt(Math.max(0, this.vy * this.vy + 2 * GRAVITY * high))) / GRAVITY;
    this.airPose(this.airT / Math.max(1e-3, this.airT + togo), togo, this.vy - GRAVITY * togo, ground - P.pos.y, P);
    if (!hit) return 0;
    const impact = Math.max(0, -this.vy);
    this.phase = 'land'; this.t = 0; this.touch = copy(this.pose); this.touchPitch = this.pitch; this.impact = impact;
    this.endSpeed = Math.hypot(this.vel.x, this.vel.z);
    if (this.hang) { this.finish(P); return 0; }
    P.suspension.hit(impact, this.endSpeed);
    P.onJump?.('land', clamp(impact / 4, .1, 1));
    return dt - use;
  }

  airPose(u, togo, vLand, groundY, P) {
    const falling = -vLand;
    const up = this.to && !this.down && this.to.y > this.from.y + .1;
    let p, pitch1;
    if (this.dash) { p = mix(DART, REACH_DOWN, smooth((u - .45) / .5)); pitch1 = -.05 - clamp((falling - 1.6) * .2, 0, .5); }
    else if (this.drop) {
      p = mix(POSES.hang, pose({}), smooth(u / .8)); pitch1 = 0;
    } else {
      const a = this.fall ? this.takeoffPose : this.stretchPose();
      p = mix(a, TUCK, smooth((u - .13) / (up ? .36 : .4)));
      // a tiny drop is just a step down, so he hardly changes shape
      if (this.fall) p = mix(a, p, clamp((falling - .8) / 1.4, 0, 1));
      p = mix(p, this.hang ? POSES.hang : up ? REACH_UP : REACH_DOWN, smooth((u - .5) / .45) * (this.fall ? clamp((falling - .8) / 1.4, 0, 1) : 1));
      pitch1 = this.hang ? 0 : up ? .1 : -clamp((falling - 1.1) * .27, 0, .62);
      // straight up and down again: he comes down flat, on all fours
      if (this.hop) pitch1 *= clamp(this.vh0 * .8, .12, 1);
    }
    // the push has just ended: carry on smoothly from exactly that shape
    if (this.leftAt) p = mix(this.leftAt, p, smooth(this.airT / .09));
    this.pose = p;
    this.pitch = lerp(this.pitch0, pitch1, smooth((u - .08) / .84));
    // front paws go out to the exact spot they will land on
    if (!this.hang && !this.drop) {
      const w = smooth(1 - togo / .11), ahead = Math.hypot(this.vel.x, this.vel.z) * togo;
      for (const f of ['fl', 'fr']) {
        const [y, z] = this.toBody(S[f][1] + groundY, S[f][2] + ahead);
        p[f][1] = lerp(p[f][1], y, w); p[f][2] = lerp(p[f][2], z, w);
      }
    }
    this.fitLegs(); this.keepOut(P);
  }

  landStep(dt, P, ctrlDir) {
    this.t += dt;
    const k = clamp(this.t / (this.dash ? .1 : LAND), 0, 1), rest = P.sneaking ? POSES.sneak : S;
    this.pitch = this.touchPitch * (1 - smooth(k / .85));
    this.pose = mix(this.touch, { ...rest, wiggle: 0 }, smooth(k));
    this.pose.tailUp += Math.sin(k * Math.PI) * .25;
    // front paws hold their ground; back paws swing in and touch a moment later
    const b = smooth((k - .05) / .6);
    for (const f of ['fl', 'fr', 'bl', 'br']) {
      const front = f[0] === 'f', [y, z] = this.toBody(rest[f][1], rest[f][2]), w = front ? 1 : b;
      const from = this.touch[f];
      this.pose[f] = [lerp(from[0], rest[f][0], w), lerp(from[1], y, w), lerp(from[2], z, w)];
      if (!front) this.pose[f][1] += Math.sin(b * Math.PI) * .012;
    }
    this.fitLegs();
    // straight on into a run if he is asked to, after a beat that grows with the drop
    const beat = (this.dash ? .1 : LAND) * clamp(.55 + this.impact * .12, .6, 1);
    if (k >= 1 || (ctrlDir && this.t >= beat)) this.finish(P, ctrlDir);
    return 0;
  }

  finish(P, ctrlDir) {
    this.phase = 'over';
    P.speed = ctrlDir ? Math.min(P.sprinting || this.dash ? P.runSpeed : P.walkSpeed, this.endSpeed * (this.dash ? .8 : .6)) : 0;
    P.vy = 0;
  }

  // Paws slide up the side of the furniture, never into it.
  keepOut(P) {
    if (!(this.edge < 9)) return;
    const along = (P.pos.x - this.from.x) * this.dir.x + (P.pos.z - this.from.z) * this.dir.z, c = Math.cos(this.pitch), s = Math.sin(this.pitch);
    for (const f of ['fl', 'fr', 'bl', 'br']) {
      const p = this.pose[f], v = p[1] - MID, y = MID + v * c + p[2] * s, z = p[2] * c - v * s, most = this.edge - .03 - along;
      if (y + P.pos.y > this.to.y + .008 || z <= most) continue;
      // near the top he lifts over the edge; lower down he keeps the paw back
      const lift = this.to.y + .012 - P.pos.y;
      [p[1], p[2]] = lift - y < z - most ? this.toBody(lift, z) : this.toBody(y, most);
    }
  }

  // Legs are only so long: pull paws that are out of reach back along the line to the joint.
  fitLegs() {
    const p = this.pose, l = Math.hypot(p.hock[0], p.hock[1]) || 1;
    p.hock = [p.hock[0] / l * FOOT, p.hock[1] / l * FOOT];
    const pull = (f, jy, jz, max) => {
      const y = p[f][1] - jy, z = p[f][2] - jz, d = Math.hypot(y, z);
      if (d > max) { p[f][1] = jy + y * max / d; p[f][2] = jz + z * max / d; }
    };
    for (const f of ['bl', 'br']) pull(f, p.hipY - .02, p.hipZ - .005, HIND_REACH);
    for (const f of ['fl', 'fr']) pull(f, p.shY - .038, p.shZ - .005, FRONT_REACH);
  }
}

// How his body gives when he lands: a soft spring over the front legs and another over the back.
// It is added on top of whatever he does next, so he can absorb a drop while already walking away.
export class Suspension {
  constructor() { this.reset(); }
  reset() { this.f = this.h = this.z = 0; this.vf = this.vh = this.vz = 0; this.hindIn = -1; this.hindV = 0; }
  // The front legs take the first and larger share, the back legs the rest a moment later.
  hit(fallSpeed, forwardSpeed) {
    this.vf -= Math.min(fallSpeed, 4.5) * .72;
    this.hindV = Math.min(fallSpeed, 4.5) * .55; this.hindIn = .07;
    this.vz += Math.min(forwardSpeed, 2.5) * .28;
  }
  update(dt) {
    let left = Math.min(dt, .1);
    while (left > 1e-6) {
      const s = Math.min(left, 1 / 240); left -= s;
      if (this.hindIn > 0 && (this.hindIn -= s) <= 0) this.vh -= this.hindV;
      this.vf += (-this.f * 230 - this.vf * 21) * s; this.f += this.vf * s;
      this.vh += (-this.h * 200 - this.vh * 20) * s; this.h += this.vh * s;
      this.vz += (-this.z * 150 - this.vz * 20) * s; this.z += this.vz * s;
    }
  }
  get active() { return this.hindIn > 0 || Math.abs(this.f) + Math.abs(this.h) + Math.abs(this.z) + (Math.abs(this.vf) + Math.abs(this.vh)) * .05 > 4e-4; }
  // A copy of the pose with the give added. His chest and hips stop short of the floor, however he is tipped.
  apply(p, pitch = 0) {
    if (!this.active) return p;
    const c = Math.cos(pitch), s = Math.sin(pitch), at = (y, z) => MID + (y - MID) * c + z * s;
    const f = Math.max(this.f, Math.min(0, .1 - at(p.shY, p.shZ))), h = Math.max(this.h, Math.min(0, .088 - at(p.hipY, p.hipZ)));
    return { ...p, shY: p.shY + f, hipY: p.hipY + h, headY: p.headY + Math.max(f * 1.1, Math.min(0, .13 - at(p.headY, p.headZ))), arch: p.arch - (f + h) * .12,
      hipZ: p.hipZ + this.z, shZ: p.shZ + this.z, headZ: p.headZ + this.z * 1.2 - f * .15, headP: p.headP - f * 1.5 };
  }
}

// A few motes of dust kicked off the floor by a real landing.
export class Dust {
  constructor(n = 26) {
    this.n = n; this.i = 0; this.live = 0;
    this.pos = new Float32Array(n * 3).fill(-99); this.fade = new Float32Array(n); this.vel = new Float32Array(n * 3); this.age = new Float32Array(n).fill(9);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('fade', new THREE.BufferAttribute(this.fade, 1));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'attribute float fade; varying float a; void main(){ a = fade; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = clamp((26. - 12. * fade) / max(.2, -p.z), 1., 90.); }',
      fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(.8, .76, .69, a * .2 * smoothstep(1., 0., d)); }',
    }));
    this.points.frustumCulled = false; this.points.visible = false;
  }
  puff(scene, at, strength) {
    if (!scene) return;
    if (this.points.parent !== scene) { scene.add(this.points); this.age.fill(9); this.fade.fill(0); }
    const n = Math.round(4 + strength * 9);
    for (let k = 0; k < n; k++) {
      const i = this.i = (this.i + 1) % this.n, a = Math.random() * Math.PI * 2, v = (.12 + Math.random() * .3) * (.4 + strength);
      this.pos.set([at.x + Math.cos(a) * .06, at.y + .012, at.z + Math.sin(a) * .06], i * 3);
      this.vel.set([Math.cos(a) * v, .05 + Math.random() * .12 * strength, Math.sin(a) * v], i * 3); this.age[i] = 0;
    }
    this.live = .7;
  }
  update(dt) {
    this.live -= dt; this.points.visible = this.live > 0;
    if (this.live <= 0) return;
    const drag = Math.exp(-5 * dt);
    for (let i = 0; i < this.n; i++) {
      this.age[i] += dt; this.fade[i] = Math.max(0, 1 - this.age[i] / .6);
      for (let c = 0; c < 3; c++) { this.vel[i * 3 + c] *= drag; this.pos[i * 3 + c] += this.vel[i * 3 + c] * dt; }
    }
    this.points.geometry.attributes.position.needsUpdate = true; this.points.geometry.attributes.fade.needsUpdate = true;
  }
}
