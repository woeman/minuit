// Where he goes and what he gets up to, place by place, when the game plays itself. Each is one place and stands on its own.
//   title, time: the caption.  level, plan: which place, and which escape it belongs to.  play: the route.  again: a shorter one, if he is caught and brought back.
//   look: what he wears.  intro: false goes straight in.  scene: a scene of the level's own, instead of a route.
import { JUDGE } from '../lines.js';
import { unseen } from '../mime.js';
import { seeOff } from '../life/marcel.js';

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const spot = (A, text) => (A.L.spots || []).find(s => s.label?.includes(text) && (!s.when || s.when()) && !(s.once && s.used));
// Goes and has a look at something French, and thinks less of it.
function* judge(A, key, o) { const s = (A.L.spots || []).find(s => s.judge && s.label === JUDGE[key][0]); if (!s) return; yield* A.to(s.pos.x, s.pos.z, { r: s.r * .6, ...o }); if (flat(A.p, s.pos) < s.r) { yield* A.act(1, 2.4); } }
// Knocks something off whatever it is standing on. from: where he jumps up from.
function* knock(A, id, from) {
  const M = A.L.mischief, k = M?.things.find(t => t.id === id); if (!k || k.gone) return; if (from) yield* A.to(...from);
  const y = A.W.groundAt(k.home.x, k.home.z, k.home.y + .02), P = A.p, was = P.clone(); P.set(k.home.x, y, k.home.z); const s = M.stance(k); P.copy(was);
  if (Math.abs(P.y - y) > .06) yield* A.jump(s.x, y, s.z); else yield* A.to(s.x, s.z, { r: .12 });
  yield* A.act(k.labels.length, .45); yield* A.wait(1.3);
}
function* scratch(A, id) { const k = A.L.mischief?.things.find(t => t.id === id); if (!k) return; yield* A.to(...k.from, { r: .12 }); yield* A.act(2, .5); }
// Into the cardboard box, and out of it.
function* box(A, x, z, secs = 5) { yield* A.to(x, z, { r: .55 }); const s = spot(A, 'Get in t'); if (!s) return; yield* A.act(1, .1); yield* A.until(() => A.L.mischief.inBox, 3); A.shot('peek', secs); yield* A.wait(secs); if (A.L.mischief.inBox) { yield* A.act(1, .3); } }
// After a pigeon: down low, a wiggle, and off like a rocket.
function* stalk(A, x, z) {
  A.shot('low', 7); yield* A.to(x, z, { r: 1.7, sneak: true, most: 9 }); A.P.posed = true; A.g.cat.setPose('hunt', 5); yield* A.wait(1.8, { sneak: true }); A.P.posed = false;
  A.shot('flank', 4); yield* A.dash(x, z); yield* A.to(x, z, { r: .5, sprint: true, most: 2.5 }); yield* A.look([A.p.x + 1, A.p.y + 4, A.p.z + 1], 2.2, 'sit');
}
const person = (A, id) => (A.L.people || A.L.humans).find(h => h.id === id);
const hats = (A, slot, id) => { A.g.setLook(slot, id); };

// ---------- the flat, at sunset ----------
const outOfTheDoor = function* (A) { // the shoe bench, the side table, the handle, and Théo behind the door
  yield* A.to(4.9, 6.1); yield* A.to(4.3, 6.9); A.shot('low', 5); yield* A.look([4.75, 1.1, 7.95], 1.6, 'question'); yield* A.jump(3.68, .5, 7.1); yield* A.jump(4.3, .84, 7.78); yield* A.to(4.72, 7.8, { r: .09 }); yield { act: true };
  yield* A.until(g => g.level.flags.open && !g.player.arc && !g.player.locked, 40); yield* A.wait(.5); yield* A.to(5.32, 7.8, { on: true }); yield* A.to(5.35, 8.7, { on: true });
};
function* flat1(A) {
  const G = A.g;
  yield* A.wait(.5); yield* A.pose('stretch', 2);
  yield* A.to(4.4, 3.7, { r: .3 }); yield* A.to(4.4, .62); A.shot('post', 6); yield* A.look([4.4, 1.6, -4], 5, 'sit');                       // what is going on in the street
  yield* A.to(5.05, 1.0); yield* A.jump(5.45, .47, .62); A.shot('round', 6); yield* A.jump(5.4, .91, .62); yield* A.look([4, 1.4, -5], 4, 'meerkat'); yield* A.jump(5.0, 0, 1.25);
  yield* box(A, 4.75, 2.4, 4.5);
  yield* A.to(2.95, 3.35); yield* A.to(2.92, 3.1, { r: .1 }); yield* knock(A, 'glass'); yield* A.jump(2.9, 0, 2.95); yield* scratch(A, 'sofa');
  yield* judge(A, 'fire'); yield* A.to(1.5, 2.75); yield* A.jump(1.55, .5, 3.45); A.shot('round', 7); yield* A.pose('groom', 7); yield* A.jump(2.0, 0, 2.7);
  // round the bedroom and the study
  yield* A.to(7.3, 3.1); yield* A.to(7.7, 3.35); yield* knock(A, 'maquette'); yield* A.jump(7.0, 0, 3.1);
  yield* A.to(8.4, 2.55); yield* A.jump(9.35, .6, 2.35); A.shot('close', 6); yield* A.pose('roll', 2.4); yield* A.pose('curl', 5); yield* A.pose('stretch', 1.8); yield* A.jump(8.5, 0, 2.6);
  yield* judge(A, 'bath');
  // the kitchen, and something to eat
  yield* A.to(2.8, 5.05); yield* A.act(1, .2); A.shot('close', 3); yield* A.wait(2.6);
  yield* A.to(2.6, 6.75); yield* A.jump(2.6, .9, 7.55); yield* A.act(1, .5); if (A.L.mischief.mouth) { yield* A.jump(2.5, 0, 6.75); yield* A.to(1.9, 6.6); A.shot('close', 5); yield* A.act(1, .6); }
  // what to wear for an escape
  yield* A.to(5.83, 5.33); yield* A.free(); yield { act: true }; yield* A.until(() => G.mode === 'mirror', 2); yield* A.wait(1.6);
  if (G.mode === 'mirror') { const pose = (k, id, s) => [k, id, s]; for (const [slot, id, secs] of [pose('hat', 'beret:red', 2.8), pose('hat', 'bobble:rose', 2.4), pose('hat', 'cap:grey', 2.2), pose('scarf', 'wool:moss', 3)]) { hats(A, slot, id); yield* A.wait(secs); } G.exitMirror(); }
  yield* outOfTheDoor(A);
}
function* flat2(A) { // a menace: everything that can come off a shelf does
  yield* A.to(2.95, 3.35, { sprint: true }); yield* A.to(2.92, 3.1, { r: .1 }); yield* knock(A, 'glass'); yield* A.jump(2.9, 0, 2.95); yield* scratch(A, 'sofa');
  yield* A.to(1.5, 2.75, { sprint: true }); yield* scratch(A, 'armchair');
  yield* A.to(7.7, 3.35, { sprint: true }); yield* knock(A, 'maquette'); yield* A.jump(7.0, 0, 3.1);
  yield* A.to(1.5, 6.75, { sprint: true }); yield* A.jump(1.3, .9, 7.5); yield* knock(A, 'wine'); yield* A.jump(1.4, 0, 6.8);
  yield* A.to(4.3, 6.9, { sprint: true }); yield* A.jump(3.68, .5, 7.1); yield* A.jump(4.2, .84, 7.75); yield* knock(A, 'perfume'); yield* A.pose('scorn', 1.6);
  yield* A.to(4.72, 7.8, { r: .09 }); yield { act: true }; yield* A.until(g => g.level.flags.open && !g.player.arc && !g.player.locked, 40); yield* A.to(5.32, 7.8, { on: true }); yield* A.to(5.35, 8.7, { on: true });
}

// ---------- the hall ----------
const reading = (A, secs = 2.6) => A.L.readingLeft > secs && unseen(A.g, secs);
function* hall1(A) { // from one hiding place to the next while Madame Lefèvre reads her post and the mime has eyes for nothing but his wall
  const L = A.L, [concierge, r, p] = L.humans, low = { sneak: true }, quick = { sneak: true, brave: true };
  yield* A.wait(.1); A.shot({ pos: [.5, 1.6, 2.2], at: [-.5, .8, 9], slide: [-.02, -.03, .16], lens: .95 }, 5); yield* A.to(-.95, 9.8, low); yield* A.look(concierge, 2.5, 'sneak');
  yield* A.until(() => reading(A, 3.5), 40, low); yield* A.along([[-1.95, 8.3], [-1.95, 7.75]], { brave: true }); yield* A.under(3);
  yield* A.until(() => reading(A, 3), 40, low); yield* A.to(-2.0, 6.2, { brave: true }); yield* A.under(6);                                  // under the bench, watching her
  yield* A.until(() => reading(A, 3.4), 40); A.shot('flank', 4); yield* A.along([[-2.2, 4.6], [-2.0, 3.35]], { brave: true, speed: 1.55 }); yield* A.under(4);
  yield* A.until(() => reading(A), 40, low); yield* A.to(-2.2, 1.7, { brave: true, speed: 1.3 }); yield* A.hide(-2.4, 1.6, 3, { brave: true });
  const open = () => L.door.v > .8 && ((r.active && r.root.position.z < -.4) || (p.active && p.pi >= 4 && p.root.position.z < -.4));
  yield* A.until(open, 60, low); yield* A.along([[-1.6, 1.0], [-.9, .45], [-.6, -1.0]], { brave: true }); yield* A.wait(3);
}
function* hallOut(A) { yield* A.list(A.L.autopilotRetry); }

// ---------- the street, at midnight ----------
const toTheBus = (A) => A.list([
  { until: g => unseen(g, 4.5), sneak: true }, { go: [4.7, -1.3] }, { go: [4.85, -2.25] }, { wait: .3 }, { act: true },
  { until: g => g.level.bus.phase === 'open' && g.level.bus.t > 2 && g.level.bus.t < 5 && unseen(g, 2.2), sneak: true }, { go: [5.35, -2.3] }, { go: [5.35, -3.45] }, { go: [7.6, -3.65] }, { go: [8.55, -3.95] }, { wait: 3 },
]);
function* street1(A) {
  const L = A.L;
  yield* A.wait(.4); yield* A.to(-7.2, -1.1); yield* A.to(-6.6, -2.6, { r: .4 }); A.shot('post', 7); yield* A.look([-2, 6, 2], 4, 'sit');            // the whole street, wet, with the moon in it
  yield* A.to(-11.5, -1.0, { speed: .85 }); yield* judge(A, 'chemist'); yield* A.pose('groom', 5);
  yield* A.to(-6, -2.2, { speed: .85 }); const flock = L.life.pigeons || L.life.flock, b = flock?.birds?.find(b => b.state !== 'perch' && b.state !== 'fly' && b.p.x < 3 && (L.mimes || []).every(m => flat(m.h.root.position, b.p) > 5)); if (b && (yield* A.until(g => unseen(g, 5), 12, { sneak: true }))) yield* stalk(A, b.p.x, b.p.z);
  yield* A.to(-2.6, -1.9); yield* A.hide(-1.6, -1.6, 6);                                                                                   // under a café table, and a good look at everybody
  yield* A.until(g => unseen(g), 14); yield* judge(A, 'menu');
  yield* A.until(g => unseen(g), 14, { sneak: true }); yield* A.to(1.95, -1.3); yield* A.list(seeOff(L.life.marcel));
  yield* A.to(.45, -1.45); yield* judge(A, 'papers'); yield* toTheBus(A);
}
function* street2(A) { yield* A.to(-2.6, -1.2, { sprint: true }); yield* A.meow(1.2); yield* A.until(g => unseen(g), 12, { sneak: true }); yield* A.to(1.95, -1.3); yield* A.list(seeOff(A.L.life.marcel)); yield* A.to(.45, -1.45); yield* toTheBus(A); }

// ---------- the office window, half past one ----------
function* office1(A) {
  const L = A.L, bird = () => (L.life.pigeons || L.life.flock)?.birds?.filter(b => !['fly', 'perch'].includes(b.state)).sort((a, b) => flat(a.p, A.p) - flat(b.p, A.p))[0];
  yield* A.wait(.5); yield* judge(A, 'bstop'); let b = bird(); if (b) yield* stalk(A, b.p.x, b.p.z);
  yield* A.to(-3, -2.0, { speed: .85 }); A.shot('post', 8); yield* A.to(3.5, -3.6, { speed: .85 }); yield* judge(A, 'bike'); yield* A.pose('question', 2);
  yield* A.to(12, -2.4, { speed: .9 }); A.shot('post', 7); yield* A.to(16.6, -1.2, { speed: .85 }); yield* A.look([8, 5, -14], 4, 'sit');
  yield* A.to(8, -2.6, { sprint: true }); b = bird(); if (b && flat(b.p, A.p) < 9) yield* stalk(A, b.p.x, b.p.z);
  yield* A.to(1.3, -1.25); yield* A.look([1.4, 1.2, 1], 2, 'tilt'); yield* A.jump(1.35, .45, -.7); yield* A.jump(1.4, .62, -.13); yield* A.wait(.4); yield { act: true }; yield* A.wait(40);
}

// ---------- the last Métro ----------
function* metro1(A) {
  yield* A.list(A.L.autopilot.slice(0, 14));
  if (!A.near(8)) yield* judge(A, 'crisps'); yield* A.hide(1.4, -.55, 6);                                                     // under the seats, while the trains go through
  yield* A.until(g => unseen(g, 6), 25, { sneak: true }); yield* A.to(8.6, -1.2, { speed: 1.3 }); yield* A.hide(9.6, -.55, 5); yield* A.to(14.2, -1.5); A.shot('post', 7); yield* A.look([24, 1.4, -4.5], 5, 'sit');    // down the tunnel
  yield* A.until(g => unseen(g, 5), 25, { sneak: true }); yield* A.to(9.6, -.6, { speed: 1.2 }); yield* A.under(3); yield* A.until(g => unseen(g, 7), 40, { sneak: true }); yield* A.to(2.6, -.9, { speed: 1.4, brave: true }); yield* A.hide(1.4, -.55, 2, { brave: true }); yield* A.list(A.L.autopilot.slice(15));
}

// ---------- the bakery, before dawn ----------
function* bread1(A) {
  yield* A.wait(.4); yield* A.to(-7.6, -1.6, { speed: .85 }); A.shot('post', 6); yield* A.look([-1, 1.4, .4], 4, 'sit'); yield* A.list(A.L.autopilotRetry.slice(0, 7));
  yield* A.list(A.L.autopilotRetry.slice(7));
}

// ---------- the Gare du Nord, at first light ----------
function* trolley(A) { // on to the luggage while the porter is seeing to it, and past the gate underneath the cases
  const R = A.L.ride, at = () => A.p.y < .2 && flat(A.p, R.spot.pos) < 1.22;
  for (let i = 0; i < 4 && !R.on; i++) {
    if (!R.rest) { yield* A.hide(-3.6, 6.9, 2); yield* A.until(() => R.rest, 90, { sneak: true }); }
    yield* A.to(-5.4, 5.2, { brave: true, r: .4, on: true }); yield* A.to(-6.3, 4.5, { sneak: true, brave: true }); if (at() && R.rest) yield* A.act(1, .3);
  }
  yield* A.list(A.L.autopilot.slice(6, 9));
}
// Something to do until the time comes.
function* meanwhile(A, ready, ...acts) { for (const a of acts) { if (ready()) return; yield* a(); } }
function* gare1(A) {
  yield* A.wait(.4); A.shot('high', 6); yield* A.to(1.6, 8.2, { speed: .85 }); yield* A.look([0, 6, -4], 4, 'sit'); yield* A.to(5.6, 6.2, { sneak: true }); yield* A.hide(5.6, 5.5, 5);
  yield* A.to(-1.0, 7.4, { sneak: true });
  const R = A.L.ride, back = () => R.rest;
  yield* meanwhile(A, back, () => judge(A, 'board'), () => A.hide(-3.6, 6.9, 6), () => judge(A, 'butty'), () => A.hide(-6.2, .9, 7), () => A.to(1.8, 8.2, { speed: .85 }), () => A.pose('stretch', 2), () => A.look([0, 7, -20], 5, 'sit'), () => A.hide(-3.6, 6.9, 12), () => A.pose('groom', 6)); yield* trolley(A);
  yield* A.to(-1.6, -14.5); A.shot('post', 8); yield* A.to(-1.7, -21, { speed: .9 }); yield* A.to(.6, -27.4, { speed: .9 }); A.shot('post', 7); yield* A.look([0, 3, -60], 5, 'sit');          // to the very end of the platform
  yield* A.to(.9, -20, { sprint: true }); yield* A.list(A.L.autopilot.slice(9));
}

// ---------- the river, at sunrise ----------
function* quai1(A) {
  const L = A.L; yield* A.list(L.autopilot.slice(0, 6)); yield* A.list(L.autopilot.slice(6, 18));
  yield* A.to(-6.2, 6.6); yield* judge(A, 'bouquin'); A.shot('post', 7);
  yield* A.to(.8, 7.0); yield* A.jump(.9, 1.34, 8.12); A.shot('round', 5); yield* A.pose('groom', 4); yield* A.jump(2.5, .92, 8.2); A.shot('flank', 8); yield* A.to(7.6, 8.2, { r: .3, speed: .7, brave: true }); A.shot('post', 7); yield* A.look([8, 1, 20], 6, 'sit'); yield* A.to(5, 8.2, { r: .3, brave: true }); yield* A.jump(4.8, 0, 7.2);   // along the parapet, over the water
  yield* A.list(L.autopilot.slice(18));
}

// ---------- the roofs, at eleven ----------
function* roofs1(A) {
  const G = A.g, L = A.L, S = L.autopilot, part = (a, b) => A.list(S.slice(a, b));
  yield* A.to(2.6, .4); yield* judge(A, 'pylon'); A.shot({ pos: [1.6, 1.25, 1.9], at: [-2.4, 2.3, -9], slide: [-.05, .02, -.06], lens: .8 }, 6); yield* A.to(.8, -.6); yield* A.pose('sit', 4);
  yield* part(0, 9); A.shot('low', 5); yield* part(9, 13); yield* A.look([-60, 30, -170], 5, 'sit');
  yield* part(13, 19); yield* part(19, 23); A.shot({ pos: [2.6, 2.7, -21.2], at: [-4, 2.4, -40], slide: [-.06, .02, -.05], lens: .85 }, 6); yield* A.wait(1); yield* part(23, S.length);
}
function* all(A) { yield* A.list(A.L.autopilot); }

// ---------- the list ----------
export const CHAPTERS = {
  flat: { level: 'home', plan: 'bus', title: 'The flat', time: '21:24', play: flat1, again: flat1, room: true },
  flatRage: { level: 'home', plan: 'bus', title: 'The flat', time: '21:24', play: flat2, again: flat2, room: true, intro: false },
  hall: { level: 'lobby', plan: 'bus', title: 'The hall', time: '22:06', play: hall1, again: hallOut },
  roofs: { level: 'toits', plan: 'toits', title: 'The rooftops', time: '23:00', play: roofs1, again: all, look: { scarf: 'wool:oat' } },
  street: { level: 'street', plan: 'bus', title: 'The street', time: 'Midnight', play: street1, again: street2 },
  streetRage: { level: 'street', plan: 'bus', title: 'The street', time: 'Midnight', play: street2, again: street2, intro: false },
  bus: { level: 'bus', plan: 'bus', title: 'The 38 bus', time: '00:26', play: all, again: all, camera: false },
  metro: { level: 'metro', plan: 'metro', title: 'The last Métro', time: '00:48', play: metro1, again: all },
  office: { level: 'office', plan: 'bus', title: 'The office', time: '01:38', play: office1, again: office1 },
  bread: { level: 'boulangerie', plan: 'boulangerie', title: 'The bakery', time: '05:12', play: bread1, again: function* (A) { yield* A.list(A.L.autopilotRetry); } },
  gare: { level: 'gare', plan: 'gare', title: 'Gare du Nord', time: '06:17', play: gare1, again: all },
  quai: { level: 'quai', plan: 'quai', title: 'The river', time: '06:51', play: quai1, again: all },
  sofa: { level: 'home', plan: 'bus', title: '', scene: 'homecoming' },
};

// taste: how the camera behaves (cam.js). gait: how fast he goes about. nerve: how close he lets trouble come. list: the chapters; shuffle: in any order.
export const STYLES = {
  tour: { name: 'All night', taste: 'steady', gait: .92, nerve: .5, list: ['flat', 'hall', 'roofs', 'street', 'bus', 'metro', 'office', 'bread', 'gare', 'quai', 'sofa'] },
  prowl: { name: 'On the prowl', taste: 'sly', gait: .8, nerve: .2, list: ['hall', 'metro', 'bread'], intro: false },
  menace: { name: 'A menace', taste: 'quick', gait: 1.1, nerve: .9, list: ['flatRage', 'streetRage', 'bus'], intro: false, look: { hat: 'cap:grey' } },
  moonlight: { name: 'By moonlight', taste: 'dreamy', gait: .78, nerve: .4, list: ['roofs', 'office', 'quai'], intro: false, look: { scarf: 'wool:oat' } },
};
