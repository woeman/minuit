// The two ends of the street: a cross street at each, and the 38's way in from one and out by the other.
// The east end is the west end seen in a mirror (x becomes 8 - x), so everything is written once, for the west.
import * as THREE from 'three';
import { facade, streetLamp, tree, bollard } from './common.js';
import { box, rbox, drawing } from '../props.js';
import { put } from '../shapes.js';
import { surface, plain, metric } from '../assets.js';
import { now } from '../night.js';

const WALL = -27, KERB = -29, FAR_KERB = -37, FAR_WALL = -39, NORTH = -46, SOUTH = 16, TURNING = -36;   // of the west cross street
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// ---------- buildings that are only ever seen from a long way off, or from the side ----------
// A painted front on a plain block, with a real roof, cornice and balconies so that the outline is right.
const FH = 3.2, GROUND = 4.2, H = GROUND + 5 * FH;
// glow: only the lit windows, on black, for after dark
const front = (seed, glow) => drawing((glow ? 'loin-nuit' : 'loin') + seed, 1024, 1024, (c) => {
  const fill = c.fillRect.bind(c); if (glow) { c.fillStyle = '#000'; fill(0, 0, 1024, 1024); c.fillRect = c.stroke = () => { }; }
  const r = rng(seed * 97 + 5), m = 1024 / 12, v = 1024 / H, Y = (y) => 1024 - y * v; c.fillStyle = ['#cdbd9f', '#c8b699', '#d2c4a8'][seed % 3]; c.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${r() < .5 ? '255,248,230' : '70,55,35'},${r() * .05})`; c.fillRect(r() * 1024, r() * 1024, 20 + r() * 60, 6 + r() * 20); }
  c.fillStyle = 'rgba(70,55,35,.28)'; for (let y = 0; y < H; y += .55) c.fillRect(0, Y(y), 1024, 1.5);
  const sash = (x, y, w, h, lit) => {
    c.fillStyle = 'rgba(60,45,28,.35)'; c.fillRect((x - w / 2 - .18) * m, Y(y + h + .2), (w + .36) * m, (h + .2) * v); c.fillStyle = '#e2d6bd'; c.fillRect((x - w / 2 - .14) * m, Y(y + h + .16), (w + .28) * m, (h + .16) * v);
    const q = c.createLinearGradient(0, Y(y + h), 0, Y(y)); q.addColorStop(0, lit ? '#d9a860' : '#5f7080'); q.addColorStop(1, lit ? '#7a5228' : '#252c33'); c.fillStyle = q; c.fillRect((x - w / 2) * m, Y(y + h), w * m, h * v);
    if (glow) { if (!lit) return; fill((x - w / 2) * m, Y(y + h), w * m, h * v); c.fillStyle = '#000'; for (const s of [-1, 0, 1]) fill((x + s * (w / 2 - .03) - .035) * m, Y(y + h), .07 * m, h * v); return; }
    c.fillStyle = '#ddd8cc'; c.fillRect((x - .035) * m, Y(y + h), .07 * m, h * v); for (const s of [-1, 1]) c.fillRect((x + s * (w / 2 - .03) - .03) * m, Y(y + h), .06 * m, h * v); for (let i = 1; i < 4; i++) c.fillRect((x - w / 2) * m, Y(y + h * i / 4), w * m, 2);
  };
  for (let f = 0; f < 6; f++) for (let k = 0; k < 7; k++) {
    const x = 12 / 7 * (k + .5), y = f ? GROUND + (f - 1) * FH + .22 : .95, h = f === 5 ? 2 : f ? 2.4 : 2.1;
    if (!f && k === 3) { c.fillStyle = '#e2d6bd'; c.fillRect((x - .92) * m, Y(3.3), 1.84 * m, 3.3 * v); c.fillStyle = ['#24382f', '#4a2a20', '#22303f'][seed % 3]; c.fillRect((x - .75) * m, Y(3.1), 1.5 * m, 3.1 * v); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect((x - .01) * m, Y(3.1), .02 * m, 3.1 * v); continue; }
    sash(x, y, 1.02, h, r() < .22);
    if (f !== 2 && f !== 5) { c.strokeStyle = '#1b1c1d'; c.lineWidth = 2; const b = f ? .62 : h; for (let i = 0; i <= 9; i++) { const X = (x - .53 + i * .118) * m; c.beginPath(); c.moveTo(X, Y(y)); c.lineTo(X, Y(y + b)); c.stroke(); } c.fillStyle = '#1b1c1d'; c.fillRect((x - .55) * m, Y(y + b), 1.1 * m, 3); }
  }
});
const repeat = (t) => { if (t) t.wrapS = THREE.RepeatWrapping; return t; };   // there are no pictures in the tests that run without a browser
const rails = () => drawing('grille-loin', 512, 128, (c) => { c.clearRect(0, 0, 512, 128); c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 9); c.fillRect(0, 112, 512, 7); for (let x = 0; x < 512; x += 16) c.fillRect(x, 0, 4, 128); c.strokeStyle = '#fff'; c.lineWidth = 4; for (let x = 32; x < 512; x += 64) { c.beginPath(); c.arc(x, 60, 22, 0, 7); c.stroke(); } });
export function farFront(w, seed) {
  const g = new THREE.Group(), trim = surface('stone', '#ece2cf', { scale: .7 }), zinc = surface('zinc', '#a7b1ba', { metal: .5, side: THREE.DoubleSide }), flank = surface('ashlar', '#d8cbb0');
  const f = new THREE.PlaneGeometry(w, H), u = f.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * Math.max(1, Math.round(w / 12)));
  const map = repeat(front(seed)); put(f, plain('#e8dfcf', { map, roughness: .9, ...now.panes && { emissive: '#ffd7a0', emissiveMap: repeat(front(seed, true)), emissiveIntensity: now.win * 1.3 } }), 0, H / 2, 0, g);
  for (const s of [-1, 1]) { const q = new THREE.PlaneGeometry(9, H); q.rotateY(s * Math.PI / 2); put(metric(q), flank, s * w / 2, H / 2, -4.5, g); }
  { const q = new THREE.PlaneGeometry(w, H); q.rotateY(Math.PI); put(q, plain('#55504a'), 0, H / 2, -9, g); }
  const rail = repeat(rails());
  for (const y of [GROUND + FH, GROUND + 4 * FH]) { box(w, .14, .74, trim, 0, y + .04, .37, g); const q = new THREE.PlaneGeometry(w, .95), a = q.attributes.uv; for (let i = 0; i < a.count; i++) a.setX(i, a.getX(i) * w / 3.8); put(q, plain('#1b1c1d', { alphaMap: rail, alphaTest: .4, side: THREE.DoubleSide, roughness: .5 }), 0, y + .66, .72, g); }
  for (const [y, h, d] of [[GROUND - .1, .16, .12], [H - .02, .2, .3], [H + .18, .16, .42]]) box(w, h, d, trim, 0, y, d / 2, g);
  // the slope of the roof, the dormers in it, and the chimneys
  const y0 = H + .34, slope = new THREE.BufferGeometry(), A = [-w / 2, y0, .12], B = [w / 2, y0, .12], C = [w / 2, y0 + 2.5, -.85], D = [-w / 2, y0 + 2.5, -.85], E = [w / 2, y0 + 3, -9], F = [-w / 2, y0 + 3, -9];
  slope.setAttribute('position', new THREE.Float32BufferAttribute([A, B, C, A, C, D, D, C, E, D, E, F].flat(), 3)); slope.computeVertexNormals(); put(metric(slope), zinc, 0, 0, 0, g);
  const n = Math.round(w / 1.714); for (let i = 0; i < n; i++) { const x = w / n * (i + .5) - w / 2; box(1.12, 1.6, 1.0, zinc, x, y0 + .25, -.42, g); box(.76, 1.2, .02, plain(i * 7 % 5 ? '#39444f' : '#b98a4c', { roughness: .2, ...now.panes && i * 7 % 5 === 0 && { emissive: '#c98a48', emissiveIntensity: now.win * .8 } }), x, y0 + .42, .09, g); }
  const brick = surface('stone', '#b98d72', { scale: 1.4 }); for (const s of [-1, 1]) box(.45, 2.7, 1.7, brick, s * (w / 2 - .25), y0 + 1.3, -2.6, g);
  return g;
}

// ---------- the ground and the fronts of both cross streets ----------
export function streetEnds(g, { low }) {
  const paving = surface('paving'), tar = surface('asphalt'), granite = surface('stone', '#a3abb8', { rough: .9 });
  for (const east of [false, true]) {
    const X = (x) => east ? 8 - x : x, mid = (a, b) => X((a + b) / 2);
    const flat = (x0, x1, z0, z1, m, y) => { const q = new THREE.PlaneGeometry(Math.abs(x1 - x0), z1 - z0); q.rotateX(-Math.PI / 2); const x = mid(x0, x1), z = (z0 + z1) / 2; put(metric(q, { ox: x, oz: z }), m, x, y, z, g); };
    flat(FAR_KERB, KERB, NORTH, SOUTH, tar, -.122); flat(-64, FAR_KERB, NORTH + 1, TURNING - 1, tar, -.122);
    flat(KERB, WALL, NORTH, -13.1, paving, 0); flat(KERB, WALL, -4.1, SOUTH, paving, 0); flat(FAR_WALL, FAR_KERB, TURNING, SOUTH, paving, 0);
    const kerb = (x, z0, z1) => { for (let z = z0; z < z1 - .1; z += 1.5) { const l = Math.min(1.5, z1 - z); rbox(.2, .16, l - .008, .012, granite, X(x), -.155, z + l / 2, g); } };
    kerb(KERB + .07, -4.1, 8); kerb(KERB + .07, -28, -13.1); kerb(FAR_KERB - .07, -28, 8);

    const stand = (f, x, z, out) => { f.position.set(X(x), 0, z); f.rotation.y = out === 's' ? Math.PI : out === 'n' ? 0 : (out === 'e') !== east ? Math.PI / 2 : -Math.PI / 2; g.add(f); return f; };
    const s = east ? 40 : 30;
    stand(facade(24, { seed: east ? 15 : 16 }), FAR_WALL, -8, 'e');                           // facing down the street
    stand(farFront(16, s), FAR_WALL, -28, 'e'); stand(farFront(12, s + 1), FAR_WALL, 10, 'e');
    stand(farFront(28, s + 2), WALL, -17.9 - 14, 'w'); stand(farFront(14.8, s + 1), WALL, 1.3 + 7.4, 'w');   // the sides of the corner buildings
    stand(farFront(36, s + 2), -44, NORTH, 'n'); stand(farFront(12, s), -33, SOUTH, 's');
    for (const z of [-19, .8 + 5]) { const l = streetLamp(); l.position.set(X(KERB + .45), 0, z); g.add(l); }
    if (!low) for (const z of [-25, 9]) { const t = tree(z + s); t.position.set(X(FAR_KERB - .8), 0, z); g.add(t); }
    for (let i = 0; i < 4; i++) { bollard(X(KERB + .3), 0, -13.6 - i * 1.4, g); }
  }
}

// ---------- the way the bus goes ----------
// How far it has gone is measured so that on the straight it is simply x. Before that and after it, it turns.
const IN = -23, OUT = 31, LANE = -5.55, bend = (a, b, c) => new THREE.QuadraticBezierCurve(...[a, b, c].map(p => new THREE.Vector2(...p)));
const WAY = [bend([-46, -41], [-35, -41], [-35, -30]), bend([-35, -18], [-35, LANE], [IN, LANE])];
const POINTS = [new THREE.Vector2(-62, -41), ...WAY.flatMap(b => b.getSpacedPoints(48))].reverse(), AT = [IN];   // from the street outwards
for (let i = 1; i < POINTS.length; i++) AT[i] = AT[i - 1] - POINTS[i].distanceTo(POINTS[i - 1]);
const west = (s) => { let i = 1; while (i < AT.length - 1 && AT[i] > s) i++; const k = (AT[i - 1] - s) / (AT[i - 1] - AT[i]); return POINTS[i - 1].clone().lerp(POINTS[i], k); };
export const START = AT.at(-1) + 14, END = 8 - START;
export const wayAt = (s) => { if (s >= IN && s <= OUT) return new THREE.Vector2(s, LANE); if (s < IN) return west(s); const p = west(8 - s); p.x = 8 - p.x; return p; };
const AXLE = 2.9;
export function placeBus(B, s) { const a = wayAt(s - AXLE), b = wayAt(s + AXLE); B.position.x = (a.x + b.x) / 2; B.position.z = (a.y + b.y) / 2; B.rotation.y = Math.atan2(b.x - a.x, b.y - a.y); }
// How fast it may go: gently round the corners, and slowing in time for them.
const CORNERS = [[AT[48], AT[0]], [AT[97], AT[49]]];
export function topSpeed(s) { const t = s > 4 ? 8 - s : s, out = s > 4; let v = 13; for (const [a, b] of CORNERS) { if (t > a - 2 && t < b + 2) v = Math.min(v, 6); else { const d = out ? t - b - 2 : a - 2 - t; if (d > 0) v = Math.min(v, Math.sqrt(36 + 2 * 2.6 * d)); } } return v; }
