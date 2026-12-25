// Checks the story without a browser: every French line gets an answer from Pépin, every cutscene can be skipped at any
// moment without losing him, and being caught (by a stranger or by Théo) always ends with him carried back and put down.
// Run: node tools/story-check.mjs   (after tools/sync.sh, from /tmp/mt)
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';
import { LINES, JUDGE } from '../js/lines.js';

let bad = 0;
const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
for (const [k, l] of Object.entries(LINES)) if (l.fr && !(l.en && l.back?.length)) check(false, `${k} has a subtitle and an answer`);

let said = [], poster = null, ended = null;
const none = () => { };
const ui = { say: l => l && said.push(l), objective: none, prompt: none, meter: none, door: none, cut: none, watch: none, level: none, mirror: none, mirrorPose: none,
  fade: (v, d, cb) => cb?.(), caught: (info, done) => { poster = { info, done }; }, end: i => { ended = i; } };
const make = () => { const G = new Game({ ui, input: new Input(), low: true }); G.watch = false; return G; };
const run = (G, secs, each) => { for (let t = 0; t < secs; t += 1 / 30) { G.update(1 / 30); each?.(); } };
const free = (G) => G.mode === 'play' && !G.player.locked && !G.player.posed && !G.carrying && G.cat.root.parent === G.level.scene;

// skipping the opening of each level, straight away and half way through
for (const id of ['home', 'lobby', 'street', 'office']) for (const at of [0, 3, 9]) {
  const G = make(); G.load(id); run(G, at); G.skipCut(); run(G, .5);
  check(free(G), `${id}: opening skipped after ${at} s, he can move`);
}
// Théo at the front door
for (const at of [null, 0, 6, 12]) {
  const G = make(); G.load('home'); G.skipCut();
  G.player.place(4.72, .84, 7.8, 0); G.level.spots.find(s => s.key === 'handle').fn(); run(G, 4);
  let held = false;
  if (at === null) run(G, 45, () => { held ||= G.carrying; }); else { run(G, at); G.skipCut(); run(G, .5); held = true; }
  check(held && free(G) && G.level.flags.open && !G.level.owner.root.visible, `door: Théo comes back${at === null ? '' : `, skipped after ${at} s`}, and Pépin is let go`);
}
// caught by everyone who can catch him
for (const id of ['lobby', 'street']) {
  const names = (() => { const G = make(); G.load(id); return G.level.humans.map(h => h.id); })();
  for (const who of names) {
    const G = make(); G.load(id); G.skipCut(); const h = G.level.humans.find(x => x.id === who);
    h.root.visible = true; G.caught(h); poster.done(); let held = false; said = [];
    for (let i = 0; i < 25 && !(held && free(G)); i++) run(G, 1, () => { held ||= G.carrying; });
    const S = G.level.spawn, P = G.player.pos;
    check(held && free(G) && Math.hypot(P.x - S.x, P.z - S.z) < .05 && said.some(l => l.cat) && poster.info.mutter, `${id}: caught by ${who}, carried back in disgust`);
  }
}
// Théo's errand in the hall, start to finish, with Pépin out of sight
{ const G = make(); G.load('lobby'); G.skipCut(); G.player.place(-2.6, 0, 6.2, 90); said = []; let seen = false;
  run(G, 100, () => { seen ||= G.level.owner.root.visible; });
  check(seen && !G.level.owner.root.visible && G.mode === 'play' && said.some(l => /dodo/.test(l.text)), 'lobby: Théo comes, chats and goes'); }
// every meow gets a dig at French, straight away, and never the same one twice running
{ const G = make(); G.load('home'); G.skipCut(); said = []; let missed = 0, twice = 0, last = null; const seen = new Set();
  for (let i = 0; i < 200; i++) { const n = said.length; G.moan(); if (said.length === n) missed++; const t = said.at(-1).text; if (t === last) twice++; last = t; seen.add(t); run(G, .1); }
  check(!missed && !twice && seen.size > 60, `200 meows: ${seen.size} different moans, ${missed} silent, ${twice} repeated`); }
// something to judge in every place, and each only once
for (const id of ['home', 'lobby', 'street', 'office']) {
  const G = make(); G.load(id); G.skipCut(); const s = G.level.spots.filter(x => x.judge); s.forEach(x => x.fn());
  check(s.length >= 3 && G.stats.judged.size === s.length, `${id}: ${s.length} things to judge`);
}
{ const all = ['home', 'lobby', 'street', 'office'].flatMap(id => { const G = make(); G.load(id); return G.level.spots.filter(x => x.judge); }); check(all.length === Object.keys(JUDGE).length, `all ${Object.keys(JUDGE).length} judgements have a place`); }
// the ending
{ const G = make(); G.load('home', { scene: 'homecoming' }); run(G, 20); check(ended && ended.attempt === 47 && G.attempt === 48, 'he ends up on the sofa, and it counts as an attempt'); }
process.exit(bad ? 1 : 0);
