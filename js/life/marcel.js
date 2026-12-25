// Marcel: the café's cat, a blue-grey Chartreux with copper eyes, and the only one in the street who can answer back.
// He hates Pépin. He glares and growls from his doorstep, and if Pépin comes near he storms out, screaming, and starts a
// fight: the duel in duel.js. Run for it and he chases, then tells everybody where you are. Beaten, he leaves with a
// croissant on his head and swears revenge. If he wins, he stays to enjoy it, and you can have another go or walk away.
// He turns up in later escapes too (visit(), below), and he remembers: js/record.js keeps who won last, and how often he
// has lost. He wears a croissant for each time, and has got a little quicker. If he won last, he has his beret and his pride.
import * as THREE from 'three';
import { Cat } from '../cat.js';
import { Duel } from './duel.js';
import { record } from '../record.js';

const LOOK = { fur: '#8f98a8', warm: '#979eab', sheen: '#c4ccd8', eyes: '#d9781a', collar: '#23345e', tag: '#8f7a4a', socks: false, locket: false, hat: 'beret:navy' };
const REMARKS = ['marcel1', 'hateSmell', 'hateEars'];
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
    this.cool = this.rest = 0; this.duel = new Duel(this, duel); this.wins = 0; this.last = ''; this.reset();
  }
  reset() {
    this.p.set(this.seat[0], this.level.world.groundAt(this.seat[0], this.seat[1], this.duel.y + .1), this.seat[1]); this.yaw = this.seat[2] * Math.PI / 180; this.state = 'sit'; this.t = 0; this.speed = 0; this.look = 0; this.rest = this.chased = 0; this.path = []; this.cat.setPose('sit', 50);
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
    G.lure?.off(); this.state = 'stare'; this.t = 0; this.asked = 0; this.hit = this.dared = false; P.locked = true; P.speed = 0; P.yaw = Math.atan2(this.p.x - P.pos.x, this.p.z - P.pos.z); P.posed = true; G.cat.setPose('statue', 5); this.cat.setPose('glare', 9);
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
    if (!this.met) return 'hateFirst'; if (this.last === 'won') return 'marcelGloat';
    return ['marcelAgain', 'marcelFashion', 'marcelThree'][Math.min(3, this.wins) - 1] || 'marcelAgain';
  }
  coat() { const c = this.cat, U = c.model.uniforms; if (U) { U.uLength.value = this.length * (c.poseName === 'arch' ? 1.5 : 1); U.uPupil.value = Math.min(U.uPupil.value, .3); } }

  // Heads turn, and a mime who hears it comes to see.
  tell() { this.onTell?.(); this.game.senses?.noise(7, this.p); }

  // He heard Pépin having a moan.
  heard() { if (this.duel.on) this.duel.shout(); else if (this.state === 'face' && !this.accent) { this.accent = true; this.game.say('marcelAccent', { quiet: true }); } }

  update(dt) {
    if (this.duel.on) { if (this.game.mode === 'play') this.duel.update(dt); return; }
    this.duel._props(dt); this.duel.war?.update(dt);   // his army may still be going home
    const G = this.game, P = G.player, c = this.cat, d = Math.hypot(P.pos.x - this.p.x, P.pos.z - this.p.z), free = G.mode === 'play' && !G.carrying && !P.hidden; this.t += dt; let want = this.yaw, speed = 0;
    const at = Math.atan2(P.pos.x - this.p.x, P.pos.z - this.p.z), ready = free && !P.locked && !this.done && Math.abs(P.pos.y - this.p.y) < .3 && this.near(P.pos); this.cool -= dt;
    if (this.state === 'stare' && G.mode !== 'play') { P.locked = false; this.state = 'sit'; this.done = true; this.asked = 0; }
    if (this.state === 'sit') {
      const foe = free && !this.done && d < 6.5; if (foe) { want = at; if (c.poseName !== 'glare') c.setPose('glare', 4); } else if (this.t > 6) { this.t = 0; c.setPose({ sit: 'groom', groom: 'proudSit', proudSit: 'scorn' }[c.poseName] || 'sit', 3); }   // he doesn't take his eyes off him
      if (foe && d > 3.6 && this.said < this.says.length && this.t > 1 && !G.talking && !(this.cool > 0)) { this.cool = 8; G.sound('growl'); G.say(this.says[this.said++]); }
      if (this.beaten && free && d < 1.5 && !this.never && !G.talking) { this.never = true; c.setPose('scorn', 4); G.say('hateLater'); }
      if (ready && d < 3.4 && !(this.rest > 0)) { this.state = 'storm'; this.t = 0; c.setPose('arch', 14); G.sound('yowl'); G.lineQ = []; G.lineT = 0; G.say(this.greeting()); }
      this.rest -= dt;
    } else if (this.state === 'storm') { // up on his toes, twice the size, and then straight at him
      want = at; const [x0, z0, x1, z1] = this.way, x = Math.min(x1, Math.max(x0, P.pos.x + Math.sign(this.p.x - P.pos.x) * .3)), z = Math.min(z1, Math.max(z0, P.pos.z)), far = Math.hypot(x - this.p.x, z - this.p.z);
      if (this.t > .45) { if (d > .72 && far > .1) { want = Math.atan2(x - this.p.x, z - this.p.z); speed = 1.9; if (c.poseName !== 'stand') c.setPose('stand', 9); } else { this.state = 'face'; this.t = 0; c.setPose('arch', 12); G.sound('hiss'); } }
      if (this.t > 3.2) { this.state = 'face'; this.t = 0; c.setPose('arch', 12); }
    } else if (this.state === 'face') {
      want = at; if (c.poseName !== 'arch') c.setPose('arch', 10);
      if (!this.second && this.mine && this.t > 5 && d < 2 && !G.talking) { this.second = true; G.say(this.mine); }
      if (ready && P.grounded && d < 1.9 && this.t > .9 && !P.sprinting && (!G.talking || this.t > 2.4)) this.stare();   // there is no getting out of it
      else if (free && this.t > .8 && d > 1.9 && d < 3.4 && (this.chased = (this.chased || 0) + 1) < 4) { this.state = 'storm'; this.t = .3; }
      else if (free && this.t > 1.2 && d > 2.6) { // he has got away: tell on him, and be ready for the next time
        this.state = 'tell'; this.t = 0; c.setPose('meow', 8); G.sound('yowl'); G.say('marcelTell'); this.tell(); this.rest = 9; this.chased = 0;
      }
    } else if (this.state === 'tell') { want = at; if (this.t > 2.4) { this.t = 0; if (this.done) { this.state = 'sit'; c.setPose('sit', 3); } else { this.state = 'home'; c.setPose('stand', 6); } } }
    else if (this.state === 'home') { const [x, z, a] = this.seat; if (Math.hypot(x - this.p.x, z - this.p.z) > .1 && this.t < 8) { want = Math.atan2(x - this.p.x, z - this.p.z); speed = .9; } else { this.p.x = x; this.p.z = z; want = a * Math.PI / 180; this.state = 'sit'; this.t = 0; c.setPose('glare', 4); } }
    else if (this.state === 'stare') {
      want = at;
      if (this.met && !this.asked) { if (this.t > .7) this.asked = this.t; }   // they know how this goes
      else if (!this.met && !this.asked) { // nose to nose, and his eyes slide away first. He takes it badly
        if (this.t > .8 && this.t - dt <= .8) G.cat.setPose('sulk', 2.5); if (this.t > 1.6) this.look += (.95 - this.look) * Math.min(1, dt * 4);
        if (this.t > 2.6 && this.t - dt <= 2.6) { this.look = 0; c.setPose('arch', 16); G.say('hateLooked', { now: true }); G.sound('hiss'); this.onLost?.(); }
        if (this.t > 3.6 && (!G.talking || this.t > 9)) this.asked = this.t;
      }
      if (this.asked) { const k = this.t - this.asked; this.look *= 1 - Math.min(1, dt * 8);
        if (k > .25 && !this.hit) { this.hit = true; this.duel.smack(); } if (k > .55 && !this.dared) { this.dared = true; c.setPose('arch', 14); G.cat.setPose('tilt', 7); G.say(!this.met ? 'hateAsk' : this.last === 'lost' ? 'revancheAsk' : 'revancheMore'); }
        if (k > 1.6 && !G.talking || k > 9) { this.asked = 0; this._release(); this.look = 0; this.state = 'duel'; this.duel.start(0); return; } }
    } else if (this.state === 'gloat') {
      want = Math.atan2(P.pos.x - this.p.x, P.pos.z - this.p.z); if (this.t > 5) { this.t = 1; c.setPose(c.poseName === 'groom' ? 'proudSit' : 'groom', 3); }
      if (free && G.watch && this.t > 1.5) { this.duel.start(this.duel.round); return; }
      if (free && this.t > 1 && d > 3.4) { this.state = 'tell'; this.t = 0; this.done = true; c.setPose('meow', 8); G.sound('yowl'); G.say('marcelTell'); this.tell(); }
    } else if (this.state === 'leave') {
      this.look *= 1 - Math.min(1, dt * 3); const q = this.path[0]; if (!q) { this.state = this.beaten ? 'sit' : 'back'; this.t = 0; c.setPose('loaf', 2); } else { want = Math.atan2(q.x - this.p.x, q.z - this.p.z); if (Math.hypot(q.x - this.p.x, q.z - this.p.z) < .08) this.path.shift(); else speed = .62; }
    }
    this.spot.used = !(this.state === 'face' && this.t > .6 || this.state === 'gloat' && this.t > .6); this.spot.label = this.state === 'gloat' ? 'Have another go at him' : !this.met ? 'Stare him out' : this.last === 'lost' ? 'Give him a rematch' : 'Get your own back';
    this.speed += (speed - this.speed) * Math.min(1, dt * 6); const turn = turnTo(this.yaw, want), step = Math.max(-dt * 8, Math.min(dt * 8, turn)); this.yaw += step;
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
