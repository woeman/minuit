// Checks the sneaking without a browser: who minds a cat, what fills the eye and what empties it, that a mime can be outrun, that
// the three difficulties really differ, and that the run-through at the start can be followed and closed.
// Run: node tools/sneak-check.mjs   (after tools/sync.sh, from /tmp/mt)
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';
import { nerve } from '../js/nerve.js';
import { NOISE } from '../js/stealth.js';

{ const kept = new Map(); globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, String(v)); }, removeItem: k => { kept.delete(k); } }; }
let bad = 0, seed = 11; const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const STEP = 1 / 30;
const make = (id = 'lobby', keep = 'mime') => {
  const S = { by: null, eye: 0, lesson: null }, base = { fade: (v, d, cb) => cb?.(), caught: i => { S.by = i.who; }, meter: (v, h, i) => { S.eye = v; S.info = i; }, lesson: l => { S.lesson = l; } };
  const G = new Game({ ui: new Proxy(base, { get: (o, k) => o[k] || (() => { }) }), input: new Input(), low: true });
  G.load(id); G.skipCut(); for (let i = 0; i < 5; i++) G.update(STEP);
  if (keep) { G.level.lesson?.end(); for (const h of G.level.humans) if (h.id !== keep) { h.blind = true; h.root.visible = false; } }
  return Object.assign(S, { G, P: G.player, M: G.level.mimes?.[0] });
};
// The cat is put where at(t) says, every frame.
const run = (S, secs, at) => { let t = 0; for (; t < secs && !S.by; t += STEP) { const a = at?.(t); if (a === false) break; S.G.senses.out = true; S.G.update(STEP); } return t; };
const pin = (S, x, z, speed = 0) => () => { S.P.place(x, 0, z, 180); S.P.speed = speed; };
// The mime stands in the hall and looks straight down it.
const facing = (S) => { S.M.beats = [{ x: 0, z: 7, face: 180, act: 'wall', secs: 1e9 }]; S.M.i = 0; S.M.h.setPath([]); S.M.h.root.position.set(0, 0, 7); S.M.h.yaw = S.M.h.faceTo = Math.PI; };

const times = {};
for (const id of ['relaxed', 'normal', 'yorkshire']) {
  nerve.pick = id; const S = make(); facing(S); S.M.go('look'); const t = run(S, 20, () => { pin(S, 0, 3.6)(); if (S.M.state === 'look') S.M.t = 1; return S.M.hunting ? false : undefined; });
  times[id] = t;
}
check(times.relaxed > times.normal * 1.2 && times.normal > times.yorkshire * 1.2, `sat in plain sight: a mime is after him in ${times.relaxed.toFixed(1)} s relaxed, ${times.normal.toFixed(1)} s normal, ${times.yorkshire.toFixed(1)} s proper Yorkshire`);
nerve.pick = 'yorkshire'; { const S = make(); S.G.watch = true; S.G.update(STEP); check(nerve.now === nerve.LEVELS.normal, 'watch me play is always on normal'); } nerve.pick = 'normal';

{ const S = make(); facing(S); S.M.go('perform'); run(S, 6, pin(S, 0, 4.4)); check(S.eye < .05 && !S.by, 'a mime at his act sees nothing'); }
for (const [what, r, on] of [['sneaking', 0, false], ['walking', NOISE.walk, true]]) {
  const S = make(); facing(S); S.M.go('perform'); let most = 0; run(S, 3, () => { S.P.place(0, 0, 8.2, 180); S.P.sneaking = !on; if (r) S.G.senses.noise(r); most = Math.max(most, S.eye); return S.M.state === 'curious' ? false : undefined; });
  check((S.M.state === 'curious') === on, `${what} right behind him: ${on ? 'he hears' : 'he doesn’t'}`);
}
{ const S = make(); facing(S); run(S, 2, () => { S.P.place(0, 0, 3, 180); S.G.moan(); }); check(S.M.state === 'curious' || S.M.hunting, 'a moan brings him over'); }
// chased: standing still he is caught; diving out of sight and away he is not
{ const S = make(); facing(S); S.M.go('look'); S.M.hunt(); run(S, 12, pin(S, 0, 3.6)); check(S.by === S.M.h || /mime/i.test(JSON.stringify(S.by || '')), 'chased and sat still: caught by the mime'); }
{ const S = make(); facing(S); S.M.go('look'); S.M.hunt(); let went = 0; run(S, 25, t => { if (t < 2.2) S.P.place(-1.9, 0, Math.max(1.2, 4.5 - t * 3), 180); else S.P.place(2.3, 0, 9.6, 180); if (t > 1) S.M.h.sees = () => 0; if (!S.M.hunting && !went) went = t; return S.M.state === 'sulk' ? false : undefined; }); check(!S.by && went > 0, `chased and out of sight: he gives up after ${went.toFixed(1)} s`); }
// ordinary people
{ const S = make('lobby', 'resident'); const h = S.G.level.humans.find(h => h.id === 'resident'); h.root.visible = true; h.setPath([]); h.root.position.set(0, 0, 7); h.yaw = h.faceTo = Math.PI; h.blind = false; run(S, 30, pin(S, 0, 5)); check(!S.by && S.eye === 0, 'the neighbour looks at him for half a minute, shrugs, and the eye stays shut'); }
{ const S = make('lobby', 'concierge'); const h = S.G.level.concierge || S.G.level.humans.find(h => h.id === 'concierge'), f = h.facing, p = h.root.position; let top = 0; run(S, 30, () => { S.P.place(p.x + f.x * 1.6, 0, p.z + f.z * 1.6, 0); h.sees = () => 1; top = Math.max(top, S.eye); }); check(!!S.by && top > .9, 'Madame Lefèvre gets him by looking'); }
// hidden, the eye goes down quicker
{ const drop = (hid) => { const S = make(); facing(S); S.M.go('perform'); S.M.h.meter = .9; S.M.h.calm = 9; for (let i = 0; i < 30; i++) { S.G.senses.out = true; S.P.place(0, 0, 2, 0); Object.defineProperty(S.P, 'hidden', { value: hid, writable: false, configurable: true }); try { S.G.senses.update(STEP); } finally { delete S.P.hidden; S.P.hidden = hid; } } return .9 - S.M.h.meter; }; const a = drop(false), b = drop(true); check(b > a * 1.8, `the eye shuts faster while he is hidden (${b.toFixed(2)} against ${a.toFixed(2)} a second)`); }
// the run-through
{ const S = make('lobby', null); check(S.lesson === null && !S.G.level.lesson, 'once it has been shown, the run-through stays away'); }
{ localStorage.removeItem('minuit-taught'); const S = make('lobby', null), L = S.G.level.lesson, seen = []; S.M.away = true;
  for (let t = 0; t < 60 && !L.over; t += STEP) {
    for (const h of S.G.level.humans) h.blind = true;
    const n = S.lesson?.n; if (n === 5 && seen.at(-1) !== 5) S.G.moan(); if (n && seen.at(-1) !== n) seen.push(n); const at = n === 3 ? L.o.hides[0] : n === 4 ? L.o.hides[1] : [1.6, 6]; if (n === 2) { Object.defineProperty(S.G.input, 'sneak', { get: () => true, configurable: true }); S.G.input.move = () => ({ x: 0, y: 1 }); } else { S.G.input.move = () => ({ x: 0, y: 0 }); S.P.place(at[0], 0, at[1], 180); }
    S.G.update(STEP);
  }
  check(L.over && seen.join() === '1,2,3,4,5,6,7' && S.lesson === null, `the run-through goes from step to step and shuts (${seen.join(' ')})`); }
{ localStorage.removeItem('minuit-taught'); const S = make('lobby', null); run(S, 2); const open = !!S.lesson; S.G.lessonDone(); run(S, .2); check(open && S.lesson === null, 'it can be closed at any time'); }
console.log(bad ? `${bad} wrong` : 'all fine'); process.exit(bad ? 1 : 0);
