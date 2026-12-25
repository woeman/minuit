// The one picture in France that Pépin approves of: a painted travel poster of the Yorkshire Dales.
// Théo brought it back from the same holiday he brought Pépin back from. It stands on his record cabinet and hangs in his office window.
import * as THREE from 'three';
import { drawing, rbox } from './props.js';
import { put } from './shapes.js';
import { plain } from './assets.js';
import { M } from './materials.js';

const W = 700, H = 1000;
export const dales = () => drawing('yorkshire', W, H, (c) => {
  let n = 11; const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const S = 800;   // the picture; the words go underneath
  const sky = c.createLinearGradient(0, 0, 0, 430); sky.addColorStop(0, '#8fb0bf'); sky.addColorStop(.6, '#d9d3b8'); sky.addColorStop(1, '#f0d9a6'); c.fillStyle = sky; c.fillRect(0, 0, W, S);
  // cloud, because it is Yorkshire
  for (const [x, y, w, a] of [[150, 90, 260, .75], [470, 60, 330, .8], [600, 170, 240, .6], [260, 210, 300, .45]]) { c.fillStyle = `rgba(240,238,228,${a})`; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(x + (i - 3) * w / 7, y + (r() - .5) * 26, w / 6, 24 + r() * 16, 0, 0, 7); c.fill(); } }
  // fells, one behind the other
  const hill = (y, k, amp, f, s) => { c.fillStyle = k; c.beginPath(); c.moveTo(0, S); for (let x = 0; x <= W; x += 10) c.lineTo(x, y + Math.sin(x * f + s) * amp + Math.sin(x * f * 2.3 + s * 2) * amp * .3); c.lineTo(W, S); c.fill(); };
  c.fillStyle = '#7f93a0'; c.beginPath(); c.moveTo(0, 380); c.lineTo(180, 330); c.lineTo(260, 268); c.lineTo(440, 258); c.lineTo(500, 292); c.lineTo(620, 340); c.lineTo(W, 352); c.lineTo(W, S); c.lineTo(0, S); c.fill();
  hill(390, '#7d8f6a', 26, .008, 1); hill(450, '#6f8a4a', 30, .007, 3.4); hill(540, '#86a04e', 26, .006, .6); hill(650, '#5f8040', 22, .006, 2.4);
  // dry stone walls
  const wall = (p, w) => { for (let i = 0; i < p.length - 1; i++) { const [x0, y0] = p[i], [x1, y1] = p[i + 1], m = Math.hypot(x1 - x0, y1 - y0) / (w * .9); for (let k = 0; k < m; k++) { const t = k / m; c.fillStyle = ['#8d8a7e', '#a5a092', '#77756b'][(r() * 3) | 0]; c.beginPath(); c.ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + (r() - .5) * w * .7, w * .62, w * .4, 0, 0, 7); c.fill(); } } };
  wall([[0, 470], [170, 452], [330, 470], [520, 440], [700, 452]], 7); wall([[330, 470], [300, 560], [210, 655]], 9); wall([[520, 440], [560, 540], [690, 610]], 9); wall([[0, 690], [210, 655], [460, 690], [700, 660]], 15);
  // a field barn, and sheep who speak English
  c.fillStyle = '#9a9382'; c.fillRect(430, 498, 92, 56); c.fillStyle = '#7d7768'; c.fillRect(522, 498, 40, 56); c.fillStyle = '#5d5c5a'; c.beginPath(); c.moveTo(420, 500); c.lineTo(446, 464); c.lineTo(546, 464); c.lineTo(572, 500); c.fill(); c.fillStyle = '#2f2b26'; c.fillRect(462, 518, 22, 36);
  for (const [x, y, s] of [[120, 560, .8], [170, 585, .9], [250, 520, .6], [620, 640, 1], [380, 610, .9], [90, 740, 1.7], [560, 750, 1.8]]) { c.fillStyle = '#f0ebdc'; c.beginPath(); c.ellipse(x, y, 21 * s, 13 * s, 0, 0, 7); c.fill(); c.fillStyle = '#2a2724'; c.beginPath(); c.ellipse(x - 21 * s, y - 5 * s, 7 * s, 6 * s, .4, 0, 7); c.fill(); for (const k of [-11, -4, 7, 13]) c.fillRect(x + k * s, y + 9 * s, 3 * s, 12 * s); }
  c.fillStyle = '#efe6cf'; c.fillRect(0, S, W, H - S); c.fillStyle = '#24402f'; c.textAlign = 'center'; c.textBaseline = 'middle';
  let s = 150; do c.font = `600 ${s--}px "Oswald", Impact, sans-serif`; while (c.measureText('YORKSHIRE').width > 600); c.fillText('YORKSHIRE', W / 2, 890);
  c.font = 'italic 500 34px "Cormorant Garamond", Georgia, serif'; c.fillText('The Dales', W / 2, 968);
  c.strokeStyle = '#efe6cf'; c.lineWidth = 34; c.strokeRect(0, 0, W, H);
});

// w: width in metres. frame: a little standing picture frame instead of a bare poster.
export function dalesPicture(w, { frame = false } = {}) {
  const g = new THREE.Group(), h = w * H / W;
  if (frame) rbox(w + .024, h + .024, .014, .004, M.darkWood('#b08a70'), 0, 0, -.009, g);
  else rbox(w + .01, h + .01, .006, .002, plain('#efe6cf', { roughness: .9 }), 0, 0, -.005, g);
  put(new THREE.PlaneGeometry(w, h), plain('#ffffff', { map: dales(), roughness: .6 }), 0, h / 2 + (frame ? .012 : .005), .0005, g, false);
  return g;
}
