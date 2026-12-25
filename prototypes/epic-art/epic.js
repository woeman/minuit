// A test camera for bolder light. It replaces the film step in js/look.js while a prototype is being photographed;
// nothing in the game imports it. After the picture is drawn it adds: mist that lamps, headlights and the sun light up
// (the sun's beams are cut by its real shadows), reflections in wet ground, contact shade, lens blur, bloom and a grade.
import * as THREE from 'three';
const V3 = THREE.Vector3, V4 = THREE.Vector4, C3 = THREE.Color;
export const lin = (h, k = 1) => { const c = new C3(h).multiplyScalar(k); return new V3(c.r, c.g, c.b); };
const NL = 24, NS = 6;
const HEAD = /* glsl */`precision highp float; varying vec2 u; uniform sampler2D tZ; uniform mat4 iPV; uniform vec3 eye; uniform vec2 res;
#include <packing>
vec3 at( vec2 q, float z ) { vec4 p = iPV * vec4( q * 2. - 1., z * 2. - 1., 1. ); return p.xyz / p.w; }
float h1( vec2 p ){ vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float ns( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h1( i ), h1( i + vec2( 1, 0 ) ), f.x ), mix( h1( i + vec2( 0, 1 ) ), h1( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float ns3( vec3 p ) { float k = floor( p.y ), f = smoothstep( 0., 1., p.y - k ); return mix( ns( p.xz + k * 17.3 ), ns( p.xz + k * 17.3 + 17.3 ), f ); }
`;
const MIST = HEAD + /* glsl */`
uniform vec4 lp[ ${NL} ]; uniform vec3 lc[ ${NL} ]; uniform vec4 sp[ ${NS} ], sd[ ${NS} ]; uniform vec3 sc[ ${NS} ];
uniform sampler2D sunMap; uniform mat4 sunM; uniform vec3 sunDir, sunCol, amb, ambUp; uniform float sunOn, g, dens, fall, base, reach, patchy, floorY, start;
float d_( vec3 p ) { return base + dens * exp( -max( 0., p.y - floorY ) / fall ) * ( 1. + patchy * ( ns3( p * vec3( .33, .7, .33 ) ) + .5 * ns3( p * vec3( 1.1, 2., 1.1 ) ) - .85 ) * 2. ); }
float hg( float m, float k ) { return ( 1. - k * k ) / pow( 1. + k * k - 2. * k * m, 1.5 ) * .0796; }
float sunAt( vec3 p ) { vec4 q = sunM * vec4( p, 1. ); q.xyz /= q.w; if ( q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. || q.z > 1. ) return 1.; return step( q.z - .0008, unpackRGBAToDepth( texture2D( sunMap, q.xy ) ) ); }
void main() {
  float z = texture2D( tZ, u ).x; vec3 p = at( u, z ), r = p - eye; float D = min( length( r ), reach ); r = normalize( r );
  float j = h1( gl_FragCoord.xy ), T = 1.; vec3 S = vec3( 0. ); const int N = 40; float from = start, len = max( 0., D - from );
  for ( int i = 0; i < N; i ++ ) {
    float a = ( float( i ) + j ) / float( N ), s = from + len * a * a, ds = len * 2. * a / float( N ); vec3 q = eye + r * s; float k = max( 0., d_( q ) ), t = exp( -k * ds );
    vec3 L = mix( amb, ambUp, clamp( q.y * .06, 0., 1. ) );
    if ( sunOn > .5 ) L += sunCol * sunAt( q ) * hg( dot( r, sunDir ), g ) * 4.;
    for ( int n = 0; n < ${NS}; n ++ ) { if ( sd[ n ].w <= 0. ) continue; vec3 v = q - sp[ n ].xyz; float l = length( v ), c = dot( v / l, sd[ n ].xyz ); L += sc[ n ] * smoothstep( sd[ n ].w, mix( sd[ n ].w, 1., .6 ), c ) / ( 1. + l * l * sp[ n ].w ) * ( .3 + 2. * hg( dot( -v / l, r ) * -1., .5 ) * 3. ); }
    S += T * L * ( 1. - t ); T *= t;
  }
  // halo of each lamp: the light it scatters along this line of sight, added up exactly
  for ( int n = 0; n < ${NL}; n ++ ) { if ( lp[ n ].w <= 0. ) continue; vec3 v = lp[ n ].xyz - eye; float b = dot( v, r ), h = sqrt( max( dot( v, v ) - b * b, .0025 ) ); if ( b < -2. ) continue; float k = max( 0., d_( lp[ n ].xyz ) ); S += lc[ n ] * k * ( atan( ( D - b ) / h ) + atan( b / h ) ) / h * exp( -.5 * k * max( b, 0. ) ) * lp[ n ].w; }
  gl_FragColor = vec4( S, T );
}`;
const WETP = /* glsl */`
uniform sampler2D tR; uniform mat4 rM; uniform float wet, pool, roadY; uniform vec4 wetBox; uniform float wetK, rainRing;
vec3 wetGround( vec3 c, vec3 p, vec3 n, vec2 uv ) {
  if ( wet <= 0. || n.y < .93 || p.y > .04 || p.y < roadY - .05 || p.x < wetBox.x || p.x > wetBox.z || p.z < wetBox.y || p.z > wetBox.w ) return c;
  float d = length( p - eye ); vec3 v = ( eye - p ) / d;
  float dip = ns( p.xz * .62 + 3.7 ) * .62 + ns( p.xz * 1.9 ) * .28 + ns( p.xz * 6. ) * .10, pl = smoothstep( .0, .06, dip - ( 1. - pool ) );
  float ro = mix( .5 + .5 * ns( p.xz * 5. ), .04, pl ), F = mix( .03, 1., pow( 1. - max( v.y, 0. ), 5. ) ); F = min( 1., F * mix( .55, 1., pl ) + mix( .012, .03, pl ) );
  vec2 w = ( vec2( ns( p.xz * 14. ), ns( p.zx * 14. + 3. ) ) - .5 ) * mix( .10, .012, pl );
  if ( pl > .1 && rainRing > 0. ) { vec2 q = p.xz * 3.3, i = floor( q ), f = fract( q ) - .5; float k = h1( i ), R = length( f - ( vec2( h1( i + 3. ), h1( i + 9. ) ) - .5 ) * .4 ), a = ( R - k * .4 ) * 40.; w += normalize( f + 1e-4 ) * sin( a ) * exp( -a * a * .06 ) * step( h1( i + 5. ), rainRing ) * .05; }
  vec4 q = rM * vec4( p + vec3( w.x, 0., w.y ), 1. ); vec2 b = q.xy / q.w * .5 + .5; vec3 s = vec3( 0. ); float W = 0., j = h1( gl_FragCoord.xy );
  // rough wet stone smears lights towards the viewer
  for ( int i = 0; i < 20; i ++ ) { float t = ( float( i ) + j ) / 20. * 2. - 1., o = t * ro * .16, x = ( h1( gl_FragCoord.xy + float( i ) * 7.1 ) - .5 ) * ro * .035; float ww = exp( -t * t * 2. ); s += min( texture2D( tR, clamp( b + vec2( x, o ), .001, .999 ) ).rgb, vec3( 40. ) ) * ww; W += ww; }
  return c * mix( 1., .72, pl * wet ) + s / W * F * wet * wetK;
}`;
const COMP = HEAD + WETP + /* glsl */`
uniform sampler2D tC, tM; uniform float ao, aoR; uniform mat4 PV; uniform vec2 mp;
vec3 nrm( vec3 p, vec2 q, float z ) { vec2 e = 1. / res; vec3 a = at( q + vec2( e.x, 0. ), texture2D( tZ, q + vec2( e.x, 0. ) ).x ) - p, b = p - at( q - vec2( e.x, 0. ), texture2D( tZ, q - vec2( e.x, 0. ) ).x ), c = at( q + vec2( 0., e.y ), texture2D( tZ, q + vec2( 0., e.y ) ).x ) - p, d = p - at( q - vec2( 0., e.y ), texture2D( tZ, q - vec2( 0., e.y ) ).x ); return normalize( cross( dot( a, a ) < dot( b, b ) ? a : b, dot( c, c ) < dot( d, d ) ? c : d ) ); }
void main() {
  float z = texture2D( tZ, u ).x; vec3 c = texture2D( tC, u ).rgb, p = at( u, z ); float D = length( p - eye );
  if ( z < 1. ) {
    vec3 n = nrm( p, u, z );
    if ( ao > 0. && D < 60. ) { float o = 0., j = h1( gl_FragCoord.xy ) * 6.283; for ( int i = 0; i < 14; i ++ ) { float f = ( float( i ) + .5 ) / 14., a = f * 20. + j, rr = aoR * f; vec2 q = u + vec2( cos( a ), sin( a ) * res.x / res.y ) * rr / max( D, .3 ) * .6; vec3 s = at( q, texture2D( tZ, q ).x ) - p; float l = length( s ); o += max( 0., dot( s / max( l, 1e-4 ), n ) - .12 ) * smoothstep( aoR * 1.6, 0., l ); } c *= pow( clamp( 1. - o / 14. * 2.2, 0., 1. ), ao ); }
    c = wetGround( c, p, n, u );
  }
  // the mist is worked out at half size; blend it back without crossing edges
  vec4 m = vec4( 0. ); float W = 0.; for ( int x = -2; x <= 2; x ++ ) for ( int y = -2; y <= 2; y ++ ) { vec2 q = u + vec2( x, y ) * mp; float d = length( at( q, texture2D( tZ, q ).x ) - eye ), w = exp( -abs( d - D ) / ( .03 * D + .02 ) ) + 1e-4; m += texture2D( tM, q ) * w; W += w; } m /= W;
  gl_FragColor = vec4( min( c, vec3( 400. ) ) * m.a + m.rgb, D );
}`;
const DOF = HEAD + /* glsl */`
uniform sampler2D tC; uniform float focus, blur, maxB; 
float coc( float d ) { return clamp( blur * abs( d - focus ) / max( d, .05 ), 0., maxB ); }
void main() { vec4 c = texture2D( tC, u ); float me = coc( c.a ), W = 1.; vec3 s = c.rgb; float j = h1( gl_FragCoord.xy ) * 6.283;
  if ( blur > 0. ) for ( int i = 1; i < 72; i ++ ) { float f = sqrt( float( i ) / 72. ), a = float( i ) * 2.39996 + j * .15; vec4 q = texture2D( tC, u + vec2( cos( a ), sin( a ) * res.x / res.y ) * f * maxB ); float k = coc( q.a ); if ( q.a > c.a ) k = min( k, me * 1.6 ); float w = smoothstep( f * maxB - .0012, f * maxB + .0004, k ) / max( k * k, 1e-6 ) * 1e-6 * 1.; w = smoothstep( f * maxB * .92 - .0008, f * maxB, k ); s += min( q.rgb, vec3( 60. ) ) * w; W += w; }
  gl_FragColor = vec4( s / W, c.a ); }`;
const OUT = /* glsl */`precision highp float; varying vec2 u; uniform sampler2D tC, tB; uniform vec2 res; uniform float exposure, bloom, sat, con, vig, ca, grain, streak; uniform vec3 shadows, lights, wb;
float h1( vec2 p ){ vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
vec3 aces( vec3 c ) { c = mat3( .59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777 ) * c; c = ( c * ( c + .0245786 ) - .000090537 ) / ( c * ( .983729 * c + .432951 ) + .238081 ); return clamp( mat3( 1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602 ) * c, 0., 1. ); }
void main() { vec2 v = u - .5; vec3 c = vec3( texture2D( tC, u - v * ca ).r, texture2D( tC, u ).g, texture2D( tC, u + v * ca ).b ), b = texture2D( tB, u ).rgb;
  c = mix( c, b, bloom ); v.x *= min( res.x / res.y, 1.6 ); c *= 1. - vig * smoothstep( .25, 1.05, length( v ) ); c = aces( c * exposure * wb );
  float l = dot( c, vec3( .2126, .7152, .0722 ) ); c = mix( vec3( l ), c, sat ); c = mix( c * shadows, c * lights, smoothstep( 0., .75, l ) ); c = clamp( c, 0., 1. ); vec3 g = pow( c, vec3( 1. / 2.2 ) ); g = mix( g, g * g * ( 3. - 2. * g ), con );
  gl_FragColor = vec4( g + ( h1( gl_FragCoord.xy ) - .5 ) * grain, 1. ); }`;

export class Epic {
  constructor(r) {
    this.r = r; const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, rt = (x = {}) => new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false, ...x });
    this.main = rt({ depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.FloatType) }); this.refl = rt({ depthBuffer: true, samples: 4 }); this.mist = rt(); this.a = rt(); this.b = rt(); this.steps = Array.from({ length: 7 }, () => rt());
    const vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4( position.xy, 0., 1. ); }', all = this.U = {}, U = (o) => { for (const k in o) all[k] = { value: o[k] }; };
    U({ tZ: this.main.depthTexture, tC: null, tM: this.mist.texture, tR: this.refl.texture, tB: null, t: null, iPV: new THREE.Matrix4(), PV: new THREE.Matrix4(), rM: new THREE.Matrix4(), eye: new V3(), res: new THREE.Vector2(), mp: new THREE.Vector2(),
      lp: Array.from({ length: NL }, () => new V4()), lc: Array.from({ length: NL }, () => new V3()), sp: Array.from({ length: NS }, () => new V4()), sd: Array.from({ length: NS }, () => new V4()), sc: Array.from({ length: NS }, () => new V3()),
      sunMap: null, sunM: new THREE.Matrix4(), sunDir: new V3(0, 1, 0), sunCol: new V3(), sunOn: 0, amb: new V3(), ambUp: new V3(), g: .6, dens: .02, fall: 3, base: .002, reach: 160, patchy: .5, floorY: 0, start: 0,
      wet: 0, pool: .5, roadY: -.12, wetBox: new V4(-1e3, -1e3, 1e3, 1e3), wetK: 1, rainRing: 0, ao: 1, aoR: .5, focus: 3, blur: 0, maxB: .02,
      exposure: 1, bloom: .1, sat: 1.05, con: .15, vig: .4, ca: .0012, grain: .02, streak: 0, shadows: new V3(1, 1, 1), lights: new V3(1, 1, 1), wb: new V3(1, 1, 1), first: 0, p: new THREE.Vector2() });
    const mk = (f, x = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: f, uniforms: all, depthTest: false, depthWrite: false, toneMapped: false, ...x });
    this.mMist = mk(MIST); this.mComp = mk(COMP); this.mDof = mk(DOF); this.mOut = mk(OUT);
    this.mDown = mk(`varying vec2 u; uniform sampler2D t; uniform vec2 p; uniform float first; void main(){ vec3 c = vec3(0.); for ( int x = -1; x <= 1; x ++ ) for ( int y = -1; y <= 1; y ++ ) { vec3 s = min( texture2D( t, u + vec2( x, y ) * p * 1.3 ).rgb, vec3( 200. ) ); float w = ( 2. - abs( float( x ) ) ) * ( 2. - abs( float( y ) ) ) / 16.; if ( first > .5 ) s /= 1. + dot( s, vec3( .006 ) ); c += s * w; } gl_FragColor = vec4( c, 1. ); }`);
    this.mUp = mk(`varying vec2 u; uniform sampler2D t; uniform vec2 p; void main(){ vec3 c = vec3(0.); for ( int x = -1; x <= 1; x ++ ) for ( int y = -1; y <= 1; y ++ ) c += texture2D( t, u + vec2( x, y ) * p ).rgb * ( 2. - abs( float( x ) ) ) * ( 2. - abs( float( y ) ) ) / 16.; gl_FragColor = vec4( c * .85, .5 ); }`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.vc = new THREE.PerspectiveCamera(); this.halos = []; this.cones = [];
  }
  set(o) { for (const k in o) { const u = this.U[k]; if (!u) throw new Error('no setting ' + k); if (u.value?.copy && o[k]?.x !== undefined) u.value.copy(o[k]); else u.value = o[k]; } return this; }
  size(w, h) { this.w = w; this.h = h; this.main.setSize(w, h); this.a.setSize(w, h); this.b.setSize(w, h); this.mist.setSize(w >> 1, h >> 1); this.refl.setSize(w >> 1, h >> 1); this.steps.forEach((s, i) => s.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); this.U.res.value.set(w, h); this.U.mp.value.set(2 / w, 2 / h); }
  draw(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.quad, this.cam); }
  mirror(scene, cam) { // the scene upside down, as a puddle sees it
    const v = this.vc, p = cam.position; v.copy(cam, false); const d = cam.getWorldDirection(new V3()), up = new V3(0, 1, 0).applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion())); v.position.set(p.x, -p.y, p.z); v.up.set(up.x, -up.y, up.z).negate(); v.up.set(-up.x, up.y, -up.z).multiplyScalar(-1).negate();
    v.up.set(up.x, -up.y, up.z); v.lookAt(p.x + d.x, -(p.y + d.y), p.z + d.z); v.updateMatrixWorld(true); v.projectionMatrix.copy(cam.projectionMatrix);
    const pl = new THREE.Plane(new V3(0, 1, 0), -.005).applyMatrix4(v.matrixWorldInverse), q = new V4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), E = v.projectionMatrix.elements, c = new V4((Math.sign(q.x) + E[8]) / E[0], (Math.sign(q.y) + E[9]) / E[5], -1, (1 + E[10]) / E[14]); q.multiplyScalar(2 / q.dot(c)); E[2] = q.x; E[6] = q.y; E[10] = q.z + 1; E[14] = q.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    this.U.rM.value.multiplyMatrices(cam.projectionMatrix, v.matrixWorldInverse); const was = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false; this.r.setRenderTarget(this.refl); this.r.clear(); this.r.render(scene, v); this.r.shadowMap.autoUpdate = was;
  }
  render(scene, cam) {
    const r = this.r, U = this.U; if (!this.w) { const s = r.getDrawingBufferSize(new THREE.Vector2()); this.size(s.x, s.y); }
    cam.updateMatrixWorld(true); this.before?.(cam);
    r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); if (U.wet.value > 0) this.mirror(scene, cam);
    U.PV.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.iPV.value.copy(U.PV.value).invert(); U.eye.value.setFromMatrixPosition(cam.matrixWorld);
    for (let i = 0; i < NL; i++) { const l = this.halos[i]; U.lp.value[i].w = 0; if (l) { U.lp.value[i].set(...l.at, l.k ?? 1); U.lc.value[i].copy(l.c); } }
    for (let i = 0; i < NS; i++) { const l = this.cones[i]; U.sd.value[i].w = 0; if (l) { const d = new V3(...l.to).sub(new V3(...l.at)).normalize(); U.sp.value[i].set(...l.at, l.fall ?? .05); U.sd.value[i].set(d.x, d.y, d.z, l.cos); U.sc.value[i].copy(l.c); } }
    if (this.sun) { const s = this.sun; U.sunOn.value = s.shadow.map ? 1 : 0; U.sunMap.value = s.shadow.map?.texture; U.sunM.value.copy(s.shadow.matrix); U.sunDir.value.copy(s.position).sub(s.target.position).normalize(); }
    this.draw(this.mMist, this.mist); U.tC.value = this.main.texture; this.draw(this.mComp, this.a); U.tC.value = this.a.texture; this.draw(this.mDof, this.b);
    let src = this.b; this.steps.forEach((s, i) => { U.t.value = src.texture; U.p.value.set(1 / src.width, 1 / src.height); U.first.value = i ? 0 : 1; this.draw(this.mDown, s); src = s; });
    const auto = r.autoClear; r.autoClear = false; for (let i = this.steps.length - 1; i > 0; i--) { const s = this.steps[i]; U.t.value = s.texture; U.p.value.set(1 / s.width, 1 / s.height); this.draw(this.mUp, this.steps[i - 1]); } r.autoClear = auto;
    U.tB.value = this.steps[0].texture; U.tC.value = this.b.texture; this.quadBloomNorm = 1; this.draw(this.mOut, this.target || null);
  }
}

// ---------- the night sky ----------
export function nightSky(scene, o = {}) {
  const U = { moon: { value: new V3(...(o.moon || [.3, .35, -1])).normalize() }, size: { value: o.size ?? .035 }, top: { value: lin(o.top || '#050a1c', o.k ?? 1) }, low: { value: lin(o.low || '#2a3558', o.k ?? 1) }, glow: { value: lin(o.glow || '#ff9a4a', o.gk ?? .12) }, moonC: { value: lin(o.moonC || '#fff1d6', o.mk ?? 9) }, cloud: { value: o.cloud ?? .5 }, stars: { value: o.stars ?? 1 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(o.r || 500, 64, 40), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: /* glsl */`
    varying vec3 d; uniform vec3 moon, top, low, glow, moonC; uniform float size, cloud, stars;
    float h( vec3 p ) { p = fract( p * .3183 + .1 ); p *= 17.; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
    float n( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f ); return mix( mix( mix( h( i ), h( i + vec3( 1, 0, 0 ) ), f.x ), mix( h( i + vec3( 0, 1, 0 ) ), h( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( h( i + vec3( 0, 0, 1 ) ), h( i + vec3( 1, 0, 1 ) ), f.x ), mix( h( i + vec3( 0, 1, 1 ) ), h( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
    float fbm( vec3 p ) { float a = .5, s = 0.; for ( int i = 0; i < 6; i ++ ) { s += a * n( p ); p = p * 2.03 + 1.7; a *= .5; } return s; }
    void main() { vec3 r = normalize( d ); float e = max( r.y, 0. ); vec3 c = mix( low, top, pow( smoothstep( -.02, .75, r.y ), .55 ) ) + glow * exp( -e * 9. );
      float a = acos( clamp( dot( r, moon ), -1., 1. ) );
      vec3 cell = floor( r * 210. ); float s = h( cell * 1.7 ), tw = h( cell + 9. ); vec3 o = fract( r * 210. ) - .5; c += stars * step( .9955, s ) * smoothstep( .28, .0, length( o ) ) * ( .3 + 2.5 * tw * tw ) * vec3( .85, .92, 1. ) * smoothstep( .02, .3, r.y );
      vec3 q = r / ( e + .22 ) * vec3( 1.5, 1., 1.5 ); float f = fbm( q * 1.25 + fbm( q * 2.1 ) * .8 ), k = smoothstep( .62 - cloud * .38, .95 - cloud * .25, f );
      float disc = smoothstep( size, size * .965, a ); vec3 mv = normalize( cross( moon, vec3( 0., 1., 0. ) ) ), mu = cross( mv, moon ); vec2 mq = vec2( dot( r, mv ), dot( r, mu ) ) / size; float cr = fbm( vec3( mq * 1.6, 3. ) ), limb = sqrt( max( 0., 1. - dot( mq, mq ) ) );
      vec3 M = moonC * disc * ( .45 + .75 * smoothstep( .3, .62, cr ) + .12 * fbm( vec3( mq * 7., 1. ) ) ) * ( .62 + .38 * limb );
      c += M * ( 1. - k * .82 ); float halo = exp( -a * 7. ) * .10 + exp( -a * 22. ) * .22; c += moonC * halo * ( .35 + k * .5 );
      float lit = exp( -a * 3.2 ); c = mix( c, low * 1.15 + glow * exp( -e * 5. ) * .9 + moonC * ( lit * .11 * ( 1.4 - f ) + .006 ), k * .85 );
      gl_FragColor = vec4( c, 1. ); }` })); m.frustumCulled = false; m.renderOrder = -1; m.userData.dynamic = true; scene.add(m); m.U = U; return m;
}

// ---------- working with a level that is already open ----------
export const eachMat = (scene, fn) => { const seen = new Set(); scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) if (!seen.has(m)) { seen.add(m); fn(m, o); } }); };
export function spot(scene, at, to, color, power, angle = .6, pen = .6, shadow = 1024, dist = 0) { const l = new THREE.SpotLight(color, power, dist, angle, pen, 2); l.position.set(...at); l.target.position.set(...to); if (shadow) { l.castShadow = true; l.shadow.mapSize.set(shadow, shadow); l.shadow.bias = -.0006; l.shadow.normalBias = .02; l.shadow.camera.near = .1; l.shadow.radius = 3; } scene.add(l, l.target); l.updateMatrixWorld(true); l.target.updateMatrixWorld(true); return l; }
export function point(scene, at, color, power, dist = 0) { const l = new THREE.PointLight(color, power, dist, 2); l.position.set(...at); scene.add(l); l.updateMatrixWorld(true); return l; }
export function pose(G, name, x, y, z, rot, steps = 60) { const P = G.player; P.locked = false; P.posed = false; P.place(x, y, z, rot); P.posed = P.locked = true; G.cat.setPose(name, 20); for (let i = 0; i < steps; i++) G.cat.update(1 / 30, {}); G.cat.root.visible = true; }
export function shoot(G, post, cam, w, h, file) { const L = G.look; const was = L.post; if (post) L.post = post; let r; try { r = L.photo(G.level.scene, cam, w, h); } finally { L.post = was; } return { jpg: r, file }; }
export function camera(at, to, fov, w, h, roll = 0) { const c = new THREE.PerspectiveCamera(fov, w / h, .03, 1200); c.position.set(...at); c.lookAt(...to); if (roll) c.rotateZ(roll); c.updateMatrixWorld(true); return c; }
