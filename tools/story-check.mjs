// Checks the story without a browser: every French line gets an answer from Pépin, every cutscene can be skipped at any
// moment without losing him, and being caught (by a stranger or by Théo) always ends with him carried back and put down.
// Run: node tools/story-check.mjs   (after tools/sync.sh, from /tmp/mt)
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';
import { LINES, JUDGE, JUDGE_AT } from '../js/lines.js';
import { ATTEMPTS } from '../js/attempts.js';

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
const NEW = ['metro', 'boulangerie', 'gare', 'quai', 'toits'], PLACES = ['home', 'lobby', 'street', 'office', ...NEW];
for (const id of PLACES) for (const at of [0, 3, 9]) {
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
for (const id of ['lobby', 'street', ...NEW]) {
  const names = (() => { const G = make(); G.load(id); return G.level.humans.map(h => h.id); })();
  for (const who of names) {
    const G = make(); G.load(id); G.skipCut(); const h = G.level.humans.find(x => x.id === who);
    h.root.visible = true; G.caught(h); poster.done(); let held = false; said = [];
    for (let i = 0; i < 25 && !(held && free(G) && said.some(l => l.cat)); i++) run(G, 1, () => { held ||= G.carrying; });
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
for (const id of PLACES) {
  const G = make(); G.load(id); G.skipCut(); const s = G.level.spots.filter(x => x.judge); s.forEach(x => x.fn());
  check(s.length >= 3 && s.length === JUDGE_AT[id] && G.stats.judged.size === s.length, `${id}: ${s.length} things to judge`);
}
{ const all = PLACES.flatMap(id => { const G = make(); G.load(id); return G.level.spots.filter(x => x.judge); }); check(all.length === Object.keys(JUDGE).length, `all ${Object.keys(JUDGE).length} judgements have a place`); }
// each new escape: the last act plays out, he is in Théo's arms before it is over, and it leads to the sofa with that escape's own words
for (const a of ATTEMPTS.filter(a => NEW.includes(a.levels[0]))) for (const skip of [false, true]) {
  const G = make(); let went = null, held = false; G.plan = a; G.next = (id, now, o) => { went ||= [id, o?.scene]; };
  G.load(a.levels[0]); G.skipCut(); G.level.finale(); said = [];
  if (skip) { run(G, 3); G.skipCut(); held = G.carrying; } else run(G, 90, () => { held ||= G.carrying; });
  check(held && went?.[0] === 'home' && went[1] === 'homecoming', `${a.id}: ends in Théo's arms${skip ? ', skipped' : ''}`);
  if (skip) { const H = make(); H.plan = a; ended = null; said = []; H.load('home', { scene: 'homecoming' }); run(H, 45); check(ended?.plan === a.id && said.some(l => l.text === LINES[a.home].fr), `${a.id}: its own last word on the sofa`); }
}
// Cilla: she follows him, her show runs out and she can be asked again, and if he is caught half way she is back in her basket
{ const G = make(); G.load('quai'); G.skipCut(); const L = G.level, K = L.cilla, spot = k => L.spots.find(s => s.key === k), who = n => L.humans.find(h => h.id === n), show = () => { G.player.place(1, 0, 6, 90); K.place(1.6, 0, 6, 90); run(G, .5); if (!spot('kick').used) spot('kick').fn(); };
  for (const h of L.humans) h.blind = true;
  spot('latch').fn(); run(G, 3); G.player.place(-9, 0, -4, 90); run(G, 6); check(K.out && K.d < 1.2, `Cilla: let out, she comes to him (${K.d.toFixed(2)} m)`);
  show(); run(G, 6); check(!K.out && who('coachman').crouch > 0, 'Cilla: the driver makes a fuss of her'); run(G, 25); check(K.out && !who('coachman').blind, 'Cilla: the fuss is over, and he is back at his door');
  show(); run(G, 6); who('waitress').blind = false; G.caught(who('waitress')); poster.done(); let again = false; run(G, 30, () => { again ||= free(G) && !G.level.spots.find(s => s.key === 'latch').used; });   // the level is built afresh
  const N = G.level, k = N.cilla; check(free(G) && again && !N.freed && !k.out && Math.hypot(k.p.x + 5.75, k.p.z + 5.49) < .1, 'Cilla: he is caught, she is back in the basket, and it can be done again'); }
// the ending
{ const G = make(); G.load('home', { scene: 'homecoming' }); ended = null; run(G, 26); check(ended && ended.attempt === 47 && G.attempt === 48, 'he ends up on the sofa, and it counts as an attempt'); }
process.exit(bad ? 1 : 0);
