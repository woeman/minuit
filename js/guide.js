// Somebody who has never played this should always know what to do next. This is what tells them.
//   The first steps, in the flat: walk, jump, knock something off, open the door. Each is done by doing it. Shown once.
//   The trail: gold paw prints to the next point on the way (ways.js), when it is asked for (H, or the ? button), and by
//   itself when he has got no further for a while. It never plays the game for anybody: it only says where, and what.
import * as THREE from 'three';
import { WAYS, FIRST_STEPS } from './ways.js';

const KEY = 'minuit-steps', CELL = .2, STRIDE = .3, PAWS = 44, LONG = 9;
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch { } };
const PATIENCE = [40, 55, 75];          // seconds without getting anywhere before he is told: the first time, the second, and after that

// One paw print, four toes and a pad, lying flat and pointing along +z.
function pawGeo() {
  const parts = [[0, -.012, .024, .02], [-.026, .016, .009, .012], [-.01, .03, .009, .013], [.01, .03, .009, .013], [.026, .016, .009, .012]], pos = [], idx = [];
  for (const [x, z, a, b] of parts) { const o = pos.length / 3, N = 12; pos.push(x, 0, z); for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 2; pos.push(x + Math.cos(t) * a, 0, z + Math.sin(t) * b); idx.push(o, o + 1 + (i + 1) % N, o + 1 + i); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}

// The shortest walk from a to b on the floor he is on, round whatever is in the way, as a list of points. If b can't be
// walked to (it is up on something), it goes as near as it can.
export function walk(world, a, b, most = 9000) {
  const W = 1 << 12, key = (i, j) => (i + 2048) * W + j + 2048, at = (i, j) => [a.x + i * CELL, a.z + j * CELL], h = (i, j) => { const [x, z] = at(i, j); return Math.hypot(x - b.x, z - b.z) / CELL; };
  const cost = new Map([[key(0, 0), 0]]), from = new Map(), shut = new Map(), done = new Set(), heap = [[h(0, 0), 0, 0]]; let best = [0, 0], near = h(0, 0);
  const push = (n) => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; for (let i = 0; ;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return top; };
  const wall = (i, j) => { const k = key(i, j); let v = shut.get(k); if (v === undefined) { const [x, z] = at(i, j); shut.set(k, v = !!world.blocked(x, z, a.y, .12, .25)); } return v; };
  while (heap.length && done.size < most) {
    const [, i, j] = pop(), k = key(i, j); if (done.has(k)) continue; done.add(k);
    const d = h(i, j); if (d < near) { near = d; best = [i, j]; } if (d < 1) break;
    for (let x = -1; x < 2; x++) for (let z = -1; z < 2; z++) {
      if (!x && !z || Math.abs(i + x) > 2000 || Math.abs(j + z) > 2000 || wall(i + x, j + z) || x && z && (wall(i + x, j) || wall(i, j + z))) continue;
      const n = key(i + x, j + z), c = cost.get(k) + Math.hypot(x, z); if (c < (cost.get(n) ?? Infinity)) { cost.set(n, c); from.set(n, [i, j]); push([c + h(i + x, j + z), i + x, j + z]); }
    }
  }
  const out = []; for (let n = best; n; n = from.get(key(...n))) out.unshift(at(...n)); return out;
}

export class Guide {
  constructor(game) {
    this.game = game; this.on = get('minuit-help') !== 'off';
    const mat = () => new THREE.MeshBasicMaterial({ color: '#ffcf7a', transparent: true, opacity: 1, depthWrite: false, fog: false, side: THREE.DoubleSide });
    this.paws = new THREE.InstancedMesh(pawGeo(), mat(), PAWS); this.paws.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(PAWS * 3), 3); this.paws.material.toneMapped = this.paws.material.fog = false;
    this.ring = new THREE.Mesh(new THREE.RingGeometry(.15, .19, 40).rotateX(-Math.PI / 2), mat());
    this.drop = new THREE.Mesh(new THREE.ConeGeometry(.035, .08, 4).rotateX(Math.PI), mat());
    this.group = new THREE.Group(); this.group.add(this.paws, this.ring, this.drop); this.group.userData.dynamic = true; this.group.visible = false;
    for (const o of this.group.children) { o.frustumCulled = false; o.userData.dynamic = true; o.renderOrder = 3; }
  }
  set(on) { this.on = on; put('minuit-help', on ? 'on' : 'off'); if (!on) this.hide(); }
  get teaching() { return !!this.steps; }

  // A new level. This has to outlive the last one, which throws away everything it had in it.
  leave() { this.group.removeFromParent(); this.hide(); this.end(false); }
  enter(level) {
    this.level = level; level.scene.add(this.group); this.i = 0; this.t = 0; this.told = 0; this.seen = 0; this.walked = 0; this.last = null; this.k = 0; this.turn = null;
    this.way = WAYS[level.id] || null;
    if (level.id === 'home' && this.on && !this.game.watch && !get(KEY)) { this.steps = FIRST_STEPS; this.n = -1; }
  }

  // ---------- the first steps ----------
  _next() {
    const s = this.steps[++this.n], G = this.game; if (!s) { put(KEY, '1'); this.end(true); return; }
    this.k = 0; if (this.n) G.sound('chime'); G.ui.lesson?.({ text: s.text, n: this.n + 1, of: this.steps.length });
    if (s.at) this.lead(s.at, Infinity); else this.hide(); G.lessonDone = () => { put(KEY, '1'); this.end(true); };
  }
  end(shut) { if (!this.steps) return; this.steps = null; this.hide(); if (shut) this.game.ui.lesson?.(null); }

  // ---------- where next ----------
  // The next point on the way: { at, say }, or the nearest thing there is to do.
  next() {
    const G = this.game, P = G.player.pos, W = this.way;
    if (W) return W[Math.min(this.i, W.length - 1)];
    let best = null, near = 1e9; for (const s of this.level.spots || []) { if (s.judge || s.used || s.when && !s.when() || s.pos.z > 90) continue; const d = s.pos.distanceTo(P); if (d < near) { near = d; best = s; } }
    return best && { at: best.pos.toArray(), say: `${best.label}.` };
  }
  _track() {
    const W = this.way, P = this.game.player.pos; if (!W) return;
    for (let j = W.length - 1; j >= this.i; j--) {
      const s = W[j]; if (s.stay) continue;
      const here = Math.hypot(s.at[0] - P.x, s.at[2] - P.z) < (s.r || .7) && Math.abs(s.at[1] - P.y) < (this.level.heights ? 9 : .3);
      if (here || s.done?.(this.game)) { this.i = j + 1; this.t = 0; if (this.show !== Infinity) this.hide(); return; }
    }
  }
  // Somebody has asked.
  // turn: bring the camera round to the trail as well, which nobody wants unless they asked.
  ask(turn) { const G = this.game; if (this.steps) return; const s = G.mode === 'play' && !G.duel && !G.watch && this.level && this.next(); if (!s) return; this.lead(s.at, LONG); G.ui.nudge?.(s.say); G.sound('tap'); this.t = 0; if (turn && this.ahead) { const P = G.player.pos; this.turn = { yaw: Math.atan2(P.x - this.ahead[0], P.z - this.ahead[1]), t: 1.2 }; } }

  // ---------- the trail ----------
  lead(at, secs) { this.at = new THREE.Vector3(...at); this.show = secs; this.age = 0; this.group.visible = true; this._lay(); }
  hide() { this.show = 0; if (this.group) this.group.visible = false; }
  _lay() {
    const G = this.game, W = this.level.world, P = G.player.pos, B = this.at; this.laid = P.clone();
    const line = this.level.heights ? [[P.x, P.z], [B.x, B.z]] : walk(W, P, B); if (Math.hypot(line.at(-1)[0] - B.x, line.at(-1)[1] - B.z) < 1.2) line.push([B.x, B.z]);
    let far = 0; this.ahead = line.find((q, i) => i && (far += Math.hypot(q[0] - line[i - 1][0], q[1] - line[i - 1][1])) > 1.6) || line.at(-1);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(1.6, 1, 1.6); let n = 0, left = STRIDE * 1.4;
    for (let i = 1; i < line.length && n < PAWS; i++) {
      const [x0, z0] = line[i - 1], [x1, z1] = line[i], d = Math.hypot(x1 - x0, z1 - z0); if (d < 1e-4) continue; const a = Math.atan2(x1 - x0, z1 - z0);
      while (left < d && n < PAWS) { const k = left / d, s = n % 2 ? .055 : -.055, x = x0 + (x1 - x0) * k + Math.cos(a) * s, z = z0 + (z1 - z0) * k - Math.sin(a) * s; Q.setFromAxisAngle(up, a); M.compose(new THREE.Vector3(x, W.groundAt(x, z, this.level.heights ? P.y + 1.2 : P.y) + .016, z), Q, S); this.paws.setMatrixAt(n++, M); left += STRIDE; }
      left -= d;
    }
    this.paws.count = n; this.paws.instanceMatrix.needsUpdate = true;
    const y = this.level.heights ? W.groundAt(B.x, B.z, Math.max(P.y, B.y) + 1.2) : B.y; this.ring.position.set(B.x, y + .02, B.z); this.top = y;
  }
  _glow(dt) {
    this.age += dt; const fade = Math.min(1, this.age * 2.5, this.show === Infinity ? 1 : (this.show - this.age) * 1.5), c = new THREE.Color(); if (fade <= 0) return this.hide();
    if (this.laid.distanceTo(this.game.player.pos) > .55 && !this.game.player.arc) this._lay();
    for (let i = 0; i < this.paws.count; i++) { const w = Math.pow(.5 + .5 * Math.sin(i * .55 - this.age * 5), 3); this.paws.setColorAt(i, c.setRGB(1, .5 + .32 * w, .06 + .4 * w)); }
    this.paws.material.opacity = .92 * fade; this.paws.instanceColor.needsUpdate = true; const b = Math.sin(this.age * 4); this.ring.scale.setScalar((this.at.y > .1 && !this.level.heights ? .55 : 1) * (1 + .08 * b)); this.ring.material.opacity = (.7 + .2 * b) * fade;
    this.drop.position.set(this.at.x, this.top + .34 + .03 * b, this.at.z); this.drop.rotation.y = this.age * 1.6; this.drop.material.opacity = fade;
  }

  // live: he is being played, and nothing else is going on.
  update(dt, live) {
    const G = this.game, P = G.player; if (!this.level) return;
    if (!live) { this.last = null; if (this.show && this.show !== Infinity) this.hide(); this.group.visible = false; return; }
    if (this.last) { const d = Math.hypot(P.pos.x - this.last.x, P.pos.z - this.last.z); if (d < .5) this.walked += d; } this.last = P.pos.clone();
    if (this.steps && (this.level.flags?.open || this.level.flags?.hanging)) { put(KEY, '1'); this.end(true); }
    if (this.steps) { if (this.n < 0) { if ((this.k += dt) > .6) this._next(); } else { this.k += dt; if (this.steps[this.n].done(G, this)) this._next(); } }
    this._track();
    // He is getting nowhere. Waiting in a hiding place is not nothing, so that counts for less.
    if (this.on && !this.steps && !this.level.lesson && !G.senses.hunted) {
      this.t += dt * (P.hidden ? .4 : 1); if (this.t > PATIENCE[Math.min(this.told, 2)] && !(G.senses.worst > .3)) { this.told++; this.ask(); }
    }
    if (this.turn) { const R = G.rig, c = G.input.camera(), d = Math.atan2(Math.sin(this.turn.yaw - R.yaw), Math.cos(this.turn.yaw - R.yaw)); if ((this.turn.t -= dt) < 0 || c.yaw || G.input.look.x || Math.abs(d) < .03) this.turn = null; else R.yaw += d * (1 - Math.exp(-dt * 5)); }
    this.group.visible = !!this.show; if (this.show) this._glow(dt);
  }
}
