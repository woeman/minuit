// Checks the duel with Marcel without a browser: it can be won as "watch me play" does, lost by doing nothing and tried again,
// won by somebody mashing the slap button only if they also keep out of the way, and it always lets go of Pépin afterwards.
// Run: node tools/duel-check.mjs   (after tools/sync.sh, from /tmp/mt). Name a place (street, quai, gare, toits) for its rematches only, or 'first' for the first
// duel only, to run the parts side by side. Any other word prints what is said.
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';
import { record } from '../js/record.js';
let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const part = ['first', 'street', 'quai', 'gare', 'toits'].find(k => k === process.argv[2]), loud = process.argv.slice(2).find(k => k !== part); let duel = null, seen = 0; const none = () => { };
const ui = new Proxy({ say: l => l && loud && console.log(`      ${l.who}: ${l.text}`), fade: (v, d, cb) => cb?.(), duel: s => { duel = s; seen++; } }, { get: (o, k) => o[k] || none });
const make = (id = 'street', past = {}) => { record.load(JSON.stringify(past)); const G = new Game({ ui, input: new Input(), low: false }); G.forceWeather = 'fair'; G.load(id); G.skipCut(); G.level.humans.forEach(h => { h.blind = true; }); return G; };
const run = (G, secs, each) => { for (let t = 0; t < secs; t += 1 / 30) { if (each?.(t) === false) return t; G.update(1 / 30); } return secs; };
const free = (G) => G.mode === 'play' && !G.duel && !G.player.locked && !G.player.posed && !G.rig.fixed && G.cat.root.position.distanceTo(G.player.pos) < .01;
const sane = (G) => { const D = G.duel, P = G.player.pos, m = D.p; return [P.x, P.y, P.z, m.x, m.y, m.z, D.yaw, G.camera.position.x].every(Number.isFinite) && P.x >= D.ring[0] - .01 && P.x <= D.ring[2] + .01 && m.y > D.y - .01 && m.y < D.y + 1.4; };

// ---------- mimes: they keep out of it, even one who was after him, and he gets a head start afterwards ----------
for (const [id, at] of [['street', [.9, -1.7]], ['quai', [-.9, -3.1]], ['gare', [-4.4, 8.1]]].filter(p => !part || part === p[0])) {
  const G = make(id, { duels: 1, marcel: 'lost' }), M = G.level.life.marcel, mimes = G.level.mimes, [x0, z0, x1, z1] = M.duel.ring; for (const m of mimes) m.h.blind = false; G.watch = true; G.autopilot = null;
  G.player.place(at[0], M.duel.y, at[1], 90); G.senses.out = true; const near = mimes[0]; near.h.root.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); run(G, 2); near.hunt(); M.state = 'face'; M.stare();
  let inside = 0, met = false; const t = run(G, 240, () => { if (G.duel) { met = true; if (G.duel.t > 3 || G.duel.phase === 'fight') for (const m of mimes) { const p = m.h.root.position; if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) inside++; } } return G.mode === 'play' && !(met && !G.duel); });
  check(met && G.mode === 'play' && !inside, `${id}: no mime spoils the duel (${t.toFixed(0)} s, in the way for ${(inside / 30).toFixed(1)} s)`);
  const free = run(G, 5, () => G.mode === 'play'); check(free >= 5, `${id}: and nobody pounces on him the moment it is over`);
  run(G, 14, () => G.mode === 'play'); check(mimes.every(m => !m.seat), `${id}: then the mimes go back to work`);
}
if (!part || part === 'first') {
{ // walking up to him leads to it
  const G = make(), M = G.level.life.marcel; G.player.place(1.2, 0, -1.7, 90); const t = run(G, 30, () => !G.duel); check(G.duel, `Marcel comes out and starts it himself (${t.toFixed(1)} s)`);
}
const times = [];
for (let i = 0; i < 6; i++) { // the game plays itself
  const G = make(), M = G.level.life.marcel; G.watch = true; let ok = true, near = 9, lost = 0, was = null; M.duel.start(0);
  const t = run(G, 240, () => { if (G.duel) { ok &&= sane(G); if (G.duel.phase === 'lost' && was !== 'lost') lost++; was = G.duel.phase; if (G.duel.phase === 'fight' && G.duel.p.y < .1 && G.player.pos.y < .1) near = Math.min(near, Math.hypot(G.player.pos.x - M.p.x, G.player.pos.z - M.p.z)); } return !(M.done); }); times.push(t);
  if (!M.done || !ok || near < .3 || lost) { check(M.done && ok, `watched ${i}: won ${M.done}, sane ${ok}`); console.log(`      lost ${lost}, nearest ${near.toFixed(2)}`); }
  if (i === 0) { G.watch = false; run(G, 1); check(free(G) && duel === null && G.stats.duels === 1, 'afterwards Pépin is let go'); run(G, 40); check(M.state === 'sit' && M.duel.hats.length === 1 && M.duel.hats[0].parent === M.cat.model.bones.head, 'and Marcel goes home with a croissant on his head'); }
}
check(times.every(t => t < 200), `the game wins in ${Math.min(...times).toFixed(0)} to ${Math.max(...times).toFixed(0)} s`);
{ // doing nothing loses, and he can have another go from the same round
  const G = make(), M = G.level.life.marcel; for (const round of [0, 1, 2, 3]) { M.duel.start(round); const t = run(G, 120, () => !!G.duel); check(free(G) && M.state === 'gloat', `doing nothing loses round ${round + 1} in ${t.toFixed(0)} s`); check(M.duel.round === round, 'and it is remembered'); run(G, 1); check(!M.spot.used && /another go/.test(M.spot.label), 'with another go on offer'); }
}
{ // the war: they all turn up, the English come when they are called, and everybody goes home
  const G = make(), M = G.level.life.marcel, D = M.duel, W = D.war; G.watch = true; D.start(2); run(G, 40, () => D.phase !== 'fight'); check(D.kind === 'war' && W.of('fr').length === 3 && W.of('en').every(s => s.state === 'off'), 'Marcel calls up France');
  let came = 0, brawl = 0, flew = 0; const t = run(G, 90, () => { came = Math.max(came, W.of('en').filter(s => s.state !== 'off').length); if (W.brawl) brawl++; for (const s of W.of('fr')) if (s.state === 'fly') flew = 1; for (const s of W.cats) if (![s.p.x, s.p.y, s.p.z, s.yaw].every(Number.isFinite)) return false; return D.kind === 'war'; });
  check(came === 2 && brawl > 30 && flew, `England answers a moan, and wins it in ${t.toFixed(0)} s`); D.stop(true); run(G, 16); check(!W.on && W.cats.every(s => !s.cat.root.visible && !s.flag?.visible), 'and both armies go home');
}
{ // only mashing the button doesn't win
  let won = 0; for (let i = 0; i < 6; i++) { const G = make(), M = G.level.life.marcel; M.duel.start(0); let n = 0; run(G, 90, () => { if (n++ % 5 === 0) G.input.tapped.add('act'); return !!G.duel && M.duel.round === 0; }); if (M.duel.round) won++; } check(won <= 2, `mashing the slap button gets past round one ${won} times in 6`);
}
{ // caught or taken away in the middle
  const G = make(), M = G.level.life.marcel; M.duel.start(1); run(G, 6); G.load('street'); G.skipCut(); check(free(G) && duel === null, 'a restart in the middle clears it away');
}
}
// ---------- the rematches ----------
const PLACES = { street: [1.2, -1.7], quai: [-.9, -3.1], gare: [-4.4, 8.1], toits: [1.1, -32.4] };
for (const id in PLACES) if (!part || part === id) for (const [past, want, hats] of [[{ duels: 2, marcel: 'lost' }, 'marcelFashion', 2], [{ marcel: 'won' }, 'marcelGloat', 0], [{}, 'hateFirst', 0]]) {
  const G = make(id, past), M = G.level.life.marcel, [x, z] = PLACES[id]; let first = null; const say = G.say.bind(G); G.say = (k, o) => { if (/^(marcel(Again|Fashion|Three|Gloat)|hateFirst)/.test(k)) first ??= k; say(k, o); };
  check(M.duel.hats.length === hats && !!M.cat.look.hat === (past.marcel !== 'lost'), `${id}: ${want}: he is wearing the right thing`);
  G.player.place(x, M.duel.y, z, 180); G.watch = true; run(G, 12, () => !M.busy); check(first === want && M.busy, `      he storms out, says so and starts it (${first}, ${M.state})`);
  run(G, 25, () => !G.duel); let ok = true, lost = 0, was = null; const t = run(G, 200, () => { if (G.duel) { ok &&= sane(G); if (G.duel.phase === 'lost' && was !== 'lost') lost++; was = G.duel.phase; } return !M.done; });
  check(M.done && ok && M.duel.hats.length === Math.min(3, hats + 1 - (hats ? 1 : 0)) && G.stats.marcel === 'lost', `      and is beaten in ${t.toFixed(0)} s, lost ${lost} times on the way, wearing ${M.duel.hats.length}`);
  run(G, 1.2); G.watch = false; run(G, 1); check(free(G) && G.player.pos.y > M.duel.y - .02, '      and Pépin is let go'); check(record.data.marcel === 'lost' && record.data.duels === (past.duels || 0) || record.data.marcel === (past.marcel || ''), '      watching is not written down'); run(G, 20); check(M.state === 'sit', '      and Marcel has gone off to sit down');
}
{ // a real result goes in the record, and he knows about it the next time
  const G = make('gare', { duels: 1, marcel: 'lost' }), M = G.level.life.marcel; M.duel.start(0); run(G, 120, () => !!G.duel); run(G, 1.5); record.note(G); check(record.data.marcel === 'won' && record.data.duels === 1, 'losing one is remembered');
  G.load('toits'); G.skipCut(); check(G.level.life.marcel.last === 'won' && !!G.level.life.marcel.cat.look.hat && !G.level.life.marcel.duel.hats.length, 'and next time he has his beret back');
}
process.exit(bad ? 1 : 0);
