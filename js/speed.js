// Keeps the game smooth. A ladder of picture settings runs from everything to the lightest, and the game climbs
// or steps down it by watching how fast the device really draws. Nothing on the ladder needs a level to be reloaded.
// Shaders, picture sizes and models that are fixed at start-up follow quality.low in assets.js instead.
import * as THREE from 'three';

// Timed on a Mac: his long single hairs cost most for what they show, so they thin out first and the tufts that make him fluffy last.
// scale: sharpness. layers, tufts, hairs: Pépin's fur. ease: 0 to 1, how much the extras in a level thin out (game.ease).
// shadow, mirror: drawn afresh every so many frames. cap: frames a second, where a steady 30 beats an uneven 40.
export const LADDER = [
  { scale: 1, layers: 18, tufts: 23000, hairs: 32000, ease: 0, shadow: 1, mirror: 1 },
  { scale: .9, layers: 10, tufts: 15000, hairs: 12000, ease: .3, shadow: 1, mirror: 1 },
  { scale: .86, layers: 10, tufts: 10500, hairs: 7000, ease: .6, shadow: 2, mirror: 2 },
  { scale: .72, layers: 10, tufts: 9000, hairs: 5000, ease: .8, shadow: 2, mirror: 2 },
  { scale: .6, layers: 6, tufts: 7500, hairs: 3500, ease: 1, shadow: 2, mirror: 3 },
  { scale: .52, layers: 6, tufts: 6500, hairs: 3000, ease: 1, shadow: 2, mirror: 3, cap: 30 },
];
const LAST = LADDER.length - 1;
export const speed = { step: 0, now: LADDER[0], low: false };   // what is in use; the fur, shadows and mirror read this

// Decides when to move. Give it the length of every frame drawn, in seconds; it answers with a new step, or null.
export class Pace {
  constructor(step, best = 0) { this.step = step; this.best = best; this.fps = 0; this.tried = 0; this.patience = 12; this.rest(); }
  rest() { this.t = 0; this.n = 0; this.slow = 0; this.good = 0; }          // after a load or a pause: start counting again
  frame(dt) {
    if (dt > .25) { this.t = this.n = 0; return null; }                      // a hiccup, not a pace
    this.t += dt; this.n++; if (this.t < 1) return null;
    const fps = this.fps = this.n / this.t, s = this.step; this.t = this.n = 0; this.age = (this.age ?? 99) + 1;
    const least = s === LAST ? 0 : s === LAST - 1 ? 40 : 50, most = s === LAST ? 28.5 : 56;
    this.slow = fps < least ? this.slow + 1 : 0; this.good = fps >= most ? this.good + 1 : 0;
    if (this.slow >= 2) {
      if (this.tried && this.age < 20) this.patience = Math.min(600, this.patience * 3);   // that was too much for it; wait much longer before trying again
      this.tried = 0; return this.go(s + (fps < 28 && s < LAST - 1 ? 2 : 1));
    }
    if (this.good >= this.patience && s > this.best) { this.tried = 1; return this.go(s - 1); }
    return null;
  }
  go(s) { this.step = Math.max(this.best, Math.min(LAST, s)); this.slow = this.good = 0; this.age = 0; return this.step; }
}

// The player's choice: auto, best or smooth.
export const PICKS = [['auto', 'Automatic'], ['best', 'Best looking'], ['smooth', 'Smoothest']];
const KEY = 'minuit-speed';

export class Speed {
  // apply(rung) sets the sharpness; force is a step number from the address (?quality=3), for tests
  constructor({ low, apply, force = null }) {
    this.low = speed.low = low; this.apply = apply; this.pick = 'auto'; this.last = 0; this.shown = 0;
    let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { }
    if (PICKS.some(p => p[0] === saved.pick)) this.pick = saved.pick;
    this.forced = force != null && LADDER[force] ? +force : null;
    // phones stop one short of everything, so that they don't run hot
    const step = Number.isInteger(saved.step) && LADDER[saved.step] ? saved.step : low ? 2 : 0;
    this.pace = new Pace(Math.max(low ? 1 : 0, step), low ? 1 : 0);
    this.use();
  }
  get step() { return this.forced ?? (this.pick === 'best' ? 0 : this.pick === 'smooth' ? LAST - 1 : this.pace.step); }
  use() { speed.step = this.step; speed.now = LADDER[speed.step]; this.apply(speed.now); }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ pick: this.pick, step: this.pace.step })); } catch { } }
  choose(pick) { this.pick = pick; this.pace.rest(); this.use(); this.save(); }
  rest() { this.pace.rest(); this.last = 0; }

  // Is it time to draw? Screens that refresh 120 times a second get every second turn on phones: it looks the same and saves the battery.
  due(now) {
    const cap = speed.now.cap, gap = cap ? 1000 / cap - 5 : this.low ? 10 : 0;
    return now - this.shown >= gap;
  }
  drew(now) {
    const dt = this.last ? (now - this.last) / 1000 : 0; this.last = this.shown = now; if (!dt) return;
    const was = this.pace.step, to = this.pick === 'auto' && this.forced == null ? this.pace.frame(dt) : (this.count(dt), null);
    if (to != null && to !== was) { this.use(); this.save(); }
  }
  count(dt) { const p = this.pace; if (dt > .25) return; p.t += dt; p.n++; if (p.t >= 1) { p.fps = p.n / p.t; p.t = p.n = 0; } }
}

// ---------- memory and loading ----------
// A smaller copy of a picture, for phones.
export function shrink(img, most) {
  const k = most / Math.max(img.width, img.height); if (!(k < 1)) return img;
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c;
}
const inScene = new Set();    // pictures the graphics card holds for the level being played
const picturesOf = (scene) => {
  const s = new Set();
  scene.traverse(o => { for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k]?.isTexture && !m[k].isRenderTargetTexture && m[k].image) s.add(m[k]); for (const k in m.uniforms) { const t = m.uniforms[k].value; if (t?.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture && t.image) s.add(t); } } });
  return s;
};
const pause = (ms) => new Promise(ok => setTimeout(ok, ms));

// People come from their own files. Wait for them, but not for ever.
export async function everyoneHere(level) {
  const all = [...(level.people || []), ...(level.humans || [])];
  for (let t = 0; t < 6000 && all.some(h => !h.model); t += 50) await pause(50);
}
// Builds every shader and hands over every picture while the screen is still dark, so nothing stutters into view later.
// targets: everything the level is drawn into, null for the screen itself. draw() makes one whole picture.
const kept = new WeakSet();
export async function getReady(renderer, scene, camera, targets, low, draw) {
  const now = picturesOf(scene);
  if (low) for (const t of inScene) if (!now.has(t)) t.dispose();              // only the graphics card's copy; it is sent again if needed
  inScene.clear(); for (const t of now) inScene.add(t);
  let n = 0; for (const t of now) { try { renderer.initTexture(t); } catch { } if (++n % 6 === 0) await pause(0); }
  const was = renderer.getRenderTarget(), built = [];
  for (const t of targets) { renderer.setRenderTarget(t); try { built.push(renderer.compileAsync(scene, camera)); } catch (e) { console.warn('Minuit:', e.message); } }
  renderer.setRenderTarget(was);
  await Promise.race([Promise.all(built), pause(15000)]);
  renderer.shadowMap.needsUpdate = true; draw();
  for (const p of renderer.info.programs || []) if (!kept.has(p)) { kept.add(p); p.usedTimes++; }   // never thrown away, so the next place (or this one again) has less to work out
}

// Once a level's shapes are joined, thousands of empty holders are left behind. Nothing in them can move, so stop working out where they are.
export function rest(scene) {
  const update = THREE.Object3D.prototype.updateMatrixWorld;
  const empty = (o) => { // is there nothing here that could be seen or moved?
    if (o.userData.dynamic) return false;
    let all = !o.isMesh && (o.isGroup || o.type === 'Mesh'); const idle = [];   // not a plain Object3D: the sun's aim is one, and it moves
    for (const c of o.children) if (empty(c)) idle.push(c); else all = false;
    // if something is hung on one later, it wakes up again
    if (!all) for (const c of idle) { const n = c.children.length; c.updateMatrixWorld = function (force) { if (this.children.length !== n) { delete this.updateMatrixWorld; update.call(this, force); } }; }
    return all;
  };
  empty(scene);
}

// Teeth and lashes are thousands of triangles that nobody can see across a room.
export function trim(people, eye) {
  const far = speed.low ? 2.6 : 5;
  for (const h of people) {
    if (!h.model) continue;
    if (!h.fine) { h.fine = []; h.model.traverse(o => { if (o.isMesh && /teeth|lash/.test(o.name)) h.fine.push(o); }); }
    const near = h.root.position.distanceToSquared(eye) < (far + 1.6) ** 2; for (const o of h.fine) o.visible = near;
  }
}
