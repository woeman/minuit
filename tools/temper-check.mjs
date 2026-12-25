// Checks Pépin's temper and his cat noises without a browser: everything that sets him off can be walked to and does, he shows it, says his
// piece and is let go again, moving gets him out of it at once, he keeps it in while he sneaks, and a purr that gets out is stopped.
// Run: node tools/temper-check.mjs   (after tools/sync.sh, from /tmp/mt)
import { existsSync, readFileSync } from 'node:fs';
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';
import { LINES } from '../js/lines.js';
import { broad } from '../js/dialect.js';
import { RAGES } from '../js/temper.js';
import { TANTRUMS } from '../js/tantrums.js';
import { NOISES } from '../js/cat-noises.js';
import { reach } from './reach.mjs';

let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); }, STEP = 1 / 30;
let said = [], noises = []; const none = () => { }, ui = new Proxy({ fade: (v, d, cb) => cb?.(), say: l => l && said.push(l.text) }, { get: (o, k) => o[k] || none });
// ears: remembers which cat noises were asked for, and says each lasts a second
const ears = () => new Proxy({ cat: k => { noises.push(k); return 1; }, voicesOn: true, voice: { say: none, hush: none, fetch: none, place: none, run: none } }, { get: (o, k) => k in o ? o[k] : k === 'scape' ? null : none });
const make = (id, watch = false) => { const G = new Game({ ui, audio: ears(), input: new Input(), low: true }); G.watch = false; G.load(id); G.skipCut(); G.watch = watch; for (const h of G.level.humans) h.blind = true; said = []; noises = []; return G; };
const run = (G, secs, each) => { for (let t = 0; t < secs; t += STEP) { G.update(STEP); if (each?.() === false) return t; } return secs; };
const settle = (G) => { for (let t = 0; t < 40 && G.talking; t += STEP) G.update(STEP); };
const cross = (G) => G.cat.pose.grump > .8 && G.cat.anger > .6;

// The levels move people about by the clock, so Théo is stood at the stop before his row is tried.
for (const [id, list] of Object.entries(RAGES)) for (const R of list) {
  const G = make(id), P = G.player; if (R.when && !R.when(G.level)) { check(false, `${id}: ${R.say} can happen`); continue; }
  const from = id === 'boulangerie' ? { x: -3.4, y: 0, z: -.7 } : G.level.spawn, spot = reach(G.level.world, from).at.filter(p => Math.hypot(p.x - R.at[0], p.z - R.at[1]) < R.r * .8).sort((a, b) => Math.hypot(a.x - R.at[0], a.z - R.at[1]) - Math.hypot(b.x - R.at[0], b.z - R.at[1]))[0];
  if (!spot) { check(false, `${id}: he can get to ${R.say}`); continue; }
  settle(G); P.place(spot.x, spot.y, spot.z, 0); said = []; noises = []; let pose = null, showed = false;
  run(G, 24, () => { if (G.temper.act) pose = G.cat.poseName; showed ||= cross(G); return !(pose && !G.temper.act); }); const line = broad(LINES[R.say].en);
  check(said.includes(line) && noises.includes(TANTRUMS[R.does].noise) && pose === R.does && showed && !P.posed && !P.locked, `${id}: ${R.say}: ${R.does}, says so, looks it, and is let go`);
  settle(G); said = []; P.place(spot.x, spot.y, spot.z, 0); run(G, 6); check(!said.includes(line), `${id}: ${R.say}: only once`);
}
// every way of losing it stops the moment he is asked to move, and survives a cutscene
for (const name in TANTRUMS) {
  const G = make('home'), P = G.player; settle(G); G.temper.lose(name, [0, 0, 0]); run(G, .6); const at = P.pos.clone(); G.input.move = () => ({ x: 0, y: 1 }); run(G, .5);
  check(!P.posed && P.pos.distanceTo(at) > .15, `${name}: he moves off when asked`);
  const H = make('home'); settle(H); H.temper.lose(name, null); run(H, .5); H.cutscene([{ t: 0, fn: none }], true); run(H, .2); H.endIntro(); check(!H.player.posed && !H.temper.act, `${name}: a cutscene ends it`);
}
{ const G = make('street'); settle(G); G.input.stick = { x: 0, y: 0 }; Object.defineProperty(G.input, 'sneak', { get: () => true }); run(G, .1); G.player.place(6.2, 0, -2.2, 0); noises = []; run(G, 40); check(!noises.length && !G.temper.act, 'sneaking: not a sound out of him, and no scenes'); }
{ const G = make('home'); settle(G); G.temper.heat = 1; run(G, 1.5); const hot = G.cat.anger; G.temper.act = null; run(G, 60); check(hot > .8 && G.temper.heat < .5, `he cools down: ${hot.toFixed(2)}, then ${G.cat.anger.toFixed(2)} a minute later`);
  G.temper.heat = 1; G.stats.mischief.add('glass'); run(G, .1); check(G.temper.heat < .5, 'breaking something makes him feel better'); }
{ const G = make('toits'); settle(G); G.temper.next = 1e9; G.player.idle = 58; let on = 0, off = false; said = []; run(G, 40, () => { if (G.temper.purring) on++; else if (on) off = true; }); check(on * STEP > 2 && on * STEP < 5 && off && said.includes(broad(LINES.purrOops.en)), `a purr gets out for ${(on * STEP).toFixed(1)} s, and he denies it`); }
// left alone for five minutes: a noise now and then, neither silent nor non-stop
{ const G = make('home'); settle(G); noises = []; run(G, 300, () => { G.temper.fit = 9; }); check(noises.length > 6 && noises.length < 22, `five quiet minutes: ${noises.length} cat noises`); }
// M: always words, and the noise changes with his mood
{ const G = make('home'), count = heat => { const n = {}; for (let i = 0; i < 300; i++) { G.temper.heat = heat; said = []; noises = []; G.moan(); if (!said.length || noises.length !== 1) return null; n[noises[0]] = (n[noises[0]] || 0) + 1; } return n; }; const calm = count(.1), wild = count(1);
  check(calm && wild && calm.mew > 200 && !calm.growl && wild.growl && wild.hiss && !wild.mew, `every meow has a noise and words: ${JSON.stringify(calm)} calm, ${JSON.stringify(wild)} furious`); }
{ const src = readFileSync(new URL('../js/soundscape.js', import.meta.url), 'utf8'); check(Object.values(NOISES).every(n => n.clips.every(c => new RegExp(`\\b${c}: \\d`).test(src))), 'every recording is on the list to be fetched'); }
process.exit(bad ? 1 : 0);
