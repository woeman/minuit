// The two tricks the mimes cheat with: a box that isn't there and a rope that isn't there.
//
// The box: a mime who has noticed Pépin pats out four walls, and a chalk square draws itself on the ground where he is
// heading. Out of it in time, or over it with a jump, and it shuts on nothing. Inside, three sides are solid and the one
// furthest from the mime was never fastened. Meanwhile the mime tiptoes over to collect him.
// The rope: a mime who is losing the chase stops and twirls a lasso, and a ring shows where it will come down. Once it is
// on him he is hauled in, unless he pulls the other way until it snaps, or gets something solid between the two of them.
// Either way it backfires on the mime, which is the head start for having got out of it.
//
// One trick at a time, with a rest after each. Only mimes with a Mime (mime.js) do it. game.tricks.holding: he is caught
// in one, so nobody's meter fills (stealth.js) and this file sets the mime's own meter, as the time that is left.
import { parts } from './body.js';
import * as THREE from 'three';
import { nerve } from './nerve.js';
import { drawing } from './props.js';
import { BOXED, WRONG, FREED, ROPED, SNAPPED, SNAGGED, DODGED, HINTS } from './lines-tricks.js';

const HALF = .6, WALL = .47, TALL = .95;          // the box: where its sides are drawn, where he stops, how high
const DRAW = 1.2, CLOCK = 8.5, LOOSE = .45;       // seconds to put it up, to collect him, and to push the loose side open
const TWIRL = 1.0, LOCK = .7, FLY = .35, HOOP = .44; // the lasso: in the air, when its aim is fixed, on its way, how wide it catches
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const V3 = THREE.Vector3;

export class MimeTricks {
  constructor(game, level) {
    this.game = game; this.level = level; this.act = null; this.rest = 1.2; this.last = null; this.time = 0; this.said = new Map(); this.was = new V3(); this.vel = new V3();
    this.props = new Chalk(level.scene);
  }
  get holding() { return this.act?.phase === 'held'; }
  get hint() {
    const a = this.act; if (!a) return null;
    if (a.phase === 'warn') return HINTS[a.kind];
    if (a.phase === 'held') return a.kind === 'rope' ? HINTS.roped : a.t > 3.5 ? HINTS.boxedLong : HINTS.boxed;
    return null;
  }

  // ---------- every frame, before the meters ----------
  // push: the way the player is asking him to go, { x, z }, or null.
  update(dt, live, push) {
    this.time += dt; this.props.update(dt);
    const g = this.game, P = g.player, a = this.act;
    this.vel.subVectors(P.pos, this.was).divideScalar(Math.max(dt, 1e-3)).setY(0).clampLength(0, 3); this.was.copy(P.pos);
    if (!live || P.locked || this.level.cinematic || g.switching) { if (a) this.drop(); return; }
    if (!a) { if ((this.rest -= dt) <= 0) this._look(); return; }
    a.t += dt;
    const h = a.m.h; if (a.phase !== 'after') { h.faceTo = Math.atan2(P.pos.x - h.root.position.x, P.pos.z - h.root.position.z); h.lookAt = P.pos.clone(); }
    if (a.phase === 'after') { if (a.t > a.secs) this._done(); } else if (a.kind === 'box') this._box(dt, a, h, P, push); else this._rope(dt, a, h, P, push);
  }
  // Is this a moment for one? He has to be looking at Pépin, who has to be on the same bit of floor.
  _look() {
    const g = this.game, P = g.player, L = this.level;
    if ((L.lesson?.ease ?? 1) < 1 || L.truce?.() || P.arc || P.hidden || g.cut) return;
    if (this.level.mimes.some(m => m.hunting && !m.sees)) return;
    for (const m of L.mimes) {
      const h = m.h, d = flat(h.root.position, P.pos);
      if (!m.sees || m.held || h.blind || !h.root.visible || Math.abs(h.root.position.y - P.pos.y) > .2) continue;
      const cross = m.hunting && m.t > .5, wary = m.state === 'curious' && h.meter > .5; if (!cross && !wary) continue;
      // the rope is for a cat who is getting away; otherwise they take turns
      const rope = d > (cross ? 1.7 : 2.4) && d < 5.5, box = d > 1.3 && d < 4.6;
      if (rope && (cross && this.vel.length() > .6 || this.last === 'box' || !box)) return this._start('rope', m);
      if (box && this._start('box', m)) return;
    }
  }
  _start(kind, m) {
    const P = this.game.player, a = { kind, m, phase: 'warn', t: 0, y: P.pos.y };
    if (kind === 'box') {
      a.at = this._ahead(.95); a.out = this._wayOut(a.at, m.h.root.position); if (!a.out) return false;
      m.h.play('boxUp'); this.game.sound('boxUp');
    } else { a.at = this._ahead(.6); m.h.play('lasso'); this.game.sound('twirl'); }
    this.act = a; this.last = kind; m.held = true; m.h.setPath([]); m.h.reach = 0; m.h.scanAmp = 0; m.h.mood = 'gleeful'; m.h.meter = Math.min(m.h.meter, .8);
    this.game.cat.notice?.(m.h.eye, 1);
    return true;
  }
  // Where he will be in a moment if he carries on as he is.
  _ahead(secs) {
    const P = this.game.player.pos, W = this.level.world, to = P.clone().addScaledVector(this.vel, secs);
    for (let k = 1; k > 0; k -= .25) { const q = P.clone().lerp(to, k); if (!W.blocked(q.x, q.z, P.y) && Math.abs(W.groundAt(q.x, q.z, P.y) - P.y) < .02) return q; }
    return P.clone();
  }
  // Which side to leave open: the one furthest from the mime, as long as there is somewhere to go outside it.
  _wayOut(at, from) {
    const W = this.level.world, ax = at.x - from.x, az = at.z - from.z;
    return SIDES.filter(([x, z]) => [.3, .6, .85].every(k => { const X = at.x + x * k, Z = at.z + z * k; return !W.blocked(X, Z, at.y, .13) && Math.abs(W.groundAt(X, Z, at.y) - at.y) < .15; }))
      .sort((p, q) => q[0] * ax + q[1] * az - p[0] * ax - p[1] * az)[0];
  }

  // ---------- the box ----------
  _box(dt, a, h, P, push) {
    const W = this.level.world;
    if (a.phase === 'warn') {
      this.props.box(a.at, a.t / DRAW, TALL);
      if (a.t < DRAW) return;
      if (P.arc || P.hidden || Math.max(Math.abs(P.pos.x - a.at.x), Math.abs(P.pos.z - a.at.z)) > HALF - .1 || Math.abs(P.pos.y - a.y) > .1) return this._missed(a);
      const { x, z } = a.at, y = a.y, o = WALL, t = .12, e = WALL + t;
      a.walls = [[[x + o, x + e], [z - e, z + e]], [[x - e, x - o], [z - e, z + e]], [[x - e, x + e], [z + o, z + e]], [[x - e, x + e], [z - e, z - o]]]
        .map(([X, Z]) => Object.assign(W.add([X[0], y - .1, Z[0]], [X[1], y + 3, Z[1]], 'glass'), { clear: true }));   // clear: the camera sees through it
      a.phase = 'held'; a.t = 0; a.side = SIDES.map(() => 0); a.thuds = 0; a.m.held = 'walk';
      this.game.sound('boxShut'); this.speak(BOXED, true);
      { const p = h.root.position, d = flat(p, a.at), k = Math.max(0, d - 1.15) / d; a.path = a.m.route(p, { x: p.x + (x - p.x) * k, z: p.z + (z - p.z) * k }); }
      return;
    }
    // he settles off the glass, if it came down close to him
    const m = WALL - .1, px = clamp(P.pos.x, a.at.x - m, a.at.x + m), pz = clamp(P.pos.z, a.at.z - m, a.at.z + m), k = Math.min(1, dt * 12);
    P.pos.x += (px - P.pos.x) * k; P.pos.z += (pz - P.pos.z) * k;
    if (a.path && a.t > .9) { h.walk = .55; h.setPath(a.path); a.path = null; }
    this.clock = CLOCK * nerve.now.slack; h.meter = .5 + .47 * Math.min(1, a.t / this.clock);
    // how far in front of his middle he touches things on the side x, z: his nose, his paws or his back end (body.js)
    const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), own = parts(P.cat.pose), touch = (x, z) => Math.max(.09, ...own.map(q => (fx * x + fz * z) * q.z + q.r));
    SIDES.forEach(([x, z], i) => {
      const at = (P.pos.x - a.at.x) * x + (P.pos.z - a.at.z) * z, on = push && at + touch(x, z) > WALL - .06 && push.x * x + push.z * z > .55;
      if (!on) { a.side[i] = Math.max(0, a.side[i] - dt * 2); return; }
      const was = a.side[i]; a.side[i] += dt;
      const loose = x === a.out[0] && z === a.out[1];
      if (was < .1 && a.side[i] >= .1) {
        this.props.print(a.at, x, z, P.pos, a.y); this.game.sound(loose ? 'boxLoose' : 'boxThud');
        if (!loose) { this.props.shake = .25; if (a.thuds++ === 0) this.speak(WRONG); }
      }
      if (loose) a.open = a.side[i] / LOOSE;
    });
    this.props.ajar(a.out, clamp((a.open || 0) * .25, 0, .25));
    if (a.open >= 1) return this._freed(a, h);
    if (a.t > this.clock && flat(h.root.position, P.pos) < 1.9 || a.t > this.clock + 4) this._collect(a, h, h.id + 'Box');
  }
  _freed(a, h) {
    this._unwall(a); this.game.sound('creak'); this.speak(FREED, true);
    this.props.ajar(a.out, 1, true);
    // and the box he never finished turns out to be round him
    const p = h.root.position.clone(); h.setPath([]); h.moves.length = 0; h.play('glassBox'); h.mood = 'shocked'; h.lookAt = null; h.faceTo = h.yaw;
    this.props.trap(p, 1.98); this._after(a, 5.6);
  }

  // ---------- the rope ----------
  _rope(dt, a, h, P, push) {
    const hand = this._hand(h);
    if (a.phase === 'warn') {
      if (a.t < LOCK) a.at.lerp(this._ahead(TWIRL + FLY - a.t), Math.min(1, dt * 10));
      const fly = (a.t - TWIRL) / FLY; if (fly >= 0 && !a.thrown) { a.thrown = true; this.game.sound('swish'); }
      this.props.aim(a.at, a.t / LOCK, a.t >= LOCK);
      this.props.twirl(hand, a.at, fly, this.time);
      if (fly < 1) return;
      if (P.arc || P.hidden || flat(P.pos, a.at) > HOOP || Math.abs(P.pos.y - a.y) > .25) return this._missed(a);
      a.phase = 'held'; a.t = 0; a.strain = 0; a.long = flat(h.root.position, P.pos); a.snag = 0; h.moves.length = 0; h.play('rope');
      this.game.sound('taut'); this.speak(ROPED, true); return;
    }
    const from = h.root.position, d = flat(from, P.pos), ux = (P.pos.x - from.x) / d, uz = (P.pos.z - from.z) / d;
    const away = push ? push.x * ux + push.z * uz : 0, pulling = away > .35;
    // hand over hand, so it comes in tugs
    const tug = (a.t % 1.1) < .5, rate = (tug ? 1.25 : .12) * (pulling ? .45 : 1) / nerve.now.slack; if (a.tug !== tug) { a.tug = tug; if (tug) this.game.sound('haul'); }
    a.long -= rate * dt;
    if (d > a.long) { const s = Math.min(d - a.long, .12); P.slide(-ux * s, -uz * s, this.level.world); }
    if (P.dashing && !a.dashed) a.strain += .3; a.dashed = P.dashing;
    a.long = Math.max(a.long, flat(from, P.pos) - .25);   // wedged behind something: it can only stretch so far
    a.strain = Math.max(0, a.strain + dt * (pulling ? (P.sprinting ? .8 : .45) : -.15));
    a.snag = this.level.world.lineClear(h.eye, P.pos.clone().setY(P.pos.y + .25)) ? 0 : a.snag + dt;
    h.meter = clamp(.97 - (flat(from, P.pos) - .8) * .16, .5, .97);
    this.props.rope(hand, P.pos, a.strain, this.time);
    if (a.strain >= 1 || a.snag > .3) {
      const s = a.strain >= 1; this.game.sound('snap'); this.speak(s ? SNAPPED : SNAGGED, true); this.props.snap();
      h.moves.length = 0; h.play('topple'); h.mood = 'shocked'; h.lookAt = null;
      const x = from.x - ux * .35, z = from.z - uz * .35; if (a.m.free(x, z)) { a.m.held = 'walk'; h.setPath([{ x, z }]); h.walk = .9; }
      return this._after(a, 3.4);
    }
    if (flat(from, P.pos) < .85 && a.t > .6) this._collect(a, h, h.id + 'Rope');
  }
  _hand(h) { const b = h.B?.handR; return b ? b.getWorldPosition(new V3()) : h.root.position.clone().add(new V3(Math.sin(h.yaw) * .35, 1.25, Math.cos(h.yaw) * .35)); }

  // ---------- how it ends ----------
  _missed(a) {
    const h = a.m.h; this.props.clear(); this.speak(DODGED); h.moves.length = 0; h.play('shrug'); h.mood = 'puzzled'; this._after(a, 1.5);
  }
  // He sees nothing for a while: he has troubles of his own.
  _after(a, secs) { const h = a.m.h; a.phase = 'after'; a.t = 0; a.secs = secs; a.blind = h.blind; h.blind = true; h.meter = .2; h.reach = 0; }
  _done() {
    const { m, blind } = this.act; m.h.blind = blind; m.h.mood = null; m.h.lookAt = null; m.held = false; m.go('sulk'); m.h.setPath([]);
    this.act = null; this.rest = nerve.now.rest; this.props.clear();
  }
  _collect(a, h, line) { const own = h.lines; h.lines = [line]; this.drop(); this.game.caught(h); h.lines = own; }
  _unwall(a) { if (a.walls) { const W = this.level.world; W.boxes = W.boxes.filter(b => !a.walls.includes(b)); a.walls = null; } }
  // Let everybody go, at once: a scene has started, or he has been caught.
  drop() {
    const a = this.act; if (!a) return; this._unwall(a); this.act = null; this.rest = nerve.now.rest; this.props.clear();
    a.m.held = false; if (a.phase === 'after') a.m.h.blind = a.blind; a.m.h.mood = null; a.m.h.setPath([]); a.m.go('search');
  }

  speak(list, now) {
    const g = this.game, n = this.said.get(list) ?? -99; if (this.time - n < (now ? 6 : 14)) return;
    this.said.set(list, this.time); g.say({ who: 'pepin', en: g.retort(list, true)[0] }, now ? { now } : { quiet: true });
  }

  // Watch-me-play: out of it the way anybody would, after a moment to be indignant. On the walk that is meant to end in
  // a photo (a level with an autopilotRetry), he stays put and gets one.
  steer(ctrl) {
    const a = this.act, g = this.game, L = this.level, P = g.player.pos; ctrl.world = null;
    if (L.autopilotRetry && g.autopilot?.steps === L.autopilot || a.t < .9) return ctrl;
    if (a.kind === 'rope') { const p = a.m.h.root.position, d = flat(P, p) || 1; ctrl.world = { x: (P.x - p.x) / d, z: (P.z - p.z) / d }; return ctrl; }
    const wrong = a.t < 2.1 ? SIDES.find(([x, z]) => x * a.out[0] + z * a.out[1] === 0) : a.out; ctrl.world = { x: wrong[0], z: wrong[1] };
    return ctrl;
  }
}

// ---------- what little there is to see ----------
// Chalk lines for the box, a dashed line for the rope. All made with the level, so nothing has to be got ready in the middle of a chase.
const DASHES = 34, LOOP = 18;
class Chalk {
  constructor(scene) {
    const G = this.g = new THREE.Group(); G.userData.dynamic = true; scene.add(G);
    const mat = (color, opacity, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false, ...o });
    const many = (geo, m, n) => { const q = new THREE.InstancedMesh(geo, m, n); q.frustumCulled = false; q.visible = false; q.userData.dynamic = true; G.add(q); return q; };
    this.edges = many(new THREE.BoxGeometry(1, 1, 1), mat('#f4f6ff', .9), 12);
    this.dash = many(new THREE.BoxGeometry(1, 1, 1), mat('#f4f6ff', .85), DASHES); this.loop = many(new THREE.BoxGeometry(1, 1, 1), mat('#f4f6ff', .95), LOOP);
    const glint = drawing('mime-glass', 256, 256, (c) => {
      c.clearRect(0, 0, 256, 256); c.lineCap = 'round';
      for (const [x, y, l, w, a] of [[60, 150, 90, 12, .8], [84, 160, 70, 5, .6], [170, 230, 60, 8, .5], [40, 80, 34, 4, .5]]) { const q = c.createLinearGradient(x, y, x + l * .7, y - l); q.addColorStop(0, '#fff0'); q.addColorStop(.5, '#fff'); q.addColorStop(1, '#fff0'); c.strokeStyle = q; c.globalAlpha = a; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l * .7, y - l); c.stroke(); }
      c.globalAlpha = 1;
    });
    const paw = drawing('mime-paw', 128, 128, (c) => {
      c.clearRect(0, 0, 128, 128); c.fillStyle = '#fff'; const dot = (x, y, r, s = 1) => { c.beginPath(); c.ellipse(x, y, r, r * s, 0, 0, 7); c.fill(); };
      dot(64, 82, 25, .82); dot(28, 52, 11, 1.3); dot(52, 32, 11, 1.35); dot(78, 32, 11, 1.35); dot(101, 52, 11, 1.3);
    });
    this.panes = SIDES.map(([x, z]) => {
      const hinge = new THREE.Group(); hinge.userData.dynamic = true; G.add(hinge); hinge.visible = false;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat('#dfe9ff', .3, { map: glint, side: THREE.DoubleSide })); m.userData.dynamic = true; hinge.add(m); return { hinge, m, x, z };
    });
    this.paws = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.11, .11), mat('#ffffff', 0, { map: paw, side: THREE.DoubleSide })); m.visible = false; m.userData.dynamic = true; G.add(m); return m; });
    this.spot = new THREE.Mesh(new THREE.RingGeometry(HOOP - .035, HOOP, 40, 1).rotateX(-Math.PI / 2), mat('#ffffff', 0)); this.spot.visible = false; this.spot.userData.dynamic = true; G.add(this.spot);
    this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ'; this.white = new THREE.Color('#f4f6ff'); this.red = new THREE.Color('#ff5a3c'); this.n = 0; this.shake = 0; this.fade = 0; this.dim = 0;
  }
  // One stroke from a to b, thick wide.
  _stroke(mesh, i, a, b, thick) {
    const o = this.o, d = a.distanceTo(b); o.position.copy(a).lerp(b, .5); if (d > 1e-5) o.lookAt(b.x, b.y, b.z); o.scale.set(thick, thick, Math.max(d, 1e-4)); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.instanceMatrix.needsUpdate = true;
  }
  // The box, drawn as far as k: round the bottom first, then up, then round the top.
  box(at, k, tall, half = HALF) {
    this.at = at.clone(); this.tall = tall; this.half = half; this.k = k = clamp(k, 0, 1); this.edges.visible = true; this.edges.material.opacity = .9; this.fade = 0; this.dim = k < 1 ? 0 : 1;
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [at.x + x * half, at.z + z * half]), y0 = at.y + .012, y1 = at.y + tall;
    const line = (i, a, b, t) => this._stroke(this.edges, i, a, a.clone().lerp(b, ease(t)), t > 0 ? .009 : 0);
    for (let i = 0; i < 4; i++) {
      const p = c[i], q = c[(i + 1) % 4];
      line(i, new V3(p[0], y0, p[1]), new V3(q[0], y0, q[1]), k * 8 - i * .8);
      line(4 + i, new V3(p[0], y0, p[1]), new V3(p[0], y1, p[1]), k * 4 - 2.2);
      line(8 + i, new V3(p[0], y1, p[1]), new V3(q[0], y1, q[1]), k * 4 - 3);
    }
    for (const { hinge, m, x, z } of this.panes) {
      hinge.visible = k > .6; hinge.rotation.y = Math.atan2(x, z); hinge.position.set(at.x + x * half - z * half, at.y, at.z + z * half + x * half);   // hung by one edge
      m.scale.set(half * 2, tall, 1); m.position.set(half, tall / 2, 0); m.material.opacity = .32 * clamp((k - .6) * 2.5, 0, 1);
    }
  }
  // The loose side, k of the way open. go: it swings the whole way by itself.
  ajar([x, z], k, go) { const p = this.panes.find(p => p.x === x && p.z === z); this.door = go ? { p, k: .25 } : null; p.hinge.rotation.y = Math.atan2(x, z) - k * (go ? 0 : 1) * 1.7; if (go) this.fade = 1; }
  // Paws on a side of the box.
  print(at, x, z, pos, y) {
    for (const s of [-1, 1]) {
      const m = this.paws[this.n++ % this.paws.length], w = clamp((pos.x - at.x) * Math.abs(z) + (pos.z - at.z) * Math.abs(x), -.45, .45) + s * .06;
      m.position.set(at.x + x * (HALF - .01) + (z ? w : 0), y + .2 + Math.random() * .05, at.z + z * (HALF - .01) + (x ? w : 0)); m.rotation.set(0, Math.atan2(x, z), 0); m.visible = true; m.material.opacity = .85;
    }
  }
  // The same box, drawn again round the mime.
  trap(p, tall) { this.next = { p, tall, t: -.7 }; }
  aim(at, k, set) { const s = this.spot; s.visible = true; s.position.set(at.x, at.y + .015, at.z); s.scale.setScalar(1.7 - .7 * ease(k)); s.material.opacity = .35 + .55 * ease(k); s.material.color.copy(set ? this.red : this.white); }
  _hoop(at, r, tilt, spin) {
    this.loop.visible = true; const a = new V3(), b = new V3(), P = (t, v) => v.set(at.x + Math.cos(t) * r, at.y + Math.sin(t + spin * .3) * tilt * r, at.z + Math.sin(t) * r);
    for (let i = 0; i < LOOP; i++) { const t = spin + i / LOOP * 6.283; this._stroke(this.loop, i, P(t, a), P(t + .23, b), .014); }
  }
  _line(from, to, sag, taut, time) {
    this.dash.visible = true; const a = new V3(), b = new V3(), n = DASHES, wob = .03 * taut;
    const at = (t, v) => { v.copy(from).lerp(to, t); v.y -= Math.sin(t * Math.PI) * sag; v.y += Math.sin(t * 25 + time * 60) * wob * Math.sin(t * Math.PI); return v; };
    for (let i = 0; i < n; i++) this._stroke(this.dash, i, at(i / n, a), at((i + .58) / n, b), .013);
    this.ends = [from.clone(), to.clone()];
  }
  twirl(hand, at, fly, time) {
    if (fly < 0) { const c = hand.clone(); c.y += .28; this._hoop(c, .34, .25, time * 13); this._line(hand, c, 0, 0, time); return; }
    const k = clamp(fly, 0, 1), c = hand.clone().lerp(at.clone().setY(at.y + .03), k); c.y += Math.sin(k * Math.PI) * .5; this._hoop(c, .34 + .1 * k, .25 * (1 - k), time * 13); this._line(hand, c, .1, 0, time);
  }
  rope(hand, cat, strain, time) {
    this.spot.visible = false; const n = cat.clone(); n.y += .19; this._hoop(n, .19, .12, 0); this._line(hand, n, .12 * (1 - strain), strain, time);
    this.dash.material.color.copy(this.white).lerp(this.red, clamp(strain, 0, 1)); this.loop.material.color.copy(this.dash.material.color);
  }
  snap() { this.loop.visible = false; this.fall = { t: 0, a: this.ends[0], b: this.ends[1] }; }
  clear() {
    for (const m of [this.edges, this.dash, this.loop, this.spot, ...this.paws]) m.visible = false; for (const p of this.panes) p.hinge.visible = false;
    this.door = this.next = this.fall = null; this.fade = 0; this.dim = 0; this.shake = 0; this.g.position.set(0, 0, 0); this.dash.material.color.copy(this.white); this.loop.material.color.copy(this.white);
  }
  update(dt) {
    for (const m of this.paws) if (m.visible) { m.material.opacity -= dt * .28; if (m.material.opacity <= 0) m.visible = false; }
    // once it is up it is hardly there, except where he walks into it
    if (this.dim && !this.fade && !this.next?.on) { const w = this.shake > 0 ? .95 : .42; this.edges.material.opacity += (w - this.edges.material.opacity) * Math.min(1, dt * (this.shake > 0 ? 20 : 1.6)); }
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt); this.g.position.x = Math.sin(this.shake * 90) * .012 * this.shake * 4; } else this.g.position.x = 0;
    if (this.door) { const d = this.door; d.k = Math.min(1, d.k + dt * 2.2); d.p.hinge.rotation.y = Math.atan2(d.p.x, d.p.z) - ease(d.k) * 1.7; }
    if (this.fade > 0 && !this.next?.on) { this.fade = Math.max(0, this.fade - dt * 1.5); this.edges.material.opacity = .6 * this.fade; for (const p of this.panes) p.m.material.opacity = .32 * this.fade; if (!this.fade) { this.edges.visible = false; for (const p of this.panes) p.hinge.visible = false; } }
    if (this.next) { const n = this.next; n.t += dt; if (n.t > 0) { n.on = true; this.door = null; this.box(n.p, n.t / .7, n.tall, .5); } }
    if (this.fall) { const f = this.fall; f.t += dt; const k = Math.min(1, f.t / .35), y = Math.min(f.a.y, f.b.y) - .16, d = v => { const q = v.clone(); q.y += (y - v.y) * k * k; return q; }; this._line(d(f.a), d(f.b), 0, (1 - k) * 4, f.t); this.dash.material.opacity = .85 * clamp(1.6 - f.t, 0, 1); if (f.t > 1.6) { this.dash.visible = false; this.fall = null; this.dash.material.opacity = .85; } }
  }
}
