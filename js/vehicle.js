// The 38: a Paris city bus, inside and out. It faces +z, its doors are on its right (-x), and its floor is at y = .35.
import * as THREE from 'three';
import { M, rng } from './materials.js';
import { surface, plain, metric } from './assets.js';
import { put, box, rbox, cyl, turned, tube, sheet, curve, pillow } from './shapes.js';
import { drawing } from './props.js';
import { now } from './night.js';

export const L = 11, W = 2.5, FLOOR = .35, H = 2.45;   // H: inside height
const V2 = THREE.Vector2, TOP = 2.98, SIDE = W / 2, DOORS = [L / 2 - 1.1, -.4], WHEELS = [L / 2 - 2.3, -L / 2 + 2.2], DOORW = 1.24;
const at = (o, x, y, z, parent, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; parent?.add(o); return o; };
const face = (w, h, mat, x, y, z, parent, ry = 0, shadow = false) => { const m = put(new THREE.PlaneGeometry(w, h), mat, x, y, z, parent, shadow); m.rotation.y = ry; return m; };

// Amber dots on black, like the real displays.
export const dots = (text, w, h, size = .62) => drawing(['dots', text, w, h].join(), 1024, Math.round(1024 * h / w), (g, X, Y) => {
  const c = document.createElement('canvas'), n = Math.round(X / 7), m = Math.round(Y / 7); c.width = n; c.height = m; const q = c.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, n, m); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; let s = m * size; do q.font = `700 ${s}px Arial, sans-serif`; while (q.measureText(text).width > n * .96 && --s > 5); q.fillText(text, n / 2, m * .54);
  const d = q.getImageData(0, 0, n, m).data; g.fillStyle = '#060606'; g.fillRect(0, 0, X, Y); for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const v = d[(y * n + x) * 4] / 255; g.fillStyle = v > .35 ? `rgba(255,168,40,${.5 + v * .5})` : '#15110a'; g.beginPath(); g.arc(x * 7 + 3.5, y * 7 + 3.5, 2.7, 0, 7); g.fill(); }
});
export const display = (text, w, h, x, y, z, parent, ry = 0, glow = 3) => face(w, h, plain('#000000', { emissive: '#ffffff', emissiveMap: dots(text, w, h), emissiveIntensity: glow, roughness: .25 }), x, y, z, parent, ry);

const PAINT = () => plain('#e3e6e1', { roughness: .28, clearcoat: 1, clearcoatRoughness: .06 }), TEAL = c => plain(c || '#1b6f70', { roughness: .28, clearcoat: 1, clearcoatRoughness: .06 }), RUB = () => plain('#111213', { roughness: .75 });

export function shell(o = {}) {
  const g = new THREE.Group(), paint = PAINT(), teal = TEAL(o.color), rub = RUB(), glass = plain('#2a3436', { roughness: .03, transparent: true, opacity: o.inside ? .1 : .42, depthWrite: false, envMapIntensity: 2 }), dark = plain('#0e0f10', { roughness: .5 }), ch = M.chrome();
  // sides, cut for windows, doors and wheels
  for (const s of [-1, 1]) {
    const S = new THREE.Shape(); const z0 = -L / 2 + .14, z1 = L / 2 - .14; S.moveTo(z0, .32); for (const z of WHEELS.slice().reverse()) { S.lineTo(z - .56, .32); S.absarc(z, .5, .56, Math.PI, 0, true); S.lineTo(z + .56, .32); } S.lineTo(z1, .32); S.lineTo(z1, 2.72); S.lineTo(z0, 2.72); S.closePath();
    const cut = (a, b, y0, y1, r = .05) => { const p = new THREE.Path(); p.moveTo(a + r, y0); p.lineTo(b - r, y0); p.quadraticCurveTo(b, y0, b, y0 + r); p.lineTo(b, y1 - r); p.quadraticCurveTo(b, y1, b - r, y1); p.lineTo(a + r, y1); p.quadraticCurveTo(a, y1, a, y1 - r); p.lineTo(a, y0 + r); p.quadraticCurveTo(a, y0, a + r, y0); S.holes.push(p); };
    const bays = []; if (s < 0) { for (const d of DOORS) cut(d - DOORW / 2, d + DOORW / 2, FLOOR - .02, 2.5, .03); bays.push([-5.25, -3.95], [-3.85, -2.45], [-2.35, -1.1], [.3, 1.7], [1.8, 3.2]); } else bays.push([-5.25, -3.95], [-3.85, -2.45], [-2.35, -.95], [-.85, .55], [.65, 2.05], [2.15, 3.45], [3.62, 5.2]);
    const drv = s > 0; for (const [a, b] of bays) { cut(a, b, drv && a > 3.5 ? 1.1 : 1.25, 2.45, .07); const y0 = drv && a > 3.5 ? 1.1 : 1.25; const p = face(b - a, 2.45 - y0, glass, s * (SIDE - .025), (y0 + 2.45) / 2, (a + b) / 2, g, s * Math.PI / 2); if (o.inside) p.material = plain('#dfe9ea', { roughness: .03, transparent: true, opacity: .07, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5 }); if (!(drv && a > 3.5)) box(.028, .02, b - a - .04, rub, s * (SIDE - .02), 2.08, (a + b) / 2, g); }
    const e = new THREE.ExtrudeGeometry(S, { depth: .045, bevelEnabled: false, curveSegments: 18 }); e.rotateY(-Math.PI / 2); // now z runs along the bus and the thickness along -x
    const m = put(e, paint, s > 0 ? SIDE : -SIDE + .045, 0, 0, g); m.receiveShadow = true;
    // the coloured band, black window line, rub rails, lamps
    const strip = (a, b, y, h, mat, d = .004) => box(d, h, b - a, mat, s * (SIDE + d / 2), y, (a + b) / 2, g), runs = s < 0 ? [[-5.36, DOORS[1] - DOORW / 2 - .02], [DOORS[1] + DOORW / 2 + .02, DOORS[0] - DOORW / 2 - .02], [DOORS[0] + DOORW / 2 + .02, 5.36]] : [[-5.36, 5.36]];
    for (const [a, b] of runs) { strip(a, b, 1.1, .055, teal); strip(a, b, 2.5, .2, teal); } for (const [a, b] of [[-5.36, WHEELS[1] - .56], [WHEELS[1] + .56, s < 0 ? DOORS[1] - .64 : WHEELS[0] - .56], ...(s < 0 ? [[DOORS[1] + .64, WHEELS[0] - .56]] : [[WHEELS[0] + .56, 5.36]])]) { strip(a, b, .34, .24, teal); strip(a, b, .6, .03, rub, .014); }
    for (const z of WHEELS) { const a = new THREE.Shape(); a.absarc(0, 0, .6, 0, Math.PI, false); a.absarc(0, 0, .55, Math.PI, 0, true); const q = new THREE.ExtrudeGeometry(a, { depth: .02, bevelEnabled: false, curveSegments: 22 }); q.rotateY(Math.PI / 2); put(q, rub, s > 0 ? SIDE - .002 : -SIDE - .018, .5, z, g); }
    for (const z of [-4.6, -1.7, 1.2, 3.6]) rbox(.012, .035, .09, .004, plain('#d8791c', { roughness: .2 }), s * (SIDE + .006), .78, z, g);
    for (const z of WHEELS) wheel(g, s, z);
  }
  // roof, rounded at the edges, with its air unit
  const sec = curve([[SIDE - .001, 2.7], [SIDE - .02, 2.84], [SIDE - .13, 2.94], [SIDE - .4, 2.975], [0, 3.0], [-SIDE + .4, 2.975], [-SIDE + .13, 2.94], [-SIDE + .02, 2.84], [-SIDE + .001, 2.7]], 32);
  sheet(32, 14, (u, v) => { const p = sec[Math.round(u * 32)], t = v * 2 - 1, e = Math.pow(Math.abs(t), 14); return [p[0] * (1 - e * .1), p[1] - e * .12 * Math.max(0, (p[1] - 2.7) / .3), t * (L / 2 - .02)]; }, plain('#e3e6e1', { roughness: .28, clearcoat: 1, side: THREE.DoubleSide }), g);
  rbox(1.7, .16, 2.4, .07, paint, 0, 2.97, -2.4, g); for (let i = 0; i < 9; i++) box(1.3, .012, .06, dark, 0, 3.13, -3.2 + i * .2, g); rbox(.8, .05, .8, .02, paint, 0, 2.98, 1.6, g);
  // front: a big curved windscreen
  const end = (y0, y1, mat, off = 0, side = 1, k = .15) => { const m = sheet(24, 8, (u, v) => { const x = (u * 2 - 1), y = y0 + (y1 - y0) * v; return [side * x * (SIDE - .002), y, side * (L / 2 + off - k * Math.pow(Math.abs(x), 5) - Math.max(0, y - 1.1) ** 2 * .035)]; }, mat, g); return m; };
  end(.32, 1.02, paint); end(1.02, 1.16, teal); end(2.44, 2.95, plain('#0c0d0e', { roughness: .1, clearcoat: 1 })); const ws = end(1.16, 2.44, plain('#26302f', { roughness: .02, transparent: true, opacity: o.inside ? .08 : .3, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 2 })); ws.castShadow = false;
  box(2.3, .09, .05, rub, 0, .3, L / 2 + .015, g); display('38  QUAI DES LUMIÈRES', 1.9, .27, 0, 2.66, L / 2 - .055, g);
  for (const s of [-1, 1]) {
    for (const [x, r, c] of [[.93, .085, 1], [.73, .065, 1]]) { const c0 = turned([[0, 0], [r, 0], [r + .012, .02], [r + .012, .03], [r, .032], [r * .9, .012], [0, .004]], ch, s * x, .74, L / 2 - .07 - (x > .9 ? .05 : .012), g, 28); c0.rotation.x = Math.PI / 2; const l = put(new THREE.SphereGeometry(r * .95, 22, 10, 0, 7, 0, 1.1), plain('#eef4f6', { roughness: .04, emissive: '#fff3d8', emissiveIntensity: now.lamps ? 24 : 2.2 }), s * x, .74, L / 2 - .1 - (x > .9 ? .05 : .012), g); l.rotation.x = Math.PI / 2; l.scale.y = .6; }
    rbox(.12, .07, .03, .012, plain('#d8791c', { roughness: .15 }), s * 1.08, .6, L / 2 - .1, g);
    tube([[s * (SIDE - .06), 2.55, L / 2 - .15], [s * (SIDE + .1), 2.6, L / 2 + .16], [s * (SIDE + .14), 2.42, L / 2 + .24]], .018, rub, g, 16, 8); rbox(.2, .4, .09, .04, rub, s * (SIDE + .14), 2.02, L / 2 + .24, g); face(.16, .35, M.mirror(), s * (SIDE + .14), 2.22, L / 2 + .193, g, Math.PI);
    tube([[s * .25, 1.17, L / 2 + .02], [s * .55, 1.3, L / 2 + .035], [s * .95, 1.95, L / 2 - .07]], .009, rub, g, 12, 6);
  }
  const plate = drawing('plate', 512, 112, (c) => { c.fillStyle = '#f1f0ea'; c.fillRect(0, 0, 512, 112); c.fillStyle = '#1d3f94'; c.fillRect(0, 0, 42, 112); c.fillRect(470, 0, 42, 112); c.fillStyle = '#17181a'; c.font = '700 84px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MN-038-UT', 256, 60); }); const pl = plain('#ffffff', { map: plate, roughness: .35 }); face(.52, .114, pl, 0, .5, L / 2 + .004, g); face(.52, .114, pl, 0, .95, -L / 2 - .006, g, Math.PI);
  // back
  end(.32, 2.95, paint, 0, -1, .1); face(1.9, .8, o.inside ? plain('#26302f', { roughness: .03, transparent: true, opacity: .15, depthWrite: false }) : plain('#0c0f10', { roughness: .06 }), 0, 1.95, -L / 2 + .02 - .032, g, Math.PI); display('38', .5, .24, .55, 2.6, -L / 2 + .05, g, Math.PI); for (let i = 0; i < 9; i++) box(1.5, .028, .012, dark, 0, .68 + i * .05 - .28, -L / 2 - .004, g);
  for (const s of [-1, 1]) for (const [y, c, e] of [[1.45, '#a51616', .8], [1.25, '#c4641a', 0], [1.05, '#8a1010', .4]]) { const l = turned([[0, 0], [.07, 0], [.066, .02], [0, .032]], plain(c, { roughness: .12, emissive: c, emissiveIntensity: e }), s * 1.08, y, -L / 2 + .035, g, 24); l.rotation.x = -Math.PI / 2; }
  box(W - .1, .1, L - .2, dark, 0, .24, 0, g);                                   // underside
  // doors: two leaves each, glazed from top to bottom
  const doors = []; for (const z of DOORS) { const dg = at(new THREE.Group(), -SIDE + .02, 0, z, g), leaves = []; dg.userData.dynamic = true; for (const s of [-1, 1]) { const lf = at(new THREE.Group(), 0, 0, s * DOORW / 4, dg), w = DOORW / 2 - .008; for (const e of [-1, 1]) rbox(.04, 2.12, .05, .008, rub, 0, FLOOR + .01, e * (w / 2 - .025), lf); for (const [y, h] of [[FLOOR + .01, .1], [2.38, .09]]) box(.04, h, w - .08, rub, 0, y, 0, lf); const p = face(w - .09, 1.95, plain('#2a3436', { roughness: .03, transparent: true, opacity: o.inside ? .1 : .38, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 2 }), 0, 1.42, 0, lf, -Math.PI / 2); p.receiveShadow = false; tube([[.03, 1.0, s * -.2], [.06, 1.05, s * -.2], [.06, 1.75, s * -.2], [.03, 1.8, s * -.2]], .013, plain('#d6a92c', { roughness: .3 }), lf, 16, 8); leaves.push({ lf, s }); } doors.push({ leaves, z }); }
  g.setDoors = k => { for (const d of doors) for (const l of d.leaves) { l.lf.position.z = l.s * (DOORW / 4 + k * .56); l.lf.position.x = -Math.sin(Math.min(1, k * 2.5) * Math.PI / 2) * .075; } };
  return g;
}
export function wheel(g, s, z, side = SIDE) {
  const w = at(new THREE.Group(), s * (side - .17), .5, z, g); w.rotation.z = -s * Math.PI / 2; // y now points outwards
  turned([[.27, -.14], [.44, -.14], [.485, -.11], [.5, -.07], [.5, .07], [.485, .11], [.44, .14], [.3, .14], [.28, .12]], surface('rubber', '#1b1b1c', { rough: 1.1 }), 0, 0, 0, w, 48); turned([[.285, .12], [.27, .1], [.26, .03], [.16, .03], [.14, .07], [.1, .1], [.05, .11], [0, .11]].reverse(), plain('#b9bcbd', { metalness: .85, roughness: .4, side: THREE.DoubleSide }), 0, 0, 0, w, 36);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; cyl(.013, .013, .035, plain('#8f9293', { metalness: .8, roughness: .5 }), Math.cos(a) * .2, .03, Math.sin(a) * .2, w, 8); } cyl(.44, .44, .02, plain('#050505'), 0, -.15, 0, w, 24);
}

const moquette = () => drawing('moquette', 256, 256, (g) => { const r = rng(14); g.fillStyle = '#17484d'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 26; i++) { g.save(); g.translate(r() * 256, r() * 256); g.rotate(r() * 3); g.fillStyle = ['#2c7c80', '#c98f2e', '#8f2f2c', '#0f3338', '#5fa3a0'][i % 5]; g.fillRect(-13, -4, 26, 8); g.restore(); } for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${r() * .13})`; g.fillRect(r() * 256, r() * 256, 1.5, 1.5); } });
export const SEATS = []; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) if (!(s === -1 && (i === 2 || i === 3))) SEATS.push([-4 + i * 1.3, s]);

// The inside, with its floor at y = 0.
export function cabin(o = {}) {
  const g = new THREE.Group(), lin = plain('#c9cdc8', { roughness: .55 }), lin2 = plain('#dfe1db', { roughness: .5 }), pole = plain('#d9a520', { roughness: .24, clearcoat: 1 }), dark = plain('#26292c', { roughness: .6 }), fab = surface('velvet', '#ffffff', { map: moquette(), span: [1.4, 1.4], ns: .6 }), shellM = plain('#3b464a', { roughness: .45 }), IW = W - .11;
  const fl = new THREE.PlaneGeometry(IW, L - .2); fl.rotateX(-Math.PI / 2); put(metric(fl), surface('rubber', '#6f767b'), 0, .001, 0, g, false).receiveShadow = true;
  // lining below and above the windows, coved into the ceiling
  for (const s of [-1, 1]) { const x = s * (SIDE - .055), runs = s < 0 ? [[-5.38, DOORS[1] - .64], [DOORS[1] + .64, DOORS[0] - .64], [DOORS[0] + .64, 5.36]] : [[-5.38, 5.36]]; for (const [a, b] of runs) { rbox(.02, .88, b - a, .006, lin, x, 0, (a + b) / 2, g); box(.045, .03, b - a, dark, x - s * .015, .87, (a + b) / 2, g); for (let z = Math.ceil(a / 1.45) * 1.45; z < b; z += 1.45) box(.006, .86, .006, dark, x - s * .011, .01, z, g); }
    sheet(1, 10, (u, v) => { const t = v * Math.PI / 2; return [s * (SIDE - .06 - (1 - Math.cos(t)) * .34), 2.12 + Math.sin(t) * .3, (u - .5) * (L - .25) * (s > 0 ? -1 : 1)]; }, plain('#dfe1db', { roughness: .5, side: THREE.DoubleSide }), g);
    for (let i = 0; i < 6; i++) { const p = face(1.35, .2, plain('#ffffff', { map: adverts(i + (s > 0 ? 6 : 0)), roughness: .4 }), s * (SIDE - .145), 2.235, -4.6 + i * 1.75, g, 0); p.rotation.set(0, -s * Math.PI / 2, 0); p.rotateX(.62); p.position.y = 2.27; }
    tube([[s * .74, 2.0, -4.9], [s * .74, 2.0, 3.2]], .0165, pole, g, 2, 12); for (let z = -4.6; z < 3.2; z += 1.3) { tube([[s * .74, 2.0, z], [s * .78, 2.38, z]], .012, pole, g, 1, 8); if (Math.abs(z % 2.6) > 1) { const y = 1.97; tube([[s * .74, y, z + .5], [s * .74, y - .1, z + .5]], .009, dark, g, 1, 6); const r = put(new THREE.TorusGeometry(.055, .009, 8, 24), dark, s * .74, y - .165, z + .5, g); r.rotation.y = .3; } }
  }
  const ce = new THREE.PlaneGeometry(1.8, L - .2); ce.rotateX(Math.PI / 2); put(ce, lin2, 0, 2.42, 0, g); for (const s of [-1, 1]) for (let z = -4.5; z < 5; z += 1.5) { rbox(.17, .02, 1.3, .008, plain('#ffffff', { emissive: '#fff4e2', emissiveIntensity: 2.4, roughness: .4 }), s * .5, 2.405, z, g); }
  for (const s of [-1, 1]) for (const z of WHEELS) { // housings over the wheels
    const h = new THREE.CylinderGeometry(.59, .59, .46, 30, 1, false, 0, Math.PI); h.rotateZ(Math.PI / 2); h.rotateX(-Math.PI / 2 + Math.PI / 2); put(metric(h), plain('#5a6569', { roughness: .5, side: THREE.DoubleSide }), s * (SIDE - .28), .5 - FLOOR, z, g); box(.46, .5 - FLOOR, 1.18, plain('#5a6569', { roughness: .5 }), s * (SIDE - .28), 0, z, g); }
  { const z = -L / 2 + .17; rbox(IW, .9, .03, .006, lin, 0, 0, z, g); box(IW, .03, .05, dark, 0, .89, z + .01, g); rbox(IW, .34, .03, .006, lin, 0, 2.08, z, g); for (const s of [-1, 1]) rbox(.14, 1.3, .03, .006, lin, s * (IW / 2 - .07), .85, z, g); } // the back wall, round its window
  // seats: a moulded shell with cushions, hung from the wall on one leg
  for (const [z, s] of SEATS) { const q = at(new THREE.Group(), s * .72, 0, z, g);
    tube([[-s * .12, 0, .02], [-s * .12, .2, .0], [-s * .1, .4, 0]], .024, shellM, q, 10, 10); rbox(.12, .012, .18, .005, shellM, -s * .12, 0, .02, q); tube([[s * .4, .24, 0], [-s * .1, .38, 0]], .02, shellM, q, 2, 8); rbox(.9, .035, .44, .016, shellM, 0, .4, 0, q);
    for (const e of [-1, 1]) { const c = rbox(.42, .06, .42, .028, fab, e * .222, .43, .01, q); c.receiveShadow = true; const b = at(new THREE.Group(), e * .222, .47, -.21, q); b.rotation.x = -.14; rbox(.42, .52, .055, .026, fab, 0, 0, .02, b); rbox(.45, .57, .035, .017, shellM, 0, -.02, -.022, b); tube([[-.15, .53, -.025], [-.13, .6, -.03], [.13, .6, -.03], [.15, .53, -.025]], .0115, pole, b, 18, 8); } }
  for (const [x, z] of [[-.3, -3.35], [0, -.75], [-.45, .35], [.3, 1.85], [-.4, 3.6]]) { cyl(.0175, .0175, 2.42, pole, x, 0, z, g, 14); cyl(.034, .038, .02, dark, x, 0, z, g, 18); if (Math.abs(z) < 2) { rbox(.075, .13, .05, .018, plain('#b3271f', { roughness: .35 }), x, 1.22, z + .03, g); const b = turned([[0, 0], [.016, 0], [.014, .007], [0, .009]], plain('#e9e3d2', { roughness: .3 }), x, 1.29, z + .055, g, 18); b.rotation.x = Math.PI / 2; } }
  for (const z of DOORS) { box(.04, .012, 1.24, plain('#d9a520', { roughness: .6 }), -SIDE + .16, .001, z, g); }
  // the driver's place
  const D = at(new THREE.Group(), 0, 0, L / 2 - 1.35, g); rbox(1.1, 1.0, .04, .01, lin, .66, 0, -.45, D); face(1.1, .95, M.glass(.12), .66, 1.5, -.45, D); rbox(.95, .5, .42, .08, dark, .62, .3, .75, D); sheet(12, 6, (u, v) => [.62 + (u - .5) * .9, .84 + v * .12 - (u - .5) ** 2 * .1, .5 + v * .3], plain('#1b1d1f', { roughness: .7, side: THREE.DoubleSide }), D); const wh = put(new THREE.TorusGeometry(.225, .014, 10, 40), dark, .62, .98, .42, D); wh.rotation.x = -.95; tube([[.62, .98, .42], [.62, .8, .55]], .03, dark, D, 1, 10); for (const a of [.5, 2.6, 4.7]) tube([[.62, .98, .42], [.62 + Math.cos(a) * .22, .98 + Math.sin(a) * .22 * .58, .42 + Math.sin(a) * .22 * .81]], .011, dark, D, 1, 6); rbox(.46, .12, .46, .05, fab, .62, .45, -.02, D); rbox(.46, .62, .1, .045, fab, .62, .55, -.27, D).rotation.x = -.1; rbox(.2, .5, .18, .02, plain('#3a4144', { roughness: .4 }), .05, .7, .1, D); display('38 QUAI', .16, .1, .05, 1.1, .195, D, 0, 2);
  display('PROCHAIN ARRÊT : QUAI DES LUMIÈRES', 1.5, .17, 0, 2.27, 3.75, g, Math.PI); box(1.6, .24, .05, dark, 0, 2.15, 3.78, g);
  const map = drawing('plan', 1024, 96, (c) => { c.fillStyle = '#eef0ec'; c.fillRect(0, 0, 1024, 96); c.strokeStyle = '#1b6f70'; c.lineWidth = 7; c.beginPath(); c.moveTo(40, 62); c.lineTo(984, 62); c.stroke(); ['Rue des Martyrs', 'Opéra', 'Les Halles', 'Pont Neuf', 'Saint-Michel', 'Jardins', 'Quai des Lumières'].forEach((t, i) => { const x = 40 + i * 157; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, 62, 10, 0, 7); c.fill(); c.lineWidth = 5; c.stroke(); c.fillStyle = '#22302f'; c.font = '600 19px Arial'; c.save(); c.translate(x + 2, 44); c.rotate(-.18); c.fillText(t, 0, 0); c.restore(); }); }); const mp = face(1.6, .15, plain('#ffffff', { map, roughness: .4 }), -SIDE + .075, 2.2, DOORS[1], g, Math.PI / 2); mp.rotation.z = 0;
  return g;
}
const adverts = i => drawing('advert' + i % 6, 1024, 152, (c) => { const P = [['#223a5e', '#f0d9a0', 'Musée du Quai · les nocturnes du jeudi'], ['#b8432f', '#fff1dc', 'Le Marché de Minuit, tous les vendredis'], ['#e3d7bd', '#26323a', 'Apprendre le piano, même tard'], ['#2d6152', '#f1ead6', 'Prenez le vélo, prenez votre temps'], ['#d5a13a', '#231d18', 'Festival des Toits · du 3 au 12 juin'], ['#48365c', '#f0dfe6', 'Perdu ? Trouvé ! Le bureau des objets trouvés']][i % 6], r = rng(i + 3); c.fillStyle = P[0]; c.fillRect(0, 0, 1024, 152); c.globalAlpha = .35; for (let k = 0; k < 9; k++) { c.fillStyle = k % 2 ? P[1] : '#000'; c.beginPath(); c.arc(760 + r() * 260, r() * 152, 14 + r() * 50, 0, 7); c.fill(); } c.globalAlpha = 1; c.fillStyle = P[1]; c.font = '600 48px Georgia'; c.textBaseline = 'middle'; c.fillText(P[2], 36, 78, 760); });

// The whole bus as seen from the street. setDoors(0..1) opens both doors.
export function bus(o = {}) { const s = shell(o), c = cabin(); c.position.y = FLOOR; s.add(c); if (now.lamps) headlights(s); return s; }
// After dark: the glow of its lamps, the lit cabin, and the light they throw on the road ahead.
function headlights(s) {
  s.userData.glow = [...[-1, 1].map(q => ({ at: [q * .83, .74, L / 2 + .02], color: [1, .84, .58], k: .55 })), { at: [0, 2.0, 2.5], color: [1, .8, .55], k: .12 }, { at: [0, 2.0, -2.5], color: [1, .8, .55], k: .12 }];
  const g = new THREE.PlaneGeometry(6.4, 13); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: 'varying vec2 u; void main(){ float z = 1. - u.y, x = ( u.x - .5 ) * 2., w = .22 + .75 * z, k = exp( -pow( abs( abs( x ) - .26 ) / ( w * .55 ), 2. ) ) * smoothstep( 0., .06, z ) * pow( 1. - z, 1.4 ) * smoothstep( 1., .7, abs( x ) ); gl_FragColor = vec4( vec3( 1., .86, .62 ) * k * 5., 1. ); }' }));
  m.position.set(0, .012, L / 2 + 6.4); m.rotation.y = 0; m.renderOrder = 1; m.raycast = () => { }; s.add(m);
}
