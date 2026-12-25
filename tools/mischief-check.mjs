// Tries every bit of mischief without a browser: each thing can be reached, done, seen off and left behind, he is always
// free to move afterwards, nothing falls through a floor, and being caught in the middle of it does no harm.
// Run: node tools/mischief-check.mjs   (after tools/sync.sh, from /tmp/mt)
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';
import { LINES } from '../js/lines.js';
import { CRIMES, MUFFLED } from '../js/mischief-lines.js';
import { broad } from '../js/dialect.js';
import { CRIMES_HERE } from '../js/levels/bus-ride.js';

let bad = 0;
const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
let said = [], poster = null, ended = null, label = null;
const none = () => { };
const ui = { say: l => l && said.push(l), objective: none, prompt: l => { label = l; }, meter: none, door: none, cut: none, watch: none, level: none, mirror: none, mirrorPose: none,
  fade: (v, d, cb) => cb?.(), caught: (info, done) => { poster = { info, done }; }, end: i => { ended = i; } };
const make = (id) => { const G = new Game({ ui, input: new Input(), low: true }); G.watch = false; G.load(id); G.skipCut(); said = []; return G; };
const run = (G, secs, each) => { for (let t = 0; t < secs; t += 1 / 30) { G.update(1 / 30); each?.(); } };
const free = (G) => G.mode === 'play' && !G.player.locked && !G.player.arc && !G.carrying && G.cat.root.parent === G.level.scene;
const settle = (G) => { for (let i = 0; i < 300 && !free(G); i++) G.update(1 / 30); return free(G); };
const place = (G, x, z, y, yaw = 0) => { G.player.place(x, y, z, yaw); run(G, .1); };
const mine = (G, id) => G.level.mischief.things.find(k => k.id === id);
const spotNamed = (G, text) => G.level.spots.find(s => s.label.includes(text) && (!s.when || s.when()));

const found = new Set();
for (const id of ['home', 'lobby']) {
  for (const { id: kid } of make(id).level.mischief.things) {
    const G = make(id), k = mine(G, kid), W = G.level.world, home = k.obj?.position.clone(); found.add(kid); if (id === 'lobby') for (const h of G.level.humans) h.root.visible = false;
    if (k.out) { // knocked off: stand him where the game would, on the same level as it
      const y = W.groundAt(k.home.x, k.home.z, k.home.y + .02); G.player.pos.set(k.home.x, y, k.home.z); const s = G.level.mischief.stance(k);
      check(Math.abs(y - (k.home.y - (k.roll || 0))) < .02, `${kid}: sits on its shelf (${y.toFixed(2)} and ${k.home.y.toFixed(2)})`);
      check(Math.abs(W.groundAt(s.x, s.z, y) - y) < .03 && !W.blocked(s.x, s.z, y, .07) && Math.hypot(s.x - k.home.x, s.z - k.home.z) > .12, `${kid}: room to stand beside it`);
      place(G, s.x, s.z, y); check(label === k.spot.label, `${kid}: the prompt offers it ("${label}")`);
      for (let i = 0; i < k.labels.length; i++) { check(k.spot.when(), `${kid}: pat ${i + 1}, "${k.spot.label}"`); k.spot.fn(); run(G, .5); settle(G); }
      run(G, k.roll ? 13 : 7); const p = k.obj.position;
      check(free(G) && k.gone && p.y < k.home.y - .2 && p.y > -.05, `${kid}: ends up at ${p.toArray().map(v => v.toFixed(2))}, he is free`);
      if (k.shards) check(k.shards.every(s => s.g.visible && s.g.position.y > -.03 && s.g.position.y < k.home.y - .1), `${kid}: ${k.shards.length} pieces, lowest ${Math.min(...k.shards.map(s => s.g.position.y)).toFixed(3)}, highest ${Math.max(...k.shards.map(s => s.g.position.y)).toFixed(3)}`);
      check(G.level.mischief.loose.every(l => !l.awake), `${kid}: everything comes to rest`);
    } else if (k.marks) {
      place(G, k.from[0], k.from[1], 0); check(label === k.spot.label, `${kid}: the prompt offers it ("${label}")`); check(!W.blocked(k.from[0], k.from[1], 0, .1), `${kid}: room to stand`);
      for (let i = 0; i < 2; i++) { check(k.spot.when(), `${kid}: go ${i + 1}, "${k.spot.label}"`); k.spot.fn(); run(G, .3); settle(G); run(G, 2); check(!W.blocked(G.player.pos.x, G.player.pos.z, 0, .07), `${kid}: he is not inside it`); }
      check(k.marks.every(m => m.visible && m.children.length), `${kid}: claw marks on it (${k.marks.map(m => m.children.length)})`);
    } else if (k.cheese) {
      const y = k.spot.pos.y; let q = null; for (let a = 0; a < 6.3 && !q; a += .3) { const x = k.at[0] + Math.sin(a) * .3, z = k.at[2] + Math.cos(a) * .3; if (Math.abs(W.groundAt(x, z, y) - y) < .03 && !W.blocked(x, z, y, .1)) q = [x, z]; }
      check(q, `${kid}: room to stand`); place(G, ...q, y); check(label === k.spot.label, `${kid}: the prompt offers it ("${label}")`); k.spot.fn(); run(G, .3); settle(G);
      const c = G.level.mischief; check(c.mouth === k, `${kid}: in his mouth`); G.moan(); run(G, 6); { const m = said.map(l => l.text).find(t => MUFFLED.map(broad).includes(t)); check(m, `${kid}: meows with his mouth full, "${m}"`); }
      run(G, .5); check(k.obj.position.distanceTo(G.cat.root.position) < .5, `${kid}: goes where he goes`);
      spotNamed(G, 'Scoff').fn(); run(G, .3); settle(G); check(!c.mouth && !k.obj.visible && free(G), `${kid}: eaten`);
    } else if (kid === 'box') {
      const c = G.level.mischief; place(G, k.at[0], k.at[1] + .5, 0); spotNamed(G, 'Get in').fn(); run(G, 2); check(c.inBox === k && G.player.hidden, 'box: in it, and hidden');
      spotNamed(G, 'Get out').fn(); run(G, 1.5); settle(G); check(!c.inBox && free(G) && !W.blocked(G.player.pos.x, G.player.pos.z, 0, .08), 'box: out again');
    } else {
      const c = G.level.mischief; place(G, home.x, home.z + .4, 0); spotNamed(G, 'under').fn(); run(G, 2.5); settle(G);
      check(c.under === k && G.player.hidden, `${kid}: under it, still, and hidden`);
      const p0 = G.player.pos.clone(); let seen = false; G.input.move = () => ({ x: 0, y: 1 }); run(G, 1, () => { seen ||= !G.player.hidden; }); G.input.move = () => ({ x: 0, y: 0 }); run(G, 1);
      check(seen && G.player.hidden && G.player.pos.distanceTo(p0) > .15 && Math.hypot(k.obj.position.x - G.player.pos.x, k.obj.position.z - G.player.pos.z) < .02, `${kid}: walks about under it (${G.player.pos.distanceTo(p0).toFixed(2)} m in 1 s), seen moving, hidden still`);
      spotNamed(G, 'Drop').fn(); run(G, 2); check(!c.under && !G.player.cover && k.obj.position.y > -.02 && k.obj.position.y < .3, `${kid}: dropped`);
      check(c.loose.every(l => !l.awake), `${kid}: comes to rest`);
    }
    check(G.stats.mischief.has(kid), `${kid}: counted`);
  }
}
for (const k of CRIMES_HERE) found.add(k);   // those on the bus: see bus-check.mjs
check(Object.keys(CRIMES).every(k => found.has(k)), `all ${found.size} crimes have a place`);
// caught in the middle of each
for (const kid of ['boule', 'bench', 'comte', 'disguise']) for (const at of [.1, .5, 1.2, 3]) {
  const G = make('lobby'), k = mine(G, kid), h = G.level.humans[0], p = k.spot.pos; poster = null;
  place(G, kid === 'comte' ? p.x - .3 : p.x, kid === 'boule' ? p.z + .25 : p.z, k.out ? .51 : 0); k.spot.fn(); run(G, at); if (!poster) { G.caught(h); } poster.done(); let ok = false;
  for (let i = 0; i < 25 && !ok; i++) { run(G, 1); ok = i > 1 && free(G); }
  check(ok && !G.player.cover, `${kid}: caught after ${at} s, carried back, free`);
}
process.exit(bad ? 1 : 0);
