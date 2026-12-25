// Checks the meow that fetches people, and the hiding places, without a browser.
// Run: node tools/lure-check.mjs [level]   (after tools/sync.sh, from /tmp/mt)
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';
import { DENS } from '../js/lines-lure.js';

let bad = 0; const only = process.argv[2], check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
let caught = null, label = null, den = false; const said = [], none = () => { };
const ui = new Proxy({ prompt(l) { label = l; }, den(v) { den = v; }, say(l) { if (l) said.push(l.text); }, fade(v, d, cb) { cb?.(); }, caught(i, d) { caught = { i, d }; } }, { get: (o, k) => o[k] || none });
const make = (id) => { caught = null; const G = new Game({ ui, input: new Input(), low: true }); G.watch = false; try { localStorage.setItem('minuit-taught', '1'); } catch { } G.load(id); G.skipCut(); if (G.level.lesson) G.level.lesson.end(); return G; };
const run = (G, secs, each) => { for (let t = 0; t < secs && !caught; t += 1 / 30) { G.update(1 / 30); if (each?.()) return true; } return false; };
const put = (G, x, z, y = 0) => { G.player.place(x, y, z, 0); G.senses.out = true; };
const move = (G, x, y) => { G.input.enabled = true; G.input.move = () => ({ x, y }); };

// ---------- somebody comes, looks, and goes back to what they were doing ----------
// [level, who, where he meows, where he then waits out of the way]
const CASES = [['lobby', 'concierge', [-.6, 3.2], [-2.6, 6.2]], ['lobby', 'mime', [-1.6, 4.4], [-2.6, 6.2]], ['street', 'mime', [-2.6, -1.4], [-6.5, -3.3]], ['street', 'mimette', [9.4, -1.6], [4.85, -2.25]],
  ['metro', 'agent', [-9.2, -1.6], [-9, -.25]], ['gare', 'agent', [-1.6, -2.6], [-6.2, .3]], ['boulangerie', 'seller', [-2.6, 2.2], [-3.4, 2.7]], ['boulangerie', 'baker', [-1.6, 6.2], [.3, 7.45]], ['quai', 'waitress', [-2.5, -3.6], [-1.75, -4.2]], ['quai', 'coachman', [3.2, 6.6], [1.6, 7.35]]];
for (const [id, who, at, off] of CASES) {
  if (only && only !== id) continue;
  const G = make(id), h = G.level.humans.find(x => x.id === who), W = G.level.world, p = h.root.position; for (const o of G.level.humans) if (o !== h) { o.root.visible = false; }
  put(G, ...off); run(G, 3); const home = p.clone(), loop = h.loop, path = h.path, blind = h.blind; put(G, ...at); G.moan(); put(G, ...off);
  let near = 99, stuck = 0; const T = run(G, 45, () => { near = Math.min(near, Math.hypot(p.x - at[0], p.z - at[1])); if (!h.mime && W.blocked(p.x, p.z, 0, .08, 1.7) && !h.way) stuck++; return h.mime ? G.time > 0 && near < 1.6 && ['walk', 'perform'].includes(h.mime.state) : !G.lure.away(h); });
  const back = h.mime || Math.hypot(p.x - home.x, p.z - home.z) < .15 && h.path === path && h.loop === loop;
  check(T && near < 1.6 && back && !caught && !stuck, `${id}: ${who} comes within ${near.toFixed(1)} m of the meow and goes back${caught ? ', but caught him' : ''}${stuck ? `, through something for ${stuck} frames` : ''}`);
}
if (!only || only === 'lobby') {
  { const G = make('lobby'), c = G.level.humans[0]; G.level.mime.h.root.visible = false; put(G, -2.6, 6.2); let open = 0, seen = false; put(G, -.6, 3.2); G.moan(); put(G, -2.6, 6.2);
    run(G, 40, () => { open = Math.max(open, G.level.herDoor.v); if (c.root.position.x < 1.4) seen = true; return seen && !G.lure.away(c); }); run(G, 3);
    check(seen && open === 1 && G.level.herDoor.v === 0 && c.crouch > .4, 'lobby: Madame Lefèvre comes out of her door, shuts it after her, and sits down again'); }
  { const G = make('lobby'), m = G.level.mime; G.level.humans[0].root.visible = false; put(G, -2.6, 6.2); for (let i = 0; i < 2; i++) { G.moan(); run(G, .5); check(m.h.meter < .1, `meow ${i + 1} doesn't count against him (${m.h.meter.toFixed(2)})`); } G.moan(); check(m.h.meter > .5, 'the third one does'); }
  { const G = make('lobby'); let ok = true; for (let i = 0; i < 12; i++) { const n = said.length; G.moan(); ok &&= said.length > n; run(G, .2); } check(ok, 'every meow still gets a remark at once'); }
  { const G = make('lobby'); G.mode = 'mirror'; G.moan(); check(!G.lure.waves.length, 'a meow at the mirror fetches nobody'); }
}

// ---------- hiding places ----------
let total = 0;
for (const id of ['lobby', 'street', 'metro', 'boulangerie', 'gare', 'quai', 'toits']) {
  if (only && only !== id) continue;
  const G0 = make(id), n = G0.level.hiding.dens.length, boxes = (G0.level.mischief?.things || []).filter(k => k.id === 'box').length; total += n + boxes; let good = 0; const no = [];
  for (let i = 0; i < n; i++) {
    const G = make(id), H = G.level.hiding, h = H.dens[i], W = G.level.world; for (const o of G.level.humans) o.root.visible = false;
    let at = null; for (let a = 0; a < 64 && !at; a++) { const x = (h.min[0] + h.max[0]) / 2 + Math.cos(a * .393) * ((h.max[0] - h.min[0]) / 2 + .12 + .1 * (a >> 4)), z = (h.min[2] + h.max[2]) / 2 + Math.sin(a * .393) * ((h.max[2] - h.min[2]) / 2 + .12 + .1 * (a >> 4)), y = Math.max(0, h.min[1]); if (W.blocked(x, z, y, .1) || W.groundAt(x, z, y + .02) < y - .03) continue; put(G, x, z, y); H.look(); if (H.near === h) at = [x, z]; }
    if (!at) { no.push(`${h.tag} can't be reached`); continue; }
    run(G, .1); const said1 = label; H.near !== h && H.look(); H.enter(); run(G, 1.5); const inside = H.in === h && G.player.hidden && !G.player.locked && den, clear = !W.blocked(G.player.pos.x, G.player.pos.z, G.player.pos.y, .08);
    let left = false; for (const [x, y] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { move(G, x, y); run(G, 1.5, () => (left = !H.in)); if (left) break; } move(G, 0, 0); run(G, .3);
    if (said1 && inside && clear && left && !G.player.locked && !G.player.posed && !den) good++; else no.push(`${h.tag}: ${JSON.stringify({ said1, inside, clear, left, posed: G.player.posed })}`);
  }
  check(good === n && n + boxes > 0, `${id}: ${good} of ${n} places to hide, and ${boxes} boxes${no.length ? ` (${no.join('; ')})` : ''}`);
  for (let i = 0; i < boxes; i++) { const G = make(id), k = G.level.mischief.things.filter(k => k.id === 'box')[i], W = G.level.world; for (const o of G.level.humans) o.root.visible = false; let ok = false; for (let a = 0; a < 6.3 && !ok; a += .4) { const x = k.at[0] + Math.sin(a) * .5, z = k.at[1] + Math.cos(a) * .5; if (W.blocked(x, z, 0, .1)) continue; put(G, x, z); run(G, .1); if (/box/.test(label || '')) ok = true; } G.level.spots.find(s => s.label === 'Get in t’box').fn(); run(G, 2); const inn = G.player.hidden; move(G, 0, 1); run(G, 1.5); move(G, 0, 0); run(G, 1); check(ok && inn && !G.level.mischief.inBox && !G.player.posed, `${id}: box ${i + 1}: in, hidden, and out again`); }
}
// how fast it wears off
if (!only) {
  const down = (hide) => { const G = make('street'), h = G.level.mimes[0].h; put(G, 1.85, -3.6); for (const m of G.level.mimes) m.h.blind = true; run(G, .2); if (hide) { G.level.hiding.look(); G.level.hiding.enter(); run(G, .6); } else G.level.world.hides = []; h.meter = .5; h.calm = 9; let t = 0; run(G, 9, () => { t += 1 / 30; return h.meter < .02; }); return t; };
  const a = down(false), b = down(true); check(b < a * .5, `the gauge empties in ${b.toFixed(1)} s hidden, ${a.toFixed(1)} s in the open`);
}
check(Object.values(DENS).every(l => l.length > 1), `${total} hiding places in all`);
process.exit(bad ? 1 : 0);
