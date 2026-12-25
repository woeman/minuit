// Rides the 38 without a browser: every bit of mischief works and is noticed too late, doing nothing still gets him
// to the stop, everyone who can catch him can, hiding works, and pressing keys at random never leaves him stuck.
// Run: node tools/bus-check.mjs [how many random rides] [seed]   (after tools/sync.sh, from /tmp/mt)
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';
import { CRIMES_HERE } from '../js/levels/bus-ride.js';

let bad = 0, seed = +process.argv[3] || 7;
const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const none = () => { }, STEP = 1 / 30;
const make = (watch = false) => {
  const S = { said: [], poster: null, left: null, label: null };
  const ui = { say: l => l && S.said.push(l.text), objective: none, prompt: l => { S.label = l; }, meter: none, door: none, cut: none, watch: none, level: none, mirror: none, mirrorPose: none, end: none,
    fade: (v, d, cb) => { if (cb) S.fade = cb; }, caught: (info, done) => { S.poster = { info, done }; } };
  const G = new Game({ ui, input: new Input(), low: true }); G.watch = watch; G.load('bus'); const next = G.next.bind(G); G.next = (id, ...a) => { S.left = id; next(id, ...a); };
  if (!watch) G.skipCut(); return Object.assign(S, { G, R: G.level.ride, P: G.player });
};
const run = (S, secs, each) => { let t = 0; for (; t < secs && !S.left; t += STEP) { S.G.update(STEP); if (S.fade && !S.left) { const f = S.fade; S.fade = null; f(); } if (each?.() === false) break; } return t; };
const free = (S) => S.G.mode === 'play' && !S.P.locked && !S.P.arc;
const deaf = (S) => { for (const h of S.G.level.humans) h.sees = () => 0; };

{ const S = make(true), t = run(S, 260, () => !S.poster); check(S.left === 'office' && CRIMES_HERE.every(c => S.R.done.has(c)), `watch me play: ${S.R.done.size} of 5 in ${t.toFixed(0)} s, then the office`); check(S.said.some(t => /lacets/.test(t)), 'Théo goes over his own laces'); }
{ const S = make(); check(free(S), 'he can move once the opening is over'); let kip = 0; const t = run(S, 200, () => { if (/kip/.test(S.label || '')) kip = kip || S.G.time; return !S.poster; }); check(S.left === 'office' && !S.poster && t < 150, `doing nothing: never found, and off after ${t.toFixed(0)} s`); check(kip > 0 && kip < 15, `offered a kip after ${kip.toFixed(0)} s`); }
{ const S = make(); run(S, 12); S.G.level.spots.find(s => /kip/.test(s.label)).fn(); const t = run(S, 60); check(S.left === 'office', `after a kip, off in ${t.toFixed(0)} s`); }
for (const [who, x, y, z] of [['stander', .2, 0, .2]]) { // out in the open for good
  let S, t, rides = 0; do { // Théo mostly looks at his telephone, so now and then he goes a whole ride without looking up
    S = make(); for (const h of S.G.level.humans) if (h !== S.R[who]) h.sees = () => 0; t = run(S, 80, () => { S.P.place(x, y, z, 0); return !S.poster; });
  } while (!S.poster && ++rides < 3); check(!!S.poster && t > 1.5, `${who} finds him in the open, after ${t.toFixed(1)} s`);
  if (S.poster) { S.poster.done(); run(S, 6); check(free(S) && S.G.levelId === 'bus' && S.G.level.ride.on && S.G.level.owner.root.visible, `${who}: and he is soon back under the seat`); }
}
for (const [who, x, y, z] of [['mother', 1.9, 0, -.05], ['owner', 2.5, .49, -.6]]) { // they only shrug
  const S = make(); for (const h of S.G.level.humans) if (h !== S.R[who]) h.sees = () => 0; run(S, 80, () => { S.P.place(x, y, z, 0); return !S.poster; }); check(!S.poster, `${who} sees him in the open, and doesn't mind`);
}
{ const S = make(); deaf(S); S.P.place(.9, 0, 0, 90); let told = 0; run(S, 30, () => { told += S.said.splice(0).filter(t => /le chat/.test(t)).length; S.P.place(.9, 0, 0, 90); }); check(told >= 1 && told < 4, `Lucas tells his mother (${told})`); }
{ // the phone: still is safe, moving is not
  for (const [what, moves] of [['still', false], ['fidgeting', true]]) { const S = make(); run(S, 1); S.R.dropped = true; S.R.drop = { t: 0 }; S.R.eyes.forEach(e => { if (e.h !== S.R.owner) e.h.sees = () => 0; }); let k = 0, saw = false; run(S, 7, () => { saw ||= !!S.R.drop?.saw; S.G.input.move = () => moves ? { x: Math.sin(k += .13), y: 0 } : { x: 0, y: 0 }; return !S.poster; }); check(!S.poster && saw === moves, `Théo looks under the seat, and Pépin is ${what}: ${saw ? 'seen, but not caught' : 'not seen'}`); }
}
{ const S = make(); run(S, .5); S.P.place(2.45, 0, .72, 90); S.G.input.pressed.add(' '); let top = 0; run(S, 1.5, () => { top = Math.max(top, S.P.pos.y); }); check(top < .1, `no jumping up through the seat (${top.toFixed(2)} m)`); }
{ const S = make(); deaf(S); run(S, 15.5); S.P.place(1.7, 0, .05, 90); run(S, 3.5); check(S.P.pos.x > 1.85, `a red light slides him along the aisle (${(S.P.pos.x - 1.7).toFixed(2)} m)`); }
// anybody's thumbs
const rides = +(process.argv[2] || 12); let stuck = 0, out = 0, found = 0, home = 0; const crimes = new Set();
for (let n = 0; n < rides; n++) {
  const S = make(), G = S.G; if (n % 2) deaf(S); let mx = 0, my = 0, hold = 0, sneak = false, locked = 0;
  G.input.move = () => ({ x: mx, y: my }); Object.defineProperty(G.input, 'sneak', { get: () => sneak });
  run(S, 230, () => {
    if ((hold -= STEP) < 0) { hold = .3 + Math.random() * 1.4; const a = Math.random() * 6.3; mx = Math.cos(a); my = Math.sin(a); if (Math.random() < .2) mx = my = 0; sneak = Math.random() < .3; }
    if (Math.random() < .02) G.input.pressed.add(' '); if (S.label && Math.random() < .2 && !/kip/.test(S.label)) G.input.pressed.add('e'); if (Math.random() < .003) G.input.pressed.add('m');
    const p = S.P.pos; if (Math.abs(p.z) > 1.14 || p.x < -5.35 || p.x > 5.15 || p.y < -.02 || p.y > 2) { out++; if (process.env.DEBUG) console.log(p.toArray().map(v => v.toFixed(2)).join(), !!S.P.arc, S.R.over); }
    locked = G.mode === 'play' && (S.P.locked || S.P.arc) ? locked + STEP : 0; if (locked > 5) { stuck++; return false; }
    for (const c of G.stats.mischief) crimes.add(c); return !S.poster;
  });
  if (S.poster) found++; else if (S.left) home++;
}
check(!stuck && !out && found + home === rides, `${rides} random rides: ${home} to the stop, ${found} found, ${stuck} stuck, ${out} frames outside the bus; tried ${[...crimes].join(', ')}`);
process.exit(bad ? 1 : 0);
