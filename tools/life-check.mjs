// Checks the life in the street without a browser: pigeons, Marcel, the shower, and how people react to Pépin.
// Run: node tools/life-check.mjs   (after tools/sync.sh, from /tmp/mt)
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';
import { broad } from '../js/dialect.js';
import { STREET_LINES } from '../js/life/lines.js';

let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
let said = [], end = null, poster = null; const none = () => { };
const ui = { say: l => l && said.push(l.text), objective: none, prompt: none, meter: none, door: none, cut: none, watch: none, level: none, mirror: none, mirrorPose: none, fade: (v, d, cb) => cb?.(), caught: (i, done) => { poster = done; }, end: i => { end = i; } };
const make = (sky = 'fair') => { said = []; const G = new Game({ ui, input: new Input(), low: false }); G.watch = false; G.forceWeather = sky; G.load('street'); G.skipCut(); return G; };
const run = (G, secs, each) => { for (let t = 0; t < secs; t += 1 / 30) { G.update(1 / 30); if (each?.(t) === false) return; } };
const heard = (k) => said.includes(STREET_LINES[k].fr || broad(STREET_LINES[k].en));
const finite = (G) => G.level.life.flock.birds.every(b => [b.p.x, b.p.y, b.p.z, b.yaw, b.peck].every(Number.isFinite));

{ // pigeons: left alone they stay; walked into, they go; later they come back
  const G = make(), F = G.level.life.flock; G.player.place(-24, 0, -.8, 90); G.level.life.crowd.list.length = 0; run(G, 12);
  check(F.birds.every(b => b.state === 'walk') && finite(G), 'pigeons left alone stay on the ground');
  const b = F.birds[0]; G.player.place(b.p.x + .5, 0, b.p.z, 0); run(G, .8); const up = F.birds.filter(x => x.state === 'fly').length;
  check(up >= 2, `a cat among the pigeons: ${up} go up together`); run(G, 1); check(G.stats.pigeons >= up, 'and they are counted');
  G.player.place(-24, 0, -.8, 90); run(G, 45); const down = F.birds.filter(x => x.state === 'walk').length; check(down >= 14 && finite(G), `${down} of 16 are back down 45 seconds later`);
}
{ // sneaking gets him closer than walking
  const near = (sneak) => { const G = make(), F = G.level.life.flock; G.level.life.crowd.list.length = 0; const b = F.birds[0]; F.birds.length = 1; b.p.set(-2.8, 0, -2.5); b.home = [-2.8, -2.5, .2]; b.to = null; G.input.enabled = true; let best = 9; G.player.place(b.p.x - 3, 0, b.p.z, 90); for (let t = 0; t < 12 && b.state === 'walk'; t += 1 / 30) { const d = Math.hypot(b.p.x - G.player.pos.x, b.p.z - G.player.pos.z); best = Math.min(best, d); G.player.update(1 / 30, { x: 0, y: 0, world: { x: (b.p.x - G.player.pos.x) / d, z: (b.p.z - G.player.pos.z) / d }, sneak }, 0, G.level.world); F.update(1 / 30); } return best; };
  const a = near(true), b = near(false); check(a < b - .3, `sneaking gets him to ${a.toFixed(2)} m, walking to ${b.toFixed(2)} m`);
}
{ // Marcel: stared out
  const G = make(), M = G.level.life.marcel; G.level.humans.forEach(h => { h.blind = true; }); G.player.place(1.2, 0, -1.5, 60); run(G, 12, () => M.state !== 'stare'); check(M.state === 'stare' && G.player.locked && heard('hateFirst'), 'Marcel storms out and squares up without being asked'); let on = false; run(G, 30, () => { if (M.duel.on && !on) { on = true; check(heard('hateLooked') && heard('hateAsk') && G.stats.stared === 1, 'Marcel looks away first, and wants a fight over it'); M.duel.stop(true); } }); check(on && !G.player.locked && !G.player.posed, 'and Pépin is let go'); run(G, 25); check(M.state === 'sit' && M.done && M.p.x < -5, 'and he goes off');
}
{ // walkers wait for the staring to be over
  const G = make(), M = G.level.life.marcel, C = G.level.life.crowd, m = C.list.find(x => x.who === 'mother'); G.level.humans.forEach(h => { h.blind = true; }); C.list = [m]; m.from = 0; m.friend = null; const r = m.h.root.position; G.player.place(-24, 0, -.8, 90);
  run(G, 75, () => { if (r.x > -1.2 && !M.busy && !M.done) { if (M.state !== 'face') G.player.place(1.95, 0, -1.3, 60); else if (!M.spot.used) M.spot.fn(); } if (M.duel.on) M.duel.stop(true); if (M.busy) m.near = Math.min(m.near ?? 9, Math.hypot(r.x - (M.p.x + G.player.pos.x) / 2, r.z - (M.p.z + G.player.pos.z) / 2)); });
  check(m.near > .8 && !m.h.root.visible, `nobody walks between them (closest ${m.near?.toFixed(2)} m), and she catches her bus after`);
}
{ // Marcel: run away from
  const G = make(), M = G.level.life.marcel; G.level.humans.forEach(h => { h.blind = true; }); G.player.place(1.2, 0, -1.5, 60); run(G, 12, () => M.state !== 'storm'); G.player.place(-5, 0, -2.2, 60); run(G, 7); check(heard('marcelTell') || G.lineQ.some(l => l.fr === STREET_LINES.marcelTell.fr), 'run away from, he tells everybody');
}
{ // caught in the middle of a stare
  const G = make(), M = G.level.life.marcel; G.player.place(1.2, 0, -1.5, 60); run(G, 12, () => M.state !== 'stare'); run(G, .5); G.caught(G.level.humans[0]); poster(); run(G, 30); check(G.mode === 'play' && !G.player.locked && !G.player.posed && G.level.life.marcel !== M, 'caught in the middle of it: he is let go as usual');
}
for (const [who, line] of [['child', 'kidCat'], ['resident', 'blackCat'], ['postman', 'postCat']]) { // each reacts, then goes on their way
  const G = make(), C = G.level.life.crowd, m = C.list.find(x => x.who === who); G.level.humans.forEach(h => { h.blind = true; }); C.list = C.list.filter(x => x === m || x === m.friend); C.cool = 0; m.from = 0; if (m.friend) m.friend.from = 0; run(G, 4); let stuck = 0, gone = false, close = 9;
  const S = [m.h.root.position.x + Math.sign(m.route.at(-1)[0] - m.route[0][0]) * 2.2, m.h.root.position.z + (who === 'postman' ? .8 : 0)]; G.player.place(S[0], 0, S[1], 0);
  run(G, 70, () => { gone ||= !m.h.root.visible; if (!gone) close = Math.min(close, Math.hypot(m.h.root.position.x - S[0], m.h.root.position.z - S[1])); });
  check(heard(line) && gone, `${who} notices him, says so, and goes on (closest ${close.toFixed(2)} m)`);
}
{ // nobody treads on a cat who sits still in their way
  for (const who of ['mother', 'child', 'resident', 'postman']) {
    const G = make(), C = G.level.life.crowd, m = C.list.find(x => x.who === who); G.level.humans.forEach(h => { h.blind = true; }); C.list = [m]; m.friend = null; m.says = null; m.from = 0; run(G, 3); const r = m.h.root.position, on = [r.x + Math.sin(m.h.yaw) * 3, r.z + Math.cos(m.h.yaw) * 3]; G.player.place(on[0], 0, on[1], 0);
    let close = 9, gone = false; run(G, 80, () => { gone ||= !m.h.root.visible; if (!gone) close = Math.min(close, Math.hypot(r.x - on[0], r.z - on[1])); }); check(close > .33 && gone, `${who} steps round him (closest ${close.toFixed(2)} m)`);
  }
}
{ // everybody at the stop gets on the bus: round the lit poster, up the step, and not out of thin air
  const G = make(), L = G.level, C = L.life.crowd, P = L.people; G.player.place(-24, 0, -.8, 90); L.humans.forEach(h => { h.blind = true; }); const was = new Map(); let hit = 0, odd = 0, up = 0; const riders = C.list.filter(m => m.ride).map(m => m.h);
  run(G, 100, () => { for (const h of P) { const q = h.root.position; if (h.root.visible) { if (q.x > 10.6 && q.x < 11.2 && q.z < -2.75 && q.z > -3.75 && Math.abs(q.x - 10.9) < .15) hit++; up = Math.max(up, q.y); } else if (was.get(h) && riders.includes(h) && q.z > -4.4) odd++; was.set(h, h.root.visible); } });
  check(!hit, 'nobody walks through the lit poster'); check(!odd && riders.every(h => !h.root.visible), 'Camille and Lucas get on the bus'); check(up > .15, 'and people step up to board');
}
{ // the 38 comes round one corner and goes round the other, and never through a wall
  const G = make(), B = G.level.bus; G.player.place(-20, 0, -.8, 90); G.level.humans.forEach(h => { h.blind = true; }); let b; G.level.scene.traverse(o => { if (o.userData.bus) b = o; }); let wall = 0, jump = 0, last = null, opened = 0, t = 0;
  run(G, 50, () => { t += 1 / 30; if (B.phase === 'open' && !opened) opened = t; if (!b.visible) { last = null; return; } const { x, z } = b.position, y = b.rotation.y; if (last) jump = Math.max(jump, Math.hypot(x - last[0], z - last[1])); last = [x, z];
    for (const e of [-5.2, 0, 5.2]) for (const s of [-1.2, 1.2]) { const X = x + Math.sin(y) * e + Math.cos(y) * s, Z = z + Math.cos(y) * e - Math.sin(y) * s, w = Math.min(X, 8 - X); if ((w > -27 && (Z < -17.2 || Z > .6)) || (w < -39 && Z > -36) || Z < -46) wall++; } });
  check(!wall && jump < .6, 'the 38 turns in and out round the corners'); check(opened > 18 && opened < 23, `and is at the stop after ${opened.toFixed(0)} s, as he expects`);
}
{ // the shower comes, wets the street, goes, and leaves it wet for the office
  const G = make('shower'), W = G.level.weather; G.player.place(-24, 0, -.8, 90); G.level.humans.forEach(h => { h.blind = true; }); const sun = W.light.sun.intensity; let r = 0, dark = 99; run(G, 52, () => { r = Math.max(r, W.rain); dark = Math.min(dark, W.light.sun.intensity); });
  check(r > .8 && W.rain === 0 && W.wet > .6 && dark < 1 && W.light.sun.intensity > sun * .9, `it rains (${r.toFixed(2)}), stops, and the sun comes back on a wet street`);
  check(heard('rainOn') && heard('rainOff'), 'and he has a word for both'); G.load('office'); check(G.level.weather.wet > .5, 'the office street is still wet'); G.load('home'); check(G.cat.model.uniforms.uGloss.value === 1, 'indoors he is dry again');
}
process.exit(bad ? 1 : 0);
