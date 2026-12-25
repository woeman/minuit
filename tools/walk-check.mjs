// Walks Pépin about without a browser and fails if a paw that is down skids, if any joint skips, or if two cats move in step.
// Run: node tools/walk-check.mjs   (after tools/sync.sh, from /tmp/mt)
import * as THREE from 'three';
import { Cat, POSES } from '../js/cat.js';
import { STANCES } from '../js/stances.js';
import { TANTRUMS } from '../js/tantrums.js';
import { Player } from '../js/player.js';
import { World } from '../js/world.js';

const only = process.argv[2];   // a word from a check's name runs just the walks that have it
const dt = 1 / 60, PAWS = ['fl', 'fr', 'bl', 'br'];
const NAMES = ['head', 'knee', 'hock', 'knee', 'hock', 'elbow', 'shoulder', 'elbow', 'shoulder'];
let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const spots = (c) => { c.root.updateMatrixWorld(true); return PAWS.map(f => c.body.localToWorld(c.feet[f].clone())); };

// Follows his paws and joints through play(t), which returns the stick, sneak and so on.
function follow(name, secs, play, { skid = .06, fast = 6, box, stance = null, fury = 0 } = {}) {
  if (only && !name.includes(only)) return null;
  const world = new World(); if (box) world.add(...box); const P = new Player(new Cat()), c = P.cat; P.stance = stance; c.fury = fury; P.place(0, 0, 0, 0);
  let prev = null, slid = 0, down = 0, worst = 0, quick = 0, over = 0, joints = null, low = 1, when = 0, which = 0, lifted = [];
  for (let t = 0; t < secs; t += dt) {
    P.update(dt, { x: 0, y: 0, ...play(t, P) }, 0, world);
    const now = spots(c);
    if (prev) now.forEach((p, i) => {
      if (!lifted[i] && !(c.paws?.at[PAWS[i]].up ?? p.y > (i < 2 ? .0215 : .0135))) { const d = Math.hypot(p.x - prev[i].x, p.z - prev[i].z); down += dt; slid += d; worst = Math.max(worst, d / dt); }
      low = Math.min(low, p.y);
    });
    const J = [c.head.getWorldPosition(new THREE.Vector3()), ...['bl', 'br'].flatMap(k => [c.legs[k].knee, c.legs[k].hock]), ...['fl', 'fr'].flatMap(k => [c.legs[k].elbow, c.legs[k].shoulder])].map((v, i) => i ? c.body.localToWorld(v.clone()) : v);
    if (joints) J.forEach((v, i) => { const q = v.distanceTo(joints[i]) / dt; if (q > quick) { quick = q; when = t; which = i; } });
    for (const k of PAWS) over = Math.max(over, c.legs[k].foot.distanceTo(c.feet[k]));
    joints = J; prev = now; lifted = now.map((p, i) => c.paws?.at[PAWS[i]].up ?? p.y > (i < 2 ? .0215 : .0135));
  }
  const rate = slid / Math.max(down, 1e-6);
  check(rate < skid && quick < fast && low > -.004 && [rate, quick].every(Number.isFinite), `${name}: paws on the floor drift ${(rate * 100).toFixed(1)} cm/s, quickest joint ${quick.toFixed(1)} m/s (${NAMES[which]}, at ${when.toFixed(1)} s), paw out of reach by ${(over * 100).toFixed(1)} cm`);
  return P;
}
const go = (x, z, more) => ({ world: { x, z }, ...more });
follow('standing', 5, () => ({}));
follow('walking slowly', 5, () => go(0, .35));
follow('walking', 5, () => go(0, .6));
follow('trotting', 5, () => go(0, 1));
for (const k in STANCES) follow(`${k}: off, round, stood and sat`, 14, t => t < 3 ? go(0, 1) : t < 5 ? go(Math.sin(t * 1.2), Math.cos(t * 1.2)) : {}, { stance: k, skid: .09, fast: 7 });
follow('angry: off, round, stood and sat', 14, t => t < 3 ? go(0, 1) : t < 5 ? go(Math.sin(t * 1.2), Math.cos(t * 1.2)) : {}, { fury: 1, skid: .09, fast: 7 });
follow('sneaking', 5, () => go(0, 1, { sneak: true }));
follow('round in a circle', 6, t => go(Math.sin(t * 1.2), Math.cos(t * 1.2)), { skid: .09 });
follow('stopping and starting', 8, t => t % 2 < 1 ? go(0, 1) : {}, { skid: .09 });
follow('about turn', 6, t => t % 3 < 1.5 ? go(0, 1) : go(0, -1), { skid: .2, fast: 9 });
follow('left to himself for a minute and a half', 95, () => ({}), { fast: 5 });
const W = follow('nose to a wall', 4, () => go(0, 1), { box: [[-1, 0, .6], [1, 1, .8]] }); if (W) { const g = W.cat.gait; W.update(dt, go(0, 1), 0, W.world); check(W.cat.gait === g, 'he does not march on the spot against it'); }

if (!only) { // back, front, back, front: the order a cat's feet come down in
  const world = new World(), P = new Player(new Cat()), c = P.cat, seen = []; P.place(0, 0, 0, 0); let up = {};
  for (let t = 0; t < 5; t += dt) { P.update(dt, go(0, .4), 0, world); for (const f of PAWS) { const u = c.paws.at[f].up; if (up[f] && !u && t > 2) seen.push(f); up[f] = u; } }
  const s = seen.join(' '), i = s.indexOf('bl'); check(s.slice(i).startsWith('bl fl br fr bl fl br fr'), 'his paws land in a cat\u2019s order: ' + s.slice(i, i + 23));
}
if (!only) { // every pose, from every other: no joint leaps, and he ends with his paws where the pose wants them
  let quick = 0, off = 0, which = ''; const names = Object.keys(POSES);
  for (const a of names) for (const b of names) {
    const c = new Cat(); c.setPose(a, 5); for (let i = 0; i < 40; i++) c.update(dt); c.setPose(b, 5); let was = spots(c);
    for (let i = 0; i < 150; i++) { c.update(dt); const now = spots(c); now.forEach((p, k) => { const v = p.distanceTo(was[k]) / dt; if (v > quick) { quick = v; which = `${a} to ${b}`; } }); was = now; }
    if (b !== 'groom' && !(b in TANTRUMS)) for (const f of PAWS) { const d = c.feet[f].distanceTo(new THREE.Vector3(...c.pose[f])); if (d > off) off = d; }
  }
  check(quick < 5 && off < .03, `every pose into every other: quickest paw ${quick.toFixed(1)} m/s (${which}), furthest from its place ${(off * 100).toFixed(1)} cm`);
}
if (!only) { // two cats, same pose, same moment
  const a = new Cat(), b = new Cat(); for (const c of [a, b]) c.setPose('sit'); let apart = 0;
  for (let i = 0; i < 900; i++) { a.update(dt); b.update(dt); apart = Math.max(apart, Math.abs(a.head.rotation.y - b.head.rotation.y)); }
  check(apart > .15, 'two cats sat together look about on their own account');
}
process.exit(bad ? 1 : 0);
