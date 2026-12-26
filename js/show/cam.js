// The camera while the game plays itself. It works like somebody following a cat with a good eye: mostly at his heels or alongside,
// sometimes low on the floor, sometimes set down ahead of him to let him walk past, and close in when he stops to look at something.
// player.js hands over to this from CamRig.update() when rig.show is set; scenes with their own shots (rig.fixed) still have theirs.
import * as THREE from 'three';

const V3 = THREE.Vector3, TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const turn = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

// side: how far round from straight behind him. pitch, dist, up (above his back). lens: below 1 is a longer one. rate: how fast it comes round.
// spin: it goes round him, radians a second. cut: it is cut to, not swung to. secs: how long it is held.
const SHOTS = {
  heel: { side: .3, pitch: .2, dist: 1.3, up: .2, rate: 1.0, secs: [7, 12] },
  low: { side: .75, pitch: .045, dist: 1.15, up: .13, rate: .9, secs: [6, 10] },
  flank: { side: 1.5, pitch: .09, dist: 1.55, up: .16, rate: 1.1, secs: [5, 8], lens: .9 },
  lead: { side: 2.65, pitch: .07, dist: 1.6, up: .15, rate: .9, secs: [5, 8], cut: true, lens: .85 },
  high: { side: .45, pitch: .8, dist: 2.7, up: .1, rate: .7, secs: [6, 9] },
  far: { side: .25, pitch: .3, dist: 2.1, up: .25, rate: 1.4, secs: [5, 9] },
  round: { side: 2.2, pitch: .1, dist: 1.05, up: .17, spin: .17, rate: 2, secs: [5, 9] },
  close: { side: 2.5, pitch: .03, dist: .74, up: .21, spin: .07, rate: 2, secs: [4, 6], cut: true, lens: .72 },
  peek: { pitch: .07, dist: 1.2, up: .12, rate: 2.5, secs: [4, 7], den: true },
};
// How often each kind of shot turns up while he is on the move, for each temperament.
export const TASTES = {
  steady: { heel: 5, low: 3, flank: 2, lead: 2, post: 3, high: 1 },
  sly: { low: 5, heel: 2, flank: 3, lead: 2, post: 4, high: 1 },
  quick: { heel: 4, far: 3, low: 3, lead: 2, post: 2 },
  dreamy: { post: 6, lead: 3, flank: 4, low: 3, high: 2, heel: 1 },
};

export class ShowCam {
  constructor(game, taste = 'steady') { this.game = game; this.taste = TASTES[taste] || TASTES.steady; this.ray = new THREE.Raycaster(); this.at = new V3(); this.eye = new V3(); this.aim = new V3(); this.reset(); }
  reset() { this.shot = null; this.name = ''; this.t = 0; this.left = 0; this.kept = null; this.hand = 1; this.fresh = true; this.clear = 9; this.blind = 0; this.off = false; this.last = []; }

  // A shot asked for by the route, held for so many seconds. post: { pos: [x, y, z], at?: [x, y, z], lens }, or a name from SHOTS.
  ask(shot, secs = 4) { this.kept = { shot, secs }; this.left = 0; }

  get rig() { return this.game.rig; }
  body(P, up = .15) { return this.at.copy(P.pos).setY(P.pos.y + up); }

  // Is there nothing between these two points?
  sees(a, b) {
    const L = this.game.level; if (!L.world.lineClear(a, b)) return false;
    const d = this.aim.subVectors(b, a), far = d.length(); if (far < 1e-3 || !L.blockers?.length) return true;
    this.ray.set(a, d.divideScalar(far)); this.ray.far = far - .05; return !this.ray.intersectObjects(L.blockers, false).length;
  }
  // The same, but asking everything in the place, down to the litter bins: only for a camera that is about to be put down.
  open(a, b) {
    const L = this.game.level; if (this.all?.level !== L) { const list = []; L.scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && o.geometry?.attributes.position && ![].concat(o.material).some(m => !m || m.transparent || m.visible === false)) list.push(o); }); this.all = { level: L, list: list.filter(o => { for (let p = o; p; p = p.parent) if (p === this.game.cat.root) return false; return true; }) }; }
    const d = this.aim.subVectors(b, a), far = d.length(); if (far < .3) return true; this.ray.set(a, d.divideScalar(far)); this.ray.far = far - .22; this.ray.near = 0;
    const seen = this.all.list.filter(o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; }); return !this.ray.intersectObjects(seen, false).length;
  }
  // How far back the camera can go from a point in a direction, up to d.
  room(from, dir, d) {
    const L = this.game.level, W = L.world, o = L.camOpts || {};
    if (L.blockers?.length) { this.ray.set(from, dir); this.ray.far = d + .15; const hit = this.ray.intersectObjects(L.blockers, false)[0]; if (hit) d = Math.min(d, hit.distance - .15); }
    const p = this.eye, here = W.inside(from);
    for (let k = .12; k < d; k += .07) { const b = W.inside(p.copy(from).addScaledVector(dir, k)); if (b && b !== here) { d = k - .1; break; } }
    if (o.ceiling && dir.y > 0) d = Math.min(d, (o.ceiling - .2 - from.y) / dir.y);
    return Math.max(.1, d);
  }

  // ---------- choosing ----------
  choose(P) {
    const G = this.game, want = this.kept; this.kept = null; this.t = 0; this.blind = 0;
    if (want) { this.left = want.secs; if (typeof want.shot === 'string') { if (want.shot === 'post' ? this.post(P) : want.shot === 'people' ? this.people(P) : this.use(want.shot, true)) { this.left = want.secs; return; } } else return this.set(want.shot); }
    const still = P.speed < .08 && !P.arc, hunted = G.senses.hunted;
    if (G.level.hiding?.in || G.level.mischief?.inBox) return this.use('peek');
    if (hunted) return this.use('far');
    if (still) return this.use(this.name === 'round' ? 'close' : this.name === 'close' ? 'low' : 'round');
    const list = Object.entries(this.taste).filter(([k]) => !this.last.slice(-2).includes(k)); let n = Math.random() * list.reduce((s, [, w]) => s + w, 0), pick = 'heel';
    for (const [k, w] of list) if ((n -= w) < 0) { pick = k; break; }
    if (pick === 'post' && this.post(P)) return;
    this.use(pick === 'post' ? 'heel' : pick);
  }
  use(name, asked) {
    const S = SHOTS[name]; if (!S) return false; if (!S.den && Math.random() < .5) this.hand = -this.hand;
    this.fresh ||= S.cut || this.shot?.pos || this.name === 'close'; this.name = name; this.shot = S; this.last.push(name); this.left = S.secs[0] + Math.random() * (S.secs[1] - S.secs[0]); this.spun = 0; this.clear = 9; return true;
  }
  set(o) { this.name = 'post'; this.last.push('post'); this.shot = { lens: 1, ...o, pos: new V3(...o.pos), at: o.who ? new V3() : o.at && new V3(...o.at) }; this.fresh = true; }
  // Whoever is nearest, from in front: what they are up to while he waits.
  people(P) {
    const G = this.game, L = G.level, W = L.world, o = L.camOpts || {}, c = new V3(), e = new V3(), found = [];
    for (const h of L.people || L.humans || []) {
      if (!h.root.visible || h.root.parent === null) continue; const r = h.root.position, d = Math.hypot(r.x - P.pos.x, r.z - P.pos.z); if (d > 13 || d < .8) continue; e.set(r.x, h.eye ? h.eye.y - .22 : r.y + 1.3, r.z);
      for (let i = 0; i < 12; i++) {
        const a = h.yaw + (Math.random() - .5) * 1.9, far = 1.5 + Math.random() * 1.5; c.set(r.x + Math.sin(a) * far, r.y + .5 + Math.random() * .9, r.z + Math.cos(a) * far); if (o.ceiling && c.y > o.ceiling - .3 || W.inside(c) || !this.sees(c, e)) continue;
        const s = -d * .12 - (this.lately === h ? 3 : 0) - Math.abs(far - 2.1) * .5 + Math.random() * .5; found.push({ s, c: c.clone(), e: e.clone(), shot: { pos: c.toArray(), who: h, lens: .85, slide: [Math.cos(a) * .05, .01, -Math.sin(a) * .05] } });
      }
    }
    const best = found.sort((a, b) => b.s - a.s).slice(0, 5).find(f => this.open(f.c, f.e))?.shot; if (!best) return false; this.lately = best.who; this.set(best); return true;
  }
  // Somewhere to put the camera down so that he walks through the picture: it can see him now and where he is off to, with some depth behind him.
  post(P) {
    const G = this.game, L = G.level, W = L.world, o = L.camOpts || {}, now = this.body(P).clone(), f = P.forward, go = clamp(P.speed, .3, 1.4) * 2.4, next = now.clone().addScaledVector(f, go), next2 = now.clone().addScaledVector(f, go * .5);
    const found = [], c = new V3(), back = new V3();
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * TAU, r = 1.6 + Math.random() * 4.2, h = [.14, .3, .3, .7, 1.3, 2.4][(Math.random() * 6) | 0];
      c.set(next.x + Math.sin(a) * r, P.pos.y + h, next.z + Math.cos(a) * r); if (o.ceiling && c.y > o.ceiling - .3) continue;
      if (W.inside(c) || L.heights && W.groundAt(c.x, c.z, c.y) < P.pos.y - 2.5 && Math.random() < .5) continue; const d0 = c.distanceTo(now); if (d0 < 1.3 || d0 > 6.5) continue;
      if (!this.sees(c, now) || !this.sees(c, next2) || !this.sees(c, next)) continue;
      back.subVectors(next, c).setY(0).normalize(); let deep = 0; for (; deep < 12; deep += .8) if (W.inside(c.clone().set(next.x + back.x * deep, P.pos.y + .5, next.z + back.z * deep))) break;
      const face = -(back.x * f.x + back.z * f.z), s = deep * .12 + face * .9 + (h < .5 ? .7 : h > 2 ? -.2 : .1) - Math.abs(d0 - 3) * .25 + Math.random() * .7;
      found.push({ s, c: c.clone() });
    }
    const best = found.sort((a, b) => b.s - a.s).slice(0, 4).find(f => this.open(f.c, now) && this.open(f.c, next))?.c; if (!best) return false; this.left = 6 + Math.random() * 4; this.set({ pos: best.toArray(), lens: best.distanceTo(now) > 3.6 ? .62 : .8, drift: (Math.random() - .5) * .05 }); return true;
  }

  // ---------- every frame ----------
  update(dt, P) {
    const G = this.game, R = this.rig, cam = R.cam, S0 = this.shot; this.t += dt; this.left -= dt;
    const hidden = !!(G.level.hiding?.in || G.level.mischief?.inBox), still = P.speed < .08 && !P.arc;
    if (S0 && !this.kept && this.left < 900) {
      if (hidden !== (this.name === 'peek') && this.t > 1.2 && this.name !== 'post') this.left = 0;
      if (!still && (this.name === 'round' || this.name === 'close') && this.t > 1.4) this.left = 0;
      if (still && this.t > 3.5 && !hidden && ['heel', 'low', 'flank', 'lead', 'far', 'high'].includes(this.name) && P.idle > .8) this.left = 0;
      if (G.senses.hunted && this.name !== 'far' && this.t > 1) this.left = 0;
    }
    if (this.kept || !S0 || this.left <= 0) this.choose(P);
    const S = this.shot, tall = cam.aspect < 1 ? 1.18 : 1, body = this.body(P, S.up ?? .15);
    // where he is, a little behind the news
    const lag = this.fresh ? 1 : ease(S.pos ? 5 : 8, dt); if (!this.target) this.target = body.clone(); this.target.x += (body.x - this.target.x) * lag; this.target.z += (body.z - this.target.z) * lag; this.target.y += (body.y - this.target.y) * (this.fresh ? 1 : ease(4.5, dt));
    const sway = G.time;

    if (S.pos) {
      const p = cam.position.copy(S.pos); if (S.slide) p.addScaledVector(this.aim.set(...S.slide), this.t); p.y += Math.sin(sway * .6) * .006; if (S.drift) p.x += S.drift * this.t;
      if (S.who) { const r = S.who.root.position; S.at.set(r.x, S.who.eye ? S.who.eye.y - .2 : r.y + 1.3, r.z); const gone = S.at.distanceTo(p); if (gone > 5 || gone < 1.05) this.left = 0; }
      const high = this.raise ||= new V3(); high.copy(this.target).y += S.at ? 0 : p.distanceTo(this.target) * (cam.aspect < 1 ? .2 : .1); const look = S.at || high; if (this.fresh || !this.gaze) this.gaze = (this.gaze || new V3()).copy(look); else this.gaze.lerp(look, ease(3.2, dt)); cam.lookAt(this.gaze);
      if (!S.at) { const d = p.distanceTo(this.target); this.blind = this.sees(p, this.body(P)) ? 0 : this.blind + dt; if (this.blind > .45 || d > 7.5 || d < .55) this.left = Math.min(this.left, 0); }
      this.lens(S.lens * (S.at ? 1 : clamp(p.distanceTo(this.target) < 2 ? 1.12 : 1, .5, 1.2)), dt);
    } else {
      // straight behind him, as he is going rather than as he is standing
      if (this.fresh || this.heading === undefined) this.heading = P.yaw; else if (P.speed > .15) this.heading += turn(this.heading, P.yaw) * ease(1.7, dt);
      this.spun = (this.spun || 0) + (S.spin || 0) * dt * this.hand;
      const den = S.den ? G.level.hiding?.view?.yaw : null; let want = den ?? this.heading + Math.PI + (S.side || 0) * this.hand + this.spun + Math.sin(sway * .31) * .05;
      if (this.fresh) { this.yaw = want; this.pitch = S.pitch; this.dist = S.dist * tall; }
      this.yaw += turn(this.yaw, want) * ease(S.rate, dt); this.pitch += (S.pitch + Math.sin(sway * .43) * .012 - this.pitch) * ease(1.6, dt); this.dist += (S.dist * tall * (P.arc ? 1.12 : 1) - this.dist) * ease(1.5, dt);
      const dir = (y) => this.v ||= new V3(); const D = dir().set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
      const free = this.room(this.target, D, this.dist);
      this.clear += (free - this.clear) * (this.fresh || free < this.clear ? ease(this.fresh ? 99 : 14, dt) : ease(1.6, dt)); const d = Math.min(this.dist, this.clear);
      // squeezed against something: look for the nearest way round with room
      this.tight = free < Math.min(.62, this.dist * .7) ? (this.tight || 0) + dt : 0; if (this.tight > .35) { this.tight = 0; this.breathe(); }
      const p = cam.position.copy(this.target).addScaledVector(D, d); if (d < .45) p.y += (.45 - d) * 1.3;
      const o = G.level.camOpts || {}; if (o.ceiling) p.y = Math.min(p.y, o.ceiling - .15); p.y = Math.max(p.y, (o.floor ?? 0) + .055);
      // he goes in the lower part of the picture, with the place above him; more so on a tall screen
      this.gaze = (this.gaze || new V3()).copy(this.target); this.gaze.y += d * (cam.aspect < 1 ? .3 : .13) * clamp(1.4 - this.pitch * 2, .2, 1); cam.lookAt(this.gaze); this.lens(S.lens || 1, dt);
      R.yaw = this.yaw; R.pitch = this.pitch;
    }
    this.fresh = false; R.target.copy(this.target);
  }
  // Swing or cut to the side with the most room.
  breathe() {
    const D = new V3(); let best = null, most = 0;
    for (let k = 0; k < 24; k++) { const a = this.yaw + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .27; D.set(Math.sin(a) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(a) * Math.cos(this.pitch)); const r = this.room(this.target, D, this.dist) - Math.abs(turn(this.yaw, a)) * .12; if (r > most) { most = r; best = a; } }
    if (best == null) return; if (most < .7) { if (this.post(this.game.player)) return; }
    const far = Math.abs(turn(this.yaw, best)); this.hand = 1; this.shot = { ...this.shot, side: turn(this.heading + Math.PI + (this.spun || 0), best) }; if (far > 1.1) { this.yaw = best; this.clear = 9; }
  }
  lens(k, dt) {
    const R = this.rig, c = R.cam; if (c.fov !== R.set) R.fov = c.fov; this.k = this.fresh || !this.k ? k : this.k + (k - this.k) * ease(1.5, dt);
    const f = R.fov * this.k; if (Math.abs(f - c.fov) > .01) { c.fov = f; c.updateProjectionMatrix(); } R.set = c.fov;
  }
}
