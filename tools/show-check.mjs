// Plays the watch-me-play styles without a browser: every chapter gets to its end, he is never stuck, and nothing goes wrong.
// Run: node tools/show-check.mjs [style, or a chapter] [seed] [v for the whole story]   (after tools/sync.sh, from /tmp/mt)
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';
import { Show } from '../js/show/show.js';
import { STYLES, CHAPTERS } from '../js/show/chapters.js';
import { Actor } from '../js/show/actor.js';
const [what = 'tour', s0 = 3, loud] = process.argv.slice(2); let seed = +s0; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const queue = []; let T = 0, id = 0; globalThis.setTimeout = (fn, ms = 0) => { queue.push({ at: T + ms / 1000, fn, id: ++id }); return id; }; globalThis.clearTimeout = i => { const k = queue.findIndex(q => q.id === i); if (k >= 0) queue.splice(k, 1); };
let shut = null, over = false, bad = 0, caught = 0; const log = (...a) => { if (loud) console.log(' ', T.toFixed(0), ...a); };
const ui = new Proxy({ fade(v, d, cb) { if (cb) setTimeout(cb, d * 1000); }, caught(i, d) { caught++; console.log(`  ${T.toFixed(0)} caught by ${i.who} at ${G.player.pos.x.toFixed(1)},${G.player.pos.z.toFixed(1)}`); setTimeout(d, 6500); }, end() { } }, { get: (o, k) => o[k] || (() => { }) });
const G = new Game({ ui, input: new Input(), low: true }); G.watch = true;
const show = G.show = new Show(G, { ...(STYLES[what] ? { style: what } : { style: 'tour', chapter: what }), card: (t, at) => log(`== ${t} ${at}`), over: () => { over = true; } });
// what he couldn't do
const to = Actor.prototype.to; Actor.prototype.to = function* (x, z, o) { const ok = yield* to.call(this, x, z, o); if (!ok && !(o?.most < 10)) { console.log(`  ${T.toFixed(0)} couldn't get to ${x.toFixed(1)},${z.toFixed(1)}: he is at ${this.p.x.toFixed(1)},${this.p.y.toFixed(1)},${this.p.z.toFixed(1)} (${G.levelId})`); } else log(`at ${x.toFixed(1)},${z.toFixed(1)}`); return ok; };
show.start(); let still = 0, worst = 0, at = null, was = null, from = 0, first = 0; const long = {};
for (; T < 2600 && !over; T += 1 / 30) {
  for (const q of queue.filter(q => q.at <= T)) { queue.splice(queue.indexOf(q), 1); q.fn(); }
  G.update(1 / 30);
  if (show.list[show.i] !== was) { if (was) { long[was] = (T - from).toFixed(0); if (show.t > 415) { bad++; console.log(`  ${was} ran out of time`); } } was = show.list[show.i]; from = T; still = 0; }
  const p = G.player.pos; if (G.mode === 'play' && !G.player.locked && at && p.distanceTo(at) < .004) { still += 1 / 30; if (still > worst) { worst = still; first = `${was} at ${p.x.toFixed(1)},${p.z.toFixed(1)}`; } } else still = 0; at = p.clone();
  if (Number.isNaN(p.x)) { console.log('lost him'); bad++; break; }
}
if (!over) { bad++; console.log(`  never finished: ${was} at ${G.player.pos.x.toFixed(1)},${G.player.pos.z.toFixed(1)} mode ${G.mode}`); }
console.log(`${what} (seed ${s0}): ${T.toFixed(0)} s, caught ${caught}, longest still ${worst.toFixed(0)} s (${first}). ${JSON.stringify(long)}`); process.exit(bad ? 1 : 0);
