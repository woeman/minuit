// Checks the rooftops without a browser: he can never fall into the street however wildly he is steered, he can always
// move again, and every jump on the way works with the ordinary controls.
// Run: node tools/roofs-check.mjs   (after tools/sync.sh, from /tmp/mt)
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';

let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); }, none = () => { };
const ui = Object.fromEntries(['say', 'objective', 'prompt', 'meter', 'door', 'cut', 'watch', 'level', 'mirror', 'mirrorPose', 'caught', 'end'].map(k => [k, none])); ui.fade = (v, d, cb) => cb?.();
const make = () => { const G = new Game({ ui, input: new Input(), low: true }); G.load('toits'); G.skipCut(); for (const h of G.level.humans) h.range = 0; return G; }, dt = 1 / 30;
let seed = 5; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const tick = (G, c) => { G.player.update(dt, c, 0, G.level.world); };

// wild steering from all over the roofs
const from = [[.8, 1, .9], [-2.5, .1, -5], [.8, 1.55, -7.85], [.5, .75, -9], [3.5, .75, -16.5], [.6, 1.05, -17.1], [.6, 1.2, -18.9], [-2.5, .2, -22], [2.5, .8, -26], [1.15, 1.3, -28], [1.15, 1.35, -29.5], [-2, 1.35, -31.3], [3, 1.35, -35]];
let low = 9, stuck = 0; for (const [x, y, z] of from) for (let k = 0; k < 4; k++) {
  const G = make(), P = G.player; P.place(x, y, z, r() * 360); let a = r() * 6.28, still = 0, last = P.pos.clone();
  for (let i = 0; i < 1800; i++) { if (i % 25 === 0) a = r() * 6.28; tick(G, { world: { x: Math.sin(a), z: Math.cos(a) }, x: 0, y: 0, jump: r() < .06 }); low = Math.min(low, P.pos.y); if (i % 150 === 149) { if (P.pos.distanceTo(last) < .05) still++; else still = 0; if (still === 4) { stuck++; console.log('     stuck at', P.pos.toArray().map(v => +v.toFixed(2)).join()); } last = P.pos.clone(); } }
}
check(low > -1.5, `52 minutes of wild steering: never lower than ${low.toFixed(2)} m, 20 m above the street`); check(!stuck, `never stuck (${stuck})`);

// the whole way with forward and jump only, from a little off the best line each time
const legs = [['onto the first wall', [.8, 1, -7.3], -8.0, 1.5], ['over the gap', [.6, 1.05, -17.1], -18.6, 1.1], ['over the gap, from the side', [-1.6, 1.05, -17.1], -18.6, 1.1], ['up onto the steep roof', [.7, 1.2, -18.9], -19.2, 1.4], ['onto the last wall', [.6, 1.35, -35.2], -35.5, 2.1]];
for (const [what, [x, y, z], pass, high] of legs) for (const off of [-.3, .3]) { const G = make(), P = G.player; P.place(x + off, y, z, 180); let done = false; for (let i = 0; i < 90 && !done; i++) { tick(G, { world: { x: 0, z: -1 }, x: 0, y: 0, jump: i === 8 }); done = P.pos.z < pass + .15 && P.pos.y > high && !P.arc; } check(done, `${what} (${off})`); }
{ const G = make(), P = G.player; P.place(1.15, 1.3, -28, 180); for (let i = 0; i < 200; i++) tick(G, { world: { x: 0, z: -1 }, x: 0, y: 0 }); check(P.pos.z < -31.2 && P.pos.y > 1.3, 'across the ladder'); }
{ const G = make(), P = G.player; P.place(-1, 1.3, -28, 180); for (let i = 0; i < 200; i++) tick(G, { world: { x: 0, z: -1 }, x: 0, y: 0, jump: i % 20 === 0 }); check(P.pos.z > -28.6, `the alley cannot be jumped (${P.pos.z.toFixed(2)})`); }
process.exit(bad ? 1 : 0);
