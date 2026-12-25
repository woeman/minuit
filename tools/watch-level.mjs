// Watch-me-play for one level, over and over, to see how often he is caught and where.
// Run: node tools/watch-level.mjs street [times] [seed]   (after tools/sync.sh, from /tmp/mt)
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';
const [id = 'lobby', times = 10, s0 = 3] = process.argv.slice(2); let seed = +s0, out = '', done = null, caught = 0;
Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647; globalThis.setTimeout = () => 0;
const ui = new Proxy({ fade() { }, caught(i, d) { const P = G.player.pos, near = (G.level.humans || []).filter(h => h.meter > .3).map(h => `${h.id}:${h.mime?.state || ''}@${h.root.position.x.toFixed(1)},${h.root.position.z.toFixed(1)}`); out += `  caught at ${t.toFixed(0)} s by ${i.who}, step ${G.autopilot?.i}, at ${P.x.toFixed(1)},${P.z.toFixed(1)} (${near.join(' ')})\n`; caught++; done = d; } }, { get: (o, k) => o[k] || (() => { }) });
let G, t, home = 0; const secs = [];
for (let n = 0; n < +times; n++) {
  G = new Game({ ui, input: new Input(), low: true }); G.watch = true; G.load(id); let left = false; G.next = () => { left = true; }; G.finish = () => { left = true; };
  for (t = 0; t < 240 && !left; t += 1 / 30) { G.update(1 / 30); if (done) { const d = done; done = null; d(); await null; } if (G.level.flags?.ending) left = true; }
  if (left) { home++; secs.push(Math.round(t)); } else out += `  still there after 240 s, step ${G.autopilot?.i}\n`;
}
console.log(`${id}: got through ${home} of ${times} in ${secs.join(' ')} s, caught ${caught} times\n${out}`); process.exit(home === +times ? 0 : 1);
