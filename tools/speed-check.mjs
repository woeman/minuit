// Checks how the game steps between picture settings, with made-up devices. Run after tools/sync.sh, from /tmp/mt.
import { Pace, LADDER } from '../js/speed.js';
let bad = 0; const ok = (t, name) => { console.log(t ? 'ok  ' : 'FAIL', name); if (!t) bad++; };
// a device that needs work[step] milliseconds a frame, on a 60 Hz screen
const play = (p, work, secs) => {
  let t = 0, moves = 0; while (t < secs) { const cap = LADDER[p.step].cap ? 2 : 1, v = Math.max(cap, Math.ceil(work(p.step, t) / 16.67 - .02)) / 60; t += v; if (p.frame(v) != null) moves++; }
  return moves;
};
let p = new Pace(0); let n = play(p, () => 9, 120); ok(p.step === 0 && n === 0, 'a fast computer stays on everything');
p = new Pace(2, 1); play(p, () => 8, 60); ok(p.step === 1, 'a fast phone climbs, but not to the very top');
p = new Pace(2, 1); play(p, s => [40, 30, 22, 18, 13, 12][s], 30); ok(p.step === 4, 'a slow phone settles where it can hold 60, at ' + p.step);
p = new Pace(2, 1); n = play(p, s => [40, 30, 14, 12, 10, 9][s], 900); ok(p.step === 2 && n <= 8, `one step too heavy: tries it ever less often (${n} moves in 15 minutes)`);
p = new Pace(2, 1); play(p, () => 30, 60); ok(p.step === 5, 'a very slow phone gets a steady 30');
p = new Pace(1, 1); play(p, (s, t) => t < 60 ? 12 : [40, 25, 20, 14, 12, 10][s], 120); ok(p.step === 3, 'a phone that gets hot steps down');
p = new Pace(2, 1); p.frame(1.5); p.frame(.9); ok(p.step === 2, 'a hiccup is not a slow device');
process.exit(bad ? 1 : 0);
