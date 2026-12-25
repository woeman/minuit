// A meow to fetch somebody: whoever minds a cat and is in earshot comes to see where it came from, so he can be elsewhere.
//
// At most two come, the nearest mime and the nearest other. Mimes find their own way (hear() in mime.js). The rest leave
// what they are doing, walk over, look about, walk back and carry on from where they stopped; those with no entry in STAFF
// only turn and look. A third meow within TIRES seconds of the first fools nobody: it only tells them where he is.
//
//   game.lure.call()        he has just meowed. Called by game.moan()
//   game.lure.update(dt)    every frame, after the level has moved everybody
//   h.lured                 seconds for which noises don't count against him with that person (stealth.js)
import * as THREE from 'three';
import { Mime } from './mime.js';
import { COMES, GIVES_UP, TAKEN_IN, WISE } from './lines-lure.js';

export const EARSHOT = 7.5;
const TIRES = 40, LISTEN = 1, LOOK = 3.4, SHORT = 1;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), bearing = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

// Where each of the staff will go to look, as [x0, z0, x1, z1]. Somebody behind a door has a way out in h.way (lobby.js).
const STAFF = {
  lobby: { concierge: [-2.7, .4, 2.7, 10.4] },
  metro: { agent: [-13, -3.3, 11, 4.2] },
  gare: { agent: [-6, -6, 8, 8.4] },
  boulangerie: { seller: [-3.6, 1, 2.9, 4.6], baker: [-3.5, 5.2, 2.6, 9.6] },
  quai: { waitress: [-7, -6, 6, -1.2], coachman: [-1, 4.4, 12, 7.7] },
};

export class Lure {
  constructor(game) { this.game = game; this.reset(); }
  reset() { this.jobs = []; this.waves = []; this.smug = -99; this.marks = new Map(); }

  // ---------- the meow ----------
  call() {
    const g = this.game, L = g.level, P = g.player; if (g.mode !== 'play' || L.cinematic || L.id === 'bus') return;
    const at = P.pos.clone(), ear = at.clone().setY(at.y + .2); this.wave(at);
    const near = (L.humans || []).filter(h => this.hears(h, ear)).sort((a, b) => flat(a.root.position, at) - flat(b.root.position, at));
    const come = [near.find(h => h.mime), near.find(h => !h.mime)].filter(Boolean); let wise = false;
    for (const h of come) {
      h.fooled = (h.fooled || []).filter(t => g.time - t < TIRES); h.fooled.push(g.time);
      if (h.fooled.length > 2) { wise = true; h.lured = 0; h.meter = Math.max(h.meter, .55); h.calm = 0; } else h.lured = 4;
      this.mark(h);
      if (h.mime) h.mime.hear(at); else this.fetch(h, at);
    }
    if (!come.length) return;
    if (wise) g.say({ who: 'pepin', en: g.retort(WISE)[0] });
    else if (g.time - this.smug > 25) { this.smug = g.time; g.say({ who: 'pepin', en: g.retort(TAKEN_IN)[0] }); }
  }
  hears(h, ear) {
    if (!h.catcher || !h.root.visible || h.mime && (h.mime.hunting || h.mime.held)) return false;
    // busy with something the level has them doing: an errand, or a cat of their own
    if (!h.mime && !this.job(h) && (h.keepLook || h.path.length && !h.loop || h.blind && !h.way)) return false;
    const e = h.eye; return Math.hypot(e.x - ear.x, e.z - ear.z) < EARSHOT * (this.game.level.world.lineClear(e, ear) ? 1 : .75);
  }
  job(h) { return this.jobs.find(j => j.h === h); }

  // ---------- staff ----------
  fetch(h, at) {
    const old = this.job(h); if (old) { old.at = at; if (old.phase !== 'listen') this.go(old, 'listen'); return; }
    const roam = STAFF[this.game.level.id]?.[h.id], p = h.root.position;
    const j = { h, at, roam, home: { x: p.x, z: p.z }, was: { path: h.path, pi: h.pi, wait: h.wait, loop: h.loop, faceTo: h.faceTo, yaw: h.yaw, scanAmp: h.scanAmp, scanRate: h.scanRate, crouch: h.crouch, reach: h.reach, eyeUp: h.eyeUp } };
    j.finder = roam && Object.assign(Object.create(Mime.prototype), { h, roam, level: this.game.level });   // the same way round the furniture as a mime
    this.jobs.push(j); this.go(j, 'listen');
  }
  go(j, phase) {
    const { h, at } = j; j.phase = phase; j.t = 0;
    if (phase === 'listen') { this.path(j, []); h.reach = 0; h.play('listen'); if (COMES[h.id]) this.game.say(COMES[h.id], { quiet: true }); }
    if (phase === 'walk') {
      const out = h.way && !j.out, from = out ? h.way.at(-1) : h.root.position, pts = this.route(j, from, at, SHORT);
      if (!pts) { this.go(j, 'look'); return; }
      if (out) { j.out = true; h.crouch = 0; h.eyeUp = 0; }
      this.path(j, out ? [...h.way, ...pts] : pts);
    }
    if (phase === 'look') { this.path(j, []); h.scan = 0; if (j.roam) h.play('crane'); }
    if (phase === 'back') {
      if (GIVES_UP[h.id]) this.game.say(GIVES_UP[h.id], { quiet: true }); else h.play('bof');
      const pts = j.roam && this.route(j, h.root.position, j.out ? h.way.at(-1) : j.home, 0); this.path(j, [...pts || [], ...j.out ? h.way.slice(0, -1).reverse() : [], ...j.roam ? [j.home] : []]);
    }
  }
  route(j, from, to, short) {
    if (!j.finder) return null; const pts = j.finder.route(from, to); if (!pts) return null;
    for (let left = short; left > 0 && pts.length;) { const b = pts.at(-1), a = pts.at(-2) || from, d = flat(a, b); if (d <= left) { pts.pop(); left -= d; } else { pts[pts.length - 1] = { x: b.x + (a.x - b.x) * left / d, z: b.z + (a.z - b.z) * left / d }; left = 0; } }
    return pts;
  }
  path(j, pts) { j.path = pts; j.h.setPath(pts); }
  // Something else is going on: everybody back to work.
  off() { for (const j of [...this.jobs]) if (j.phase !== 'back') this.go(j, 'back'); }
  done(j, put = true) {
    this.jobs.splice(this.jobs.indexOf(j), 1); const { h, was } = j; if (!put) return;
    Object.assign(h, { path: was.path, pi: was.pi, wait: was.wait, loop: was.loop, faceTo: was.faceTo ?? was.yaw, scanAmp: was.scanAmp, scanRate: was.scanRate, crouch: was.crouch, reach: was.reach, eyeUp: was.eyeUp }); h.lookAt = null;
  }
  // For a level: is this person away from their post?
  away(h) { return !!this.job(h); }

  update(dt) {
    this._waves(dt); this._marks(dt);
    if (this.game.mode !== 'play') return;
    for (const j of [...this.jobs]) {
      const { h, at } = j, p = h.root.position; j.t += dt;
      if (h.path.length && h.path !== j.path || h.keepLook || !h.root.visible || this.game.level.flags?.ending) { this.done(j, false); continue; }   // the level wants them for something
      h.blind = false; h.head.rotation.x = 0; h.lured = Math.max(h.lured || 0, .2);
      const seen = h.meter > .42;   // stealth.js has them looking at him
      if (seen) h.scanAmp = 0;
      switch (j.phase) {
        case 'listen': if (!seen) h.lookAt = at.clone(); if (!j.was.crouch) h.faceTo = bearing(p, at); h.scanAmp = 0; if (j.t > LISTEN) this.go(j, 'walk'); break;
        case 'walk': h.scanAmp = .3; if (!seen) h.lookAt = null; if (!h.path.length || j.t > 25) this.go(j, 'look'); break;
        case 'look': if (j.roam) { if (!seen) h.lookAt = null; h.faceTo = bearing(p, at); h.scanAmp = .9; h.scanRate = 1.9; } else if (!seen) h.lookAt = at.clone(); if (j.t > LOOK && !seen) this.go(j, 'back'); break;
        case 'back': h.scanAmp = .3; if (!seen) h.lookAt = null; if (!h.path.length) this.done(j); break;
      }
    }
  }

  // ---------- what the player sees ----------
  // A faint ring runs out over the floor as far as the meow carries, and whoever takes the bait has a question mark over them.
  wave(at) {
    const m = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffcf7a', transparent: true, opacity: 0, depthWrite: false, fog: false }));
    m.position.copy(at).setY(at.y + .035); m.userData.dynamic = true; this.game.level.scene.add(m); this.waves.push({ m, t: 0 });
  }
  _waves(dt) {
    for (const w of this.waves) { w.t += dt / 1.1; const k = 1 - (1 - Math.min(1, w.t)) ** 2.2; w.m.scale.setScalar(.2 + EARSHOT * k); w.m.material.opacity = .75 * Math.max(0, 1 - w.t); if (w.t >= 1) { w.m.removeFromParent(); w.m.geometry.dispose(); w.m.material.dispose(); } }
    this.waves = this.waves.filter(w => w.t < 1);
  }
  mark(h) {
    if (typeof document === 'undefined') return; let m = this.marks.get(h);
    if (!m) {
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = '600 112px "Cormorant Garamond", Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 10; x.fillStyle = '#ffe2a8'; x.fillText('?', 64, 68);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; m = { s: new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })) }; m.s.scale.setScalar(.3); m.s.userData.dynamic = true; this.game.level.scene.add(m.s); this.marks.set(h, m);
    }
    m.t = 0;
  }
  _marks(dt) { for (const [h, m] of this.marks) { m.t += dt; const e = h.eye; m.s.position.set(e.x, e.y + .42 + .03 * Math.sin(m.t * 3), e.z); m.s.material.opacity = Math.min(1, m.t * 6) * Math.max(0, Math.min(1, (3.2 - m.t) * 2)); m.s.visible = h.root.visible && m.t < 3.2; } }
}
