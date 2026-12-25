// The lights that move: do they behave in every level, come on when they should, and leave everything as they found it?
// Run: node tools/lights-check.mjs   (after tools/sync.sh, from /tmp/mt)
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';
import { liveU } from '../js/live.js';
globalThis.setTimeout = () => 0; const ui = new Proxy({}, { get: () => () => { } }); let bad = 0;
const check = (ok, what) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad++; };
const run = (G, secs, each) => { for (let t = 0; t < secs; t += 1 / 30) { G.update(1 / 30); each?.(); } };
const play = (id) => { const G = new Game({ ui, input: new Input(), low: true }); G.load(id); if (G.cut) G.skipCut(); return G; };
const sound = (G) => G.level.live.every(l => [l.power, ...l.pos, ...l.color, ...(l.dir || [])].every(Number.isFinite)) && liveU.lvDim.value.toArray().every(k => k >= 0 && k <= 1);

for (const id of ['home', 'lobby', 'street', 'bus', 'office', 'metro', 'boulangerie', 'gare', 'quai', 'toits']) {
  const G = play(id); let ok = true; run(G, 12, () => { ok &&= sound(G); }); check(ok, `${id}: twelve seconds, and every lamp still makes sense`);
}
{ const G = play('street'), L = G.level, D = G.drama, m = L.mimes[0]; L.lesson?.end?.(); run(G, .5);
  check(D.spots.every(l => !l.power), 'nobody has a spotlight to begin with');
  G.temper.lose('stamp'); run(G, .6); check(D.fire.power > 1, 'a tantrum lights him red'); G.temper.act = null; run(G, 4); check(D.fire.power === 0, 'and it goes out again');
  m.hunt(); run(G, .2); check(D.spots.every(l => l.power > 0), 'a mime who gives chase gets a spotlight, and so does the cat'); check(liveU.lvDim.value.x < .95, 'the street goes down for it');
  for (const n of L.mimes) { n.go('perform'); n.h.blind = true; } G.tricks?.drop?.(); G.mode = 'cut'; run(G, 5); check(D.spots.every(l => !l.power) && liveU.lvDim.value.x > .98, 'afterwards the street is as it was'); }
{ const G = play('street'); G.level.police.now(); let most = 0; run(G, 4, () => { most = Math.max(most, ...G.level.live.filter(l => l.range === 75).map(l => l.power)); }); check(most > 1000 && G.level.live.filter(l => l.range === 75).every(l => !l.power), 'the police go by, and are gone'); }
process.exit(bad ? 1 : 0);
