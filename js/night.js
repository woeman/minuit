// One night in Paris, from sunset to dawn. Every place has its own hour, and everything about that hour is in HOURS:
// the sky, the sun or moon, which windows are lit, the mist, and how Pépin's coat catches it.
//  - To give a new level an hour, add it here, call `const H = nightfall('id')` first thing in its build(), pass H to
//    sky(), lights() and shaft(), and bake its light (README, "Changing the light").
//  - A level that is not in the list gets the old daylight.
import * as THREE from 'three';
import { liveU } from './live.js';

const V3 = THREE.Vector3;
const lin = (hex, k = 1) => { const c = new THREE.Color(hex).multiplyScalar(k); return new V3(c.r, c.g, c.b); };

// time: what the clocks say.   dir, color, power: the sun or the moon, as [x, y, z] towards it.
// sky: top and low (colours overhead and at the skyline), glow and gk (the band above the roofs), cloud and stars 0 to 1,
//      disc (the sun's or moon's own colour), dk (its brightness), size (its radius in radians), moon (draw its face).
// fill: how much of the bounced light to keep; less makes deeper shadows.
// fog: [colour, brightness, near, far].   exposure, adapt: the camera.   panes: which of the eight painted windows are lit; win: how brightly.
// lamps: street lamps are on.   shop: how much brighter shop windows are than by day.   wet: the ground starts wet and stays so.
// mist (desktop only): dens near the ground and base everywhere, fall (metres it thins over), amb (its own colour), beam (sunbeams in it).
// coat: [shine, glow, eyes], against his daylight coat.   birds: how many are awake.
export const HOURS = {
  home: {
    time: [21, 24], dir: [-2.2, 4.6, -8], color: '#ffb676', power: 30, warm: '#ffb06a',
    sky: { top: '#7fa0d6', low: '#f6c6b4', glow: '#ff9c5c', gk: 1, k: 2.6, cloud: .55, stars: 0, disc: '#ffc27a', dk: 60, size: .03 },
    hemi: '#c9b8b4', ground: '#7a5236', exposure: 1.2, adapt: .32, panes: [2, 5], win: 1.1, lamps: true, shop: 1.2,
    mist: { dens: 0, base: .014, fall: 8, amb: ['#a08a88', .08], beam: 3 }, coat: [1.3, 1.15, 1.1], birds: .8,
  },
  lobby: {
    time: [22, 6], dir: [-2.2, 4.4, -7.5], color: '#8fa8ff', power: 3.2, warm: '#b7c6ff', fill: .5,
    sky: { top: '#0e1838', low: '#4a4f86', glow: '#e0764a', gk: .35, k: 1, cloud: .5, stars: .5, disc: '#fff1d6', dk: 5, size: .03, moon: true },
    hemi: '#8f9ac0', ground: '#5a4a3a', exposure: 1, adapt: .2, panes: [1, 2, 5], win: 1.4, lamps: true, shop: 1.4,
    mist: { dens: .004, base: .008, fall: 4, amb: ['#5a5570', .03], beam: .6 }, coat: [2, 1.6, 1.6], birds: 0,
  },
  toits: {   // up and down: the light that comes back off the sky and off the lit streets (it works its own light out, see js/roofs.js)
    time: [23, 0], dir: [5, 2.75, -9], color: '#9db8ff', power: 3.4, warm: '#a9c0ff',
    sky: { top: '#070d26', low: '#2f3d70', glow: '#e08046', gk: .30, k: 1.15, cloud: .5, stars: 1, disc: '#fff1d6', dk: 1.3, size: .105, moon: true },
    hemi: '#6a80b8', ground: '#5a4234', up: ['#5f78bf', .62], down: ['#ff9448', .8], fog: ['#4a3f6e', .55, 40, 620], exposure: 1.15, adapt: .08, panes: [1, 2, 5, 7], win: 1.5, lamps: true, shop: 1.4,
    coat: [1.6, 1, 1.8], birds: 0,
  },
  street: {
    time: [0, 0], dir: [-9, 8.2, -4.2], color: '#8fb0ff', power: .62, warm: '#9db8ff',
    sky: { top: '#050a1e', low: '#22315a', glow: '#c87a45', gk: .13, k: 1.5, cloud: .6, stars: 1, disc: '#fff1d6', dk: 6, size: .032, moon: true },
    hemi: '#5a6a96', ground: '#3a342e', fog: ['#1c2947', .7, 8, 170], exposure: .9, adapt: .22, panes: [2, 5, 7], win: 1.7, lamps: true, shop: 1.1, wet: .92,
    mist: { dens: .011, base: .0022, fall: 3.2, amb: ['#22335e', .5], beam: .45 }, coat: [2.2, .6, 2.6], birds: 0,
  },
  bus: {
    time: [0, 26], dir: [6, 6.5, 9], color: '#9ab6ff', power: 1.1, warm: '#a9c0ff',
    sky: { top: '#050a1e', low: '#26345e', glow: '#d08048', gk: .20, k: 1.1, cloud: .45, stars: 1, disc: '#fff1d6', dk: 7, size: .034, moon: true },
    hemi: '#7080a8', ground: '#3a342e', fog: ['#1c2947', .8, 30, 700], exposure: .82, adapt: .34, panes: [2, 5, 7], win: 1.5, lamps: true, shop: 1.5,
    coat: [1.4, 1.3, 2.2], birds: 0,
  },
  office: {
    time: [1, 38], dir: [-14, 13, -8], color: '#8aa8ff', power: .5, warm: '#ffc48a',
    sky: { top: '#040717', low: '#1c2850', glow: '#b86c40', gk: .12, k: 1.5, cloud: .7, stars: 1, disc: '#fff1d6', dk: 5, size: .03, moon: true },
    hemi: '#5a6a96', ground: '#3a342e', fog: ['#17223e', .7, 8, 200], exposure: .84, adapt: .22, panes: [5], win: 1.6, lamps: true, shop: 1.3, wet: .7,
    mist: { dens: .012, base: .0024, fall: 3, amb: ['#1e2c54', .5], beam: .4 }, coat: [2.3, 1, 2.4], birds: 0,
  },
  metro: { time: [0, 48], exposure: .95, coat: [1.2, 1.1, 1.3], birds: 0 },   // no sky: the last trains
  boulangerie: {
    time: [5, 12], dir: [-3.4, 4.6, -7.5], color: '#9fb4e8', power: 1.3, warm: '#ffcf9a',
    sky: { top: '#15264f', low: '#6f7fae', glow: '#ff9c78', gk: .28, k: .95, cloud: .35, stars: .55, disc: '#f3f0ff', dk: 3, size: .026, moon: true },
    hemi: '#7f90bc', ground: '#4a4038', fog: ['#4a5a86', .7, 10, 240], exposure: .92, adapt: .32, panes: [1, 5], win: 1.4, lamps: true, shop: 1.3,
    mist: { dens: .013, base: .003, fall: 3, amb: ['#4a5e96', .4], beam: .4 }, coat: [1.8, 1.5, 1.6], birds: .5,
  },
  gare: {
    time: [6, 17], dir: [-3.0, 3.6, -10], color: '#ffb274', power: 34, warm: '#ffc890', fill: .3,
    sky: { top: '#4d78b4', low: '#d9a69a', glow: '#ff9a58', gk: .7, k: .7, cloud: .5, stars: 0, disc: '#ffc47a', dk: 60, size: .028 },
    hemi: '#b9b6c4', ground: '#8a7058', fog: ['#dba58a', .65, 26, 190], exposure: .80, adapt: .25, panes: [5], win: .6, lamps: true, shop: 1,
    mist: { dens: .0065, base: .0022, fall: 16, amb: ['#8d7a80', .15], beam: 2.6 }, coat: [1.6, 1.1, 1.1], birds: 1.2,
  },
  quai: {
    time: [6, 51], dir: [-7.5, 2.7, 5.2], color: '#ffa668', power: 21, warm: '#ffcf9c', fill: .55,
    sky: { top: '#4f74b4', low: '#eaa89a', glow: '#ff945c', gk: .8, k: .75, cloud: .6, stars: 0, disc: '#ffd0a0', dk: 60, size: .028 },
    hemi: '#c6c8d8', ground: '#8a7058', fog: ['#e0a894', .75, 24, 380], exposure: .82, adapt: .25, panes: [5], win: .5, lamps: true, shop: 1,
    mist: { dens: .016, base: .0016, fall: 2.6, amb: ['#a08cb0', .25], beam: 1.3 }, coat: [1.4, 1.1, 1.1], birds: 1.3,
  },
};

const DAY = { day: true, panes: null };
export let now = DAY;                                                    // the hour of the level being built; the buildings and lamps read it
export function nightfall(id) { const h = HOURS[id]; now = h ? { ...h, id } : DAY; return now; }
export const clock = (id, plus = 0) => { const [h, m] = HOURS[id]?.time || [10, 17], t = (h * 60 + m + plus) % 1440, two = v => String(v).padStart(2, '0'); return `${two(t / 60 | 0)}:${two(t % 60)}`; };

// ---------- the sky ----------
// Clouds take many sums for every point, so they are worked out once, into a picture; the stars, the moon and the sun
// are drawn sharp on top of it every frame, which costs next to nothing.
const NOISE = /* glsl */`
  float h( vec3 p ) { p = fract( p * .3183 + .1 ); p *= 17.; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
  float n( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f ); return mix( mix( mix( h( i ), h( i + vec3( 1, 0, 0 ) ), f.x ), mix( h( i + vec3( 0, 1, 0 ) ), h( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( h( i + vec3( 0, 0, 1 ) ), h( i + vec3( 1, 0, 1 ) ), f.x ), mix( h( i + vec3( 0, 1, 1 ) ), h( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
  float fbm( vec3 p ) { float a = .5, s = 0.; for ( int i = 0; i < 6; i ++ ) { s += a * n( p ); p = p * 2.03 + 1.7; a *= .5; } return s; }`;
const PAINT = /* glsl */`varying vec2 u; uniform vec3 sun, top, low, glow, disc; uniform float cloud; ${NOISE}
  void main() { // the picture wraps round: across is the compass, up is the height above the skyline
    float a = ( u.x - .5 ) * 6.2831853, y = sin( ( u.y - .5 ) * 3.14159265 ), c = sqrt( max( 0., 1. - y * y ) ); vec3 r = vec3( sin( a ) * c, y, cos( a ) * c );
    float e = max( r.y, 0. ), q = acos( clamp( dot( r, sun ), -1., 1. ) );
    vec3 k = mix( low, top, pow( smoothstep( -.02, .75, r.y ), .55 ) ) + glow * exp( -e * 9. ) * ( .45 + .55 * smoothstep( -1., .9, dot( normalize( r.xz + 1e-4 ), normalize( sun.xz ) ) ) );
    vec3 w = r / ( e + .22 ) * vec3( 1.5, 1., 1.5 ); float f = fbm( w * 1.25 + fbm( w * 2.1 ) * .8 ), over = smoothstep( .62 - cloud * .38, .95 - cloud * .25, f );
    k += disc * ( exp( -q * 7. ) * .10 + exp( -q * 22. ) * .22 ) * ( .35 + over * .5 );
    k = mix( k, low * 1.15 + glow * exp( -e * 5. ) * .9 + disc * ( exp( -q * 3.2 ) * .11 * ( 1.4 - f ) + .006 ), over * .85 );
    gl_FragColor = vec4( k, over ); }`;
const DOME = /* glsl */`varying vec3 d; uniform sampler2D paint; uniform vec3 sun, disc; uniform float size, stars, face, dim; uniform vec3 lvFlash; ${NOISE}
  void main() { vec3 r = normalize( d ); vec4 p = texture2D( paint, vec2( atan( r.x, r.z ) / 6.2831853 + .5, asin( clamp( r.y, -1., 1. ) ) / 3.14159265 + .5 ) ); vec3 c = p.rgb;
    if ( stars > 0. && r.y > .02 ) { vec3 q = floor( r * 210. ), o = fract( r * 210. ) - .5; float tw = h( q + 9. ); c += stars * step( .9955, h( q * 1.7 ) ) * smoothstep( .28, .0, length( o ) ) * ( .3 + 2.5 * tw * tw ) * vec3( .85, .92, 1. ) * smoothstep( .02, .3, r.y ) * ( 1. - p.a ); }
    float a = acos( clamp( dot( r, sun ), -1., 1. ) );
    if ( a < size ) { float k = 1.; if ( face > .5 ) { vec3 v = normalize( cross( sun, vec3( 0., 1., 0. ) ) ), w = cross( v, sun ); vec2 m = vec2( dot( r, v ), dot( r, w ) ) / size; k = ( .45 + .75 * smoothstep( .3, .62, fbm( vec3( m * 1.6, 3. ) ) ) + .12 * fbm( vec3( m * 7., 1. ) ) ) * ( .62 + .38 * sqrt( max( 0., 1. - dot( m, m ) ) ) ); }
      c += disc * k * smoothstep( size, size * .965, a ) * ( 1. - p.a * .82 ); }
    gl_FragColor = vec4( c * dim + lvFlash * ( .12 + 1.1 * p.a * p.a ) * smoothstep( -.05, .25, r.y ), 1. );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
let quad = null;
const paint = (renderer, U, target) => {
  quad ||= { m: new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: PAINT, uniforms: Object.fromEntries(['sun', 'top', 'low', 'glow', 'disc', 'cloud'].map(k => [k, { value: null }])), depthTest: false, depthWrite: false })), c: new THREE.Camera() };
  quad.m.frustumCulled = false; const m = quad.m.material; for (const k in m.uniforms) m.uniforms[k].value = U[k].value; m.uniformsNeedUpdate = true;   // same holders every time: three.js keeps the first set it is given
  const was = renderer.getRenderTarget(); renderer.setRenderTarget(target); renderer.render(quad.m, quad.c); renderer.setRenderTarget(was);
};
export function nightSky(scene, H, low) {
  const S = H.sky, U = { sun: { value: new V3(...H.dir).normalize() }, top: { value: lin(S.top, S.k) }, low: { value: lin(S.low, S.k) }, glow: { value: lin(S.glow, S.gk) }, disc: { value: lin(S.disc, S.dk) }, cloud: { value: S.cloud },
    paint: { value: null }, size: { value: S.size }, stars: { value: S.stars }, face: { value: S.moon ? 1 : 0 }, dim: { value: 1 }, lvFlash: liveU.lvFlash };
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: DOME }));
  m.renderOrder = -1; m.frustumCulled = false; m.raycast = () => { }; m.userData.sky = m.userData.dynamic = true; scene.add(m);
  let rt = null; const w = low ? 1024 : 2048;
  m.userData.paint = (renderer) => { if (rt) return; rt = new THREE.WebGLRenderTarget(w, w / 2, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping }); paint(renderer, U, rt); U.paint.value = rt.texture; };
  m.geometry.addEventListener('dispose', () => { rt?.dispose(); rt = null; });
  // the same sky as numbers, without the sun or moon itself, for tools/light
  m.userData.numbers = (renderer, x = 128, y = 64) => { const t = new THREE.WebGLRenderTarget(x, y, { type: THREE.FloatType, depthBuffer: false }), a = new Float32Array(x * y * 4); paint(renderer, U, t); renderer.readRenderTargetPixels(t, 0, 0, x, y, a); t.dispose(); return { x, y, a }; };
  return m;
}

// ---------- lamps and what they light ----------
export const LAMP = { color: [1, .67, .38], power: 46, y: 3.59, dir: [0, -1, 0], edge: -.2 };   // most of a lantern's light goes down
// Called once a level has been built: finds its street lamps, adds them to the light that gets baked, and hangs a soft glow round everything bright.
export function lampsOn(level, low) {
  const H = level.hour, L = level.light; if (!H || H.day || !L) return; const { scene } = level, at = new V3();
  scene.updateMatrixWorld(true); const heads = [], moving = [];
  // anything that carries its own light says so in userData.glow = [{ at, color, k }], in its own space
  scene.traverse(o => { for (const l of o.userData.glow || []) moving.push({ on: o, from: l.at, color: l.color, k: l.k }); });
  if (H.lamps) scene.traverse(o => { if (!o.userData.lantern) return; let m = false; for (let p = o; p; p = p.parent) if (p.userData.dynamic) m = true; if (m) moving.push({ on: o, from: [0, LAMP.y, 0], color: LAMP.color, k: 1 }); else { o.localToWorld(at.set(0, LAMP.y, 0)); heads.push([at.x, at.y, at.z]); } });
  L.lamps = [...(L.lamps || []), ...heads.map(pos => ({ pos, color: LAMP.color, power: LAMP.power, r: .25, dir: LAMP.dir, edge: LAMP.edge })), ...(level.glows || []).filter(g => g.power).map(g => ({ pos: g.at, color: g.color, power: g.power, r: g.r || .3 }))];
  level.halos = [...heads.map(p => ({ at: p, color: LAMP.color, k: 1 })), ...(level.glows || []).filter(g => g.halo).map(g => ({ at: g.at, color: g.color, k: g.halo })), ...moving.map(m => ({ ...m, at: [0, -50, 0] }))];
  const all = level.halos; if (!all.length) return;
  // soft discs that always face the camera; look.js puts them away when it draws real mist
  const g = new THREE.InstancedBufferGeometry(); g.setIndex([0, 1, 2, 1, 3, 2]); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.instanceCount = all.length;
  const P = new THREE.InstancedBufferAttribute(new Float32Array(all.length * 4), 4), Q = new THREE.InstancedBufferAttribute(new Float32Array(all.length * 3), 3); all.forEach((h, i) => { P.setXYZW(i, ...h.at, Math.sqrt(h.k) * 1.5); Q.setXYZ(i, ...h.color); }); g.setAttribute('at', P); g.setAttribute('tint', Q);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'attribute vec4 at; attribute vec3 tint; varying vec2 u; varying vec3 c; void main(){ vec4 v = viewMatrix * vec4( at.xyz, 1. ); float d = length( v.xyz ); v.xyz *= max( .2, 1. - .3 / d ); v.xy += position.xy * at.w; u = position.xy; c = tint * smoothstep( .4, 1.6, d ) * exp( -d * .02 ); gl_Position = projectionMatrix * v; }',
    fragmentShader: `varying vec2 u; varying vec3 c; void main(){ float r = length( u ); if ( r > 1. ) discard; float f = 1. - r; gl_FragColor = vec4( c * ( .09 * f * f + .45 * pow( f, 7. ) ) * ${low ? '1.25' : '1.'}, 1. );
      #include <colorspace_fragment>
    }` }));
  m.frustumCulled = false; m.renderOrder = 4; m.raycast = () => { }; m.userData.dynamic = m.userData.halo = true; scene.add(m); level.haloes = m;
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  level.carryHalos = moving.length ? () => { all.forEach((h, i) => { if (!h.on) return; if (shown(h.on)) h.on.localToWorld(at.set(...h.from)); else at.set(0, -50, 0); h.at[0] = at.x; h.at[1] = at.y; h.at[2] = at.z; P.setXYZ(i, at.x, at.y, at.z); }); P.needsUpdate = true; } : null;
}
