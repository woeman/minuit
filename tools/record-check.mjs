// Checks the record of his escapes without a browser: every lost thing can be reached and picked up, what he does is written down once,
// nothing goes in while the game plays itself, medals are won when they should be, and any escape finds its own place on the map.
// Run: node tools/record-check.mjs   (after tools/sync.sh, from /tmp/mt)
import { existsSync } from 'node:fs';
const box = new Map(); globalThis.localStorage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)) };
const { Game } = await import('../js/game.js'), { Input } = await import('../js/input.js'), { record } = await import('../js/record.js'), { MEDALS, NAMES } = await import('../js/medals.js');
const { KEEPSAKES, SHAPES } = await import('../js/keepsakes.js'), { FINDS } = await import('../js/lines-keepsakes.js'), { ATTEMPTS } = await import('../js/attempts.js'), { JUDGE, JUDGE_AT, LINES } = await import('../js/lines.js'), { CRIMES } = await import('../js/mischief-lines.js'), { PLACES, BILL } = await import('../js/record-words.js'), { reach } = await import('./reach.mjs');

let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
let ended = null; const none = () => { }, ui = new Proxy({ fade: (v, d, cb) => cb?.(), caught: (i, done) => done(), end: i => { ended = i; } }, { get: (o, k) => o[k] || none });
const make = () => new Game({ ui, input: new Input(), low: true }), run = (G, secs) => { for (let t = 0; t < secs; t += 1 / 30) G.update(1 / 30); };
const wipe = () => { box.clear(); record.load(); record.fresh = []; };

// where the lost things are. A shut door or a queue is not in the way for ever, so some places have a second way to start.
const ALSO = { boulangerie: [-2.6, 0, 1.2] };
for (const k of KEEPSAKES) {
  wipe(); const G = make(), L = G.load(k.level); G.skipCut(); const [x, y, z] = k.at, s = L.spots.find(q => q.keepsake === k.id), a = ALSO[k.level], from = a ? { x: a[0], y: a[1], z: a[2] } : L.spawn;
  const R = reach(L.world, from), near = R.at.filter(p => Math.hypot(p.x - x, p.z - z) < s.r - .08 && Math.abs(p.y - y) < .3).sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z))[0];
  check(near && Math.abs(L.world.groundAt(x, z, y) - y) < .02, `${k.id}: in ${k.level}, and he can get to it`); if (!near) continue;
  for (const h of L.humans) h.blind = true; G.player.place(near.x, near.y, near.z, 0); run(G, .1); const hit = !L.spots.some(q => q !== s && !q.used && (!q.when || q.when()) && !q.floorOnly && Math.abs(q.pos.y - near.y) <= .3 && Math.hypot(q.pos.x - near.x, q.pos.z - near.z) < Math.min(q.r, Math.hypot(x - near.x, z - near.z)));
  s.fn(); check(hit && record.has('found').has(k.id) && !G.load(k.level).spots.some(q => q.keepsake === k.id), `${k.id}: picked up, written down, and gone next time`);
}
check(KEEPSAKES.every(k => SHAPES[k.id] && FINDS[k.id] && LINES['find:' + k.id] && existsSync(new URL(`../art/record/${k.id}.webp`, import.meta.url))), 'each has a shape, words and a picture');

// a real go: things are counted once, and only what is new
{ wipe(); const G = make(); G.start(false, 'metro'); G.skipCut(); const L = G.level; for (const s of L.spots.filter(s => s.judge)) s.fn(); G.moan(); G.moan(); run(G, 1); record.note(G); record.note(G);
  check(record.has('judged').size === JUDGE_AT.metro && record.data.moans === 2, 'judging and moaning are counted, once each');
  check(record.marks(G.plan)[2].done && !record.marks(G.plan)[0].done, 'the French things in the Métro are all judged');
  G.caught(L.humans.find(h => h.id === 'commuter') || L.humans[0]); run(G, .8); check(Object.values(record.data.by)[0] === 1 && G.stats.spotted === 1, 'being caught is written down with who did it');
  G.level.finale(); G.load('home', { scene: 'homecoming' }); ended = null; run(G, 45); const p = record.data.plans.metro;
  check(ended && p.done === 1 && !p.unseen && p.best > 0 && ended.gained.some(m => m.id === 'carried'), 'carried home: one more go, not unseen, and a medal for it');
  G.start(false, 'metro'); G.load('home', { scene: 'homecoming' }); run(G, 45); check(record.data.plans.metro.unseen === 1 && record.data.medals.unseen && !ended.gained.some(m => m.id === 'carried'), 'the next go is unseen, and no medal is given twice');
  const text = box.get('minuit-record'); record.load(); check(JSON.stringify(record.data) === text && record.data.moans === 2, 'it is all still there next time'); }
// the game playing itself writes nothing down, but whoever takes over starts to
{ wipe(); const G = make(); G.start(true, 'gare'); G.skipCut(); G.judge('board'); G.moan(); run(G, 1); G.stats.pigeons = 9; run(G, 1); G.load('home', { scene: 'homecoming' }); run(G, 45);
  check(!record.has('judged').size && !record.data.moans && !record.data.pigeons && !Object.keys(record.data.plans).length && !Object.keys(record.data.medals).length, 'watching leaves the record alone');
  G.start(true, 'gare'); G.skipCut(); G.judge('board'); run(G, 1); G.watch = false; G.judge('horloge'); G.moan(); run(G, 1); check([...record.has('judged')].join() === 'horloge' && record.data.moans === 1, 'taking over: only what the player does counts'); }
// a record that is damaged, or from somewhere else, doesn't stop the game
for (const t of ['{', 'null', '[]', '{"plans":[],"judged":3,"by":null}', '{"called":{}}']) { box.set('minuit-record', t); record.load(); record.save(); check(record.has('judged').size === 0 && Array.isArray(record.data.called) && !Array.isArray(record.data.plans), `starts afresh from ${t}`); }
// medals: none to begin with, all of them in the end
{ wipe(); check(MEDALS.every(m => { const [n, of] = m.have(record); return n < of && of > 0; }), `${MEDALS.length} medals, none won to begin with`);
  const { MIRROR_POSES } = await import('../js/cat.js'), { WARDROBE } = await import('../js/outfits.js'), D = record.data;
  for (const a of ATTEMPTS) D.plans[a.id] = { done: 1, best: 80, unseen: 1 }; for (const k in JUDGE) D.judged[k] = 'home'; D.called = [...NAMES]; D.mischief = Object.keys(CRIMES); D.found = KEEPSAKES.map(k => k.id); D.poses = MIRROR_POSES.map(p => p[0]);
  D.worn = Object.entries(WARDROBE).flatMap(([s, l]) => l.filter(k => k.key).map(k => `${s}:${k.key}`)); D.by = { a: 1, b: 1, c: 1, d: 1, e: 1, f: 1 }; Object.assign(D, { pigeons: 50, stared: 1, duels: 1, moans: 100, attempt: 60 }); record.save();
  check(MEDALS.every(m => D.medals[m.id]), 'every medal can be won'); }
check(new Set(MEDALS.map(m => m.id)).size === MEDALS.length && MEDALS.every(m => m.name && m.how && m.say && m.glyph), 'every medal has its words');
check(Object.keys(CRIMES).every(k => BILL[k]) && ATTEMPTS.every(a => a.levels.every(l => PLACES[l])), 'every crime and every place has a name');
// the map: a new escape gets a road of its own
{ ATTEMPTS.push({ id: 'new', name: 'Somewhere new', levels: ['nowhere'], home: 'coda1' }); const { reached, drawMap } = await import('../js/record-map.js'), svg = drawMap(new Set(['bus']), 'new');
  check(ATTEMPTS.every(a => svg.includes(`data-plan="${a.id}"`) && reached(a.id).from > .5 && reached(a.id).left > 600) && !/NaN|undefined/.test(svg) && record.marks(ATTEMPTS.at(-1)).length === 2, 'a new escape turns up on the map by itself'); }
process.exit(bad ? 1 : 0);
