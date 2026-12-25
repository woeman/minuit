// Pépin's temper. It climbs when people speak French at him, call him things or pick him up, and when he comes across something he can't
// abide (RAGES). It cools by itself, and quicker once he has broken something. What it does to him: tantrums.js. What he sounds like: cat-noises.js.
// It is all for show: nobody notices him any sooner for it, and he keeps it to himself while he is sneaking or hiding.
import * as THREE from 'three';
import { TANTRUMS } from './tantrums.js';
import { NOISES, alone, complaint } from './cat-noises.js';
import { LINES } from './lines.js';
import { unseen } from './mime.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const between = (a, b) => a + Math.random() * (b - a);
const COOL = 16;          // seconds for most of a bad mood to wear off

// How cross he is in each place when nothing in particular is the matter, 0 to 1. Above about .4 it begins to show.
const MOOD = { home: .2, lobby: .28, street: .32, bus: .5, office: .5, metro: .36, boulangerie: .3, gare: .45, quai: .3, toits: .2 };

// Things that set him off, once each every time he is in a place. at: [x, z] and how near, look: what he has it in for ('owner' is Théo),
// does: one of TANTRUMS, say: a line from lines-temper.js, when: only then. Another one is a row here and its line there.
export const RAGES = {
  home: [{ at: [5.35, 7.2], r: .95, look: [5.4, .8, 8.4], does: 'swat', say: 'rageDoor', when: L => !L.flags.open }, { at: [5.35, 2.95], r: .75, look: [5.75, .5, 2.95], does: 'hiss', say: 'rageGuitar' }],
  lobby: [{ at: [-1.9, 4.4], r: .8, look: [-2.9, 1.2, 4.4], does: 'seethe', say: 'rageBoxes' }, { at: [-.5, 1.1], r: .8, look: [-.5, .8, 0], does: 'swat', say: 'rageHall' }],
  street: [{ at: [6.2, -2.2], r: 1.7, look: 'owner', does: 'seethe', say: 'rageHim', when: L => L.owner.root.visible }],
  office: [{ at: [-6.4, -2.8], r: 1.1, look: [-9.2, 1, -4.2], does: 'stamp', say: 'rageBus' }],
  metro: [{ at: [-1.75, -1.4], r: .9, look: [-1.75, .9, 0], does: 'stamp', say: 'rageCrisps' }],
  boulangerie: [{ at: [-3.4, -.7], r: .8, look: [-1.4, .9, .4], does: 'stamp', say: 'rageQueue' }],
  gare: [{ at: [-1.2, 1.4], r: 1.7, look: [0, 3.2, -3.3], does: 'hiss', say: 'rageBoard' }],
  quai: [{ at: [-5, 6.5], r: 1, look: [-5, 1.6, 20], does: 'hiss', say: 'rageRiver' }],
  toits: [{ at: [-.8, -12.4], r: 1.1, look: [-150, 60, -430], does: 'hiss', say: 'rageTower' }],
};

export class Temper {
  constructor(game) { this.game = game; this.heat = .2; this.quiet = 9; this.lines = 0; this.act = null; this.level = null; this.reset(); }
  reset() { this.done = new Set(); this.armed = null; this.next = between(9, 18); this.fit = 8; this.purred = false; this.hush(); }

  vex(n) { this.heat = Math.min(1, this.heat + n); }
  // On show just now, 0 to 1. A stance is him keeping up appearances, so less of it gets through.
  get shown() {
    const G = this.game, P = G.player; if (G.mode === 'mirror') return 0;
    return clamp((this.heat - .36) / .44, 0, 1) * (P.stance ? .35 : 1) * (P.sneaking || P.hidden ? .6 : 1);
  }
  // Not keeping quiet, and nothing in his mouth.
  get free() { const P = this.game.player; return !P.sneaking && !P.hidden && !P.cover && !this.game.level.mischief?.mouth; }

  // One noise, out loud, with his mouth moving. Returns how long it lasts, or 0 if there is no sound.
  noise(kind) {
    const G = this.game, N = NOISES[kind], secs = G.audio?.cat?.(kind) || 0; this.quiet = 0;
    G.cat.mouth(N.open, secs || .6); return secs;
  }
  // M: a proper complaint, before he puts it into words. Returns the noise and its length.
  complain() { const kind = complaint(this.game.mode === 'mirror' ? Math.min(this.heat, .6) : this.heat); return [kind, this.noise(kind)]; }
  // One of his lines is next. Every few lines he makes a noise first; returns how long the words should wait for it.
  before() {
    if (++this.lines < 3 || this.quiet < 9 || !this.free || this.game.mode === 'title') return 0;
    this.lines = 0; const kind = alone(Math.max(this.heat, .3)); return kind === 'sneeze' ? 0 : this.words(this.noise(kind));
  }
  words(secs) { return Math.min(1.15, secs * .85); }
  // He is off the ground, or back on it.
  jumped(what) { if (this.quiet > 7 && this.free && this.game.mode === 'play' && !this.game.talking && Math.random() < (what === 'thump' ? .5 : .28)) this.noise(this.heat < .5 && what !== 'thump' ? 'trill' : 'cross'); }

  // ---------- losing it ----------
  lose(name, look) {
    const P = this.game.player; this.act = { name, look, t: 0, beat: 0 };
    P.posed = this.game.posing = true; P.idle = Math.min(P.idle, .01); this.game.cat.setPose(name, 9);
  }
  // It is over, or something else has hold of him: leave him as whatever that was wants him.
  _calm() { const G = this.game, mine = G.cat.poseName === this.act.name; this.act = null; if (mine && G.posing) { G.player.posed = G.posing = false; } }
  _look(look) { return look === 'owner' ? this.game.level.owner.eye : look ? new THREE.Vector3(...look) : null; }
  // He can only have a proper go if he has stopped, he is on the floor, and nobody has hold of him.
  get able() { const G = this.game, P = G.player; return G.mode === 'play' && !P.locked && !P.posed && !P.arc && !P.cover && !P.stance && P.grounded && !G.carrying && !G.switching && (!G.watch || unseen(G, 4)); }
  // A fight, a trick or a mime at his heels: he has better things to do.
  get busy() { const G = this.game; return !!G.duel || !!G.tricks?.holding || (G.level.mimes || []).some(m => m.hunting); }
  // In watch mode the route waits for him to finish.
  get holding() { return !!this.act && this.game.watch; }

  update(dt) {
    const G = this.game, P = G.player, L = G.level; if (L !== this.level) { this.level = L; this.reset(); }
    const mood = MOOD[G.levelId] ?? .3; this.heat += (mood - this.heat) * (1 - Math.exp(-dt / COOL)); this.quiet += dt;
    if (this.broke !== G.stats.mischief.size) { if (G.stats.mischief.size > (this.broke || 0)) this.heat *= .4; this.broke = G.stats.mischief.size; }   // that's better
    G.cat.fury = this.shown;
    if (this.act) this._act(dt);
    if (this.purring) this._purr(dt);
    if (G.mode !== 'play' || P.locked || this.busy) return;
    this._rages(dt);
    if (this.act || G.talking || !this.free) return;
    const seen = (L.humans || []).some(h => h.catcher && h.meter > .1), still = P.speed < .05 && !P.arc; if (seen) return;
    // nobody has said anything for a bit: a cat noise, for no reason at all
    if ((this.next -= dt) < 0) { this.next = between(16, 34); if (this.quiet > 8) { const kind = alone(this.heat); this.noise(kind); if (kind === 'sneeze') G.say('sneeze', { quiet: true }); return; } }
    // left standing in a bad mood, he takes it out on nothing
    if (still && this.heat > .62 && this.able && !G.watch && P.idle > 1.6 && (this.fit -= dt) < 0) { this.fit = between(7, 12); const names = Object.keys(TANTRUMS), name = names[(Math.random() * names.length) | 0]; this.lose(name); this.noise(TANTRUMS[name].noise); }
    // comfortable, and off his guard
    if (!this.purred && this.heat < .45 && !P.posed && G.cat.poseName === 'loaf' && G.cat.poseTime > 4) { this.purred = true; this.purring = { t: 0, n: G.audio?.scape?.clip('purr', { gain: .42 }) }; }
  }

  _act(dt) {
    const G = this.game, P = G.player, A = this.act, T = TANTRUMS[A.name], was = A.t; A.t += dt;
    if (!G.posing || G.cat.poseName !== A.name || G.mode !== 'play' || P.arc || P.locked || this.busy || A.t > T.secs) { this._calm(); return; }
    for (const [t, sound] of T.beats) if (t > was && t <= A.t) G.sound(sound);
    const at = this._look(A.look); if (!at) return;
    let d = (Math.atan2(at.x - P.pos.x, at.z - P.pos.z) - P.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
    P.yaw += clamp(d, -dt * 5, dt * 5);
  }

  _rages(dt) {
    const G = this.game, P = G.player.pos, list = RAGES[G.levelId]; if (!list) return;
    for (const R of list) if (!this.done.has(R) && Math.hypot(P.x - R.at[0], P.z - R.at[1]) < R.r && (!R.when || R.when(this.level))) { this.done.add(R); this.armed = { R, t: 0 }; }
    const A = this.armed; if (!A) return; A.t += dt;
    // set off, but somebody is still talking, or he is keeping his head down: he waits his moment, for a while
    if (!A.lost) {
      if (Math.hypot(P.x - A.R.at[0], P.z - A.R.at[1]) > A.R.r * 1.8 || A.t > 14 || A.R.when && !A.R.when(this.level)) { this.done.delete(A.R); this.armed = null; return; }
      if (G.talking || !this.free || (this.level.humans || []).some(h => h.catcher && h.meter > .1)) return;
      A.lost = true; A.t = 0; this.heat = 1; const look = this._look(A.R.look); if (look) G.cat.notice(look, 2.6);
      G.say({ ...LINES[A.R.say], lead: this.words(this.noise(TANTRUMS[A.R.does].noise)) });
    }
    // on the move he only has the face on; the rest of it comes as soon as he stops
    if (this.able && (G.player.speed < .12 || G.watch)) { this.lose(A.R.does, A.R.look); this.armed = null; } else if (A.t > 5) this.armed = null;
  }

  // A purr gets out. He stops it the moment he notices.
  _purr(dt) {
    const G = this.game, p = this.purring; p.t += dt; const up = G.cat.poseName !== 'loaf' || G.mode !== 'play';
    if (!up && p.t < 3.8) return;
    this.hush(); if (!up) { G.cat.notice(G.camera.position, 2.4); G.player.idle = .5; G.say('purrOops', { quiet: true }); }
  }
  hush() { const n = this.purring?.n; this.purring = null; if (n) { const t = n.s.context.currentTime; n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, .03); n.s.stop(t + .2); } }
}
