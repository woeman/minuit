// Where can Pépin get to in a level? Walks and jumps outwards from where he starts, by the same rules as the player.
// Used by record-check.mjs. On its own it lists the things he can stand on: node tools/reach.mjs home   (after tools/sync.sh, from /tmp/mt)
import { STEP, RAD } from '../js/world.js';

const S = .15, DIRS = Array.from({ length: 16 }, (_, i) => [Math.cos(i / 8 * Math.PI), Math.sin(i / 8 * Math.PI)]);
export function reach(world, spawn, edge = 40) {
  const seen = new Map(), key = (x, y, z) => `${Math.round(x / S)},${Math.round(z / S)},${Math.round(y * 20)}`, todo = [];
  const add = (x, y, z) => { const k = key(x, y, z); if (seen.has(k) || Math.abs(x) > edge || Math.abs(z) > edge) return; const p = { x, y, z }; seen.set(k, p); todo.push(p); };
  add(spawn.x, spawn.y, spawn.z);
  while (todo.length) {
    const p = todo.pop();
    for (const [dx, dz] of DIRS) {
      const x = p.x + dx * S, z = p.z + dz * S;
      if (!world.blocked(x, z, p.y, RAD, .3, p.x, p.z)) add(x, world.groundAt(x, z, p.y), z);   // a walk, a step up, or a drop off an edge
      const j = world.jumpTarget(p, dx, dz); if (j) add(j.x, j.y, j.z);
    }
  }
  const at = [...seen.values()];
  return { at, near: (q, r) => at.some(p => Math.hypot(p.x - q.x, p.z - q.z) < r && Math.abs(p.y - q.y) < STEP + .01) };
}

if (process.argv[1]?.endsWith('reach.mjs')) {
  const { Game } = await import('../js/game.js'), { Input } = await import('../js/input.js');
  const ui = new Proxy({}, { get: () => () => { } }), G = new Game({ ui, input: new Input(), low: true }), L = G.load(process.argv[2]), { world } = L, R = reach(world, L.spawn);
  const floor = R.at.filter(p => p.y < .05); console.log('spots', R.at.length, 'floor x', Math.min(...floor.map(p => p.x)).toFixed(1), Math.max(...floor.map(p => p.x)).toFixed(1), 'z', Math.min(...floor.map(p => p.z)).toFixed(1), Math.max(...floor.map(p => p.z)).toFixed(1));
  for (const b of world.boxes) { const n = R.at.filter(p => Math.abs(p.y - b.max[1]) < .03 && p.x > b.min[0] && p.x < b.max[0] && p.z > b.min[2] && p.z < b.max[2]).length; if (n && b.max[1] > .05) console.log(b.tag, 'top', b.max[1].toFixed(2), 'x', b.min[0].toFixed(2), b.max[0].toFixed(2), 'z', b.min[2].toFixed(2), b.max[2].toFixed(2), 'n', n); }
  process.exit(0);
}
