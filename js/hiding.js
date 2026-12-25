// Hiding places. Wherever a level has somewhere to hide (world.addHide), Pépin can be told to get in: he darts under,
// settles down out of sight, and the gauge drains faster than it does if he merely stands there. He leaves by walking off.
// This also puts a few more hiding places about (EXTRA): wheelie bins with a gap behind them, and cardboard boxes.
import * as THREE from 'three';
import { Mischief } from './mischief.js';
import { DENS, NEAR } from './lines-lure.js';
import { plain } from './assets.js';
import { rbox, cyl } from './shapes.js';

const REACH = .95, DRAIN = .35;
// The world's names for its hiding places: [kind (in DENS), what the prompt says].
const KINDS = {
  terrace: ['table', 'Get under t’table'], table: ['table', 'Get under t’table'], worktable: ['table', 'Get under t’table'], desk: ['table', 'Get under her desk'],
  bench: ['bench', 'Get under t’bench'], 'shelter-bench': ['bench', 'Get under t’bench'], seats: ['bench', 'Get under t’seats'], chair: ['bench', 'Get under t’chair'],
  bin: ['bin', 'Get behind t’bins'], hide: ['plant', 'Get behind t’plant'], pram: ['other', 'Get under t’pram'], scooter: ['other', 'Get behind t’scooter'], case: ['other', 'Get behind t’case'],
  booth: ['other', 'Get in t’booth'], shadow: ['other', 'Get in t’shadows'],
};
// bins: [x, z of the middle of the pair, degrees: 0 leaves the gap behind them at -z]. boxes: [x, z, degrees].
const EXTRA = {
  street: { bins: [[1.85, -3.0, 0]] },
  metro: { boxes: [[5.2, -.45, 0]] },
  gare: { bins: [[-4.9, -3.35, 0]], boxes: [[3.9, 1.0, 90]] },
  boulangerie: { boxes: [[-3.35, 4.45, 90]] },
  quai: { boxes: [[4.4, 6.95, 0]] },
};
export const BINS = { w: 1.16, d: .56, h: 1.0, gap: .5 };

// Two of the city's bins side by side: green, one with a yellow lid.
export function wheelieBins() {
  const g = new THREE.Group(), body = plain('#2f4a38', { roughness: .55 }), rubber = plain('#17181a', { roughness: .85 });
  for (const [x, lid, turn] of [[-.3, '#2f4a38', .05], [.3, '#d9b52a', -.04]]) {
    const b = new THREE.Group(); b.position.x = x; b.rotation.y = turn; g.add(b);
    const s = new THREE.Mesh(taper(.4, .44, .5, .52, .82), body); s.position.y = .07; s.castShadow = s.receiveShadow = true; b.add(s);
    for (const y of [.3, .56]) rbox(.3, .012, .006, .002, body, 0, y, .2415 + y * .035, b);
    const L = plain(lid, { roughness: .5 }); rbox(.53, .035, .55, .014, L, 0, .888, .005, b); rbox(.46, .03, .44, .014, L, 0, .92, 0, b);
    const bar = cyl(.014, .014, .42, body, 0, 0, 0, b, 12); bar.rotation.z = Math.PI / 2; bar.position.set(0, .9, -.3);
    for (const k of [-1, 1]) { rbox(.03, .035, .07, .006, body, k * .19, .882, -.275, b); const w = cyl(.09, .09, .045, rubber, 0, 0, 0, b, 24); w.rotation.z = Math.PI / 2; w.position.set(k * .235, .09, -.2); }
  }
  return g;
}
// a box narrower at the bottom: w0 x d0 there, w1 x d1 at the top
function taper(w0, d0, w1, d1, h) {
  const G = new THREE.BoxGeometry(1, h, 1, 1, 1, 1); G.translate(0, h / 2, 0); const p = G.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = p.getY(i) / h; p.setX(i, p.getX(i) * (w0 + (w1 - w0) * k)); p.setZ(i, p.getZ(i) * (d0 + (d1 - d0) * k)); }
  G.computeVertexNormals(); return G;
}

export class Hiding {
  constructor(game, level) {
    Object.assign(this, { game, level }); this.in = null; this.near = null; this.t = 0; this.said = -99; this.spoke = -99;
    const W = level.world, E = EXTRA[level.id] || {}; level.spots ||= [];
    for (const [x, z, r] of E.bins || []) {
      const b = wheelieBins(); b.position.set(x, 0, z); b.rotation.y = r * Math.PI / 180; level.scene.add(b); const { w, d, h, gap } = BINS;
      W.addLocal([[[-w / 2, 0, -d / 2], [w / 2, h, d / 2]]], { x, z }, r, 'col', 'bins'); W.addLocal([[[-w / 2, 0, -d / 2 - gap], [w / 2, .8, -d / 2]]], { x, z }, r, 'hide', 'bin');
    }
    if (E.boxes) { this.crimes = level.mischief ? null : new Mischief(game, level); for (const [x, z, rot] of E.boxes) level.mischief.sitBox({ at: [x, z], rot }); }
    this.dens = W.hides.filter(h => KINDS[h.tag]);
    const self = this;
    level.spots.push({ here: true, pos: new THREE.Vector3(), r: 9, once: false, get label() { return KINDS[self.near?.tag]?.[1] || ''; }, when: () => !!this.near && !this.in, fn: () => this.enter() });
  }
  get P() { return this.game.player; }
  say(list) { const g = this.game; if (!g.watch) g.say({ who: 'pepin', en: g.retort(list)[0] }, { quiet: true }); }

  // The nearest place he could get to in a straight line, and where in it he would sit.
  look() {
    const P = this.P, W = this.level.world, M = this.level.mischief; this.near = null;
    if (P.arc || P.cover || M?.inBox || M?.mouth || M?.act) return;
    let best = REACH;
    for (const h of this.dens) {
      if (Math.abs(h.min[1] - P.pos.y) > .12) continue;
      const cx = Math.max(h.min[0], Math.min(P.pos.x, h.max[0])), cz = Math.max(h.min[2], Math.min(P.pos.z, h.max[2])); if (Math.hypot(cx - P.pos.x, cz - P.pos.z) >= best) continue;
      const at = this.seat(h); if (!at) continue; const d = Math.hypot(at.x - P.pos.x, at.z - P.pos.z);
      if (d < best) { best = d; this.near = h; this.at = at; }
    }
  }
  seat(h) {
    const P = this.P.pos, W = this.level.world, y = Math.max(h.min[1], 0), out = []; let best = null, score = 1e9;
    const w = h.max[0] - h.min[0], d = h.max[2] - h.min[2], mx = Math.min(.2, w * .45), mz = Math.min(.2, d * .45), nx = Math.max(1, Math.round((w - mx * 2) / .15)), nz = Math.max(1, Math.round((d - mz * 2) / .15));
    for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) {
      const x = h.min[0] + mx + (w - mx * 2) * i / nx, z = h.min[2] + mz + (d - mz * 2) * k / nz; if (W.blocked(x, z, P.y, .1)) continue;
      const far = Math.hypot(x - P.x, z - P.z), deep = Math.hypot((x - (h.min[0] + h.max[0]) / 2) / w, (z - (h.min[2] + h.max[2]) / 2) / d), s = far + deep * .5;
      if (far < REACH + .25 && s < score && this.clear(P, x, z)) { score = s; best = { x, z }; }
    }
    return best;
  }
  clear(P, x, z) { const W = this.level.world, n = Math.ceil(Math.hypot(x - P.x, z - P.z) / .06); for (let i = 1; i <= n; i++) { const a = P.x + (x - P.x) * i / n, b = P.z + (z - P.z) * i / n; if (W.blocked(a, b, P.y, .085) || Math.abs(W.groundAt(a, b, P.y) - P.y) > .05) return false; } return true; }

  enter() {
    const P = this.P, to = this.at, h = this.near; if (!h) return; this.in = h; this.t = 0; this.near = null;
    const dx = to.x - P.pos.x, dz = to.z - P.pos.z, far = Math.hypot(dx, dz);
    this.go = { x: P.pos.x, z: P.pos.z, yaw: P.yaw, to, secs: Math.max(.12, far / 1.5), far, face: far > .12 ? Math.atan2(dx, dz) : P.yaw };
    P.locked = P.posed = true; P.speed = 0; this.game.cat.setPose('sneak', 12); this.game.sound('pad');
    const R = this.game.rig; this.view = { pitch: R.pitch, dist: R.dist };
  }
  leave() {
    const P = this.P; if (!this.in) return; this.in = null; if (this.go) { this.go = null; P.locked = false; } P.posed = false; this.game.ui.den?.(false);
    if (this.view) { this.game.rig.pitch = Math.max(this.game.rig.pitch, this.view.pitch); this.view = null; }
  }

  update(dt) {
    this.crimes?.update(dt);
    const g = this.game, P = this.P; if (g.mode !== 'play') { if (this.in) this.leave(); return; }
    if (!this.in) { this.look(); if (this.level.mischief?.inBox && P.hidden) this.drain(dt); return; }
    this.t += dt; const G = this.go;
    if (G) {
      const k = Math.min(1, this.t / G.secs), turn = Math.atan2(Math.sin(G.face - G.yaw), Math.cos(G.face - G.yaw));
      P.pos.x = G.x + (G.to.x - G.x) * k; P.pos.z = G.z + (G.to.z - G.z) * k; P.yaw = G.yaw + turn * Math.min(1, k * 2.5); P.speed = k < 1 ? G.far / G.secs : 0;
      if (k >= 1) { this.go = null; this.t = 0; P.locked = false; this.view.yaw = this.outside(); this.face = this.room(); g.ui.den?.(true); if (g.time - this.said > 14) { this.said = g.time; this.say(DENS[KINDS[this.in.tag][0]]); } }
      return;
    }
    if (P.arc || P.locked || P.speed > .1 || !this.level.world.hiddenAt(P.pos.x, P.pos.y, P.pos.z)) { this.leave(); return; }
    this.drain(dt);
    // flat out while anybody is close, or tucked up if not; and he watches them go by
    let who = null, far = 4.5; for (const h of this.level.humans || []) { const d = Math.hypot(h.root.position.x - P.pos.x, h.root.position.z - P.pos.z); if (h.catcher && h.root.visible && d < far) { far = d; who = h; } }
    P.yaw += Math.atan2(Math.sin(this.face - P.yaw), Math.cos(this.face - P.yaw)) * Math.min(1, dt * 5);
    P.idle = 0; P.posed = true; const pose = who ? 'hunt' : 'loaf'; if (g.cat.poseName !== pose && g.cat.poseName !== 'meow') g.cat.setPose(pose, 5);
    if (who) g.cat.notice?.(who.eye, .4);
    if (who && far < 1.5 && g.time - this.spoke > 18) { this.spoke = g.time; this.say(NEAR); }
    // the camera comes down to his level
    const R = g.rig; if (!R.fixed && R.manualT <= 0) { R.pitch += (.16 - R.pitch) * Math.min(1, dt * 2.5); const y = this.view.yaw; if (y != null) R.yaw += Math.atan2(Math.sin(y - R.yaw), Math.cos(y - R.yaw)) * Math.min(1, dt * 3); }
  }
  // Which way round the camera has a clear view in at him, as near as possible to where it is now.
  outside() {
    const P = this.P.pos, W = this.level.world, now = this.game.rig.yaw, p = new THREE.Vector3(); let best = null, most = -1;
    for (const a of [0, .35, -.35, .7, -.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.1, -2.1, 2.45, -2.45, 2.8, -2.8, 3.14]) {
      let d = 0; for (; d < 1.25; d += .1) if (W.inside(p.set(P.x + Math.sin(now + a) * d, P.y + .2 + d * .16, P.z + Math.cos(now + a) * d))) break;
      if (d >= 1.2) return now + a; if (d > most) { most = d; best = now + a; }
    }
    return best;
  }
  // Which way to lie, so that neither his nose nor his tail is in a wall: the nearest to how he came in.
  room() {
    const P = this.P.pos, W = this.level.world, now = this.P.yaw, p = new THREE.Vector3(); let best = now, least = 1e9;
    for (const a of [0, .4, -.4, .8, -.8, 1.2, -1.2, 1.57, -1.57, 2, -2, 2.4, -2.4, 3.14]) {
      let n = Math.abs(a) * .1; for (const d of [.2, .3, -.2, -.3, -.42, -.54]) if (W.inside(p.set(P.x + Math.sin(now + a) * d, P.y + .12, P.z + Math.cos(now + a) * d))) n++;
      if (n < least) { least = n; best = now + a; }
    }
    return best;
  }
  // Being properly out of sight calms people down sooner than just standing in the shade.
  drain(dt) { for (const h of this.level.humans || []) if (h.catcher && h.meter > 0 && !h.mime?.hunting && (h.calm ?? 9) > .6) h.meter = Math.max(0, h.meter - DRAIN * dt); }
}
