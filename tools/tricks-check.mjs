// The mimes' tricks: can each be dodged, got out of, and lost to? In every level with mimes.
// Run: node tools/tricks-check.mjs [level] [relaxed|normal|yorkshire]   (after tools/sync.sh, from /tmp/mt)
import * as THREE from 'three';
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';
import { nerve } from '../js/nerve.js';
let seed = 5; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647; globalThis.setTimeout = () => 0;
const dt = 1 / 30, V = (x, z) => ({ x, z }), only = process.argv[2]; nerve.pick = process.argv[3] || 'normal'; let bad = 0;
const off = (a, b) => { const d = Math.hypot(a.x - b.x, a.z - b.z) || 1; return V((a.x - b.x) / d, (a.z - b.z) / d); };

// Puts Pépin in the open in front of a mime who has seen him, and plays until the trick is over.
// go(act, player, game) says which way to press; returns what came of it.
function play(id, kind, { hunt, go, jumpAt, every }) {
  let who = null; const ui = new Proxy({ caught(i) { who = i; } }, { get: (o, k) => o[k] || (() => { }) });
  const G = new Game({ ui, input: new Input(), low: true }); G.load(id); if (G.cut) G.skipCut();
  const L = G.level, m = L.mimes[0], h = m.h, P = G.player, W = L.world; L.lesson?.end();
  for (const o of L.humans) if (o !== h) o.blind = true, o.root.visible = false;
  // somewhere open, with room round about
  const [x0, z0, x1, z1] = m.roam, y0 = W.groundAt(h.root.position.x, h.root.position.z, .1), D = kind === 'rope' ? 3 : 2.2; let spot = null;
  const open = (x, z, r) => !W.blocked(x, z, y0, r, 1.5) && Math.abs(W.groundAt(x, z, y0 + .02) - y0) < .02 && !W.hiddenAt(x, y0, z);
  for (let x = x0 + .2; x < x1 && !spot; x += .25) for (let z = z0 + .2; z < z1 && !spot; z += .25) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const mx = x - a * D, mz = z - b * D; if (open(x, z, .3) && [.95, 1.5].every(k => open(x + a * k, z + b * k, .15)) && [.5, 1].every(k => open(x - b * k, z + a * k, .15)) && m.free(mx, mz) && W.lineClear(new THREE.Vector3(mx, 1.6, mz), new THREE.Vector3(x, .2, z))) { spot = [x, z, mx, mz]; break; }
  }
  if (!spot) return 'no room';
  const spots = L.spots; L.spots = []; P.place(spot[0], y0, spot[1]); h.root.position.set(spot[2], h.root.position.y, spot[3]); h.yaw = h.faceTo = Math.atan2(spot[0] - spot[2], spot[1] - spot[3]);
  G.senses.out = true; h.meter = .55; m.held = true; L.update = (u => d => { u(d); })(L.update);
  const T = G.tricks; T.act = null; m.go(hunt ? 'hunt' : 'curious'); m.t = 1; m.sees = true; m.held = false;
  G.autopilot = null; const boxes = W.boxes.length;
  if (!T._start(kind, m)) return 'would not start';
  let phase = 'warn', out = '', t = 0; const move = { d: null };
  G._heading = () => move.d; G.input.move = () => ({ x: 0, y: 0 });
  const walk = P.update.bind(P); P.update = (d, c, yaw, w) => walk(d, { ...c, world: move.d || undefined, x: 0, y: 0, jump: jumpAt && T.act?.phase === 'warn' && T.act.t > jumpAt && !P.arc && !out.jumped && (out = '', true) }, yaw, w);
  for (; t < 24; t += dt) {
    const a = T.act; move.d = a ? go?.(a, P.pos, h) || null : null; every?.(a, W, P, h);
    G.update(dt);
    const now = T.act?.phase || 'none'; if (now !== phase) { out += (out ? '>' : '') + now; phase = now; }
    if (who) { out += '>caught:' + who.line.fr; break; }
    if (now === 'none') break;
  }
  if (W.boxes.length !== boxes && !every) out += ' LEFT WALLS BEHIND'; if (m.held) out += ' STILL HELD'; if (h.blind) out += ' STILL BLIND';
  return `${out} ${t.toFixed(1)} s`;
}
const CASES = [
  ['box: stand still, then do nothing', 'box', {}, /held>none>caught:.*boîte/],
  ['box: walk out of the chalk', 'box', { go: (a, p, h) => off(p, h.root.position) }, /^after>none/],
  ['box: jump at the last moment', 'box', { jumpAt: 1.02 }, /^after>none/],
  ['box: push the loose side', 'box', { go: a => a.phase === 'held' && V(...a.out) }, /^held>after>none/],
  ['box: only push the wrong side', 'box', { go: a => a.phase === 'held' && V(-a.out[0], -a.out[1]) }, /held>none>caught/],
  ['rope: do nothing', 'rope', { hunt: true }, /held>none>caught:.*corde/],
  ['rope: walk out of the ring', 'rope', { hunt: true, go: (a, p, h) => { if (a.phase !== 'warn' || a.t < .7) return null; const o = off(p, h.root.position); return V(-o.z, o.x); } }, /^after>none/],
  ['rope: pull the other way', 'rope', { hunt: true, go: (a, p, h) => a.phase === 'held' && off(p, h.root.position) }, /^held>after>none/],
  ['rope: get round a corner', 'rope', { hunt: true, every: (a, W, P, h) => { if (a?.phase === 'held' && !a.w) { a.w = 1; const x = (P.pos.x + h.root.position.x) / 2, z = (P.pos.z + h.root.position.z) / 2; W.add([x - .1, -1, z - .1], [x + .1, 3, z + .1], 'kiosk'); } } }, /^held>after>none/],
];
for (const id of ['street', 'lobby', 'quai', 'metro', 'boulangerie', 'gare']) {
  if (only && id !== only) continue;
  for (const [name, kind, o, want] of CASES) { const r = play(id, kind, o), ok = want.test(r); if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${id.padEnd(12)} ${name.padEnd(36)} ${r}`); }
}
process.exit(bad ? 1 : 0);
