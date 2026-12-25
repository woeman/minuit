// A new place to go: the zinc roofs at midnight, with the lit city below and the Tower. Built from the game's own
// building fronts close by and from simple blocks further off. Returns something close enough to a level to photograph.
import * as THREE from 'three';
import { lin, nightSky, eachMat, spot, point } from './epic.js';
import { facade, tree, streetLamp } from '../../js/town.js';
import { box, rbox, cyl, put, turned, tube } from '../../js/shapes.js';
import { surface, plain, metric } from '../../js/assets.js';
import { rng } from '../../js/materials.js';
import { rim } from './looks.js';
const V3 = THREE.Vector3, TAU = Math.PI * 2;

// The Tower: four curved legs that meet, three floors, crossed bars all the way up. 1 unit = 1 m.
export function tower(conf = {}) {
  const g = new THREE.Group(), bars = [], P = [[0, 62.5], [20, 50], [57, 33.5], [90, 24], [115, 18.5], [160, 11.5], [210, 7.4], [276, 4.6]];
  const half = y => { for (let i = 1; i < P.length; i++) if (y <= P[i][0]) { const [a, b] = [P[i - 1], P[i]], t = (y - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } return 4.6; }, leg = y => Math.min(half(y), 13 - 6 * Math.min(1, y / 115) + (y > 115 ? 0 : 0));
  const bar = (a, b, r) => bars.push([a, b, r]);
  const levels = []; for (let y = 0; y < 276; y += y < 115 ? 9.6 : 8) levels.push(y); levels.push(276);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 1; i < levels.length; i++) {
    const [y0, y1] = [levels[i - 1], levels[i]], c = (y) => { const H = half(y), w = y > 125 ? H * .9 : leg(y); return [[H, H], [H - w, H], [H - w, H - w], [H, H - w]].map(([x, z]) => new V3(sx * x, y, sz * z)); }, a = c(y0), b = c(y1), r = .75 - y0 / 276 * .35;
    for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; bar(a[k], b[k], r); bar(a[k], b[n], r * .5); bar(a[n], b[k], r * .5); bar(b[k], b[n], r * .5); }
  }
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { let last = null; for (let i = 0; i <= 28; i++) { const a = Math.PI * i / 28, p = new V3(Math.cos(a) * 37, 10 + Math.sin(a) * 39, s * (half(48) + 3)); if (k) p.set(p.z, p.y, p.x); if (last) bar(last, p, .7); last = p; } }
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, toneMapped: false }), G = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, bars.length), o = new THREE.Object3D(), up = new V3(0, 1, 0), r = rng(9), c = new THREE.Color();
  bars.forEach(([a, b, w], i) => { o.position.copy(a).lerp(b, .5); o.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); o.scale.set(w, a.distanceTo(b), w); o.updateMatrix(); G.setMatrixAt(i, o.matrix); const y = o.position.y, k = (.75 + r() * .7) * (1 + .5 * Math.exp(-(((y - 57) / 9) ** 2)) + .6 * Math.exp(-(((y - 115) / 8) ** 2))); c.set('#ff8c22').multiplyScalar(k * (conf.gold ?? 1) * (.55 + .5 * r())); if (r() < .045) c.set('#fff3d8').multiplyScalar(9); G.setColorAt(i, c); }); G.frustumCulled = false; g.add(G);
  for (const [y, w, h] of [[55, 38, 6], [112, 21.5, 5], [272, 8.5, 6]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w * 2, h, w * 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff9a35').multiplyScalar(.75), toneMapped: false })); f.position.y = y + h / 2; g.add(f); }
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 4, 46, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb050').multiplyScalar(1.2), toneMapped: false })); top.position.y = 300; g.add(top); g.userData.dynamic = true; return g;
}

// Old Paris chimney brick: uneven courses, pale mortar, soot running down from the top. One tile is 0.9 m.
let brickM; const bricks = () => brickM ??= (() => { const N = 1024, c = document.createElement('canvas'), h = document.createElement('canvas'); c.width = c.height = h.width = h.height = N; const x = c.getContext('2d'), b = h.getContext('2d'), r = rng(77); x.fillStyle = '#6f655c'; x.fillRect(0, 0, N, N); b.fillStyle = '#404040'; b.fillRect(0, 0, N, N); const rows = 14, H = N / rows, W = N / 4; for (let j = 0; j < rows; j++) for (let i = -1; i < 5; i++) { const k = .55 + rng(j * 41 + ((i + 4) % 4) * 7 + 3)() * .55, X = (i + (j % 2) * .5) * W; x.fillStyle = `rgb(${118 * k | 0},${72 * k | 0},${56 * k | 0})`; x.fillRect(X + 5, j * H + 5, W - 10, H - 10); b.fillStyle = `rgb(${200 * k + 40 | 0},${200 * k + 40 | 0},${200 * k + 40 | 0})`; b.fillRect(X + 5, j * H + 5, W - 10, H - 10); } for (let i = 0; i < 26000; i++) { const d = r() < .6; x.fillStyle = d ? `rgba(20,14,12,${r() * .3})` : `rgba(210,190,170,${r() * .14})`; x.fillRect(r() * N, r() * N, 1 + r() * 7, 1 + r() * 4); b.fillStyle = `rgba(${d ? 0 : 255},${d ? 0 : 255},${d ? 0 : 255},.12)`; b.fillRect(r() * N, r() * N, 2 + r() * 5, 2 + r() * 4); } const T = (k, srgb) => { const t = new THREE.CanvasTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / .9, 1 / .9); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }; return new THREE.MeshStandardMaterial({ map: T(c, 1), bumpMap: T(h), bumpScale: 3, roughness: .92 }); })();

const windows = (m, seed, lit) => { m.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp; varying vec3 wn; varying float wi;').replace('#include <project_vertex>', '#include <project_vertex>\n vec4 q_ = vec4( transformed, 1. ); vec3 n_ = objectNormal; wi = 0.;\n #ifdef USE_INSTANCING\n q_ = instanceMatrix * q_; n_ = mat3( instanceMatrix ) * n_; wi = float( gl_InstanceID );\n #endif\n wp = ( modelMatrix * q_ ).xyz; wn = normalize( n_ );');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wp; varying vec3 wn; varying float wi; float hh( vec3 p ) { p = fract( p * .1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }').replace('#include <emissivemap_fragment>', `
    if ( abs( wn.y ) < .5 ) { vec2 q = vec2( abs( wn.x ) > .5 ? wp.z : wp.x, wp.y - 1. ) / vec2( 2.1, 3.2 ); vec2 c = floor( q ), f = fract( q ); float w = smoothstep( .27, .31, f.x ) * smoothstep( .73, .69, f.x ) * smoothstep( .16, .19, f.y ) * smoothstep( .84, .8, f.y ), bar = smoothstep( .015, .03, abs( f.x - .5 ) ), h = hh( vec3( c, wi + ${seed}. ) ), on = step( 1. - ${lit.toFixed(2)}, h );
      vec3 k = mix( vec3( 1., .5, .16 ), vec3( 1., .74, .42 ), hh( vec3( c.yx, wi + 5. ) ) ); if ( hh( vec3( c, wi + 77. ) ) > .955 ) k = vec3( .35, .55, 1. ); float shopk = step( wp.y, 4. ) * .9;
      diffuseColor.rgb *= mix( 1., .25, w ) * ( 1. - .25 * smoothstep( .05, .0, f.y ) ); totalEmissiveRadiance += k * w * bar * ( on * ( .8 + 2.6 * hh( vec3( c + 3., wi ) ) ) + .012 ) * ( .55 + .45 * f.y ); }`); }; return m; };

export function rooftops(G, post, o = {}) {
  if (G.level.id === 'rooftops') { G.cat.root.removeFromParent(); G.level.scene.traverse(q => { q.geometry?.dispose(); q.shadow?.map?.dispose(); }); }
  const scene = new THREE.Scene(), g = new THREE.Group(); scene.add(g); const r = rng(o.seed || 21), Y = 22;
  const moon = new V3(...(o.moon || [.12, .2, -1])).normalize();
  const sky = nightSky(scene, { r: 1900, moon: moon.toArray(), size: o.moonSize ?? .085, mk: 3.2, top: '#050a20', low: '#26345f', glow: '#e8874a', gk: .34, k: 1.25, cloud: .5, ...o.sky });
  const zinc = surface('zinc', '#8d99a6', { metal: .55, rough: .72 }), dark = plain('#15161a', { roughness: .6, metalness: .3 }), brick = bricks(), pot = plain('#6b4c40', { roughness: .85 }), trim = surface('stone', '#cfc4b2', { scale: .7 });
  // the ridge he walks along: a shallow zinc roof with standing seams, falling away on both sides
  const R = new THREE.Group(); R.position.set(0, Y, 0); g.add(R);
  for (const s of [-1, 1]) { const q = new THREE.Group(); q.rotation.x = s * .5; R.add(q); const p = box(26, .03, 5, zinc, 0, -.03, s * 2.5, q); p.receiveShadow = true; for (let x = -13; x <= 13; x += .55) rbox(.022, .035, 5, .008, zinc, x, 0, s * 2.5, q); for (const z of [1.7, 3.4]) for (let x = -13; x < 13; x += .55) box(.53, .006, .02, zinc, x + .275, .0, s * z, q); }
  { const cap = cyl(.045, .045, 26, zinc, 0, 0, 0, R, 18); cap.rotation.z = Math.PI / 2; cap.position.set(0, .012, 0); for (let x = -12; x < 13; x += 2) { const b = cyl(.052, .052, .05, zinc, 0, 0, 0, R, 18); b.rotation.z = Math.PI / 2; b.position.set(x, .012, 0); } }
  const stack = (x, y, z, n, h, w = .5) => { const q = new THREE.Group(); q.position.set(x, y, z); g.add(q); box(n * .34 + .16, h + 1.6, w, brick, 0, -1.6, 0, q); box(n * .34 + .28, .09, w + .12, trim, 0, h, 0, q); box(n * .34 + .2, .06, w + .06, trim, 0, h - .2, 0, q); for (let i = 0; i < n; i++) turned([[.1, 0], [.085, .28], [.11, .34], [.1, .44], [.075, .44], [.07, .3]], pot, (i - (n - 1) / 2) * .34, h + .08, 0, q, 18, 10); return q; };
  for (const a of o.stacks || [[-2.9, Y - .1, -.9, 4, 1.0], [5.2, Y - .3, -1.6, 5, 1.5], [-7.5, Y - .3, .3, 4, 1.5]]) stack(...a);
  if (o.perch) { // the chimney he sits on: [x, z, top, width, how far it is off centre, where the pots stand]
    const [x, z, top, w = 1.34, off = -.3, pots = [-.78, -.5]] = o.perch, q = new THREE.Group(); q.position.set(x, 0, z); g.add(q);
    put(metric(new THREE.BoxGeometry(w - .12, top - Y + 1.5, .5)), brick, off, (Y - 1.5 + top) / 2, 0, q); rbox(w, .09, .62, .012, trim, off, top - .09, 0, q); rbox(w - .06, .05, .56, .01, trim, off, top - .25, 0, q);
    pots.forEach((px, i) => { const h = .3 + (i % 2) * .07; cyl(.066, .078, h, pot, px, top, 0, q, 32); cyl(.092, .092, .025, pot, px, top, 0, q, 32); cyl(.08, .07, .03, pot, px, top + h - .04, 0, q, 32); cyl(.08, .08, .02, pot, px, top + h - .01, 0, q, 32); cyl(.06, .06, .004, dark, px, top + h + .008, 0, q, 24); });
  }
  for (const [x, z] of o.aerials || [[-4.4, -.4], [3.6, -.8]]) { cyl(.012, .016, 2.2, dark, x, Y - .3, z, g, 8); for (let i = 0; i < 6; i++) box(.62 - i * .07, .01, .01, dark, x, Y + 1.1 + i * .13, z, g); box(.01, .01, .8, dark, x, Y + 1.45, z, g); }
  // real building fronts across the street and down it, seen from above
  const near = []; const F = (w, seed, x, z, ry, y = 0) => { const f = facade(w, { seed, shop: seed % 3 ? undefined : { name: ['Bar du Matou', 'Le Chat Noir', 'Librairie'][seed % 9 / 3 | 0], color: '#5a2424', awning: '#b23a32', lit: true } }); f.position.set(x, y, z); f.rotation.y = ry; g.add(f); near.push([x, z]); };
  for (const [i, x] of [-46, -36, -26, -16, 16, 26, 36, 46].entries()) F(10, i + 2, x, -22 - (i % 2) * .0, 0, -3.2 - (i % 3) * .9);
  for (let i = 0; i < 6; i++) { F(10, 20 + i, -11, -27 - i * 10, Math.PI / 2, -4 - i * .5); F(10, 30 + i, 11, -27 - i * 10, -Math.PI / 2, -4.4 - i * .45); }
  // the rest of Paris: blocks with mansards and chimneys, thinning into the mist
  const wall = windows(new THREE.MeshStandardMaterial({ color: '#b9ac98', roughness: .9 }), 3, o.lit ?? .42), roofM = new THREE.MeshStandardMaterial({ color: '#56616e', roughness: .5, metalness: .35 }), B = [], RO = [], CH = [], q = new THREE.Object3D();
  const add = (a, x, y, z, sx, sy, sz, ry) => { q.position.set(x, y, z); q.rotation.set(0, ry, 0); q.scale.set(sx, sy, sz); q.updateMatrix(); a.push(q.matrix.clone()); };
  for (let zi = 0; zi < 46; zi++) for (let xi = -34; xi <= 34; xi++) {
    const z = -92 - zi * (21 + zi * .34), x = xi * (23 + zi * .28) + (zi % 2) * 9 + (r() - .5) * 5; if (Math.abs(x) > 60 - z * .85) continue; if (Math.abs(x - z * -.02) < 7.5 && z > -330) continue; if (r() < .05) continue;
    const w = 15 + r() * 7, d = 13 + r() * 5, h = 13 + r() * 5.5 - Math.min(6, zi * .3), ry = (r() - .5) * .16 + Math.sin(xi * .3 + zi * .17) * .12; add(B, x, h / 2, z, w, h, d, ry); add(RO, x, h + 1.6, z, w * 1.02, 3.2, d * 1.02, ry); const n = 1 + (r() * 3 | 0); for (let k = 0; k < n; k++) add(CH, x + (r() - .5) * w * .8, h + 3.6, z + (r() - .5) * d * .4, 2.4 * r() + .8, 2.6 + r() * 1.4, .8, ry);
  }
  const mans = new THREE.CylinderGeometry(.55, .7071, 1, 4, 1); mans.rotateY(Math.PI / 4); const inst = (geo, m, l) => { const I = new THREE.InstancedMesh(geo, m, l.length); l.forEach((x, i) => I.setMatrixAt(i, x)); I.frustumCulled = false; g.add(I); return I; };
  inst(new THREE.BoxGeometry(1, 1, 1), wall, B); inst(mans.toNonIndexed(), roofM, RO).geometry.computeVertexNormals(); inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#8a5f4a', roughness: .9 }), CH);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: '#2a2c33', roughness: .55 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -6; g.add(ground);
  const T = tower(o), [tx, tz] = o.tower || [-255, -760]; T.position.set(tx, -4, tz); T.rotation.y = .5; T.scale.setScalar(o.towerScale ?? 1); scene.add(T);
  // points of street light, all the way out
  { const n = 2600, p = [], c = [], k = new THREE.Color(); for (let i = 0; i < n; i++) { const z = -40 - r() ** 1.5 * 1100, x = (r() * 2 - 1) * (50 - z * .8); p.push(x, -1 + r() * 6, z); k.set(r() < .82 ? '#ff9c42' : r() < .5 ? '#ffe2b8' : '#ff4a35').multiplyScalar(1.2 + r() * 4); c.push(k.r, k.g, k.b); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const pt = new THREE.Points(b, new THREE.PointsMaterial({ size: o.dots ?? 2.2, vertexColors: true, sizeAttenuation: false, toneMapped: false })); pt.frustumCulled = false; g.add(pt); }
  // light: the moon behind him, the glow of the street below, a little blue from above
  const m = new THREE.DirectionalLight('#b4c8ff', o.moonI ?? 5); m.position.copy(moon).multiplyScalar(60).add(new V3(0, Y, 0)); m.target.position.set(0, Y, 0); m.castShadow = true; m.shadow.mapSize.set(2048, 2048); Object.assign(m.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 120 }); m.shadow.bias = -.0004; m.shadow.normalBias = .02; m.shadow.radius = 3; scene.add(m, m.target);
  scene.add(new THREE.HemisphereLight('#5a74b8', '#6a5158', o.hemi ?? .8)); post.halos = []; post.cones = [];
  for (let i = 0; i < 7; i++) { const z = -26 - i * 13; for (const s of [-1, 1]) { if (i < 5) point(scene, [s * 6.5, 2, z], '#ff9d4a', 160, 34); post.halos.push({ at: [s * 6.5, 1.5, z], c: lin('#ff9540', 7) }); } }
  for (const x of [-30, 30]) { point(scene, [x, 1, -14], '#ff9d4a', 200, 40); post.halos.push({ at: [x, 0, -14], c: lin('#ff9540', 6) }); }
  // the searchlight at the top, sweeping round
  for (const [to, k] of o.beams || [[[420, 90, 200], 1], [[-600, 120, -300], .7]]) { const d = new V3(...to), len = d.length(), c = new THREE.CylinderGeometry(len * .035, 1.5, len, 48, 1, true); c.translate(0, len / 2, 0); const b = new THREE.Mesh(c, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { k: { value: (o.beamK ?? .5) * k }, L: { value: len } }, vertexShader: 'varying vec3 n, v; varying float h; uniform float L; void main(){ vec4 p = modelViewMatrix * vec4( position, 1. ); h = position.y / L; n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 n, v; varying float h; uniform float k; void main(){ float e = abs( dot( normalize( n ), normalize( v ) ) ); gl_FragColor = vec4( vec3( .72, .85, 1. ) * k * pow( e, 1.6 ) * pow( 1. - h, 1.4 ) / ( .12 + h * 2. ), 1. ); }' })); b.position.set(tx, -4 + 296 * (o.towerScale ?? 1), tz); b.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); b.frustumCulled = false; b.renderOrder = 4; scene.add(b); }
  const env = new THREE.Scene(); env.add(sky.clone()); const pm = new THREE.PMREMGenerator(G.renderer), et = pm.fromScene(env, 0, 1, 3000).texture; scene.environment = et; scene.environmentIntensity = o.env ?? .9;
  eachMat(scene, k => { if (k.map?.image?.width === 1024 && Math.abs(k.roughness - .06) < 1e-3) { k.emissiveMap = k.map; k.emissive.set('#ffb871'); k.emissiveIntensity = 2.2; k.color.setScalar(.12); k.needsUpdate = true; } });
  post.sun = m; post.set({ sunCol: lin('#a9c0ff', .12), amb: lin('#4a4a6e', .20), ambUp: lin('#26365f', .22), g: .7, dens: .0065, fall: 11, base: .00028, patchy: .9, floorY: -2, reach: 1500, start: 0, wet: 0, ao: 1, aoR: .5, exposure: 1.25, bloom: .10, sat: 1.12, con: .28, vig: .45, shadows: new V3(.86, .96, 1.18), lights: new V3(1.06, 1, .92), wb: new V3(1, 1, 1), focus: 1.7, blur: .002, maxB: .004, ...o.post });
  rim(G, ...(o.rim || [9, 3, 1.5, 12])); scene.updateMatrixWorld(true); return { id: 'rooftops', scene, humans: [], people: [], light: {}, Y };
}
