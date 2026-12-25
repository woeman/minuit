// Lighting for effect: a follow spot when a mime turns nasty, a stage for the duel, the red that comes up when Pépin loses his temper, and his eyes in the dark.
// It works in every level by itself. One Drama for each level; game.js makes it and calls update() after everything has moved. The lights themselves are in live.js.
import * as THREE from 'three';
import { lamp, liveU, flame, calm } from './live.js';

const V3 = THREE.Vector3, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const WHITE = [1, .95, .84], RED = [1, .12, .05], BLUE = [.16, .34, 1];
const ROOF = { lobby: 2.7, metro: 2.5, boulangerie: 2.45, home: 2.5, bus: 2.0 };        // how high a lamp can hang indoors. Elsewhere there is all the room in the world
const NIGHT = { street: 1, lobby: .35, bus: .3, metro: .4, toits: 1, office: 1, boulangerie: .45 };   // how much his eyes shine when nothing is lighting them up

export class Drama {
  constructor(game, level, id) {
    this.game = game; this.level = level; this.id = id; this.high = ROOF[id] || 4.6; this.night = NIGHT[id] || 0; this.dim = 0; this.rage = 0; this.eye = 0; this.on = null; this.v = new V3();
    const add = (o) => { const l = lamp({ power: 0, ...o }); l.target = new V3(); l.dir = [0, -1, 0]; (level.live || (level.live = [])).push(l); return l; };
    this.spots = [0, 1].map(() => add({ color: WHITE, range: 14, angle: 13, soft: .16, shadow: true, near: .3, beam: .5, first: 40 }));
    this.wings = [RED, BLUE].map(color => add({ color, range: 14, angle: 34, soft: .8, first: 20 }));
    this.fire = lamp({ color: RED, power: 0, range: 5, first: 30 }); level.live.push(this.fire);
    this.shone = new V3();
  }
  // Who the follow spots are on: [the villain, the cat], either of them null.
  get cast() {
    const G = this.game, L = this.level, D = G.duel; if (D) return [D.marcel.cat.root.position, G.player.pos, true];
    const T = G.tricks, a = T?.act; if (a && a.phase !== 'after') return [a.m.h.root.position, G.player.pos];
    const m = G.mode === 'play' && (L.mimes || []).find(m => m.hunting && m.h.root.visible); return m ? [m.h.root.position, G.player.hidden ? null : G.player.pos] : null;   // the cat has one too, so that he can be seen running for it
  }

  update(dt) {
    const G = this.game, cast = this.cast, cam = G.camera?.position, P = G.player.pos;
    if (!!cast !== !!this.on) { G.sound(cast ? 'spotOn' : 'spotOff'); } this.on = cast;
    this.dim += ((cast ? cast[2] ? .55 : .5 : 0) - this.dim) * Math.min(1, dt * (cast ? 9 : 2.5));
    this.spots.forEach((l, i) => {
      const at = cast?.[i]; if (!at) { l.power = Math.max(0, l.power - dt * 2400); return; }
      const fresh = l.power <= 0, small = i || cast[2], aim = this.v.set(at.x, at.y + (small ? .16 : .95), at.z); l.power = (cast[2] ? 5.2 : i ? 6 : 16) * this.high * this.high; l.shadow = !!cast[2] || !i; l.beam = cast[2] || i || G.low ? .4 : 1.1;
      if (fresh) l.target.copy(aim); else l.target.lerp(aim, Math.min(1, dt * 6));   // whoever is working it is always a little behind
      // it hangs above and to one side, over the camera's shoulder
      const s = i ? 1 : -1, dx = (cam ? cam.x : P.x) - at.x, dz = (cam ? cam.z : P.z) - at.z, d = Math.hypot(dx, dz) || 1, k = this.high * .3; l.angle = small ? 8 : 14;
      l.pos = [at.x + dx / d * k - dz / d * k * .8 * s, at.y + this.high, at.z + dz / d * k + dx / d * k * .8 * s];
    });
    // red from one side of the ring and blue from the other
    this.wings.forEach((l, i) => {
      const go = cast?.[2]; l.power += ((go ? 26 : 0) - l.power) * Math.min(1, dt * 4); if (l.power < .05) { l.power = 0; return; } if (!go) return;
      const [a, b] = cast, s = i ? 1 : -1, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1; l.target.set((a.x + b.x) / 2, a.y + .2, (a.z + b.z) / 2); l.pos = [l.target.x + dx / d * 2.6 * s, a.y + 1.1, l.target.z + dz / d * 2.6 * s];
    });

    // his temper: a red light that seems to come up out of the floor, while everything else goes down
    const T = G.temper, t = G.time || 0; this.rage += ((T?.act ? 1 : 0) - this.rage) * Math.min(1, dt * (T?.act ? 5 : 2)); if (this.rage < .01) this.rage = 0;
    const f = G.cat.root.rotation.y; this.fire.pos = [P.x - Math.sin(f) * .24, P.y + .07, P.z - Math.cos(f) * .24]; this.fire.power = 6 * this.rage * (calm ? 1 : flame(t));
    const k = 1 - Math.max(this.dim, .68 * this.rage); liveU.lvDim.value.multiply(this.v.set(k, k * mix(1, .8, this.rage), k * mix(1, .8, this.rage)));
    this._eyes(dt, T);
  }

  // A cat's eyes send light back the way it came. More of it the darker it is, and far more when something is pointing at him.
  _eyes(dt, T) {
    const U = this.game.cat.model?.uniforms; if (!U?.uBeam) return; const P = this.v.copy(this.game.player.pos); P.y += .2; let lit = 0;
    for (const l of this.level.live) if (l.slot >= 0 && l.world && l.power > .5 && l !== this.fire && (l.dir || l.target)) {
      const d = this.shone.copy(P).sub(l.world), far = d.length(); if (far > l.range) continue; if (d.dot(l.aim) / far > Math.cos(l.angle * Math.PI / 180)) lit += l.power / (4 + far * far) * .35;
    }
    const want = this.night * .2 + 1.1 * (this.level.dark || 0) + Math.min(.6, lit), cross = Math.max(this.rage, .55 * clamp(((T?.shown || 0) - .5) * 2)); this.eye += (want - this.eye) * Math.min(1, dt * 7);
    U.uBeam.value.set(mix(.62 * this.eye, 3.4, cross), mix(1 * this.eye, .34, cross), mix(.3 * this.eye, .05, cross));
  }
}
