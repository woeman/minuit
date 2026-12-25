// The mimes. Of everybody in Paris they are the ones who really want to catch a cat.
//
// A mime goes from one spot to the next. At each he does a turn, with eyes for nothing but his invisible wall, and then
// shades his eyes and looks about: that is the time to be behind something. If he hears a cat he comes to see; if he has
// a proper look at one he gives chase, faster than Pépin walks and slower than he runs, until he has lost sight of him.
//
//   new Mime(game, level, human, { beats: [{ x, z, face, act, secs, look }], roam: [x0, z0, x1, z1], range, fov })
// away: he has eyes for nothing but his act. h.blind works on him as on anybody else, for a level that wants him out of it.
// face, look: which way he faces for his turn, and then to look about, in degrees. act: a move in acting.js. secs: how long.
// roam: he never leaves this. chase: false keeps him where he is; he then catches like anyone else, by seeing enough.
import * as THREE from 'three';
import { Human, PEOPLE } from './human.js';
import { nerve } from './nerve.js';

const RAD = Math.PI / 180, CELL = .25, WIDE = .26;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const LOOK = 3.4, GRAB = .72;

// Put one into a level that has been built: who is 'mime' or 'mimette', o as above.
export function addMime(game, level, who, o) {
  const h = new Human(PEOPLE[who]); level.scene.add(h.root); level.humans.push(h); if (level.people && level.people !== level.humans) level.people.push(h);
  const m = new Mime(game, level, h, o); (level.mimes ||= []).push(m); return m;
}
// For watch-me-play: is no mime likely to look his way for this many seconds?
export const unseen = (g, secs = 2.5) => (g.level.mimes || []).every(m => { const d = flat(m.h.root.position, g.player.pos); return !m.h.root.visible || m.state === 'perform' && m.busy > secs || d > m.h.range + 1.5 && !m.hunting; });

export class Mime {
  constructor(game, level, h, o) {
    Object.assign(this, { game, level, h, beats: o.beats, roam: o.roam, chase: o.chase !== false });
    h.mime = this; h.range = o.range || 6; h.fov = (o.fov || 95) * RAD; h.walk = 1.05; h.lines = o.lines || (h.id === 'mimette' ? ['mimeWall', 'mimeWeep'] : ['mimeBox', 'mimeRope']);
    this.i = 0; this.state = 'perform'; this.t = 0; this.lost = 0; this.tired = 0; this.said = 0;
    const b = this.beats[0]; h.root.position.set(b.x, 0, b.z); h.yaw = b.face * RAD; h.faceTo = h.yaw; this.away = true;
  }
  get beat() { return this.extra || this.beats[this.i]; }
  // Something has set him off where he stands: a bus whose doors open is worth a turn of its own.
  turn(act, secs, face) {
    if (!['walk', 'look', 'perform'].includes(this.state)) return;
    const p = this.h.root.position; this.h.setPath([]); this.extra = { x: p.x, z: p.z, face, act, secs }; this.go('perform');
  }
  // Seconds he will still be wrapped up in his act, or 0 if he is looking about, walking or after somebody.
  get busy() { return this.state === 'perform' ? Math.max(0, this.beat.secs - this.t) : 0; }
  get hunting() { return this.state === 'hunt'; }
  go(state) { this.state = state; this.t = 0; this.acted = 0; }

  // ---------- noticing ----------
  // Something at this place made a noise.
  hear(at) {
    if (this.state === 'hunt' || !this.chase && this.state === 'curious') return;
    this.at = new THREE.Vector3(at.x, 0, at.z);
    if (this.state !== 'curious') { this.go('curious'); this.h.setPath([]); this.h.play('listen'); } else if (this.arrived) this.arrived = this.t;
  }
  // He has seen enough.
  hunt() {
    if (this.state === 'hunt') return;
    this.go('hunt'); this.lost = 0; this.replan = 0; this.h.moves.length = 0; this.game.chased?.(this);
  }

  // ---------- every frame ----------
  // live: false while a scene is playing, when he only carries on with his act.
  update(dt, live) {
    if (live && this.idle) { this.idle = 0; this.acted = this.h.moves.length ? 1 : 0; }   // the scene is over: his turn starts here
    const { h, game } = this, P = game.player.pos, W = this.level.world;
    if (!h.root.visible) return;
    if (this._ringside(dt)) return;
    if (!live) { if (this.state === 'perform' && !h.path.length) { this.idle = (this.idle || 0) + dt; this._act(this.idle, 1e9); } else if (h.path.length && this.state === 'hunt') h.setPath([]); return; }
    if (this.held) { if (this.held !== 'walk') h.setPath([]); return; }   // busy with a trick (mime-tricks.js), which moves him and clears it
    this.t += dt; if (this.tired > 0) this.tired -= dt;
    this._makeRoom(dt);
    const beat = this.beat;
    if (this.state !== 'hunt') { h.mood = null; h.reach = 0; h.walk = 1.05; }
    switch (this.state) {
      case 'perform':
        this.away = true; h.lookAt = null; h.scanAmp = 0; h.faceTo = beat.face * RAD; this._act(this.t);
        if (this.t > beat.secs) this.go('look');
        break;
      case 'look':
        this.away = false; h.faceTo = (beat.look ?? beat.face) * RAD; if (this.t < dt * 1.5) { h.play('shade'); h.scan = 0; } h.scanAmp = .95; h.scanRate = 1.9;
        if (this.t > LOOK) { h.scanAmp = 0; if (this.extra || this.beats.length > 1) { if (this.extra) this.extra = null; else this.i = (this.i + 1) % this.beats.length; this._walkTo(this.beat); this.go('walk'); } else this.go('perform'); }
        break;
      case 'walk':
        this.away = false; h.scanAmp = .35; h.scanRate = 1.2;
        if (!h.path.length) { if (flat(h.root.position, beat) > .5 && this.t < 30) this._walkTo(beat); else { h.scanAmp = 0; this.go('perform'); } }
        break;
      case 'curious': {
        this.away = false; h.scanAmp = 0;
        const d = flat(h.root.position, this.at);
        if (!this.acted) { this._face(this.at); if (this.t > 1.5) { this.acted = 1; this.arrived = 0; if (this.chase && d > 1.1) { h.walk = .95; this._walkTo(this.at, 1.0); } } }
        else if (h.path.length && !(h.meter > .5 && this.sees)) { h.walk = .95; }
        else if (h.path.length) { h.setPath([]); }
        else {
          if (!this.arrived) { this.arrived = this.t; h.play('shade'); h.scan = 0; }
          if (this.sees) this._face(P); else { h.scanAmp = .9; h.scanRate = 1.9; }
          if (this.t - this.arrived > 3.2 && h.meter < .5) { h.scanAmp = 0; h.lookAt = null; h.play('bof'); this._walkTo(beat); this.go('walk'); }
        }
        break;
      }
      case 'hunt': {
        this.away = false; h.scanAmp = 0; h.mood = 'gleeful'; h.walk = nerve.now.chase; h.lookAt = P.clone();
        const d = flat(h.root.position, P); h.reach = d < 2.2 ? .7 : .25;
        this.lost = this.sees ? 0 : this.lost + dt;
        if (d < GRAB && P.y < 1.5 && W.lineClear(h.eye, P.clone().setY(P.y + .2)) && !game.player.locked && !h.blind) { h.setPath([]); this.game.caught(h); return; }
        // he goes on to where he last saw him, and a moment longer: diving under a chair in front of him doesn't fool anybody
        if (this.lost < nerve.now.keen) this.at = new THREE.Vector3(P.x, 0, P.z);
        if ((this.replan -= dt) <= 0) { this.replan = .3; this._walkTo(this.at, .2); }
        if (this.lost > nerve.now.keen && (!h.path.length || this.lost > 6) || this.t > 18) {
          h.reach = 0; h.setPath([]); h.meter = Math.min(h.meter, .55); this.tired = this.t > 18 ? 4 : 0; this.go('search'); h.play('shade'); h.scan = 0;
        }
        break;
      }
      case 'search':
        h.lookAt = null; h.scanAmp = 1.15; h.scanRate = 1.7; this.away = this.tired > 0;
        if (this.t > 2.2 && !this.acted) { this.acted = 1; h.faceTo = h.yaw + Math.PI * .8; }
        if (this.t > 5) { h.scanAmp = 0; h.play('weep'); this.game.shaken?.(this); this.acted = 0; this.go('sulk'); }
        break;
      case 'sulk': this.away = true; if (this.t > 2.6) { this._walkTo(beat); this.go('walk'); } break;
    }
  }
  // Two cats are having it out. Even a mime knows not to walk through that: he drops whatever he was doing, gets off
  // their pavement and watches, and when it is over he applauds, which gives Pépin time to be somewhere else.
  _ringside(dt) {
    const M = this.level.life?.marcel, h = this.h, p = h.root.position;
    if (!M?.busy) {
      if (this.seat) { this.seat = null; h.setPath([]); h.meter = 0; h.lookAt = null; if (this.game.mode === 'play') { this.extra = { x: p.x, z: p.z, face: h.yaw / RAD, act: 'cheer', secs: 6 }; this.idle = 0; this.go('perform'); } }
      return false;
    }
    if (this.held) return false;   // his trick is put away first
    const [x0, z0, x1, z1] = M.duel.ring, mid = { x: (x0 + x1) / 2, y: M.duel.y + .3, z: (z0 + z1) / 2 };
    if (!this.seat) {
      const near = p.x > x0 - 1 && p.x < x1 + 1 && p.z > z0 - 1.6 && p.z < z1 + 1.6;
      if (!near && !this.hunting && this.state !== 'curious') return false;   // too far off to notice
      const [a, b, c, d] = this.roam; let best = p, least = near ? 1e9 : 0;
      // off to one side: neither in the ring nor in front of whoever is watching it
      for (let z = b; near && z <= d; z += .4) for (let x = a; x <= c; x += .4) { const off = Math.max(x0 - x, x - x1); if (off < 1 || !this.free(x, z)) continue; const far = Math.hypot(x - p.x, z - p.z) + Math.abs(z - mid.z) * .5 + off * .3; if (far < least) { least = far; best = { x, z }; } }
      this.seat = best; h.moves.length = 0; h.reach = 0; h.scanAmp = 0; h.mood = 'delighted'; h.walk = 1.7; h.meter = 0; this.sees = false; this.away = true; this.extra = null; this.go('perform'); if (near) this._walkTo(best); else h.setPath([]);
    }
    h.meter = 0; if (!h.path.length) this._face(mid);
    return true;
  }
  _act(t, secs = this.beat.secs) { const M = 6.6, n = Math.floor(t / M); if (n + 1 !== this.acted && t < secs - 1.5) { this.acted = n + 1; this.h.play(this.beat.act); } }
  _face(p) { const h = this.h; h.lookAt = new THREE.Vector3(p.x, p.y || .1, p.z); h.faceTo = Math.atan2(p.x - h.root.position.x, p.z - h.root.position.z); }
  // Nobody walks through a mime, though a few would like to.
  _makeRoom(dt) {
    const p = this.h.root.position;
    for (const o of this.level.people || this.level.humans) {
      if (o === this.h || !o.root.visible) continue;
      const q = o.root.position, d = flat(p, q); if (d > .62 || d < 1e-3 || Math.abs(q.y - p.y) > .5) continue;
      const k = (.62 - d) * dt * 5 / d, x = p.x + (p.x - q.x) * k, z = p.z + (p.z - q.z) * k; if (this.free(x, z)) { p.x = x; p.z = z; }
    }
  }

  // ---------- getting there ----------
  free(x, z) { const [a, b, c, d] = this.roam; return x >= a && x <= c && z >= b && z <= d && !this.level.world.blocked(x, z, 0, WIDE, 1.7); }
  _clear(a, b) { const n = Math.ceil(flat(a, b) / .12); for (let i = 1; i <= n; i++) if (!this.free(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false; return true; }
  _walkTo(to, short = 0) {
    const from = this.h.root.position, pts = this.route(from, to); if (!pts) { this.h.setPath([]); return false; }
    // short: how far off to stop
    for (let left = short, a; left > 0 && pts.length;) { const b = pts.at(-1); a = pts.at(-2) || from; const d = flat(a, b); if (d <= left) { pts.pop(); left -= d; } else { pts[pts.length - 1] = { x: b.x + (a.x - b.x) * left / d, z: b.z + (a.z - b.z) * left / d }; left = 0; } }
    this.h.setPath(pts); return pts.length > 0;
  }
  // The way round the furniture: A* over a grid worked out as it goes, then pulled tight.
  route(from, to) {
    const [x0, z0, x1, z1] = this.roam, nx = Math.floor((x1 - x0) / CELL) + 1, nz = Math.floor((z1 - z0) / CELL) + 1;
    const X = i => x0 + (i % nx) * CELL, Z = i => z0 + Math.floor(i / nx) * CELL, ok = new Map(), open = i => { let v = ok.get(i); if (v === undefined) ok.set(i, v = this.free(X(i), Z(i))); return v; };
    const near = p => { let best = -1, bd = 1e9; const ci = Math.round((p.x - x0) / CELL), cj = Math.round((p.z - z0) / CELL); for (let j = Math.max(0, cj - 5); j <= Math.min(nz - 1, cj + 5); j++) for (let i = Math.max(0, ci - 5); i <= Math.min(nx - 1, ci + 5); i++) { const k = j * nx + i, d = Math.hypot(X(k) - p.x, Z(k) - p.z); if (d < bd && open(k)) { bd = d; best = k; } } return best; };
    const end = this.free(to.x, to.z) ? to : null; if (end && this._clear(from, end)) return [{ x: end.x, z: end.z }];
    const goal = near({ x: Math.min(x1, Math.max(x0, to.x)), z: Math.min(z1, Math.max(z0, to.z)) }), start = near(from); if (goal < 0 || start < 0) return null;
    const g = new Map([[start, 0]]), came = new Map(), q = [[0, start]], done = new Set();
    while (q.length) {
      let b = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[b][0]) b = i;
      const [, c] = q.splice(b, 1)[0]; if (c === goal) break; if (done.has(c)) continue; done.add(c);
      const ci = c % nx, cj = Math.floor(c / nx);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const i = ci + di, j = cj + dj; if (!di && !dj || i < 0 || j < 0 || i >= nx || j >= nz) continue;
        const n = j * nx + i; if (done.has(n) || !open(n) || di && dj && !(open(cj * nx + i) && open(j * nx + ci))) continue;
        const v = g.get(c) + Math.hypot(di, dj); if (v < (g.get(n) ?? 1e9)) { g.set(n, v); came.set(n, c); q.push([v + Math.hypot(i - goal % nx, j - Math.floor(goal / nx)), n]); }
      }
    }
    if (goal !== start && !came.has(goal)) return null;
    const path = []; for (let c = goal; c !== undefined; c = came.get(c)) path.unshift({ x: X(c), z: Z(c) });
    if (end) path.push({ x: end.x, z: end.z });
    const out = []; let at = from; for (let i = 0; i < path.length;) { let j = path.length - 1; while (j > i && !this._clear(at, path[j])) j--; out.push(path[j]); at = path[j]; i = j + 1; }
    return out;
  }
}
