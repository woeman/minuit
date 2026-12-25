// Being caught is meant to be funny, not a punishment. Théo brings him back to the last place he hid, not to the
// beginning, and each time it happens here the people who catch cats get a little less sharp (not in proper Yorkshire).
import * as THREE from 'three';
import { nerve } from './nerve.js';

// The levels where any hiding place is as good a start as the first one. In the others something has to be done in order.
const FROM_HERE = new Set(['lobby', 'street', 'metro', 'boulangerie', 'toits']);
const LEAST = .55;

export class Comeback {
  constructor(game) { this.game = game; this.forget(); }
  forget() { this.id = null; this.tries = 0; this.spot = null; this.in = 0; this.open = null; }
  // A level is starting. If it is another go at the same one, what is known of it stands.
  enter(id, returned) { if (!returned || id !== this.id) { this.forget(); this.id = id; } this.in = 0; this.open = null; }
  // How sharp the catchers are now, from 1 down.
  get mercy() { return this.game.watch || nerve.pick === 'yorkshire' ? 1 : Math.max(LEAST, 1 - .15 * Math.max(0, this.tries - 1)); }
  caught() { this.tries++; }

  // Every frame of play: remember the last hiding place he sat safely in, and the open floor beside it.
  update(dt) {
    const G = this.game, P = G.player, L = G.level; if (!FROM_HERE.has(L.id) || G.watch || P.arc || P.cover) return;
    if (!L.world.hiddenAt(P.pos.x, P.pos.y, P.pos.z)) { this.open = { x: P.pos.x, y: P.pos.y, z: P.pos.z }; this.in = 0; return; }
    if (P.hidden && !G.senses.hunted && !(G.senses.worst > .5) && (this.in += dt) > 1 && this.open) {
      const s = this.open, far = Math.hypot(s.x - L.start.x, s.z - L.start.z); if (far > 1.5) this.spot = { ...s, rot: Math.atan2(P.pos.x - s.x, P.pos.z - s.z) * 180 / Math.PI };
    }
  }

  // Move the start of the level, and Théo's walk in with him, to that place. Before anything has been put in it.
  place(L) {
    const s = this.spot, R = L.returned; if (!s || !R) return; const W = L.world, y = s.y, V = (x, h, z) => new THREE.Vector3(x, h, z);
    let spots = []; const free = (d, tall) => { for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d; if (!W.blocked(x, z, y, .24, tall) && W.lineClear(V(s.x, y + .9, s.z), V(x, y + .9, z)) && (!L.heights || Math.abs(W.groundAt(x, z, y + .1) - y) < .1)) spots.push([x, z, a]); } };
    for (const d of [2, 1.6, 1.3]) { free(d, 1.7); if (spots.length > 1) break; spots.length = 0; } if (spots.length < 2) return;
    const from = spots[0], side = (q) => Math.abs(Math.sin(q[2] - from[2]) - .8) + (q === from ? 9 : 0), cam = spots.slice().sort((a, b) => side(a) - side(b))[0];
    L.spawn = { ...s }; L.returned = { ...R, from: [from[0], from[1]], cam: [cam[0], y + 1.1, cam[1]], y: R.y ?? 0 };
  }
}
