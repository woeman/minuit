// Pépin is half a metre of cat, not a dot. World.blocked keeps the middle of him out of things; this keeps the rest of
// him out: his head, his front paws and his back end each push back on whatever they touch. If there is room he gives
// ground, and if there isn't (on a narrow shelf, in a corner) he turns until he fits, as a cat does.
import { STEP } from './world.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// The parts that can touch something. z: how far in front of his middle; r: how thick; lo, hi: from how high to how high.
export function parts(q) {
  if (Math.abs(q.roll) > .5) return [];                                       // lying down: he fits himself in
  const down = Math.min(0, q.headY - .29);                                    // creeping, his whole front is lower
  return [
    { z: q.headZ + .022, r: .055, lo: Math.max(STEP, q.headY - .05), hi: q.headY + .07 },
    { z: Math.max(q.fl[2], q.fr[2]) + .012, r: .068, lo: STEP, hi: Math.max(.12, q.shY + .05 + down * .3) },
    { z: q.hipZ - .03, r: .07, lo: STEP, hi: q.hipY + .05 },
  ];
}

// The push that gets a circle out of a box, or null. mx, mz: the middle of him, which is known to be outside.
function out(x, z, r, b, mx, mz) {
  const cx = clamp(x, b.min[0], b.max[0]), cz = clamp(z, b.min[2], b.max[2]), dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
  if (d >= r) return null;
  if (d > 1e-5) return [dx / d * (r - d), dz / d * (r - d), r - d];
  // right inside: back out through the side he came in by
  let best = null; const side = (k, vx, vz, ok) => { if ((!best || k < best[2]) && ok) best = [vx * k, vz * k, k]; };
  side(x - b.min[0] + r, -1, 0, mx <= b.min[0]); side(b.max[0] - x + r, 1, 0, mx >= b.max[0]);
  side(z - b.min[2] + r, 0, -1, mz <= b.min[2]); side(b.max[2] - z + r, 0, 1, mz >= b.max[2]);
  return best;
}

// The part of him that is furthest into something, and the push that would free it.
function worst(P, world, list, yaw = P.yaw, x = P.pos.x, z = P.pos.z) {
  const y = P.pos.y, fx = Math.sin(yaw), fz = Math.cos(yaw); let bad = null;
  for (const b of world.boxes) {
    if (!b.on || b.max[1] <= y + STEP || b.min[0] > x + .4 || b.max[0] < x - .4 || b.min[2] > z + .4 || b.max[2] < z - .4) continue;
    for (const a of list) {
      if (b.max[1] <= y + a.lo || b.min[1] >= y + a.hi) continue;
      const v = out(x + fx * a.z, z + fz * a.z, a.r, b, x, z);
      if (v && (!bad || v[2] > bad[2])) bad = [...v, a.z];
    }
  }
  // people's legs: they push him, and he can always get away
  for (const o of P.others || []) for (const a of [{ z: 0, r: .08 }, ...list]) {
    const dx = x + fx * a.z - o.x, dz = z + fz * a.z - o.z, d = Math.hypot(dx, dz), k = o.r + a.r - d;
    if (k > 0 && (!bad || k > bad[2])) bad = d > 1e-4 ? [dx / d * k, dz / d * k, k, a.z] : [k, 0, k, a.z];
  }
  return bad;
}

// How far any part of him is into something, in metres.
export const depth = (P, world, q = P.cat.pose) => worst(P, world, parts(q))?.[2] || 0;
// Would he fit here, facing this way?
export const fits = (world, x, y, z, yaw, q) => !worst({ pos: { x, y, z }, yaw }, world, parts(q));

// Called every frame once he has moved and turned. was: where he stood before that, { x, z, yaw }. give: how fast he may be
// eased out of something that was there already, in m/s. stand: he mustn't be pushed off what he is standing on.
// want: the way he is being asked to go, { x, z } in metres this frame, or null.
export function settle(P, world, dt, was, { give = .9, stand = true, want = null } = {}) {
  const list = parts(P.arc?.pose || P.cat.pose), p = P.pos; if (!list.length || !worst(P, world, list)) { P.swing = 0; return; }
  const most = Math.hypot(p.x - was.x, p.z - was.z) + Math.abs(P.yaw - was.yaw) * .27 + give * dt, start = worst({ pos: { x: was.x, y: p.y, z: was.z }, yaw: was.yaw, others: P.others }, world, list)?.[2] || 0;
  if (ease(P, world, list, most, dt * 7, stand) <= Math.max(TOUCH, start)) return;
  // that would put him into something. He can't turn in here: he backs out the way he is asked to go, or he stays put
  const at = (x, z, yaw) => { p.x = x; p.z = z; P.yaw = yaw; };
  at(was.x, was.z, was.yaw);
  if (want) {
    const fx = Math.sin(was.yaw), fz = Math.cos(was.yaw), s = Math.hypot(want.x, want.z), ways = [[want.x, want.z]];
    if (want.x * fx + want.z * fz < s * .4) ways.push([-fx * s, -fz * s]);    // or straight back, the way he came in
    for (const [x, z] of ways) { P.slide(x, z, world); if ((x || z) && Math.hypot(p.x - was.x, p.z - was.z) > s * .3 && ease(P, world, list, most, 0, stand) <= Math.max(TOUCH, start)) return; at(was.x, was.z, was.yaw); }
  }
  ease(P, world, list, give * dt, dt * 7, stand);
}
const TOUCH = .012;   // fur

// Pushes and turns him out of whatever he is in, as far as he is allowed; says how deep he still is.
function ease(P, world, list, left, spin, stand) {
  const p = P.pos, level = stand ? world.groundAt(p.x, p.z, p.y) : 0;
  const go = (dx, dz) => {
    if (!dx && !dz || world.blocked(p.x + dx, p.z + dz, p.y, undefined, undefined, p.x, p.z)) return false;
    if (stand && world.groundAt(p.x + dx, p.z + dz, p.y) < level - STEP) return false;
    p.x += dx; p.z += dz; return true;
  };
  for (let i = 0; i < 6; i++) {
    const v = worst(P, world, list); if (!v || v[2] < 5e-4) return 0;
    const k = Math.min(1, left / v[2]), dx = v[0] * k, dz = v[1] * k, x = p.x, z = p.z;
    if (left > 1e-4 && (go(dx, dz) || (Math.abs(dx) > 1e-4 && go(dx, 0)) || (Math.abs(dz) > 1e-4 && go(0, dz)))) {
      if ((worst(P, world, list)?.[2] || 0) < v[2] - 1e-5) { left -= v[2] * k; continue; }
      p.x = x; p.z = z;                                                       // squeezed from both sides
    }
    if (left <= 1e-4) {                                                       // there is room, he only needs longer to get there
      const e = Math.min(1, .01 / v[2]), free = go(v[0] * e, v[1] * e) || go(v[0] * e, 0) || go(0, v[1] * e), w = free && (worst(P, world, list)?.[2] || 0) < v[2] - 1e-5;
      p.x = x; p.z = z; if (w) return v[2];
    }
    if (spin < 1e-4 || Math.abs(v[3]) < .02) return v[2];
    // no room to step back: round he goes, whichever way frees him, and he keeps going that way
    const lever = (v[0] * Math.cos(P.yaw) - v[1] * Math.sin(P.yaw)) * Math.sign(v[3]);
    if (!P.swing) P.swing = Math.abs(lever) > .002 ? Math.sign(lever) : clear(P, world, list);
    const s = Math.min(spin, Math.max(.02, v[2] / Math.abs(v[3]))); P.yaw += P.swing * s; spin -= s;
  }
  return worst(P, world, list)?.[2] || 0;
}
// Head on: which way round is the shorter way to somewhere he fits?
function clear(P, world, list) {
  for (let a = .15; a < 3; a += .15) for (const s of [1, -1]) if (!worst(P, world, list, P.yaw + a * s)) return s;
  return 1;
}

// How much room there is behind him for his tail, up to its full length.
export function behind(P, world) {
  const { pos: p, yaw } = P, q = P.cat.pose, fx = Math.sin(yaw), fz = Math.cos(yaw), from = q.hipZ - .045, y = p.y + q.hipY;
  for (let d = .03; d < .31; d += .04) {
    const x = p.x + fx * (from - d), z = p.z + fz * (from - d);
    for (const b of world.boxes) if (b.on && x > b.min[0] - .02 && x < b.max[0] + .02 && z > b.min[2] - .02 && z < b.max[2] + .02 && b.max[1] > y - .02 && b.min[1] < y + .12) return d - .03;
  }
  return .31;
}
