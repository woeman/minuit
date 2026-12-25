// Problems found by playtesting, checked without a browser so that they stay fixed.
// Run: node tools/playtest-check.mjs   (after tools/sync.sh, from /tmp/mt)
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';

let bad = 0, said = [], caught = 0;
const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const none = () => { };
const ui = { say: l => l && said.push(l.text), objective: none, prompt: none, meter: none, door: none, cut: none, watch: none, level: none, mirror: none, mirrorPose: none,
  fade: none, caught: () => { caught++; }, end: none };   // fade never calls back, so a change of level stays in progress
const play = (id) => { const G = new Game({ ui, input: new Input(), low: true }); G.watch = false; G.load(id); G.skipCut(); said = []; caught = 0; return G; };
const run = (G, secs) => { for (let t = 0; t < secs; t += 1 / 30) G.update(1 / 30); };
const walk = (G, keys, secs) => { for (const k of keys) G.input.keys.add(k); run(G, secs); G.input.keys.clear(); };
const jump = (G) => { G.input.pressed.add(' '); run(G, 1.5); };
// how many of the four walking keys get him away from a place
const waysOut = (G, x, y, z) => ['w', 'a', 's', 'd'].filter(k => { G.player.place(x, y, z, 90); G.rig.snap(G.player); walk(G, k, 1); return Math.hypot(G.player.pos.x - x, G.player.pos.z - z) > .3; }).length;

{ const G = play('home');
  for (const [name, x, z] of [['the bedroom basket', 6.16, 3.16], ['the toilet', 8.25, 7.89]]) check(waysOut(G, x, 0, z) >= 1, `flat: he can walk away from beside ${name}`);
  for (const [name, x, z] of [['the hall into the toilet', 6.77, 7.26], ['the kitchen into the hall', 3.01, 6.77]]) { G.player.place(x, 0, z, 90); jump(G); check(Math.hypot(G.player.pos.x - x, G.player.pos.z - z) < .5, `flat: no jumping through the wall from ${name}`); }
  G.level.flags.open = true; const door = G.level.spots.find(s => s.floorOnly); check(!door.when(), 'flat: no complaining at a door that is already open');
  G.input.pressed.add(' '); G.cutscene([{ t: 9, fn: none }], true); G.skipCut(); run(G, .1); check(!G.player.arc, 'the key that skips a scene does not make him jump');
}
{ const G = play('home'); G.say('plan'); run(G, .1); G.moan(); run(G, 12); check(said.filter(t => /done wi/.test(t)).length === 2, 'a line cut off by a moan comes back');
  G.temper.next = 1e9;   // no sneezing meanwhile
  said = []; for (let i = 0; i < 6; i++) G.say('tooHigh'); run(G, 25); check(said.length === 1, 'asking six times gets one answer'); }
{ const G = play('home'); G.mode = 'play'; G.enterMirror(); G.input.enabled = false; G.exitMirror(); check(G.input.enabled, 'the controls work after the mirror'); }
{ const G = play('lobby'); G.next('street'); const h = G.level.humans[0]; G.caught(h); check(!caught && G.mode === 'play', 'nobody catches him once he has got away'); }
{ const G = play('street'); check(waysOut(G, -2, -.12, -4.14) >= 3, 'street: he can walk away from the kerb');
  for (const [name, x, y, z, rot] of [['west', -24, 0, -1, 270], ['east', 32, 0, -1, 90], ['far side', 0, 0, -15, 180]]) { G.player.place(x, y, z, rot); G.rig.snap(G.player); walk(G, 'w', 5); const p = G.player.pos; check(p.x > -26 && p.x < 34 && p.z > -17.2, `street: it ends in the ${name}`); }
  const H = play('street'); for (const h of H.level.humans) h.blind = true; H.player.place(3.7, -.12, -5.5, 90); for (let i = 0; i < 40 && H.level.bus.phase !== 'open'; i++) run(H, 1); check(H.player.pos.z > -4.1, 'street: he gets out of the way of the bus'); }
process.exit(bad ? 1 : 0);
