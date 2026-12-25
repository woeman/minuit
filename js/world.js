// Movement and collision on the floor plan. Everything solid is an axis-aligned box.
// A box lower than Pépin's reach is something he can jump onto; its top is a floor.
import * as THREE from 'three';

export const STEP = .07;      // what he can just walk up
export const REACH = 1.0;     // how high he can jump up
export const LEAP = 1.5;      // how far he can jump across
export const RAD = .1;        // his body radius for collisions

const SOLID = new Set(['wall', 'glass', 'frontdoor', 'door', 'facade']);

export class World {
  constructor() {
    this.boxes = [];     // { min:[x,y,z], max:[x,y,z], tag, on }
    this.hides = [];     // boxes he can hide in (not solid)
    this.zones = [];     // named areas { min, max, id }
    this.spots = [];     // things to interact with { pos, r, id, label, fn, when }
    this.floorY = 0;
  }

  add(min, max, tag) { const b = { min, max, tag, on: true }; this.boxes.push(b); return b; }
  addHide(min, max, tag) { const b = { min, max, tag }; this.hides.push(b); return b; }

  // Add an item's boxes, given in its own space, rotated and moved into place.
  addLocal(list, pos, rotDeg, kind = 'col', tag) {
    const out = [], skew = Math.abs(rotDeg / 90 - Math.round(rotDeg / 90)) * 90;
    if (kind === 'col' && skew > 8 && skew < 82) { // set down at an angle: cut into strips that follow it
      const a = rotDeg * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), N = 5;
      for (const [p, q] of list) {
        const P = [[p[0], p[2]], [q[0], p[2]], [q[0], q[2]], [p[0], q[2]]].map(([x, z]) => [x * c + z * s + pos.x, z * c - x * s + pos.z]), xs = P.map(v => v[0]), x0 = Math.min(...xs), w = (Math.max(...xs) - x0) / N;
        for (let i = 0; i < N; i++) {
          const x = x0 + w * (i + .5); let lo = Infinity, hi = -Infinity;
          P.forEach((u, k) => { const v = P[(k + 1) % 4], t = (x - u[0]) / (v[0] - u[0]); if (t >= 0 && t <= 1) { const z = u[1] + (v[1] - u[1]) * t; lo = Math.min(lo, z); hi = Math.max(hi, z); } });
          if (hi > lo) out.push(this.add([x - w / 2, p[1] + (pos.y || 0), lo], [x + w / 2, q[1] + (pos.y || 0), hi], tag));
        }
      }
      return out;
    }
    const r = ((Math.round(rotDeg / 90) % 4) + 4) % 4;
    for (const [a, b] of list) {
      const pts = [[a[0], a[2]], [b[0], b[2]]].map(([x, z]) => {
        for (let i = 0; i < r; i++) [x, z] = [z, -x];
        return [x + pos.x, z + pos.z];
      });
      const min = [Math.min(pts[0][0], pts[1][0]), a[1] + (pos.y || 0), Math.min(pts[0][1], pts[1][1])];
      const max = [Math.max(pts[0][0], pts[1][0]), b[1] + (pos.y || 0), Math.max(pts[0][1], pts[1][1])];
      out.push(kind === 'hide' ? this.addHide(min, max, tag) : this.add(min, max, tag));
    }
    return out;
  }

  // Highest floor under (x, z) that is no higher than y + STEP.
  groundAt(x, z, y, r = 0) {
    let g = this.floorY;
    for (const b of this.boxes) {
      if (!b.on) continue;
      if (x < b.min[0] - r || x > b.max[0] + r || z < b.min[2] - r || z > b.max[2] + r) continue;
      if (b.max[1] <= y + STEP + 1e-4 && b.max[1] > g) g = b.max[1];
    }
    return g;
  }

  // Is a circle of radius r at (x, z) at height y blocked by something taller than a step?
  // Given where he is now (x0, z0), a box he is already touching only counts if the step takes him further into it,
  // so he can always walk away from something he has landed against.
  blocked(x, z, y, r = RAD, h = .3, x0, z0) {
    for (const b of this.boxes) {
      if (!b.on) continue;
      if (b.max[1] <= y + STEP || b.min[1] >= y + h) continue;
      const cx = Math.max(b.min[0], Math.min(x, b.max[0])), cz = Math.max(b.min[2], Math.min(z, b.max[2]));
      const d = (cx - x) ** 2 + (cz - z) ** 2;
      if (d >= r * r) continue;
      if (x0 != null) {
        const ax = Math.max(b.min[0], Math.min(x0, b.max[0])), az = Math.max(b.min[2], Math.min(z0, b.max[2]));
        const was = (ax - x0) ** 2 + (az - z0) ** 2; if (was < r * r && d >= was - 1e-9) continue;
      }
      return b;
    }
    return null;
  }

  // Where would a jump in direction (dx, dz) land? Looks for a surface higher than his feet, within reach.
  jumpTarget(p, dx, dz) {
    let best = null;
    const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
    for (const b of this.boxes) {
      if (!b.on) continue;
      const top = b.max[1];
      if (top <= p.y + STEP || top > p.y + REACH) continue;
      // he can't go up through something he is standing under
      if (p.x > b.min[0] && p.x < b.max[0] && p.z > b.min[2] && p.z < b.max[2]) continue;
      // the top must be wide enough to stand on
      if (b.max[0] - b.min[0] < .14 || b.max[2] - b.min[2] < .14) continue;
      if (b.tag === 'umbrellaStand') continue;       // it is full of umbrellas
      if (b.tag === 'wall' && top > 1.5) continue;   // the top of a wall is no place for a cat
      // nearest point of the top, a little inside the edge
      const m = .1;
      const tx = Math.max(b.min[0] + Math.min(m, (b.max[0] - b.min[0]) / 2), Math.min(p.x + dx * .35, b.max[0] - Math.min(m, (b.max[0] - b.min[0]) / 2)));
      const tz = Math.max(b.min[2] + Math.min(m, (b.max[2] - b.min[2]) / 2), Math.min(p.z + dz * .35, b.max[2] - Math.min(m, (b.max[2] - b.min[2]) / 2)));
      const vx = tx - p.x, vz = tz - p.z, d = Math.hypot(vx, vz);
      if (d > LEAP || d < .05) continue;
      const facing = (vx * dx + vz * dz) / d;
      if (facing < .55) continue;
      // nothing taller in the way at the landing spot
      if (this.blocked(tx, tz, top, .08, .25)) continue;
      if (this.walled(p, { x: tx, y: top, z: tz }, b)) continue;
      // short of whatever is behind it, if there is room, so that he doesn't arrive with his nose in the wall
      const [lx, lz] = this.shy(p, tx, top, tz, b);
      const score = d - facing * .6 + (top - p.y) * .2;
      if (!best || score < best.score) best = { x: lx, y: top, z: lz, score, box: b };
    }
    return best;
  }

  // A landing place on b, moved back towards p until his head and shoulders are clear.
  shy(p, x, y, z, b) {
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d, m = .07;
    const clear = (x, z) => !this.blocked(x + ux * .18, z + uz * .18, y, .065, .3);
    for (let k = 0; k < .2 && k < d - .1; k += .02) {
      const q = [x - ux * k, z - uz * k]; if (q[0] < b.min[0] + m || q[0] > b.max[0] - m || q[1] < b.min[2] + m || q[1] > b.max[2] - m) break;
      if (clear(...q)) return q;
    }
    return [x, z];
  }

  // Is there a wall, a shut door or a window between two places he might jump between?
  walled(a, b, ignore) {
    const from = new THREE.Vector3(a.x, a.y + .2, a.z), d = new THREE.Vector3(b.x, b.y + .15, b.z).sub(from);
    return this.boxes.some(x => x.on && x !== ignore && SOLID.has(x.tag) && segBox(from, d, x.min, x.max));
  }

  // Is this point inside something? tall: only count things that reach at least this high, and leave out thin poles.
  inside(p, tall = -1e9) {
    for (const b of this.boxes) {
      if (!b.on || b.clear || b.max[1] < tall || tall > -1e9 && b.max[0] - b.min[0] < .5 && b.max[2] - b.min[2] < .5) continue;
      if (p.x > b.min[0] - .04 && p.x < b.max[0] + .04 && p.z > b.min[2] - .04 && p.z < b.max[2] + .04 && p.y > b.min[1] - .04 && p.y < b.max[1] + .04) return b;
    }
    return null;
  }

  // Is the straight line from a to b (both Vector3) clear of boxes taller than "minTop"?
  lineClear(a, b, ignore) {
    const d = new THREE.Vector3().subVectors(b, a);
    for (const bx of this.boxes) {
      if (!bx.on || bx === ignore || bx.tag === 'glass') continue;
      if (segBox(a, d, bx.min, bx.max)) return false;
    }
    return true;
  }

  hiddenAt(x, y, z) {
    for (const h of this.hides) if (x > h.min[0] && x < h.max[0] && z > h.min[2] && z < h.max[2] && y >= h.min[1] - .05 && y < h.max[1] + .05) return h;
    return null;
  }

  zoneAt(x, z) {
    for (const zn of this.zones) if (x >= zn.min[0] && x <= zn.max[0] && z >= zn.min[2] && z <= zn.max[2]) return zn;
    return null;
  }
}

// Slab test: does the segment a -> a + d hit the box?
function segBox(a, d, min, max) {
  let t0 = 0, t1 = 1;
  for (let i = 0; i < 3; i++) {
    const o = i === 0 ? a.x : i === 1 ? a.y : a.z, v = i === 0 ? d.x : i === 1 ? d.y : d.z;
    if (Math.abs(v) < 1e-9) { if (o < min[i] || o > max[i]) return false; continue; }
    let ta = (min[i] - o) / v, tb = (max[i] - o) / v;
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
    if (t0 > t1) return false;
  }
  return t1 > .02 && t0 < .98;
}
