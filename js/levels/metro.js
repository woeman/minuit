// The Métro: under the gates, along the platform and onto a train going north. Théo is getting off it.
import * as THREE from 'three';
import { nightfall } from '../night.js';
import { World } from '../world.js';
import { Human, PEOPLE } from '../human.js';
import { addMime, unseen } from '../mime.js';
import { lights, bin, marking } from './common.js';
import { drawing } from '../props.js';
import { put, box, rbox, cyl, sheet, tube, fuse } from '../shapes.js';
import { surface, plain, metric } from '../assets.js';
import { M, rng } from '../materials.js';
import { metroCar, shellSeats, vending, gates, board, lettering } from '../rail.js';
import { UI } from '../lines.js';
import { metroLive } from '../live-levels.js';

export const MODELS = [];

const MID = -6.6, RZ = 7, RY = 5.2, Y0 = -.3, X0 = -16, X1 = 16, EDGE = -4;    // the vault is half an ellipse over two tracks and two platforms
const CX = -12, CW = 1.2, CH = 2.6, CEND = 8;                                     // the way in: a corridor through the near wall
const wallZ = (y) => RZ * Math.sqrt(Math.max(0, 1 - ((y - Y0) / RY) ** 2));       // how far the wall stands from the middle at height y
const NEAR = -5.3, FAR = -7.9;                                                    // the two tracks

// A picture that follows the curve of the wall. side 1: the near wall, -1: the far one.
function onWall(x, w, y0, y1, mat, parent, side = 1, out = .02) {
  return sheet(1, 10, (u, v) => { const y = y0 + (y1 - y0) * v; return [x + side * (.5 - u) * w, y, MID + side * (wallZ(y) - out)]; }, mat, parent, 1, 1);
}

const POSTERS = [
  ['affiche-mer', (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f2c879'); g.addColorStop(.55, '#e98f5a'); g.addColorStop(.56, '#2a6f86'); g.addColorStop(1, '#123f55'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#fff3d0'; c.beginPath(); c.arc(w * .68, h * .5, h * .13, Math.PI, 0); c.fill(); for (let i = 0; i < 9; i++) { c.globalAlpha = .5; c.fillRect(w * (.68 - .1 + (i % 3) * .015), h * (.58 + i * .035), w * (.2 - i * .015), h * .01); } c.globalAlpha = 1; c.fillStyle = '#1d2b36'; c.beginPath(); c.moveTo(w * .2, h * .58); c.lineTo(w * .42, h * .58); c.lineTo(w * .38, h * .63); c.lineTo(w * .23, h * .63); c.fill(); c.beginPath(); c.moveTo(w * .31, h * .57); c.lineTo(w * .31, h * .3); c.lineTo(w * .41, h * .54); c.fill(); c.font = '700 ' + h * .13 + 'px Georgia, serif'; c.fillText('Partez loin.', w * .05, h * .17); c.fillStyle = '#fff'; c.font = '600 ' + h * .05 + 'px Arial'; c.fillText('La mer à deux heures de Paris', w * .05, h * .94); }],
  ['affiche-fromage', (c, w, h) => { c.fillStyle = '#d8372e'; c.fillRect(0, 0, w, h); c.fillStyle = '#f5cf62'; c.beginPath(); c.moveTo(w * .1, h * .72); c.lineTo(w * .62, h * .3); c.lineTo(w * .7, h * .72); c.fill(); c.fillStyle = '#e2b240'; c.fillRect(w * .1, h * .72, w * .6, h * .15); c.fillStyle = '#c48f28'; for (const [x, y, r] of [[.5, .6, .04], [.36, .66, .028], [.58, .48, .025], [.3, .79, .03], [.55, .8, .035]]) { c.beginPath(); c.arc(w * x, h * y, h * r * 1.3, 0, 7); c.fill(); } c.fillStyle = '#fff6e0'; c.font = '800 ' + h * .15 + 'px Georgia, serif'; c.fillText('Le Bon', w * .05, h * .2); c.fillText('Pavé', w * .7, h * .5); c.font = 'italic ' + h * .06 + 'px Georgia, serif'; c.fillText('un fromage, un vrai', w * .05, h * .96); }],
  ['affiche-theatre', (c, w, h) => { c.fillStyle = '#17233b'; c.fillRect(0, 0, w, h); c.fillStyle = '#efe6cf'; c.beginPath(); c.ellipse(w * .74, h * .5, h * .27, h * .34, 0, 0, 7); c.fill(); c.fillStyle = '#17233b'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(w * .74 + s * h * .11, h * .42, h * .055, h * .035, s * .3, 0, 7); c.fill(); } c.lineWidth = h * .025; c.strokeStyle = '#17233b'; c.beginPath(); c.arc(w * .74, h * .75, h * .13, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); c.fillStyle = '#e6b94a'; c.font = '700 ' + h * .13 + 'px Georgia, serif'; c.fillText('Le Malheureux', w * .04, h * .27, w * .52); c.fillStyle = '#efe6cf'; c.font = h * .06 + 'px Georgia, serif'; c.fillText('Comédie en cinq actes', w * .04, h * .42); c.fillText('et deux entractes', w * .04, h * .51); c.font = '600 ' + h * .05 + 'px Arial'; c.fillText('Théâtre des Martyrs', w * .04, h * .9); }],
  ['affiche-chaussure', (c, w, h) => { c.fillStyle = '#efe9dc'; c.fillRect(0, 0, w, h); c.fillStyle = '#3f8f7d'; c.fillRect(0, h * .72, w, h * .28); c.fillStyle = '#7a3b22'; c.beginPath(); c.moveTo(w * .3, h * .7); c.lineTo(w * .3, h * .36); c.quadraticCurveTo(w * .4, h * .3, w * .46, h * .42); c.quadraticCurveTo(w * .58, h * .55, w * .72, h * .57); c.quadraticCurveTo(w * .8, h * .6, w * .8, h * .7); c.fill(); c.fillStyle = '#2b1a12'; c.fillRect(w * .29, h * .7, w * .52, h * .045); c.fillStyle = '#1f2a2e'; c.font = '800 ' + h * .14 + 'px Arial'; c.fillText('MARCHEZ.', w * .05, h * .2); c.fillStyle = '#fff'; c.font = '600 ' + h * .06 + 'px Arial'; c.fillText('Souliers Lambert, depuis 1921', w * .05, h * .9); }],
];

// A piano accordion, played at half past any hour. userData.squeeze(v) opens and closes it.
function accordion() {
  const g = new THREE.Group(), red = plain('#8e1f22', { roughness: .12, clearcoat: 1 }), ivory = plain('#f3efe2', { roughness: .2 }), black = plain('#17171a', { roughness: .3 }), chrome = M.chrome();
  const R = new THREE.Group(), L = new THREE.Group(), B = new THREE.Group(); g.add(R, L, B);
  rbox(.11, .36, .18, .02, red, 0, -.18, 0, R); rbox(.05, .34, .07, .008, black, -.055, -.17, .06, R);
  for (let i = 0; i < 15; i++) { rbox(.052, .0195, .018, .002, ivory, -.062, -.157 + i * .0212, .1, R); if (![2, 6, 9, 13].includes(i)) rbox(.03, .011, .012, .002, black, -.052, -.146 + i * .0212, .112, R); }
  for (let i = 0; i < 4; i++) cyl(.008, .008, .01, chrome, .03, .1 - i * .05, .09, R, 12).rotation.x = Math.PI / 2; box(.06, .3, .004, plain('#d9c27a', { metalness: .9, roughness: .3 }), .02, -.15, .09, R);
  rbox(.09, .34, .17, .02, red, 0, -.17, 0, L); for (let i = 0; i < 40; i++) { const q = cyl(.0055, .0055, .008, ivory, .048, -.13 + (i % 10) * .028, -.045 + (i / 10 | 0) * .026, L, 8); q.rotation.z = Math.PI / 2; }
  for (const s of [-1, 1]) tube([[s * .05, .15, -.07], [s * .1, .22, -.16], [s * .1, .05, -.24], [s * .06, -.12, -.09]], .009, M.leather('#2a1c14'), g, 20, 6);
  const folds = 15; for (let i = 0; i < folds; i++) { const b = rbox(.0085, .335 - (i % 2) * .022, .165 - (i % 2) * .022, .004, i % 2 ? black : plain('#b92f2c', { roughness: .5 }), (i / (folds - 1) - .5), -.1675 + (i % 2) * .011, 0, B); b.userData.dynamic = true; }
  fuse(R); fuse(L);
  g.userData.squeeze = (v) => { const w = .13 + v * .15; R.position.x = -w / 2 - .055; L.position.x = w / 2 + .045; B.children.forEach((b, i) => { b.position.x = (i / (folds - 1) - .5) * w; b.position.y = 0; }); L.rotation.z = v * .1; };
  g.userData.squeeze(.4); return g;
}

export function build(game) {
  const hour = nightfall('metro'), scene = new THREE.Scene(); scene.background = new THREE.Color('#050606'); scene.fog = new THREE.Fog('#0a0b0b', 26, 70);
  const world = new World(), g = new THREE.Group(); scene.add(g);
  const blockers = [];
  const solid = (min, max, tag) => { world.add(min, max, tag); const s = max.map((v, i) => v - min[i]), m = new THREE.Mesh(new THREE.BoxGeometry(...s)); m.position.set(...min.map((v, i) => v + s[i] / 2)); m.updateMatrixWorld(true); blockers.push(m); };
  const tile = surface('metro', '#f1efe6', { side: THREE.DoubleSide, scale: 1.7 }), tileBox = surface('metro', '#f1efe6', { scale: 1.7 }), jade = plain('#2f8f80', { roughness: .15, clearcoat: .8, side: THREE.DoubleSide }), honey = plain('#a9702c', { roughness: .15, clearcoat: .8, side: THREE.DoubleSide });
  const steel = plain('#a9adaf', { roughness: .35, metalness: .85 }), dark = plain('#1c1e20', { roughness: .7 });

  // ---------- the vault ----------
  const arc = (x0, x1, a0, a1) => { const n = Math.max(6, Math.round((a1 - a0) / Math.PI * 56)), P = a => [MID + Math.cos(a) * RZ, Y0 + Math.sin(a) * RY], len = (a1 - a0) * (RZ + RY) / 2, m = sheet(1, n, (u, v) => { const [z, y] = P(a0 + (a1 - a0) * v); return [x1 + (x0 - x1) * u, y, z]; }, tile, g, x1 - x0, len); m.castShadow = false; return m; };
  const A = Math.asin((CH + .04 - Y0) / RY); arc(X0, CX - CW - .28, 0, Math.PI); arc(CX + CW + .28, X1, 0, Math.PI); arc(CX - CW - .28, CX + CW + .28, A, Math.PI);
  // a skirting and a band of colour, as in the old stations
  for (const s of [1, -1]) for (const [x0, x1] of s > 0 ? [[X0, CX - CW - .28], [CX + CW + .28, X1]] : [[X0, X1]]) { onWall((x0 + x1) / 2, x1 - x0, 0, .16, dark, g, s, .03); onWall((x0 + x1) / 2, x1 - x0, .74, .83, jade, g, s, .015); onWall((x0 + x1) / 2, x1 - x0, 2.86, 2.95, jade, g, s, .015); }
  // the ends, and the tunnel beyond them
  for (const e of [-1, 1]) {
    const S = new THREE.Shape(); S.moveTo(-RZ, -1.2); S.lineTo(-RZ, Y0); for (let i = 1; i < 40; i++) { const a = Math.PI - i / 40 * Math.PI; S.lineTo(Math.cos(a) * RZ, Y0 + Math.sin(a) * RY); } S.lineTo(RZ, Y0); S.lineTo(RZ, -1.2);
    const H = new THREE.Path(); H.moveTo(-2.72, -1.2); H.lineTo(-2.72, 1.3); H.absellipse(0, 1.3, 2.72, 1.9, Math.PI, 0, true); H.lineTo(2.72, -1.2); S.holes.push(H);
    const w = put(metric(new THREE.ExtrudeGeometry(S, { depth: .3, bevelEnabled: false, curveSegments: 30 })), tileBox, e > 0 ? X1 : X0 - .3, 0, MID, g); w.rotation.y = Math.PI / 2; w.castShadow = false;
    const T = sheet(1, 26, (u, v) => { const a = v * Math.PI, y = 1.3 + Math.sin(a) * 1.9; return [e * (16.2 + u * 44), v === 0 || v === 1 ? -1.2 : y, MID + Math.cos(a) * 2.72]; }, surface('stone', '#4b4843', { side: THREE.DoubleSide }), g, 44, 9); T.castShadow = false;
    const glow = plain('#ffd9a0', { emissive: '#ffc878', emissiveIntensity: 5 }); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) box(.24, .06, .06, glow, e * (19 + i * 6.5), 1.75, MID + s * 2.6, g);
    for (const s of [-1, 1]) { tube([[e * 16, .9, MID + s * 2.66], [e * 60, .9, MID + s * 2.66]], .035, dark, g, 2, 8); }
  }
  // platforms, their edges, and the track bed
  const asphalt = surface('stone', '#85878c', { rough: 1, scale: .7 });
  for (const s of [1, -1]) { const z = s > 0 ? (EDGE + .9) / 2 : -13.65, w = 4.9; put(metric(new THREE.BoxGeometry(32, 1.2, w)), asphalt, 0, -.6, s > 0 ? EDGE + w / 2 : -9.2 - w / 2, g); const e = s > 0 ? EDGE : -9.2; put(metric(new THREE.BoxGeometry(32, .16, .34)), surface('stone', '#d5cfc2'), 0, -.076, e + s * .165, g); marking(32, .1, 'filet', (c, w, h) => c.fillRect(0, 0, w, h), 0, .008, e + s * .42, g); const dot = drawing('podotactile', 128, 128, (c) => { c.fillStyle = '#cfc9b8'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#e9e4d4'; for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(16 + i * 32, 16 + k * 32, 9, 0, 7); c.fill(); } }); for (let x = -15.8; x < 15.9; x += .4) { const q = new THREE.PlaneGeometry(.4, .4); q.rotateX(-Math.PI / 2); put(q, plain('#ffffff', { map: dot, roughness: .8 }), x, .006, e + s * .72, g, false); } }
  put(metric(new THREE.BoxGeometry(120, .1, 5.4)), surface('stone', '#5a544c', { rough: 1 }), 0, -1.22, MID, g);
  { const r = rng(9), sl = surface('oak', '#4b3a2c'); for (let x = -30; x < 30; x += .62) for (const z of [NEAR, FAR]) box(.24, .06, 2.2, sl, x, -1.17, z, g).rotation.y = (r() - .5) * .02; for (const z of [NEAR, FAR]) { for (const k of [-.72, .72]) { box(120, .1, .06, steel, 0, -1.11, z + k, g); box(120, .02, .12, dark, 0, -1.11, z + k, g); } } box(120, .1, .09, dark, 0, -1.0, MID, g); }

  // ---------- the corridor and its gates ----------
  const L0 = CX - CW, L1 = CX + CW;
  for (const s of [-1, 1]) put(metric(new THREE.BoxGeometry(.28, CH, CEND + .9)), tileBox, CX + s * (CW + .14), CH / 2, (CEND - .85) / 2 + .05, g).castShadow = false;
  put(metric(new THREE.BoxGeometry(CW * 2 + .56, .3, CEND + .9)), surface('paint', '#e9e6dc'), CX, CH + .15, (CEND - .85) / 2 + .05, g).castShadow = false;
  put(metric(new THREE.BoxGeometry(CW * 2, .1, CEND)), asphalt, CX, -.05, CEND / 2 + .8, g);
  put(metric(new THREE.BoxGeometry(CW * 2 + .5, CH + .3, .2)), tileBox, CX, CH / 2, CEND + .1, g).castShadow = false;
  for (const s of [-1, 1]) for (const [y, h, m] of [[.74, .09, jade], [0, .16, dark]]) box(.012, h, CEND + .8, m, CX + s * (CW - .005), y, CEND / 2 - .4, g);
  { for (const [x, y, w, h] of [[L0 - .07, 0, .14, CH + .1], [L1 + .07, 0, .14, CH + .1]]) rbox(w, h, .05, .012, honey, x, y, -.86, g).castShadow = false; rbox(CW * 2 + .28, .14, .05, .012, honey, CX, CH - .02, -.86, g).castShadow = false; }
  // steps down from the street, behind him, with a street lamp's glow at the top that he has no use for
  { const st = surface('stone', '#cfc8ba'); for (let i = 0; i < 6; i++) put(metric(new THREE.BoxGeometry(CW * 2, .17 * (i + 1), .3)), st, CX, .085 * (i + 1), CEND - 1.35 + i * .29, g); }
  const G = gates(2, 1.1); G.position.set(CX, 0, 3.4); g.add(G);
  for (const x of [-1.1, 0, 1.1]) world.add([CX + x - .1, 0, 2.72], [CX + x + .1, 1.75, 4.08], 'gate');
  // the ticket machine on the right as you come in
  { const q = rbox(.3, 1.7, .8, .03, plain('#27506e', { roughness: .3, clearcoat: .5 }), L1 - .15, 0, 5.3, g); const s = drawing('automate', 256, 256, (c) => { c.fillStyle = '#0d1a26'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#7fd0ff'; c.font = '700 34px Arial'; c.fillText('Billets', 24, 54); c.fillStyle = '#e9f3f8'; c.font = '24px Arial'; ['1 trajet  2,50 €', 'Carnet  20,00 €', 'Hors service'].forEach((t, i) => { c.fillStyle = i < 2 ? '#1d4d6e' : '#7c2a22'; c.fillRect(20, 80 + i * 54, 216, 44); c.fillStyle = '#eef6fa'; c.fillText(t, 32, 111 + i * 54); }); }); board(.42, .42, s, L1 - .303, 1.25, 5.3, g, { ry: -Math.PI / 2, glow: 1.3 }); solid([L1 - .32, 0, 4.88], [L1, 1.72, 5.72]); }
  solid([L0 - .3, 0, .1], [L0, 3, CEND + 1]); solid([L1, 0, .1], [L1 + .3, 3, CEND + 1]); solid([L0, 0, 6.7], [L1, 3, CEND]);
  solid([X0, 0, .12], [L0, 3, .5]); solid([L1, 0, .12], [X1, 3, .5]); solid([X0 - .3, 0, EDGE], [X0 + .06, 3, .5]); solid([X1 - .06, 0, EDGE], [X1 + .3, 3, .5]);
  for (const x of [L0 - .28, L1]) world.add([x, 0, -.86], [x + .28, 3, .5]);
  world.add([X0, -1, EDGE - 5], [X1, 3, EDGE - .02], 'glass');      // the drop to the track

  // ---------- signs, posters and light ----------
  const wall = (x, w, y0, y1, key, W, H, paint, s, frame = honey) => { onWall(x, w + .16, y0 - .08, y1 + .08, frame, g, s, .025); onWall(x, w, y0, y1, plain('#ffffff', { map: drawing(key, W, H, (c) => paint(c, W, H)), roughness: .35, side: THREE.DoubleSide }), g, s, .035); };
  const name = (x, s) => { const [K, w, h] = ['RUE DES MARTYRS', 2.7, .5]; onWall(x, w + .1, 1.55, 2.13, honey, g, s, .026); onWall(x, w, 1.6, 2.08, plain('#ffffff', { map: lettering(K, w, h), roughness: .12, side: THREE.DoubleSide }), g, s, .036); };
  name(-7.2, 1); name(6.9, 1); name(-9, -1); name(1, -1); name(11, -1);
  [[-1.4, 1, 0], [2.4, 1, 1], [11.4, 1, 2], [-13, -1, 3], [-4, -1, 1], [6, -1, 0], [14.2, -1, 2]].forEach(([x, s, i]) => { if (s > 0 && x === -1.4) x = .7; wall(x, s > 0 ? 1.9 : 2.7, .98, 2.55, POSTERS[i][0], 1024, s > 0 ? 850 : 640, POSTERS[i][1], s); });
  // the plan of the lines: coloured spaghetti
  wall(4.55, 1.3, .98, 2.45, 'plan', 768, 900, (c, w, h) => { const r = rng(12); c.fillStyle = '#f4f1e6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b9dbe8'; c.lineWidth = 34; c.beginPath(); c.moveTo(0, h * .72); c.bezierCurveTo(w * .3, h * .85, w * .4, h * .42, w * .7, h * .5); c.bezierCurveTo(w * .9, h * .55, w * .9, h * .8, w, h * .82); c.stroke(); ['#c9372c', '#2f8f80', '#e6b33a', '#5a4a9a', '#3b7fc4', '#d9702a', '#7a9a3a', '#b0578d', '#77604a', '#1f4f7c'].forEach((k) => { let x = r() * w, y = r() < .5 ? 90 : h - 40; const P = [[x, y]]; const dir = y < 200 ? 1 : -1; for (let i = 0; i < 7; i++) { x += (r() - .5) * 300; x = Math.max(30, Math.min(w - 30, x)); y += dir * (h - 150) / 7; P.push([x, y]); } c.strokeStyle = k; c.lineWidth = 8; c.lineJoin = 'round'; c.beginPath(); P.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); for (const p of P) { c.fillStyle = '#fff'; c.lineWidth = 3; c.strokeStyle = '#222'; c.beginPath(); c.arc(...p, 7, 0, 7); c.fill(); c.stroke(); } }); c.fillStyle = '#1c3f7c'; c.fillRect(0, 0, w, 62); c.fillStyle = '#fff'; c.font = '700 36px Arial'; c.fillText('Plan des lignes', 24, 44); }, 1, steel);
  // hung from the roof: which way is out, and which way is north
  const hung = (text, w, x, y, z, ry, bg, fg = '#fff') => { const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; g.add(q); rbox(w, .3, .1, .015, dark, 0, -.15, 0, q); for (const s of [0, 1]) board(w - .04, .26, lettering(text, w, .28, { bg, fg, edge: null, size: .66 }), 0, 0, s ? -.052 : .052, q, { ry: s ? Math.PI : 0, glow: .75 }); for (const s of [-1, 1]) cyl(.012, .012, 1.6, steel, s * w * .4, .14, 0, q, 8); };
  hung('SORTIE', 1.3, -9.9, 2.62, -2.0, Math.PI / 2, '#1c3f7c'); hung('Direction GARE DU NORD  →', 3.2, -5.6, 2.7, -2.2, Math.PI, '#f1efe6', '#1d2a3a'); hung('Direction GARE DU NORD  →', 3.2, 5, 2.7, -2.2, Math.PI, '#f1efe6', '#1d2a3a');
  const lamps = [], tube1 = plain('#fffaf0', { emissive: '#fff3df', emissiveIntensity: 9 }), rail = plain('#e2dfd4', { roughness: .4 }); tube1.userData.dims = true;
  for (const s of [1, -1]) { const z = s > 0 ? -2.75 : -10.45, y = 3.75; box(31, .09, .2, rail, 0, y + .05, z, g).castShadow = false; for (let i = 0; i < 12; i++) { const x = -14.3 + i * 2.6; const t = cyl(.022, .022, 2.2, tube1, x, 0, z, g, 10); t.rotation.z = Math.PI / 2; t.position.set(x, y, z); t.castShadow = false; if (i % 2 === 0) lamps.push({ pos: [x + 1.3, y - .1, z], color: [1, .95, .86], power: 15, r: .22 }); } for (let x = -14; x < 15; x += 4) cyl(.01, .01, .9, steel, x, y + .1, z, g, 6); }
  for (const z of [1.6, 4.6]) { rbox(.9, .05, .2, .02, rail, CX, CH - .05, z, g).castShadow = false; box(.84, .015, .14, tube1, CX, CH - .065, z, g); lamps.push({ pos: [CX, CH - .2, z], color: [1, .95, .86], power: 6, r: .14 }); }

  // ---------- furniture ----------
  const seats = [[-9.0, '#d9702a'], [1.4, '#d9702a'], [9.6, '#d9702a']];
  for (const [x, c] of seats) { const s = shellSeats(5, c); s.position.set(x, 0, -.32); s.rotation.y = Math.PI; g.add(s); world.add([x - 1.4, .3, -.55], [x + 1.4, .43, -.05], 'seat'); world.add([x - 1.4, .5, -.13], [x + 1.4, .8, .1], 'seatback'); world.addHide([x - 1.45, 0, -.62], [x + 1.45, .3, .12], 'seats'); }
  for (const [x, i, c] of [[-1.75, 1, '#8e2430'], [12.7, 2, '#23507a']]) { const v = vending(i, c); v.position.set(x, 0, -.42); v.rotation.y = Math.PI; g.add(v); solid([x - .5, 0, -.8], [x + .5, 1.9, .2]); }
  for (const x of [3.6, -10.3]) { const b = bin(); b.position.set(x, 0, -.35); g.add(b); world.add([x - .2, 0, -.55], [x + .2, 1.1, -.1], 'bin'); }
  { const r = rng(4), T = drawing('ticket', 256, 128, (c) => { c.fillStyle = '#e9e3f0'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#5c3b7a'; c.fillRect(0, 0, 256, 26); c.fillRect(0, 96, 256, 10); c.font = '700 30px Arial'; c.fillText('Ticket t+', 16, 66); }); for (let i = 0; i < 14; i++) { const q = new THREE.PlaneGeometry(.066, .03); q.rotateX(-Math.PI / 2); const m = put(q, plain('#ffffff', { map: T, roughness: .7 }), i < 5 ? CX + (r() - .5) * 2 : -9 + r() * 22, .009, i < 5 ? 2 + r() * 3 : -.6 - r() * 2, g, false); m.rotation.y = r() * 6; } }

  // ---------- people ----------
  const person = (p, x, z, face, o = {}) => { const h = new Human(p); h.root.position.set(x, 0, z); h.yaw = h.faceTo = face * Math.PI / 180; Object.assign(h, o); scene.add(h.root); return h; };
  const agent = person(PEOPLE.agent, -11.5, 1.35, 0, { range: 5, scanAmp: .6, scanRate: .8, walk: 1.05, caughtLine: 'caughtA' });
  const commuter = person(PEOPLE.commuter, 5.7, -2.5, 180, { range: 4, scanAmp: .8, scanRate: .42 });
  const student = person(PEOPLE.student, 9.6, -.32, 180, { range: 4, seat: .44, crouch: .5, blind: true }); student.head.rotation.x = .5;
  const owner = person(PEOPLE.owner, 0, -5.9, 0, { blind: true }); owner.root.visible = false;
  // the accordionist, on a stool, with his case open for coins and, now and then, cats
  const BX = -4.7, busker = person(PEOPLE.busker, BX, -.62, 180, { seat: .46, crouch: .5, scanAmp: .25, scanRate: .5 });
  cyl(.17, .17, .05, M.leather('#5a2f22'), BX, .42, -.6, g, 28); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + .5, l = cyl(.012, .012, .44, steel, BX + Math.sin(a) * .11, 0, -.6 + Math.cos(a) * .11, g, 8); l.rotation.set(Math.cos(a) * -.22, 0, Math.sin(a) * .22); }
  world.add([BX - .28, 0, -1.05], [BX + .28, 1.3, -.05], 'busker');
  const box1 = accordion(); box1.userData.dynamic = true; scene.add(box1);
  const CASE = { x: -3.25, z: -1.15 };
  { const q = new THREE.Group(); q.position.set(CASE.x, 0, CASE.z); q.rotation.y = -.12; g.add(q); const out = M.leather('#2a2320'), inn = M.velvet('#7c1f2c'); box(.72, .015, .5, out, 0, 0, 0, q); box(.68, .012, .46, inn, 0, .015, 0, q); for (const s of [-1, 1]) { box(.02, .22, .5, out, s * .35, 0, 0, q); box(.72, .22, .02, out, 0, 0, s * .24, q); box(.008, .2, .46, inn, s * .336, .015, 0, q); box(.68, .2, .008, inn, 0, .015, s * .226, q); } const lid = new THREE.Group(); lid.position.set(0, .22, .25); lid.rotation.x = .32; q.add(lid); box(.72, .5, .02, out, 0, 0, .06, lid); for (const s of [-1, 1]) box(.02, .5, .07, out, s * .35, 0, .03, lid); box(.72, .02, .07, out, 0, .49, .03, lid); box(.68, .46, .008, inn, 0, .02, .046, lid);
    const r = rng(8), gold = plain('#d9b13b', { metalness: .9, roughness: .3 }), silver = plain('#cfd3d6', { metalness: .9, roughness: .3 }); for (let i = 0; i < 13; i++) cyl(.012, .012, .0025, i % 3 ? gold : silver, (r() - .5) * .5, .028 + (i % 3) * .001, (r() - .5) * .3, q, 16);
    board(.3, .1, lettering('MERCI !', .3, .1, { bg: '#efe6d2', fg: '#7c1f2c', edge: null }), 0, .11, -.256, q, { ry: Math.PI, rough: .8 }); }
  world.add([CASE.x - .38, 0, CASE.z + .22], [CASE.x + .38, .6, CASE.z + .42], 'case'); world.addHide([CASE.x - .4, 0, CASE.z - .3], [CASE.x + .4, .3, CASE.z + .25], 'case');

  // ---------- trains ----------
  const makeTrain = (dir) => { const t = new THREE.Group(), a = metroCar({ front: true, dest: dir > 0 ? 'GARE DU NORD' : 'PONT NEUF' }), b = metroCar({ front: true, dest: 'GARE DU NORD' }); a.position.x = 5.05; b.position.x = -5.05; b.rotation.y = Math.PI; t.add(a, b); t.rotation.y = dir > 0 ? 0 : Math.PI; t.userData.dynamic = true; g.add(t); return { g: t, a, b }; };
  const near = makeTrain(1), far = makeTrain(-1); near.g.position.set(-90, 0, NEAR); far.g.position.set(90, 0, FAR);
  // the second car of a train faces the other way, so its own sliding doors are on the far side: turn them round
  for (const t of [near, far]) t.b.children.forEach(c => { if (c !== t.b.children[0]) c.rotation.y += Math.PI; });
  const STOP = 5.35, DOORS = [-2.6, 2.6].flatMap(d => [STOP + 5.05 + d, STOP - 5.05 + d]);

  const sun = lights(scene, { sun: '#fff1da', sunPos: [2, 14, 3.2], sunAt: [0, 0, 0], sunI: 1.5, hemi: 1.1, sky: '#f4efe2', ground: '#8a8478', shadowSize: 6.5, far: 30, mapSize: game.low ? 1024 : 2048 });

  const state = { phase: 'wait', t: 0, x: -90, v: 0, doors: 0, n: 0 }, other = { t: 14, phase: 'wait', x: 90, v: 0, doors: 0 };
  const level = {
    id: 'metro', scene, world, blockers, camOpts: { floor: 0 },
    spawn: { x: CX, y: 0, z: 5.0, rot: 180 },
    objective: UI.objMetro, humans: [agent, commuter, student], people: [agent, commuter, student, busker, owner], owner, flags: {}, train: state,
    light: { exposure: hour.exposure, sun: [.14, 1, .22], noSun: true, sky: 0, lamps, box: [[-16.4, -1.3, -13.7], [16.4, 5, 8]], cell: .24, probes: [{ pos: [CX, 1.4, 3.4], min: [L0, 0, .3], max: [L1, CH, CEND] }, { pos: [-9, 1.8, -3] }, { pos: [0, 1.8, -3.4] }, { pos: [9, 1.8, -3] }] },
  };
  addMime(game, level, 'mime', { range: 5, roam: [-3, -3.3, 11, -1.25], beats: [{ x: 4.4, z: -1.9, face: 90, act: 'rope', secs: 8, look: -80 }, { x: 8.2, z: -2.6, face: 180, act: 'glassBox', secs: 8, look: -60 }] });

  const beat = [{ x: -6.4, z: -2.0, face: 90, wait: 6 }, { x: -11.7, z: -2.0 }, { x: -11.5, z: 1.35, face: 0, wait: 6 }, { x: -11.7, z: -1.7 }];
  const waiters = () => { commuter.root.visible = commuter.active = true; commuter.setPath([]); commuter.root.position.set(5.7, 0, -2.5); commuter.faceTo = Math.PI; commuter.crouch = 0; student.root.visible = true; student.setPath([]); student.root.position.set(9.6, 0, -.32); student.faceTo = Math.PI; student.crouch = .5; };
  const reset = () => { agent.root.position.set(-6.9, 0, -2.0); agent.yaw = Math.PI / 2; agent.setPath(beat, true); waiters(); };
  reset();

  // ---------- sounds of its own: a waltz with a wheeze in it, and the trains ----------
  let note = 0, beatT = 0, roar = 0;
  const bass = [45, 45, 50, 45, 52, 52, 45, 52], tune = [69, 72, 76, 74, 72, 71, 72, 69, 64, 77, 76, 74, 76, 72, 69, 71, 74, 77, 80, 77, 74, 72, 71, 69], hz = m => 440 * 2 ** ((m - 69) / 12);
  const play = (dt) => {
    const a = game.audio; if (!a?.ctx || !a.on || a.ctx.state !== 'running') return;
    const c = game.camera.position, k = Math.min(1, 2.2 / (1 + Math.hypot(c.x - BX, c.z + .6)));
    if ((beatT -= dt) < 0 && !level.flags.quiet) { beatT += .36; const bar = Math.floor(note / 3) % 8, b = note % 3; if (b === 0) a.tone(hz(bass[bar]), .3, 'sawtooth', .035 * k, .03); else for (const i of [12, 15, 19]) a.tone(hz(bass[bar] + i), .16, 'sawtooth', .010 * k, .02); const m = tune[note % 24]; if (note % 7 !== 5) { a.tone(hz(m), .34, 'sawtooth', .022 * k, .04); a.tone(hz(m) * 1.007, .34, 'square', .010 * k, .04); } note++; }
    if ((roar -= dt) < 0) { roar = .22; for (const s of [state, other]) { const d = Math.max(0, Math.abs(s.x - c.x) - 10), v = s.phase === 'wait' ? 0 : s.v; if (v > .3) { const q = Math.min(1, v / 9) / (1 + d * .06) * (s === other ? .6 : 1); a.noise(.5, 110 + v * 14, .8, 'lowpass', .5 * q, .12); a.noise(.4, 900 + v * 60, 2, 'bandpass', .05 * q, .12); if (s.phase === 'arrive' && v < 6) a.tone(1900 + v * 90, .3, 'sine', .010 * q, .1); } } }
  };

  const drive = (s, dir, stop, stay, gap, on = {}) => (dt) => {
    s.t += dt;
    if (s.phase === 'wait') { s.v = 0; if (s.t > (s.n ? gap : s.first)) { s.phase = 'arrive'; s.x = stop - dir * 62; s.t = 0; on.arrive?.(); } }
    else if (s.phase === 'arrive') { const d = (stop - s.x) * dir; s.v = Math.min(13, Math.max(.35, Math.sqrt(2 * 2.1 * Math.max(d, 0)))); s.x += dir * Math.min(s.v * dt, Math.max(d, 0)); if (d < .02) { s.x = stop; s.v = 0; s.phase = 'open'; s.t = 0; on.open?.(); } }
    else if (s.phase === 'open') { s.doors = Math.min(1, s.doors + dt * 1.6); if (s.t > stay && !s.hold) { s.phase = 'close'; s.t = 0; on.close?.(); } }
    else if (s.phase === 'close') { s.doors = Math.max(0, s.doors - dt * 1.4); if (!s.doors && s.t > 1) { s.phase = 'leave'; s.t = 0; } }
    else if (s.phase === 'leave') { s.v = Math.min(13, s.v + dt * 1.9); s.x += dir * s.v * dt; if ((s.x - stop) * dir > 62) { s.phase = 'wait'; s.t = 0; s.n = (s.n || 0) + 1; on.gone?.(); } }
  };
  state.first = 42; other.first = 24;
  const nearRun = drive(state, 1, STOP, 9, 17, {
    arrive: () => { if (!level.flags.ending) game.say('metroNext', { quiet: true }); },
    open: () => { game.sound('doors'); game.say('metroStep', { quiet: true }); if (commuter.root.visible) commuter.setPath([{ x: 6.6, z: -2.9 }, { x: 7.8, z: -3.5 }, { x: 7.8, z: -5.2, face: 0 }]); student.crouch = 0; student.setPath([{ x: 9.6, z: -1.4 }, { x: 12.4, z: -3 }, { x: 13, z: -5.2, face: 0 }]); },
    close: () => game.sound('doors'),
    gone: () => { if (!level.flags.ending) waiters(); },
  }), farRun = drive(other, -1, -4.6, 8, 26);
  const riders = (dt) => { for (const h of [commuter, student]) if (h.root.position.z < -4.4 && (state.phase === 'leave')) h.root.position.x += state.v * dt; if (state.phase === 'wait') for (const h of [commuter, student]) if (h.root.position.z < -4.4) h.root.visible = false; };

  // ---------- the ending: Théo is getting off ----------
  const board1 = (D) => {
    const P = game.player, X = D + .33; level.flags.ending = true; state.hold = true; game.input.enabled = false; for (const h of level.humans) h.blind = true;
    const inside = new THREE.Vector3(X, 0, -5.05); P.locked = true;
    const steps = [
      { t: 0, fn: () => { game.camShot([D + .3, .5, -2.9], [X - .05, .35, -5.3], { slide: [-.1, 0, -.25] }); P.jumpTo(inside, () => { P.place(X, 0, -5.05, 180); P.posed = true; game.cat.setPose('meerkat', 5); }); } },
      { t: 1.1, fn: () => { P.place(X, 0, -5.05, 180); P.posed = true; game.say('metroIn'); } },
      { t: 3.0, hush: true, fn: () => { owner.root.visible = true; owner.head.rotation.x = .5; owner.root.position.set(X, 0, -5.92); owner.yaw = owner.faceTo = 0; owner.first = true; game.cat.setPose('question', 4); game.camShot([D - .2, .15, -6.12], [X - .03, .19, -5.15], { slide: [.03, .01, 0] }); game.sound('thump'); game.say('metroShoes'); } },
      { t: 5.2, hush: true, fn: () => { owner.head.rotation.x = 0; owner.lookAt = P.pos.clone(); owner.crouch = .22; game.camShot([D + .62, .42, -3.6], [X - .02, .98, -5.8], { slide: [-.05, .1, 0] }); game.cat.setPose('disgust', 4); game.say('metroT1'); } },
      { t: 6.6, fn: () => { owner.reach = 1; } },
      { t: 8.0, hush: true, fn: () => { owner.crouch = 0; owner.reach = 0; owner.lookAt = null; owner.carry = true; game.carry(owner); owner.walk = .9; owner.setPath([{ x: D, z: -2.35, face: 20 }]); game.camShot([D + 1.0, 1.38, -.85], [D, 1.22, -3.2], { slide: [0, .02, .15] }); game.sound('purr'); } },
      { t: 9.6, fn: () => game.say('metroT2') },
      { t: 11.2, hush: true, fn: () => { game.sound('doors'); state.phase = 'close'; state.t = 0; owner.faceTo = 2.35; game.camShot([D - 1.7, 1.28, -1.55], [D + .5, 1.2, -3.1], { slide: [0, .02, 0] }); } },
      { t: 13.4, hush: true, fn: () => { game.cat.setPose('disgust', 4); game.say('metroNorth'); } },
      { t: 17.4, hush: true, fn: () => game.next('home', false, { scene: 'homecoming' }) },
    ];
    game.cutscene(steps);
  };
  level.finale = () => board1(DOORS[1]);

  let t = 0;
  const seen = {}, once = (k, when, fn) => { if (!seen[k] && when) { seen[k] = true; fn(); } };
  const lit = metroLive(game, level, { near, far, state, other });   // headlamps, sparks
  level.update = (dt) => {
    t += dt; const P = game.player, p = P.pos; sun.follow(p.x, p.z - 1.2);
    nearRun(dt); farRun(dt); riders(dt);
    near.g.position.x = state.x; far.g.position.x = other.x; near.g.visible = state.phase !== 'wait'; far.g.visible = other.phase !== 'wait';
    near.a.userData.doors(state.doors); near.b.userData.doors(-state.doors); far.a.userData.doors(other.doors); far.b.userData.doors(-other.doors);
    student.blind = student.crouch > 0 || !!level.flags.ending;
    const v = .5 + .5 * Math.sin(t * 2.9); box1.userData.squeeze(v); box1.position.set(BX, .82, -1.0); box1.rotation.set(.12, Math.PI, Math.sin(t * 1.45) * .04);
    for (const h of level.people) h.update(dt); lit(dt);
    if (game.mode === 'play' && !level.flags.ending) {
      once('gate', p.z < 5.2, () => game.say('metroGate', { quiet: true }));
      once('busk', p.x > -9.4 && p.z < 0, () => game.say('metroBusk', { quiet: true }));
      once('busk2', p.x > -2.4, () => game.say('metroBusk2', { quiet: true }));
      once('phone', p.x > 1.4, () => game.say('metroPhone', { quiet: true }));
      if (state.phase === 'open' && state.doors > .7 && p.z < EDGE + .26) { const D = DOORS.find(d => Math.abs(d - p.x) < .62); if (D != null) board1(D); }
    }
    play(dt);
  };

  level.intro = [
    { t: 0, fn: () => { game.player.posed = true; game.cat.setPose('scorn', 5); game.camShot([CX - .75, .42, 3.55], [CX + .05, .26, 5.1], { slide: [.1, .02, 0] }); } },
    { t: .6, fn: () => game.say('metro1') },
    { t: 3.0, hush: true, fn: () => { game.camShot([-14.6, 2.0, -2.9], [-3, 1.5, -4.2], { slide: [.5, 0, 0] }); game.say('metro2'); } },
    { t: 5.6, hush: true, fn: () => { game.camShot([CX - .5, .62, 6.0], [CX + .1, .35, 2], { slide: [0, 0, -.1] }); game.say('metro3'); game.cat.setPose('meerkat', 5); } },
    { t: 7.4, hush: true, fn: () => { game.player.posed = false; reset(); game.endIntro(); } },
  ];
  level.returned = { from: [CX, 1.2], line: 'backMetro', cam: [CX - .85, 1.35, 6.55] };
  level.afterReturn = () => { reset(); Object.assign(state, { phase: 'wait', t: 12, x: -90, doors: 0 }); };
  level.spots = [['sortie', -9.9, -2.2], ['metromap', 4.55, -.75], ['crisps', -1.75, -1.15], ['tiles', L0 + .3, 1.6]].map(([k, x, z]) => game.judgeSpot(k, x, z, .75));

  // Watch-me-play: under the gate behind her back, below the seats, into the accordion case, and onto the train.
  const atGate = () => agent.pi === 2 && agent.root.position.z > 1.2;
  level.autopilot = [
    { go: [CX + .55, 4.3] }, { go: [CX + .55, .4] }, { go: [CX + .5, -1.1] }, { go: [-9.9, -1.1] }, { go: [-9.5, -.35], sneak: true },
    { until: atGate, sneak: true }, { go: [-7.5, -.4], sneak: true }, { go: [-6.4, -1.9] }, { go: [CASE.x, CASE.z - .7] }, { go: [CASE.x, CASE.z], sneak: true }, { pose: 'curl', for: 4 }, { go: [CASE.x, CASE.z - .7], sneak: true },
    { go: [-.6, -1.6] }, { go: [.6, -.35], sneak: true }, { until: g => state.phase === 'open' && state.t > 2.2, sneak: true }, { go: [1.0, -1.4] }, { go: [2.9, -3.4] }, { go: [2.9, EDGE + .1] }, { wait: 4 },
  ];
  return level;
}
