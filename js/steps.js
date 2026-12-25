// How a person gets about. Two parts, both kept in the space the person stands in (the level's, usually):
//
//   Going   the body has weight: it takes a moment to get going, slows before it stops, rounds its corners, and looks,
//           then turns, before it sets off somewhere new.
//   Steps   a foot that is on the floor stays exactly where it is until it is lifted and put down somewhere else.
//           Everything above follows from that: the hips ride over the standing leg, and the arms answer the feet.
import * as THREE from 'three';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), DEG = Math.PI / 180;
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// A spring that never overshoots: returns [how far off it still is, its speed] after dt.
export const settle = (off, v, w, dt) => { const e = Math.exp(-w * dt), n = (v + w * off) * dt; return [(off + n) * e, (v - w * n) * e]; };

const LAG = 6.2;            // how quickly the body catches up with where it means to be
const PIVOT = 3.4;          // fastest turn, radians a second

export class Going {
  constructor(h) { this.h = h; this.at = { x: 0, z: 0 }; this.v = { x: 0, z: 0 }; this.was = null; this.spin = 0; this.due = []; this.push = 0; this.halt(); }
  halt() { const p = this.h.root.position; this.at.x = p.x; this.at.z = p.z; this.v.x = this.v.z = this.spin = this.push = 0; this.was = { x: p.x, z: p.z, yaw: this.h.yaw }; this.due = []; }
  // a new path, from wherever he is and however fast he is going
  set() { const p = this.h.root.position; this.at.x = p.x + this.v.x * 2 / LAG; this.at.z = p.z + this.v.z * 2 / LAG; if (!this.h.path.length) { this.at.x = p.x + this.v.x / LAG; this.at.z = p.z + this.v.z / LAG; } this.due = []; }

  update(dt) {
    const h = this.h, pos = h.root.position, at = this.at, v = this.v;
    { // somebody else moved him: a level put him somewhere, or he is stepping round a cat
      const dx = pos.x - this.was.x, dz = pos.z - this.was.z;
      if (Math.hypot(dx, dz) > .35) { this.halt(); h.steps.fresh = true; } else if (dx || dz) { at.x += dx; at.z += dz; }
      if (Math.abs(angDiff(h.yaw, this.was.yaw)) > .01) { this.spin = 0; if (Math.abs(angDiff(h.yaw, this.was.yaw)) > .6) h.steps.fresh = true; }
    }
    // where he means to be moves along the path; the body follows
    let going = false, want = null;
    if (h.path.length && h.state !== 'catch' && h.state !== 'frozen') {
      const p = h.path[h.pi], last = h.pi >= h.path.length - 1 && !h.loop, stop = last || p.wait || p.face != null;
      if (h.wait > 0) h.wait -= dt;
      else {
        const dx = p.x - at.x, dz = p.z - at.z, d = Math.hypot(dx, dz), here = Math.hypot(p.x - pos.x, p.z - pos.z), speed = Math.hypot(v.x, v.z);
        if (here > .3) want = speed > .3 ? Math.atan2(v.x, v.z) : Math.atan2(p.x - pos.x, p.z - pos.z);
        else if (p.face != null) want = p.face * DEG;   // nearly there: he turns as he arrives
        if (d < .02) {
          if (!stop) { if (p.fn) this.due.push({ t: 2 / LAG, fn: p.fn }); h.pi++; going = true; if (h.pi >= h.path.length) h.pi = 0; }
          else if (here < .06) {
            if (p.wait) h.wait = p.wait;
            if (p.face != null) h.faceTo = p.face * DEG;
            if (p.fn) p.fn(h);
            if (h.path[h.pi] === p) { h.pi++; if (h.pi >= h.path.length) { h.pi = 0; if (!h.loop) h.path = []; } }
          } else going = here > .15;
        } else {
          const off = want == null ? 0 : Math.abs(angDiff(h.yaw, want)), turnFirst = speed < .3 ? clamp(1.3 - off * .8, 0, 1) : 1;
          const step = Math.min(d, (h.state === 'look' ? 0 : p.speed || h.walk || 1.25) * turnFirst * (1 - .32 * clamp(Math.abs(this.spin) / 3 - .1, 0, 1)) * dt); at.x += dx / d * step; at.z += dz / d * step; going = step > 0 || turnFirst === 0;
        }
      }
    }
    if (this.due.length) { for (const o of this.due) o.t -= dt; for (const o of this.due.filter(o => o.t <= 0)) { this.due = this.due.filter(x => x !== o); o.fn(h); } }
    const jumped = Math.hypot(pos.x - this.was.x, pos.z - this.was.z) > .35;   // one of those may have put him somewhere else
    if (!jumped) {
      const was = Math.hypot(v.x, v.z), [ox, vx] = settle(pos.x - at.x, v.x, LAG, dt), [oz, vz] = settle(pos.z - at.z, v.z, LAG, dt);
      pos.x = at.x + ox; pos.z = at.z + oz; v.x = vx; v.z = vz;
      this.push += (clamp((Math.hypot(vx, vz) - was) / Math.max(dt, 1e-3), -3, 3) - this.push) * (1 - Math.exp(-9 * dt));
    }
    h.speed = Math.hypot(v.x, v.z); if (h.speed < .04) h.speed = 0;
    // the way he is facing
    if (want == null && h.faceTo != null && !going && (!h.path.length || h.wait > 0)) want = h.faceTo;
    this.want = want; const off = want == null ? 0 : -angDiff(h.yaw, want);
    let [o, s] = settle(off, this.spin, h.speed > .3 ? 7 : 4.8, dt), turn = o - off; const most = Math.min(PIVOT, Math.max(0, Math.abs(this.spin)) + 13 * dt);   // no faster than this, and not all at once
    if (Math.abs(turn) > most * dt || Math.abs(s) > most) { s = clamp(s, -most, most); turn = clamp(turn, -most * dt, most * dt); }
    this.spin = s;
    h.yaw += turn; this.was.x = pos.x; this.was.z = pos.z; this.was.yaw = h.yaw;
    if (jumped) { this.halt(); h.steps.fresh = true; }
    return going || h.speed > .2;
  }
}

const HEEL = .055;
export class Steps {
  constructor(h) { this.h = h; this.fresh = true; this.L = this.foot(1); this.R = this.foot(-1); this.last = 'R'; this.stride = 0; this.bear = 0; this.apart = 0; this.shiftT = 2 + Math.random() * 6; this.lean = Math.random() < .5 ? -.7 : .7; this.leanK = this.lean; this.leanV = 0; }
  foot(side) { return { side, x: 0, z: 0, yaw: 0, t: 1, age: 1, pitch: 0, toe: 0, y: 0, fx: 0, fz: 0, fyaw: 0, fpitch: 0, secs: .4, land: 0, stagger: (Math.random() - .5) * .05, out: (Math.random() - .3) * .1 }; }
  // carried along by something, such as a train
  shift(x, z) { for (const f of [this.L, this.R]) { f.x += x; f.z += z; f.fx += x; f.fz += z; } }

  // Where a foot belongs when he stands (or sits) still.
  home(f, x, z, yaw, w, sit, S, reach) {
    const a = f.side * (sit ? .11 : .098 - .034 * w) * S, b = (sit ? reach - (f.side > 0 ? -.03 : .05) : -.01 + f.stagger * (1 - w)) * S;
    return [x + Math.cos(yaw) * a + Math.sin(yaw) * b, z - Math.sin(yaw) * a + Math.cos(yaw) * b, yaw + f.out * (1 - w)];
  }

  // sit: is he sitting; reach: how far in front of him his feet go then; amp: how long his stride is, 1 at an ordinary walk
  update(dt, { sit, reach, amp, S }) {
    const h = this.h, p = h.root.position, G = h.going, v = h.speed, yaw = h.yaw, dx = v ? G.v.x / v : Math.sin(yaw), dz = v ? G.v.z / v : Math.cos(yaw);
    const w = sit ? 0 : smooth(.08, .55, v), len = this.stride = h.stride * amp * S, along = (f) => (f.x - p.x) * dx + (f.z - p.z) * dz;
    const two = [this.L, this.R];
    if (this.fresh) { this.fresh = false; for (const f of two) { [f.x, f.z, f.yaw] = this.home(f, p.x, p.z, yaw, 0, sit, S, reach); f.t = 1; f.age = 1; f.pitch = f.y = f.toe = f.land = 0; } }
    const aim = (f, left) => { // where the foot in the air should come down, worked out again all the time
      const turn = clamp(G.spin * left, -.7, .7), [x, z, a] = this.home(f, p.x + G.v.x * left * (sit ? 0 : 1), p.z + G.v.z * left * (sit ? 0 : 1), yaw + turn, w, sit, S, reach); return [x + dx * len * .29 * w, z + dz * len * .29 * w, a];
    };
    // which foot to lift
    const down = two.every(f => f.t >= 1);
    if (down) {
      let next = null;
      if (w > .05) {
        const a = two.map(along), back = a[0] < a[1] ? 0 : 1, both = a.every(x => x < .02 * len);
        const far = two.map((f, i) => a[i] < .1 * len && Math.hypot(f.x - p.x, f.z - p.z) > .37 * len);
        if (a[back] < -.33 * len || far[back] || both) next = both && Math.abs(a[0] - a[1]) < .06 ? (this.last === 'L' ? this.R : this.L) : two[back];
        if (next && two[next === this.L ? 1 : 0].age < .045) next = null;
      }
      if (!next && w < .6) { // standing: a foot that has been left behind, or twisted, takes a step
        const off = two.map(f => { const [x, z, a] = this.home(f, p.x, p.z, yaw, w, sit, S, reach); return Math.hypot(x - f.x, z - f.z) / (.075 * S) + Math.abs(angDiff(f.yaw, a)) / .42; });
        const i = off[0] > off[1] ? 0 : 1; if (off[i] > 1 && two[1 - i].age > .09) next = two[i];
      }
      if (next) { next.t = 0; next.fx = next.x; next.fz = next.z; next.fyaw = next.yaw; next.fpitch = next.pitch; next.secs = w > .3 ? clamp(.38 * len / Math.max(v, .1), .30, .52) : .40; this.last = next === this.L ? 'L' : 'R'; }
    }
    for (const f of two) {
      if (f.t < 1) {
        const o = f === this.L ? this.R : this.L, late = sit ? 0 : clamp((Math.hypot(o.x - p.x, o.z - p.z) / len - .34) * 9, 0, 1.4);   // quicker, if the other leg is running out of reach
        f.t = Math.min(1, f.t + dt / f.secs * (1 + late)); const [x, z, a] = aim(f, (1 - f.t) * f.secs), far = Math.hypot(x - f.fx, z - f.fz) / S, big = clamp(far / Math.max(.3, h.stride * .9), 0, 1);
        const k = smooth(0, 1, f.t * .94 + .06 * f.t * f.t), up = f.fpitch;
        f.x = f.fx + (x - f.fx) * k; f.z = f.fz + (z - f.fz) * k; f.yaw = f.fyaw + angDiff(f.fyaw, a) * k;
        f.land = -19 * DEG * big * w; const peak = up + (8 + 22 * big) * DEG;
        f.pitch = f.t < .22 ? up + (peak - up) * smooth(0, .22, f.t) : f.t < .72 ? peak * (1 - smooth(.22, .72, f.t)) + f.land * .5 * smooth(.22, .72, f.t) : f.land * (.5 + .5 * smooth(.72, 1, f.t));
        f.toe = Math.max(0, f.pitch) * (1 - smooth(0, .35, f.t)); f.y = (.012 + .035 * big) * Math.sin(Math.PI * f.t);
        if (f.t >= 1) { f.age = 0; f.y = 0; h.phase = f === this.L ? 0 : .5; }
      } else {
        f.age += dt; const rise = smooth(.09, .35, -along(f) / len) * 34 * DEG * w;
        f.pitch = f.land * (1 - smooth(0, .11, f.age)) + rise; f.toe = Math.max(0, f.pitch);
      }
    }
    // for footsteps to be heard by: past 0 the left foot is down, past .5 the right
    const half = h.phase < .5 ? 0 : .5; h.phase = Math.min(half + .499, h.phase + dt * v / len);
    // how far apart the feet are, and which of them he is standing on
    const e = (r) => 1 - Math.exp(-r * dt), fwd = (f) => (f.x - p.x) * Math.sin(yaw) + (f.z - p.z) * Math.cos(yaw), on = (f) => f.t < 1 ? smooth(.8, 1, f.t) * .5 : .5 + .5 * smooth(0, .16, f.age);
    this.apart += ((sit ? 0 : clamp((fwd(this.L) - fwd(this.R)) / (h.stride * S * .5), -1.3, 1.3)) - this.apart) * e(18);
    this.bear += ((sit ? 0 : on(this.L) - on(this.R)) - this.bear) * e(11);
    // standing about, the weight rests on one leg, and every so often on the other
    if ((this.shiftT -= dt) < 0) { this.shiftT = 4 + Math.random() * 8; this.lean = -Math.sign(this.lean) * (.45 + Math.random() * .55); }
    const [o, s] = settle(this.leanK - this.lean, this.leanV, 2.6, dt); this.leanK = this.lean + o; this.leanV = s;
    return w;
  }

  // Where the ankle is, in the body's own space. heel up: he is over the ball of his foot. toes up: over his heel.
  ankle(f, out, { S, high, ball }) {
    const h = this.h, p = h.root.position, c = Math.cos(h.yaw), s = Math.sin(h.yaw), dx = (f.x - p.x) / S, dz = (f.z - p.z) / S, a = f.pitch, y = f.yaw - h.yaw;
    const fwd = a > 0 ? ball - ball * Math.cos(a) + high * Math.sin(a) : -HEEL + HEEL * Math.cos(a) + high * Math.sin(a), up = a > 0 ? high * Math.cos(a) + ball * Math.sin(a) : high * Math.cos(a) - HEEL * Math.sin(a);
    return out.set(dx * c - dz * s + Math.sin(y) * fwd, up + f.y, dx * s + dz * c + Math.cos(y) * fwd);
  }
}
