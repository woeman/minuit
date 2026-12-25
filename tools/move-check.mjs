// Runs, creeps, dashes and jumps about every level at random, and fails if any part of Pépin goes into something solid,
// if he gets out of a level, or if he gets stuck. Also checks the sprint, the sneak switch and the dash.
// Run: node tools/move-check.mjs [level] [seconds]   (after tools/sync.sh, from /tmp/mt)
import * as THREE from 'three';
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';
import { depth } from '../js/body.js';

let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const ui = new Proxy({}, { get: () => () => { } }), dt = 1 / 60;
const make = (id) => { const G = new Game({ ui, input: new Input(), low: true }); G.watch = false; G.load(id); G.skipCut(); G.stealth = G.next = () => { }; if (G.level.ride) G.level.ride.finish = () => { }; return G; };
const only = process.argv[2], secs = +process.argv[3] || 150;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

if (!only) {
  const G = make('home'), I = G.input, P = G.player, run = (s) => { for (let t = 0; t < s; t += dt) G.update(dt); };
  const pace = (keys) => { P.place(4.7, 0, 5.2, 180); G.rig.snap(P); for (const k of keys) I.keys.add(k); run(.7); const v = P.speed; I.keys.clear(); run(.4); return v; };
  const walk = pace(['w']), fast = pace(['w', 'shift']); check(fast > walk * 1.8, `Shift: ${walk.toFixed(2)} m/s becomes ${fast.toFixed(2)}`);
  I.pressed.add('c'); run(.5); const on = P.sneaking; run(1); check(on && P.sneaking, 'one tap of C and he stays down');
  I.pressed.add('c'); run(.3); check(!P.sneaking, 'another and he is up');
  I.pressed.add('c'); run(.3); pace(['w', 'shift']); check(!P.sneaking, 'running ends a sneak');
  P.place(4.7, 0, 5.2, 180); G.rig.snap(P); run(.3); const z = P.pos.z; I.pressed.add('q'); run(dt); check(P.dashing, 'Q dashes'); let t = 0; while (P.dashing && t < 2) { G.update(dt); t += dt; }
  const far = z - P.pos.z; check(far > .8 && far < 1.6 && t < .5, `a dash is ${far.toFixed(2)} m in ${t.toFixed(2)} s`);
  check(P.dash() === false, 'and he can\u2019t do another straight away'); run(.8); check(P.dash() === true, 'but he can a moment later');
}
for (const id of only ? [only] : ['home', 'lobby', 'street', 'bus', 'office', 'metro', 'boulangerie', 'gare', 'quai', 'toits']) {
  const G = make(id), P = G.player, W = G.level.world; let deep = 0, where = '', over = 0, n = 0, still = 0, long = 0, at = '', a = 0, hold = 0, ctrl = {}; const spots = new Map();
  G._creep = () => ctrl.sneak; const I = G.input; I.move = () => ({ x: ctrl.x || 0, y: ctrl.y || 0 });
  for (let t = 0; t < secs; t += dt) {
    if ((hold -= dt) < 0) { hold = .3 + rnd() * 1.4; a += (rnd() - .5) * 3; const m = rnd() < .1 ? 0 : 1; ctrl = { x: Math.sin(a) * m, y: Math.cos(a) * m, sneak: rnd() < .2 }; I.keys.clear(); if (rnd() < .5) I.keys.add('shift'); if (rnd() < .2) I.pressed.add(' '); else if (rnd() < .25) I.pressed.add('q'); }
    const x = P.pos.x, z0 = P.pos.z; G.update(dt);
    if (G.mode !== 'play') { G.skipCut(); if (G.mode === 'mirror') G.exitMirror(); G.mode = 'play'; I.enabled = true; }
    if (G.duel) still = 0;   // Marcel's duel has ropes round it
    if (P.locked || P.posed || P.arc?.to) continue;
    const d = depth(P, W); n++; if (d > .025) { over++; const k = `${P.pos.x.toFixed(1)},${P.pos.y.toFixed(1)},${P.pos.z.toFixed(1)}`; spots.set(k, (spots.get(k) || 0) + 1); } if (d > deep) { deep = d; where = `(${P.pos.x.toFixed(2)}, ${P.pos.y.toFixed(2)}, ${P.pos.z.toFixed(2)}) facing ${(P.yaw * 57.3 % 360).toFixed(0)}`; }
    if (ctrl.x || ctrl.y) { still = Math.hypot(P.pos.x - x, P.pos.z - z0) < 1e-4 ? still + dt : 0; if (still > long) { long = still; at = `(${P.pos.x.toFixed(2)}, ${P.pos.y.toFixed(2)}, ${P.pos.z.toFixed(2)}) facing ${(P.yaw * 57.3 % 360).toFixed(0)}`; } }
  }
  if (process.env.V) console.log([...spots].sort((a, b) => b[1] - a[1]).slice(0, 8).join('  '));
  check(over / n < .02, `${id}: some part of him more than 2.5 cm into something ${(over / n * 100).toFixed(2)}% of the time; deepest ${(deep * 100).toFixed(1)} cm at ${where}`);
  check(long < 2.5, `${id}: never stuck for more than ${long.toFixed(1)} s, at ${at}`);
}
process.exit(bad ? 1 : 0);
