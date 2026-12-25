// The duel: Pépin against Marcel, on the pavement in front of the café. Nobody is hurt, except in their feelings.
// Marcel has dignity and Pépin has patience, and whoever runs out first has lost. It goes in rounds, and each one
// costs Marcel something he is proud of: his beret, his baguette, his army (war.js), then his terrace. A rematch somewhere else has fewer.
//   slap: E. walk, jump (Space) or dash (Q) out of the way. moan (M): the only cure for a speech.
// Marcel can only be slapped when he has missed, or while he is talking. marcel.js starts this and takes over afterwards.
import * as THREE from 'three';
import { POSES } from '../cat.js';
import { Jump } from '../jump.js';
import { croissant, drawing } from '../props.js';
import { lathe } from '../shapes.js';
import { plain } from '../assets.js';
import { War } from './war.js';
import { nerve } from '../nerve.js';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), aim = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

export const PATIENCE = 6;                        // what Pépin can put up with
// The kinds of round: what each takes to win, its card, and the moves Marcel makes in it.
export const ROUNDS = {
  slap: { dignity: 4, card: 'La gifle', moves: ['slap', 'flurry', 'pounce', 'speech'] },
  loaf: { dignity: 5, card: 'La baguette', moves: ['spin', 'lunge', 'flurry', 'speech'] },
  war: { dignity: 8, card: 'La guerre' },              // see war.js
  table: { dignity: 3, card: 'La terrasse' },
};
const NTH = ['one', 'two', 'three', 'four'], BRISK = new Set(['slap', 'flurry', 'pounce', 'spin', 'lunge', 'fling']);
const REACH = .74, GAP = .37;                     // how far a slap carries, and how near they can stand
const DODGE = 'Q';                              // the key for a dash (js/input.js)
const COMBO = 3;                                  // slaps he can land before Marcel gets away

// ---------- poses. The names are Marcel's own ----------
const pose = (from, o) => ({ ...POSES[from], ...o });
const UP = { hipY: .1, hipZ: -.07, shY: .262, shZ: .045, headY: .372, headZ: .085, bl: [.05, .012, .01], br: [-.05, .012, .01], hock: [.012, -.074], tailWrap: 0, tailUp: .5, tailCurl: .3 };   // back on his haunches, front paws free
const POSE = {
  garde: pose('statue', { ...UP, shY: .235, headY: .352, headP: -.2, fl: [.03, .02, .1], fr: [-.03, .205, .215], tailUp: 1.1, tailCurl: .42, ears: .1, eyes: .75, grump: .5, sway: .12 }),
  wind: pose('statue', { ...UP, headP: .1, fl: [.035, .15, .1], fr: [-.1, .31, .06], ears: .8, jaw: .5, grump: .9, tailUp: 1.2 }),
  ready: pose('stand', { hipY: .185, shY: .165, shZ: .115, arch: .03, headY: .235, headZ: .2, headP: .02, fl: [.036, .02, .15], fr: [-.036, .02, .11], bl: [.042, .012, -.09], br: [-.042, .012, -.13], ears: .85, grump: 1, tailUp: .75, tailCurl: .16, sway: .45, elbow: .3 }),
  slapR: pose('stand', { hipY: .165, shY: .195, shZ: .14, headY: .275, headZ: .215, headP: .12, fl: [.03, .02, .13], fr: [.02, .16, .29], ears: .9, jaw: .35, grump: 1, tailUp: .8 }),
  slapL: pose('stand', { hipY: .165, shY: .195, shZ: .14, headY: .275, headZ: .215, headP: .12, fr: [-.03, .02, .13], fl: [-.02, .16, .29], ears: .9, jaw: .35, grump: 1, tailUp: .8 }),
  over: pose('stand', { hipY: .19, shY: .115, shZ: .16, headY: .15, headZ: .255, headP: .35, fl: [.05, .02, .2], fr: [.06, .02, .21], ears: .7, eyes: 1, grump: .1, tailUp: 1.3, sway: .4 }),
  parry: pose('statue', { ...UP, shY: .235, headY: .352, headP: -.3, headYaw: .55, fl: [.03, .02, .09], fr: [-.01, .27, .17], eyes: .35, grump: .6 }),
  leap: pose('stand', { hipY: .2, shY: .23, shZ: .15, headY: .285, headZ: .235, headP: -.1, fl: [.045, .17, .3], fr: [-.045, .17, .3], bl: [.045, .13, -.27], br: [-.045, .13, -.27], hock: [.03, -.06], ears: .7, jaw: .6, tailUp: .35 }),
  flop: pose('side', { jaw: .3, eyes: 1, grump: 0, ears: .5, fl: [.05, .0, .2], fr: [-.02, -.01, .16], headY: .09, headRoll: -1.1, sway: .3 }),
  back: pose('roll', { eyes: 1, grump: 0, jaw: .5, ears: .4 }),
  reelA: pose('stand', { hipY: .165, shY: .2, shZ: .06, headY: .3, headZ: .1, headP: -.4, headYaw: .75, headRoll: .35, ears: 1, eyes: 1, grump: 0, jaw: .4, tailUp: -.2, sway: .4 }),
  reelB: pose('stand', { hipY: .165, shY: .2, shZ: .06, headY: .3, headZ: .1, headP: -.4, headYaw: -.75, headRoll: -.35, ears: 1, eyes: 1, grump: 0, jaw: .4, tailUp: -.2, sway: .4 }),
  coil: pose('hunt', { hipY: .125, shY: .1, headY: .17, headZ: .2, wiggle: .3, ears: .8, grump: .9 }),
  speech: pose('statue', { ...UP, shY: .25, headY: .37, headP: -.5, fl: [.03, .02, .09], fr: [-.13, .27, .12], jaw: .55, eyes: .3, grump: .3, tailUp: .9, sway: .3 }),
  bow: pose('stretch', { headP: .25, jaw: 0, eyes: .3, tailUp: 1.2 }),
  fling: pose('stand', { hipY: .17, shY: .2, shZ: .13, headY: .29, headZ: .2, headP: .25, fr: [-.02, .1, .29], ears: .7, jaw: .5, grump: .9, tailUp: 1.2 }),
  flingUp: pose('stand', { hipY: .15, shY: .24, shZ: .07, headY: .34, headZ: .13, fr: [-.09, .27, .15], ears: .4, grump: .8, tailUp: 1.2 }),
  search: pose('stand', { hipY: .2, shY: .15, headY: .16, headZ: .24, headP: .5, ears: -.1, eyes: 1, grump: 0, tailUp: 1.3 }),
};
function put(cat, name, rate = 14) { const p = POSE[name]; if (cat.target !== p) cat.poseTime = 0; cat.target = p; cat.poseName = 'mischief'; cat.poseRate = rate; }   // 'mischief': the pose places its own paws

// ---------- bits of fur in the air ----------
class Fluff {
  constructor(scene, floor = 0, n = 44) {
    this.floor = floor + .01; this.n = n; this.i = 0; this.left = 0; this.p = new Float32Array(n * 3).fill(-99); this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.turn = new Float32Array(n); this.c = new Float32Array(n * 3);
    const g = this.g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['life', this.life, 1], ['turn', this.turn, 1], ['tint', this.c, 3]]) g.setAttribute(k, new THREE.BufferAttribute(a, s));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'attribute float life; attribute float turn; attribute vec3 tint; varying float a; varying float r; varying vec3 c; void main(){ a = life; r = turn; c = tint; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = clamp(24. / max(.2, -p.z), 2., 50.); }',
      // a few curved hairs, caught together
      fragmentShader: 'varying float a; varying float r; varying vec3 c; void main(){ vec2 q = (gl_PointCoord - .5) * 2.; float s = sin(r), k = cos(r); q = vec2(q.x * k - q.y * s, q.x * s + q.y * k); float o = 0.; for (int i = 0; i < 6; i++) { float f = float(i) - 2.5, e = sin(f * 7. + r); float y = q.y - f * .07 * (1. + q.x * e) - (.5 * e) * q.x * q.x; o += .6 * smoothstep(.07, .0, abs(y)) * smoothstep(.9, .1, abs(q.x + e * .3)); } gl_FragColor = vec4(c, min(1., o) * a * .85); }',
    }));
    this.points.frustumCulled = false; this.points.visible = false; this.points.userData.dynamic = true; scene.add(this.points);
  }
  burst(at, y, color, n = 8, from) {
    const c = new THREE.Color(color);
    for (let k = 0; k < n; k++) {
      const i = this.i = (this.i + 1) % this.n, a = Math.random() * TAU, s = .25 + Math.random() * .7, away = from ? aim(from, at) : 0;
      this.p.set([at.x + Math.cos(a) * .05, y + Math.random() * .08, at.z + Math.sin(a) * .05], i * 3);
      this.v.set([Math.cos(a) * s + (from ? Math.sin(away) * .7 : 0), .5 + Math.random() * .9, Math.sin(a) * s + (from ? Math.cos(away) * .7 : 0)], i * 3);
      this.life[i] = 1; this.turn[i] = a * 3; this.c.set([c.r, c.g, c.b], i * 3);
    }
    this.left = 2.6; this.g.attributes.tint.needsUpdate = true;
  }
  update(dt) {
    this.left -= dt; this.points.visible = this.left > 0; if (this.left <= 0) return; const drag = Math.exp(-3.2 * dt);
    for (let i = 0; i < this.n; i++) if (this.life[i] > 0) {
      this.life[i] = Math.max(0, this.life[i] - dt / 2.4); this.turn[i] += dt * (i % 2 ? 1.6 : -1.3);
      for (let c = 0; c < 3; c++) this.v[i * 3 + c] *= drag; this.v[i * 3 + 1] -= dt * 1.1;                  // it drifts down
      for (let c = 0; c < 3; c++) this.p[i * 3 + c] += this.v[i * 3 + c] * dt; this.p[i * 3 + 1] = Math.max(this.floor, this.p[i * 3 + 1]);
    }
    for (const k of ['position', 'life', 'turn']) this.g.attributes[k].needsUpdate = true;
  }
}

// Half a baguette, its broken end at the middle. Two of them make a sword.
function halfLoaf(side) {
  const g = new THREE.Group(), L = .2;
  const crust = drawing('baguette-duel', 64, 256, (c) => { c.fillStyle = '#b87a35'; c.fillRect(0, 0, 64, 256); for (let i = 0; i < 5; i++) { c.save(); c.translate(32, 26 + i * 52); c.rotate(.6); c.fillStyle = '#e6c78e'; c.beginPath(); c.ellipse(0, 0, 8, 30, 0, 0, 7); c.fill(); c.restore(); } for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${i % 2 ? '90,45,12' : '240,210,150'},.13)`; c.fillRect((i * 37) % 64, (i * 91) % 256, 3, 3); } });
  const loaf = lathe([[.0205, 0], [.021, .03], [.0205, .1], [.0165, .165], [.008, .194], [0, L]], plain('#ffffff', { map: crust, roughness: .75 }), 0, 0, 0, g, 16);
  const crumb = lathe([[0, .004], [.012, .002], [.0204, 0]], plain('#eadfc2', { roughness: .95 }), 0, 0, 0, g, 16); crumb.material.side = THREE.DoubleSide;
  loaf.scale.z = crumb.scale.z = .82; g.rotation.z = -side * Math.PI / 2; const o = new THREE.Group(); o.add(g); return o;
}

// How quick Marcel is, by how hard the player wants it.
const BRISKNESS = { relaxed: .8, normal: 1, yorkshire: 1.15 };

// The mark over Marcel's head. Red and an exclamation mark: get out of the way. Gold and a paw: slap him.
class Cues {
  constructor(scene) {
    const pic = (id, draw) => new THREE.SpriteMaterial({ map: drawing('cue-' + id, 128, 128, draw), transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
    const disc = (c, col) => { c.clearRect(0, 0, 128, 128); c.fillStyle = col; c.beginPath(); c.arc(64, 64, 44, 0, 7); c.fill(); };
    const all = { mind: pic('mind', (c) => { disc(c, '#d8402f'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(55, 34); c.lineTo(73, 34); c.lineTo(69, 74); c.lineTo(59, 74); c.fill(); c.beginPath(); c.arc(64, 87, 7.5, 0, 7); c.fill(); }),
      open: pic('open', (c) => { disc(c, '#f0c65a'); c.fillStyle = '#2a1c08'; for (const [x, y, a, b] of [[64, 78, 17, 14], [43, 62, 7, 9], [56, 47, 7, 10], [72, 47, 7, 10], [85, 62, 7, 9]]) { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); } }),
      ring: pic('ring', (c) => { c.clearRect(0, 0, 128, 128); c.strokeStyle = '#ff7a66'; c.lineWidth = 7; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.stroke(); }) };
    for (const k in all) { const s = this[k] = new THREE.Sprite(all[k]); s.renderOrder = 9; s.visible = false; s.userData.dynamic = true; scene.add(s); } this.t = 0;
  }
  show(kind, p, y = 0, k = 0, dt = 0) {
    this.t = kind === this.kind ? this.t + dt : 0; this.kind = kind; const pop = .1 * Math.min(1, this.t * 9 + .3) * (1 + (kind === 'open' ? .1 * Math.sin(this.t * 9) : 0));
    for (const n of ['mind', 'open']) { const s = this[n]; s.visible = n === kind; if (s.visible) { s.position.set(p.x, p.y + y, p.z); s.scale.setScalar(pop); } }
    const r = this.ring; r.visible = kind === 'mind'; if (r.visible) { r.position.copy(this.mind.position); r.scale.setScalar(.09 + .16 * (1 - k)); }
  }
}

export class Duel {
  // ring: [x0, z0, x1, z1] the pavement they fight on, and y its height. table: { g, x, z, y } the one he makes his last stand on.
  // lift: how much to lighten Pépin's fur, for a shady place. plan: the kinds of round, in order. view: which side we watch from, -1 for smaller z or 1 for larger. The table is on the other.
  constructor(marcel, { ring, table = null, y = 0, view = -1, plan = ['slap', 'loaf', 'war', 'table'], title = 'Pépin against Marcel', lift = .035, haze = '#b9a894' }) {
    this.marcel = marcel; this.game = marcel.game; this.level = marcel.level; this.cat = marcel.cat; this.ring = ring; this.table = table; this.y = y; this.view = view; this.plan = plan; this.title = title; this.shade = lift; this.haze = haze;   // haze: the colour of the dust
    this.war = plan.includes('war') ? new War(this) : null; this.hats = [];
    const S = this.level.scene; this.on = false; this.round = 0; this.told = {}; this.bits = []; this.fluff = new Fluff(S, y);
    const loose = (o) => { o.userData.dynamic = o.userData.mover = true; S.add(o); return o; };
    this.sword = loose(new THREE.Group()); this.halves = [1, -1].map(s => { const h = halfLoaf(s); this.sword.add(h); return h; }); this.sword.visible = false;
    this.bake = () => { const c = loose(croissant(36, 10)); c.scale.setScalar(1.25); return c; }; this.ammo = table ? [0, 1, 2].map(this.bake) : []; this._restock();
    const blob = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.renderOrder = 2; this.blob = loose(blob); blob.visible = false;
    this.tilt = 0; this.wob = 0; this.losses = 0; this.learnt = {}; this.cues = new Cues(S);
  }
  get kind() { return this.plan[this.round]; }
  get up() { return this.kind === 'table'; }                     // Marcel is out of reach, and it is the table that gets slapped
  pose(cat, name, rate) { put(cat, name, rate); }
  get mark0() { if (this.kind === 'war') return this.war.target(this.game.player.pos)?.p || this.p; return this.up ? V(this.table.x, 0, this.table.z) : this.p; }
  // What hangs over Marcel's head: red while something is coming, gold while he can be slapped. The ring closes on the moment it lands.
  _cue(dt) {
    const m = this.m, t = this.mt; let kind = null, k = 0;
    if (this.on && this.phase === 'fight' && !this.game.watch) {
      if (this.kind === 'war') return this.war.cue(this.cues, dt);
      if (this.up) { if (this.wob < .35 && !this.blob.visible) kind = 'open'; }
      else if (this.open) kind = 'open';
      else { const at = { slap: this.set && .78, flurry: .85, pounce: 1.3, spin: 1.0, lunge: 1.0 }[m]; if (at && t < at) { kind = 'mind'; k = t / at; } }
    }
    this.cues.show(kind, this.p, this.up ? .52 : m === 'missed' && this.as === 'flop' ? .3 : .52, k, dt);
  }
  // How many croissants he is wearing: one for each time he has lost.
  wear(n) { while (this.hats.length > n) this.hats.pop().removeFromParent(); while (this.hats.length < n) this._don(this.bake()); }
  _don(o) { const i = this.hats.length; this.bits = this.bits.filter(b => b.o !== o); this.cat.model.bones.head.add(o); o.position.set(i % 2 ? .006 : 0, .05 + i * .027, .012 - i * .003); o.rotation.set(-.1, .1 + i * 2.1, i % 2 ? -.12 : .05); o.scale.setScalar(1.05); this.hats.push(o); }
  _restock() { this.ammo.forEach((c, i) => { c.position.copy(this._plate(i)); c.rotation.set(0, i * 1.7, 0); }); this.left = 3; }
  _plate(i) { const T = this.table; return V(T.x - .13 + i * .13, T.y + .004, T.z + this.view * (.2 - Math.abs(i - 1) * .05)); }

  // ---------- talking ----------
  // over: he interrupts whatever is being said. Otherwise only if it is quiet.
  say(key, over = false, back = false) { const G = this.game; if (over) { G.lineQ = []; G.lineT = 0; } else if (G.talking) return; G.say(key, { plain: !back }); }
  turnOf(list) { const i = this.told[list[0]] = (this.told[list[0]] ?? -1) + 1; return list[i % list.length]; }
  // How to play, the first couple of times each thing happens
  tip(id, text, key) { if (key === DODGE && !this.game.player.dash) key = null; this.hint = (this.learnt[id] || 0) >= 2 ? null : { text, key }; this.hintT = 2.6; this.show(); }
  show(card) {
    const G = this.game, d = this.plan.map((k, i) => i < this.round ? 0 : i > this.round ? 1 : clamp(this.dignity / ROUNDS[k].dignity, 0, 1));
    G.ui.duel?.({ patience: this.patience, of: this.most, dignity: d, tip: G.watch ? null : this.hint, ...card && { card } });
  }

  // ---------- beginning and end ----------
  start(round = 0) {
    this.marcel.onDuel?.('start');
    const G = this.game, P = G.player, [x0, z0, x1, z1] = this.ring, z = (z0 + z1) / 2, x = (x0 + x1) / 2;
    this.on = true; G.duel = this; this.war?.clear(); this.round = round; this.most = PATIENCE + Math.min(2, this.losses); this.patience = this.most; this.dignity = ROUNDS[this.kind].dignity; this.pace = (1.05 + Math.min(3, this.marcel.wins) * .08) * (G.watch ? 1 : BRISKNESS[nerve.pick] * (1 - .12 * Math.min(3, this.losses))); this.slow = 0; this.risk = -9; this.sharp = false; this.won = false; this.shake = 0; this.safe = 0; this.paw = null; this.reel = null; this.wait = 0; this.press = 0; this.dir = 1; this.hint = null; this.pan = 0; this.lift = 0; this.near = 0;
    P.locked = false; P.posed = false; P.sneaking = false; G.posing = false; P.arc = null; const V_ = this.view; P.place(x - .8 * V_, this.y, z, 90 * V_); this.p = this.marcel.p; this.p.set(x + .6 * V_, this.y, z); this.yaw = -Math.PI / 2 * V_; this.speed = 0;   // Pépin on the left, as seen from the road
    G.cat.update(0); this._clear(); this.dist0 = G.rig.dist; this.camYaw = this.behind = this.view < 0 ? Math.PI : 0; this.mid = null; this.rig0 = { pitch: G.rig.pitch };
    const U = G.cat.model.uniforms; this.lift0 = U.uLift?.value; if (U.uLift) U.uLift.value = Math.max(this.lift0, this.shade);   // the café window catches his fur
    G.rig.fixed = (dt) => this._camera(dt); G.audio?.habanera?.(true); this._phase(round ? 'break' : 'intro');
  }
  // Anyone walking through the middle of it is a step further on, now that we are looking from somewhere else.
  _clear() { const c = this.level.life?.crowd, m = V((this.ring[0] + this.ring[2]) / 2, 0, (this.ring[1] + this.ring[3]) / 2); for (const w of c?.list || []) { const q = w.h.root.position; if (w.h.root.visible && w.state === 'walk' && Math.abs(q.x - m.x) < 2.6) q.x = m.x + (Math.sin(w.h.yaw) > 0 ? -2.7 : 2.7); } }
  _phase(p) { this.phase = p; this.t = 0; this.cue = 0; if (p === 'fight') { this.go(this.up ? 'perch' : this.kind === 'war' ? 'general' : 'circle'); this.show(); } }
  // Leave Pépin in the open, not under a chair, with room behind him for the camera, and looking at what he has done.
  _apart(won) {
    const P = this.game.player, p = this.p, [x0, z0, x1, z1] = this.ring, s = this.view, edge = s < 0 ? z0 : z1; if (!won && (this.up || this.kind === 'war')) p.set(clamp(P.pos.x < (x0 + x1) / 2 ? P.pos.x + 1 : P.pos.x - 1, x0, x1), this.y, (z0 + z1) / 2);
    const z = clamp(P.pos.z, Math.min(edge, edge - s * .8), Math.max(edge, edge - s * .8)); P.place(clamp(P.pos.x, x0 + .3, x1 - .3), this.y, z, 0); if (flat(P.pos, p) < .7) P.place(clamp(p.x + (p.x > (x0 + x1) / 2 ? -.9 : .9), x0, x1), this.y, z, 0); P.yaw = aim(P.pos, p);
  }
  stop(won) {
    const G = this.game, P = G.player; this.on = false; G.duel = null; this.blob.visible = false; P.arc = null; this._apart(won); P.posed = P.locked = false; if (this.lift0 != null) G.cat.model.uniforms.uLift.value = this.lift0; G.rig.dist = this.dist0; G.rig.pitch = this.rig0.pitch;
    if (G.mode === 'play') { G.rig.fixed = null; G.rig.snap(P); } G.ui.duel?.(null); G.audio?.habanera?.(false);
    this.cues.show(null); this.losses = won ? 0 : this.losses + 1; this.sword.visible = false; this.marcel.after(won); if (won) G.havoc?.add('Saw off Marcel', 250); this.marcel.onDuel?.(won ? 'won' : 'lost');
  }

  // ---------- Pépin ----------
  // Takes the controls before the player does, and gives back what is left of them.
  steer(ctrl, dt) {
    const G = this.game, P = G.player, still = { x: 0, y: 0 }; if (G.watch) ctrl = this._watch(dt);
    if (this.phase !== 'fight') { if (ctrl.act && this.t > 1 && this.phase !== 'finish') this.hurry = true; return still; }
    if (this.reel) return still;
    this.press = ctrl.act ? .16 : Math.max(0, this.press - dt);
    if (this.press > 0 && !this.paw && !P.arc && this.wait <= 0) { this.press = 0; this._swing(); }
    if (ctrl.jump && !P.arc && !this.paw && P.grounded) P.arc = new Jump(P, { hop: true });   // a hop, never up on to a chair
    return { ...ctrl, jump: false, act: false, sneak: false, speed: this.paw ? .35 : ctrl.speed };
  }
  _swing() {
    const G = this.game, P = G.player; this.side = !this.side; this.paw = { t: 0 }; this.wait = .2; P.posed = true; G.posing = false;
    const at = this.mark0; if (flat(P.pos, at) < 1.1) P.yaw = aim(P.pos, at);   // he knows who he is hitting
    G.sound('swish');
  }
  _slapping(dt) {
    const G = this.game, P = G.player, a = this.paw; if (!a) return; a.t += dt; put(G.cat, this.side ? 'slapR' : 'slapL', 26);
    const at = this.mark0, d = flat(P.pos, at);
    if (a.t < .1 && d > GAP + .08 && d < 1.1) P.slide(Math.sin(P.yaw) * dt * 2.2, Math.cos(P.yaw) * dt * 2.2, this.level.world);
    if (!a.done && a.t > .07) { a.done = true; if (this.up) this._hitTable(d); else if (this.kind === 'war') this.war.slapped(P.pos, P.yaw, REACH); else if (d < REACH && Math.abs(angDiff(P.yaw, aim(P.pos, at))) < 1 && this.p.y < this.y + .15) this._landed(); }
    if (a.t > .2) { this.paw = null; P.posed = false; }
  }
  // Pépin's paw has arrived.
  _landed() {
    const G = this.game;
    if (this.m === 'flee' || this.m === 'reel') return;
    if (!this.open) {      // too soon: Marcel turns it aside without looking
      if (this.m === 'circle') { this.m = 'parry'; this.mt = 0; this.parried = (this.parried || 0) + 1; G.sound('pad'); if (this.parried % 2) this.say(this.turnOf(['hateParry', 'duelParry2']), false); this.tip('parry', 'Wait until he’s missed, or he’s talking'); }
      return;
    }
    const hard = this.sharp; this.sharp = false; this.learn(this.m === 'speech' ? 'speech' : 'open'); this.combo++; this.dignity -= hard ? 2 : 1; this.shake = hard ? .11 : .05; G.havoc?.add(hard ? 'A right good slap' : 'Slapped Marcel', hard ? 25 : 10); G.sound('slap'); this.fluff.burst(this.p, this.y + .24, '#5a5f69', 7, G.player.pos); this.mside = !this.mside; this.hit = .24;
    const a = aim(G.player.pos, this.p); this._move(Math.sin(a) * .05, Math.cos(a) * .05);
    if (this.dignity <= 0) return this._won();
    this.marcel.onDuel?.('hit'); if (this.combo >= COMBO) { this.say(this.turnOf(['hateOw', 'duelOw2', 'hateOw2', 'duelOw3']), true); this.go('flee'); } this.show();
  }
  // Marcel's has.
  _struck(from, push = .55) {
    const G = this.game, P = G.player; if (this.safe > 0 || P.dashing || this.reel) return false;
    this.patience--; this.safe = 1.5; this.paw = null; P.arc = null; P.pos.y = this.y; const a = aim(from, P.pos); this.reel = { t: 0, x: Math.sin(a) * push, z: Math.cos(a) * push }; P.yaw = a + Math.PI; P.posed = true; G.posing = false; this.shake = .08;
    G.sound('slap'); this.fluff.burst(P.pos, this.y + .24, '#2a2019', 8, from); this.show();
    if (this.patience <= 0) this._phase('lost'); else if (this.patience === 2) this.say('duelClose', true); else this.say(this.turnOf(['hateTouche', 'hateTouche2']), true, this.patience === this.most - 1);
    return true;
  }
  _reeling(dt) {
    const R = this.reel, P = this.game.player; if (!R) return; R.t += dt; put(this.game.cat, 'reelA', 20); const k = Math.max(0, 1 - R.t / .3) * dt / .15;
    P.slide(R.x * k, R.z * k, this.level.world); if (R.t > .5) { this.reel = null; P.posed = false; }
  }
  // He has been shouted at. (Every moan comes here.)
  shout() {
    const G = this.game; if (this.phase === 'fight' && this.kind === 'war') return this.war.shout(); if (this.phase !== 'fight' || this.m !== 'speech' || this.broken) return;
    this.broken = true; this.learn('speech'); G.havoc?.add('Shouted him down', 25); G.lineQ = []; G.lineT = 0; this.mt = 0; this.dignity--; this.combo = 0; this.later = { t: .9, key: 'hateShout' }; if (this.dignity <= 0) this._won(); else this.show();
  }

  // ---------- Marcel ----------
  // open: he can be slapped
  get open() { return this.phase === 'fight' && (this.m === 'speech' || this.m === 'missed'); }
  go(m, o = {}) { this.m = m; this.mt = 0; this.hitDone = false; this.speed = 0; if (!this.up) this.p.y = this.y; Object.assign(this, o); if (m === 'missed' || m === 'speech') this.combo = 0; if (m === 'speech') this.broken = false; }
  _pick() {
    const list = ROUNDS[this.kind].moves, i = this.told['move' + this.round] = (this.told['move' + this.round] ?? -1) + 1; return list[i % list.length];
  }
  _move(dx, dz) { const [x0, z0, x1, z1] = this.ring; this.p.x = clamp(this.p.x + dx, x0, x1); this.p.z = clamp(this.p.z + dz, z0, z1); }
  _face(dt, rate = 7) { const d = angDiff(this.yaw, aim(this.p, this.game.player.pos)); this.yaw += clamp(d, -rate * dt, rate * dt); }
  _walk(a, v, dt) { this.speed += (Math.abs(v) - this.speed) * Math.min(1, dt * 8); this._move(Math.sin(a) * v * dt, Math.cos(a) * v * dt); }
  // He can stop being told about something once he has got it right twice.
  learn(id) { this.learnt[id] = (this.learnt[id] || 0) + 1; }
  // Would it have got him, just now? If it would, and a moment later it doesn't, that was a perfect dodge.
  _danger(yes) { if (yes) this.risk = this.t; }
  _missed(p, secs) { const G = this.game, fine = this.t - this.risk < .5 && this.phase === 'fight'; this.risk = -9; this.learn(this.m); this.go('missed', { as: p, secs: secs + (fine ? .7 : 0) }); this.sharp = fine; if (fine) { this.slow = .45; G.sound('ding'); G.havoc?.add('Perfect dodge', 30); } this.tip('open', 'He’s missed. Slap him!', 'E'); if (!this.told.meant || Math.random() < .3) { this.told.meant = true; this.say('hateMoved'); } }

  _fight(dt) {
    const G = this.game, P = G.player.pos, c = this.cat, d = flat(P, this.p), low = P.y < this.y + .1; if (BRISK.has(this.m)) dt *= this.pace; this.mt += dt; const t = this.mt, was = t - dt, at = (s) => was < s && t >= s;
    if (this.m === 'circle') {
      this._face(dt); const a = aim(this.p, P), far = d - 1.05; this._walk(a + this.dir * 1.35, .42, dt); if (Math.abs(far) > .08) this._walk(a, clamp(far * 2, -.7, .8), dt);
      if (c.poseName !== 'arch') c.setPose('arch', 8); if (t > (this.first ? 1.4 : 1.25)) { this.first = false; this.dir = Math.random() < .5 ? 1 : -1; this.go(this._pick()); }
    } else if (this.m === 'parry') { put(c, 'parry', 22); this._face(dt); if (t > .4) this.go(this.parried % 3 ? 'circle' : 'slap'); }
    else if (this.m === 'flee') { // one bound, and he is out of reach
      if (!this.to) { const a = aim(P, this.p), [x0, , x1] = this.ring; this.from = this.p.clone(); this.to = V(clamp(this.p.x + Math.sin(a) * 1.0, x0, x1), this.y, this.p.z); if (Math.abs(this.to.x - P.x) < .7) this.to.x = P.x < (x0 + x1) / 2 ? P.x + 1.2 : P.x - 1.2; G.sound('leap'); }
      this._bound(t / .42, .3); this._face(dt, 12); put(c, 'leap', 20); if (t > .42) { this.to = null; this.go('circle'); G.sound('pad'); }
    } else if (this.m === 'slap') {
      if (!this.set) { this._face(dt); if (d > .55 && t < 1.6) { this._walk(this.yaw, 1.3, dt); if (c.poseName !== 'arch') c.setPose('arch', 8); } else { this.set = true; this.mt = 0; G.sound('growl'); this.tip('slap', 'He’s winding up. Back off!', DODGE); } }
      else if (t < .72) { this._danger(t > .5 && d < .7 && low); put(c, 'wind', 12); this._face(dt, t < .5 ? 5 : 0); }
      else { put(c, 'slapR', 30); if (t < .82) this._walk(this.yaw, 1.6, dt); if (t > .78 && !this.hitDone) { this.hitDone = true; G.sound('swish'); if (d < .68 && P.y < this.y + .25 && this._struck(this.p)) { this.set = false; this.go('circle'); return; } } if (t > .95) { this.set = false; this._missed('over', 1.7); } }
    } else if (this.m === 'flurry') { // he has lost his temper: three of them, coming forward
      if (t < .75) { put(c, 'wind', 14); this._face(dt); if (was === 0) { this.tip('flurry', 'He’s lost his temper. Get right away!', DODGE); G.sound('hiss'); } }
      else if (t < 1.75) {
        this._danger(t < 1.6 && d < .62 && low); const k = (t - .75) / .333, n = k | 0, f = k - n; put(c, n % 2 ? 'slapL' : 'slapR', 32); this._face(dt, 3); if (d > .42) this._walk(this.yaw, 1.15, dt); this.speed = 0;
        if (n !== this.swipe && f > .3) { this.swipe = n; G.sound('swish'); if (d < .62 && P.y < this.y + .25 && this._struck(this.p)) { this.swipe = -1; this.go('circle'); return; } }
      } else { this.swipe = -1; this._missed('over', 2.0); }
    } else if (this.m === 'general') { // behind his army, where generals stand
      const [x0, z0, x1, z1] = this.ring, x = this.view > 0 ? x1 - .1 : x0 + .1, z = this.view < 0 ? z1 - .1 : z0 + .1; this.fling = Math.max(0, (this.fling || 0) - dt);
      if (Math.hypot(x - this.p.x, z - this.p.z) > .1 && t < 4) { const a = aim(this.p, V(x, 0, z)); this.yaw = a; this._walk(a, 1.6, dt); if (c.poseName !== 'stand') c.setPose('stand', 9); } else { this.speed = 0; this._face(dt); put(c, this.fling > 0 ? 'fling' : t % 2.4 < 1.2 ? 'speech' : 'flingUp', 12); }
    } else if (this.m === 'pounce') {
      if (t < 1.0) { c.setPose('hunt', 9); if (t < .82) { this._face(dt); this.mark = P.clone(); } if (at(.05) || was === 0) { this.tip('pounce', 'He’s going to pounce. Get out of the way!', DODGE); } }
      else {
        if (!this.to) { const a = aim(this.p, this.mark), L = clamp(flat(this.p, this.mark) + .06, .5, 2.0), [x0, z0, x1, z1] = this.ring; this.from = this.p.clone(); this.to = V(clamp(this.p.x + Math.sin(a) * L, x0, x1), this.y, clamp(this.p.z + Math.cos(a) * L, z0, z1)); G.sound('leap'); G.sound('yowl'); }
        this._danger(t < 1.25 && flat(P, this.to) < .4 && low); this._bound((t - 1) / .4, .34); put(c, 'leap', 24);
        if (t > 1.4) { this.to = null; G.sound('thump'); G.player.dust.puff(this.level.scene, this.p, .7); if (d < .36 && P.y < this.y + .2 && this._struck(this.from, .6)) { this.go('circle'); return; } this._missed('flop', 2.1); }
      }
    } else if (this.m === 'speech') {
      this.speed = 0; put(c, this.broken ? 'over' : t % .7 < .35 ? 'speech' : 'flingUp', 12); this._face(dt, 2);
      if (was === 0) { this.say(this.turnOf(['rantTea', 'rantBread', 'rantWar']), true); this.tip('speech', 'He’s ranting. Moan louder!', 'M'); }
      if (t > (this.broken ? 2.0 : 4.6)) this.go('circle');
    } else if (this.m === 'spin') { // the baguette, all the way round
      if (t < .85) { if (d > .8 && t < .5) this._walk(aim(this.p, P), .9, dt); else this.speed *= .8; this._face(dt); put(c, 'coil', 10); if (was === 0) { this.tip('spin', 'Here comes the loaf. Jump it!', 'Space'); G.sound('growl'); } }
      else if (t < 1.4) { this._danger(t < .98 && d < .8 && low); if (at(.85) || was < .85) G.sound('swish'); this.yaw += dt / .55 * TAU * 1.5; this._walk(aim(this.p, P), .55, dt); this.speed = 0; put(c, 'garde', 16); if (t > .98 && t < 1.24 && d < .74 && low && !this.hitDone && this._struck(this.p)) this.hitDone = true; if (at(1.12)) G.sound('swish'); }
      else { this._missed('over', 1.9); this.dizzy = true; }
    } else if (this.m === 'lunge') { // the baguette, straight at him
      if (t < .95) { this._danger(t > .7 && Math.abs(angDiff(this.yaw, aim(this.p, P))) < .22); if (t < .78) this._face(dt); put(c, 'coil', 10); this.point = Math.min(1, t / .5); if (was === 0) { this.tip('lunge', 'He’s taking aim. Step aside!', DODGE); G.sound('growl'); } }
      else if (t < 1.3) { if (was < .95) { G.sound('leap'); this.from = this.p.clone(); } put(c, 'leap', 24); this._walk(this.yaw, 4.4, dt); this.speed = 0;
        const tip = this.p.clone().add(V(Math.sin(this.yaw) * .32, 0, Math.cos(this.yaw) * .32)); if (!this.hitDone && P.y < this.y + .25 && Math.min(flat(P, tip), d) < .27 && this._struck(this.from, .65)) this.hitDone = true; }
      else { this.point = 0; G.sound('thump'); this._missed('over', 1.9); }
    } else if (this.m === 'missed') {
      put(c, this.as, 12); this.speed = 0; if (t > .3 && this.as === 'flop' && t > this.secs - .35) c.setPose('stand', 9);
      if (t > this.secs) { this.dizzy = false; this.go('circle'); }
    } else this._terrace(dt, t, was);
    if (this.hit > 0) { this.hit -= dt; put(c, this.mside ? 'reelA' : 'reelB', 26); }
  }
  // from this.from to this.to, k from 0 to 1, so high in the middle
  _bound(k, high) { k = clamp(k, 0, 1); this.p.lerpVectors(this.from, this.to, k); this.p.y = lerp(this.from.y, this.to.y, k) + 4 * high * k * (1 - k); }

  // Round three: up on the table with the breakfast.
  _terrace(dt, t, was) {
    const G = this.game, T = this.table, P = G.player, c = this.cat; this._face(dt, 6); this.speed = 0;
    if (this.m === 'perch') { put(c, 'garde', 9); if (t > .7) this.go(this.left ? 'fling' : 'empty'); }
    else if (this.m === 'fling') {
      const o = this.ammo[3 - this.left];
      if (t < .55) { put(c, 'flingUp', 14); if (was === 0) this.tip('fling', 'Dodge the croissants, and slap the table', 'E'); if (t < .45) this.mark = P.pos.clone().addScaledVector(P.forward, Math.min(.35, P.speed * .3)); this._shade(this.mark, t / .55 * .5); }
      else if (t < 1.25) {
        if (was < .55) { this.from2 = o.position.clone(); G.sound('swish'); if (this.left === 3) this.say('duelThrow'); } put(c, t < .75 ? 'fling' : 'garde', 20);
        const k = (t - .55) / .7; o.position.lerpVectors(this.from2, this.mark, k); o.position.y = lerp(this.from2.y, .02, k) + 4 * .28 * k * (1 - k); o.rotation.set(k * 9, k * 5, 0); this._shade(this.mark, .5 + k * .5);
      } else {
        this.blob.visible = false; this.left--; o.rotation.set(0, t * 7, 0); G.sound('thump'); G.player.dust.puff(this.level.scene, this.mark, .4); if (flat(P.pos, this.mark) < .3 && P.pos.y < .2) this._struck(V(T.x, 0, T.z), .45);
        this.bits.push({ o, v: V((Math.random() - .5) * .8, 1.1, this.view * (.4 + Math.random() * .4)), w: 7 }); if (this.phase === 'fight') this.go('perch');
      }
    } else if (this.m === 'empty') { // nothing left to throw, until somebody brings some more
      put(c, 'search', 9); if (was === 0) this.say('duelEmpty'); if (t > 2.3) { this.go('serve'); this.say('duelWaiter'); }
    } else if (this.m === 'serve') {
      put(c, 'speech', 9); this.bits.length = 0; const door = V(T.x + .3, 1.5, T.z - this.view * 1.35);
      this.ammo.forEach((o, i) => { const k = clamp((t - i * .16) / .55, 0, 1), to = this._plate(i); if (k > 0) { o.position.lerpVectors(door, to, k); o.position.y += k * (1 - k) * .8; o.rotation.set(0, i * 1.7 + k * 6, 0); } });
      if (t > 1.0) { this._restock(); this.go('perch'); G.sound('clink'); }
    }
  }
  _shade(at, k) { const b = this.blob; b.visible = true; b.position.set(at.x, .014, at.z); b.scale.setScalar(.3 - k * .1); b.material.opacity = .2 + k * .45; }
  _hitTable(d) {
    if (d > .82) return; const G = this.game; G.sound('knock'); if (this.wob > .35) return;   // it has to stop rocking first
    this.wob = 1; this.learn('fling'); G.havoc?.add('Rocked his table', 15); this.dignity--; this.shake = .05; this.hit = .5; this.mside = !this.mside; G.sound('clink'); if (this.dignity <= 0) this._won(); else { this.say(this.turnOf(['duelTable', 'duelTable2']), true); this.show(); }
  }

  // ---------- between rounds ----------
  _won() { this.hint = null; this.show(); this.paw = null; this.blob.visible = false; const last = this.round === this.plan.length - 1; this.won = true; if (!last) this.patience = Math.min(this.most, this.patience + 2); this._lose(this.kind); this._phase(last ? 'finish' : 'break'); if (!last) { this.round++; this.dignity = ROUNDS[this.kind].dignity; } }
  // What the round has cost him.
  _lose(kind) {
    const G = this.game, c = this.cat, S = this.level.scene, away = aim(G.player.pos, this.p);
    if (kind === 'slap') { const O = c.model.outfit, h = O?.hat; if (h) { S.attach(h.group); h.group.userData.dynamic = h.group.userData.mover = true; O.hat = null; O.on.hat = null; c.look.hat = null; O.flatten(); this.bits.push({ o: h.group, v: V(Math.sin(away) * .9, 2.5, Math.cos(away) * .5 - this.view * .3), w: 11, lie: .045 }); this.say('duelBeret', true, true); }
      else if (this.hats.length) { const o = this.hats.pop(); S.attach(o); this.bits.push({ o, v: V(Math.sin(away) * .9, 2.5, Math.cos(away) * .5 - this.view * .3), w: 11 }); this.say('duelHat', true, true); } else this.say(this.turnOf(['duelOw3', 'duelOw']), true, true); }
    if (kind === 'loaf') { this.sword.visible = true; this.halves.forEach((h, i) => { S.attach(h); h.userData.dynamic = true; this.bits.push({ o: h, v: V((i ? -1 : 1) * .7, 1.9, -this.view * .3), w: i ? -9 : 9, lie: .018 }); }); this.sword.visible = false; this.broke = true; G.sound('snap'); this.say('duelLoaf', true, true); }
    if (kind === 'war') { this.say('warRun', true, true); G.audio?.marseillaise?.(false); this.shake = .1; }
    if (kind !== 'table') this.fluff.burst(this.p, this.y + .28, '#5a5f69', 16, G.player.pos);
  }
  _scene(dt) {
    const G = this.game, P = G.player, c = this.cat, t = this.t, step = (n, s, fn) => { if (this.cue === n && t >= s) { this.cue++; fn(); } }, quiet = !G.talking;
    this.speed = 0; if (this.phase !== 'lost') { P.posed = true; if (this.phase !== 'finish') G.cat.setPose('scorn', 6); } P.speed = 0;
    if (this.phase === 'intro') {
      step(0, 0, () => { this.say('hateGarde', true, true); this.show([this.marcel.met ? 'La revanche' : 'Le duel', this.title]); G.sound('ding'); });
      if (this.war && t % .5 < dt) this.war.muster();
      if (t < 1.7) { if (c.poseName !== 'arch') { c.setPose('arch', 8); G.sound('hiss'); } } else put(c, 'garde', 9);
      if (t > 2.6 && (quiet || t > 7) || this.hurry) { if (this.kind === 'slap') this._ring(); else { this.hurry = false; this._phase('break'); } }
    } else if (this.phase === 'break') {
      const n = this.kind; if (this.war && t % .5 < dt) this.war.muster();
      if (this.cue === 0) { if (this.won) put(c, t < .7 ? 'reelA' : 'over', 14); if (t > 2.2 && (quiet || t > 7) || this.hurry || !this.won && t > .1) { this.cue = 1; this.t = 0; this.hurry = false; } }
      else if (n === 'slap') this._ring();
      else if (n === 'war') { // enough of this
        step(1, 0, () => { this.say('warCall', true, true); G.sound('yowl'); G.audio?.marseillaise?.(true); this.war.begin(); }); put(c, t % .8 < .4 ? 'speech' : 'flingUp', 10); this._face(dt);
        if (t > 2.6 && (quiet || t > 7) || this.hurry) this._ring();
      } else if (n === 'loaf') {
        step(1, 0, () => this.say('duelSword', true, true)); put(c, t < .9 ? 'speech' : 'garde', 9); this.sword.visible = true; if (this.broke) { this.broke = false; for (const h of this.halves) { this.bits = this.bits.filter(b => b.o !== h); this.sword.add(h); h.position.set(0, 0, 0); h.quaternion.identity(); } }
        if (t < .9) { const k = ease((t - .25) / .65), hand = this._mouth(); this.sword.position.lerpVectors(V(this.p.x + .4, this.y + 1.5, this.ring[this.view < 0 ? 3 : 1] - this.view * 1.7), hand, k); this.sword.position.y += k * (1 - k) * .9; this.sword.rotation.set(0, 0, k * 6.28); this.caught = false; } else if (!this.caught) { this.caught = true; G.sound('tap'); }
        if (t > 2.0 && (quiet || t > 6) || this.hurry) { this.caught = true; this._ring(); }
      } else {
        const T = this.table; step(1, 0, () => { this.from = this.p.clone(); this.to = V(T.x, T.y, T.z - this.view * .05); G.sound('leap'); this.ammo.forEach((o, i) => o.position.copy(this._plate(i))); this.left = 3; });
        if (t < .6) { this._bound(t / .6, .35); this._face(dt); put(c, 'leap', 18); } else { this.p.copy(this.to); step(2, .6, () => { G.sound('clink'); this.say('duelTerrace', true, true); }); put(c, 'speech', 9); this._face(dt); }
        if (t > 2.4 && (quiet || t > 7) || this.hurry) { this.p.copy(this.to); this._ring(); }
      }
    } else if (this.phase === 'finish') this._finish(dt, t, step, quiet);
    else if (this.phase === 'lost') {
      step(0, 0, () => { this.say('duelLost', true, true); G.sound('caught'); }); put(c, 'speech', 8); if (!this.up) this._face(dt);
      if (t < .5) put(G.cat, 'reelA', 18); else G.cat.setPose('sulk', 6); if (t > 3.2 && (quiet || t > 8)) this.stop(false);
    }
  }
  _ring() { const G = this.game; this.hurry = false; this.first = true; this.safe = .6; this.dizzy = false; this.to = null; this.set = false; this.point = 0; G.player.posed = false; G.sound('ding'); this._phase('fight'); this.show([ROUNDS[this.kind].card, this.plan.length > 1 ? 'Round ' + NTH[this.round] : 'One round only']); }
  // The table goes, and Marcel with it. Where there is no table he manages it on his own.
  _finish(dt, t, step, quiet) {
    const G = this.game, c = this.cat, T = this.up ? this.table : null, P = G.player, [x0, , x1] = this.ring, s = this.view;
    step(0, 0, () => {
      this.from = this.p.clone(); const a = aim(P.pos, this.p), d = P.pos.x > (x0 + x1) / 2 ? -1 : 1; if (T) { G.lineQ = []; G.lineT = 0; this.say('duelNoo', true); G.sound('creak'); }
      this.to = T ? V(clamp(T.x - .5, x0, x1), this.y, T.z + s * .95) : V(clamp(this.p.x + Math.sin(a) * .8, x0, x1), this.y, this.p.z); if (flat(P.pos, this.to) < .6) { if (T) P.pos.x = clamp(this.to.x - .8, x0, x1); else this.to.x = clamp(P.pos.x + d * .9, x0, x1); } P.yaw = aim(P.pos, this.to);
      // alone at last, he comes for Pépin himself
      this.rush = null; if (this.kind === 'war') { const s0 = P.pos.x > (x0 + x1) / 2 ? -1 : 1; this.rush = V(P.pos.x + s0 * .45, this.y, P.pos.z); this.to = V(clamp(P.pos.x + s0 * 1.1, x0, x1), this.y, P.pos.z); P.yaw = aim(P.pos, this.to); G.sound('yowl'); }
    });
    if (T) this.tilt = s * (t < .55 ? .5 * ease(t / .55) : .5 * Math.exp(-(t - .55) * 3) * Math.cos((t - .55) * 9));
    if (t < .45) { put(c, t % .2 < .1 ? 'reelA' : 'reelB', 18); if (T) this.p.z = lerp(this.from.z, this.from.z + s * .12, t / .45); else if (this.rush) { this.p.lerpVectors(this.from, this.rush, ease(t / .45)); this.yaw = aim(this.p, P.pos); put(c, 'leap', 20); if (t > .28) put(G.cat, 'slapR', 26); } else this.yaw += dt * 5; if (!this.rush) G.cat.setPose('statue', 6); }
    else if (t < 1.0) { step(1, .45, () => { this.from = this.p.clone(); if (this.rush) { G.sound('slap'); this.shake = .12; this.fluff.burst(this.p, this.y + .24, '#5a5f69', 20, P.pos); } this.ammo.forEach((o, i) => { if (!T) return; this.bits = this.bits.filter(b => b.o !== o); o.position.copy(this._plate(i)); this.bits.push({ o, v: V((i - 1) * .7, 1.2, s * (.9 + (i % 2) * .3)), w: 8 }); }); G.sound('yowl'); }); this._bound((t - .45) / .55, T ? .2 : .42); this.yaw += dt * 9; put(c, 'back', 16); }
    else if (t < 2.7) { step(2, 1, () => { if (T) G.sound('crash'); G.sound('thump'); this.shake = .14; this.fluff.burst(this.p, this.y + .12, '#5a5f69', 24); P.dust.puff(this.level.scene, this.p, 1); }); put(c, 'back', 12); G.cat.setPose('scorn', 4); }
    else { // up he gets, with as much dignity as he can find, which is none. Then a croissant arrives. Nobody knows where from.
      step(3, 2.7, () => { this.yaw = (s < 0 ? Math.PI : 0) + .4; this.wear(Math.min(this.hats.length, 2)); this.pie = this.bake(); this.pie.visible = false; }); c.setPose('statue', 5); const o = this.pie;
      if (t > 3.3 && t < 3.75) { const k = (t - 3.3) / .45, head = c.model.bones.head.getWorldPosition(V(0, 0, 0)); o.visible = true; o.position.set(head.x, lerp(head.y + 1.1, head.y + .07 + this.hats.length * .027, k * k), head.z); o.rotation.set(0, k * 4, 0); }
      step(4, 3.75, () => { this._don(o); o.visible = true; G.sound('pad'); }); step(5, 4.1, () => this.say('hateLast', true, true));
      if (t > 6 && quiet || t > 16) { G.stats.duels = (G.stats.duels || 0) + 1; this.stop(true); }
    }
    this.p.y = Math.max(this.y, this.p.y);
  }
  // The first one, before anybody has said go. Only Pépin's feelings are hurt.
  smack() { const G = this.game, P = G.player.pos; put(this.cat, 'slapR', 28); G.sound('swish'); G.sound('slap'); this.fluff.burst(P, this.y + .24, '#2a2019', 6, this.marcel.p); put(G.cat, 'reelA', 22); }

  // ---------- every frame ----------
  update(dt) {
    if (this.slow > 0) { this.slow -= dt; dt *= .35; }   // a perfect dodge: time for a slap
    const G = this.game, P = G.player, c = this.cat; this.t += dt; this.safe -= dt; this.wait -= dt; this.wob = Math.max(0, this.wob - dt * 1.1); this.shake = Math.max(0, this.shake - dt * .25);
    if (this.hint && (this.hintT -= dt) < 0) { this.hint = null; this.show(); }
    if (this.later && (this.later.t -= dt) < 0) { G.say(this.later.key, { plain: true }); this.later = null; }
    this.war?.update(dt);
    if (this.phase === 'fight') { this._slapping(dt); this._reeling(dt); if (this.phase === 'fight') this._fight(dt); } else { this.reel = this.paw = null; this._scene(dt); }
    this._cue(dt); if (!this.on) return;
    // squaring up, whenever he isn't walking, slapping or being slapped
    if (this.phase === 'fight' && !this.paw && !this.reel && !G.posing && G.cat.poseName !== 'meow') { const still = !P.arc && P.speed < .12; if (still) { put(G.cat, 'ready', 11); POSE.ready.headYaw = clamp(angDiff(P.yaw, aim(P.pos, G.camera.position)) * .3, -.4, .4); } P.posed = still; P.idle = 0; }
    // the ropes, and elbow room
    const [x0, z0, x1, z1] = this.ring; P.pos.x = clamp(P.pos.x, x0, x1); P.pos.z = clamp(P.pos.z, z0, z1);
    const d = flat(P.pos, this.p); if (d < GAP && Math.abs(P.pos.y - this.p.y) < .15) { const a = d > .01 ? aim(this.p, P.pos) : 0; P.pos.x = clamp(this.p.x + Math.sin(a) * GAP, x0, x1); P.pos.z = clamp(this.p.z + Math.cos(a) * GAP, z0, z1); }
    G.cat.root.position.copy(P.pos); if (P.posed) G.cat.root.rotation.y = P.yaw;
    this._props(dt); const y0 = this.last ?? this.yaw; this.last = this.yaw;
    c.root.visible = true; c.root.rotation.y = this.yaw + (this.dizzy ? Math.sin(this.mt * 7) * .25 : 0);
    c.update(dt, { speed: this.speed, turn: dt ? angDiff(y0, this.yaw) / dt * .3 : 0, air: this.p.y > this.y + .02 && !this.up, look: this.dizzy ? Math.sin(this.mt * 9) * .5 : 0 }); this.marcel.coat();
    if (this.sword.visible && !this.broke && (this.phase === 'fight' || this.caught)) this._hold();
  }
  _mouth() { const h = this.cat.model.bones.head; h.updateWorldMatrix(true, false); return h.localToWorld(V(0, -.02, .05)); }
  _hold() { // crosswise in his teeth, or along his nose when he means to run somebody through
    const s = this.sword, k = this.point || 0; s.position.copy(this._mouth()); s.rotation.set(0, this.cat.root.rotation.y - k * Math.PI / 2, 0, 'YXZ'); if (k) { s.position.x += Math.sin(this.yaw) * .13 * k; s.position.z += Math.cos(this.yaw) * .13 * k; }
  }
  // Whatever has been knocked, thrown or broken. Also kept going by marcel.js once the duel is over.
  _props(dt) {
    this.fluff.update(dt);
    for (const b of this.bits) { if (b.rest) continue; b.v.y -= 9.8 * dt; b.o.position.addScaledVector(b.v, dt); b.o.rotation.y += b.w * dt; b.o.rotation.x += b.w * .4 * dt; const r = this.y + (b.lie ?? .006);
      if (b.o.position.y < r && b.v.y < 0) { b.o.position.y = r; if (b.v.y > -1) { b.rest = true; b.o.rotation.x = 0; b.o.rotation.z = 0; } else { b.v.y *= -.32; b.v.x *= .5; b.v.z *= .5; b.w *= .5; } } }
    const T = this.table; if (!T) return; T.g.rotation.x = this.tilt + Math.sin(this.wob * 19) * this.wob * .07; if (this.on && this.up && this.phase === 'fight') { this.p.y = T.y; this.cat.root.rotation.x = T.g.rotation.x; } else this.cat.root.rotation.x = 0;
    if (!this.on) this.tilt *= Math.exp(-5 * dt);
  }

  // ---------- the camera ----------
  // From the road, coming round behind Pépin as far as the shape of the screen needs.
  _camera(dt) {
    const G = this.game, R = G.rig, P = G.player.pos, cam = G.camera, tall = cam.aspect < 1, I = G.input, k = I.camera(), up = this.up && this.p.y > .3;
    this.pan = clamp((this.pan + k.yaw * dt * 1.4 - I.look.x * .004) * Math.exp(-dt * .5), -.8, .8); this.lift = clamp((this.lift + k.pitch * dt + I.look.y * .003) * Math.exp(-dt * .3), -.25, .6); this.near = clamp(this.near + k.zoom * dt, -.4, .9);
    const behind = aim(this.p, P), lean = clamp(angDiff(this.behind, behind) * (tall ? .75 : .16), -1.25, 1.25), want = this.behind + lean, still = !this.mid, e = still ? 1 : 1 - Math.exp(-dt * 2.2);
    this.camYaw += angDiff(this.camYaw, want) * e; const war = this.kind === 'war' && this.phase !== 'finish', m = P.clone().lerp(this.p, war ? .3 : .5); m.y = this.y + (up ? .66 : tall ? .2 : .25); if (still) this.mid = m; else this.mid.lerp(m, 1 - Math.exp(-dt * 5));
    const sep = flat(P, this.p), yaw = this.camYaw + this.pan, across = sep * Math.abs(Math.sin(angDiff(yaw, behind))), wide = Math.tan(cam.fov * Math.PI / 360) * cam.aspect, close = this.phase === 'finish' && this.t > 1 || this.phase === 'lost' ? .8 : 1;
    const need = clamp((across / 2 + (tall ? .3 : .5)) / wide + sep * .5 * Math.abs(Math.cos(angDiff(yaw, behind))), up ? 2.3 : war ? tall ? 2.1 : 1.9 : tall ? 1.3 : 1.15, 2.6) * close + this.near; this.d = still ? need : lerp(this.d, need, 1 - Math.exp(-dt * 2.5));
    R.yaw = yaw; R.pitch = (up ? .12 : tall ? .42 : .2) + this.lift; R.dist = this.d; R.airK = 0; R.target.copy(this.mid); if (this.shake) { R.target.x += Math.sin(this.t * 90) * this.shake * .25; R.target.y += Math.cos(this.t * 77) * this.shake * .25; }
    R.apply(dt, this.level.blockers, this.level.camOpts, this.level.world);
  }

  // ---------- "watch me play" ----------
  // He plays it as anybody would: keep off, wait for the miss, then get stuck in.
  _watch(dt) {
    const G = this.game, P = G.player.pos, M = this.p, d = flat(P, M), a = aim(M, P), go = (yaw, speed = 1) => ({ x: 0, y: 0, world: { x: Math.sin(yaw) * speed, z: Math.cos(yaw) * speed } }), no = { x: 0, y: 0 };
    if (this.phase !== 'fight') return no;
    const [x0, z0, x1, z1] = this.ring, side = (yaw) => { const s = [1, -1].map(k => { const x = P.x + Math.sin(yaw + k * 1.45), z = P.z + Math.cos(yaw + k * 1.45); return Math.max(0, x0 - x, x - x1) + Math.max(0, z0 - z, z - z1); }); return yaw + (s[0] <= s[1] ? 1 : -1) * 1.45; };
    const off = () => { const x = P.x + Math.sin(a) * .5; return x < x0 || x > x1 ? go(side(a)) : go(a); };       // away from him, or round him if there is no room
    if (this.up) {
      const T = V(this.table.x - .1, 0, this.view < 0 ? z1 : z0), near = flat(P, T); if (this.blob.visible && flat(P, this.mark) < .42) return go(P.x < x0 + .5 ? Math.PI / 2 : P.x > x1 - .3 ? -Math.PI / 2 : P.x >= this.mark.x ? Math.PI / 2 : -Math.PI / 2);
      if (near > .16) return this.blob.visible && flat(T, this.mark) < .4 ? no : go(aim(P, T)); return { ...no, act: this.wob < .3 && this.wait < -.1 };
    }
    if (this.kind === 'war') {
      const W = this.war, s = W.target(P, 9), mid = V((x0 + x1) / 2 - this.view * .5, 0, (z0 + z1) / 2); if (W.watchCry()) { G.moan(); return no; }
      if (this.blob.visible && flat(P, W.shot?.at || P) < .4) return go(P.x < (x0 + x1) / 2 ? Math.PI / 2 : -Math.PI / 2);
      if (s && flat(P, s.p) < .72) return { ...no, act: this.wait < -.05 }; return flat(P, mid) > .25 ? go(aim(P, mid), .7) : no;
    }
    if (this.open) {
      if (this.m === 'speech' && !this.broken && this.mt > 1.3) { G.moan(); return no; }
      if (this.m === 'speech' && !this.broken) return no;
      return d > .58 ? go(a + Math.PI) : { ...no, act: this.wait < -.08 };
    }
    if (this.m === 'slap' && this.set || this.m === 'flurry') return off();
    if (this.m === 'pounce' && this.mt > .8 || this.m === 'lunge' && this.mt > .72) { const w = side(a); if (G.player.dash?.(V(Math.sin(w), 0, Math.cos(w)))) return no; return go(w); }
    if (this.m === 'spin') return this.mt > .62 && this.mt < .7 ? { ...no, jump: true } : no;
    if (d < .8) return off(); if (d > 1.5) return go(a + Math.PI, .6); return no;
  }
}
