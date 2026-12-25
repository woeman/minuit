// The rooftops at eleven at night: over the zinc towards the Tower, following a voice that is speaking Yorkshire. It is Théo.
// The street is 20 m down and he cannot fall into it: the edge stops him, and a gap is only crossed by a jump that lands.
import * as THREE from 'three';
import { nightfall, nightSky } from '../night.js';
import { World, STEP } from '../world.js';
import { Human, PEOPLE } from '../human.js';
import { lights, bench, planter } from './common.js';
import { facade, railing } from '../town.js';
import { box, rbox, cyl } from '../shapes.js';
import { surface, plain } from '../assets.js';
import { M } from '../materials.js';
import { Flock } from '../life/pigeons.js';
import { visit, seeOff } from '../life/marcel.js';
import { litTower, city, sparks, skylight, pitched, stack, aerial, streetSide, under, hatch, ladder, telescope, cassette, candle, garland, zinc, lead } from '../roofs.js';
import { UI } from '../lines.js';
import { roofsLive } from '../live-levels.js';

export const MODELS = [], OWN_LIGHT = true;   // its bounced light is worked out here, not baked (see light.volume)
const V3 = THREE.Vector3, GROUND = -20, L = -3, R = 4.4;          // the roofs run from the street (x = L) to the courtyard (x = R)

const TOWER = new V3(-150, GROUND, -430), SIZE = .56, LAP = 9;    // LAP: seconds between two passes of the searchlight

// The sloping roofs: a ridge along z, falling away on both sides. Flat places are ordinary boxes.
const SLOPES = [{ z0: -7.6, z1: -1, ridge: .8, top: 1, fall: .26 }, { z0: -27.8, z1: -19.1, ridge: .6, top: 1.9, fall: .62 }];
const slopeAt = (x, z) => { if (x < L || x > R) return -1e9; const s = SLOPES.find(q => z >= q.z0 && z <= q.z1); return s ? s.top - Math.abs(x - s.ridge) * s.fall : -1e9; };
const GAP = 2.4;                                                  // how far he will leap from one roof to the next

class Roofs extends World {
  constructor() { super(); this.floorY = GROUND; }
  groundAt(x, z, y, r) { const g = super.groundAt(x, z, y, r), s = slopeAt(x, z); return s > g && s <= y + STEP + .02 ? s : g; }
  blocked(x, z, y, r, h, x0, z0) {
    const b = super.blocked(x, z, y, r, h, x0, z0); if (b) return b;
    const s = slopeAt(x, z); if (s > y + STEP + .02) return { min: [x, GROUND, z], max: [x, s, z] };
    return x0 != null && this.groundAt(x, z, y) < y - 2.5 ? { min: [x, GROUND, z], max: [x, GROUND, z], edge: true } : null;   // nothing under his paws there
  }
  jumpTarget(p, dx, dz) {
    const up = super.jumpTarget(p, dx, dz); if (up) return up;
    const l = Math.hypot(dx, dz) || 1; let best = null; dx /= l; dz /= l;
    for (const d of [.45, .65]) { const x = p.x + dx * d, z = p.z + dz * d, y = slopeAt(x, z); if (y > p.y + .12 && y < p.y + 1 && !super.blocked(x, z, y, .08, .25)) return { x, y, z }; }   // up onto the side of a roof
    for (const b of this.boxes) {
      if (!b.leap || Math.abs(b.max[1] - p.y) > 1.2 || p.z > b.min[2] - .3 && p.z < b.max[2] + .3) continue;
      const x = Math.max(b.min[0] + .2, Math.min(b.max[0] - .2, p.x + dx * .4)), z = (b.min[2] + b.max[2]) / 2, d = Math.hypot(x - p.x, z - p.z);
      if (d > GAP || (((x - p.x) * dx + (z - p.z) * dz) / d) < .8 || this.blocked(x, z, b.max[1], .08, .25)) continue;
      if (!best || d < best.d) best = { x, y: b.max[1], z, d, box: b };
    }
    return best;
  }
}

export function build(game) {
  const HOUR = nightfall('toits'), low = game.low, scene = new THREE.Scene(), world = new Roofs(), g = new THREE.Group(); scene.add(g);
  scene.fog = new THREE.Fog(new THREE.Color(HOUR.fog[0]).multiplyScalar(HOUR.fog[1]), HOUR.fog[2], HOUR.fog[3]);
  const warm = [], blockers = [], solid = (min, max, tag) => { const s = max.map((v, i) => v - min[i]), m = new THREE.Mesh(new THREE.BoxGeometry(...s)); m.position.set(...min.map((v, i) => v + s[i] / 2)); m.updateMatrixWorld(true); blockers.push(m); return world.add(min, max, tag); };
  const stone = surface('stone', '#cfc4b2', { scale: .7 }), wood = surface('oak', '#7a5a40');

  // ---------- the night ----------
  const dome = nightSky(scene, HOUR, low), moon = new V3(...HOUR.dir).normalize();
  const tower = litTower(low); tower.g.position.copy(TOWER); tower.g.scale.setScalar(SIZE); tower.g.rotation.y = .5; scene.add(tower.g);
  const far = new THREE.Group(); scene.add(far); city(far, { ground: GROUND, low, free: (x, z) => !(x > -33 && x < 15 && z > -58 && z < 26) });
  const sun = lights(scene, { sun: HOUR.color, sunPos: moon.clone().multiplyScalar(34).toArray(), sunAt: [0, 0, 0], sunI: HOUR.power, hemi: 1, sky: HOUR.hemi, ground: HOUR.ground, shadowSize: 12, far: 70, mapSize: low ? 1024 : 2048 });
  const flash = new THREE.DirectionalLight('#cfe0ff', 0); flash.position.set(-15, 14, -43); scene.add(flash, flash.target);
  { // the houses across the street, with somebody still up
    const n = low ? 2 : 4; for (let i = 0; i < n; i++) { const f = facade(11, { seed: 31 + i, floors: 6 }); f.position.set(-15, GROUND, 2 - i * 11); f.rotation.y = Math.PI / 2; g.add(f); }
  }
  const dots = []; for (let z = 14; z > -225; z -= 13) for (const x of [-12.6, -5.4]) dots.push([x, GROUND + 4.6, z, '#ff9a48', 5, z > -60 ? 3 : 4]);
  { let k = 7; const r = () => (k = (k * 16807) % 2147483647) / 2147483647; for (let i = 0; i < (low ? 260 : 700); i++) { const a = (r() - .5) * 2.6, d = 130 + r() * 330, x = Math.sin(a) * d, z = -Math.cos(a) * d; dots.push([x, GROUND + 6 + r() * 14, z, r() < .8 ? '#ffb469' : '#cfe0ff', .5 + r() * 1.2, .35 + r() * .5]); } for (let i = 0; i < 16; i++) dots.push([i % 2 ? -10.4 : -7.6, GROUND + .8, -20 - r() * 190, i % 2 ? '#ff3a22' : '#fff0d8', 4, 1.4]); }

  // ---------- the roofs ----------
  const flat = (x0, x1, z0, z1, y, m, tag) => { box(x1 - x0, .1, z1 - z0, m, (x0 + x1) / 2, y - .1, (z0 + z1) / 2, g); return solid([x0, y - .4, z0], [x1, y, z1], tag); };
  const cope = (z0, z1, y, x0 = L, x1 = R, foot = y - 1.5) => { box(x1 - x0, y - foot - .08, z1 - z0 - .06, stone, (x0 + x1) / 2, foot, (z0 + z1) / 2, g); rbox(x1 - x0 + .06, .08, z1 - z0, .02, stone, (x0 + x1) / 2, y - .08, (z0 + z1) / 2, g); return solid([x0, foot, z0], [x1, y, z1], 'party'); };
  const seams = (z0, z1, y) => { for (let x = L + .3; x < R; x += .6) rbox(.02, .028, z1 - z0, .007, zinc(), x, y - .004, (z0 + z1) / 2, g); };
  const sides = (y0, y1, z0, z1, seed) => { streetSide(g, { x: L, y: y0, z0, z1, seed, warm }); streetSide(g, { x: R, y: y1, z0, z1, s: 1, seed: seed + 5, warm }); };
  const tilt = SLOPES.map(s => [[L, slopeAt(L, s.z0) - .05], [s.ridge, s.top - .05], [R, slopeAt(R, s.z0) - .05]]);
  for (const s of SLOPES) { pitched(g, { x0: L, x1: R, z0: s.z0, z1: s.z1, ridge: s.ridge, top: s.top, fall: s.fall }); for (const [a, b, k] of [[L, s.ridge, 1], [s.ridge, R, -1]]) { const w = b - a, m = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(w, w * s.fall), .3, s.z1 - s.z0)); m.rotation.z = k * Math.atan(s.fall); m.position.set((a + b) / 2, s.top - w * s.fall / 2 - .16, (s.z0 + s.z1) / 2); m.updateMatrixWorld(true); blockers.push(m); } }
  // A: his own roof, and the little house at the top of the stairs
  flat(L, R, -1, 3.6, 1, zinc()); seams(-1, 3.6, 1); under(g, { line: [[L, .9], [R, .9]], z0: -1, z1: 4.4, ground: GROUND, seed: 3 }); under(g, { line: tilt[0], z0: -7.6, z1: -1, ground: GROUND, seed: 4 }); sides(1, 1, -1, 4.4, 2); sides(slopeAt(L, -5), slopeAt(R, -5), -7.6, -1, 3);
  { const y = 1, w = 2.6, x = .8, wall = surface('plaster', '#c8bca6'); box(w, 2.3, 1.9, wall, x, y, 4.55, g); for (const s of [-1, 1]) box(.85, 2.3, .2, wall, x + s * .875, y, 3.5, g); box(w, .3, .2, wall, x, y + 2, 3.5, g); box(w + .3, .09, 2.5, lead(), x, y + 2.3, 4.4, g).rotation.x = -.08; box(.9, 2, .02, plain('#ffd9a0', { emissive: '#ffb25a', emissiveIntensity: 1.1 }), x, y, 3.59, g); const d = box(.05, 1.95, .88, M.paint('#3f5a50'), x - .9, y, 3.33, g); d.rotation.y = Math.PI / 2 - .1; cyl(.02, .02, .05, M.brass(), x - 1.24, y + 1, 3.27, g);
    solid([x - w / 2, y, 3.4], [x + w / 2, y + 2.4, 5.5], 'wall'); for (const [a, b] of [[L, x - w / 2], [x + w / 2, R]]) { box(b - a, 1.5, .4, stone, (a + b) / 2, y, 3.8, g); solid([a, y, 3.6], [b, y + 1.5, 4], 'wall'); } warm.push([x, y + 1.3, 3.0, '#ffb25a', 2.2]); }
  { const q = new THREE.Group(); q.position.set(-1.3, slopeAt(-1.3, -4), -4); q.rotation.z = Math.atan(.26); g.add(q); rbox(1.0, .16, 1.3, .02, lead(), 0, -.06, 0, q); box(.84, .02, 1.14, plain('#ffd9a4', { emissive: '#ffa850', emissiveIntensity: 1.5, roughness: .2 }), 0, .1, 0, q); for (const s of [-.21, .21]) box(.03, .03, 1.14, lead(), s, .11, 0, q); world.add([-1.8, -.4, -4.65], [-.8, .62, -3.35], 'skylight'); warm.push([-1.3, 1.1, -4, '#ffa850', 1.8]); }
  aerial(g, 2.9, slopeAt(2.9, -2.4), -2.4, 2.3, .5); world.add([2.84, 0, -2.46], [2.96, 2, -2.34]);
  // the wall between his roof and Monsieur Garnier's terrace, with the chimneys on it
  cope(-8.1, -7.6, 1.55, L, R, -3); stack(g, 3, 1.55, -7.85, 2.6, 1.5, .5, 7); solid([1.7, 1.55, -8.1], [4.3, 3.1, -7.6], 'wall'); stack(g, -2.3, 1.55, -7.85, 1.2, 1.1, .5, 3); solid([-2.9, 1.55, -8.1], [-1.7, 2.7, -7.6], 'wall');
  // B: the terrace
  flat(L, R, -17.2, -8.1, .75, wood); for (let x = L + .1; x < R; x += .16) box(.008, .004, 9, plain('#1a1410'), x, .749, -12.6, g); under(g, { line: [[L, .65], [R, .65]], z0: -17.2, z1: -7.6, ground: GROUND, seed: 7 }); sides(.7, .7, -17.2, -8.1, 9);
  for (const x of [L + .05, R - .05]) { railing(8.8, .85, M.iron(), x, .75, -12.6, g, Math.PI / 2); world.add([x - .04, .75, -17], [x + .04, 1.65, -8.1], 'rail'); }
  cope(-17.2, -17, 1.05).leap = true;
  const pot = (x, z, w, turn) => { const p = planter(w, .5); p.position.set(x, .75, z); if (turn) p.rotation.y = Math.PI / 2; g.add(p); const a = turn ? .25 : w / 2, b = turn ? w / 2 : .25; world.add([x - a, .75, z - b], [x + a, 1.45, z + b], 'planter'); };
  pot(.6, -10, 1.6); pot(.7, -15.1, 1.6); pot(-2.5, -9.6, 1.4, true); pot(3.9, -11, 1.8, true);
  { const b = bench(); b.position.set(-1.7, .75, -12.4); b.rotation.y = Math.PI / 2; g.add(b); world.add([-2, 1.15, -13.3], [-1.4, 1.23, -11.5], 'bench'); world.addHide([-2, .75, -13.3], [-1.4, 1.15, -11.5], 'bench'); }
  { const T = [3.1, .75, -15.4]; cyl(.36, .36, .03, M.paint('#4d6b57'), T[0], T[1] + .68, T[2], g); cyl(.02, .02, .68, M.iron(), ...T, g); cyl(.2, .22, .02, M.iron(), ...T, g); cyl(.045, .04, .2, plain('#2c4a30', { roughness: .1 }), T[0] - .1, T[1] + .71, T[2], g); candle(g, T[0] + .12, T[1] + .71, T[2] + .05); world.add([2.75, 1.4, -15.75], [3.45, 1.46, -15.05], 'table'); warm.push([3.2, 1.7, -15.3, '#ffb060', .7]); }
  const bulbs = []; for (const [a, b] of [[[L + .1, 3.1, -8.2], [R - .1, 3.0, -11.6]], [[R - .1, 3.0, -11.6], [L + .1, 3.0, -15.2]], [[L + .1, 3.0, -15.2], [R - .1, 2.9, -16.9]]]) bulbs.push(...garland(g, a, b, low ? 7 : 11, .35)); for (const [x, z] of [[R - .1, -11.6], [L + .1, -15.2], [R - .1, -16.9], [L + .1, -8.2]]) cyl(.02, .02, 2.35, M.iron(), x, .75, z, g, 8); bulbs.forEach((b, i) => { if (i % 3 === 1) warm.push([b[0], b[1] - .25, b[2], '#ffb765', .75]); dots.push([...b, '#ffb765', .8, .35]); });
  const SCOPE = new V3(1.9, .75, -13.3), aim = Math.atan2(moon.x, moon.z); { const t = telescope(); t.position.copy(SCOPE); t.rotation.y = aim + Math.PI; g.add(t); const c = SCOPE.clone().add(new V3(Math.sin(aim) * .5, 0, Math.cos(aim) * .5)); world.add([c.x - .3, .75, c.z - .3], [c.x + .3, 1.6, c.z + .3], 'telescope'); }
  // C: the steep one, with the student's hatch
  cope(-19.1, -18.7, 1.2, L, R, -3).leap = true; under(g, { line: tilt[1], z0: -28.2, z1: -18.7, ground: GROUND, seed: 11 }); sides(slopeAt(L, -20), slopeAt(R, -20), -28.2, -18.7, 13); world.add([.55, GROUND, -27.8], [.65, 1.82, -19.1], 'ridge');
  const HOLE = new V3(-1.5, slopeAt(-1.5, -23.6), -23.6), HOLE2 = new V3(-1.5, HOLE.y, -25.9);
  for (const h of [HOLE, HOLE2]) { hatch(g, h.x, h.y, h.z); world.add([-1.95, -1, h.z - .45], [-1.05, h.y + .22, h.z + .45], 'hatch'); warm.push([-1.5, h.y + .5, h.z, '#ffa550', h === HOLE ? 1.4 : 1.1]); }
  stack(g, 3.5, -.1, -21.3, .5, 2.4, 1.3, 1); solid([3.25, -1, -21.95], [3.75, 2.3, -20.65], 'wall'); stack(g, 3.6, -.2, -26.6, .5, 2.2, 1.0, 1); solid([3.35, -1, -27.1], [3.85, 2, -26.1], 'wall'); cope(-28.2, -27.8, 1.3, L, R, -3);
  ladder(g, 1.15, 1.35, -31.25, -28); world.add([.95, 1.27, -31.25], [1.35, 1.35, -28], 'ladder');
  // D: flat zinc, and the wall with the voice behind it
  flat(L, R, -35.5, -31, 1.35, zinc()); seams(-35.5, -31, 1.35); under(g, { line: [[L, 1.25], [R, 1.25]], z0: -36, z1: -31, ground: GROUND, seed: 15 }); sides(1.3, 1.3, -36, -31, 17); aerial(g, 3, 1.35, -32.8, 2.4, -.3); world.add([2.94, 1.3, -32.86], [3.06, 3, -32.74]); cope(-36, -35.5, 2.15, L, R, .4); stack(g, 3.2, 2.15, -35.75, 2.1, 1.3, .5, 5); solid([2.15, 2.15, -36], [4.25, 3.5, -35.5], 'wall'); stack(g, -2, 1.35, -32.7, 1.5, 1.7, .55, 4); solid([-2.75, 1.35, -32.98], [-1.25, 3.1, -32.42], 'wall');
  // E: the last terrace
  const E = .6; flat(L, R, -42.4, -36, E, wood); under(g, { line: [[L, E - .1], [R, E - .1]], z0: -42.4, z1: -36, ground: GROUND, seed: 19 }); sides(E - .05, E - .05, -42.4, -36, 21); railing(7.3, .85, M.iron(), (L + R) / 2, E, -42.3, g); for (const x of [L + .05, R - .05]) railing(6.2, .85, M.iron(), x, E, -39.2, g, Math.PI / 2);
  { const bl = rbox(1.7, .02, 1.3, .008, surface('linen', '#7a3a34', { rough: .98 }), .7, E, -39.5, g); bl.rotation.y = .1; const c = cassette(); c.position.set(.95, E + .02, -39.2); c.rotation.y = .4; g.add(c); for (const [x, z] of [[.1, -39.9], [1.5, -39.8], [1.6, -39.1], [-.4, -40.6], [2.4, -40.4]]) { candle(g, x, E + .02, z); dots.push([x, E + .09, z, '#ffb060', .7, .3]); } warm.push([.8, E + .5, -39.6, '#ffae5c', 2.4], [-.6, 2.1, -37.4, '#ffb765', 1.2]); for (let x = L + .1; x < R; x += .16) box(.008, .004, 6.4, plain('#1a1410'), x, E - .001, -39.2, g);
    const p = planter(1.4, .5); p.position.set(-2, E, -41.7); g.add(p); const p2 = planter(1.4, .5); p2.position.set(3, E, -41.7); g.add(p2); for (const b of garland(g, [L + .1, 2.9, -36.2], [R - .1, 2.7, -41.9], low ? 7 : 12, .4)) { dots.push([...b, '#ffb765', .8, .35]); } warm.push([-.8, 2.2, -38, '#ffb765', 1], [2.4, 2.2, -40.4, '#ffb765', 1]); for (const [x, z] of [[L + .1, -36.2], [R - .1, -41.9]]) cyl(.02, .02, 2.4, M.iron(), x, E, z, g, 8); }
  world.add([L, E, -42.4], [R, 3, -42.2], 'glass'); sparks(scene, dots, low);

  // ---------- people ----------
  const person = (p, x, y, z, face, o = {}) => { const h = new Human(p); h.root.position.set(x, y, z); h.yaw = h.faceTo = face; Object.assign(h, o); scene.add(h.root); return h; };
  const garnier = person(PEOPLE.resident, SCOPE.x - Math.sin(aim) * .36, .75, SCOPE.z - Math.cos(aim) * .36, aim, { range: 6.5, caughtLine: 'caughtTM' });
  const student = person(PEOPLE.student, HOLE.x, 0, HOLE.z, Math.PI / 2, { range: 5, caughtLine: 'caughtTH', scanAmp: .8, scanRate: .9 });
  // Whatever Monsieur Garnier does, the mime behind him does too, at a telescope of his own that isn't there. The student has one as well.
  const mime = person(PEOPLE.mime, SCOPE.x + .75, .75, SCOPE.z + 1.05, aim, { range: 6.5, lines: ['mimeBox', 'mimeRope'] }), mimette = person(PEOPLE.mimette, HOLE2.x, 0, HOLE2.z, Math.PI / 2, { range: 5, scanAmp: .8, scanRate: .9, lines: ['mimeWall', 'mimeWeep'] });
  const HERE = [.1, -38.5], LOOK = Math.atan2(TOWER.x, TOWER.z - HERE[1]), owner = person(PEOPLE.owner, HERE[0], E, HERE[1], LOOK, { blind: true }); owner.root.visible = false;

  const level = {
    id: 'toits', heights: true, scene, world, blockers, camOpts: { floor: -30 }, spawn: { x: .8, y: 1, z: .9, rot: 180 },
    objective: UI.objToits, humans: [garnier, student, mime, mimette], people: [garnier, student, mime, mimette, owner], owner, flags: {},
    light: { exposure: HOUR.exposure, adapt: HOUR.adapt, lift: .08, probes: [{ pos: [.8, 3.2, -4] }, { pos: [.8, 3.4, -13] }, { pos: [.6, 4, -24] }, { pos: [.6, 4, -36] }],
      volume: () => skylight({ min: [-16, -21, -46], max: [7, 6, 7], cell: 1, up: HOUR.up, down: HOUR.down, street: 19, lamps: warm }) },
  };
  // the pigeons on the far side of the steep roof
  const birds = new Flock(game, level, { homes: [[2.7, -24.5, .75]], perches: [[-2.3, 2.7, -7.8, 0], [-2, 3.1, -32.7, 0], [-1.6, 3.1, -32.7, .4], [-2.4, 3.1, -32.7, -.4], [3, 3.5, -35.7, 0], [3.4, 3.5, -35.7, .3], [2.6, 3.5, -35.7, 0], [3.7, 3.5, -35.7, 0]], n: 8 });
  birds._spot = ([x, z, r]) => { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r, p = new V3(x + Math.cos(a) * d, 0, z + Math.sin(a) * d); p.y = slopeAt(p.x, p.z); return p; };
  for (const b of birds.birds) b.p.copy(birds._spot(b.home));
  let alarm = 0; birds.onUp = () => { game.sound('flutters'); alarm = 5; };

  // ---------- the two who are awake ----------
  // Monsieur Garnier: at the eyepiece he sees only the moon; then he straightens up and looks about, one way and then the other.
  const watch = { t: 0, peep: true, turn: 0 }, hatchT = { t: 0, down: true };
  const rota = (dt, talk) => {
    watch.t += dt; if (watch.t > (watch.peep ? 8 : 5)) { watch.t = 0; watch.peep = !watch.peep; if (watch.peep) { if (talk) game.say(watch.turn % 2 ? 'moonMan2' : 'moonMan', { quiet: true }); } else watch.turn++; }
    garnier.crouch = watch.peep ? .22 : 0; garnier.faceTo = watch.peep ? aim : watch.turn % 2 ? -.35 : Math.PI + .35; garnier.scanAmp = watch.peep ? 0 : .8; garnier.scanRate = 1.3;
    hatchT.t += dt; if (hatchT.t > 5) { hatchT.t = 0; hatchT.down = !hatchT.down; } if (alarm > 0) { alarm -= dt; hatchT.down = false; hatchT.t = 0; }
    student.head.rotation.x = hatchT.down ? .55 : 0; student.eyeUp = alarm > 0 ? .55 : 0; student.scanAmp = hatchT.down ? 0 : .8;
    garnier.blind = watch.peep || watch.t < 1.1 || !!level.flags.ending; student.blind = hatchT.down || !!level.flags.ending;
    for (const [m, o] of [[mime, garnier], [mimette, student]]) { m.crouch = o.crouch; m.faceTo = o.faceTo; m.scanAmp = o.scanAmp; m.scanRate = o.scanRate; m.head.rotation.x = o.head.rotation.x; m.eyeUp = o.eyeUp; m.blind = o.blind; }
  };
  level.watchers = { garnier: watch, student: hatchT };

  // ---------- the ending: the only Yorkshire voice in Paris ----------
  const EDGE = [.6, 2.15, -35.75], call = () => {
    const P = game.player, F = level.flags; if (F.ending) return; F.ending = true; game.input.enabled = false; game.objective(null); garnier.blind = student.blind = mime.blind = mimette.blind = true;
    owner.root.visible = true; owner.root.position.set(HERE[0], E, HERE[1]); owner.yaw = owner.faceTo = LOOK; owner.first = true;
    game.cutscene([
      { t: 0, fn: () => { P.posed = true; P.arc = null; P.place(...EDGE, 180); P.locked = P.posed = true; game.cat.setPose('meow', 7); game.sound('meow'); game.camShot([.05, 2.32, -36.75], [.6, 2.36, -35.75], { slide: [.04, 0, .05] }); game.say('toitsCall'); } },
      { t: 2.4, hush: true, fn: () => { game.cat.setPose('question', 4); game.camShot([1.15, 2.72, -34.75], [-.35, 2.15, -38.6], { slide: [-.06, .02, -.05] }); game.say('toitsT1'); } },
      { t: 5.6, hush: true, fn: () => { game.cat.setPose('disgust', 3); game.camShot([.15, 2.34, -36.6], [.6, 2.36, -35.75], { slide: [.03, 0, .03] }); } },
      { t: 7.2, fn: () => { owner.faceTo = .25; owner.lookAt = new V3(...EDGE); game.camShot([1.5, 2.3, -36.6], [.1, 1.95, -38.4], { slide: [-.05, 0, -.05] }); game.say('toitsT2'); } },
      { t: 9.0, hush: true, fn: () => { owner.setPath([{ x: .5, z: -36.62 }]); owner.reach = .9; game.camShot([-1.45, 1.75, -38.1], [.5, 1.85, -36.2], { slide: [.04, 0, .02] }); } },
      { t: 11.4, fn: () => { owner.setPath([]); owner.reach = 0; owner.lookAt = null; owner.carry = true; owner.root.position.set(.5, E, -36.9); owner.yaw = owner.faceTo = LOOK; owner.first = true; game.carry(owner); game.sound('purr'); F.shine = true; game.camShot([-.62, 2.02, -38.35], [.42, 1.88, -36.9], { slide: [.05, 0, 0] }); } },
      { t: 12.4, fn: () => { game.camShot([.02, 2.62, -34.7], [-.85, 3.05, -38.6], { slide: [.02, .03, -.1] }); game.say('toitsT3'); } },
      { t: 15.4, hush: true, fn: () => { game.camShot([-.62, 2.02, -38.35], [.42, 1.88, -36.9], { slide: [.05, .01, .03] }); game.say('toitsT4'); } },
      { t: 18.4, hush: true, fn: () => { game.camShot([1.3, 3.1, -33.2], [-1.6, 3.9, -40], { slide: [.05, .16, .22] }); } },
      { t: 21.4, hush: true, fn: () => { F.done = true; game.next('home', false, { scene: 'homecoming' }); } },
    ]);
  };
  level.finale = call;

  // ---------- every frame ----------
  let t = 5, sway = [0, 0], shone = 0, safe = new V3(.8, 1, .9); const seen = {}, once = (k, when, fn) => { if (!seen[k] && when) { seen[k] = true; fn(); } }, eye = new V3(), up = new V3(), bearing = Math.atan2(-TOWER.x, -TOWER.z) - tower.g.rotation.y, root = game.cat.root;
  const level_ = (dt) => { // he leans with the roof he is standing on
    const P = game.player, p = P.pos; let a = 0, b = 0; if (!P.arc && !game.carrying) { const h = (x, z) => { const s = slopeAt(x, z); return Math.abs(s - p.y) < .3 ? s : p.y; }, s = Math.sin(P.yaw), c = Math.cos(P.yaw), d = .12, on = Math.abs(slopeAt(p.x, p.z) - p.y) < .02 ? .8 : 0; a = -Math.atan((h(p.x + s * d, p.z + c * d) - h(p.x - s * d, p.z - c * d)) / (2 * d)) * on; b = Math.atan((h(p.x + c * d, p.z - s * d) - h(p.x - c * d, p.z + s * d)) / (2 * d)) * on; }
    const k = Math.min(1, dt * 9); sway[0] += (a - sway[0]) * k; sway[1] += (b - sway[1]) * k; if (!game.carrying) { root.rotation.order = 'YXZ'; root.rotation.x = sway[0]; root.rotation.z = sway[1]; }
  };
  level.life = { leave() { root.rotation.x = root.rotation.z = 0; game.player.stalking = false; game.rig.pitch = .32; }, heard() { birds.startle(game.player.pos, 1.8); } };
  const live = roofsLive(game, level, { tower: TOWER, low });   // far-off lightning, and fireworks at the end
  level.update = (dt) => {
    t += dt; const P = game.player, p = P.pos, play = game.mode === 'play' && !level.flags.ending; dome.position.copy(game.camera.position); sun.follow(p.x, p.z);
    // the searchlight goes round twice a lap, and the lamps sparkle for the first minute and again at the end
    const spin = t * Math.PI / LAP; tower.turn(spin); let off = (spin - bearing) % Math.PI; if (off > Math.PI / 2) off -= Math.PI; if (off < -Math.PI / 2) off += Math.PI; const shine = Math.exp(-((off / .2) ** 2)); flash.intensity = shine * 5; flash.target.position.copy(p); flash.position.copy(p).add(up.set(-15, 14, -43));
    tower.sparkle(t, level.flags.shine ? 1 : Math.max(0, Math.min(1, (64 - t) / 4)));
    const lit = shine > .35 && world.lineClear(eye.copy(p).setY(p.y + .16), up.set(p.x - 1.98, p.y + 2, p.z - 5.66)); level.lit = lit; for (const h of [garnier, student]) h.range = (h === garnier ? 6.5 : 5) * (lit ? 1.7 : 1);
    if (game.mode !== 'caught') rota(dt, play && p.z < -7 && p.z > -17.5);
    for (const h of level.people) h.update(dt); marcel.update(dt); birds.update(dt); level_(dt); live(dt);
    if (!play) return;
    if (!P.arc && world.groundAt(p.x, p.z, p.y) > -3) safe.copy(p); else if (p.y < -4) { P.place(safe.x, safe.y, safe.z, P.yaw * 180 / Math.PI); }   // should never happen
    if (lit && !shone && p.z < -2) { shone = 1; game.say('toitsLight', { quiet: true }); }
    once('gap', p.z < -15.6, () => game.say('toitsGap', { quiet: true })); once('birds', p.z < -20.4, () => game.say('toitsBirds', { quiet: true }));
    once('mum', p.z < -19.6, () => game.say('hatchMum')); once('tape', p.z < -25.2, () => { game.say('tape1'); game.say('toitsHear2'); game.objective(UI.objToits2); });
    once('ladder', p.z < -28.4, () => game.say('toitsLadder', { quiet: true })); once('tape2', p.z < -31.6, () => game.say('tape2')); once('near', p.z < -33.4, () => { game.say('toitsNear', { quiet: true }); });
    if (p.z < -35.45 && p.y > 2.1 && !P.arc) call();
  };

  const at = (x, z, y = slopeAt(x, z)) => [x, y, z];
  level.intro = [
    { t: 0, fn: () => { P0(); game.cat.setPose('meerkat', 5); game.camShot([.05, 1.22, -.55], [.95, 1.46, 1.3], { slide: [.05, 0, .05] }); } },
    { t: .4, fn: () => game.say('toits1') },
    { t: 3.2, fn: () => { game.cat.setPose('stand', 4); game.camShot([1.65, 1.62, 2.5], [-1.5, 2.3, -6], { slide: [-.1, .05, -.2] }); game.say('toits2'); } },
    { t: 5.8, fn: () => { game.camShot([.1, 1.2, 1.55], [2.2, 2.05, -3.4], { slide: [.05, 0, -.04] }); game.say('toits3'); } },
    { t: 8.4, fn: () => { game.player.posed = false; view(); game.endIntro(); } },
  ];
  const P0 = () => { game.player.posed = true; }, view = () => { game.rig.pitch = .13; };   // low behind him, so that the Tower and the moon are in the picture
  level.returned = { from: [.8, 2.9], y: 1, line: 'backToits', cam: [-1.5, 2.25, -1.9] };
  level.afterReturn = () => { view(); t = 5; owner.root.visible = false; owner.blind = true; marcel.reset(); };
  level.spots = [['pylon', -1.9, .6, 1], ['zinc', 2.3, -7.0], ['scope', 1.2, -12.7, .75], ['aerial', 2.5, -32.7, 1.35]].map(([k, x, z, y]) => { const q = at(x, z, y); return game.judgeSpot(k, x, z, .85, q[1]); }).concat([{ pos: new V3(.6, 1.35, -35), r: 1.1, label: 'Shout “Ey up!”', once: true, used: false, fn: call }]);

  // One last fight, by moonlight, with the way home just over the wall.
  const marcel = visit(game, level, { seat: [.9, -34.55, 0], off: [[2.3, -34.9]], way: [-.4, -34.3, 1.9, -33.1], near: (p) => p.z < -31.2, says: ['toitsMarcel1', 'toitsMarcel2'], ring: [-1.0, -34.7, 2.6, -32.5], y: 1.35, view: 1, plan: ['slap', 'loaf'], title: 'By moonlight' });

  // Watch-me-play: along the ridge, past the telescope while he has his eye to it, over the gap, round the blind side, across the ladder.
  const peeping = () => watch.peep && watch.t > .3 && watch.t < 1.6;
  level.autopilot = [
    { go: [.8, -1.6] }, { go: [.8, -4] }, { pose: 'meerkat', for: 1.6 }, { go: [.8, -7.1] }, { jump: [.8, 1.55, -7.85] }, { until: peeping, sneak: true }, { jump: [.8, .75, -9.1] }, { wait: .4, sneak: true }, { until: peeping, sneak: true },
    { go: [-.75, -9.6] }, { go: [-.85, -12.6] }, { go: [-.7, -15.2] }, { go: [.6, -16.2] }, { jump: [.6, 1.05, -17.1] }, { wait: .5 }, { jump: [.6, 1.2, -18.9] },
    { go: [1.9, -18.9] }, { go: [1.9, -19.8] }, { go: [1.4, -22.4] }, { go: [1.3, -26.2], sneak: true }, { wait: 1.2 }, { go: [1.15, -27.5] }, { go: [1.15, -27.95] }, { pose: 'hunt', for: 1.4 }, { go: [1.15, -29.4], speed: .6 }, { go: [1.15, -31.5] },
    { go: [1.1, -32.2] }, ...seeOff(marcel), { go: [.7, -34.2] }, { pose: 'question', for: 2 }, { go: [.6, -34.9] }, { jump: EDGE }, { wait: 40 },
  ];
  return level;
}
