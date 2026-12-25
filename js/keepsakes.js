// Little things from Yorkshire, lost in Paris, for Pépin to find. Each level has at most a few; the game puts them in by itself.
// To hide another: a row in KEEPSAKES (level, where, which way round), a shape in SHAPES, its words in lines-keepsakes.js, and its
// picture for the record: node tools/keepsake-shots.mjs. tools/record-check.mjs says whether he can reach it.
import * as THREE from 'three';
import { put, rbox, cyl, lathe, tube, sheet, noise2, fuse } from './shapes.js';
import { drawing } from './props.js';
import { plain } from './assets.js';
import { FINDS } from './lines-keepsakes.js';

export const KEEPSAKES = [
  { id: 'caddy', level: 'home', at: [3.08, 1.77, 7.78], rot: 160 },
  { id: 'ball', level: 'lobby', at: [-.98, 0, 11.45], rot: 40 },
  { id: 'rock', level: 'street', at: [3.55, 0, -3.72], rot: 25 },
  { id: 'peas', level: 'office', at: [17.6, 0, -.5], rot: 205 },
  { id: 'ticket', level: 'metro', at: [14.9, 0, -.95], rot: 195 },
  { id: 'pudding', level: 'boulangerie', at: [-3.93, 1.54, 8.55], rot: 90 },
  { id: 'rose', level: 'gare', at: [.9, 0, -28.4], rot: 20 },
  { id: 'guide', level: 'quai', at: [12.7, 1.34, 8.2], rot: 190 },
  { id: 'pie', level: 'toits', at: [-2.2, 1.35, -34.4], rot: 30 },
];

const label = (key, w, h, paint) => plain('#ffffff', { map: drawing('souvenir-' + key, w, h, paint), roughness: .45 });
const words = (c, t, x, y, font, colour, width) => { c.font = font; c.fillStyle = colour; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y, width); };
const SERIF = '"Cormorant Garamond", Georgia, serif', SANS = 'Oswald, Impact, sans-serif';

// Everything stands on y = 0 and faces +z.
export const SHAPES = {
  caddy(g) {
    const tin = plain('#1f4a36', { metalness: .55, roughness: .34 }), gold = plain('#c9a24c', { metalness: .9, roughness: .3 });
    rbox(.1, .125, .1, .008, tin, 0, 0, 0, g); rbox(.106, .03, .106, .007, tin, 0, .122, 0, g); cyl(.012, .016, .012, gold, 0, .152, 0, g);
    for (const y of [.006, .118]) rbox(.1025, .004, .1025, .002, gold, 0, y, 0, g);
    const m = label('the', 256, 320, (c) => {
      c.fillStyle = '#efe3c4'; c.fillRect(0, 0, 256, 320); c.strokeStyle = '#8a2a24'; c.lineWidth = 8; c.strokeRect(12, 12, 232, 296); c.lineWidth = 2; c.strokeRect(24, 24, 208, 272);
      words(c, 'TEA', 128, 112, `700 92px ${SANS}`, '#8a2a24'); words(c, 'STRONG', 128, 186, `600 34px ${SANS}`, '#24402f'); words(c, 'No milk first', 128, 244, `italic 600 32px ${SERIF}`, '#4a3a28', 190);
    });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; put(new THREE.PlaneGeometry(.076, .095), m, Math.sin(a) * .0506, .062, Math.cos(a) * .0506, g, false).rotation.y = a; }
  },
  ball(g) {
    const R = .037, red = plain('#7c1a1c', { roughness: .32, clearcoat: .5 }), thread = plain('#e9dfc6', { roughness: .8 });
    const b = new THREE.Group(); b.position.y = R; b.rotation.set(.5, 0, .35); g.add(b); put(new THREE.SphereGeometry(R, 40, 28), red, 0, 0, 0, b);
    const ring = put(new THREE.TorusGeometry(R, .0011, 6, 64), red, 0, 0, 0, b); ring.rotation.x = Math.PI / 2;
    for (const y of [-.0062, -.0036, .0036, .0062]) for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2, r = Math.sqrt(R * R - y * y); const s = rbox(.0026, .0009, .0011, .0004, thread, Math.sin(a) * r, y, Math.cos(a) * r, b); s.rotation.set(0, a + .35, 0); }
  },
  rock(g) {
    const L = .2, r = .0135, s = new THREE.Group(); s.position.y = r; s.rotation.z = Math.PI / 2; g.add(s);
    const side = plain('#ffffff', { map: drawing('souvenir-rock', 256, 1024, (c) => { // round is across, along is up
      c.fillStyle = '#ee6a98'; c.fillRect(0, 0, 256, 1024); for (let i = 0; i < 4; i++) { c.fillStyle = '#fff0f2'; c.fillRect(i * 64, 0, 16, 1024); }
      c.fillStyle = '#fbf4e4'; c.fillRect(0, 300, 256, 430); for (const x of [64, 192]) { c.save(); c.translate(x, 515); c.rotate(Math.PI / 2); words(c, 'SCARBOROUGH', 0, -14, `700 62px ${SANS}`, '#b3203f', 400); words(c, 'a present from', 0, 34, `italic 600 34px ${SERIF}`, '#24402f'); c.restore(); }
    }), roughness: .2, clearcoat: .8 });
    const end = plain('#ffffff', { map: drawing('souvenir-rock-bout', 256, 256, (c) => { c.fillStyle = '#f07aa4'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#fff6ee'; c.beginPath(); c.arc(128, 128, 100, 0, 7); c.fill(); const t = 'SCARBOROUGH'; for (let i = 0; i < t.length; i++) { const a = (i - 5) / 11 * 5.9; c.save(); c.translate(128 + Math.sin(a) * 78, 128 - Math.cos(a) * 78); c.rotate(a); words(c, t[i], 0, 0, '700 36px Arial', '#c22a4e'); c.restore(); } c.fillStyle = '#e0557f'; c.beginPath(); c.arc(128, 128, 34, 0, 7); c.fill(); }), roughness: .25, clearcoat: .6 });
    put(new THREE.CylinderGeometry(r, r, L, 28, 1, true), side, 0, 0, 0, s).rotation.y = -.5; for (const k of [1, -1]) { const e = put(new THREE.CircleGeometry(r, 28), end, 0, k * L / 2, 0, s); e.rotation.x = -k * Math.PI / 2; }
    const wrap = plain('#ffffff', { transparent: true, opacity: .13, roughness: .08, side: THREE.DoubleSide, depthWrite: false }); put(new THREE.CylinderGeometry(r * 1.07, r * 1.07, L * .8, 20, 1, true), wrap, 0, -.012, 0, s, false);
    lathe([[r * 1.05, 0], [.004, -.012], [.017, -.034]], wrap, 0, -L * .4 - .012, 0, s, 14);
  },
  peas(g) {
    const steel = plain('#c7c9c8', { metalness: .9, roughness: .28 }), R = .037, H = .108;
    lathe([[0, .004], [R - .003, .004], [R - .001, 0], [R + .001, .001], [R + .001, .005], [R, .007], [R, H - .007], [R + .001, H - .005], [R + .001, H - .001], [R - .001, H], [R - .003, H - .004], [R * .7, H - .004], [R * .68, H - .005], [0, H - .005]], steel, 0, 0, 0, g, 44);
    const m = label('pois', 768, 256, (c) => {
      c.fillStyle = '#2f6b35'; c.fillRect(0, 0, 768, 256); c.fillStyle = '#f0e6c8'; c.fillRect(0, 0, 768, 22); c.fillRect(0, 234, 768, 22);
      for (const x of [192, 576]) { c.fillStyle = '#f0e6c8'; c.beginPath(); c.ellipse(x, 116, 150, 78, 0, 0, 7); c.fill(); words(c, 'MUSHY', x, 88, `700 62px ${SANS}`, '#1f4a26'); words(c, 'PEAS', x, 146, `700 62px ${SANS}`, '#a5302a'); }
      for (const x of [0, 384, 768]) for (const [a, b, r] of [[0, 110, 34], [-34, 150, 26], [34, 150, 26], [0, 176, 24]]) { c.fillStyle = '#86b04a'; c.beginPath(); c.arc(x + a, b, r, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x + a - r * .3, b - r * .3, r * .25, 0, 7); c.fill(); }
    });
    const w = put(new THREE.CylinderGeometry(R + .0008, R + .0008, H - .02, 44, 1, true), m, 0, H / 2, 0, g); w.rotation.y = Math.PI / 2;
  },
  ticket(g) {
    const W = .115, H = .062, m = label('billet', 736, 400, (c) => {
      c.fillStyle = '#d8b56a'; c.fillRect(0, 0, 736, 400); c.fillStyle = '#7e2b25'; c.fillRect(0, 150, 736, 100);
      words(c, 'SINGLE', 368, 60, `700 64px ${SANS}`, '#2a2118'); words(c, 'LEEDS to SKIPTON', 368, 202, `700 68px ${SANS}`, '#f3e3b8', 690); words(c, 'Third class. Cats free.', 368, 300, `italic 600 50px ${SERIF}`, '#2a2118', 660); words(c, '0048', 660, 366, '700 34px Arial', '#2a2118'); words(c, '0048', 76, 366, '700 34px Arial', '#2a2118');
      c.fillStyle = '#241f1a'; c.beginPath(); c.moveTo(736, 40); c.arc(736, 60, 26, -1.57, 1.57, true); c.fill();
    });
    rbox(W, .0022, H, .001, plain('#caa85e', { roughness: .85 }), 0, 0, 0, g); put(new THREE.PlaneGeometry(W - .001, H - .001), m, 0, .0024, 0, g, false).rotation.x = -Math.PI / 2;
  },
  pudding(g) {
    const n = noise2(21), S = 72, bake = drawing('souvenir-pudding', 512, 256, (c) => { const q = c.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#d9a24a'); q.addColorStop(.36, '#c98632'); q.addColorStop(.5, '#6f3a12'); q.addColorStop(.62, '#a9641f'); q.addColorStop(1, '#8a4f1a'); c.fillStyle = q; c.fillRect(0, 0, 512, 256); for (let i = 0; i < 900; i++) { const x = (i * 97.3) % 512, y = (i * 53.7) % 256; c.fillStyle = `rgba(${i % 3 ? '70,34,10' : '240,190,100'},${.05 + (i % 7) * .012})`; c.beginPath(); c.ellipse(x, y, 3 + i % 9, 2 + i % 5, i, 0, 7); c.fill(); } });
    // from the middle of the hollow, up over the risen rim, and down the outside
    const prof = [[0, .016], [.018, .015], [.03, .021], [.038, .042], [.045, .058], [.053, .062], [.058, .055], [.055, .04], [.047, .02], [.04, .004], [.03, 0], [0, 0]], C = new THREE.SplineCurve(prof.map(p => new THREE.Vector2(...p)));
    const m = sheet(S, 40, (u, v) => { const t = 1 - v, p = C.getPoint(t), a = u * Math.PI * 2, X = Math.cos(a), Z = Math.sin(a), k = Math.sin(Math.min(1, t * 1.25) * Math.PI), h = 1 + k * n(X * 1.7 + 4, Z * 1.7) * .34, r = Math.max(0, p.x) * (1 + k * n(X * 2.4, Z * 2.4 + 9) * .16); return [X * r, Math.max(0, p.y) * h + k * n(X * 7, Z * 7 + t * 8) * .0025, Z * r]; }, plain('#ffffff', { map: bake, roughness: .55, side: THREE.DoubleSide }), g);
    const uv = m.geometry.attributes.uv, geo = new THREE.PlaneGeometry(1, 1, S, 40).attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, geo.getX(i), geo.getY(i));
  },
  rose(g) {
    const petal = plain('#f7f3e8', { roughness: .6, side: THREE.DoubleSide }), green = plain('#3f6a37', { roughness: .65, side: THREE.DoubleSide }), head = new THREE.Group(); head.position.set(-.052, .03, 0); head.rotation.z = 1.1; g.add(head);
    const leafy = (w, l, cup, mat, parent) => sheet(10, 12, (u, v) => { const s = (u - .5) * 2, half = w * Math.pow(Math.sin(Math.PI * Math.min(.98, .1 + v * .88)), .6), curl = Math.max(0, v - .72) * l * 1.1; return [s * half, v * l - curl * .5, cup * (Math.sin(v * 2.3) - .15 * s * s * 2.2) + curl]; }, mat, parent);
    for (const [k, w, l, open, cup, dy] of [[3, .011, .034, .02, .004, .004], [4, .015, .036, .18, .008, .003], [5, .02, .038, .46, .012, .001], [6, .023, .038, .85, .013, -.001], [7, .025, .036, 1.2, .011, -.003]]) for (let i = 0; i < k; i++) { const a = new THREE.Group(); a.rotation.y = i / k * Math.PI * 2 + k; head.add(a); const p = leafy(w, l, cup, petal, a); p.rotation.x = open; p.position.set(0, dy, .003); }
    for (let i = 0; i < 5; i++) { const a = new THREE.Group(); a.rotation.y = i * 1.2566; head.add(a); const p = leafy(.005, .03, .004, green, a); p.rotation.x = 1.75; p.position.set(0, -.005, .003); } put(new THREE.SphereGeometry(.008, 16, 12), green, 0, -.007, 0, head);
    tube([[-.06, .026, 0], [-.02, .008, .004], [.05, .005, -.004], [.12, .004, .006]], .0026, green, g, 24, 8);
    for (const [x, r] of [[.02, .7], [.06, -2.5], [.085, .9]]) { const l = leafy(.014, .04, .004, green, g); l.position.set(x, .007, 0); l.rotation.set(1.45, 0, r, 'YXZ'); l.rotation.y = r; }
  },
  pie(g) {
    const crust = plain('#a8652a', { roughness: .48 }), dark = plain('#8a4d1e', { roughness: .5 }), leaf = plain('#93531f', { roughness: .5, side: THREE.DoubleSide }), jelly = plain('#d9b878', { roughness: .15, clearcoat: .6 });
    lathe([[0, 0], [.038, 0], [.041, .004], [.043, .018], [.0415, .032], [.043, .036]], crust, 0, 0, 0, g, 40); lathe([[.043, .036], [.04, .0405], [.03, .044], [.012, .0465], [.006, .0462], [.005, .043], [0, .043]], crust, 0, 0, 0, g, 40);
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, c = put(new THREE.SphereGeometry(.0056, 12, 9), i % 2 ? crust : dark, Math.sin(a) * .042, .0385, Math.cos(a) * .042, g); c.scale.set(1, .8, 1.35); c.rotation.y = a + Math.PI / 2; }   // the crimped edge
    put(new THREE.CylinderGeometry(.0052, .0052, .001, 16), jelly, 0, .0436, 0, g); const ring = put(new THREE.TorusGeometry(.0075, .0022, 8, 24), dark, 0, .0462, 0, g); ring.rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) { const l = sheet(6, 8, (u, v) => { const s = (u - .5) * 2, h = .0062 * Math.sin(Math.PI * Math.min(.98, .08 + v * .9)); return [s * h, .002 * (1 - s * s), v * .019]; }, leaf, g); const a = i / 3 * Math.PI * 2 + .4; l.position.set(Math.sin(a) * .012, .0472, Math.cos(a) * .012); l.rotation.set(.14, a, 0, 'YXZ'); }   // pastry leaves
  },
  guide(g) {
    const W = .105, D = .155, T = .016, cover = plain('#b5472c', { roughness: .7 }), page = plain('#e8dcc0', { roughness: .95 });
    rbox(W, .002, D, .0008, cover, 0, 0, 0, g); rbox(W - .005, T - .004, D - .006, .001, page, .001, .002, 0, g); rbox(W, .002, D, .0008, cover, 0, T - .002, 0, g); rbox(.003, T, D, .001, cover, -W / 2 + .001, 0, 0, g);
    const m = label('guide', 420, 620, (c) => {
      c.fillStyle = '#b5472c'; c.fillRect(0, 0, 420, 620); c.fillStyle = '#efe4c8'; c.fillRect(24, 24, 372, 210); words(c, 'THE DALES', 210, 88, `700 78px ${SANS}`, '#24402f', 340); words(c, 'on Foot', 210, 170, `italic 600 76px ${SERIF}`, '#24402f');
      const q = c.createLinearGradient(0, 258, 0, 596); q.addColorStop(0, '#a9c0c8'); q.addColorStop(.5, '#e9dcb0'); c.fillStyle = q; c.fillRect(24, 258, 372, 338); for (const [y, k, f, s] of [[430, '#7d8f6a', .016, 0], [480, '#6f8a4a', .013, 2], [530, '#4f7038', .012, 4]]) { c.fillStyle = k; c.beginPath(); c.moveTo(24, 596); for (let x = 24; x <= 396; x += 6) c.lineTo(x, y + Math.sin(x * f + s) * 24); c.lineTo(396, 596); c.fill(); }
      c.strokeStyle = '#d9d2bd'; c.lineWidth = 5; c.beginPath(); c.moveTo(150, 596); c.bezierCurveTo(260, 550, 120, 510, 236, 440); c.stroke();
    });
    put(new THREE.PlaneGeometry(W - .003, D - .002), m, 0, T + .0004, 0, g, false).rotation.x = -Math.PI / 2;
  },
};

export function keepsake(id) { const g = new THREE.Group(); SHAPES[id](g); return fuse(g); }

// A small star of light that comes and goes, so something the size of a teabag can be noticed from across a room.
const star = () => drawing('souvenir-lueur', 128, 128, (c) => { c.clearRect(0, 0, 128, 128); const q = c.createRadialGradient(64, 64, 0, 64, 64, 60); q.addColorStop(0, 'rgba(255,248,224,1)'); q.addColorStop(.12, 'rgba(255,236,184,.7)'); q.addColorStop(.4, 'rgba(255,220,150,.12)'); q.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); c.fillStyle = 'rgba(255,250,232,.9)'; for (const [a, b] of [[60, 1.6], [1.6, 60]]) { c.beginPath(); c.moveTo(64 - a, 64); c.lineTo(64, 64 - b); c.lineTo(64 + a, 64); c.lineTo(64, 64 + b); c.fill(); } });

// Puts whatever is still to be found into a level: the thing itself, its glint, and the spot where he can pick it up.
export function hide(game, level, id, found) {
  for (const k of KEEPSAKES) {
    if (k.level !== id || found.has(k.id)) continue;
    const g = keepsake(k.id), pos = new THREE.Vector3(...k.at); g.position.copy(pos); g.rotation.y = k.rot * Math.PI / 180; g.userData.dynamic = true; level.scene.add(g);
    const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: star(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); glint.position.set(pos.x, pos.y + .1, pos.z); glint.userData.dynamic = true; level.scene.add(glint);
    const spot = { pos, r: .5, label: FINDS[k.id].label, once: true, used: false, keepsake: k.id, fn: () => { g.visible = glint.visible = false; game.keep(k.id); } };
    glint.onBeforeRender = () => { glint.material.opacity = Math.pow(Math.max(0, Math.sin(performance.now() / 700 + pos.x)), 6); };
    glint.scale.setScalar(.22); (level.spots ||= []).push(spot);
  }
}
