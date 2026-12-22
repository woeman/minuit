// Where the extra lines are heard. A line with x/z waits until Pépin is close.
// A line with `at` is spoken once that many seconds have passed in the level.
// Both kinds wait for a free subtitle slot, so they do not pile up.
// A person's line also waits until that person is on screen and nearby.

import * as THREE from 'three';
import { LINES } from './lines.js';

export const CHATTER = {
  home: [
    { key: 'pep01', x: 4.9, z: 5.6, r: 1.3 },
    { key: 'pep04', x: 0.7, z: 0.8, r: .8 },
    { key: 'pep05', x: 2.1, z: 1.2, r: .8 },
    { key: 'pep07', x: 5.15, z: 3.05, r: .8 },
    { key: 'pep10', x: 3.0, z: 0.75, r: .7 },
    { key: 'pep14', x: 1.8, z: 3.9, r: .8 },
    { key: 'pep15', x: 5.1, z: 1.05, r: .75 },
    { key: 'pep18', x: 2.5, z: 2.9, r: .9 },
    { key: 'pep02', x: 1.4, z: 6.9, r: .9 },
    { key: 'pep03', x: 1.8, z: 5.6, r: .9 },
    { key: 'pep08', x: 2.5, z: 7.15, r: .8 },
    { key: 'pep06', x: 6.5, z: 2.6, r: .8 },
    { key: 'pep13', x: 6.9, z: 3.15, r: .75 },
    { key: 'pep11', x: 9.7, z: 6.3, r: .9 },
    { key: 'pep16', x: 9.2, z: 7.15, r: .75 },
    { key: 'pep17', x: 7.9, z: 6.6, r: .7 },
    { key: 'pep09', x: 4.15, z: 7.0, r: .7 },
    { key: 'pep12', x: 6.15, z: 7.35, r: .7 },
    { key: 'pep19', x: 4.4, z: 7.35, r: .7 },
    { key: 'pep20', x: 5.2, z: 7.15, r: .8 },
  ],
  lobby: [
    { key: 'pep28', x: -1.0, z: 8.6, r: 1.1 },
    { key: 'pep21', x: 0.2, z: 10.1, r: .9 },
    { key: 'pep24', x: -0.7, z: 10.6, r: .9 },
    { key: 'pep25', x: 1.7, z: 8.0, r: .8 },
    { key: 'pep22', x: -2.3, z: 4.3, r: .8 },
    { key: 'pep26', x: -1.9, z: 3.3, r: .8 },
    { key: 'pep27', x: 1.2, z: 4.6, r: .85 },
    { key: 'pep23', x: -0.2, z: 5.2, r: 1.0 },
    { key: 'pep30', x: -0.4, z: 2.4, r: 1.0 },
    { key: 'pep29', x: -0.4, z: 1.0, r: .9 },
    { key: 'ppl16', at: 11 },
    { key: 'ppl13', at: 14 },
    { key: 'ppl15', at: 18 },
    { key: 'ppl14', at: 21 },
    { key: 'ppl17', at: 23 },
    { key: 'ppl18', at: 32 },
    { key: 'ppl21', at: 34 },
    { key: 'ppl19', at: 37 },
    { key: 'ppl20', at: 38 },
    { key: 'ppl22', at: 39 },
    { key: 'ppl56', at: 42 },
    { key: 'ppl07', at: 7 },
    { key: 'ppl10', at: 12 },
    { key: 'ppl12', at: 18 },
    { key: 'ppl08', at: 24 },
    { key: 'ppl11', at: 28 },
    { key: 'ppl09', at: 34 },
    { key: 'ppl55', at: 40 },
    { key: 'ear11', at: 9, x: -1.0, z: 9.0, r: 1.8 },
    { key: 'ear12', at: 16, x: -1.0, z: 9.0, r: 1.8 },
    { key: 'ear26', at: 22, x: -0.4, z: 2.2, r: 1.8 },
  ],
  street: [
    { key: 'pep31', x: -4.5, z: -0.6, r: 1.2 },
    { key: 'pep40', x: -3.2, z: -1.4, r: 1.1 },
    { key: 'pep34', x: -6.5, z: -2.5, r: .9 },
    { key: 'pep35', x: -8.0, z: -2.5, r: .9 },
    { key: 'pep36', x: -1.6, z: -1.3, r: .9 },
    { key: 'pep32', x: 2.6, z: -1.2, r: .9 },
    { key: 'pep33', x: 6.3, z: -1.5, r: .9 },
    { key: 'pep38', x: 1.0, z: -3.2, r: .8 },
    { key: 'pep39', x: 4.0, z: -3.6, r: .8 },
    { key: 'pep37', x: 9.2, z: -2.9, r: .9 },
    { key: 'ear01', x: -4.6, z: -0.3, r: 1.5 },
    { key: 'ear02', x: -4.3, z: -0.8, r: 1.5 },
    { key: 'ear27', x: -5.0, z: -0.5, r: 1.5 },
    { key: 'ppl23', at: 5 },
    { key: 'ppl24', at: 8 },
    { key: 'ppl27', at: 11 },
    { key: 'ppl25', at: 14 },
    { key: 'ppl28', at: 6.5 },
    { key: 'ppl29', at: 9.5 },
    { key: 'ppl31', at: 12.5 },
    { key: 'ppl30', at: 16 },
    { key: 'ppl32', at: 18 },
    { key: 'ear03', at: 4 },
    { key: 'ear04', at: 7 },
    { key: 'ear24', at: 10 },
    { key: 'ear30', at: 13, x: -1.4, z: -1.2, r: 1.6 },
    { key: 'ear05', at: 7.5 },
    { key: 'ear06', at: 11.5 },
    { key: 'ear28', at: 15 },
    { key: 'ear07', at: 9, x: 0.2, z: -3.4, r: 1.7 },
    { key: 'ear08', at: 17, x: 0.2, z: -3.4, r: 1.7 },
    { key: 'ear09', at: 5.5, x: 7.4, z: -2.0, r: 1.7 },
    { key: 'ear10', at: 12, x: 7.4, z: -2.0, r: 1.7 },
    { key: 'ear25', at: 19, x: 7.4, z: -2.0, r: 1.7 },
    { key: 'ear13', at: 8.5, x: -7.6, z: -2.8, r: 1.6 },
    { key: 'ear14', at: 14.5, x: -7.6, z: -2.8, r: 1.6 },
    { key: 'ear15', at: 6, x: 1.2, z: -3.6, r: 1.6 },
    { key: 'ear16', at: 16.5, x: 1.2, z: -3.6, r: 1.6 },
    { key: 'ear29', at: 20, x: 1.2, z: -3.6, r: 1.6 },
    { key: 'ear17', at: 10.5, x: 5.6, z: -0.8, r: 1.6 },
    { key: 'ear18', at: 18.5, x: 5.6, z: -0.8, r: 1.6 },
    { key: 'ear19', at: 13.5, x: 6.8, z: -1.5, r: 1.6 },
    { key: 'ear20', at: 15.5, x: 8.8, z: -2.6, r: 1.6 },
    { key: 'ear21', at: 21, x: 8.8, z: -2.6, r: 1.6 },
  ],
  bus: [
    { key: 'pep41', at: 1.2 },
    { key: 'pep45', at: 3.2 },
    { key: 'pep47', at: 5.0 },
    { key: 'ppl41', at: 2.0 },
    { key: 'ppl42', at: 3.6 },
    { key: 'ppl33', at: 5.4 },
    { key: 'ppl34', at: 7.2 },
    { key: 'ppl40', at: 8.4 },
    { key: 'pep43', at: 10.2 },
    { key: 'ppl35', at: 11.0 },
    { key: 'ppl38', at: 12.0 },
    { key: 'ear22', at: 13.0, x: -.75, z: .25, r: 1.7 },
    { key: 'pep42', at: 13.4 },
    { key: 'pep44', at: 13.8 },
    { key: 'ppl36', at: 14.2 },
    { key: 'ppl60', at: 15.0 },
    { key: 'ppl43', at: 15.8 },
    { key: 'ppl45', at: 16.6 },
    { key: 'ppl51', at: 17.2 },
    { key: 'pep46', at: 17.8 },
    { key: 'ppl44', at: 18.4 },
    { key: 'ppl52', at: 19.0 },
    { key: 'ppl37', at: 19.6 },
    { key: 'ppl39', at: 20.2 },
    { key: 'ear23', at: 20.8, x: -.75, z: .25, r: 1.7 },
    { key: 'ppl26', at: 21.2 },
    { key: 'ppl57', at: 21.6 },
    { key: 'pep48', at: 22.4 },
  ],
  office: [
    { key: 'pep54', x: -8.2, z: -3.5, r: 1.2 },
    { key: 'pep59', x: -5.5, z: -2.6, r: 1.2 },
    { key: 'pep58', x: -3.2, z: -2.2, r: 1.1 },
    { key: 'pep49', x: 1.4, z: -1.15, r: .9 },
    { key: 'pep50', x: 1.3, z: -0.7, r: .8 },
    { key: 'pep51', x: 0.4, z: -1.3, r: .8 },
    { key: 'pep52', x: 6.1, z: -0.8, r: .9 },
    { key: 'pep53', x: 1.5, z: -1.6, r: 1.3 },
    { key: 'pep56', x: -1.5, z: -2.4, r: 1.1 },
    { key: 'pep55', x: 1.4, z: -0.4, r: .7 },
    { key: 'pep57', x: 2.2, z: -1.0, r: 1.0 },
    { key: 'pep60', x: -7.0, z: -3.2, r: 1.2 },
    { key: 'ppl46', at: 4 },
    { key: 'ppl53', at: 6 },
    { key: 'ppl47', at: 8 },
    { key: 'ppl49', at: 10 },
    { key: 'ppl48', at: 12 },
    { key: 'ppl50', at: 14 },
    { key: 'ppl54', at: 16 },
    { key: 'ppl59', at: 18 },
  ],
};

const CLASH = { ear07: 'ear19', ear19: 'ear07', ppl14: 'ear25', ear25: 'ppl14' };
const MODELED = new Set(['owner', 'concierge', 'resident', 'postman', 'commuter', 'student', 'waiter', 'kiosk', 'driver', 'mother', 'child', 'colleague']);
const _pos = new THREE.Vector3();
const _eye = new THREE.Vector3();

function clashes(game, key) {
  const other = CLASH[key];
  return !!(other && (game.heardLines.has(other) || game.pendingLines.has(other)));
}

function onScreen(game, x, y, z) {
  const cam = game.camera;
  if (!cam) return false;
  cam.updateMatrixWorld(true);
  _eye.set(x, y, z).project(cam);
  return _eye.z > -1 && _eye.z < 1 && Math.abs(_eye.x) <= 1.05 && Math.abs(_eye.y) <= 1.12;
}

function folkOf(level) {
  const list = [];
  for (const h of level.folk || []) list.push(h);
  for (const h of level.humans || []) if (!list.includes(h)) list.push(h);
  if (level.owner && !list.includes(level.owner)) list.push(level.owner);
  return list;
}

// True when this line fits the moment: the clash partner has not been used,
// Terminus is not spoken on the ride, and a modeled speaker is visible, nearby and on screen.
export function canHear(game, key) {
  const line = LINES[key];
  if (!line || clashes(game, key)) return false;
  const L = game.level;
  if (key === 'ppl58' && (L?.id === 'bus' || L?.flags?.ride)) return false;
  const who = line.who;
  if (who === 'pepin' || who === 'voice' || !MODELED.has(who)) return true;
  if (!L || !game.player) return false;
  const person = folkOf(L).find(h => (h.role === who || (who === 'owner' && h === L.owner)) && h.root?.visible && h.active !== false);
  if (!person) return false;
  person.root.getWorldPosition(_pos);
  const P = game.player.pos;
  if (Math.hypot(P.x - _pos.x, P.z - _pos.z) > 5.5) return false;
  const s = person.look?.height || 1;
  return onScreen(game, _pos.x, _pos.y + 1.62 * s - (person.crouch || 0) * .5, _pos.z);
}

function placeFits(game, c) {
  if (c.x == null) return true;
  const P = game.player.pos;
  if (Math.hypot(P.x - c.x, P.z - c.z) >= (c.r || 1)) return false;
  const who = LINES[c.key]?.who;
  if (who && who !== 'pepin' && who !== 'voice' && !MODELED.has(who)) return onScreen(game, c.x, .9, c.z);
  return true;
}

function pickLevelLines(game, list) {
  const pool = list.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const picked = [];
  const held = new Set();
  for (const c of pool) {
    if (picked.length >= 5) break;
    if (clashes(game, c.key) || held.has(c.key)) continue;
    picked.push(c);
    if (CLASH[c.key]) held.add(CLASH[c.key]);
  }
  return picked;
}

export function tickChatter(game) {
  const L = game.level;
  if (!L || game.mode === 'caught' || game.mode === 'title' || game.mode === 'end' || game.mode === 'mirror') return;
  if (L.flags?.talkOff) return;
  const list = CHATTER[L.id];
  if (!list) return;
  L.talkT = (L.talkT || 0) + (game._chatterDt || 0);
  if (!L.extraLines) L.extraLines = pickLevelLines(game, list);
  // Story lines already on screen or waiting go first.
  if (game.lineT > 0 || game.lineQ.length) return;
  if ((game.extraSaid?.[L.id] || 0) >= 1) return;
  if (L.lastExtra != null && L.talkT - L.lastExtra < 9) return;
  for (const c of L.extraLines) {
    if (game.heardLines.has(c.key) || game.pendingLines.has(c.key)) continue;
    if (c.needFree && !L.flags?.free) continue;
    const timed = c.at == null || L.talkT >= c.at;
    if (!timed || !placeFits(game, c) || !canHear(game, c.key)) continue;
    game.say(c.key);
    game.extraSaid = game.extraSaid || {};
    game.extraSaid[L.id] = (game.extraSaid[L.id] || 0) + 1;
    L.lastExtra = L.talkT;
    return;
  }
}

// A person on a path may offer one of this level's chosen extras, within the same budget.
export function sayExtra(game, key) {
  const L = game.level;
  if (!L || !canHear(game, key)) return;
  const list = CHATTER[L.id];
  if (!list) return;
  if (!L.extraLines) L.extraLines = pickLevelLines(game, list);
  if (!L.extraLines.some(c => c.key === key)) return;
  if ((game.extraSaid?.[L.id] || 0) >= 1) return;
  if (L.lastExtra != null && (L.talkT || 0) - L.lastExtra < 9) return;
  if (game.lineT > 0 || game.lineQ.length) return;
  game.say(key);
  game.extraSaid = game.extraSaid || {};
  game.extraSaid[L.id] = (game.extraSaid[L.id] || 0) + 1;
  L.lastExtra = L.talkT || 0;
}
