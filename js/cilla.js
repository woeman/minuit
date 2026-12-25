// Cilla: a ginger cat from Liverpool who wants to go home too. She is shut in a basket until Pépin lets her out;
// then she comes along behind him, and says so. Her words, and her name, are in lines-cilla.js.
import * as THREE from 'three';
import { Cat } from './cat.js';
import { BANTER, REPLIES, JUDGE_TOO } from './lines-cilla.js';

export const CILLA_LOOK = {
  fur: '#c8772e', warm: '#e0a052', sheen: '#e8b888', eyes: '#98a34e', collar: null, tag: '#c9a24c', socks: false, locket: false,
  scarf: 'reds:red', pupil: .68, grump: .1, tabby: { stripe: '#8f3f10', cream: '#f0dcc0', nose: '#d08a80', root: .45 }, calm: [.6, .16, .75, .3],
};
const turnTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const HEEL = .62;   // how far behind him she walks

export class Cilla {
  // home: [x, z, degrees], where she starts, in her basket
  constructor(game, level, home) {
    this.game = game; this.level = level; this.home = home;
    const c = this.cat = new Cat(CILLA_LOOK); c.root.scale.set(.86, .93, .92);   // smaller and finer than he is
    c.root.userData.fur = c.root.userData.dynamic = c.root.userData.mover = true; level.scene.add(c.root); this.p = c.root.position;
    this.reset();
  }
  reset() {
    const [x, z, a] = this.home; if (this.cat.root.parent !== this.level.scene) this.level.scene.add(this.cat.root);
    this.p.set(x, this.level.world.groundAt(x, z, .2), z); this.yaw = a * Math.PI / 180; this.state = 'caged'; this.speed = 0; this.trail = []; this.path = []; this.t = this.still = 0; this.hush = 14; this.cat.setPose('loaf', 50);
  }
  get out() { return this.state === 'follow'; }
  get d() { const P = this.game.player.pos; return Math.hypot(P.x - this.p.x, P.z - this.p.z); }
  place(x, y, z, deg) { this.p.set(x, y, z); this.yaw = deg * Math.PI / 180; this.speed = 0; this.path = []; }
  follow() { this.state = 'follow'; this.trail = []; this.still = 0; this.hush = Math.min(this.hush, 2.5); }
  // Off along a list of points [x, z, y], at a trot, and then().
  go(path, speed = 1.7, then) { this.state = 'go'; this.path = path.slice(); this.top = speed; this.then = then; this.cat.setPose('stand', 8); }
  // Do something on the spot until told otherwise.
  act(pose, rate = 5) { this.state = 'act'; this.path = []; this.cat.setPose(pose, rate); }

  // He has had a moan, or turned his nose up at something, and she was there.
  heard() { if (this.out && this.d < 3 && Math.random() < .4) this.game.reply(this.game.retort(REPLIES)[0]); }
  judged(key) { if (this.out && this.d < 4 && JUDGE_TOO[key]) this.game.chat([JUDGE_TOO[key]]); }

  // She walks at his shoulder, on the side she is already on, so that she is not between him and whoever is watching.
  // Nothing comes back when there is no room for that; then she goes where he went.
  beside() {
    const P = this.game.player, W = this.level.world, p = this.p, sx = Math.cos(P.yaw), sz = -Math.sin(P.yaw), now = (p.x - P.pos.x) * sx + (p.z - P.pos.z) * sz; if (Math.abs(now) > .2) this.flank = Math.sign(now);
    for (const k of [this.flank || 1, -(this.flank || 1)]) {
      const x = P.pos.x + sx * k * .46 - Math.sin(P.yaw) * .04, z = P.pos.z + sz * k * .46 - Math.cos(P.yaw) * .04; let ok = true;
      for (let i = 1; i <= 6 && ok; i++) { const a = p.x + (x - p.x) * i / 6, b = p.z + (z - p.z) * i / 6; ok = !W.blocked(a, b, p.y) && Math.abs(W.groundAt(a, b, p.y + .1) - p.y) < .1; }
      if (ok) return [x, z];
    }
    return null;
  }

  update(dt) {
    const G = this.game, P = G.player, c = this.cat, W = this.level.world, p = this.p; this.t += dt; let want = this.yaw, speed = 0, sneak = false;
    const at = Math.atan2(P.pos.x - p.x, P.pos.z - p.z), d = this.d;
    if (this.state === 'caged') { if (d < 3) want = this.home[2] * Math.PI / 180 + Math.max(-.5, Math.min(.5, turnTo(this.home[2] * Math.PI / 180, at))); }
    else if (this.state === 'follow') {
      const T = this.trail, last = T.at(-1), low = P.pos.y < .2 && !P.arc;
      if (low && (!last || Math.hypot(P.pos.x - last[0], P.pos.z - last[1]) > .14)) T.push([P.pos.x, P.pos.z]);
      while (T.length && Math.hypot(T[0][0] - p.x, T[0][1] - p.z) < .1) T.shift();
      const beside = low && d < 1.7 && this.beside(), off = beside ? Math.hypot(beside[0] - p.x, beside[1] - p.z) : 0;
      this.moving = beside && off > (this.moving ? .07 : .3); const come = d > (this.speed > .05 ? HEEL : HEEL + .22); sneak = P.sneaking && d < 1.6;
      if (beside && T.length > 3) T.splice(0, T.length - 2);
      if (this.moving) { want = Math.atan2(beside[0] - p.x, beside[1] - p.z); if (off < .16 && P.speed > .2) want = P.yaw; speed = Math.min(sneak ? .9 : 3.4, P.speed * .95 + off * 1.8); this.still = 0; }
      else if (!beside && come && T.length) { const q = T[0]; want = Math.atan2(q[0] - p.x, q[1] - p.z); speed = Math.min(sneak ? .75 : 3.2, Math.max(.35, P.speed + (d - HEEL) * 1.5)); this.still = 0; }
      else {
        this.still += dt; if (T.length > 6) T.splice(0, T.length - 1);
        if (d < .3 && P.speed > .15) { // he has turned round: out of his way
          const s = Math.sign(turnTo(P.yaw, at + Math.PI)) || 1, a = P.yaw + s * Math.PI / 2, x = p.x + Math.sin(a) * dt, z = p.z + Math.cos(a) * dt; if (!W.blocked(x, z, p.y)) { p.x = x; p.z = z; }
        }
        if (this.still > .5 && d > .25) want = at;
      }
      const pose = sneak ? 'sneak' : this.still > 9 ? 'groom' : this.still > 1.6 ? 'sit' : 'stand'; if (c.poseName !== pose) c.setPose(pose, pose === 'stand' ? 8 : 4);
      // something to say for herself, when nobody else is talking
      if (G.mode === 'play' && !G.talking && !P.hidden && !this.busy) { if ((this.hush -= dt) < 0 && d < 2.4) { this.hush = 16 + Math.random() * 9; const n = G.turns.get(BANTER) ?? 0; G.turns.set(BANTER, (n + 1) % BANTER.length); G.chat(BANTER[n]); } } else this.hush = Math.max(this.hush, 5);
    } else if (this.state === 'go') {
      const q = this.path[0];
      if (!q) { this.state = 'act'; const f = this.then; this.then = null; f?.(); }
      else { const l = Math.hypot(q[0] - p.x, q[1] - p.z); if (l < Math.max(.06, this.speed * dt * 1.2)) this.path.shift(); else { want = Math.atan2(q[0] - p.x, q[1] - p.z); speed = this.top; if (q[2] != null) p.y += (q[2] - p.y) * Math.min(1, dt * 9); } }
    }
    const turn = turnTo(this.yaw, want), step = Math.max(-dt * 8, Math.min(dt * 8, turn)); this.yaw += step;
    this.speed += (speed - this.speed) * Math.min(1, dt * 7);
    if (this.speed > .01 && this.state !== 'act') { const v = this.speed * dt * Math.max(0, Math.cos(turn)); p.x += Math.sin(this.yaw) * v; p.z += Math.cos(this.yaw) * v; }
    if (this.state === 'follow') { const g = W.groundAt(p.x, p.z, p.y + .06); p.y += (g - p.y) * Math.min(1, dt * 14); }
    c.root.rotation.y = this.yaw; c.root.visible = !this.gone;
    if (G.speaker === 'cilla') { const a = c.pose, w = Math.max(0, Math.sin(this.t * 15) * Math.sin(this.t * 6.1 + 1)); a.jaw += (.15 + w * .75 - a.jaw) * Math.min(1, dt * 30); a.ears += (-.1 - a.ears) * Math.min(1, dt * 10); }   // she does her talking out loud
    c.update(dt, { speed: this.state === 'act' ? 0 : this.speed, crouch: sneak, turn: dt ? step / dt : 0 });
  }
}
