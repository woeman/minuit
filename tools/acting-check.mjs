// Checks the acting without a browser: every French line somebody says is acted out with faces, moves and hands that exist, every move
// starts and ends at rest, everyone has manners, lips move for every line, and none of it changes what people can see.
// Run: node tools/acting-check.mjs   (after tools/sync.sh, from /tmp/mt)
import * as THREE from 'three';
import { LINES } from '../js/lines.js';
import { MOODS, MOVES, HANDS, MANNERS, ACTED, acting, lips, at } from '../js/acting.js';
import { Human, PEOPLE, speak } from '../js/human.js';

let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const PARTS = new Set(['nod', 'turn', 'tilt', 'clav', 'lean', 'twist', 'swell', 'gx', 'gy', 'blink', 'squint', 'wide', 'browUpL', 'browUpR', 'browIn', 'browDown', 'smile', 'frown', 'open', 'pout', 'ee', 'press', 'puff', 'sneer']);
const REST = ['secs', 'hands', 'from', 'to', 'h', 'mix', 'shake'];
for (const [n, m] of Object.entries(MOODS)) check(Object.keys(m).every(k => PARTS.has(k)), `mood ${n}`);
for (const [n, m] of Object.entries(MOVES)) {
  const curves = Object.keys(m).filter(k => !['secs', 'hands', 'from', 'to', 'mix', 'shake', 'lag'].includes(k));
  const known = curves.every(k => PARTS.has(k) || REST.includes(k)), hands = !m.hands || ['one', 'both'].includes(m.hands) && HANDS[m.from] && (!m.to || HANDS[m.to]) && m.h;
  const ends = curves.every(k => m[k].length % 2 === 0 && Math.abs(at(m[k], m.secs)) < 1e-6 && m[k].filter((_, i) => i % 2 === 0).every((t, i, a) => t <= m.secs && (!i || t > a[i - 1])));
  check(known && hands && ends && (!m.lag || m.h.at(-2) + m.lag <= m.secs) && (!m.shake || at(m.shake[0], m.secs) === 0), `move ${n}`);
}
const spoken = Object.entries(LINES).filter(([k, l]) => l.fr && PEOPLE[l.who]);
for (const [k, l] of spoken) {
  const a = acting(l), S = lips(l.fr);
  if (!MOODS[a.face] || !a.moves.every(([n, t]) => MOVES[n] && t >= 0 && t < 1) || !S.beats.length || !S.out.some(x => x[1] + x[2] > .5) || S.out.some((x, i) => i && x[0] < S.out[i - 1][0])) check(false, `line ${k}`);
}
check(true, `${spoken.length} French lines looked at`);
const plain = spoken.filter(([k]) => !ACTED[k] && !/^caught/.test(k)).map(([k]) => k); check(!plain.length, `lines acted by hand, not guessed (${plain.join(', ') || 'all'})`);
check(Object.keys(ACTED).every(k => LINES[k]?.fr), 'no acting for lines that are gone');
for (const id in PEOPLE) check(MANNERS[id] && MOODS[MANNERS[id].face] && MANNERS[id].habits.every(h => MOVES[h]), `${id} has manners`);
// the same eyes, whatever they are doing with their face
const world = { lineClear: () => true }, cat = { pos: new THREE.Vector3(.8, 0, 3), hidden: false, sneaking: false, speed: 1 };
const calm = new Human(PEOPLE.concierge), busy = new Human(PEOPLE.concierge); busy.play('crane'); busy.play('gasp'); speak('concierge', 3, LINES.read);
let same = true; for (let i = 0; i < 60; i++) { calm.update(1 / 30); busy.update(1 / 30); same &&= calm.sees(cat, world) === busy.sees(cat, world); }
check(same, 'acting changes nobody’s eyesight');
process.exit(bad ? 1 : 0);
