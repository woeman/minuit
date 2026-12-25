// Marcel: the café's cat, a blue-grey Chartreux with copper eyes, and the only one in the street who can answer back.
// He sits on his doorstep passing remarks. Come close and he strolls out into the way. Stare him out and he demands
// satisfaction, which is the duel in duel.js; walk off instead and he tells everybody where you are. Beaten, he leaves
// with a croissant on his head and has never met you. If he wins, he stays to enjoy it, and you can have another go.
// He turns up in later escapes too (visit(), below), and he remembers: js/record.js keeps who won last, and how often he
// has lost. He wears a croissant for each time, and has got a little quicker. If he won last, he has his beret and his pride.
import * as THREE from 'three';
import { Cat } from '../cat.js';
import { Duel } from './duel.js';
import { record } from '../record.js';

const LOOK = { fur: '#8f98a8', warm: '#979eab', sheen: '#c4ccd8', eyes: '#d9781a', collar: '#23345e', tag: '#8f7a4a', socks: false, locket: false, hat: 'beret:navy' };
const REMARKS = ['marcelShoes', 'marcelRain', 'marcelPigeon'];
const turnTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

export class Marcel {
  // seat: [x, z, degrees] his doorstep. off: [[x, z]...] the way he goes when he has lost, and the last is where he stays.
  // way: [x0, z0, x1, z1] where he may stand to be in Pépin's way. near(p): whether Pépin is somewhere he would bother.
  // says: what he passes remarks with from his seat. mine: his second line, face to face. The rest is about the duel (duel.js).
  constructor(game, level, { seat, off, way, near = () => true, says = REMARKS, mine = null, ...duel }) {
    this.game = game; this.level = level; this.seat = seat; this.off = off; this.way = way; this.near = near; this.says = says; this.mine = mine;
    const c = this.cat = new Cat(LOOK); c.root.scale.set(1.26, 1.1, 1.14); c.root.userData.fur = c.root.userData.dynamic = c.root.userData.mover = true; level.scene.add(c.root);
    const m = c.model; for (const k of ['hairs', 'tufts']) if (m[k]) m[k].visible = false; m.collar?.scale.setScalar(.9); m.uniforms.uRoot.value.set(LOOK.fur).multiplyScalar(.72);   // a short, thick coat, like plush
    m.outfit.cross = false;   // he likes his beret
    if (m.coat) { const at = new THREE.Vector3(), eye = new THREE.Vector3(), all = m.coat.geometry.instanceCount; m.coat.onBeforeRender = (r, s, cam) => { const far = at.setFromMatrixPosition(c.root.matrixWorld).distanceTo(eye.setFromMatrixPosition(cam.matrixWorld)); m.coat.geometry.instanceCount = Math.max(3, Math.round(all * (game.low ? .5 : .8) * Math.min(1, 2 / far))); }; }
    c.setPose('sit', 50); this.p = c.root.position; this.length = .46; this.said = 0;
    this.spot = { pos: this.p, r: 1.35, label: 'Stare him out', once: false, used: true, fn: () => this.state === 'gloat' ? this.duel.start(this.duel.round) : this.stare() };
    this.duel = new Duel(this, duel); this.wins = 0; this.last = ''; this.reset();
  }
  reset() {
    this.p.set(this.seat[0], this.level.world.groundAt(this.seat[0], this.seat[1], this.duel.y + .1), this.seat[1]); this.yaw = this.seat[2] * Math.PI / 180; this.state = 'sit'; this.t = 0; this.speed = 0; this.look = 0; this.path = []; this.cat.setPose('sit', 50);
    const S = this.game.stats, D = record.data; this.wins = Math.max(this.wins, D.duels, S?.duels || 0); this.last = S?.marcel || this.last || D.marcel;
    if (S?.duels) this.beaten = this.done = true;   // it has been settled already, this time out
    this.dress();
  }
  get met() { return !!this.last; }
  // His beret, if he won or they have never fought. Otherwise what he has been left with.
  dress() { const lost = this.last === 'lost'; this.cat.setLook({ hat: lost ? null : LOOK.hat }); this.duel.wear(lost ? Math.min(3, this.wins) : 0); }
  get busy() { return this.state === 'stare' || this.duel.on; }

  stare() {
    const G = this.game, P = G.player; if (this.state !== 'face') return;
    G.lure?.off(); this.state = 'stare'; this.t = 0; this.asked = this.patted = this.dared = false; P.locked = true; P.speed = 0; P.yaw = Math.atan2(this.p.x - P.pos.x, this.p.z - P.pos.z); P.posed = true; G.cat.setPose('statue', 5); this.cat.setPose('statue', 5);
    // the two of them nose to nose, seen from the side the duel is seen from
    const a = P.pos, b = this.p, y = this.duel.y, m = a.clone().lerp(b, .5), d = b.clone().sub(a).setY(0), far = Math.max(1.0, d.length() * .95 + .4, (d.length() / 2 + .36) / (Math.tan(G.camera.fov * Math.PI / 360) * G.camera.aspect)), W = this.level.world, side = Math.atan2(-d.z, d.x);
    let n = null; for (const k of [0, .3, -.3, .6, -.6, .9, -.9]) for (const s of [Math.PI, 0]) { const q = new THREE.Vector3(Math.sin(side + s + k), 0, Math.cos(side + s + k)), at = m.clone().addScaledVector(q, far).setY(y + .3); if (!n && q.z * this.duel.view > -.05 && !W.blocked(at.x, at.z, y + .1, .16, .5) && W.lineClear(at, m.clone().setY(y + .25))) n = q; }
    if (n) G.camShot([m.x + n.x * far, y + .30, m.z + n.z * far], [m.x, y + .235, m.z], { slide: [-n.x * .5, 0, -n.z * .5] }); G.sound('growl');
  }
  _release() { const G = this.game; if (G.mode === 'play') { G.rig.fixed = null; G.rig.snap(G.player); } G.player.locked = false; G.player.posed = false; }

  // The duel is over. Either way he has something to be getting on with.
  after(won) {
    this.t = 0; this.speed = 0; this.yaw = this.duel.yaw; this.p.y = this.duel.y; this.cat.root.rotation.x = 0; this.done = won; this.last = this.game.stats.marcel = won ? 'lost' : 'won';
    if (won) { this.beaten = true; this.wins++; this.state = 'leave'; this.path = this.off.map(q => new THREE.Vector3(q[0], 0, q[1])); this.cat.setPose('proud', 5); this.game.say(this.wins > 1 ? 'duelWonAgain' : 'duelWon'); }
    else { this.state = 'gloat'; this.cat.setPose('groom', 4); }
  }
  greeting() {
    if (!this.met) return 'marcel1'; if (this.last === 'won') return 'marcelGloat';
    return ['marcelAgain', 'marcelFashion', 'marcelThree'][Math.min(3, this.wins) - 1] || 'marcelAgain';
  }
  coat() { const c = this.cat, U = c.model.uniforms; if (U) { U.uLength.value = this.length * (c.poseName === 'arch' ? 1.5 : 1); U.uPupil.value = Math.min(U.uPupil.value, .3); } }

  // Heads turn, and a mime who hears it comes to see.
  tell() { this.onTell?.(); this.game.senses?.noise(7, this.p); }

  // He heard Pépin having a moan.
  heard() { if (this.duel.on) this.duel.shout(); else if (this.state === 'face' && !this.accent) { this.accent = true; this.game.say('marcelAccent', { quiet: true }); } }

  update(dt) {
    if (this.duel.on) { if (this.game.mode === 'play') this.duel.update(dt); return; }
    this.duel._props(dt);
    const G = this.game, P = G.player, c = this.cat, d = Math.hypot(P.pos.x - this.p.x, P.pos.z - this.p.z), free = G.mode === 'play' && !G.carrying && !P.hidden; this.t += dt; let want = this.yaw, speed = 0;
    if (this.state === 'stare' && G.mode !== 'play') { P.locked = false; this.state = 'sit'; this.done = true; this.asked = false; }
    if (this.state === 'sit') {
      if (this.t > 6) { this.t = 0; c.setPose({ sit: 'groom', groom: 'proudSit', proudSit: 'scorn' }[c.poseName] || 'sit', 3); }
      if (free && !this.done && d < 6 && d > 3.1 && this.said < this.says.length && this.t > 2 && !G.talking && !(this.cool > 0)) { this.cool = 11; G.say(this.says[this.said++]); }
      this.cool -= dt;
      if (this.beaten && free && d < 1.5 && !this.never && !G.talking) { this.never = true; c.setPose('scorn', 4); G.say('marcelNever'); }
      if (free && !this.done && d < 2.9 && Math.abs(P.pos.y - this.p.y) < .3 && this.near(P.pos)) { const [x0, z0, x1, z1] = this.way, s = Math.sign(this.p.x - P.pos.x) || 1; this.state = 'strut'; this.t = 0; c.setPose('proud', 5); G.say(this.greeting()); this.block = new THREE.Vector3(Math.min(x1, Math.max(x0, P.pos.x + s * .9)), 0, Math.min(z1, Math.max(z0, P.pos.z))); }
    } else if (this.state === 'strut') { // off his step and into the way, in his own time
      const q = this.block, far = Math.hypot(q.x - this.p.x, q.z - this.p.z); want = far > .1 ? Math.atan2(q.x - this.p.x, q.z - this.p.z) : Math.atan2(P.pos.x - this.p.x, P.pos.z - this.p.z);
      if (far > .1 && this.t < 5 && d > .5) speed = .62; else { this.state = 'face'; this.t = 0; c.setPose('statue', 5); }
    } else if (this.state === 'face') {
      want = Math.atan2(P.pos.x - this.p.x, P.pos.z - this.p.z); if (this.t > 1.2 && d < .75 && c.poseName !== 'arch') { c.setPose('arch', 9); G.sound('hiss'); }
      if (!this.second && this.mine && this.t > 9 && d < 2 && !G.talking) { this.second = true; G.say(this.mine); }
      if (free && this.t > 2 && d > 3) { // he has walked off: tell on him
        this.state = 'tell'; this.t = 0; c.setPose('meow', 8); G.sound('yowl'); G.say('marcelTell'); this.done = true; this.tell();
      }
    } else if (this.state === 'tell') { want = Math.atan2(P.pos.x - this.p.x, P.pos.z - this.p.z); if (this.t > 2.4) { this.state = 'sit'; this.t = 0; c.setPose('sit', 3); } }
    else if (this.state === 'stare') {
      want = Math.atan2(P.pos.x - this.p.x, P.pos.z - this.p.z);
      if (this.met && !this.asked) { if (this.t > 1.2) this.asked = this.t; }   // they know how this goes
      else if (!this.met) {
      if (this.t > 1.3 && this.t - dt <= 1.3) G.cat.setPose('sulk', 2.5); if (this.t > 2.4) this.look += (.95 - this.look) * Math.min(1, dt * 3.2);   // his eyes slide away first
      if (this.t > 3.1 && this.t - dt <= 3.1) { c.setPose('groom', 5); G.say('marcelLost'); G.cat.setPose('scorn', 3); this.onLost?.(); }
      // which is an insult, and there is only one answer to an insult: one pat on the nose, and seconds at dawn
      if (this.t > 5 && !this.asked && !G.talking) { this.asked = this.t; }
      }
      if (this.asked) { const k = this.t - this.asked; this.look *= 1 - Math.min(1, dt * 8);
        if (k < .7) { c.setPose('statue', 8); } else if (k < 1.0) { if (!this.patted) { this.patted = true; c.setPose('statue', 8); this.duel.pat(); G.cat.setPose('tilt', 9); } } else if (!this.dared) { this.dared = true; c.setPose('proudSit', 6); G.say(!this.met ? 'duelAsk' : this.last === 'lost' ? 'revancheAsk' : 'revancheMore'); }
        else if (k > 2 && !G.talking || k > 9) { this.asked = this.patted = this.dared = false; this._release(); this.look = 0; this.state = 'duel'; this.duel.start(0); return; } }
    } else if (this.state === 'gloat') {
      want = Math.atan2(P.pos.x - this.p.x, P.pos.z - this.p.z); if (this.t > 5) { this.t = 1; c.setPose(c.poseName === 'groom' ? 'proudSit' : 'groom', 3); }
      if (free && G.watch && this.t > 1.5) { this.duel.start(this.duel.round); return; }
      if (free && this.t > 1 && d > 3.4) { this.state = 'tell'; this.t = 0; this.done = true; c.setPose('meow', 8); G.sound('yowl'); G.say('marcelTell'); this.tell(); }
    } else if (this.state === 'leave') {
      this.look *= 1 - Math.min(1, dt * 3); const q = this.path[0]; if (!q) { this.state = this.beaten ? 'sit' : 'back'; this.t = 0; c.setPose('loaf', 2); } else { want = Math.atan2(q.x - this.p.x, q.z - this.p.z); if (Math.hypot(q.x - this.p.x, q.z - this.p.z) < .08) this.path.shift(); else speed = .62; }
    }
    this.spot.used = !(this.state === 'face' && this.t > .6 || this.state === 'gloat' && this.t > .6); this.spot.label = this.state === 'gloat' ? 'Have another go at him' : !this.met ? 'Stare him out' : this.last === 'lost' ? 'Give him a rematch' : 'Get your own back';
    this.speed += (speed - this.speed) * Math.min(1, dt * 6); const turn = turnTo(this.yaw, want), step = Math.max(-dt * 5, Math.min(dt * 5, turn)); this.yaw += step;
    if (this.speed > .01) { this.p.x += Math.sin(this.yaw) * this.speed * dt; this.p.z += Math.cos(this.yaw) * this.speed * dt; }
    c.root.visible = d < (G.low ? 11 : 20); c.root.rotation.y = this.yaw; if (!c.root.visible) return;
    c.update(dt, { speed: this.speed, look: this.look, turn: dt ? step / dt : 0 }); this.coat();
  }
}

// Puts him in a level that has no street life of its own. The level calls update() on what comes back.
export function visit(game, level, o) {
  const m = new Marcel(game, level, o), L = level.life || (level.life = { leave() { } }), heard = L.heard;
  L.marcel = m; L.heard = function () { heard?.call(this); m.heard(); }; (level.spots || (level.spots = [])).push(m.spot);
  m.onLost = () => { game.stats.stared = (game.stats.stared || 0) + 1; }; return m;
}
// Watch-me-play, once Pépin is near him: have it out, and win.
export const seeOff = (m) => [{ until: () => m.done || !m.spot.used, timeout: 8 }, { act: true }, { wait: .3 }, { until: g => !m.busy && !g.player.locked && m.state !== 'gloat' }, { wait: 1.6 }];
