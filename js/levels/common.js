// Pieces shared by the levels: light, signs, Paris street furniture, building fronts and the bus.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { box, rbox, cyl, lathe } from '../props.js';
import { M, std, stoneTex, rng, tex } from '../materials.js';

export function lights(scene, o = {}) {
  const hemi = new THREE.HemisphereLight(o.sky || '#dfe8f0', o.ground || '#6b5240', o.hemi ?? .9);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(o.sun || '#ffe2b8', o.sunI ?? 2.6);
  sun.position.set(...(o.sunPos || [-4, 9, -8]));
  sun.target.position.set(...(o.sunAt || [3, 0, 3]));
  sun.castShadow = true;
  const S = o.shadowSize || 9;
  Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: .5, far: 40 });
  sun.shadow.mapSize.set(o.mapSize || 2048, o.mapSize || 2048);
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  return { hemi, sun };
}

export function sign(text, o = {}) {
  const w = o.w || 2, h = o.h || .4;
  let map = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w);
    const g = c.getContext('2d');
    g.fillStyle = o.bg || '#1f3a2f'; g.fillRect(0, 0, c.width, c.height);
    if (o.border !== false) { g.strokeStyle = o.fg || '#e8d9a8'; g.lineWidth = c.height * .05; g.strokeRect(c.height * .08, c.height * .08, c.width - c.height * .16, c.height - c.height * .16); }
    g.fillStyle = o.fg || '#e8d9a8'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `${o.weight || 600} ${Math.round(c.height * (o.size || .5))}px ${o.font || '"Cormorant Garamond", Georgia, serif'}`;
    g.fillText(text, c.width / 2, c.height * .53);
    map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std(o.bg || '#1f3a2f', { map, roughness: .5, emissive: o.glow ? '#ffffff' : '#000000', emissiveMap: o.glow ? map : null, emissiveIntensity: o.glow || 0 }));
  if (map) m.material.color.set('#ffffff');
  return m;
}

// A Haussmann building front: stone, tall windows, iron balconies on the 2nd and 5th floors, a zinc mansard.
export function facade(w, o = {}) {
  const g = new THREE.Group(), floors = o.floors || 6, fh = 3.2, ground = 4.2, H = ground + (floors - 1) * fh;
  const r = rng(o.seed || 5);
  const stone = std('#d9cdb4', { map: tex(stoneTex(), w / 2, H / 2), roughness: .9 });
  box(w, H, .6, stone, 0, 0, -.3, g);
  const glass = std('#28323b', { roughness: .15, metalness: .3 });
  const frame = std('#eee8dc', { roughness: .5 });
  const iron = M.iron();
  const cols = Math.max(2, Math.floor(w / 1.7));
  const step = w / cols;
  // windows (instanced to keep draw calls down)
  const winGeo = new THREE.BoxGeometry(1, 1, .1);
  const wins = [], frames = [], rails = [];
  for (let f = 1; f < floors; f++) {
    const y = ground + (f - 1) * fh + .5, wh = f === floors - 1 ? 1.6 : 2.2;
    for (let c = 0; c < cols; c++) {
      const x = -w / 2 + step * (c + .5);
      wins.push([x, y + wh / 2, .02, .95, wh]);
      frames.push([x, y + wh + .12, .06, 1.25, .18]);
      if (f === 2 || f === floors - 2 || r() < .3) rails.push([x, y + .5, .25, f === 2 || f === floors - 2 ? step : 1.2]);
    }
  }
  const inst = (list, geo, mat, fn) => { const im = new THREE.InstancedMesh(geo, mat, list.length); const m4 = new THREE.Matrix4(); list.forEach((e, i) => { fn(m4, e); im.setMatrixAt(i, m4); }); im.castShadow = true; im.receiveShadow = true; g.add(im); return im; };
  inst(wins, winGeo, glass, (m, [x, y, z, ww, hh]) => m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(ww, hh, 1)));
  inst(frames, new RoundedBoxGeometry(1, 1, 1, 2, .05), frame, (m, [x, y, z, ww, hh]) => m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(ww, hh, .12)));
  inst(rails, new THREE.BoxGeometry(1, .9, .04), std('#151515', { roughness: .5, transparent: true, opacity: .85 }), (m, [x, y, z, ww]) => m.compose(new THREE.Vector3(x, y + .45, z + .2), new THREE.Quaternion(), new THREE.Vector3(ww, 1, 1)));
  inst(rails, new THREE.BoxGeometry(1, .08, .55), stone, (m, [x, y, z, ww]) => m.compose(new THREE.Vector3(x, y - .04, z), new THREE.Quaternion(), new THREE.Vector3(ww, 1, 1)));
  // cornice bands
  for (const f of [1, 2, floors - 1]) box(w + .1, .14, .2, stone, 0, ground + (f - 1) * fh - .1, .05, g);
  // zinc mansard with dormers and chimneys
  const zinc = std('#6f7a85', { roughness: .45, metalness: .4 });
  const mans = rbox(w, 2.4, 2.2, .05, zinc, 0, H, -1.0, g); mans.scale.set(1, 1, 1); mans.rotation.x = .35; mans.position.z = -.2;
  for (let c = 0; c < cols; c++) rbox(.9, 1.1, .7, .05, frame, -w / 2 + step * (c + .5), H + .5, .25, g);
  for (let i = 0; i < 3; i++) box(.5, 1.2, .5, std('#b0563b'), -w / 2 + .8 + r() * (w - 1.6), H + 2, -1.2, g);
  // ground floor: door or shopfront
  if (o.shop) {
    const s = o.shop;
    box(w - .4, 3.1, .3, std(s.color || '#22382d', { roughness: .4 }), 0, 0, .12, g);
    box(w - 1.2, 2.3, .05, std('#2f3a40', { roughness: .1, metalness: .4, emissive: s.lit ? '#a8763a' : '#000', emissiveIntensity: s.lit ? .35 : 0 }), 0, .3, .29, g);
    const sg = sign(s.name, { w: w - .6, h: .55, bg: s.color || '#22382d', fg: s.fg || '#e8d9a8', size: .55 });
    sg.position.set(0, 3.05, .3); g.add(sg);
    if (s.awning) {
      const aw = new THREE.Mesh(new THREE.BoxGeometry(w - .5, .04, 1.4), std(s.awning, { roughness: .9 }));
      aw.position.set(0, 3.0, .95); aw.rotation.x = .28; aw.castShadow = true; g.add(aw);
    }
  } else {
    box(w, ground - .2, .05, std('#cbbfa6', { map: tex(stoneTex(), w / 2, 2) }), 0, 0, .01, g);
  }
  g.userData.height = H;
  return g;
}

export function streetLamp() {
  const g = new THREE.Group(), iron = std('#1f2b27', { roughness: .5, metalness: .4 });
  lathe([[0, 0], [.18, 0], [.16, .25], [.07, .35], [.05, 1.0], [.04, 3.2], [.06, 3.3], [0, 3.3]], iron, 0, 0, 0, g, 16);
  const lamp = lathe([[0, 0], [.12, .05], [.18, .4], [.05, .55], [0, .6]], std('#f3e6c2', { emissive: '#ffd590', emissiveIntensity: .25, roughness: .3, transparent: true, opacity: .9 }), 0, 3.3, 0, g, 6);
  return g;
}

export function tree(seed = 1) {
  const g = new THREE.Group(), r = rng(seed);
  const bark = std('#5d5146', { roughness: .95 });
  const trunk = lathe([[0, 0], [.2, 0], [.16, .5], [.13, 2.5], [.1, 3.4], [0, 3.4]], bark, 0, 0, 0, g, 12);
  const leaf = std('#5f7c3d', { roughness: .85 });
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), leaf);
    b.scale.set(1 + r() * .6, .8 + r() * .4, 1 + r() * .6);
    b.position.set((r() - .5) * 2.2, 3.6 + r() * 1.6, (r() - .5) * 2.2); b.castShadow = true; g.add(b);
  }
  // the iron grate round the base
  const grate = new THREE.Mesh(new THREE.RingGeometry(.3, .75, 24), std('#2a2a2a', { metalness: .5, roughness: .5 }));
  grate.rotation.x = -Math.PI / 2; grate.position.y = .01; g.add(grate);
  return g;
}

export function kiosk() {
  const g = new THREE.Group(), green = std('#2d4a3a', { roughness: .5 });
  // the classic hexagonal newspaper kiosk, simplified
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 2.4, 8), green); body.position.y = 1.2; body.castShadow = true; g.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.25, .8, 8), green); roof.position.y = 2.8; roof.castShadow = true; g.add(roof);
  const top = new THREE.Mesh(new THREE.SphereGeometry(.15, 10, 8), green); top.position.y = 3.25; g.add(top);
  // magazines on the front
  const cols = ['#c8463a', '#e4c25a', '#2f6d8f', '#f1ede2', '#7c3d6e', '#3a8f63'];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.26, .34), std(cols[i])); const a = -.35 + (i % 3) * .35;
    m.position.set(Math.sin(a) * 1.01, 1.2 + Math.floor(i / 3) * .4, Math.cos(a) * 1.01); m.rotation.y = a; g.add(m);
  }
  const s = sign('JOURNAUX', { w: 1.3, h: .25, bg: '#2d4a3a', fg: '#e8d9a8', border: false }); s.position.set(0, 2.25, 1.02); g.add(s);
  return g;
}

export function column() {
  // An advertising column (colonne d'affichage) with invented posters.
  const g = new THREE.Group(), green = std('#2d4a3a', { roughness: .5 });
  lathe([[0, 0], [.7, 0], [.7, .4], [.62, .45], [.62, 2.9], [.7, 3.0], [.7, 3.15], [.35, 3.6], [.1, 3.8], [0, 3.9]], green, 0, 0, 0, g, 24);
  const cols = ['#e8d9b0', '#c8463a', '#2f6d8f', '#e4c25a'];
  for (let i = 0; i < 4; i++) {
    let map = null;
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas'); c.width = 256; c.height = 384; const x = c.getContext('2d');
      x.fillStyle = cols[i]; x.fillRect(0, 0, 256, 384);
      x.fillStyle = i === 0 ? '#1d1d1d' : '#f4ecd8'; x.font = 'bold 40px Georgia'; x.textAlign = 'center';
      x.fillText(['CONCERT', 'THÉÂTRE', 'EXPO', 'CIRQUE'][i], 128, 80);
      x.font = 'italic 26px Georgia'; x.fillText(['Salle Pleyère', 'Le Misanthrope', 'Les Chats de Paris', 'Le Grand Chapiteau'][i], 128, 130);
      x.beginPath(); x.arc(128, 250, 70, 0, 7); x.fill();
      map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    }
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.635, .635, 2.2, 16, 1, true, i * Math.PI / 2, Math.PI / 2.2), std('#ffffff', { map, roughness: .8 }));
    p.position.y = .55 + 1.1; g.add(p);
  }
  return g;
}

export function bench(o = {}) {
  const g = new THREE.Group(), wood = std('#2f4a3a', { roughness: .5 }), iron = M.iron();
  for (const s of [-1, 1]) { box(.06, .45, .5, iron, s * .8, 0, 0, g); box(.06, .5, .05, iron, s * .8, .42, -.23, g); }
  for (let i = 0; i < 4; i++) box(1.8, .03, .1, wood, 0, .45, -.18 + i * .12, g);
  for (let i = 0; i < 3; i++) { const b = box(1.8, .08, .025, wood, 0, .58 + i * .12, -.26, g); b.rotation.x = -.15; }
  return g;
}

export function planter(w = 1, d = .5) {
  const g = new THREE.Group();
  rbox(w, .45, d, .03, std('#3e4f3f', { roughness: .6 }), 0, 0, 0, g);
  const leaf = std('#47693a', { roughness: .85 }), r = rng(w * 100);
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.22, 1), leaf);
    b.position.set((r() - .5) * (w - .2), .6 + r() * .2, (r() - .5) * (d - .1)); b.scale.y = .8; b.castShadow = true; g.add(b);
  }
  return g;
}

export function scooter(color = '#9fbfd0') {
  const g = new THREE.Group(), body = std(color, { roughness: .3, metalness: .2 }), tyre = std('#1a1a1a', { roughness: .8 });
  for (const z of [-.55, .55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.2, .07, 8, 18), tyre); w.position.set(0, .27, z); w.rotation.y = Math.PI / 2; g.add(w); }
  rbox(.4, .35, .9, .15, body, 0, .3, -.1, g);
  rbox(.32, .12, .6, .06, std('#2a2420'), 0, .66, -.2, g);
  const stem = cyl(.03, .03, .7, M.chrome(), 0, .5, .45, g, 8); stem.rotation.x = -.3;
  cyl(.02, .02, .55, M.chrome(), 0, 1.15, .6, g, 8).rotation.z = Math.PI / 2;
  return g;
}

// A city bus with a front and a middle door that slide open.
export function bus(o = {}) {
  const g = new THREE.Group(), L = 11, W = 2.5, H = 3;
  const paint = std('#e8ece8', { roughness: .35 }), stripe = std(o.color || '#1f7a7a', { roughness: .35 });
  const glass = std('#1d2a30', { roughness: .05, metalness: .5 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(W, H - .35, L, 4, .25), paint); body.position.y = .35 + (H - .35) / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
  const band = new THREE.Mesh(new RoundedBoxGeometry(W + .02, .3, L + .02, 3, .1), stripe); band.position.y = .75; g.add(band);
  const win = new THREE.Mesh(new RoundedBoxGeometry(W + .03, 1.1, L - 1.2, 3, .12), glass); win.position.set(0, 2.0, -.3); g.add(win);
  const ws = new THREE.Mesh(new RoundedBoxGeometry(W - .2, 1.6, .1, 3, .1), glass); ws.position.set(0, 1.9, L / 2 + .01); g.add(ws);
  for (const z of [-L / 2 + 2, L / 2 - 2.3]) for (const s of [-1, 1]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .32, 24), std('#161616', { roughness: .8 })); t.rotation.z = Math.PI / 2; t.position.set(s * (W / 2 - .12), .5, z); g.add(t);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, .34, 16), M.chrome()); hub.rotation.z = Math.PI / 2; hub.position.copy(t.position); g.add(hub);
  }
  // line number display
  const sg = sign('38   Quai des Lumières', { w: 2, h: .3, bg: '#151515', fg: '#ffb43a', border: false, glow: .8, font: 'monospace', size: .55 });
  sg.position.set(0, 2.85, L / 2 + .06); g.add(sg);
  // doors on the right-hand side (-x in the bus's own space): front and middle
  const doors = [];
  for (const z of [L / 2 - 1.1, -.4]) {
    const dg = new THREE.Group(); dg.position.set(-W / 2 - .01, 0, z); g.add(dg);
    const leaves = [];
    for (const s of [-1, 1]) {
      const lf = new THREE.Mesh(new RoundedBoxGeometry(.05, 2.4, .62, 2, .02), std('#d9dedb', { roughness: .3 }));
      lf.position.set(0, .35 + 1.2, s * .31); dg.add(lf);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(.45, 1.6), glass); gl.rotation.y = -Math.PI / 2; gl.position.set(-.03, .35 + 1.4, s * .31); dg.add(gl);
      leaves.push({ lf, gl, s });
    }
    doors.push({ g: dg, leaves, z, open: 0 });
  }
  g.userData = { doors, L, W, H };
  g.setDoors = (k) => {
    for (const d of doors) for (const l of d.leaves) { const off = l.s * (.31 + k * .55); l.lf.position.z = off; l.gl.position.z = off; l.lf.position.x = -k * .08; l.gl.position.x = -.03 - k * .08; }
  };
  return g;
}

export function sky(scene, top = '#7fb1dc', bottom = '#f2e6d2') {
  const geo = new THREE.SphereGeometry(80, 24, 12);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float t = smoothstep(-.05,.6,vP.y); gl_FragColor = vec4(mix(bottom, top, t), 1.); }',
  });
  const m = new THREE.Mesh(geo, mat); scene.add(m); return m;
}
