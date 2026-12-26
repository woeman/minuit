// Pépin, played by nobody. A route is a generator: it says what he does next, and every `yield` is one frame, handing back the controls
// for it just as a player's thumbs would ({ world, speed, sneak, sprint, dash, act }). He finds his own way round the furniture, and
// if somebody who catches cats looks his way he goes low, gets under something, or runs for it.
import * as THREE from 'three';
import { Autopilot } from '../autopilot.js';
import { walk } from '../guide.js';

const V3 = THREE.Vector3, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Actor {
  // script: function* (A) { … }. nerve: 0 to 1, how close he lets trouble come before he does something about it.
  constructor(game, script, { nerve = .5, gait = 1 } = {}) { this.g = game; this.nerve = nerve; this.gait = gait; this.steps = []; this.i = 0; this.dt = 1 / 60; this.t = 0; this.ducked = -99; this.it = script(this); }
  get P() { return this.g.player; }
  get p() { return this.g.player.pos; }
  get L() { return this.g.level; }
  get W() { return this.g.level.world; }
  get busy() { const P = this.P; return P.locked || !!P.arc || this.g.temper.holding; }

  update(dt) { this.dt = dt; this.t += dt; if (this.done) return { x: 0, y: 0 }; const r = this.it.next(); if (r.done) this.done = true; return { x: 0, y: 0, ...r.value }; }

  // ---------- trouble ----------
  get worry() { let m = 0; for (const h of this.L.humans || []) if (h.catcher && h.root.visible) m = Math.max(m, h.meter || 0); return m; }
  seen() { return (this.L.humans || []).some(h => h.catcher && h.root.visible && h.sees(this.P, this.W) > 0); }
  // Is anybody who minds cats near enough to matter?
  near(r = 6) { return (this.L.humans || []).some(h => h.catcher && h.root.visible && !h.blind && flat(h.root.position, this.p) < r); }

  // Under the nearest table, until it has blown over. False if there is nowhere to go.
  *duck(far = 3.2, least = 1.6) {
    const H = this.L.hiding; if (!H || H.in || this.t - this.ducked < 5) return false; this.ducked = this.t;
    const foes = (this.L.humans || []).filter(h => h.catcher && h.root.visible), mid = h => ({ x: (h.min[0] + h.max[0]) / 2, z: (h.min[2] + h.max[2]) / 2 });
    const den = H.dens.filter(h => Math.abs(h.min[1] - this.p.y) < .12).map(h => { const m = mid(h), d = flat(m, this.p); return { m, d, s: d - Math.min(3, ...foes.map(f => flat(f.root.position, m))) * .7 }; }).filter(q => q.d < far).sort((a, b) => a.s - b.s)[0];
    if (!den) return false; const run = this.g.senses.hunted;
    yield* this.to(den.m.x, den.m.z, { r: .62, sprint: run, sneak: !run, brave: true, most: 6 });
    if (!(yield* this.under(least))) return false;
    for (let t = 0; t < 9 && (this.worry > .22 || this.g.senses.hunted); t += this.dt) yield null;
    return true;
  }
  // Into the hiding place he is beside. secs: how long he lies there watching.
  *under(secs = 3) {
    const H = this.L.hiding; for (let t = 0; t < .5 && !H?.near; t += this.dt) yield null; if (!H?.near) return false;
    yield { act: true }; for (let t = 0; t < 1.5 && !H.in; t += this.dt) yield null; for (let t = 0; t < 3 && H.go; t += this.dt) yield null;
    yield* this.wait(secs); return true;
  }
  // To a hiding place and into it.
  *hide(x, z, secs = 3, o) { yield* this.to(x, z, { r: .55, sneak: true, ...o }); return yield* this.under(secs); }

  // ---------- getting about ----------
  open(ax, az, bx, bz, r = .115) { const y = this.p.y, n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / .09)); for (let i = 1; i <= n; i++) if (this.W.blocked(ax + (bx - ax) * i / n, az + (bz - az) * i / n, y, r, .25, ax, az)) return false; return true; }
  // The way there. If he is squeezed up against something, it starts from the nearest place with a bit of room.
  way(p, goal) {
    const go = walk(this.W, p, goal), end = go.at(-1); if (go.length > 2 || !end || Math.hypot(end[0] - goal.x, end[1] - goal.z) < .4) return go;
    let best = go; for (const d of [.1, .2, .3]) { for (let i = 0; i < 8; i++) { const x = p.x + Math.sin(i * Math.PI / 4) * d, z = p.z + Math.cos(i * Math.PI / 4) * d; if (this.W.blocked(x, z, p.y, .12, .25) || !this.open(p.x, p.z, x, z, .095)) continue; const w = walk(this.W, { x, y: p.y, z }, goal); if (w.length > best.length) best = [[p.x, p.z], ...w]; } if (best !== go) break; }
    return best;
  }
  // Walks to a place, round whatever is in the way. sneak, sprint: how. speed: of his usual. r: near enough. brave: takes no notice of anybody.
  *to(x, z, o = {}) {
    const goal = { x, z }, r = o.r ?? .16; let way = null, k = 0, t = 0, plan = 9, still = 0, stuck = 0, mark = { x: this.p.x, z: this.p.z }; const seed = x * 3.1 + z;
    for (; ;) {
      if (this.busy) { yield null; continue; }
      const p = this.p, d = flat(p, goal); t += this.dt; plan += this.dt; if (d < r) return true; if (t > (o.most ?? 40)) return false;
      if (!o.brave && !o.sprint) {
        if (this.g.senses.hunted) { if (yield* this.duck(6, 2)) { plan = 9; continue; } }
        else if (this.worry > .35 + this.nerve * .3 && (yield* this.duck())) { plan = 9; continue; }
      }
      if (!way || plan > 2.5) { plan = 0; way = this.way(p, goal); k = Math.min(1, way.length - 1); const e = way.at(-1); if (e && Math.hypot(e[0] - x, e[1] - z) < .3) way.push([x, z]); if (!way.length) return false; }
      // as far along it as he can go in a straight line
      while (k < way.length - 1 && Math.hypot(way[k][0] - p.x, way[k][1] - p.z) < 1.8 && this.open(p.x, p.z, ...way[k + 1])) k++;
      const q = way[k], qx = q[0] - p.x, qz = q[1] - p.z, far = Math.hypot(qx, qz); if (k >= way.length - 1 && far < .1) return d < r + .5;
      // getting nowhere: try again, then give it up
      if ((still += this.dt) > 1) { const got = flat(p, mark); mark = { x: p.x, z: p.z }; still = 0; if (got < .1) { plan = 9; way = null; if (++stuck > 3) return false; continue; } }
      const a = Math.atan2(qx, qz) + (far > .7 ? Math.sin(this.t * 1.1 + seed) * .1 : 0), low = !!o.sneak || !o.brave && !o.sprint && (this.worry > .12 || this.seen()), hunted = this.g.senses.hunted;
      const slow = d < .3 && !o.sprint && !o.on ? Math.max(.4, d / .3) : 1;
      if (this.P.posed) this.P.posed = false;
      yield { world: { x: Math.sin(a) * slow, z: Math.cos(a) * slow }, sneak: low && !hunted, sprint: !!o.sprint || hunted, speed: o.sprint || hunted ? 1 : (o.speed ?? this.gait) * (low ? 1.15 : 1) };
    }
  }
  // Several places one after another without stopping at each.
  *along(pts, o) { for (const [i, [x, z]] of pts.entries()) yield* this.to(x, z, { r: .3, on: i < pts.length - 1, ...o }); }
  *dash(x, z) { const p = this.p, a = Math.atan2(x - p.x, z - p.z); yield { world: { x: Math.sin(a), z: Math.cos(a) }, dash: true }; yield* this.free(); }
  // Up onto something, or down off it.
  *jump(x, y, z) { yield* this.free(); let done = false; this.P.jumpTo(new V3(x, y, z), () => { done = true; }); for (let t = 0; t < 4 && !done; t += this.dt) yield null; yield* this.wait(.25); }

  // ---------- doing things ----------
  *free(most = 14) { for (let t = 0; t < most && this.busy; t += this.dt) yield null; }
  *wait(secs, o) { for (let t = 0; t < secs; t += this.dt) yield o || null; }
  // Waits for something. If it is slow in coming he has a wash, and the camera has a look at whoever is about.
  *until(fn, most = 20, o) {
    const P = this.P; let mine = false, ok = false, next = 3.5, n = 0;
    for (let t = 0; t < most; t += this.dt) {
      if (fn(this.g)) { ok = true; break; }
      if (t > next && !this.busy) { next += 5 + n % 3; if (n++ % 2 === 0) this.shot('people', 4.6); else this.shot(this.L.hiding?.in ? 'peek' : 'round', 5); }
      const calm = !this.busy && !this.L.hiding?.in && !o?.sneak && t > 2 && this.worry < .1 && P.speed < .1;
      if (calm) { mine = P.posed = true; const pose = ['sit', 'groom', 'tilt', 'sit'][Math.floor(t / 5) % 4]; if (this.g.cat.poseName !== pose) this.g.cat.setPose(pose, 5); } else if (mine) { mine = P.posed = false; }
      yield o || null;
    }
    if (mine) P.posed = false; return ok;
  }
  // The action button, and whatever comes of it. times: again and again, for something that takes several pats.
  *act(times = 1, rest = .35) { for (let i = 0; i < times; i++) { yield* this.free(); yield { act: true }; yield null; yield* this.free(); yield* this.wait(rest); } }
  // Stops and strikes an attitude.
  *pose(name, secs = 2.5) { const P = this.P; P.posed = true; for (let t = 0; t < secs; t += this.dt) { if (this.worry > .5) break; P.posed = true; if (this.g.cat.poseName !== name) this.g.cat.setPose(name, 5); yield null; } P.posed = false; }
  // Stops to look at something: a person, or a place [x, y, z].
  *look(at, secs = 3, pose = 'sit') {
    const P = this.P, v = new V3(), where = () => at.eye || (at.isVector3 ? at : Array.isArray(at) ? v.set(...at) : at.position), first = where(), a = Math.atan2(first.x - this.p.x, first.z - this.p.z);
    for (let t = 0; t < 1.2 && Math.abs(Math.atan2(Math.sin(a - P.yaw), Math.cos(a - P.yaw))) > .7; t += this.dt) yield { world: { x: Math.sin(a) * .3, z: Math.cos(a) * .3 }, sneak: P.sneaking };
    P.posed = true; for (let t = 0; t < secs; t += this.dt) { if (this.worry > .5) break; P.posed = true; if (this.g.cat.poseName !== pose) this.g.cat.setPose(pose, 5); this.g.cat.notice(where(), .4); yield null; } P.posed = false;
  }
  *meow(rest = 1.5) { yield* this.free(); this.g.moan(); yield* this.wait(rest); }
  shot(name, secs) { this.g.show?.cam.ask(name, secs); }
  // A route written as a list of steps, as in the level files.
  // On the level he finds his own way between the points; up on something, where there is only the one way, he goes straight from each to the next.
  *list(steps) {
    for (const s of steps) {
      if (s.go && Math.abs(this.p.y) < .12 && !this.L.heights && this.L.id !== 'toits') { yield* this.to(...s.go, { r: s.r || .13, sneak: s.sneak, brave: true, speed: s.speed ?? 1, most: s.timeout || 25 }); continue; }
      if (s.until) { yield* this.until(s.until, 240, { sneak: !!s.sneak }); continue; }
      const a = new Autopilot([s]); while (!a.done) yield a.update(this.dt, this.g);
    }
  }
  // Dark for a moment, and he is somewhere else: a cut, not a trick.
  *cut(x, y, z, rot = 0, also) { let on = false; this.g.ui.fade(1, .35, () => { on = true; }); while (!on) yield null; this.P.place(x, y, z, rot); this.P.posed = false; also?.(); this.g.show?.cam.reset(); this.g.ui.fade(0, .5); yield* this.wait(.2); }
}
