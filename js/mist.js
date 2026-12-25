// Two things only computers draw (phones have cheaper stand-ins, see night.js and life/wet.js):
//  - Mist: air that street lamps glow in and that the sun or moon cuts beams through, with real shadows in them.
//  - Mirror: the street upside down, which the wet ground shows.
import * as THREE from 'three';
import { liveU, LIVE_PARS, LIVE_AIR } from './live.js';
const V3 = THREE.Vector3, V4 = THREE.Vector4, LAMPS = 10, STEPS = 18;
const lin = (hex, k = 1) => { const c = new THREE.Color(hex).multiplyScalar(k); return new V3(c.r, c.g, c.b); };

const HEAD = /* glsl */`precision highp float; varying vec2 u; uniform sampler2D tZ; uniform mat4 iPV; uniform vec3 eye;
  vec3 at( vec2 q ) { vec4 p = iPV * vec4( vec3( q, texture2D( tZ, q ).x ) * 2. - 1., 1. ); return p.xyz / p.w; }
  float h1( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }`;
const MIST = /* glsl */`#include <packing>
  ${HEAD}
  uniform vec4 lp[ ${LAMPS} ]; uniform vec3 lc[ ${LAMPS} ], sunDir, sunCol, amb; uniform sampler2D sunMap; uniform mat4 sunM; uniform float sunOn, dens, fall, base, t;
  float ns( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h1( i ), h1( i + vec2( 1, 0 ) ), f.x ), mix( h1( i + vec2( 0, 1 ) ), h1( i + vec2( 1, 1 ) ), f.x ), f.y ); }
  float air( vec3 p ) { return base + dens * exp( -max( 0., p.y ) / fall ) * ( .55 + .9 * ns( p.xz * .33 + vec2( t * .05, p.y * .6 ) ) ); }
  float hg( float m, float k ) { return ( 1. - k * k ) / pow( 1. + k * k - 2. * k * m, 1.5 ) * .0796; }
  float lit( vec3 p ) { vec4 q = sunM * vec4( p, 1. ); q.xyz /= q.w; if ( min( q.x, q.y ) < 0. || max( q.x, max( q.y, q.z ) ) > 1. ) return 1.; return step( q.z - .0008, unpackRGBAToDepth( texture2D( sunMap, q.xy ) ) ); }
  ${LIVE_PARS} ${LIVE_AIR}
  void main() {
    vec3 r = at( u ) - eye; float D = min( length( r ), 120. ), j = h1( gl_FragCoord.xy ), T = 1.; r = normalize( r ); vec3 S = vec3( 0. ); float ph = hg( dot( r, sunDir ), .62 ) * 4.;
    for ( int i = 0; i < ${STEPS}; i ++ ) {
      float a = ( float( i ) + j ) / ${STEPS}., s = D * a * a, ds = D * 2. * a / ${STEPS}.; vec3 q = eye + r * s; float k = exp( -air( q ) * ds );
      vec3 L = amb; if ( sunOn > .5 ) L += sunCol * lit( q ) * ph; L += lvAir( q, r );
      S += T * L * ( 1. - k ); T *= k;
    }
    // the glow round each lamp: what it scatters along this line of sight, added up exactly
    for ( int n = 0; n < ${LAMPS}; n ++ ) { if ( lp[ n ].w <= 0. ) break; vec3 v = lp[ n ].xyz - eye; float b = dot( v, r ), h = sqrt( max( dot( v, v ) - b * b, .004 ) ), k = air( lp[ n ].xyz ); S += lc[ n ] * k * ( atan( ( D - b ) / h ) + atan( b / h ) ) / h * exp( -.5 * k * max( b, 0. ) ) * lp[ n ].w; }
    gl_FragColor = vec4( S, T );
  }`;
const MIX = /* glsl */`${HEAD} uniform sampler2D tC, tM; uniform vec2 px;
  void main() { // the mist is drawn at half size; it is laid over without smearing across edges
    float D = length( at( u ) - eye ), W = 0.; vec4 m = vec4( 0. );
    for ( int x = -1; x <= 1; x ++ ) for ( int y = -1; y <= 1; y ++ ) { vec2 q = u + vec2( x, y ) * px; float w = exp( -abs( length( at( q ) - eye ) - D ) / ( .03 * D + .02 ) ) + 1e-4; m += texture2D( tM, q ) * w; W += w; }
    m /= W; gl_FragColor = vec4( min( texture2D( tC, u ).rgb, vec3( 400. ) ) * m.a + m.rgb, 1. );
  }`;

export class Mist {
  constructor(post) {
    this.post = post; const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }; this.half = new THREE.WebGLRenderTarget(4, 4, o); this.full = new THREE.WebGLRenderTarget(4, 4, o);
    const U = this.U = Object.fromEntries(Object.entries({ tZ: post.main.depthTexture, tC: post.main.texture, tM: this.half.texture, iPV: new THREE.Matrix4(), eye: new V3(), px: new THREE.Vector2(), sunMap: null, sunM: new THREE.Matrix4(), sunDir: new V3(), sunCol: new V3(), sunOn: 0, amb: new V3(), dens: 0, fall: 3, base: 0, t: 0,
      lp: Array.from({ length: LAMPS }, () => new V4()), lc: Array.from({ length: LAMPS }, () => new V3()) }).map(([k, value]) => [k, { value }]));
    const mk = (fragmentShader) => new THREE.ShaderMaterial({ vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader, uniforms: U, depthTest: false, depthWrite: false, toneMapped: false });
    Object.assign(U, liveU); this.air = mk(MIST); this.air.defines = { MINUIT_LIVE: 6 }; this.mix = mk(MIX);
  }
  size(w, h) { this.half.setSize(w >> 1, h >> 1); this.full.setSize(w, h); this.U.px.value.set(2 / w, 2 / h); }
  draw(level, cam) {
    const U = this.U, H = level.hour, M = H.mist;
    if (this.for !== level) { this.for = level; this.sun = null; level.scene.traverse(o => { if (o.isDirectionalLight) this.sun = o; }); U.dens.value = M.dens; U.base.value = M.base; U.fall.value = M.fall; U.amb.value.copy(lin(...M.amb)); U.sunCol.value.copy(H.color ? lin(H.color, M.beam) : new V3()); }
    U.iPV.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); U.eye.value.setFromMatrixPosition(cam.matrixWorld); U.t.value = performance.now() / 1000 % 1000;
    const s = this.sun; U.sunOn.value = s?.shadow.map ? 1 : 0; if (s) { U.sunMap.value = s.shadow.map?.texture || null; U.sunM.value.copy(s.shadow.matrix); U.sunDir.value.copy(s.position).sub(s.target.position).normalize(); }
    const near = (level.halos || []).map(h => [Math.hypot(h.at[0] - cam.position.x, h.at[2] - cam.position.z), h]).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < LAMPS; i++) { const h = near[i]?.[1]; U.lp.value[i].set(...(h?.at || [0, 0, 0]), h?.k || 0); if (h) U.lc.value[i].set(...h.color).multiplyScalar(6); }
    this.post.draw(this.air, this.half); this.post.draw(this.mix, this.full); return this.full;
  }
}

export class Mirror {
  constructor(r) { this.r = r; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }); this.cam = new THREE.PerspectiveCamera(); this.plane = new THREE.Plane(); this.d = new V3(); this.up = new V3(); this.q = new V4(); this.c = new V4(); this.turn = new THREE.Quaternion(); }
  draw(scene, cam, post, U, blank, level, fur) {
    const r = this.r, v = this.cam, p = cam.position, w = Math.max(2, post.w >> 1), h = Math.max(2, post.h >> 1); if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    cam.updateMatrixWorld(); const d = cam.getWorldDirection(this.d), up = this.up.set(0, 1, 0).applyQuaternion(cam.getWorldQuaternion(this.turn));
    v.position.set(p.x, -p.y, p.z); v.up.set(up.x, -up.y, up.z); v.lookAt(p.x + d.x, -(p.y + d.y), p.z + d.z); v.updateMatrixWorld(true); v.near = cam.near; v.far = cam.far; v.projectionMatrix.copy(cam.projectionMatrix);
    // nothing below the ground is drawn
    const pl = this.plane; pl.normal.set(0, 1, 0); pl.constant = -.005; pl.applyMatrix4(v.matrixWorldInverse); const q = this.q.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), E = v.projectionMatrix.elements, c = this.c.set((Math.sign(q.x) + E[8]) / E[0], (Math.sign(q.y) + E[9]) / E[5], -1, (1 + E[10]) / E[14]);
    q.multiplyScalar(2 / q.dot(c)); E[2] = q.x; E[6] = q.y; E[10] = q.z + 1; E[14] = q.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    U.nMirrorM.value.multiplyMatrices(cam.projectionMatrix, v.matrixWorldInverse); U.nMirror.value = blank; U.nMirrorOn.value = 0;
    const S = r.shadowMap, was = [S.autoUpdate, S.needsUpdate, r.getRenderTarget()]; S.autoUpdate = S.needsUpdate = false;
    const off = []; for (const f of fur) f.traverse(o => { if (o.visible && o.userData.long) { o.visible = false; off.push(o); } });   // his longest hairs are not missed in a puddle
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, v); r.setRenderTarget(was[2]); for (const o of off) o.visible = true;
    S.autoUpdate = was[0]; S.needsUpdate = was[1]; U.nMirror.value = this.rt.texture; U.nMirrorOn.value = 1; return this;
  }
}
