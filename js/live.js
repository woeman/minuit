// Lights that move, flicker and go out: headlights, torches, lightning, neon, sparks and fireworks.
// Everything that stands still is worked out ahead of time (tools/light); these are added on top while the game runs.
//  - A level puts them in its `live` list: level.live = [lamp({ ... })]. Change a lamp's numbers whenever you like.
//  - Only the few that matter most from where the camera is are drawn: six on computers, three on phones.
//  - On computers two of them throw real shadows, and those with a beam show it in the mist. Phones get a painted beam.
import * as THREE from 'three';
import { speed } from './speed.js';

const V3 = THREE.Vector3, V4 = THREE.Vector4, MOST = 6, FEW = 3, SHADOWS = 2, LAYER = 7, MAP = 1024;
const array = (n, f) => ({ value: Array.from({ length: n }, f) }), nothing = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); nothing.needsUpdate = true;

// pos: where it is, and dir where it points (none: every way). on: something it is fixed to; pos and dir are then in that thing's own space.
// color, power: like the lamps in a level's light. range: metres it reaches. angle: half the width of its cone, in degrees; soft: how much of that is a soft edge.
// shadow: may throw shadows. beam: how much of it shows in the air. ripple: light thrown up off water. near: nothing closer than this throws a shadow.
export const lamp = (o) => ({ pos: [0, 0, 0], dir: null, on: null, color: [1, .9, .7], power: 10, range: 12, angle: 30, soft: .5, shadow: false, beam: 0, ripple: 0, near: .3, first: 1, lit: true, ...o });

// Shared by every material, the sky and the mist.
export const liveU = {
  lvP: array(MOST, () => new V4()), lvD: array(MOST, () => new V4()), lvC: array(MOST, () => new V3()), lvK: array(MOST, () => new V4()),
  lvS0: { value: nothing }, lvS1: { value: nothing }, lvM: array(SHADOWS, () => new THREE.Matrix4()),
  lvFlash: { value: new V3() }, lvDim: { value: new V3(1, 1, 1) }, lvT: { value: 0 },
};
export const keyU = { kyP: array(2, () => new V4()), kyC: array(2, () => new V3()) };
export const lights = () => speed.low ? FEW : MOST;

// lvP: place, range. lvD: direction, outer edge (-2: every way). lvK: inner edge, ripple, which shadow (0: none), beam.
export const LIVE_PARS = /* glsl */`
#ifdef MINUIT_LIVE
  uniform vec4 lvP[ MINUIT_LIVE ], lvD[ MINUIT_LIVE ], lvK[ MINUIT_LIVE ]; uniform vec3 lvC[ MINUIT_LIVE ]; uniform float lvT;
  #if MINUIT_LIVE > ${FEW}
    uniform sampler2D lvS0, lvS1; uniform mat4 lvM[ ${SHADOWS} ];
    float lvTap( float w, vec3 q ) { return step( q.z, w < 1.5 ? texture2D( lvS0, q.xy ).x : texture2D( lvS1, q.xy ).x ); }
    float lvShade( float w, vec3 p, float soft ) {
      vec4 q = ( w < 1.5 ? lvM[ 0 ] : lvM[ 1 ] ) * vec4( p, 1. ); if ( q.w <= 0. ) return 1.; q.xyz /= q.w; if ( min( q.x, q.y ) < 0. || max( q.x, max( q.y, q.z ) ) > 1. ) return 1.;
      if ( soft < .5 ) return lvTap( w, q.xyz );
      float a = fract( 52.98 * fract( dot( gl_FragCoord.xy, vec2( .0671, .00584 ) ) ) ) * 6.283, s = 0.; vec2 r = vec2( cos( a ), sin( a ) ) * ${(1.7 / MAP).toFixed(6)};
      for ( int i = 0; i < 6; i ++ ) { s += lvTap( w, vec3( q.xy + r * ( .35 + float( i ) * .17 ), q.z ) ); r = mat2( .5, .866, -.866, .5 ) * r; }
      return s / 6.;
    }
  #endif
  // sunlight off moving water: bright threads that cross and part
  float lvWater( vec2 p ) { vec2 q = p * 2.1; float c = 0., t = lvT * .55; for ( int i = 0; i < 4; i ++ ) { float k = float( i ); q += vec2( sin( q.y * 1.3 + t * ( 1. + k * .3 ) + k ), cos( q.x * 1.2 - t * ( 1.1 - k * .17 ) + k * 2. ) ) * .8; c += 1. / ( .22 + abs( sin( q.x + t ) + sin( q.y ) ) ); } return pow( c * .19, 3. ); }
  // how much of light i reaches p; l comes back as the way to it
  float lvReach( int i, vec3 p, out vec3 l ) {
    l = lvP[ i ].xyz - p; float d2 = dot( l, l ), r2 = lvP[ i ].w * lvP[ i ].w; if ( d2 > r2 ) return 0.; l *= inversesqrt( d2 + 1e-6 );
    float s = 1.; if ( lvD[ i ].w > -1.5 ) { s = smoothstep( lvD[ i ].w, lvK[ i ].x, dot( -l, lvD[ i ].xyz ) ); if ( s <= 0. ) return 0.; }
    float q = d2 / r2; q = 1. - q * q; return s * q * q / ( d2 + .05 );
  }
#endif
#ifdef MINUIT_KEY
  uniform vec4 kyP[ 2 ]; uniform vec3 kyC[ 2 ];   // fur is lit by the nearest standing lamp as well, so he gets a bright edge as he passes under one
#endif
`;
// Goes into every lit material, before its bounced light: the ordinary sums for a lamp, so wet stone, hair and fur all answer in their own way.
export const LIVE_LIGHT = /* glsl */`
#if defined( MINUIT_LIVE ) && defined( RE_Direct )
  {
    vec3 lvW = cameraPosition - ( vec4( vViewPosition, 0. ) * viewMatrix ).xyz, lvL; IncidentLight lvI; lvI.visible = true;
    for ( int i = 0; i < MINUIT_LIVE; i ++ ) {
      if ( lvP[ i ].w <= 0. ) break;
      float k = lvReach( i, lvW, lvL ); if ( k <= 0. ) continue;
      if ( lvK[ i ].y > 0. ) k *= mix( 1., lvWater( lvW.xz + lvW.y * vec2( .7, 1.1 ) ), lvK[ i ].y );
      #if MINUIT_LIVE > ${FEW}
        if ( lvK[ i ].z > .5 ) k *= lvShade( lvK[ i ].z, lvW + inverseTransformDirection( geometryNormal, viewMatrix ) * .025 + lvL * .02, 1. );
      #endif
      if ( k <= 0. ) continue;
      lvI.color = lvC[ i ] * k; lvI.direction = normalize( ( viewMatrix * vec4( lvL, 0. ) ).xyz );
      RE_Direct( lvI, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
    }
    #ifdef MINUIT_KEY
      for ( int i = 0; i < 2; i ++ ) { if ( kyP[ i ].w <= 0. ) continue; lvL = kyP[ i ].xyz - lvW; float d2 = dot( lvL, lvL ); lvI.color = kyC[ i ] * kyP[ i ].w / ( d2 + .3 ); lvI.direction = normalize( ( viewMatrix * vec4( lvL, 0. ) ).xyz ); RE_Direct( lvI, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
    #endif
  }
#endif
`;
// The same lights in the mist (mist.js): L is what the air at q catches, r the way the eye is looking.
export const LIVE_AIR = /* glsl */`
  vec3 lvAir( vec3 q, vec3 r ) {
    vec3 L = vec3( 0. ), l;
    for ( int i = 0; i < MINUIT_LIVE; i ++ ) {
      if ( lvP[ i ].w <= 0. ) break; if ( lvK[ i ].w <= 0. ) continue;
      float k = lvReach( i, q, l ); if ( k <= 0. ) continue; if ( lvK[ i ].z > .5 ) k *= lvShade( lvK[ i ].z, q, 0. );
      float m = dot( l, r ); L += lvC[ i ] * min( k, 1.2 ) * lvK[ i ].w * ( .35 + 1.1 * pow( .5 + .5 * m, 4. ) );
    }
    return L;
  }
`;
const CONE = { vertexShader: 'varying vec3 n, v; varying float h; void main(){ vec4 p = modelViewMatrix * vec4( position, 1. ); h = -position.z; n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }',
  fragmentShader: `varying vec3 n, v; varying float h; uniform vec3 c; void main(){ float e = abs( dot( normalize( n ), normalize( v ) ) ); gl_FragColor = vec4( c * pow( e, 2.2 ) * pow( 1. - h, 1.6 ) / ( .15 + h * 2.4 ) * smoothstep( .1, 1.2, length( v ) ), 1. );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` };

export class Live {
  constructor(renderer, low) { this.r = renderer; this.low = low; this.n = lights(); this.key = [{ k: 0 }, { k: 0 }]; this.keyT = 0; this.sorted = []; }

  // Everything off, before a new level has its reflections taken.
  clear() { for (const P of [...liveU.lvP.value, ...keyU.kyP.value]) P.set(0, 0, 0, 0); liveU.lvFlash.value.set(0, 0, 0); liveU.lvDim.value.set(1, 1, 1); this.level = null; this.casting = null; }

  // Called when a level has been dressed.
  use(level) {
    this.clear(); this.level = level; this.list = level.live || (level.live = []); this.key = [{ k: 0 }, { k: 0 }]; this.marked = -1;
    this.cones = null;
    if (this.list.some(l => l.beam)) { // painted beams, for when there is no mist to show them
      const g = this.cones = new THREE.Group(), geo = new THREE.CylinderGeometry(.004, 1, 1, 28, 1, true); geo.translate(0, -.5, 0); geo.rotateX(Math.PI / 2);   // points along -z, a metre long
      g.userData.dynamic = true; level.scene.add(g); level.scene.userData.cones = g;
      for (const l of this.list) if (l.beam && l.dir) { const m = l.cone = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...CONE, uniforms: { c: { value: new V3() } }, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.raycast = () => { }; m.frustumCulled = false; m.renderOrder = 4; g.add(m); }
    }
    this.frame(level, null, null);
  }
  // Things that can throw a shadow are marked, now and then because people arrive late.
  mark() {
    this.level.scene.traverse(o => { if (!o.isMesh) return; const m = [].concat(o.material)[0]; if (o.castShadow && !o.isReflector && m && !m.transparent && !(m.alphaTest > 0)) o.layers.enable(LAYER); else o.layers.disable(LAYER); });
  }

  frame(level, player, cam) {
    if (level !== this.level) return; const now = performance.now() / 1000; liveU.lvT.value = now % 1000;
    const S = this.sorted; S.length = 0; const at = this.at || (this.at = new V3()), eye = cam?.position, cat = player?.pos;
    for (const l of this.list) {
      l.slot = -1; if (l.cone) l.cone.visible = false;
      if (!l.lit || !(l.power > .001)) continue;
      const p = l.world || (l.world = new V3()), d = l.aim || (l.aim = new V3());
      if (l.on) { let shown = true; for (let o = l.on; o; o = o.parent) if (!o.visible) shown = false; if (!shown) continue; l.on.updateWorldMatrix(true, false); p.set(...l.pos).applyMatrix4(l.on.matrixWorld); if (l.dir) d.set(...l.dir).transformDirection(l.on.matrixWorld); }
      else { p.set(...l.pos); if (l.dir) d.set(...l.dir).normalize(); }
      if (l.target) d.copy(l.target).sub(p).normalize();
      const near = Math.min(eye ? eye.distanceTo(p) : 9, cat ? cat.distanceTo(p) : 9); if (near > l.range + 25) continue;
      l.score = l.first * l.power / (4 + Math.max(0, near - l.range * .5) ** 2); S.push(l);
    }
    S.sort((a, b) => b.score - a.score); const N = this.n; let sh = 0; const most = this.low || speed.step > 1 ? 0 : speed.step ? 1 : SHADOWS; this.casting = [];
    for (let i = 0; i < MOST; i++) {
      const l = i < N ? S[i] : null, P = liveU.lvP.value[i]; if (!l) { P.w = 0; continue; }
      l.slot = i; P.set(l.world.x, l.world.y, l.world.z, l.range); liveU.lvC.value[i].set(...l.color).multiplyScalar(l.power);
      const a = l.angle * Math.PI / 180, D = liveU.lvD.value[i]; if (l.dir || l.target) D.set(l.aim.x, l.aim.y, l.aim.z, Math.cos(a)); else D.set(0, -1, 0, -2);
      const w = l.shadow && (l.dir || l.target) && sh < most ? ++sh : 0; if (w) this.casting.push(l);
      liveU.lvK.value[i].set(Math.cos(a * (1 - l.soft)), l.ripple, w, l.beam);
    }
    for (const l of S) if (l.cone) { const c = l.cone, len = Math.min(l.range * .6, 9), w = Math.tan(l.angle * .72 * Math.PI / 180) * len; c.visible = true; c.position.copy(l.world); c.up.set(0, 1, 0); if (Math.abs(l.aim.y) > .98) c.up.set(1, 0, 0); c.lookAt(at.copy(l.world).sub(l.aim)); c.scale.set(w, w, len); c.material.uniforms.c.value.set(...l.color).multiplyScalar(.012 * l.beam * Math.sqrt(l.power)); }
    if (cat && level.light?.lamps) this._key(level, cat, now);
  }

  // the nearest lamp that he can see, fading from one to the next
  _key(level, cat, now) {
    const K = this.key, dt = Math.min(.1, now - (this.was || now)); this.was = now; const p = this.kp || (this.kp = new V3());
    if (now - this.keyT > .25) {
      this.keyT = now; let best = null, most = .12; const eye = this.ke || (this.ke = new V3()); eye.copy(cat); eye.y += .22;
      for (const l of level.light.lamps) { if (l.off) continue; p.set(...l.pos); const d = p.distanceToSquared(eye), s = l.power / (d + .5); if (d > 100 || s <= most || (level.world?.lineClear && !level.world.lineClear(eye, p))) continue; best = l; most = s; }
      if (best !== this.best) { this.best = best; if (best && !K.some(k => k.l === best)) { const s = K[0].k < K[1].k ? K[0] : K[1]; s.l = best; s.k = 0; } }
    }
    K.forEach((k, i) => { k.k = Math.max(0, Math.min(1, k.k + (k.l === this.best && k.l ? dt : -dt) * 3)); const P = keyU.kyP.value[i]; if (!k.l || k.k <= 0) { P.w = 0; return; } P.set(...k.l.pos, k.k * k.l.power * .5); keyU.kyC.value[i].set(...k.l.color); });
  }

  // The world as each shadow lamp sees it. Called once a frame, before the picture.
  shadows(scene) {
    const C = this.casting; if (!C?.length || this.level?.scene !== scene) return; const r = this.r, S = r.shadowMap;
    if (!this.maps) { this.maps = Array.from({ length: SHADOWS }, () => { const t = new THREE.WebGLRenderTarget(MAP, MAP, { depthTexture: new THREE.DepthTexture(MAP, MAP, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); return t; }); this.cams = this.maps.map(() => { const c = new THREE.PerspectiveCamera(60, 1, .3, 30); c.layers.set(LAYER); return c; }); this.flat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); this.half = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); }
    const now = performance.now(); if (this.marked < 0 || now - this.marked > 1500) { this.marked = now; this.mark(); }
    const was = r.getRenderTarget(), auto = S.autoUpdate, need = S.needsUpdate, mat = scene.overrideMaterial, bg = scene.background; S.autoUpdate = S.needsUpdate = false; scene.overrideMaterial = this.flat; scene.background = null;
    C.forEach((l, i) => {
      const c = this.cams[i]; c.fov = Math.min(150, l.angle * 2 + 2); c.near = l.near; c.far = l.range; c.updateProjectionMatrix(); c.position.copy(l.world); c.up.set(0, 1, 0); if (Math.abs(l.aim.y) > .98) c.up.set(1, 0, 0); c.lookAt(l.world.x + l.aim.x, l.world.y + l.aim.y, l.world.z + l.aim.z); c.updateMatrixWorld(true);
      r.setRenderTarget(this.maps[i]); r.clear(); r.render(scene, c);
      liveU.lvM.value[i].multiplyMatrices(this.half, c.projectionMatrix).multiply(c.matrixWorldInverse); liveU[i ? 'lvS1' : 'lvS0'].value = this.maps[i].depthTexture;
    });
    scene.overrideMaterial = mat; scene.background = bg; S.autoUpdate = auto; S.needsUpdate = need; r.setRenderTarget(was);
  }
}

// ---------- behaviour ----------
export const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;   // no flashing for those who have asked for calm
// A flame: never the same twice, and never dark. Around 1.
export const flame = (t, seed = 0) => { const s = t * 7 + seed * 31; return .82 + .13 * Math.sin(s) + .09 * Math.sin(s * 2.3 + 1.7) + .07 * Math.sin(s * 5.1 + .6) - .16 * Math.max(0, Math.sin(s * .37 + seed)) ** 12; };
// A tired tube: steady, then a stutter. 0 to 1.
export const tired = (t, seed = 0, every = 7) => { const k = (t + seed * 3.7) % every; if (calm || k > 1.1) return 1; return k < .07 || k > .3 && k < .36 || k > .72 && k < .8 ? .12 : k < 1 ? .8 : 1; };

// Lightning. strike() lights the whole sky and everything under it twice, quickly, and dies away; the thunder follows.
export class Lightning {
  constructor(level, o = {}) { this.t = 9; this.lamp = lamp({ pos: o.pos || [30, 46, -50], color: [.72, .84, 1], power: 0, range: 220, angle: o.angle || 20, soft: .2, shadow: true, near: 12, first: 400 }); this.lamp.target = new V3(); this.strong = o.strong || 1; (level.live || (level.live = [])).push(this.lamp); }
  strike(pos) { this.t = 0; if (pos) this.lamp.pos = pos; }
  update(dt, at) {
    if (this.t > 1.4) { if (this.lit) { this.lit = false; this.lamp.power = 0; liveU.lvFlash.value.set(0, 0, 0); } return; }
    this.t += dt; const t = this.t, k = (calm ? .3 * Math.exp(-((t - .5) ** 2) * 14) : Math.exp(-t * 9) * .8 + (t > .38 ? Math.exp(-(t - .38) * 5) : 0)) * this.strong;
    this.lit = true; this.lamp.target.copy(at); this.lamp.power = 60000 * k; liveU.lvFlash.value.set(.8, .92, 1.15).multiplyScalar(2.2 * k);
  }
}

// ---------- neon ----------
// Letters bent out of glass tube. The sign keeps its own time: call tick(t) every frame. It lights the street through its lamp.
export function neon(level, parent, text, o = {}) {
  const col = new THREE.Color(o.color || '#ff3b30'), h = o.h || .5, up = !!o.up, n = text.length, H = up ? 150 * n + 40 : 256; let map = null, w = o.w || h * n * .62;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'), g = c.getContext('2d'), font = `${o.weight || 400} 170px ${o.font || '"Cormorant Garamond", Georgia, serif'}`; g.font = font; c.width = up ? 220 : Math.ceil(g.measureText(text).width + 120); c.height = H; if (!o.w && !up) w = h * c.width / H;
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = g.lineCap = 'round'; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, H);
    const put = (f) => { if (up) [...text].forEach((k, i) => f(k, c.width / 2, 95 + i * 150)); else f(text, c.width / 2, H / 2 + 8); };
    g.strokeStyle = 'rgba(255,255,255,.24)'; g.shadowColor = '#fff'; g.shadowBlur = 34; g.lineWidth = 9; put((k, x, y) => g.strokeText(k, x, y)); g.shadowBlur = 0; g.strokeStyle = '#fff'; g.lineWidth = 5; put((k, x, y) => g.strokeText(k, x, y));
    map = new THREE.CanvasTexture(c); map.anisotropy = 8;
  }
  const W = up ? h * 220 / 150 : w, T = up ? h * H / 150 : h, U = { map: { value: map }, c: { value: new V3(col.r, col.g, col.b) }, k: { value: 1 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, T), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: o.both ? THREE.DoubleSide : THREE.FrontSide, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: `varying vec2 u; uniform sampler2D map; uniform vec3 c; uniform float k; void main(){ float a = texture2D( map, vec2( gl_FrontFacing ? u.x : 1. - u.x, u.y ) ).r; gl_FragColor = vec4( ( c * a * 2.2 + mix( c, vec3( 1. ), .55 ) * pow( a, 5. ) * 5. ) * k, 1. );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  m.userData.dynamic = true; m.renderOrder = 3; m.raycast = () => { }; m.position.set(...(o.at || [0, 0, 0])); m.rotation.y = o.ry || 0; parent.add(m);
  const l = lamp({ on: m, pos: [0, 0, .45], color: [col.r, col.g, col.b], power: o.power ?? 9, range: o.range || 9, beam: o.beam ?? .5 }); (level.live || (level.live = [])).push(l);
  const full = l.power; return { mesh: m, lamp: l, tick(t) { const k = o.tired ? tired(t, o.seed || 0, o.tired) : 1; U.k.value = .12 + .88 * k; l.power = full * k; } };
}

// ---------- fireworks ----------
// burst(at, colour) sends one up; every star is worked out by the graphics card from when it went off.
export class Fireworks {
  constructor(level, low, size = 1) {
    const N = this.n = low ? 130 : 300; this.shells = []; this.size = size; this.level = level; this.i = 0; const dir = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996; dir.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); seed[i] = Math.random(); }
    for (let k = 0; k < 5; k++) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(dir, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
      const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 9 }, c: { value: new V3(1, 1, 1) }, r: { value: 1 }, px: { value: low ? 3.4 : 5 } },
        vertexShader: 'attribute float seed; uniform float t, r, px; varying float k; void main(){ float s = 1. - exp( -t * ( 1.7 + seed * .5 ) ); vec3 p = position * s * r * ( .82 + .18 * seed ); p.y -= t * t * r * .055; k = smoothstep( 3.4, .5, t * ( .8 + seed * .5 ) ) * ( t > 1.4 ? .55 + .45 * sin( t * 24. + seed * 60. ) : 1. ); gl_Position = projectionMatrix * modelViewMatrix * vec4( p, 1. ); gl_PointSize = px * ( .7 + seed * .6 ); }',
        fragmentShader: `varying float k; uniform vec3 c; uniform float t; void main(){ float d = length( gl_PointCoord - .5 ) * 2.; gl_FragColor = vec4( mix( c, vec3( 1. ), .5 * exp( -t * 4. ) ) * k * 5. * smoothstep( 1., .15, d ), 1. );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` })); m.visible = false; m.frustumCulled = false; m.raycast = () => { }; m.userData.dynamic = true; level.scene.add(m);
      const l = lamp({ power: 0, range: 400, first: 1e4 }); (level.live || (level.live = [])).push(l); this.shells.push({ m, l, t: 9 });
    }
  }
  // near: where its light comes from, closer than the shell itself, so that the roofs are lit as if the sky were full of them
  burst(at, color, near, r = 26) { const s = this.shells[this.i++ % 5], c = new THREE.Color(color); s.t = 0; s.m.position.set(...at); s.m.material.uniforms.c.value.set(c.r, c.g, c.b); s.m.material.uniforms.r.value = r * this.size; s.l.color = [c.r, c.g, c.b]; s.l.pos = near || at; }
  update(dt) { for (const s of this.shells) { if (s.t > 4) { s.m.visible = false; s.l.power = 0; continue; } s.t += dt; s.m.visible = true; s.m.material.uniforms.t.value = s.t; s.l.power = (calm ? 160 : 620) * Math.min(1, s.t * 12) * Math.exp(-s.t * 1.9); } }
}

// ---------- sparks ----------
// burst(at) throws a handful off a rail. They fall, bounce once or twice on the floor and go from white to orange to nothing.
export class Sparks {
  constructor(level, floor = 0, n = 120) {
    this.n = n; this.floor = floor; this.i = 0; this.left = 0; this.p = new Float32Array(n * 6).fill(-99); this.v = new Float32Array(n * 3); this.a = new Float32Array(n * 2);
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('age', new THREE.BufferAttribute(this.a, 1));
    this.m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float age; varying float k; void main(){ k = age; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
      fragmentShader: `varying float k; void main(){ gl_FragColor = vec4( mix( vec3( 1., .22, .03 ), vec3( .9, .95, 1. ), k * k ) * k * 7., 1. );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.m.frustumCulled = false; this.m.visible = false; this.m.raycast = () => { }; this.m.userData.dynamic = true; level.scene.add(this.m);
  }
  burst(at, push = 0, many = this.n / 5) {
    for (let k = 0; k < many; k++) { const i = this.i = (this.i + 1) % this.n, r = Math.random; this.p.set(at, i * 6); this.p.set(at, i * 6 + 3); this.v.set([push + (r() - .5) * 3.4, .6 + r() * 2.6, (r() - .35) * 2.8], i * 3); this.a[i * 2] = this.a[i * 2 + 1] = .6 + r() * .4; }
    this.left = 1.4; this.m.visible = true;
  }
  update(dt) {
    if (this.left <= 0) return; if ((this.left -= dt) <= 0) { this.m.visible = false; this.a.fill(0); return; } const { p, v, a, n } = this;
    for (let i = 0; i < n; i++) if (a[i * 2] > 0) {
      const o = i * 6, w = i * 3; v[w + 1] -= 9.8 * dt; for (let c = 0; c < 3; c++) p[o + c] += v[w + c] * dt; if (p[o + 1] < this.floor) { p[o + 1] = this.floor; v[w + 1] *= -.4; }
      for (let c = 0; c < 3; c++) p[o + 3 + c] = p[o + c] - v[w + c] * .022; a[i * 2] = a[i * 2 + 1] = Math.max(0, a[i * 2] - dt * 1.1);
    }
    for (const k of ['position', 'age']) this.g.attributes[k].needsUpdate = true;
  }
}
