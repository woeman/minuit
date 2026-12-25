// Marcel: the café's cat, a blue-grey Chartreux with copper eyes, and the only one in the street who can answer back.
// He sits on his doorstep passing remarks. Come close and he strolls out into the way. Stare him out and he demands
// satisfaction, which is the duel in duel.js; walk off instead and he tells everybody where you are. Beaten, he leaves
// with a croissant on his head and has never met you. If he wins, he stays to enjoy it, and you can have another go.
import * as THREE from 'three';
import { Cat } from '../cat.js';
import { Duel } from './duel.js';

const LOOK = { fur: '#8f98a8', warm: '#979eab', sheen: '#c4ccd8', eyes: '#d9781a', collar: '#23345e', tag: '#8f7a4a', socks: false, locket: false, hat: 'beret:navy' };
const REMARKS = ['marcelShoes', 'marcelRain', 'marcelPigeon'];
const turnTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

export class Marcel {
  // seat: [x, z, degrees] his doorstep. off: [x, z] where he goes when he has lost.
  // ring, table: where they fight (see duel.js).
  constructor(game, level, { seat, off, ring, table }) {
    this.game = game; this.level = level; this.seat = seat; this.off = off;
    const c = this.cat = new Cat(LOOK); c.root.scale.set(1.26, 1.1, 1.14); c.root.userData.fur = c.root.userData.dynamic = c.root.userData.mover = true; level.scene.add(c.root);
    const m = c.model; for (const k of ['hairs', 'tufts']) if (m[k]) m[k].visible = false; m.collar?.scale.setScalar(.9); m.uniforms.uRoot.value.set(LOOK.fur).multiplyScalar(.72);   // a short, thick coat, like plush
    m.outfit.cross = false;   // he likes his beret
    if (m.coat) { const at = new THREE.Vector3(), eye = new THREE.Vector3(), all = m.coat.geometry.instanceCount; m.coat.onBeforeRender = (r, s, cam) => { const far = at.setFromMatrixPosition(c.root.matrixWorld).distanceTo(eye.setFromMatrixPosition(cam.matrixWorld)); m.coat.geometry.instanceCount = Math.max(3, Math.round(all * (game.low ? .5 : .8) * Math.min(1, 2 / far))); }; }
    c.setPose('sit', 50); this.p = c.root.position; this.length = .46; this.said = 0;
    this.spot = { pos: this.p, r: 1.35, label: 'Stare him out', once: false, used: false, fn: () => this.state === 'gloat' ? this.duel.start(this.duel.round) : this.stare() };
    this.duel = new Duel(this, { ring, table }); this.reset();
  }
  reset() {
    this.p.set(this.seat[0], this.level.world.groundAt(this.seat[0], this.seat[1], .1), this.seat[1]); this.yaw = this.seat[2] * Math.PI / 180; this.state = 'sit'; this.t = 0; this.speed = 0; this.look = 0; this.path = []; this.cat.setPose('sit', 50);
    if (this.game.stats?.duels && !this.beaten) { this.beaten = this.done = true; this.cat.setLook({ hat: null }); this.duel.crown(); }   // it has been settled already
  }
  get busy() { return this.state === 'stare' || this.duel.on; }

  stare() {
    const G = this.game, P = G.player; if (this.state !== 'face') return;
    this.state = 'stare'; this.t = 0; P.locked = true; P.speed = 0; P.yaw = Math.atan2(this.p.x - P.pos.x, this.p.z - P.pos.z); P.posed = true; G.cat.setPose('statue', 5); this.cat.setPose('statue', 5);
    // the two of them nose to nose, seen from the road side
    const a = P.pos, b = this.p, m = a.clone().lerp(b, .5), d = b.clone().sub(a).setY(0), far = Math.max(1.0, d.length() * .95 + .4), W = this.level.world, side = Math.atan2(-d.z, d.x);
    let n = null; for (const k of [0, .3, -.3, .6, -.6, .9, -.9]) for (const s of [Math.PI, 0]) { const q = new THREE.Vector3(Math.sin(side + s + k), 0, Math.cos(side + s + k)), at = m.clone().addScaledVector(q, far).setY(.3); if (!n && at.z < .1 && !W.blocked(at.x, at.z, .1, .16, .5) && W.lineClear(at, m.clone().setY(.25))) n = q; }
    if (n) G.camShot([m.x + n.x * far, .30, m.z + n.z * far], [m.x, .235, m.z], { slide: [-n.x * .5, 0, -n.z * .5] }); G.sound('growl');
  }
  _release() { const G = this.game; if (G.mode === 'play') { G.rig.fixed = null; G.rig.snap(G.player); } G.player.locked = false; G.player.posed = false; }

  // The duel is over. Either way he has something to be getting on with.
  after(won) {
    this.t = 0; this.speed = 0; this.yaw = this.duel.yaw; this.p.y = 0; this.cat.root.rotation.x = 0; this.done = won;
    if (won) { this.beaten = true; this.state = 'leave'; this.path = [[-2.9, -1.95], [-3.4, -.04], ...this.off.slice(-1)].map(q => new THREE.Vector3(q[0], 0, q[1])); this.cat.setPose('proud', 5); this.game.say('duelWon'); }
    else { this.state = 'gloat'; const P = this.game.player.pos, [x0, , x1] = this.duel.ring; if (this.duel.round === 2) this.p.set(P.x < (x0 + x1) / 2 ? P.x + 1 : P.x - 1, 0, -1.9);   // down off the table while nobody is looking
      this.cat.setPose('groom', 4); }
  }
  coat() { const c = this.cat, U = c.model.uniforms; if (U) { U.uLength.value = this.length * (c.poseName === 'arch' ? 1.5 : 1); U.uPupil.value = Math.min(U.uPupil.value, .3); } }

  // He heard Pépin having a moan.
  heard() { if (this.duel.on) this.duel.shout(); else if (this.state === 'face' && !this.accent) { this.accent = true; this.game.say('marcelAccent', { quiet: true }); } }

  update(dt) {
    if (this.duel.on) { if (this.game.mode === 'play') this.duel.update(dt); return; }
    this.duel._props(dt);
    const G = this.game, P = G.player, c = this.cat, d = Math.hypot(P.pos.x - this.p.x, P.pos.z - this.p.z), free = G.mode === 'play' && !G.carrying && !P.hidden; this.t += dt; let want = this.yaw, speed = 0;
    if (this.state === 'stare' && G.mode !== 'play') { P.locked = false; this.state = 'sit'; this.done = true; this.asked = false; }
    if (this.state === 'sit') {
      if (this.t > 6) { this.t = 0; c.setPose({ sit: 'groom', groom: 'proudSit', proudSit: 'scorn' }[c.poseName] || 'sit', 3); }
      if (free && !this.done && d < 6 && d > 3.1 && this.said < REMARKS.length && this.t > 2 && !G.talking && !(this.cool > 0)) { this.cool = 11; G.say(REMARKS[this.said++]); }
      this.cool -= dt;
      if (this.beaten && free && d < 1.5 && !this.never && !G.talking) { this.never = true; c.setPose('scorn', 4); G.say('marcelNever'); }
      if (free && !this.done && d < 2.9 && P.pos.z > -3.6) { this.state = 'strut'; this.t = 0; c.setPose('proud', 5); G.say('marcel1'); this.block = new THREE.Vector3(Math.min(2.2, Math.max(1.55, P.pos.x + .9)), 0, Math.min(-.75, Math.max(-1.75, P.pos.z))); }
    } else if (this.state === 'strut') { // off his step and into the way, in his own time
      const q = this.block, far = Math.hypot(q.x - this.p.x, q.z - this.p.z); want = far > .1 ? Math.atan2(q.x - this.p.x, q.z - this.p.z) : Math.atan2(P.pos.x - this.p.x, P.pos.z - this.p.z);
      if (far > .1 && this.t < 5 && d > .5) speed = .62; else { this.state = 'face'; this.t = 0; c.setPose('statue', 5); }
    } else if (this.state === 'face') {
      want = Math.atan2(P.pos.x - this.p.x, P.pos.z - this.p.z); if (this.t > 1.2 && d < .75 && c.poseName !== 'arch') { c.setPose('arch', 9); G.sound('hiss'); }
      if (!this.second && this.t > 9 && d < 2 && !G.talking) { this.second = true; G.say('marcel2'); }
      if (free && this.t > 2 && d > 3) { // he has walked off: tell on him
        this.state = 'tell'; this.t = 0; c.setPose('meow', 8); G.sound('yowl'); G.say('marcelTell'); this.done = true; this.onTell?.();
      }
    } else if (this.state === 'tell') { want = Math.atan2(P.pos.x - this.p.x, P.pos.z - this.p.z); if (this.t > 2.4) { this.state = 'sit'; this.t = 0; c.setPose('sit', 3); } }
    else if (this.state === 'stare') {
      want = Math.atan2(P.pos.x - this.p.x, P.pos.z - this.p.z);
      if (this.t > 1.3 && this.t - dt <= 1.3) G.cat.setPose('sulk', 2.5); if (this.t > 2.4) this.look += (.95 - this.look) * Math.min(1, dt * 3.2);   // his eyes slide away first
      if (this.t > 3.1 && this.t - dt <= 3.1) { c.setPose('groom', 5); G.say('marcelLost'); G.cat.setPose('scorn', 3); this.onLost?.(); }
      // which is an insult, and there is only one answer to an insult: one pat on the nose, and seconds at dawn
      if (this.t > 5 && !this.asked && !G.talking) { this.asked = this.t; }
      if (this.asked) { const k = this.t - this.asked; this.look *= 1 - Math.min(1, dt * 8);
        if (k < .7) { c.setPose('statue', 8); } else if (k < 1.0) { if (!this.patted) { this.patted = true; c.setPose('statue', 8); this.duel.pat(); G.cat.setPose('tilt', 9); } } else if (!this.dared) { this.dared = true; c.setPose('proudSit', 6); G.say('duelAsk'); }
        else if (k > 2 && !G.talking || k > 9) { this.asked = this.patted = this.dared = false; this._release(); this.look = 0; this.state = 'duel'; this.duel.start(0); return; } }
    } else if (this.state === 'gloat') {
      want = Math.atan2(P.pos.x - this.p.x, P.pos.z - this.p.z); if (this.t > 5) { this.t = 1; c.setPose(c.poseName === 'groom' ? 'proudSit' : 'groom', 3); }
      if (free && G.watch && this.t > 1.5) { this.duel.start(this.duel.round); return; }
      if (free && this.t > 1 && d > 3.4) { this.state = 'tell'; this.t = 0; this.done = true; c.setPose('meow', 8); G.sound('yowl'); G.say('marcelTell'); this.onTell?.(); }
    } else if (this.state === 'leave') {
      this.look *= 1 - Math.min(1, dt * 3); const q = this.path[0]; if (!q) { this.state = this.beaten ? 'sit' : 'back'; this.t = 0; c.setPose('loaf', 2); } else { want = Math.atan2(q.x - this.p.x, q.z - this.p.z); if (Math.hypot(q.x - this.p.x, q.z - this.p.z) < .08) this.path.shift(); else speed = .62; }
    }
    this.spot.used = !(this.state === 'face' && this.t > .6 || this.state === 'gloat' && this.t > .6); this.spot.label = this.state === 'gloat' ? 'Have another go at him' : 'Stare him out';
    this.speed += (speed - this.speed) * Math.min(1, dt * 6); const turn = turnTo(this.yaw, want), step = Math.max(-dt * 5, Math.min(dt * 5, turn)); this.yaw += step;
    if (this.speed > .01) { this.p.x += Math.sin(this.yaw) * this.speed * dt; this.p.z += Math.cos(this.yaw) * this.speed * dt; }
    c.root.visible = d < (G.low ? 11 : 20); c.root.rotation.y = this.yaw; if (!c.root.visible) return;
    c.update(dt, { speed: this.speed, look: this.look, turn: dt ? step / dt : 0 }); this.coat();
  }
}
