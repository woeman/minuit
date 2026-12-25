// Pigeons: a flock that walks about, pecks, and goes up with a clatter when a cat gets too close.
// The whole flock is one draw call. Each bird is the same mesh, bent in the graphics card: neck, wings, tail and
// legs each know which part they are, and every bird has its own numbers for how far each is bent.
import * as THREE from 'three';
import { easeOf } from './weather.js';

const V3 = THREE.Vector3, V = (x, y, z) => new V3(x, y, z), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const turnTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

// ---------- the bird ----------
// Built standing: feet at 0, facing +z, a third of a metre from bill to tail.
let bird = null;
function shape(low) {
  if (bird) return bird;
  const pos = [], col = [], part = [], idx = [];   // part: which piece (0 body, 1 open wing, 2 folded wing, 3 tail, 4 leg, 5 eye), and two numbers about where on it
  const c = (h) => new THREE.Color(h).toArray(), blend = (a, b, t) => a.map((v, i) => mix(v, b[i], clamp(t, 0, 1)));
  const put = (p, k, a) => { pos.push(p.x, p.y, p.z); col.push(...k); part.push(...a); return pos.length / 3 - 1; };
  const grid = (nu, nv, f, flip) => { const o = pos.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) put(...f(i / nu, j / nv)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * (nv + 1) + j, b = a + nv + 1; idx.push(...(flip ? [a, a + 1, b, a + 1, b + 1, b] : [a, b, a + 1, a + 1, b, b + 1])); } };
  const GREY = c('#8b95a1'), PALE = c('#a9b1b9'), SLATE = c('#4c5560'), NECK = c('#3f5a55'), BLACK = c('#1d2024'), WHITE = c('#d5d8da'), PINK = c('#b0443d'), BILL = c('#3a3736'), CERE = c('#d9d5cd');
  // body, neck, head and bill in one skin: [z, y, half width, half height]
  const K = [[-.124, .1065, .014, .006], [-.098, .109, .031, .021], [-.06, .113, .042, .036], [-.02, .118, .051, .045], [.02, .124, .055, .051], [.05, .134, .051, .052], [.069, .152, .0355, .037], [.079, .172, .0250, .0255], [.084, .192, .0205, .0205], [.090, .209, .0180, .0185], [.100, .2205, .0172, .0172], [.1115, .2205, .0128, .0132], [.1185, .2175, .0068, .0080], [.1235, .2160, .0040, .0046], [.133, .2150, .0030, .0032], [.1395, .2125, .0014, .0020], [.1410, .2115, .0002, .0003]];
  const C = new THREE.CatmullRomCurve3(K.map(k => V(0, k[1], k[0])), false, 'centripetal'), R = new THREE.CatmullRomCurve3(K.map((k, i) => V(k[2], k[3], i * .02)), false, 'centripetal');
  const nu = low ? 30 : 48, nv = low ? 12 : 20;
  grid(nu, nv, (u, v) => {
    const p = C.getPoint(u), t = C.getTangent(u), r = R.getPoint(u), a = v * Math.PI * 2, up = V(0, t.z, -t.y), k = u * (K.length - 1);
    const s = Math.sin(a), q = Math.cos(a), P = p.clone().addScaledVector(V(1, 0, 0), s * Math.max(0, r.x)).addScaledVector(up, q * Math.max(0, r.y));
    let w = blend(GREY, WHITE, smooth(2.4, 1.2, k) * smooth(-.2, .8, q) * .9);          // pale rump
    w = blend(w, PALE, smooth(.2, -.8, q) * .35 * smooth(6, 3, k)); w = blend(w, NECK, smooth(4.8, 6.6, k)); w = blend(w, SLATE, smooth(8.4, 9.4, k));
    if (k > 11.6) w = blend(w, CERE, smooth(11.7, 12.2, k) * smooth(-.1, .5, q)); if (k > 12.7) w = blend(w, BILL, smooth(12.7, 13.1, k));
    return [P, w, [0, smooth(4.3, 8.2, k), smooth(5, 6.4, k) * smooth(9.6, 8.2, k)]];     // how far it belongs to the head, and how much it shimmers
  });
  // eyes: orange, with a dark middle and a pale ring of skin
  for (const s of [-1, 1]) { const o = V(s * .0158, .2225, .1035); for (const [r, x, k] of [[.0046, 0, CERE], [.0036, .0012, c('#d8641c')], [.0018, .0021, BLACK]]) { const m = put(o.clone().add(V(s * (x + .0012), 0, 0)), k, [5, 1, 0]); const f = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832; f.push(put(o.clone().add(V(s * x, Math.sin(a) * r, Math.cos(a) * r)), k, [5, 1, 0])); } for (let i = 0; i < 10; i++) idx.push(...(s > 0 ? [m, f[(i + 1) % 10], f[i]] : [m, f[i], f[(i + 1) % 10]])); } }
  const bars = (z, y) => Math.max(smooth(.0055, .003, Math.abs(z + .052 - y * .28)), smooth(.0065, .004, Math.abs(z + .024 - y * .3)));
  for (const s of [-1, 1]) {
    // folded wing: a long shell over his side, tips crossing above the tail
    grid(low ? 16 : 26, low ? 5 : 8, (u, v) => {
      const z = mix(.052, -.158, u), b = clamp((z + .112) / .16, 0, 1), W = .058 * Math.pow(Math.sin(clamp(b * .86 + .12, 0, 1) * Math.PI), .55), taper = Math.pow(1 - u, .55), wide = Math.min(1, u * 9 + .25);
      const a = mix(.24, .24 + 1.42 * taper * wide, v), fall = 1 - smooth(.35, 1, u) * .92, H = .050 * Math.pow(Math.sin(clamp(b * .8 + .15, 0, 1) * Math.PI), .6) * fall, y0 = mix(.109, .125, b);
      const P = V(s * (Math.sin(a) * (W + .0065) + .004 * (1 - taper)), y0 + Math.cos(a) * (H + .006) , z); const tip = smooth(.66, .82, u);
      let k = blend(PALE, BLACK, bars(z, (1 - v) * .06) * smooth(.12, .3, v) * (1 - tip)); k = blend(k, c('#33383f'), tip); return [P, k, [2, u, v]];
    }, s > 0);
    // open wing: arm and hand, with the long feathers parted at the tip and the back edge
    const span = .315; grid(low ? 14 : 30, low ? 4 : 7, (u, v) => {
      const lead = .052 + .030 * Math.sin(Math.min(1, u * 1.9) * Math.PI * .5) - .105 * Math.pow(Math.max(0, u - .36) / .64, 1.7), chord = mix(.118, .098, smooth(0, .4, u)) * Math.sqrt(Math.max(.012, 1 - Math.pow(u, 4.5)));
      const fan = u > .42 ? Math.abs(Math.sin(u * 42)) * .020 * v * v * smooth(.42, .6, u) : Math.abs(Math.sin(u * 60)) * .005 * v * v; const z = lead - v * (chord - fan), x = .034 + u * span;
      let k = blend(PALE, BLACK, (smooth(.055, .03, Math.abs(v - .74)) + smooth(.05, .03, Math.abs(v - .52)) * smooth(.4, .3, u)) * smooth(.52, .4, u)); k = blend(k, c('#3b4149'), smooth(.55, .95, u + v * .18)); k = blend(k, SLATE, smooth(.9, 1, v) * .7);
      return [V(s * x, .148 + .010 * Math.sin(v * Math.PI) * (1 - u), z), k, [1, u, v]];
    }, s > 0);
    // legs: a feathered top, a pink shank, three toes in front and one behind
    const stick = (a, b, ra, rb, k, w) => { const d = b.clone().sub(a).normalize(), e = V(1, 0, 0).cross(d).lengthSq() > .01 ? V(1, 0, 0).cross(d).normalize() : V(0, 0, 1), f = d.clone().cross(e); grid(1, 6, (u, v) => { const r = u ? rb : ra, t = v * 6.2832; return [a.clone().lerp(b, u).addScaledVector(e, Math.cos(t) * r).addScaledVector(f, Math.sin(t) * r), k, w]; }); };
    const x = s * .021, foot = V(x, .004, .004), knee = V(x, .046, -.010), W = [4, s, 0]; stick(V(x * .95, .088, .004), knee, .013, .0042, GREY, W); stick(knee, foot, .0030, .0026, PINK, W);
    for (const [dx, dz] of [[-.012, .026], [.001, .031], [.013, .025], [0, -.016]]) stick(foot, V(x + dx, .0018, .004 + dz), .0026, .0012, PINK, W);
  }
  // tail: twelve feathers that slide over each other
  grid(low ? 4 : 6, 12, (u, v) => { const x = (v - .5) * 2, l = u * .105 * (1 - x * x * .07); let k = blend(GREY, BLACK, smooth(.70, .76, u) * smooth(1.0, .97, u) * .95); return [V(x * mix(.021, .031, u), .109 - u * .012 - Math.abs(x) * .004 + (v * 12 % 2) * .0008, -.092 - l), k, [3, u, x]]; }, true);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(part, 3)); g.setIndex(idx); g.computeVertexNormals();
  return bird = g;
}

// a: peck, head forward/back, flap position, flying (0 or 1). b: step, how big the steps are, head turned, how big the flaps are
const BEND = /* glsl */`
attribute vec3 part; attribute vec4 birdA, birdB; varying vec3 vPart; varying vec3 vAt;
mat3 rx( float a ) { float s = sin( a ), c = cos( a ); return mat3( 1., 0., 0., 0., c, s, 0., -s, c ); }
mat3 ry( float a ) { float s = sin( a ), c = cos( a ); return mat3( c, 0., -s, 0., 1., 0., s, 0., c ); }
mat3 rz( float a ) { float s = sin( a ), c = cos( a ); return mat3( c, s, 0., -s, c, 0., 0., 0., 1. ); }
void bend( inout vec3 p, inout vec3 n ) {
  float id = part.x, fly = birdA.w; vPart = part; vAt = p;
  if ( id < .5 || id > 4.5 ) { // neck and head
    float h = part.y; vec3 c = vec3( 0., .150, .062 ); mat3 m = rx( h * ( birdA.x * 1.75 + fly * .55 ) ); vec3 q = m * ( p - c ); n = m * n;
    q += vec3( 0., -birdA.x * .028 * h, birdA.y * h + birdA.x * .012 * h ); p = q + c;
    float t = birdB.z * smoothstep( .55, 1., h ); vec3 e = vec3( 0., .2, .088 ); mat3 r = ry( t ); if ( birdA.x < .3 ) { p = r * ( p - e ) + e; n = r * n; }
  } else if ( id < 1.5 ) { // open wings: the arm leads, the hand follows
    float s = sign( p.x ), u = part.y, beat = sin( birdA.z ), late = sin( birdA.z - .95 ), amp = birdB.w;
    vec3 sh = vec3( s * .034, .148, .03 ); float a = .12 + beat * .95 * amp, b = late * .75 * amp - .10;
    vec3 q = p - sh; float el = .13; if ( abs( q.x ) > el ) { vec3 k = vec3( s * el, 0., 0. ); q = rz( s * b * smoothstep( .38, .62, u ) ) * ( q - k ) + k; n = rz( s * b ) * n; }
    // it twists to push air down and back, and draws in a little on the way up
    q.xz *= mix( 1., .84 - .10 * u, max( 0., cos( birdA.z ) ) * amp ); q = rx( -cos( birdA.z ) * .42 * amp * u ) * q;
    p = ( rz( s * a ) * q + sh ); n = rz( s * a ) * n; p = mix( vec3( 0., .12, 0. ), p, smoothstep( .02, .25, fly ) );
  } else if ( id < 2.5 ) p = mix( p, vec3( 0., .12, 0. ), step( .1, fly ) ); 
  else if ( id < 3.5 ) { float fan = 1. + fly * ( .9 + 1.6 * birdB.x * step( .5, fly ) ); p.x *= mix( 1., fan, part.y ); p.y += fly * .012 * part.y; }
  else { // legs
    float s = part.y, k = sin( birdB.x * 6.2832 + s * 1.5708 ); vec3 c = vec3( 0., .082, 0. ), q = p - c; q = rx( -k * .55 * birdB.y ) * q; q.y += max( 0., cos( birdB.x * 6.2832 + s * 1.5708 ) ) * .012 * birdB.y;
    q = mix( q, rx( 1.35 ) * q * .8, fly ); p = q + c;
  }
  // the body tips forward to peck
  if ( id < 3.5 || id > 4.5 ) { mat3 t = rx( birdA.x * .50 ); vec3 c = vec3( 0., .082, 0. ); p = t * ( p - c ) + c; n = t * n; }
}
`;
function dressUp(m, name) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BEND);
    if (s.vertexShader.includes('#include <beginnormal_vertex>') && name === 'bird') s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 bent = position, objectNormal = normal; bend( bent, objectNormal );').replace('#include <begin_vertex>', 'vec3 transformed = bent;');
    else s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 bent = position, bn = vec3( 0., 1., 0. ); bend( bent, bn ); vec3 transformed = bent;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPart; varying vec3 vAt;').replace('#include <color_fragment>', `#include <color_fragment>
      { // feathers: rows of small ones on the body, long ones with dark shafts on the wings and tail
        float f = 1.; vec2 q = vAt.zy * vec2( 150., 190. ) + vec2( 0., vAt.x * 120. );
        if ( vPart.x < .5 ) { vec2 c = vec2( q.x + .5 * mod( floor( q.y ), 2. ), q.y ); vec2 e = fract( c ) - vec2( .5, 0. ); f = mix( 1., .84 + .26 * smoothstep( .2, .62, length( e ) ), smoothstep( .9, .2, max( length( dFdx( q ) ), length( dFdy( q ) ) ) ) * ( 1. - vPart.z ) ); }
        else if ( vPart.x < 2.5 ) { float n = vPart.x < 1.5 ? vPart.y * 21. : ( vPart.z * 5. + vPart.y * 3. ), e = fract( n ); f = .90 + .16 * e - .16 * smoothstep( .1, .0, abs( e - .5 ) ) * step( vPart.x, 1.5 ); if ( vPart.x < 1.5 && ! gl_FrontFacing ) diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .62, .65, .68 ), .72 ); }
        diffuseColor.rgb *= f; }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if ( vPart.x < .5 && vPart.z > .01 ) { // the neck turns from green to purple as the light moves round it
        float v = abs( dot( normal, normalize( vViewPosition ) ) ); vec3 sheen = mix( vec3( .20, .08, .24 ), vec3( .05, .20, .14 ), smoothstep( .25, .85, v + ( vAt.y - .17 ) * 6. ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, sheen * .85, vPart.z * .72 ); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n if ( vPart.x < .5 ) roughnessFactor = mix( roughnessFactor, .36, vPart.z ); if ( vPart.x > 4.5 ) roughnessFactor = .08;');
  };
  m.customProgramCacheKey = () => 'minuit-' + name; return m;
}

// ---------- the flock ----------
const COATS = ['#ffffff', '#ffffff', '#e8ecf2', '#8d8f96', '#d8b9a4', '#6b6d74', '#f4f0ea'];
export class Flock {
  // homes: [[x, z, radius], ...] where they feed. perches: [[x, y, z, yaw], ...] where they go when frightened.
  constructor(game, level, { homes, perches, n = 12 }) {
    this.game = game; this.level = level; this.homes = homes; this.perches = perches; this.t = 0; this.onScatter = null; this.onNear = null;
    const low = game.low; this.max = low ? Math.ceil(n * .6) : n;
    const geo = shape(low).clone(); this.A = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4); this.B = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4); geo.setAttribute('birdA', this.A); geo.setAttribute('birdB', this.B);
    const M = this.mesh = new THREE.InstancedMesh(geo, dressUp(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, side: THREE.DoubleSide }), 'bird'), this.max);
    M.customDepthMaterial = dressUp(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), 'birdshadow');
    M.castShadow = M.receiveShadow = true; M.frustumCulled = false; M.raycast = () => { }; M.userData.dynamic = M.userData.mover = true; level.scene.add(M);
    this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ';
    this.birds = Array.from({ length: this.max }, (_, i) => {
      const h = homes[i % homes.length], p = this._spot(h) || V(h[0], 0, h[1]); M.setColorAt(i, new THREE.Color(COATS[i * 5 % COATS.length]));
      return { i, home: h, p, yaw: Math.random() * 6.28, state: 'walk', t: Math.random() * 2, to: null, peck: 0, peckT: 0, step: Math.random(), amp: 0, look: 0, lookTo: 0, flap: Math.random() * 6, flapAmp: 0, pitch: 0, roll: 0, fly: 0, fear: 0, size: .94 + Math.random() * .13, speed: 0, wait: 0 };
    });
  }
  _spot([x, z, r]) {
    for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r, p = V(x + Math.cos(a) * d, 0, z + Math.sin(a) * d); p.y = this.level.world.groundAt(p.x, p.z, .02); if (!this.level.world.blocked(p.x, p.z, p.y, .09, .25)) return p; }
    return null;
  }
  // Everybody up. from: what frightened them.
  startle(from, r = 2.2) { let n = 0; for (const b of this.birds) if (b.state !== 'fly' && b.state !== 'perch' && !b.fear && b.p.distanceTo(from) < r) { b.fear = .02 + Math.random() * .22 + b.p.distanceTo(from) * .05; b.from = from.clone(); n++; } return n; }

  _path(b, to, quick) { // a curve through the air: up hard, across, and down with the brakes on
    const d = b.p.distanceTo(to), up = quick ? 1.2 + Math.random() * .8 : .7, away = quick && b.from ? b.p.clone().sub(b.from).setY(0).normalize() : to.clone().sub(b.p).setY(0).normalize();
    const c1 = b.p.clone().addScaledVector(away, 1.1 + Math.random() * .7).add(V(0, up + Math.max(0, to.y - b.p.y) * .35, 0)), c2 = to.clone().lerp(b.p, .28).add(V((Math.random() - .5) * 1.2, to.y > b.p.y ? .7 : 1.5, 0));
    b.curve = new THREE.CubicBezierCurve3(b.p.clone(), c1, c2, to.clone()); b.k = 0; b.T = d / (quick ? 5.6 : 4.6) + .55; b.state = 'fly'; b.goal = to; b.quick = quick;
  }
  _perch() { const free = this.perches.filter(q => !this.birds.some(b => (b.state === 'perch' ? b.p : b.goal)?.distanceToSquared(V(q[0], q[1], q[2])) < .02)); return free.length ? free[(Math.random() * Math.min(free.length, 14)) | 0] : null; }

  update(dt) {
    const { game, level } = this, P = game.player, cat = P.pos, calm = game.carrying || !game.cat.root.visible, on = Math.max(3, Math.ceil(this.max * (1 - easeOf(game) * (game.low ? .3 : .5))));
    this.mesh.count = on; this.t += dt; let near = 9, up = 0; const people = (level.people || []).filter(h => h.root.visible && h.speed > .2);
    const quickCat = P.arc ? 2.2 : P.speed, scare = calm ? 0 : P.sneaking ? .62 : quickCat > .3 ? 1.35 + quickCat * .35 : .8;
    for (const b of this.birds) {
      if (b.i >= on) continue; b.t -= dt; const d = Math.hypot(b.p.x - cat.x, b.p.z - cat.z, b.p.y - cat.y), ground = b.state === 'walk';
      if (ground) {
        near = Math.min(near, d);
        if (!b.fear && d < scare) { this.startle(b.p.clone().lerp(cat, .5), 1.9); if (!b.fear) { b.fear = .02; b.from = cat.clone(); } }
        if (b.fear) { b.fear -= dt; if (b.fear <= 0) { b.fear = 0; const q = this._perch(); if (q) { b.face = q[3]; this._path(b, V(q[0], q[1], q[2]), true); } else { const s = this._spot(this.homes[(Math.random() * this.homes.length) | 0]) || b.p.clone().add(V(4, 0, 0)); b.face = null; this._path(b, s, true); } up++; } }
        // a wary eye on him before that
        const wary = !calm && d < scare + 1.1; b.lookTo = wary ? clamp(turnTo(b.yaw, Math.atan2(cat.x - b.p.x, cat.z - b.p.z) + 1.1), -.9, .9) : Math.sin(this.t * .7 + b.i * 2) > .6 ? Math.sin(b.i * 9) * .9 : 0;
        let away = null; for (const h of people) { const q = h.root.position, e = Math.hypot(q.x - b.p.x, q.z - b.p.z); if (e < .3) { b.fear ||= .03; b.from = q.clone(); } else if (e < 1.0) away = q; }
        if (away || (wary && P.sneaking)) { const f = away || cat, a = Math.atan2(b.p.x - f.x, b.p.z - f.z); b.to = V(b.p.x + Math.sin(a) * .8, 0, b.p.z + Math.cos(a) * .8); b.hurry = away ? 2.1 : 1.3; b.wait = 0; b.peckT = 0; }
        else if (b.wait > 0) { b.wait -= dt; b.to = null; }
        else if (!b.to || b.t < 0) { b.hurry = 1; b.t = 2 + Math.random() * 4; if (Math.random() < .55) { b.wait = .8 + Math.random() * 2.2; b.peckT = wary ? 0 : b.wait; } else b.to = this._spot(b.home); }
        let v = 0; if (b.to) { const dx = b.to.x - b.p.x, dz = b.to.z - b.p.z, l = Math.hypot(dx, dz); if (l < .05) { b.to = null; } else { v = .24 * b.hurry; b.yaw += clamp(turnTo(b.yaw, Math.atan2(dx, dz)), -dt * 5, dt * 5); const x = b.p.x + Math.sin(b.yaw) * v * dt, z = b.p.z + Math.cos(b.yaw) * v * dt; if (level.world.blocked(x, z, b.p.y, .07, .25)) b.to = null; else b.p.set(x, level.world.groundAt(x, z, b.p.y + .02), z); } }
        b.speed = v; b.step = (b.step + dt * v * 7.5) % 1; b.amp += ((v ? 1 : 0) - b.amp) * Math.min(1, dt * 10);
        // the head stays still in the air while the body walks under it, then shoots forward: twice a stride
        const h = (b.step * 2) % 1, bob = h < .72 ? mix(.012, -.012, h / .72) : mix(-.012, .012, (h - .72) / .28); b.bob = bob * b.amp;
        b.peckT = Math.max(0, b.peckT - dt); const pk = b.peckT > .3 && !b.fear && !(wary) ? Math.pow(Math.max(0, Math.sin(this.t * 5.2 + b.i * 1.7)), .6) * (Math.sin(this.t * 1.1 + b.i) > -.35 ? 1 : 0) : 0; b.peck += (pk - b.peck) * Math.min(1, dt * 17);
        b.fly = 0; b.flapAmp = 0; b.pitch += (0 - b.pitch) * Math.min(1, dt * 12); b.roll = 0;
      } else if (b.state === 'fly') {
        b.k += dt / b.T; const k = clamp(b.k, 0, 1), e = b.quick ? k * (1.25 - .25 * k) : k * k * (3 - 2 * k) * .5 + k * .5, q = Math.min(1, e), was = b.p.clone(); b.curve.getPoint(q, b.p); const dir = b.p.clone().sub(was); b.fly = 1; b.peck = b.bob = 0; b.amp = 0;
        if (dir.lengthSq() > 1e-8) { const y = Math.atan2(dir.x, dir.z), dy = turnTo(b.yaw, y); b.yaw += dy * Math.min(1, dt * 10); b.roll += (clamp(-dy * 1.6, -.9, .9) - b.roll) * Math.min(1, dt * 6); const climb = Math.atan2(dir.y, Math.hypot(dir.x, dir.z)); b.pitch += ((k > .84 ? -.75 : -climb * .55 - .12) - b.pitch) * Math.min(1, dt * 8); }
        const hard = Math.max(smooth(.42, .1, k), smooth(.74, .9, k)), glide = Math.sin(this.t * 1.9 + b.i) > .1 ? .75 : .12; b.flapAmp += (Math.max(hard, glide) - b.flapAmp) * Math.min(1, dt * 7); b.flap += dt * mix(34, 56, hard); b.step = hard;
        if (b.k >= 1) { b.p.copy(b.goal); b.pitch = b.roll = 0; if (b.goal.y > 1) { b.state = 'perch'; b.t = 9 + Math.random() * 13; if (b.face != null) b.yaw = b.face + (Math.random() - .5) * .7; } else { b.state = 'walk'; b.wait = .5; b.to = null; } b.fly = 0; }
      } else { // up on a ledge, waiting for the cat to go away
        b.fly = b.peck = b.amp = b.bob = 0; b.lookTo = Math.sin(this.t * .8 + b.i * 3) * .9; if (b.t < 0) { const s = this._spot(b.home); if (!s || Math.hypot(s.x - cat.x, s.z - cat.z) < 4) b.t = 3; else { b.from = null; this._path(b, s, false); } }
      }
      b.look += (b.lookTo - b.look) * Math.min(1, dt * 9);
      const o = this.o; o.position.copy(b.p); if (b.fly) o.position.y -= .05; o.rotation.set(b.pitch, b.yaw, b.roll); o.scale.setScalar(b.size); o.updateMatrix(); this.mesh.setMatrixAt(b.i, o.matrix);
      this.A.setXYZW(b.i, b.peck, b.bob || 0, b.flap, b.fly); this.B.setXYZW(b.i, b.step, b.amp, b.look, b.flapAmp);
    }
    this.mesh.instanceMatrix.needsUpdate = this.A.needsUpdate = this.B.needsUpdate = true; this.near = near;
    // stock still and low, with a pigeon in front of him, he can't help himself
    P.stalking = !calm && P.sneaking && near < 2.4;
    if (up) { this.burst = (this.burst || 0) + up; this.quiet = .35; }
    if (this.burst && (this.quiet -= dt) < 0) { const n = this.burst; this.burst = 0; this.onScatter?.(n); }
    if (up) this.onUp?.(up, this.birds.find(b => b.state === 'fly').p);
  }
  dispose() { this.game.player.stalking = false; this.mesh.customDepthMaterial.dispose(); }
}
