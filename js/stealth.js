// Who minds a cat, and how they come to know there is one.
//
// Mimes, staff and the concierge catch Pépin. Everybody else looks, shrugs, and gets on with their evening.
// Each of the first lot has a meter from 0 to 1. Seeing him fills it, faster up close, slower if he sneaks. Hearing him
// fills it a little over half way and turns their heads. It takes its time to go down again. At 1, staff have got him
// and a mime comes after him (mime.js). h.catcher says who they are, and h.lured (seconds) keeps a noise from counting
// against him with somebody who has been called over on purpose. While a mime's trick holds him (game.tricks.holding)
// nobody's meter fills. The eye at the top of the screen (gauge.js) shows the worst of them. How sharp they all are is up to the player (nerve.js).
import * as THREE from 'three';
import { MAYBE } from './life/lines.js';
import { nerve } from './nerve.js';
import { CHASED, SHAKEN, IGNORED } from './lines-mimes.js';

// How far off he can be heard, in metres. Sneaking is silent.
export const NOISE = { sprint: 5.5, dash: 4.5, walk: 1.6, land: 2.4, meow: 5 };
const HEARD = .58, NOTICED = .42, HOLD = 1.3;

const about = (lines, m) => m?.h.id === 'mimette' ? lines.filter(l => !/\bhe\b|\bhim\b/i.test(l)) : lines;

export class Stealth {
  constructor(game) { this.game = game; this.dir = new THREE.Vector3(); this.reset(); }
  reset() { this.out = false; this.once = null; this.t = 0; this.shrugs = 0; for (const h of this.game.level?.humans || []) { h.meter = 0; h.calm = 9; h.bored = 0; h.alarm = 0; } }

  // Make a noise at a place, now: r is how far it carries.
  noise(r, at = this.game.player.pos) { if (!this.once || r > this.once.r) this.once = { r, at: at.clone() }; }
  loud(P) {
    if (P.dashing) return NOISE.dash;
    if (P.arc || P.sneaking || P.speed < .9) return 0;
    return P.sprinting && P.speed > 1.6 ? NOISE.sprint : NOISE.walk;
  }

  // The mimes get on with it whatever is happening; live is false during a scene.
  mimes(dt, live) { for (const h of this.game.level.humans || []) if (h.mime) h.mime.update(dt, live); }

  update(dt) {
    nerve.use(this.game.watch); const N = nerve.now;
    const g = this.game, L = g.level, P = g.player, W = L.world, held = g.tricks?.holding, truce = L.truce?.() || held || L.life?.marcel?.busy || !this.out, ease = L.lesson?.ease ?? 1, most = ease < .5 ? .9 : 1; this.t += dt;
    if (!this.out && Math.hypot(P.pos.x - L.spawn.x, P.pos.z - L.spawn.z) > 1) this.out = true;   // he is left alone until he sets off
    if (this.air && !P.arc && !P.sneaking) this.noise(NOISE.land); this.air = !!P.arc;
    const steady = this.loud(P), sound = this.once && this.once.r > steady ? this.once : steady ? { r: steady, at: P.pos } : null; const burst = this.once ? .45 : 0; this.once = null;
    let worst = 0, who = null, hunted = false, heard = false; const near = [];
    for (const h of L.humans || []) {
      if (!h.root.visible) { h.meter = Math.max(0, h.meter - dt); continue; }
      const v = truce ? 0 : h.sees(P, W);
      if (!h.catcher) { this._shrug(h, v, dt); continue; }
      const m = h.mime; if (m) m.sees = v > 0;
      // seeing
      if (v > 0) { h.meter = Math.min(most, h.meter + v * dt * 1.05 * N.see * ease * g.comeback.mercy * (P.sprinting ? 1.3 : 1)); h.calm = 0; }
      // hearing, less well through a wall
      if (sound && !truce && !(m && h.blind)) {
        const e = h.eye, at = sound.at.clone(); at.y += .2; const d = Math.hypot(e.x - at.x, e.z - at.z), r = sound.r * N.hear * (W.lineClear(e, at) ? 1 : .55);
        if (d < r) {
          if (h.meter < HEARD && !(h.lured > 0)) h.meter = Math.min(HEARD, h.meter + (burst || dt * 1.3) * (.35 + 1 - d / r)); h.calm = Math.min(h.calm, .4); heard = true;
          if (h.meter > NOTICED) { h.alarm = 2.5; if (m) m.hear(sound.at); }
        }
      }
      h.calm = (h.calm ?? 9) + dt; if (h.alarm > 0) h.alarm -= dt; if (h.lured > 0) h.lured -= dt;
      if (h.calm > HOLD && !m?.hunting) h.meter = Math.max(0, h.meter - dt * (P.hidden ? .6 : .24) * N.drain);
      if (h.meter > NOTICED) {
        if (!m || v > 0) h.lookAt = P.pos.clone();
        if (!g.huhSaid.has(h)) { g.huhSaid.add(h); if (MAYBE[h.id]) g.say(MAYBE[h.id], { quiet: true }); }
        if (m && v > 0 && m.state !== 'hunt') m.hear(P.pos);
      } else if (h.meter < .1 && h.lookAt && !h.keepLook && !m) h.lookAt = null;
      if (m?.hunting) hunted = true;
      if (h.meter > worst) { worst = h.meter; who = h; }
      const far = Math.hypot(h.root.position.x - P.pos.x, h.root.position.z - P.pos.z);
      if (h.meter > .06 || far < 7) near.push({ h, v: h.meter, far, hunting: !!m?.hunting, looking: !(h.blind || m?.away) });
      if (h.meter >= 1) { if (m?.chase) m.hunt(); else { this._show(1, P, near, hunted, heard); g.caught(h); return; } }
      if (g.mode !== 'play') return;
    }
    this._show(worst, P, near, hunted, heard);
    this.worst = worst; this.hunted = hunted;
  }

  // An ordinary person: a second look, a shrug, and nothing.
  _shrug(h, v, dt) {
    if (h.bored > 0) { h.bored -= dt; h.meter = Math.max(0, h.meter - dt * .5); if (h.shrugIn > 0 && (h.shrugIn -= dt) <= 0 && !h.speed) h.play(h.k.sit > .3 ? 'bof' : 'shrug'); }
    else if (v > 0 && !h.keepLook) h.meter = Math.min(.6, h.meter + v * dt * .85); else h.meter = Math.max(0, h.meter - dt * .4);
    if (h.meter > NOTICED && !(h.bored > 0)) {
      const g = this.game; h.lookAt = g.player.pos.clone(); h.bored = 16; h.shrugIn = 1.0;
      if (!g.huhSaid.has(h)) {
        g.huhSaid.add(h); if (MAYBE[h.id]) g.say(MAYBE[h.id], { quiet: true });
        if (this.shrugs++ === 1 && !g.watch) g.say({ who: 'pepin', en: g.retort(IGNORED)[0] }, { quiet: true });
      }
    }
    if (h.meter < .1 && h.lookAt && !h.keepLook) h.lookAt = null;
  }

  // For the eye: how bad it is, and which way the trouble lies from where the camera looks.
  _show(v, P, about, hunted, heard) {
    this.game.camera.getWorldDirection(this.dir); const c = Math.atan2(this.dir.x, this.dir.z);
    this.game.ui.meter(v, P.hidden, { hunted, heard, sneaking: P.sneaking, near: about.length > 0,
      from: about.filter(a => a.v > .06 || a.hunting).map(a => ({ a: c - Math.atan2(a.h.root.position.x - P.pos.x, a.h.root.position.z - P.pos.z), v: a.v, hunting: a.hunting })) });
  }

  chased(m) {
    const g = this.game; g.sound('spotted'); g.cat.notice?.(m.h.eye, 1.2);
    if (this.t - (this.shout ?? -99) > 12) { this.shout = this.t; g.say({ who: 'pepin', en: g.retort(about(CHASED, m))[0] }, { now: true }); }
  }
  shaken(m) { const g = this.game; if (this.t - (this.smug ?? -99) > 20) { this.smug = this.t; g.say({ who: 'pepin', en: g.retort(about(SHAKEN, m))[0] }, { quiet: true }); } }
}
