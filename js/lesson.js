// The run-through at the start: the first time down in the hall, one short line at a time, each done by doing it.
// Pépin can't be caught until he has been shown how not to be. It can be closed, and it only comes up once.
import * as THREE from 'three';
import { FIRST_SIGHT } from './lines-mimes.js';

const KEY = 'minuit-taught';
const get = () => { try { return localStorage.getItem(KEY); } catch { return null; } }, put = () => { try { localStorage.setItem(KEY, '1'); } catch { } };
export const taught = () => !!get();

let reached = -1;   // carried home halfway through: it goes on from there

export class Lesson {
  // o.hides: the two hiding places it points out, one after the other: [[x, z], [x, z]]. o.mime: the mime. o.safe(): is this a good moment to move?
  constructor(game, level, o) {
    Object.assign(this, { game, level, o }); this.i = Math.min(reached, 2); this.ease = .35; this.t = 0; level.lesson = this;
    const m = new THREE.Mesh(new THREE.RingGeometry(.52, .62, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffcf7a', transparent: true, opacity: 0, depthWrite: false, fog: false }));
    m.position.y = .03; m.userData.dynamic = true; m.visible = false; level.scene.add(m); this.ring = m;
    const P = game.player, at = (k) => P.hidden && Math.hypot(P.pos.x - o.hides[k][0], P.pos.z - o.hides[k][1]) < 1.1;
    this.steps = [
      { say: ['That stripy fella is a mime. Mimes, staff and Madame Lefèvre will grab you. Everybody else just shrugs.'], done: () => this.t > 6.5 },
      { say: ['Press <kbd>C</kbd> to sneak. It’s slow, but nobody hears you.', 'Tap <b>Sneak</b>. It’s slow, but nobody hears you.'], done: () => P.sneaking && P.speed > .2 && (this.n += 1) > 20 },
      { say: ['Get in behind that palm. When the eye at the top shuts, nobody can see you.'], ring: 0, done: () => at(0) && this.held(.7) },
      { say: ['Wait till the mime is busy with his act and Madame is reading her post, then go. Next stop: the bench.'], ring: 1, done: () => at(1) && this.held(.5) },
      { say: ['Press <kbd>M</kbd> to meow and they come to see. Meow, then be somewhere else.', 'Tap <b>Moan</b> to meow and they come to see. Meow, then be somewhere else.'], done: () => game.lure.jobs.length > 0 || game.level.humans.some(h => h.lured > 0) || this.t > 12 },
      { say: ['If the eye goes red a mime is after you. Hold <kbd>Shift</kbd> to leg it, <kbd>Q</kbd> to dash. Get round a corner and hide.', 'If the eye goes red a mime is after you. Push the circle past its edge to leg it, get round a corner and hide.'], done: () => this.t > 7 },
      { say: ['Now sit tight by the big door, and slip out when somebody opens it.'], done: () => this.t > 7 },
    ];
    game.lessonDone = () => this.end();
  }
  held(s) { return (this.hold += this.dt) > s; }
  get step() { return this.steps[this.i]; }
  next() {
    this.on = true; reached = this.i++; this.t = this.n = this.hold = 0; const s = this.step; if (!s) { this.end(); return; }
    this.ease = this.i < 3 ? .35 : this.i < 4 ? .7 : 1;
    this.game.ui.lesson?.({ text: s.say, n: this.i + 1, of: this.steps.length }); if (this.t0) this.game.sound('chime');
    this.t0 = true; this.ring.visible = s.ring != null; if (s.ring != null) { const [x, z] = this.o.hides[s.ring]; this.ring.position.set(x, .03, z); }
  }
  end() { put(); this.over = true; this.ease = 1; this.ring.visible = false; this.game.ui.lesson?.(null); if (this.level.lesson === this) this.level.lesson = null; }
  update(dt, live) {
    if (this.over || !live) return; this.dt = dt; this.t += dt;
    if (!this.on) { if (this.t > .4) this.next(); return; }
    if (this.ring.visible) { this.ring.material.opacity = .55 + .35 * Math.sin(this.t * 4); this.ring.scale.setScalar(1 + .06 * Math.sin(this.t * 4)); }
    if (this.step.done()) this.next();
  }
}
// The shots of him that go before it, for the level's opening scene.
export const firstSight = (game, m, at) => [
  { t: at, hush: true, fn: () => { const p = m.h.root.position; m.t = 0; m.acted = 0; game.camShot([p.x + .5, .5, p.z - 2.4], [p.x, 1.25, p.z], { slide: [-.6, .15, 0] }); game.chat(FIRST_SIGHT); } },
  { t: at + 2, hush: true, fn: () => { } },
];
