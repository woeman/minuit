// The war: a round of the duel (duel.js) in which Marcel stops being polite and calls for France. His cats come at Pépin from one end;
// Pépin moans for help and the English come from the other, once they have queued. Two of them settle it in a cloud of dust at the back.
//   slap (E) a French cat before it swipes, and it goes home by air. moan (M): the English charge, and anybody in the way goes with them.
// Marcel directs from behind, throwing breakfast. Everybody walks away from it.
import * as THREE from 'three';
import { Cat } from '../cat.js';
import { drawing } from '../props.js';
import { plain } from '../assets.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), aim = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rand = (a, b) => a + Math.random() * (b - a);
const plainCoat = { collar: null, socks: false, locket: false };
const FRENCH = [
  { fur: '#b8b2a6', warm: '#c9bfae', sheen: '#e6e0d4', eyes: '#7fa04a', hat: 'beret:red' },
  { fur: '#4a3a30', warm: '#6a503c', sheen: '#8a7a6a', eyes: '#c8a23a', hat: 'beret:navy' },
  { fur: '#c98a4a', warm: '#dba86a', sheen: '#e8c89a', eyes: '#8a9a3a', hat: 'beret:red' },
];
const ENGLISH = [
  { fur: '#d8d4cc', warm: '#e4dccc', sheen: '#f4f0e8', eyes: '#6a8ab0', hat: 'cap:grey', scarf: 'wool:oat' },
  { fur: '#6a6a6e', warm: '#7a7672', sheen: '#a8a8ac', eyes: '#a8a040', hat: 'cap:brown', scarf: 'wool:claret' },
];
const CRY = 8;      // seconds before they will charge again

// The two flags, worn on the tail.
const FLAGS = {
  france: (c, w, h) => { ['#1f3a8a', '#f2efe6', '#c22a34'].forEach((q, i) => { c.fillStyle = q; c.fillRect(i * w / 3, 0, w / 3 + 1, h); }); },
  england: (c, w, h) => { c.fillStyle = '#f2efe6'; c.fillRect(0, 0, w, h); c.fillStyle = '#c22a34'; c.fillRect(0, h * .4, w, h * .2); c.fillRect(w * .43, 0, w * .14, h); },
  truce: (c, w, h) => { c.fillStyle = '#f6f3ea'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9544e'; c.lineWidth = 4; c.strokeRect(14, 14, w - 28, h - 28); },   // one of the café's napkins
};
function flag(kind) {
  const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .3, 6), plain('#8a6a44', { roughness: .8 })); pole.position.y = .1; g.add(pole);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(.21, .14, 8, 1), plain('#ffffff', { map: drawing('duel-' + kind, 192, 128, FLAGS[kind]), side: THREE.DoubleSide, roughness: .95 })); cloth.position.set(.105, .175, 0); g.add(cloth);
  const at = cloth.geometry.attributes.position; g.userData.wave = (t) => { for (let i = 0; i < at.count; i++) at.setZ(i, Math.sin(t * 9 - at.getX(i) * 26) * .016 * (at.getX(i) / .21 + .5)); at.needsUpdate = true; };
  return g;
}

export class War {
  constructor(duel) {
    this.duel = duel; this.game = duel.game; this.scene = duel.level.scene; this.cats = []; this.flags = []; this.t = 0; const low = this.game.low;
    this.roll = [...FRENCH.slice(0, low ? 2 : 3).map((l, i) => ['fr', l, i]), ...ENGLISH.slice(0, low ? 1 : 2).map((l, i) => ['en', l, i])];
  }
  // Marcel's end of the ring is where the French come from.
  get side() { return this.duel.view; }
  gate(team, i = 0) { const [x0, z0, x1, z1] = this.duel.ring, s = team === 'fr' ? this.side : -this.side; return V(s > 0 ? x1 + .8 : x0 - .8, this.duel.y, (z0 + z1) / 2 + (i - .8) * .4); }

  // One cat at a time, during the speeches, because making one takes a moment. True when they are all here.
  muster() {
    const next = this.roll[this.cats.length]; if (!next) return true;
    const [team, look, i] = next, cat = new Cat({ ...plainCoat, tag: '#8f7a4a', ...look }), r = cat.root; r.scale.setScalar(team === 'fr' ? 1.02 : 1.06); r.userData.fur = r.userData.dynamic = r.userData.mover = true; r.visible = false; this.scene.add(r);
    const m = cat.model; for (const k of ['hairs', 'tufts']) if (m[k]) m[k].visible = false; if (m.coat) m.coat.geometry.instanceCount = Math.max(3, Math.round(m.coat.geometry.instanceCount * (this.game.low ? .35 : .6))); m.uniforms.uRoot.value.set(look.fur).multiplyScalar(.6); m.outfit.cross = false;
    const s = { team, i, cat, p: r.position, yaw: 0, state: 'off', t: 0, speed: 0 }; if (!i) this._flag(s, team === 'fr' ? 'france' : 'england'); this.cats.push(s); return this.cats.length === this.roll.length;
  }
  _flag(s, kind) { s.flag?.removeFromParent(); const f = s.flag = flag(kind); f.userData.dynamic = f.userData.mover = true; f.visible = false; this.scene.add(f); }
  of(team) { return this.cats.filter(s => s.team === team); }

  // The French are called up; the English wait to be asked.
  begin() {
    this.on = true; this.t = 0; this.called = false; this.cry = 0; this.turn = 1.2; this.shot = null; this.nextShot = 5; this.brawl = null; this.said = 0; this.home = false; while (!this.muster());
    for (const s of this.cats) { s.p.copy(this.gate(s.team, s.i)); s.yaw = this._in(s); s.out = 0; this._set(s, s.team === 'fr' ? 'wait' : 'off'); s.cat.root.rotation.set(0, s.yaw, 0); }
    this.fought = false; if (this.of('en').length > 1) this._set(this.of('fr')[0], 'post');
    if (!this.dust) this.dust = this._cloud();
  }
  _in(s) { return Math.PI / 2 * (s.team === 'fr' ? -this.side : this.side); }
  _set(s, state) { s.state = state; s.t = 0; s.hit = false; s.cat.root.visible = state !== 'off'; }

  // ---------- Pépin's part ----------
  // The nearest one he could be hitting.
  target(P, far = 1.2) { let best = null, d = far; for (const s of this.of('fr')) if (['run', 'wind', 'swipe'].includes(s.state)) { const q = flat(P, s.p); if (q < d) { d = q; best = s; } } return best; }
  slapped(P, yaw, reach) {
    const s = this.target(P, reach + .06); if (!s) return; let off = aim(P, s.p) - yaw; off = Math.atan2(Math.sin(off), Math.cos(off)); if (Math.abs(off) > 1.1) return;
    this.game.sound('slap'); this.duel.learn('horde'); this.game.havoc?.add('Sent one home', 15); this._fly(s, P); this._score();
  }
  // Home by air.
  _fly(s, from) {
    const a = aim(from, s.p); this._set(s, 'fly'); s.from = s.p.clone(); const g = this.gate('fr', s.i); s.to = V(g.x + this.side * .25, this.duel.y, clamp(s.p.z + Math.cos(a) * .5, g.z - .6, g.z + .6)); s.spin = Math.random() < .5 ? -1 : 1;
    this.duel.shake = .06; this.duel.fluff.burst(s.p, this.duel.y + .22, s.cat.look.fur, 9, from); this.game.sound('swish');
  }
  _score() { const D = this.duel; D.dignity--; if (D.dignity <= 0) D._won(); else { D.show(); if (D.dignity % 3 === 0) D.say(D.turnOf(['warFr1', 'warFr2', 'warFr3']), true); } }
  // The mark over a head, as over Marcel's: gold for one to slap, red when it is about to swipe.
  cue(cues, dt) {
    const D = this.duel, s = D.on && D.phase === 'fight' && !this.game.watch && this.target(this.game.player.pos, 1.0); if (!s) return cues.show(null);
    const wind = .62 / D.pace; cues.show(s.state === 'wind' ? 'mind' : 'open', s.p, .5, s.state === 'wind' ? Math.min(1, s.t / wind) : 0, dt);
  }
  // He has shouted.
  shout() {
    const G = this.game, D = this.duel; if (this.cry > 0) return; this.cry = CRY; this.ready = false; D.learn(this.called ? 'again' : 'war'); G.havoc?.add('Called for England', 25);
    if (!this.called) { this.called = true; G.lineQ = []; G.lineT = 0; D.later = { t: 1.3, key: 'warLate' }; }
    this.of('en').forEach((s, k) => { if (s.state !== 'brawl') { s.p.copy(this.gate('en', s.i)); this._set(s, 'queue'); s.wait = .15 + k * .45; s.lane = this.game.player.pos.z; } }); G.sound('ding');
  }
  watchCry() { return this.cry <= 0 && this.t > 1.6 && (!this.called || this.of('fr').filter(s => ['run', 'wind', 'swipe'].includes(s.state)).length > 1); }

  // ---------- everybody else's ----------
  update(dt) {
    if (!this.on) return; this.t += dt; const D = this.duel, G = this.game, P = G.player, fighting = D.phase === 'fight' && D.kind === 'war'; this.cry -= dt;
    if (fighting) {
      this.fought = true; if (this.called && this.cry <= 0 && !this.ready) { this.ready = true; D.tip('again', 'Moan again for another charge', 'M'); }
      if (this.t > 1.4 && !this.told) { this.told = true; D.tip('war', 'You’re outnumbered. Moan for help!', 'M'); }
      if (!this.called && this.t > 9) this.shout();
      if ((this.turn -= dt) < 0) { const busy = this.of('fr').filter(s => ['run', 'wind', 'swipe'].includes(s.state)).length, s = this.of('fr').find(q => q.state === 'wait' && q.t > .8); if (s && busy < (this.t > 10 ? 2 : 1)) { this._set(s, 'run'); this.turn = rand(.9, 1.6) / D.pace; if (busy < 1 && this.t > 3) D.tip('horde', 'Slap them before they swipe', 'E'); } else this.turn = .2; }
      this._breakfast(dt);
    } else if (this.fought && !this.home) { this.home = true; if (this.shot) { this.shot.o.removeFromParent(); this.shot = null; D.blob.visible = false; } this.rout(); }
    for (const s of this.cats) this._one(s, dt, fighting);
    if (this.dust) this._billow(dt);
    if (this.home && !D.on && (this.cats.every(s => s.state === 'off') || (this.gone = (this.gone || 0) + dt) > 14)) { this.gone = 0; this.clear(); }
  }
  _go(s, x, z, v, dt) { const q = V(x, 0, z), d = flat(s.p, q); if (d < .06) { s.speed = 0; return true; } const a = aim(s.p, q); s.yaw += clamp(Math.atan2(Math.sin(a - s.yaw), Math.cos(a - s.yaw)), -9 * dt, 9 * dt); s.speed += (v - s.speed) * Math.min(1, dt * 9); s.p.x += Math.sin(a) * Math.min(d, s.speed * dt); s.p.z += Math.cos(a) * Math.min(d, s.speed * dt); return false; }
  _one(s, dt, fighting) {
    if (s.state === 'off') { if (s.flag) s.flag.visible = false; return; }
    const D = this.duel, G = this.game, P = G.player, c = s.cat, y = D.y, face = (a, r = 8) => { s.yaw += clamp(Math.atan2(Math.sin(a - s.yaw), Math.cos(a - s.yaw)), -r * dt, r * dt); }; s.t += dt; s.speed *= Math.exp(-6 * dt); const d = flat(P.pos, s.p), g = this.gate(s.team, s.i); let roll = 0, air = false;
    if (s.state === 'wait') { face(aim(s.p, P.pos)); if (c.poseName !== 'arch') c.setPose('arch', 8); }
    else if (s.state === 'post') { // the first of the French, and whoever comes for him
      const [x0, z0, x1, z1] = D.ring, back = D.view < 0 ? z1 - .12 : z0 + .12, x = (x0 + x1) / 2 + .15; if (this._go(s, x, back, 1.5, dt)) { face(this._in(s)); if (c.poseName !== 'arch') c.setPose('arch', 8); } else if (c.poseName !== 'stand') c.setPose('stand', 8);
    } else if (s.state === 'run') { if (c.poseName !== 'stand') c.setPose('stand', 9); this._go(s, P.pos.x, P.pos.z, 1.9 * D.pace, dt); if (d < .5) { this._set(s, 'wind'); G.sound('hiss'); } else if (s.t > 5) this._set(s, 'back'); }
    else if (s.state === 'wind') { D.pose(c, 'wind', 14); face(aim(s.p, P.pos)); if (s.t > .62 / D.pace) { this._set(s, 'swipe'); G.sound('swish'); } }
    else if (s.state === 'swipe') { D.pose(c, 'slapR', 28); if (s.t > .1 && !s.hit) { s.hit = true; if (d < .62 && P.pos.y < y + .22) D._struck(s.p, .4); } if (s.t > .3) this._set(s, 'back'); }
    else if (s.state === 'back') { if (c.poseName !== 'stand') c.setPose('stand', 8); if (this._go(s, g.x, g.z, 1.6, dt)) this._set(s, fighting ? 'wait' : 'off'); }
    else if (s.state === 'fly') { const k = Math.min(1, s.t / .75); s.p.lerpVectors(s.from, s.to, k); s.p.y = y + 4 * .55 * k * (1 - k); s.yaw += dt * 11 * s.spin; D.pose(c, 'back', 16); air = true; if (k >= 1) { G.sound('thump'); P.dust.puff(this.scene, s.p, .6); s.p.y = y; this._set(s, 'down'); } }
    else if (s.state === 'down') { D.pose(c, 'flop', 9); if (s.t > 1.5) this._set(s, fighting ? 'wait' : 'back'); }
    else if (s.state === 'queue') { // manners first
      if (s.t < s.wait) { if (c.poseName !== 'sit') c.setPose('sit', 8); } else { const post = this.of('fr')[0]; this._set(s, s.i === 0 && post.state === 'post' ? 'fetch' : 'charge'); if (!s.i || this.of('en').length < 2) D.say(D.turnOf(['warCry', 'warCry2', 'warCry3']), true); }
    } else if (s.state === 'fetch') { const q = this.of('fr')[0]; if (c.poseName !== 'stand') c.setPose('stand', 9); this._go(s, q.p.x, q.p.z, 2.4, dt); this._bowl(s, fighting); if (flat(s.p, q.p) < .34) { this.brawl = { at: q.p.clone() }; this._set(s, 'brawl'); this._set(q, 'brawl'); G.sound('yowl'); } }
    else if (s.state === 'charge') { if (c.poseName !== 'stand') c.setPose('stand', 9); const far = this.gate('fr', 1); this._bowl(s, fighting); if (this._go(s, far.x, s.lane, 2.7, dt)) this._set(s, 'return'); }
    else if (s.state === 'return') { const back = this.gate('en', s.i); if (this._go(s, back.x, back.z, 1.5, dt)) { if (c.poseName !== 'proudSit') c.setPose('proudSit', 5); face(this._in(s)); } else if (c.poseName !== 'stand') c.setPose('stand', 8); }
    else if (s.state === 'brawl') { // round and round
      const b = this.brawl, a = this.t * 11 + (s.team === 'fr' ? Math.PI : 0); s.p.set(b.at.x + Math.sin(a) * .13, y + .05 + Math.abs(Math.sin(this.t * 8 + a)) * .1, b.at.z + Math.cos(a) * .1); s.yaw = a * 1.3; roll = Math.sin(this.t * 13 + a) * .8; D.pose(c, Math.sin(this.t * 7 + a) > 0 ? 'back' : 'slapR', 18); air = true;
      if (s.team === 'fr' && (this.puff = (this.puff || 0) - dt) < 0) { this.puff = .5; D.fluff.burst(b.at, y + .2, Math.random() < .5 ? c.look.fur : ENGLISH[0].fur, 4); if (Math.random() < .3) G.sound('slap'); }
    } else if (s.state === 'cheer') { if (c.poseName !== 'meow') c.setPose('meow', 6); face(aim(s.p, D.p)); if (s.t > 7) this._set(s, 'back'); }
    if (!air && s.state !== 'off') s.p.y = y; c.root.rotation.set(0, s.yaw, roll); c.update(dt, { speed: s.speed, air }); const U = c.model.uniforms; U.uLength.value = c.poseName === 'arch' ? .72 : .5;
    if (s.flag) { const f = s.flag, tail = c.model.bones.tail8; f.visible = c.root.visible; tail.getWorldPosition(f.position); f.position.y -= .03; f.rotation.set(0, D.view < 0 ? Math.PI : 0, Math.sin(this.t * 5) * .12); f.userData.wave(this.t); }
  }
  // An Englishman coming through.
  _bowl(s, fighting) { if (!fighting) return; for (const q of this.of('fr')) if (['run', 'wind', 'swipe'].includes(q.state) && flat(s.p, q.p) < .42) { this.game.sound('slap'); this._fly(q, s.p); this._score(); if (this.duel.phase !== 'fight') return; } }

  // Marcel's artillery: always all butter.
  _breakfast(dt) {
    const D = this.duel, G = this.game, P = G.player, S = this.shot;
    if (!S) { if ((this.nextShot -= dt) < 0) { const o = D.bake(); o.position.copy(D.p).setY(D.y + .35); this.shot = { o, t: 0, from: o.position.clone(), at: P.pos.clone().addScaledVector(P.forward, Math.min(.35, P.speed * .3)).setY(D.y) }; if (this.said++ % 2 === 0) D.say('duelThrow'); D.fling = .5; G.sound('swish'); } return; }
    S.t += dt; const k = Math.min(1, S.t / 1.05); S.o.position.lerpVectors(S.from, S.at, k); S.o.position.y = THREE.MathUtils.lerp(S.from.y, D.y + .02, k) + 4 * .5 * k * (1 - k); S.o.rotation.set(k * 9, k * 5, 0); D._shade(S.at, k);
    if (k >= 1) { D.blob.visible = false; G.sound('thump'); P.dust.puff(this.scene, S.at, .4); if (flat(P.pos, S.at) < .28 && P.pos.y < D.y + .2) D._struck(D.p, .35); D.bits.push({ o: S.o, v: V(rand(-.4, .4), 1.1, D.view * rand(.3, .7)), w: 7 }); this.litter = [...(this.litter || []), S.o]; if (this.litter.length > 4) { const o = this.litter.shift(); D.bits = D.bits.filter(b => b.o !== o); o.removeFromParent(); } this.shot = null; this.nextShot = rand(3.2, 5) / D.pace; }
  }

  // It is over, one way or the other.
  rout() {
    const won = this.duel.won && this.duel.phase !== 'lost', fr = this.of('fr'); this.brawl = null; if (won) this._flag(fr[0], 'truce');
    for (const s of this.cats) { s.p.y = this.duel.y; if (s.state === 'off') continue; if (won ? s.team === 'fr' : true) { if (s.state !== 'fly') this._set(s, 'back'); } else { s.p.copy(this.gate('en', s.i)); s.p.x += this.side * .55; this._set(s, 'cheer'); } }
    if (!won) for (const s of fr) if (s.state !== 'fly') { this._set(s, 'back'); }
  }
  // Everybody out of sight; also when the round is started again.
  clear() { this.on = false; this.told = false; for (const s of this.cats) { this._set(s, 'off'); if (s.flag) s.flag.visible = false; } this.of('fr').slice(0, 1).forEach(s => this._flag(s, 'france')); if (this.shot) { this.shot.o.removeFromParent(); this.shot = null; } if (this.dust) this.dust.visible = false; }

  // ---------- the cloud of dust ----------
  _cloud() {
    const map = drawing('duel-dust', 64, 64, (c) => { const q = c.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(.6, 'rgba(255,255,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); });
    const g = new THREE.Group(); g.userData.dynamic = true; for (let i = 0; i < (this.game.low ? 7 : 11); i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: this.duel.haze, transparent: true, opacity: .6, depthWrite: false })); s.userData.dynamic = true; g.add(s); } g.visible = false; this.scene.add(g); return g;
  }
  _billow() { const g = this.dust, b = this.brawl; g.visible = !!b; if (!b) return; g.position.set(b.at.x, this.duel.y + .14, b.at.z); g.children.forEach((s, i) => { const a = this.t * (1.5 + i % 3) + i * 2.4, r = .14 + .07 * Math.sin(this.t * 6 + i); s.position.set(Math.sin(a) * r * 1.5, Math.cos(a * 1.3) * r * .7, Math.cos(a) * r); s.scale.setScalar(.22 + .07 * Math.sin(this.t * 9 + i * 2)); }); }
}
