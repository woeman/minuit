// Checks that a newcomer is never lost: the first steps can be done by following them, the trail can be walked to every
// point in js/ways.js, being caught brings him back to where he last hid, and the fight forgives a beginner.
// Run: node tools/easy-check.mjs [steps|ways|back|duel]   (after tools/sync.sh, from /tmp/mt)
import * as THREE from 'three';
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';
import { WAYS } from '../js/ways.js';
import { walk } from '../js/guide.js';
import { RAD } from '../js/world.js';
import { nerve } from '../js/nerve.js';
{ const kept = new Map(); globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, String(v)); }, removeItem: k => { kept.delete(k); } }; }
let bad = 0, seed = 5; const only = process.argv[2], part = (n) => !only || only === n, check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const STEP = 1 / 30;
const make = () => { const S = { said: [], pops: [] }, base = { fade: (v, d, cb) => cb?.(), caught: (i, done) => { S.by = i.who; S.done = done; }, lesson: l => { S.lesson = l; }, nudge: t => { S.said.push(t); }, havoc: h => { if (h) S.pops.push(h); } };
  const G = S.G = new Game({ ui: new Proxy(base, { get: (o, k) => o[k] || (() => { }) }), input: new Input(), low: true }); S.P = G.player; return S; };
// Walks where it is told, by the grid, then straight.
const steer = (S, at) => { const P = S.P.pos, B = { x: at[0], z: at[2] }, w = walk(S.G.level.world, P, B), q = w[Math.min(2, w.length - 1)], far = Math.hypot(B.x - P.x, B.z - P.z), t = far < .3 || !q || w.length < 2 ? [B.x, B.z] : q, d = Math.hypot(t[0] - P.x, t[1] - P.z) || 1; return { x: (t[0] - P.x) / d, z: (t[1] - P.z) / d, far }; };
const press = (S, w, keys = []) => { const G = S.G, up = G.player.update; if (w) G.player.update = function (dt, c, ...r) { return up.call(this, dt, { ...c, world: w }, ...r); }; for (const k of keys) G.input.pressed.add(k); G.update(STEP); delete G.player.update; };

if (part('steps')) {
  const S = make(), G = S.G; G.start(false, 'bus'); G.skipCut(); let t = 0, hop = 0, most = 0;
  for (; t < 90 && !G.level.flags.hanging; t += STEP) {
    if (G.mode !== 'play') { G.update(STEP); continue; } const g = G.guide; most = Math.max(most, g.n ?? 0);
    if (!g.teaching || g.n < 0) { press(S); continue; } const s = g.steps[g.n];
    if (!s.at) { press(S, { x: 0, z: 1 }); continue; }
    const w = steer(S, s.at), up = s.at[1] - S.P.pos.y > .1; hop -= STEP; const near = w.far < (up ? .75 : .1), keys = []; if (near && hop < 0 && !S.P.arc) { hop = .8; keys.push(up ? ' ' : 'e'); }
    press(S, near && !up ? null : w, keys);
  }
  check(G.level.flags.hanging && most === 4, `doing just what the first steps say opens the front door (${t.toFixed(0)} s, ${most + 1} steps)`);
  check(S.pops.some(p => /water/i.test(p.label)), 'and breaks the scent on the way');
  for (let i = 0; i < 20; i++) G.update(STEP); check(!S.lesson && !G.guide.teaching, 'the card goes away once the door is his');
  for (let i = 0; i < 30 * 60 && !G.level.flags.open; i++) G.update(STEP);
  G.load('home'); G.skipCut(); for (let i = 0; i < 60; i++) G.update(STEP); check(!G.guide.teaching, 'and it only comes up once');
  const n = S.said.length; for (let i = 0; i < 30 * 45; i++) G.update(STEP); check(S.said.length === n + 1 && G.guide.group.visible, `standing about for 45 s brings a hint: "${S.said.at(-1)}"`);
  G.guide.set(false); const m = S.said.length; for (let i = 0; i < 30 * 90; i++) G.update(STEP); check(S.said.length === m, 'unless the hints are off'); G.guide.set(true);
}
if (part('ways')) for (const id of ['home', 'lobby', 'street', 'bus', 'office', 'metro', 'boulangerie', 'gare', 'quai', 'toits']) {
  const S = make(), G = S.G; G.load(id); G.skipCut(); for (let i = 0; i < 200 && G.mode !== 'play'; i++) G.update(STEP); const L = G.level; for (const b of L.world.boxes) if (/door/.test(b.tag) || b.tag === 'glass' && b.max[1] === 2.4) b.on = false;   // as if somebody had opened them
  G.guide.end(false); let from = { ...L.spawn }, worst = 0, slow = 0, off = [];
  if (!WAYS[id]) { G.mode = 'play'; const s = G.guide.next(); check(!!s || id === 'bus', `${id}: ${s ? 'points to the nearest thing, "' + s.say + '"' : 'nothing to point to yet'}`); continue; }
  WAYS[id].forEach((s, i) => { if (!L.heights) { const t = performance.now(), w = walk(L.world, from, { x: s.at[0], z: s.at[2] }); slow = Math.max(slow, performance.now() - t); const e = w.at(-1), d = Math.hypot(e[0] - s.at[0], e[1] - s.at[2]); if (d > (s.at[1] > .1 ? 1.2 : .45)) off.push(`${i + 1} stops ${d.toFixed(1)} m short`); worst = Math.max(worst, d); from = { x: e[0], y: 0, z: e[1] }; }
    if (!L.world.blocked(s.at[0], s.at[2], s.at[1] + (L.heights ? .6 : 0), RAD * .5, .1) || L.heights) return; off.push(`${i + 1} is inside something`); });
  check(!off.length, `${id}: ${WAYS[id].length} points, all reached${off.length ? ' BUT ' + off.join(', ') : ''} (slowest ${slow.toFixed(0)} ms)`);
  G.mode = 'play'; G.guide.ask(true); for (let i = 0; i < 5; i++) G.guide.update(STEP, true); check(G.guide.paws.count > 0 && G.guide.group.visible, `${id}: asking lays ${G.guide.paws.count} paw prints`);
}
if (part('back')) for (const [id, hx, hz] of [['lobby', -2.55, 6.2], ['street', 4.85, -2.7], ['metro', -9.5, -.35], ['boulangerie', -3.45, 2.0], ['toits', -1.7, -12.4]]) {
  const S = make(), G = S.G; G.plan = { ...G.plan, levels: [id] }; G.load(id); G.skipCut(); G.level.lesson?.end(); for (const h of G.level.humans) h.blind = true; const W = G.level.world, H = W.hides.slice().sort((a, b) => Math.hypot((a.min[0] + a.max[0]) / 2 - hx, (a.min[2] + a.max[2]) / 2 - hz) - Math.hypot((b.min[0] + b.max[0]) / 2 - hx, (b.min[2] + b.max[2]) / 2 - hz))[0], y = H.min[1]; let mx, mz; for (let u = .5, n = 0; mx === undefined && n < 99; n++) { const x = H.min[0] + (H.max[0] - H.min[0]) * (n ? (n * .618) % 1 : u), z = H.min[2] + (H.max[2] - H.min[2]) * (n ? (n * .377) % 1 : u); if (!W.blocked(x, z, y)) { mx = x; mz = z; } }
  let out = null; for (let r = .6; r < 1.8 && !out; r += .1) for (let k = 0; k < 24 && !out; k++) { const x = mx + Math.sin(k * .262) * r, z = mz + Math.cos(k * .262) * r; if (!W.hiddenAt(x, y + .05, z) && !W.blocked(x, z, y) && W.lineClear(new THREE.Vector3(x, y + .1, z), new THREE.Vector3(mx, y + .1, mz))) out = [x, z]; }
  G.mode = 'play'; const put = (x, z, n) => { for (let i = 0; i < n; i++) { S.P.place(x, y, z, 0); G.mode = 'play'; G.duel = null; G.update(STEP); G.senses.worst = 0; } };
  if (!out) { check(false, `${id}: no floor beside the hiding place`); continue; } put(out[0], out[1], 4); put(mx, mz, 50); const spot = G.comeback.spot;
  G.caught((G.level.mimes || [])[0]?.h || G.level.humans.find(h => h !== G.level.owner)); S.done(); for (let i = 0; i < 30 * 20 && G.mode !== 'play'; i++) G.update(STEP); const d = spot && Math.hypot(S.P.pos.x - spot.x, S.P.pos.z - spot.z), own = G.level.owner.root.visible;
  check(spot && d < .4 && G.mode === 'play' && !W.blocked(S.P.pos.x, S.P.pos.z, S.P.pos.y, .08), `${id}: caught, and back beside the last hiding place (${spot ? `${d.toFixed(2)} m off, ${Math.hypot(spot.x - G.level.start.x, spot.z - G.level.start.z).toFixed(1)} m on from the start` : 'no spot kept'})${own ? ', with Théo still about' : ''}`);
  G.comeback.tries = 4; const m = G.comeback.mercy; nerve.pick = 'yorkshire'; const y1 = G.comeback.mercy; nerve.pick = 'normal'; if (id === 'lobby') check(m === .55 && y1 === 1, 'the fourth time they are half as sharp, but not in proper Yorkshire');
  G.load('home'); check(!G.comeback.spot, `${id}: forgotten in the next place`);
}
// A beginner against Marcel: sees things late, freezes now and then, and does what the marks say. He may try again when he loses.
const bout = (lag, miss) => {
  const S = make(), G = S.G; G.start(false, 'bus'); G.load('street'); G.skipCut(); const M = G.level.life.marcel, D = M.duel, st = D.steer; let tries = 0, first = null, t = 0, seen = [], key = '', idle = false, n = 0, was = '';
  while (tries < 6 && M.last !== 'lost' && t < 900) { if (!D.on) { if (tries && first == null) first = false; tries++; D.start(D.round); }
    t += STEP; const open = D.open; seen.push({ t, m: D.m + (D.set ? '!' : ''), open, mt: D.mt, x: D.p.x, z: D.p.z, blob: D.blob.visible, mark: D.mark && { x: D.mark.x, z: D.mark.z }, foe: D.kind === 'war' && D.war.target(G.player.pos, .95)?.p.clone(), shot: D.war.shot?.at }); while (seen.length > 1 && seen[1].t <= t - lag) seen.shift(); const s = seen[0]; if (s.m + s.open !== key) { key = s.m + s.open; idle = Math.random() < miss; }
    const P = G.player.pos, a = Math.atan2(P.x - s.x, P.z - s.z), d = Math.hypot(P.x - s.x, P.z - s.z); let w = null, act = false, jump = false; n++;
    if (D.phase === 'fight' && D.kind === 'war') { // slaps whoever is marked, steps off a croissant's shadow, and moans when he is told he can
      if (Math.random() < STEP) idle = Math.random() < miss; if (idle) { } else if (s.blob && s.shot && Math.hypot(P.x - s.shot.x, P.z - s.shot.z) < .35) w = P.x > (D.ring[0] + D.ring[2]) / 2 ? -1.57 : 1.57; else if (s.foe) act = n % 8 === 0; else if (D.war.cry < -lag * 2 && n % 25 === 0) G.moan();
    } else if (D.phase === 'fight' && !idle) {
      if (D.up) { const tx = D.table.x - .1, tz = D.view < 0 ? D.ring[3] : D.ring[1]; if (s.blob && s.mark && Math.hypot(P.x - s.mark.x, P.z - s.mark.z) < .4) w = P.x > s.mark.x ? 1.57 : -1.57; else if (Math.hypot(P.x - tx, P.z - tz) > .2) w = Math.atan2(tx - P.x, tz - P.z); else act = n % 10 === 0; }
      else if (s.open) { if (s.m === 'speech' && !D.broken) { if (n % 25 === 0) G.moan(); } else if (d > .6) w = a + Math.PI; else act = n % 8 === 0; }
      else if (s.m === 'slap!' || s.m === 'flurry') w = a; else if (s.m === 'pounce' || s.m === 'lunge') w = a + 1.4; else if (s.m === 'spin') jump = s.mt > .45 && n % 12 === 0; else if (d < .7) w = a;
    }
    D.steer = (c, dt) => st.call(D, { x: 0, y: 0, ...(w != null ? { world: { x: Math.sin(w), z: Math.cos(w) } } : {}), act, jump }, dt); G.update(STEP);
    if (process.env.V && D.phase === 'lost' && was !== 'lost') console.log('   lost round', D.kind, 'dignity', D.dignity); was = D.phase;
  } return { won: M.last === 'lost', tries, t, perfect: S.pops.filter(p => p.label === 'Perfect dodge').length };
};
if (part('duel')) {
  const four = (lag, miss) => { const r = [0, 1, 2, 3, 4].map(() => bout(lag, miss)); return { won: r.filter(x => x.won).length, tries: r.reduce((n, x) => n + x.tries, 0) / 5, t: r.reduce((n, x) => n + x.t, 0) / 5, perfect: r.reduce((n, x) => n + x.perfect, 0) }; };
  const q = four(.3, .1), m = four(.5, .3), l = four(.7, .5), say = (r) => `${r.won} of 5 win in the end, after ${r.tries.toFixed(1)} goes and ${r.t.toFixed(0)} s, with ${r.perfect} perfect dodges`;
  check(q.won === 5 && q.tries <= 1.4, `quick hands: ${say(q)}`); check(m.won === 5 && m.tries <= 2.4, `an ordinary beginner: ${say(m)}`); check(l.won >= 4, `half asleep: ${say(l)}`);
}
console.log(bad ? `${bad} wrong` : 'all fine'); process.exit(bad ? 1 : 0);
