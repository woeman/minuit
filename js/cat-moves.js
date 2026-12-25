// How a cat moves between and inside its poses: where the paws land, what the tail is up to, and all the small
// things it does while it looks as if it is doing nothing. cat.js asks these for numbers every frame.
// Everything is kept per cat, so two of them on screen never move in step.
// In a cat's own space +z is forward, +x is its left, y is up; metres, radians, seconds.
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const span = (t, a, b) => smooth((t - a) / (b - a));
const between = (a, b) => a + Math.random() * (b - a);
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

// ---------- walking ----------
// Stride rate and footfall order are from measurements of walking cats (Gálvez-López and others, 2011): each back paw
// is followed by the front paw on the same side about a fifth of a stride later. The rate is a quarter quicker than
// theirs, because his legs are short under all that fur. Faster, the diagonal pairs close up into a trot.
// Faster still he gallops: both back paws, then both front ones, with his back bending and stretching in between.
// style: a stance's way of walking, from stances.js.
export function gaitAt(speed, style) {
  const trot = Math.max(smooth((speed - .8) / .5) * (style?.trot === 0 ? .5 : 1), (style?.trot || 0) * smooth((speed - .3) / .4)), lag = lerp(.2, .5, trot), run = style ? 0 : smooth((speed - 1.7) / .6);
  return {
    trot, lag, run, freq: lerp(clamp(2.37 * speed ** .628 * (style?.freq ?? 1), .5, 4.6), 3.7, run),
    duty: lerp(1, .8, run) * (lerp(.62, .45, trot) - .1 * smooth((speed - 1.4) / 1.2)) * (style?.duty ?? 1),      // the share of a stride each paw is down for
    off: { bl: 0, fl: lerp(1 - lag, .55, run), br: lerp(.5, .9, run), fr: lerp(1.5 - lag, 1.43, run) },
  };
}

const PAWS = ['bl', 'fl', 'br', 'fr'];
const PARTNER = { bl: 'fr', fr: 'bl', br: 'fl', fl: 'br' };

// The four paws. A paw that is down stays exactly where it is on the floor while the body travels and turns over it,
// and only ever gets anywhere by being picked up.
export class Paws {
  constructor() { this.gait = 0; this.rest = 1; this.at = {}; for (const f of PAWS) this.at[f] = { x: 0, y: 0, z: 0, up: false, s: 0, s0: 0, fx: 0, fy: 0, fz: 0, ox: 0, oy: 0, oz: 0, free: true, px: 0, pz: 0 }; }

  // base: where the pose wants each paw, { bl: [x, y, z], … }
  // m: { dx, dz, turn } how far the body moved and turned this frame, speed, rate (of turning), crouch, style (a stance's walk),
  //    walk: he is walking, free: the pose places his paws itself, snap: be there now
  update(dt, base, m) {
    const g = this.g = gaitAt(m.speed, m.style), c = Math.cos(m.turn), s = Math.sin(m.turn), v = m.speed;
    if (m.walk) {
      if (this.rest > .25) this.gait = Math.floor(this.gait) + 1 + g.duty;   // a back paw goes first
      this.rest = 0; this.gait += dt * g.freq;
    } else this.rest += dt;
    const stay = p => { const x = p.x - m.dx, z = p.z - m.dz; p.x = x * c - z * s; p.z = x * s + z * c; };
    for (const f of PAWS) {
      const p = this.at[f], b = base[f];
      if (m.snap || m.free || b[1] > .035) {                                // held up, or placed by the pose
        if (m.snap) p.ox = p.oy = p.oz = 0;
        else if (!p.free) { p.ox = p.x - b[0]; p.oy = p.y - b[1]; p.oz = p.z - b[2]; }
        const k = Math.exp(-14 * dt); p.ox *= k; p.oy *= k; p.oz *= k;
        p.x = b[0] + p.ox; p.y = b[1] + p.oy; p.z = b[2] + p.oz; p.px = p.x; p.pz = p.z; p.free = true; p.up = false; continue;
      }
      p.free = false;
      const print = { x: p.px, z: p.pz }; stay(print); p.px = print.x; p.pz = print.z;   // where this paw last stood
      if (m.walk) this._stride(f, p, b, m, stay); else { stay(p); if (p.up && p.gait) this._lift(p, .13, .004); p.gait = false; if (p.up) this._place(dt, p, b); }
      if (!p.up) { p.px = p.x; p.pz = p.z; }
    }
    if (!m.walk && !m.free && !m.snap) this._shuffle(base, m);
    return this.at;
  }

  _stride(f, p, b, m, stay) {
    const { duty, freq, off } = this.g, v = m.speed, c = ((this.gait + off[f]) % 1 + 1) % 1, front = f[0] === 'f';
    const narrow = m.crouch ? .75 : m.style?.width ?? .55, x = b[0] * narrow, z = b[2] - (front ? .02 : 0);   // cats walk nearly along a line
    if (c < duty) {
      p.up = false; stay(p); p.y += (b[1] - p.y) * .5;
      p.z = clamp(p.z, z - .14, z + .14); p.x = clamp(p.x, b[0] - .07, b[0] + .07); p.gait = true; return;
    }
    const s = (c - duty) / (1 - duty);
    if (!p.up || !p.gait) { p.up = p.gait = true; p.s0 = Math.min(s, .9); p.fx = p.x; p.fy = p.y; p.fz = p.z; }
    const k0 = clamp((s - p.s0) / (1 - p.s0), 0, 1), k = k0 + (m.style?.hold || 0) * Math.sin(k0 * TAU) / TAU, left = (1 - s) * (1 - duty) / freq, swing = (1 - p.s0) * (1 - duty) / freq;
    let tx = x, tz = z + v * duty / freq / 2;
    if (!front && v < .85) {                                                 // back paw into the front paw's print
      const q = this.at['f' + f[1]], pz = q.px === undefined ? tz : q.pz - v * left, w = 1 - smooth((Math.abs(pz - tz) - .03) / .05);
      tz = lerp(tz, pz, w); tx = lerp(tx, q.px, w * .7);
    }
    // leaves and meets the floor at the floor's own speed, so it neither skids nor stamps
    const k2 = k * k, k3 = k2 * k, d = -v * swing;
    p.z = (2 * k3 - 3 * k2 + 1) * p.fz + (k3 - 2 * k2 + k) * d * .6 + (3 * k2 - 2 * k3) * tz + (k3 - k2) * d * .8;
    p.x = lerp(p.fx, tx, smooth(k));
    const lift = ((front ? .034 : .024) + this.g.trot * .016 - (m.crouch ? .006 : 0)) * (front ? m.style?.lift ?? 1 : Math.sqrt(m.style?.lift ?? 1));
    p.y = lerp(p.fy, b[1], k) + Math.sin(Math.PI * k ** .8) * lift * (1 - p.s0 * .5);
  }

  // Not walking: a paw in the wrong place is picked up and put in the right one, never more than two at a time.
  _lift(p, long, high) { p.up = true; p.s = 0; p.fx = p.x; p.fy = p.y; p.fz = p.z; p.long = long; p.high = high; }
  _place(dt, p, b) {
    p.s = Math.min(1, p.s + dt / p.long); const k = smooth(p.s);
    p.x = lerp(p.fx, b[0], k); p.z = lerp(p.fz, b[2], k); p.y = lerp(p.fy, b[1], k) + Math.sin(Math.PI * p.s) * p.high;
    if (p.s >= 1) p.up = false;
  }
  _shuffle(base, m) {
    let worst = null, most = 0; const up = PAWS.filter(f => this.at[f].up), spin = Math.abs(m.rate) > .5;
    for (const f of PAWS) {
      const p = this.at[f], b = base[f]; if (p.free || p.up) continue;
      const ex = p.x - b[0], ez = p.z - b[2], e = Math.hypot(ex, ez);
      if (e > .1) { p.x = b[0] + ex * .1 / e; p.z = b[2] + ez * .1 / e; }    // spun round quicker than he can step
      p.y += (b[1] - p.y) * .3;
      if (e > most) { most = e; worst = f; }
    }
    if (!worst || most < (spin ? .03 : .013) || up.length > 1 || up.length && PARTNER[up[0]] !== worst) return;
    this._lift(this.at[worst], spin ? .11 : .15 + most * .7, .008 + most * .16);
  }
}

// ---------- the tail ----------
// It is moved from the root, and every joint follows the one before it a moment later. When he is annoyed it lashes;
// when he is only thinking about being annoyed, the end of it twitches.
export class Tail {
  constructor(n) { this.a = new Float32Array(n); this.t = Math.random() * 9; this.lash = 0; this.beat = 0; this.wantLash = 0; this.next = between(.5, 2); this.flick = 9; this.nextFlick = between(1, 4); this.side = 1; }
  update(dt, { side, sway, cross, rage = 0, walk, swing, turn }) {
    this.t += dt; this.beat += dt * (6.6 + 2.6 * rage);
    if ((this.next -= dt) < 0) { this.wantLash = this.wantLash ? 0 : 1; this.next = this.wantLash ? between(1.2, 3) : between(.8, 3.5) * (1.6 - cross) * (1 - .7 * rage); }
    this.lash += (this.wantLash * cross * (1 + .7 * rage) - this.lash) * ease(5, dt);
    this.flick += dt; if ((this.nextFlick -= dt) < 0) { this.flick = 0; this.side = -this.side; this.nextFlick = between(1.2, 6) * (1.4 - cross); }
    const t = this.t, w = Math.sin(this.beat);
    const root = side + (Math.sin(t * 1.15) + Math.sin(t * .47 + 2)) * .6 * sway + this.lash * .5 * w * (1 - .35 * w * w) + walk * .07 * swing - clamp(turn * .09, -.5, .5);
    const a = this.a, k = ease(20, dt); a[0] += (root - a[0]) * ease(30, dt);
    if (!dt) a.fill(side);
    for (let i = 1; i < a.length; i++) a[i] += (a[i - 1] - a[i]) * k;
    this.tip = this.flick < .5 ? Math.sin(this.flick / .5 * TAU) * (1 - this.flick) * this.side : 0;
  }
  yaw(i, side) { const u = i / (this.a.length - 1); return side + (this.a[i] - side) * (1 + u * 1.1) + this.tip * .8 * u ** 3; }
}

// ---------- habits ----------
// look: how far he looks about, in radians. every: how long he looks at one thing. away: he has turned his face away, and
// glances back now and then to see whether anyone has noticed. stare: he looks at whatever cat.stare is, and nothing else.
// lean: how far he slowly tips his head over, this way and that. sigh: seconds between sighs. doze: his eyes keep closing.
const HABITS = {
  stand: { look: .5, every: [1.4, 4] }, sneak: { look: .3, every: [.9, 2.4] }, question: { look: .3, every: [2, 5] },
  sit: { look: .6, every: [1.8, 5] }, meerkat: { look: .6, every: [.8, 2] }, hunt: { look: .06, every: [.3, 1] }, tilt: { look: .08, every: [2, 4] },
  loaf: { look: .3, every: [4, 9], doze: true }, sulk: { away: .42, sigh: 7, every: [3.5, 7] }, scorn: { away: .12, sigh: 11, every: [3, 6] }, disgust: { away: .15, sigh: 9, every: [2.5, 5] },
  statue: { look: 0, every: [9, 9] },
  creepy: { look: .12, every: [4, 8], stare: true, lean: .42 }, creepySit: { look: .12, every: [4, 8], stare: true, lean: .5 },
  proud: { look: .22, every: [3, 6] }, proudSit: { look: .2, every: [4, 8] }, prancy: { look: .5, every: [.5, 1.4] }, prancySit: { look: .6, every: [.6, 1.8] },
  sheepish: { away: .5, sigh: 8, every: [1.2, 3] }, sheepishSit: { away: .55, sigh: 7, every: [1.5, 4] },
};
const POSED_AWAY = { scorn: 1, disgust: 1 };   // his face is turned away in the pose already
const NONE = { look: 0, every: [2, 4] };

export class Habits {
  constructor() {
    this.name = null; this.t = 0; this.yaw = this.pitch = 0; this.vy = this.vp = 0; this.toYaw = this.toPitch = 0; this.next = 1; this.back = 0; this.side = 1;
    this.sighT = 9; this.nextSigh = 6; this.ear = [0, 1].map(() => ({ turn: 0, to: 0, next: between(1, 4), flick: 9, nextFlick: between(1, 7) })); this.live = 0; this.point = null; this.keen = 0; this.stare = null; this.roll = this.toRoll = 0; this.nextRoll = 1.5;
  }
  // Something over there: he looks at it for a moment.
  notice(point, secs = 1) { this.point = point.clone(); this.keen = secs; }

  // How far round, and how far up, something is from where he is facing.
  _toward(q, root) { const p = root.position, d = Math.hypot(q.x - p.x, q.z - p.z); return [angDiff(root.rotation.y, Math.atan2(q.x - p.x, q.z - p.z)), Math.atan2(q.y - p.y - .3, d)]; }

  update(dt, name, root, still) {
    const H = HABITS[name] || NONE;
    if (name !== this.name) { this.name = name; this.t = 0; this.next = between(.5, 1.4); this.side = Math.random() < .5 ? -1 : 1; this.toYaw = H.away ? H.away * (name in POSED_AWAY ? 1 : this.side) : 0; this.toPitch = 0; this.back = 0; this.nextSigh = H.sigh ? between(1.5, 3) : 9; }
    this.t += dt;
    if ((this.next -= dt) < 0) {
      if (H.away) {
        const home = H.away * (name in POSED_AWAY ? 1 : this.side);
        this.back = this.back ? 0 : 1; this.toYaw = this.back ? (name in POSED_AWAY ? -.5 : 0) : home; this.toPitch = this.back ? -.06 : 0;
        this.next = this.back ? between(.6, 1.1) : between(...H.every);
      } else { this.toYaw = between(-1, 1) * H.look; this.toPitch = between(-.12, .16) * Math.min(1, H.look * 2); this.next = between(...H.every); }
    }
    let ty = this.toYaw * still, tp = this.toPitch * still;
    this.keen -= dt;
    if (this.keen > 0 && this.point) {
      const [y, up] = this._toward(this.point, root); ty = clamp(y, -.95, .95); tp = -clamp(up, -.3, .55);
    } else if (H.stare && this.stare) {
      const [y, up] = this._toward(this.stare, root); if (Math.abs(y) < 2.1) { ty = clamp(y, -1.2, 1.2); tp = -clamp(up, -.3, .75); }   // behind him: he waits
    }
    if ((this.nextRoll -= dt) < 0) { this.toRoll = H.lean ? (this.toRoll > 0 ? -1 : 1) * between(.3, 1) * H.lean : 0; this.nextRoll = between(3, 6); }
    this.roll += ((H.lean ? this.toRoll : 0) - this.roll) * ease(H.lean ? 1.3 : 5, dt);
    // a head turns in one quick move and then stays put
    for (let left = Math.min(dt, .1); left > 1e-6;) { const h = Math.min(left, 1 / 120); left -= h; const w = 13; this.vy += ((ty - this.yaw) * w * w - this.vy * 2 * w) * h; this.yaw += this.vy * h; this.vp += ((tp - this.pitch) * w * w - this.vp * 2 * w) * h; this.pitch += this.vp * h; }
    // each ear listens on its own account, and flicks at nothing
    this.ear.forEach((e, i) => {
      if ((e.next -= dt) < 0) { e.to = Math.random() < .45 ? between(-.55, .35) : 0; e.next = between(.8, 4.5); }
      if ((e.nextFlick -= dt) < 0) { e.flick = 0; e.nextFlick = between(2.5, 11); }
      e.flick += dt; e.turn += (e.to + clamp((ty - this.yaw) * (i ? -1 : 1), -.3, .3) - e.turn) * ease(16, dt);
      e.snap = e.flick < .3 ? Math.sin(e.flick / .3 * TAU * 1.5) * (1 - e.flick / .3) : 0;
    });
    // a long breath in, held, and let go
    this.sighT += dt; if (H.sigh && (this.nextSigh -= dt) < 0) { this.sighT = 0; this.nextSigh = H.sigh * between(.8, 1.4); }
    const s = this.sighT; this.breathIn = span(s, 0, .9) * (1 - span(s, 1.15, 1.6)); this.sink = span(s, 1.15, 1.7) * (1 - span(s, 2.4, 4.2));
    this.sleepy = H.doze ? span(this.t, 4, 9) * (.72 + .28 * Math.sin(this.t * .8)) * (this.keen > 0 ? 0 : 1) : 0;
    this.narrow = H.away && this.back ? .3 : 0;
  }
}

// ---------- having a wash ----------
// Lick the paw, wipe it over the ear and down the face, lick it again; then stop dead with it in the air, as they do.
// Changes the pose q, which starts as POSES.groom, for t seconds in.
const EAR = [-.058, .312, .150], CHEEK = [-.036, .246, .199], LICK = [-.012, .25, .186];
const WASH = 8.6;
export function wash(q, t) {
  const s = t % WASH, c = Math.floor(t / WASH), set = (paw, y = .31, z = .12, p = .35, yaw = -.25, roll = 0, k = 1) => {
    for (let i = 0; i < 3; i++) q.fr[i] = lerp(q.fr[i], paw[i], k);
    q.headY = lerp(q.headY, y, k); q.headZ = lerp(q.headZ, z, k); q.headP = lerp(q.headP, p, k); q.headYaw = lerp(q.headYaw, yaw, k); q.headRoll = lerp(q.headRoll, roll, k);
  };
  const licking = (1 - span(s, 2.3, 2.5)) + span(s, 5.2, 5.4) * (1 - span(s, 6.5, 6.7));
  const stroke = Math.sin(t * 10) * .5 + .5;
  q.lick = licking;
  set([LICK[0], LICK[1] - .006 * stroke, LICK[2]], .306 + .008 * stroke, .121, .34 - .12 * stroke, -.2);
  if (s > 2.3 && s < 5.4) {                                                   // three wipes, each from a little further back
    const w = (s - 2.5) / .9, n = clamp(Math.floor(w), 0, 2), u = clamp(w - n, 0, 1), k = span(s, 2.3, 2.6) * (1 - span(s, 5.15, 5.4));
    const down = span(u, .35, .85) * (1 - span(u, .9, 1)), far = .75 + n * .125;
    const paw = [0, 1, 2].map(i => lerp(lerp(CHEEK[i], EAR[i], far), CHEEK[i], down)); paw[2] += Math.sin(Math.PI * clamp(u / .35, 0, 1)) * .006;
    set(paw, .278 - .016 * down, .124, .34 + .2 * down, -.12 + .2 * down, .3 - .14 * down, k); q.eyes = lerp(q.eyes, .12, k);
  }
  if (s > 6.6) {                                                              // paw still up: what are you looking at?
    const k = span(s, 6.6, 6.95) * (1 - span(s, 8.2, 8.6));
    set([-.02, .165, .165], .33, .104, -.06, c % 2 ? .45 : -.4, 0, k); q.eyes = lerp(q.eyes, 1, k); q.grump = lerp(q.grump, .85, k);
  }
}
