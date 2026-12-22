// Each new way of being found, and the hide or step away that avoids it.
// Run from a copy that has three.js: node tools/catches.mjs
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';

const ui = {
  say() {}, objective() {}, prompt() {}, meter() {}, door() {},
  fade(v, d, cb) { cb && cb(); }, cut() {}, watch() {}, level() {}, mirror() {}, mirrorPose() {},
  caught() {}, end() {},
};

function boot(id) {
  const G = new Game({ ui, input: new Input(), low: true });
  G.start(false);
  G.load(id);
  G.mode = 'play';
  G.cut = null;
  G.player.locked = false;
  G.player.posed = false;
  G.watch = false;
  G.input.enabled = true;
  return G;
}

function run(G, seconds, each) {
  const dt = 1 / 30;
  for (let t = 0; t < seconds && G.mode !== 'caught'; t += dt) {
    each && each(G, t);
    G.update(dt);
  }
  return G.mode === 'caught';
}

function hold(G, x, y, z, sneak) {
  G.player.place(x, y, z, 0);
  G.player.speed = 0;
  if (sneak) G.input.keys.add('shift');
  else G.input.keys.delete('shift');
}

const results = [];
function check(name, caught, avoided) {
  const ok = caught && avoided;
  results.push({ name, caught, avoided, ok });
  console.log(`${ok ? 'ok' : 'FAIL'} ${name}: caught=${caught} avoided=${avoided}`);
}

// Student: looks up from his phone beside the shelter.
{
  const G = boot('street');
  const student = G.level.humans.find(h => h.role === 'student');
  let caught = false;
  run(G, 12, () => {
    if (student.blind) hold(G, 10.3, 0, -2.15, false);
    else hold(G, 10.3, 0, -2.15, false);
  });
  caught = G.mode === 'caught';
  const H = boot('street');
  run(H, 12, () => hold(H, 9.2, 0, -2.98, true));
  const hiddenSafe = H.mode !== 'caught';
  const M = boot('street');
  run(M, 12, () => hold(M, 4.0, 0, -0.6, false));
  check('student', caught, hiddenSafe && M.mode !== 'caught');
}

// Waiter: a cat up on the terrace table.
{
  const G = boot('street');
  run(G, 8, () => hold(G, -1.6, .76, -1.2, false));
  const caught = G.mode === 'caught';
  const H = boot('street');
  run(H, 8, () => hold(H, -1.6, 0, -1.2, true));
  check('waiter', caught, H.mode !== 'caught');
}

// Kiosk: in front, and beside, with the seller looking.
{
  const G = boot('street');
  run(G, 8, () => hold(G, 3.4, 0, -1.15, false));
  const front = G.mode === 'caught';
  const S = boot('street');
  run(S, 8, () => hold(S, 4.55, 0, -2.25, false));
  const side = S.mode === 'caught';
  const H = boot('street');
  run(H, 8, () => hold(H, 3.4, 0, -1.15, true));
  const away = boot('street');
  run(away, 8, () => hold(away, -4.5, 0, -0.5, false));
  check('kiosk', front && side, H.mode !== 'caught' && away.mode !== 'caught');
}

// Driver: middle door, just as it opens.
{
  const G = boot('street');
  G.level.bus.phase = 'open';
  G.level.bus.t = 0.6;
  G.level.bus.doors = 1;
  run(G, 2, () => {
    G.level.bus.phase = 'open';
    G.level.bus.t = 0.7;
    hold(G, 8.2, 0, -3.9, false);
  });
  const caught = G.mode === 'caught';
  const H = boot('street');
  run(H, 2, () => {
    H.level.bus.phase = 'open';
    H.level.bus.t = 0.7;
    hold(H, 6.2, 0, -2.2, false);
  });
  check('driver', caught, H.mode !== 'caught');
}

// Mother: out from under the seat.
{
  const G = boot('bus');
  G.level.flags.free = true;
  G.level.playUntil = 999;
  run(G, 2, () => hold(G, 1.5, 0, 0.05, false));
  const early = G.mode === 'caught';
  const warned = (G.level.flags.lookWarn || 0) >= .5;
  run(G, 2.2, () => hold(G, 1.5, 0, 0.05, false));
  const caught = G.mode === 'caught';
  const H = boot('bus');
  H.level.flags.free = true;
  H.level.playUntil = 999;
  run(H, 2, () => hold(H, 1.5, 0, 0.05, false));
  run(H, 3, () => hold(H, 2.6, 0, 0.72, true));
  check('mother', caught && !early && warned, H.mode !== 'caught');
}

// Inès: warning first, then she turns to the window.
{
  const G = boot('office');
  let warned = false, turned = false;
  const ines = G.level.humans[0];
  run(G, 16, () => {
    hold(G, 1.4, .62, -.12, false);
    if (G.level.flags.lookWarn) warned = true;
    if (!ines.blind) turned = true;
  });
  const caught = G.mode === 'caught';
  const H = boot('office');
  run(H, 16, () => hold(H, -8.4, 0, -3.6, false));
  check('ines', caught && warned && turned, H.mode !== 'caught');
}

// Free ride lasts long enough for the four things under the seats.
{
  const G = boot('bus');
  G.level.flags.free = true;
  G.level.playUntil = 25;
  let freeFor = 0;
  const dt = 1 / 30;
  for (let t = 0; t < 26; t += dt) {
    hold(G, 2.6, 0, 0.72, true);
    G.update(dt);
    if (G.level.flags.free && G.levelId === 'bus') freeFor += dt;
    else break;
  }
  const spots = (G.level.spots || []).length;
  console.log(`ride free ${freeFor.toFixed(1)}s spots ${spots}`);
  if (freeFor < 24.5 || spots < 4) { console.log('FAIL ride window'); process.exit(1); }
}

if (results.some(r => !r.ok)) process.exit(1);
console.log('all six catches can happen, and hiding or moving away avoids them');
