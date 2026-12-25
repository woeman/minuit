// Checks the duel with Marcel without a browser: it can be won as "watch me play" does, lost by doing nothing and tried again,
// won by somebody mashing the slap button only if they also keep out of the way, and it always lets go of Pépin afterwards.
// Run: node tools/duel-check.mjs   (after tools/sync.sh, from /tmp/mt). Add a word to print what is said.
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';
let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const loud = process.argv[2]; let duel = null, seen = 0; const none = () => { };
const ui = new Proxy({ say: l => l && loud && console.log(`      ${l.who}: ${l.text}`), fade: (v, d, cb) => cb?.(), duel: s => { duel = s; seen++; } }, { get: (o, k) => o[k] || none });
const make = () => { const G = new Game({ ui, input: new Input(), low: false }); G.forceWeather = 'fair'; G.load('street'); G.skipCut(); G.level.humans.forEach(h => { h.blind = true; }); return G; };
const run = (G, secs, each) => { for (let t = 0; t < secs; t += 1 / 30) { if (each?.(t) === false) return t; G.update(1 / 30); } return secs; };
const free = (G) => G.mode === 'play' && !G.duel && !G.player.locked && !G.player.posed && !G.rig.fixed && G.cat.root.position.distanceTo(G.player.pos) < .01;
const sane = (G) => { const D = G.duel, P = G.player.pos, m = D.p; return [P.x, P.y, P.z, m.x, m.y, m.z, D.yaw, G.camera.position.x].every(Number.isFinite) && P.x >= -3.11 && P.x <= 1.01 && m.y > -.01 && m.y < 1.4; };

{ // walking up to him leads to it
  const G = make(), M = G.level.life.marcel; G.player.place(1.2, 0, -1.7, 90); run(G, 9, () => { if (!M.spot.used) return false; }); check(M.state === 'face', 'Marcel comes out into the way');
  G.player.place(M.p.x - .8, 0, M.p.z, 90); M.spot.fn(); const t = run(G, 25, () => !G.duel); check(G.duel, `stared out, he asks for a duel (${t.toFixed(1)} s)`);
}
const times = [];
for (let i = 0; i < 6; i++) { // the game plays itself
  const G = make(), M = G.level.life.marcel; G.watch = true; let ok = true, near = 9, lost = 0, was = null; M.duel.start(0);
  const t = run(G, 240, () => { if (G.duel) { ok &&= sane(G); if (G.duel.phase === 'lost' && was !== 'lost') lost++; was = G.duel.phase; if (G.duel.phase === 'fight' && G.duel.p.y < .1 && G.player.pos.y < .1) near = Math.min(near, Math.hypot(G.player.pos.x - M.p.x, G.player.pos.z - M.p.z)); } return !(M.done); }); times.push(t);
  if (!M.done || !ok || near < .3 || lost) { check(M.done && ok, `watched ${i}: won ${M.done}, sane ${ok}`); console.log(`      lost ${lost}, nearest ${near.toFixed(2)}`); }
  if (i === 0) { G.watch = false; run(G, 1); check(free(G) && duel === null && G.stats.duels === 1, 'afterwards Pépin is let go'); run(G, 40); check(M.state === 'sit' && M.cat.model.bones.head.children.some(c => M.duel.ammo.includes(c)), 'and Marcel goes home with a croissant on his head'); }
}
check(times.every(t => t < 200), `the game wins in ${Math.min(...times).toFixed(0)} to ${Math.max(...times).toFixed(0)} s`);
{ // doing nothing loses, and he can have another go from the same round
  const G = make(), M = G.level.life.marcel; for (const round of [0, 1, 2]) { M.duel.start(round); const t = run(G, 120, () => !!G.duel); check(free(G) && M.state === 'gloat', `doing nothing loses round ${round + 1} in ${t.toFixed(0)} s`); check(M.duel.round === round, 'and it is remembered'); run(G, 1); check(!M.spot.used && /another go/.test(M.spot.label), 'with another go on offer'); }
}
{ // only mashing the button doesn't win
  let won = 0; for (let i = 0; i < 6; i++) { const G = make(), M = G.level.life.marcel; M.duel.start(0); let n = 0; run(G, 90, () => { if (n++ % 5 === 0) G.input.tapped.add('act'); return !!G.duel && M.duel.round === 0; }); if (M.duel.round) won++; } check(won <= 2, `mashing the slap button gets past round one ${won} times in 6`);
}
{ // caught or taken away in the middle
  const G = make(), M = G.level.life.marcel; M.duel.start(1); run(G, 6); G.load('street'); G.skipCut(); check(free(G) && duel === null, 'a restart in the middle clears it away');
}
process.exit(bad ? 1 : 0);
