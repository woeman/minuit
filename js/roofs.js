// Paris from above: zinc roofs, chimney stacks, the city out to the horizon, and the Eiffel Tower with its lights.
// Everything the rooftop level is built from. 1 unit is 1 metre, except the Tower, which stands nearer and smaller than it should.
import * as THREE from 'three';
import { rng, M } from './materials.js';
import { surface, plain, metric } from './assets.js';
import { put, box, rbox, cyl, turned, tube, fuse } from './shapes.js';
import { drawing } from './props.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2;
export const lin = (hex, k = 1) => { const c = new THREE.Color(hex).multiplyScalar(k); return new V3(c.r, c.g, c.b); };
const FILM = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';   // phones draw straight to the screen
const NOISE = /* glsl */`
  float h( vec3 p ) { p = fract( p * .3183 + .1 ); p *= 17.; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
  float n( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f ); return mix( mix( mix( h( i ), h( i + vec3( 1, 0, 0 ) ), f.x ), mix( h( i + vec3( 0, 1, 0 ) ), h( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( h( i + vec3( 0, 0, 1 ) ), h( i + vec3( 1, 0, 1 ) ), f.x ), mix( h( i + vec3( 0, 1, 1 ) ), h( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
  float fbm( vec3 p ) { float a = .5, s = 0.; for ( int i = 0; i < 5; i ++ ) { s += a * n( p ); p = p * 2.03 + 1.7; a *= .5; } return s; }`;

// ---------- the sky ----------
// The graphics card works out the clouds, the stars and the moon's face; phones get coarser clouds. H is the level's hour: { dir, sky: { top, low, glow, gk, k, cloud, stars, disc, dk, size } }.
export function moonSky(scene, H, low) {
  const S = H.sky, U = { sun: { value: new V3(...H.dir).normalize() }, top: { value: lin(S.top, S.k) }, low: { value: lin(S.low, S.k) }, glow: { value: lin(S.glow, S.gk) }, disc: { value: lin(S.disc, S.dk) }, cloud: { value: S.cloud }, size: { value: S.size }, stars: { value: S.stars } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(240, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: `varying vec3 d; uniform vec3 sun, top, low, glow, disc; uniform float size, cloud, stars; ${low ? NOISE.replace('i < 5', 'i < 3') : NOISE}
    void main() { vec3 r = normalize( d ); float e = max( r.y, 0. ); vec3 c = mix( low, top, pow( smoothstep( -.02, .75, r.y ), .55 ) ) + glow * exp( -e * 9. );
      float a = acos( clamp( dot( r, sun ), -1., 1. ) );
      vec3 q = floor( r * 210. ), o = fract( r * 210. ) - .5; float tw = h( q + 9. ); c += stars * step( .9955, h( q * 1.7 ) ) * smoothstep( .28, .0, length( o ) ) * ( .3 + 2.5 * tw * tw ) * vec3( .85, .92, 1. ) * smoothstep( .02, .3, r.y );
      vec3 w = r / ( e + .22 ) * vec3( 1.5, 1., 1.5 ); float f = fbm( w * 1.25 + fbm( w * 2.1 ) * .8 ), k = smoothstep( .62 - cloud * .38, .95 - cloud * .25, f );
      vec3 v = normalize( cross( sun, vec3( 0., 1., 0. ) ) ), u = cross( v, sun ); vec2 m = vec2( dot( r, v ), dot( r, u ) ) / size; vec3 face = vec3( 0. );
      if ( a < size ) face = disc * smoothstep( size, size * .965, a ) * ( .5 + .7 * smoothstep( .3, .62, fbm( vec3( m * 1.6, 3. ) ) ) + .1 * fbm( vec3( m * 7., 1. ) ) ) * ( .66 + .34 * sqrt( max( 0., 1. - dot( m, m ) ) ) );
      c += face * ( 1. - k * .8 ) + disc * ( exp( -a * 7. ) * .10 + exp( -a * 22. ) * .22 ) * ( .35 + k * .5 );
      c = mix( c, low * 1.15 + glow * exp( -e * 5. ) * .9 + disc * ( exp( -a * 3.2 ) * .11 * ( 1.4 - f ) + .006 ), k * .85 * ( 1. - .7 * step( a, size ) ) );
      gl_FragColor = vec4( c, 1. );${FILM}}` }));
  m.frustumCulled = false; m.renderOrder = -2; m.raycast = () => { }; m.userData.sky = m.userData.dynamic = true; scene.add(m); return m;
}

// ---------- the Eiffel Tower ----------
// Four curved legs that meet, three floors and crossed bars all the way up, then thousands of lamps that go off like
// flashbulbs for five minutes on the hour, and the two searchlights. sparkle runs 0 to 1; turn(a) points the lights.
export function litTower(low) {
  const g = new THREE.Group(), bars = [], P = [[0, 62.5], [20, 50], [57, 33.5], [90, 24], [115, 18.5], [160, 11.5], [210, 7.4], [276, 4.6]];
  const half = y => { for (let i = 1; i < P.length; i++) if (y <= P[i][0]) { const [a, b] = [P[i - 1], P[i]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return 4.6; }, leg = y => Math.min(half(y), 13 - 6 * Math.min(1, y / 115));
  const bar = (a, b, r) => bars.push([a, b, r]), lv = []; for (let y = 0; y < 276; y += y < 115 ? 9.6 : 8) lv.push(y); lv.push(276);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 1; i < lv.length; i++) {
    const c = y => { const H = half(y), w = y > 125 ? H * .9 : leg(y); return [[H, H], [H - w, H], [H - w, H - w], [H, H - w]].map(([x, z]) => new V3(sx * x, y, sz * z)); }, a = c(lv[i - 1]), b = c(lv[i]), r = .8 - lv[i - 1] / 276 * .35;
    for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; bar(a[k], b[k], r); bar(a[k], b[n], r * .5); if (!low) bar(a[n], b[k], r * .5); bar(b[k], b[n], r * .5); }
  }
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { let last = null; for (let i = 0; i <= 28; i++) { const a = Math.PI * i / 28, p = new V3(Math.cos(a) * 37, 10 + Math.sin(a) * 39, s * (half(48) + 3)); if (k) p.set(p.z, p.y, p.x); if (last) bar(last, p, .8); last = p; } }
  const G = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), bars.length), o = new THREE.Object3D(), up = new V3(0, 1, 0), r = rng(9), c = new THREE.Color(), dots = [];
  bars.forEach(([a, b, w], i) => {
    o.position.copy(a).lerp(b, .5); o.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); o.scale.set(w, a.distanceTo(b), w); o.updateMatrix(); G.setMatrixAt(i, o.matrix); const y = o.position.y;
    G.setColorAt(i, c.set('#ff8c22').multiplyScalar((.75 + r() * .7) * (.62 + .5 * r()) * (1.15 + .5 * Math.exp(-(((y - 57) / 9) ** 2)) + .6 * Math.exp(-(((y - 115) / 8) ** 2))))); if (r() < (low ? .3 : .45)) { const p = a.clone().lerp(b, r()); dots.push(p.x * 1.02, p.y, p.z * 1.02, r()); }
  }); G.frustumCulled = false; G.raycast = () => { }; g.add(G);
  const gold = k => new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff9a35').multiplyScalar(k), fog: false });
  for (const [y, w, h] of [[55, 38, 6], [112, 21.5, 5], [272, 8.5, 6]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w * 2, h, w * 2), gold(.8)); f.position.y = y + h / 2; g.add(f); }
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 4, 46, 8), gold(1.2)); top.position.y = 300; g.add(top);
  // the sparkle
  const B = new THREE.BufferGeometry(); B.setAttribute('position', new THREE.Float32BufferAttribute(dots.filter((_, i) => i % 4 < 3), 3)); B.setAttribute('seed', new THREE.Float32BufferAttribute(dots.filter((_, i) => i % 4 === 3), 1));
  const U = { t: { value: 0 }, on: { value: 1 }, px: { value: 3 } }, pts = new THREE.Points(B, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U,
    vertexShader: 'attribute float seed; uniform float t, on, px; varying float k; void main(){ float f = fract( t * ( .9 + seed * .7 ) + seed * 41. ); k = on * ( smoothstep( .0, .02, f ) * smoothstep( .13, .05, f ) ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); gl_PointSize = px * ( .7 + .8 * fract( seed * 7. ) ); if ( k < .01 ) gl_Position = vec4( 9., 9., 9., 1. ); }',
    fragmentShader: `varying float k; void main(){ float d = length( gl_PointCoord - .5 ) * 2.; gl_FragColor = vec4( vec3( 1., .95, .84 ) * 7. * k * smoothstep( 1., .2, d ), 1. );${FILM}}` })); pts.frustumCulled = false; pts.raycast = () => { }; g.add(pts);
  // the searchlights: two, back to back
  const beams = new THREE.Group(); beams.position.y = 296; g.add(beams); const L = 760, cone = new THREE.CylinderGeometry(26, 1.6, L, 40, 1, true); cone.translate(0, L / 2, 0); cone.rotateX(Math.PI / 2);
  const bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: .34 } }, vertexShader: `varying vec3 n, v; varying float h; void main(){ vec4 p = modelViewMatrix * vec4( position, 1. ); h = position.z / ${L}.; n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `varying vec3 n, v; varying float h; uniform float k; void main(){ float e = abs( dot( normalize( n ), normalize( v ) ) ); gl_FragColor = vec4( vec3( .72, .85, 1. ) * k * pow( e, 1.6 ) * pow( 1. - h, 1.4 ) / ( .12 + h * 2. ), 1. );${FILM}}` });
  for (const s of [0, Math.PI]) { const b = new THREE.Mesh(cone, bm); b.rotation.y = s; b.frustumCulled = false; b.renderOrder = 4; b.raycast = () => { }; beams.add(b); }
  g.userData.dynamic = true;
  return { g, turn: a => { beams.rotation.y = a; }, sparkle: (t, on) => { U.t.value = t; U.on.value = on; pts.visible = on > .01; } };
}

// ---------- the city ----------
// Windows are drawn by the material itself, so a building is one box however many people live in it.
const lived = (m, seed, lit) => { m.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp_, wn_; varying float wi_;').replace('#include <project_vertex>', '#include <project_vertex>\n vec4 q_ = vec4( transformed, 1. ); vec3 n_ = objectNormal; wi_ = 0.;\n #ifdef USE_INSTANCING\n q_ = instanceMatrix * q_; n_ = mat3( instanceMatrix ) * n_; wi_ = float( gl_InstanceID );\n #endif\n wp_ = ( modelMatrix * q_ ).xyz; wn_ = normalize( n_ );');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wp_, wn_; varying float wi_; float hh( vec3 p ) { p = fract( p * .1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }').replace('#include <emissivemap_fragment>', `
    if ( abs( wn_.y ) < .5 ) { vec2 q = vec2( abs( wn_.x ) > .5 ? wp_.z : wp_.x, wp_.y + 40. ) / vec2( 2.1, 3.2 ), c = floor( q ), f = fract( q ); float w = smoothstep( .27, .31, f.x ) * smoothstep( .73, .69, f.x ) * smoothstep( .16, .19, f.y ) * smoothstep( .84, .8, f.y ), b = smoothstep( .015, .03, abs( f.x - .5 ) ), id = floor( wi_ + .5 ), on = step( 1. - ${lit.toFixed(2)}, hh( vec3( c, id + ${seed}. ) ) );
      vec3 k = mix( vec3( 1., .5, .16 ), vec3( 1., .74, .42 ), hh( vec3( c.yx, id + 5. ) ) ); if ( hh( vec3( c, id + 77. ) ) > .955 ) k = vec3( .35, .55, 1. );
      diffuseColor.rgb *= mix( 1., .3, w ); totalEmissiveRadiance += k * w * b * ( on * ( .5 + 1.9 * hh( vec3( c + 3., id ) ) ) + .012 ) * ( .55 + .45 * f.y ); }`); }; m.customProgramCacheKey = () => 'lived' + seed + lit; return m; };

// Roofs seen from above: standing seams and sheets of slightly different greys, fading out before they shimmer.
const seamed = (m) => { m.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp_, wn_;').replace('#include <project_vertex>', '#include <project_vertex>\n wp_ = ( modelMatrix * instanceMatrix * vec4( transformed, 1. ) ).xyz; wn_ = normalize( mat3( instanceMatrix ) * objectNormal );');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wp_, wn_; float hh( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5 ); }').replace('#include <color_fragment>', `#include <color_fragment>
    { bool side = abs( wn_.x ) > abs( wn_.z ) && wn_.y < .95; float u = ( side ? wp_.z : wp_.x ) / .65, v = ( side ? wp_.x : wp_.z ) / 2.2, w = fwidth( u ), f = fract( u ), k = smoothstep( .5, .12, w );
      float line = smoothstep( .06 + w, .03, min( f, 1. - f ) ); diffuseColor.rgb *= mix( .95, ( .8 + .4 * hh( vec2( floor( u ), floor( v + hh( vec2( floor( u ), 3. ) ) ) ) ) ) * ( 1. - .6 * line ), k ); }`); }; m.customProgramCacheKey = () => 'seamed'; return m; };

// free(x, z): is this somewhere the level has built for itself? ground: how far down the street is.
export function city(g, { ground, free, low, avenue = [-9, 6] }) {
  const r = rng(21), B = [], R = [], C = [], q = new THREE.Object3D(), add = (a, x, y, z, sx, sy, sz, ry) => { q.position.set(x, y, z); q.rotation.set(0, ry, 0); q.scale.set(sx, sy, sz); q.updateMatrix(); a.push(q.matrix.clone()); };
  const rows = low ? 17 : 25; for (let zi = -3; zi < rows; zi++) for (let xi = -20; xi <= 20; xi++) {
    const i = Math.max(0, zi), step = 17 + i * .55, z = 4 - zi * step, x = xi * (18 + i * .5) + (zi & 1) * 8 + (r() - .5) * 4, a = r(), b = r(), c = r(), d0 = r(); if (z < -455 || Math.abs(x) > 60 - Math.min(0, z) * .95 || !free(x, z)) continue; if (Math.abs(x - avenue[0]) < avenue[1] + 8 && z > -230) continue;
    const w = 14 + a * 5, d = 13 + b * 4, h = 15.5 + c * 5 - Math.min(5, i * .3), ry = z > -60 ? 0 : (d0 - .5) * .16 + Math.sin(xi * .3 + zi * .17) * .12; add(B, x, ground + h / 2, z, w, h, d, ry); add(R, x, ground + h + 1.5, z, w * 1.02, 3, d * 1.02, ry);
    for (let k = 0, n = 1 + (d0 * (low ? 2 : 3.9) | 0); k < n; k++) add(C, x + (r() - .5) * w * .7, ground + h + 3.1, z + (r() - .5) * d * .4, 1.4 * r() + .8, 1.5 + r() * 1.2, .6, ry);
  }
  const mans = new THREE.CylinderGeometry(.55, .7071, 1, 4, 1).toNonIndexed(); mans.rotateY(Math.PI / 4); mans.computeVertexNormals(); const inst = (geo, m, l) => { const I = new THREE.InstancedMesh(geo, m, l.length); l.forEach((x, i) => I.setMatrixAt(i, x)); I.frustumCulled = false; I.raycast = () => { }; g.add(I); return I; }, L = (color, o) => new THREE.MeshLambertMaterial({ color, ...o });
  inst(new THREE.BoxGeometry(1, 1, 1), lived(L('#a89c8a'), 3, .4), B); inst(mans, seamed(L('#505b6a')), R); inst(new THREE.BoxGeometry(1, 1, 1), L('#4a3a34'), C);
  const G = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), L('#26262e')); G.rotation.x = -Math.PI / 2; G.position.y = ground; G.userData.keep = true; G.raycast = () => { }; g.add(G);
}
// Points of light: street lamps, cars and windows too far off to have a shape. list: [x, y, z, colour, brightness, size in metres]
export function sparks(g, list, low) {
  const p = [], c = [], s = [], k = new THREE.Color(); for (const [x, y, z, col, b, size] of list) { p.push(x, y, z); k.set(col).multiplyScalar(b); c.push(k.r, k.g, k.b); s.push(size); }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); b.setAttribute('size', new THREE.Float32BufferAttribute(s, 1));
  const m = new THREE.Points(b, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexColors: true, blending: THREE.AdditiveBlending, uniforms: { h: { value: low ? 420 : 900 } },
    vertexShader: 'attribute float size; uniform float h; varying vec3 c; varying float w; void main(){ vec4 v = modelViewMatrix * vec4( position, 1. ); float d = -v.z, px = size * h / max( d, .5 ); w = step( 5., px ); c = color * min( 1., px / 2.2 ); gl_PointSize = clamp( px, 2.2, 260. ); gl_Position = projectionMatrix * v; }',
    fragmentShader: `varying vec3 c; varying float w; void main(){ float r = length( gl_PointCoord - .5 ) * 2.; if ( r > 1. ) discard; float f = 1. - r; gl_FragColor = vec4( c * mix( smoothstep( 0., .6, f ), .10 * f * f + .55 * pow( f, 7. ), w ), 1. );${FILM}}` }));
  m.frustumCulled = false; m.renderOrder = 3; m.raycast = () => { }; m.userData.dynamic = true; g.add(m); return m;
}

// ---------- light that has already bounced ----------
// The same kind of picture of the level's light that tools/light bakes for the other levels, but worked out here, because
// on an open roof it is only the sky, the street's glow from below, and a few lamps. lamps: [x, y, z, colour, power].
export function skylight({ min, max, cell, up, down, street, lamps }) {
  const dim = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / cell)), [w, h, d] = dim, n = w * h * d, E = new Float32Array(n * 3), D = new Float32Array(n * 3), U = lin(...up), L = lin(...down), ls = lamps.map(l => [l[0], l[1], l[2], lin(l[3], l[4])]); let top = 0;
  for (let k = 0, i = 0; k < d; k++) for (let j = 0; j < h; j++) for (let a = 0; a < w; a++, i++) {
    const x = min[0] + (a + .5) * cell, y = min[1] + (j + .5) * cell, z = min[2] + (k + .5) * cell, deep = Math.min(1, Math.max(0, (-1 - y) / street)), s = 1 - deep * .75, e = [0, 0, 0], v = [0, 0, 0];
    const put_ = (c, dx, dy, dz, q) => { const m = (c.x + c.y + c.z) / 3 * q; e[0] += c.x * q; e[1] += c.y * q; e[2] += c.z * q; v[0] += dx * m; v[1] += dy * m; v[2] += dz * m; };
    put_(U, 0, .62, -.1, s); put_(L, 0, -.62, 0, .10 + 1.5 * deep * deep); for (const [lx, ly, lz, c] of ls) { const dx = lx - x, dy = ly - y, dz = lz - z, l = dx * dx + dy * dy + dz * dz; if (l > 64) continue; const r = Math.sqrt(l) || 1; put_(c, dx / r * .9, dy / r * .9, dz / r * .9, (1 - l / 64) ** 2 / (l + .35)); }
    const m = (e[0] + e[1] + e[2]) / 3 || 1; for (let c = 0; c < 3; c++) { E[i * 3 + c] = e[c]; D[i * 3 + c] = v[c] / m; top = Math.max(top, e[c]); }
  }
  const tex = f => { const a = new Uint8Array(n * 4).fill(255); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) a[i * 4 + c] = f(i * 3 + c); const t = new THREE.Data3DTexture(a, w, h, d); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  return { dim, min, cell, max: top, A: tex(i => Math.sqrt(E[i] / top) * 255), B: tex(i => (D[i] * .5 + .5) * 255) };
}

// ---------- the roofs themselves ----------
export const zinc = () => surface('zinc', '#93a0ae', { metal: .5, rough: .78 });
export const lead = () => surface('zinc', '#6f7a86', { metal: .3, rough: .95 });
// Old Paris chimney brick: uneven courses, pale mortar, soot. One tile is 0.9 m.
const course = (bump) => drawing('brique' + bump, 512, 512, (x) => { const N = 512, r = rng(77); x.fillStyle = bump ? '#404040' : '#6f655c'; x.fillRect(0, 0, N, N); const rows = 14, H = N / rows, W = N / 4; for (let j = 0; j < rows; j++) for (let i = -1; i < 5; i++) { const k = .55 + rng(j * 41 + ((i + 4) % 4) * 7 + 3)() * .55, X = (i + (j % 2) * .5) * W; x.fillStyle = bump ? `rgb(${200 * k + 40 | 0},${200 * k + 40 | 0},${200 * k + 40 | 0})` : `rgb(${138 * k | 0},${96 * k | 0},${78 * k | 0})`; x.fillRect(X + 2.5, j * H + 2.5, W - 5, H - 5); } for (let i = 0; i < 9000; i++) { const d = r() < .6; x.fillStyle = d ? `rgba(20,14,12,${r() * .3})` : `rgba(210,190,170,${r() * .14})`; x.fillRect(r() * N, r() * N, 1 + r() * 4, 1 + r() * 2); } }, !bump);
export const brick = () => { const m = plain('#ffffff', { map: course(0), bumpMap: course(1), bumpScale: 2, roughness: .92 }); for (const k of ['map', 'bumpMap']) if (m[k]) { m[k].wrapS = m[k].wrapT = THREE.RepeatWrapping; m[k].repeat.set(1 / .9, 1 / .9); } return m; };
const pot = () => plain('#7d5443', { roughness: .85 }), stone = () => surface('stone', '#cfc4b2', { scale: .7 }), dark = () => plain('#15161a', { roughness: .6, metalness: .3 });

// Two slopes of standing-seam zinc falling away from a ridge that runs along z.
export function pitched(g, { x0, x1, z0, z1, ridge, top, fall }) {
  const m = zinc(), len = z1 - z0, zc = (z0 + z1) / 2, a = Math.atan(fall);
  for (const s of [-1, 1]) { const w = s < 0 ? ridge - x0 : x1 - ridge, L = w / Math.cos(a), q = new THREE.Group(); q.position.set(ridge, top, zc); q.rotation.z = -s * a; g.add(q); box(L, .04, len, m, s * L / 2, -.04, 0, q);
    for (let z = -len / 2 + .02; z <= len / 2; z += .55) rbox(L, .03, .02, .007, m, s * L / 2, -.004, z, q); for (let u = 1.6; u < L; u += 1.7) for (let z = -len / 2; z < len / 2 - .3; z += .55) box(.02, .006, .53, m, s * u, 0, z + .28, q); }
  const c = cyl(.045, .045, len, m, ridge, top, zc, g, 16); c.rotation.x = Math.PI / 2; c.position.set(ridge, top + .004, zc); for (let z = z0 + .5; z < z1; z += 2) { const b = cyl(.052, .052, .05, m, 0, 0, 0, g, 16); b.rotation.x = Math.PI / 2; b.position.set(ridge, top + .004, z); }
}
// A chimney stack. at: the middle of its foot. wide runs along x.
export function stack(g, x, y, z, wide, h, deep, pots = 0, from = 0) {
  const q = new THREE.Group(); q.position.set(x, y, z); g.add(q); box(wide - .1, h - .09, deep - .08, brick(), 0, 0, 0, q); rbox(wide, .09, deep + .04, .012, stone(), 0, h - .09, 0, q); rbox(wide - .05, .05, deep, .01, stone(), 0, h - .3, 0, q);
  const n = pots, r = rng(Math.round(Math.abs(x * 31 + z * 17)) + 3); for (let i = 0; i < n; i++) { const px = -wide / 2 + .26 + from + i * .34, ph = .34 + r() * .16; cyl(.07, .085, ph, pot(), px, h, 0, q, 20); cyl(.098, .098, .03, pot(), px, h, 0, q, 20); cyl(.086, .076, .035, pot(), px, h + ph - .04, 0, q, 20); cyl(.06, .06, .004, dark(), px, h + ph, 0, q, 16); if (r() < .3) { cyl(.012, .012, .16, dark(), px, h + ph, 0, q, 6); turned([[.13, 0], [.02, .09], [0, .09]], lead(), px, h + ph + .14, 0, q, 16, 4); } }
  return q;
}
export function aerial(g, x, y, z, h = 2.2, ry = 0) { const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; g.add(q); cyl(.012, .017, h, dark(), 0, 0, 0, q, 8); for (let i = 0; i < 7; i++) box(.62 - i * .06, .01, .01, dark(), 0, h - .55, -.36 + i * .12, q); box(.012, .012, .86, dark(), 0, h - .56, 0, q); return q; }
// The edge of a roof over the street: gutter, a steep mansard with dormers, and the cornice under it.
export function streetSide(g, { x, y, z0, z1, s = -1, seed = 1, warm = [] }) {
  const q = new THREE.Group(); q.position.set(x, y, (z0 + z1) / 2); q.rotation.y = s * Math.PI / 2; g.add(q); const w = z1 - z0, mh = 2.4, out = .8, slate = surface('zinc', '#4c5663', { metal: .15 }), tr = stone(), r = rng(seed * 57 + 5), a = Math.atan2(out, mh), L = Math.hypot(mh, out);
  const slope = box(w, L, .05, slate, 0, 0, 0, q); slope.rotation.x = -a; slope.position.set(0, -mh / 2 - .02, out / 2 - .03); rbox(w, .07, .12, .02, lead(), 0, -.05, .02, q); rbox(w, .1, .16, .04, zinc(), 0, -mh - .1, out + .12, q); box(w, .32, .5, tr, 0, -mh - .42, out - .06, q);
  const glow = plain('#201812', { emissive: '#ffb066', emissiveIntensity: 1.5, roughness: .3 }), off = plain('#10131a', { roughness: .08, envMapIntensity: 1.4 }), wood = plain('#cfc8ba', { roughness: .6 }), n = Math.max(1, Math.round(w / 2.2));
  for (let i = 0; i < n; i++) { const X = -w / 2 + w * (i + .5) / n, on = r() < .5, D = new THREE.Group(); D.position.set(X, -mh + .15, 0); q.add(D); box(.96, 1.5, .75, slate, 0, 0, out - .5, D); box(.8, 1.3, .02, on ? glow : off, 0, .1, out - .115, D); for (const k of [-.41, 0, .41]) box(.05, 1.3, .035, wood, k, .1, out - .1, D); for (const k of [.1, .55, .98, 1.36]) box(.84, .035, .035, wood, 0, k, out - .1, D);
    const S = new THREE.Shape(); S.moveTo(-.62, 0); S.quadraticCurveTo(-.55, .3, 0, .36); S.quadraticCurveTo(.55, .3, .62, 0); const e = new THREE.ExtrudeGeometry(S, { depth: .95, bevelEnabled: false, curveSegments: 8 }); put(metric(e), zinc(), 0, 1.48, out - .85, D); if (on) warm.push([x + s * (out + .5), y - mh + .9, (z0 + z1) / 2 + (s < 0 ? X : -X), '#ffab5e', .8]); }
  return q;
}
// What is under a roof: brick up to its shape, and floors full of windows below. line: its outline from left to right, [[x, y], ...].
export function under(g, { line, z0, z1, ground, seed = 1 }) {
  const a = line[0], b = line.at(-1), base = Math.min(a[1], b[1]) - 2.85, S = new THREE.Shape([[a[0], base], [b[0], base], ...line.slice().reverse()].map(p => new THREE.Vector2(...p)));
  put(metric(new THREE.ExtrudeGeometry(S, { depth: z1 - z0, bevelEnabled: false })), brick(), 0, 0, z0, g);
  const w = b[0] - a[0] + 1.5, h = base - ground, m = new THREE.Mesh(new THREE.BoxGeometry(w, h, z1 - z0), lived(new THREE.MeshStandardMaterial({ color: '#cbbda4', roughness: .9 }), seed, .38)); m.position.set((a[0] + b[0]) / 2, ground + h / 2, (z0 + z1) / 2); m.userData.keep = true; m.receiveShadow = true; g.add(m);
}
// The hatch a student has his head out of: an iron frame, its lid thrown back, and the light of the room below.
export function hatch(g, x, y, z) { const q = new THREE.Group(); q.position.set(x, y, z); g.add(q); const m = lead(); for (const s of [-1, 1]) { box(.05, .5, .86, m, s * .42, -.3, 0, q); box(.88, .5, .05, m, 0, -.3, s * .42, q); } box(.8, .02, .8, plain('#ffcf94', { emissive: '#ffa550', emissiveIntensity: 1.2 }), 0, -.26, 0, q); const l = new THREE.Group(); l.position.set(-.44, .2, 0); l.rotation.z = .62; q.add(l); box(.03, .8, .86, m, 0, 0, 0, l); box(.012, .66, .72, plain('#141b26', { roughness: .05, envMapIntensity: 1.8 }), .02, .07, 0, l); return q; }
// A roofer's ladder, lying across a gap.
export function ladder(g, x, y, z0, z1) { const w = M.wood('#b08a5a'), len = z1 - z0; for (const s of [-1, 1]) rbox(.045, .07, len, .01, w, x + s * .15, y - .07, (z0 + z1) / 2, g); for (let z = z0 + .12; z < z1; z += .15) rbox(.28, .03, .06, .01, w, x, y - .034, z, g); }

// ---------- things people have brought up here ----------
export function telescope() { // brass, on a wooden tripod. The eyepiece is at z = 0, 1.32 up, and it looks along -z and upwards
  const g = new THREE.Group(), br = M.brass(), w = M.wood('#7c4f2c'), t = new THREE.Group(); t.position.set(0, 1.32, -.1); t.rotation.x = .32; g.add(t); const tubeZ = (a, b, z, l, m) => { const c = cyl(a, b, l, m, 0, 0, 0, t, 28); c.rotation.x = -Math.PI / 2; c.position.set(0, 0, z - l / 2); };
  tubeZ(.05, .05, 0, 1.0, plain('#26384a', { roughness: .35, metalness: .3 })); tubeZ(.062, .062, -.86, .2, br); tubeZ(.028, .03, .16, .18, br); tubeZ(.036, .036, .2, .05, dark()); for (const z of [-.2, -.6]) tubeZ(.054, .054, z, .03, br); tubeZ(.048, .048, -1.055, .008, plain('#8fb0d8', { roughness: .02, envMapIntensity: 3 }));
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .52; tube([[0, 1.24, -.5], [Math.sin(a) * .46, 0, -.5 + Math.cos(a) * .46]], .018, w, g, 1, 8); } cyl(.03, .04, .16, br, 0, 1.2, -.5, g); return fuse(g);
}
export function cassette() { // an old player with a handle, and the box the tape came in
  const g = new THREE.Group(), b = plain('#2a2d33', { roughness: .45 }), c = plain('#b9bcc0', { roughness: .35, metalness: .5 }); rbox(.36, .2, .09, .015, b, 0, 0, 0, g); for (const s of [-1, 1]) { const q = cyl(.062, .062, .008, c, s * .115, 0, 0, g, 24); q.rotation.x = Math.PI / 2; q.position.set(s * .115, .095, .046); const k = cyl(.05, .05, .01, dark(), 0, 0, 0, g, 24); k.rotation.x = Math.PI / 2; k.position.set(s * .115, .095, .048); } box(.1, .07, .004, plain('#4a3a2a', { roughness: .1, emissive: '#ff8a3a', emissiveIntensity: .5 }), 0, .06, .046, g); for (let i = 0; i < 5; i++) box(.016, .012, .014, c, -.045 + i * .022, .2, .02, g); tube([[-.15, .19, 0], [-.14, .26, 0], [.14, .26, 0], [.15, .19, 0]], .008, c, g, 16, 6);
  const L = rbox(.11, .07, .018, .003, plain('#ffffff', { roughness: .4, map: drawing('cassette', 256, 160, (x) => { x.fillStyle = '#f0e6cf'; x.fillRect(0, 0, 256, 160); x.fillStyle = '#2f5a3a'; x.fillRect(0, 0, 256, 54); x.fillStyle = '#f0e6cf'; x.font = '700 30px Georgia'; x.textAlign = 'center'; x.fillText('LE YORKSHIRE', 128, 38); x.fillStyle = '#2b2a28'; x.font = '26px Georgia'; x.fillText('en dix leçons', 128, 92); x.fillText('« Ey up ! »', 128, 134); }) }), .27, 0, .08, g); L.rotation.y = -.4; return g;
}
export function candle(g, x, y, z) { turned([[0, 0], [.035, 0], [.04, .075], [.034, .075], [.03, .01], [0, .01]], plain('#d8b48a', { roughness: .1, transparent: true, opacity: .55 }), x, y, z, g, 14, 8); cyl(.024, .024, .04, plain('#f6e8cc', { emissive: '#ffb060', emissiveIntensity: 1.6 }), x, y + .006, z, g, 12); const f = put(new THREE.SphereGeometry(.009, 8, 8), plain('#fff0c8', { emissive: '#ffc66a', emissiveIntensity: 30 }), x, y + .064, z, g, false); f.scale.y = 1.9; }
// A string of bulbs between two points, sagging. Returns where the bulbs are.
export function garland(g, a, b, n, sag = .3) { const at = t => new V3(...a).lerp(new V3(...b), t).add(new V3(0, -Math.sin(t * Math.PI) * sag, 0)), pts = Array.from({ length: 13 }, (_, i) => at(i / 12).toArray()), out = []; tube(pts, .006, dark(), g, 24, 5); for (let i = 0; i < n; i++) { const p = at((i + .5) / n); cyl(.012, .012, .03, dark(), p.x, p.y - .035, p.z, g, 6); put(new THREE.SphereGeometry(.026, 12, 10), plain('#fff0d6', { emissive: '#ffb765', emissiveIntensity: 9 }), p.x, p.y - .06, p.z, g, false); out.push([p.x, p.y - .06, p.z]); } return out; }
