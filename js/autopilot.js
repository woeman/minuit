// "Regarde-moi jouer": a simple runner that plays a level from a list of steps.
// Step kinds:
//   { go: [x, z], sneak, r }          walk to a point
//   { jump: [x, y, z] }               jump onto a surface
//   { wait: seconds }                 stand still
//   { until: (game) => bool, sneak }  wait for something to happen
//   { act: true }                     press the action button
//   { pose: 'sit', for: seconds }     strike a pose
//   { say: 'lineKey' }                think out loud
//   { fn: (game) => {} }              anything else
import * as THREE from 'three';

export class Autopilot {
  constructor(steps) { this.steps = steps; this.i = 0; this.t = 0; this.done = false; }
  reset(steps) { this.steps = steps; this.i = 0; this.t = 0; this.done = false; }

  // returns the control for this frame
  update(dt, game) {
    const ctrl = { x: 0, y: 0, jump: false, sneak: false, act: false };
    const P = game.player;
    while (this.i < this.steps.length) {
      const s = this.steps[this.i];
      if (s.go) {
        const dx = s.go[0] - P.pos.x, dz = s.go[1] - P.pos.z, d = Math.hypot(dx, dz);
        if (d < (s.r || .12)) { this._next(); continue; }
        ctrl.world = { x: dx / d, z: dz / d }; ctrl.sneak = !!s.sneak; ctrl.speed = s.speed;
        // ease in to the point so we don't overshoot
        if (d < .25) ctrl.world.x *= Math.max(.3, d / .25), ctrl.world.z *= Math.max(.3, d / .25);
        this.t += dt;
        if (this.t > (s.timeout || 25)) this._next();
        return ctrl;
      }
      if (s.jump) {
        if (!this.started) { this.started = true; P.jumpTo(new THREE.Vector3(...s.jump), () => { this.started = false; this._next(); }); }
        return ctrl;
      }
      if (s.wait != null) {
        this.t += dt; ctrl.sneak = !!s.sneak;
        if (this.t >= s.wait) { this._next(); continue; }
        return ctrl;
      }
      if (s.until) {
        ctrl.sneak = !!s.sneak;
        if (s.until(game)) { this._next(); continue; }
        this.t += dt;
        return ctrl;
      }
      if (s.act) { ctrl.act = true; this._next(); return ctrl; }
      if (s.pose) {
        if (this.t === 0) { P.posed = true; game.cat.setPose(s.pose, 4); }
        this.t += dt;
        if (this.t >= (s.for || 2)) { P.posed = false; this._next(); continue; }
        return ctrl;
      }
      if (s.say) { game.say(s.say); this._next(); continue; }
      if (s.fn) { s.fn(game); this._next(); continue; }
      this._next();
    }
    this.done = true;
    return ctrl;
  }
  _next() { this.i++; this.t = 0; this.started = false; }
}
