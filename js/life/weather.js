// The weather over a street: cloud, showers, wet ground with puddles, wind, and the sun coming back out.
//  - A picture of the street from straight above says how high the highest thing is at every point.
//    Rain stops there, so it stays dry under awnings, the kiosk and the bus shelter, and so does the ground.
//  - Wet surfaces darken and shine, and water stands in the low places. That happens inside the ordinary
//    materials (see look.js), only in levels that have weather.
//  - Everything thins out as game.ease goes from 0 (full) to 1 (lightest).
import * as THREE from 'three';
import { wetness } from '../look.js';
import { plain } from '../assets.js';
import { now } from '../night.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const HAS_DOM = typeof document !== 'undefined';
export const easeOf = (game) => clamp(game.ease ?? (game.low ? .6 : 0), 0, 1);

// ---------- shaders ----------
const COVER = /* glsl */`
uniform sampler2D wTop; uniform vec4 wArea; uniform vec2 wSpan;
float topAt( vec2 p ) { return wSpan.x - texture2D( wTop, vec2( ( p.x - wArea.x ) / wArea.z, 1. - ( p.y - wArea.y ) / wArea.w ) ).x * wSpan.y; }
`;
const RAIN_VERT = /* glsl */`
attribute vec4 seed; uniform float t, px, amount; uniform vec3 wind, mid, size; varying float a; varying vec2 u;
${COVER}
void main() {
  #ifdef DRIP
    // drops that gather along an edge and let go: seed is where, and how far through its fall each one starts
    float every = .55 + fract( seed.w * 7.3 ) * .9, k = fract( t / every + seed.w ) * every;
    vec3 p = vec3( seed.x, seed.y - 4.9 * k * k, seed.z ), v = vec3( 0., -9.8 * k - .6, 0. ); float show = step( .0, p.y );
  #else
    vec3 v = vec3( wind.x, -7.6 - seed.w * 2.2, wind.z );
    vec3 p = mod( seed.xyz * size + v * t - mid, size ) + mid - size * .5;
    float show = step( topAt( p.xz ), p.y ) * step( seed.w, amount );
    // thins out towards the sides of the box it falls in
    vec2 e = abs( p.xz - mid.xz ) / size.xz * 2.; show *= 1. - smoothstep( .75, 1., max( e.x, e.y ) );
  #endif
  vec4 m = viewMatrix * vec4( p, 1. ), d = viewMatrix * vec4( normalize( v ), 0. );
  vec3 s = normalize( cross( d.xyz, normalize( m.xyz ) ) + vec3( 1e-5 ) );
  #ifdef FEWER
    float wide = .0017;
  #else
    float wide = .0011;
  #endif
  float one = -m.z * px, w = max( wide, one * .9 );
  a = show * min( 1., wide / w * 1.6 ) * smoothstep( .12, .5, -m.z );
  m.xyz += s * position.x * w + d.xyz * position.y * length( v ) * .019;
  u = position.xy; gl_Position = projectionMatrix * m; if ( show < .01 ) gl_Position = vec4( 2., 2., 2., 1. );
}`;
const RAIN_FRAG = /* glsl */`
#ifdef FEWER
#define RAIN_A .62
#else
#define RAIN_A .42
#endif
uniform vec3 light; uniform float amount; varying float a; varying vec2 u;
void main() { float f = 1. - smoothstep( .2, 1., abs( u.y * 2. ) ); gl_FragColor = vec4( light, a * f * RAIN_A );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SPLASH_VERT = /* glsl */`
attribute vec4 seed; uniform float t, amount; uniform vec3 mid; varying vec2 u; varying float k, a;
${COVER}
float h( float n ) { return fract( sin( n * 91.17 ) * 43758.5453 ); }
void main() {
  float r = t * ( 3.2 + seed.w ) + seed.z * 9., n = floor( r ); k = fract( r );
  // near him more than far away, and in a new place every time
  float an = h( n + seed.x * 57. ) * 6.2832, d = pow( h( n * 1.7 + seed.y * 91. ), .7 ) * 6.5;
  vec2 c = mid.xz + vec2( cos( an ), sin( an ) ) * d; float y = topAt( c );
  a = step( seed.w, amount ) * step( y, 3. );
  vec4 m = viewMatrix * vec4( c.x, y + .003, c.y, 1. ); float s = .007 + .010 * h( n + seed.w * 13. );
  m.xyz += vec3( position.x * s * 2., 0., 0. ) + ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz * ( position.y + .5 ) * s * 1.5;
  u = position.xy * 2.; gl_Position = projectionMatrix * m; if ( a < .5 ) gl_Position = vec4( 2., 2., 2., 1. );
}`;
const SPLASH_FRAG = /* glsl */`
uniform vec3 light; varying vec2 u; varying float k, a;
void main() {
  // a crown that opens and falls, with a few beads thrown off it
  float y = u.y * .5 + .5, w = .25 + .7 * sqrt( k ), up = .95 * sin( min( 1., k * 1.35 ) * 3.1416 ), r = 0.;
  float rim = abs( abs( u.x ) - w * ( .5 + .5 * y ) ); r += smoothstep( .10, .0, rim ) * step( y, up * .7 );
  for ( int i = 0; i < 5; i ++ ) { float f = float( i ) - 2.; vec2 b = vec2( f * .42 * w, up * ( 1. - .12 * f * f ) ); r += smoothstep( .11, .03, length( ( vec2( u.x, y ) - b ) * vec2( 1., .8 ) ) ); }
  gl_FragColor = vec4( light, min( 1., r ) * ( 1. - k ) * ( 1. - k ) * .34 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const CLOUD_FRAG = /* glsl */`
varying vec3 d; uniform float t, cover, bright;
float h( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float n( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float fbm( vec2 p ) { float a = 0., k = .5; for ( int i = 0; i < 5; i ++ ) { a += n( p ) * k; p = p * 2.03 + vec2( 3.1, 1.7 ); k *= .5; } return a; }
void main() {
  vec3 q = normalize( d ); vec2 p = q.xz / ( max( q.y, 0. ) + .28 ) * 1.5 + vec2( t * .012, t * .004 );
  float a = fbm( p + fbm( p * .8 + 5. ) * .9 ), edge = 1. - cover;
  float in_ = smoothstep( edge * 1.05 - .22, edge * 1.05 + .12, a );
  float body = fbm( p * 1.9 + 9. ), low = smoothstep( .0, .5, q.y );
  vec3 c = mix( vec3( 1.02, 1.03, 1.05 ), vec3( .40, .44, .50 ), smoothstep( .25, .8, body * .55 + a * .6 ) * ( .45 + .55 * cover ) );
  c = mix( vec3( .80, .84, .88 ), c, .35 + .65 * low );
  gl_FragColor = vec4( c * bright, in_ * smoothstep( .0, .04, cover ) );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const NOT_SEEN = { sky: 1, rain: 1 };

// What a visit is like. Seconds of play until the clouds arrive, how long it rains, how windy it is.
const KINDS = { fair: { wind: .35 }, gusty: { wind: 1, cloud: .35 }, shower: { wind: .7, at: 5, lasts: 34 } };

export class Weather {
  // area: [x0, z0, x1, z1] of the ground that matters. drips: edges that drip, [x0, y, z, x1].
  constructor(game, scene, o) {
    this.game = game; this.scene = scene; this.o = o; this.light = o.light; this.level = null;
    this.area = o.area; this.t = 0; this.cloud = 0; this.rain = 0; this.wind = .3; this.gust = 0;
    const last = game.skies || (game.skies = { visits: 0, wet: 0 });
    const H = this.hour = now.day ? null : now;                              // at night the clouds are already in the sky, and the street may start wet
    this.damp = H?.wet || 0;
    this.wet = Math.max(this.damp, o.after ? last.wet * .85 : 0);                              // the street stays wet after the shower that wet it
    this.kind = game.forceWeather || o.kind || (last.visits++ ? ['shower', 'shower', 'gusty', 'fair'][Math.random() * 4 | 0] : 'shower');
    if (o.after) this.kind = last.wet > .3 ? 'clearing' : o.kind || 'gusty';
    this.K = KINDS[this.kind] || { wind: .5, cloud: .3 };
    this.at = this.K.at ?? 1e9; this.said = {};
    this.base = { sun: this.light.sun.intensity, fog: scene.fog && { c: scene.fog.color.clone(), near: scene.fog.near, far: scene.fog.far } };
    scene.traverse(q => { if (q.userData.sky) this.sky = q; }); this.skyK = this.sky?.material.color?.r;
    this.U = { t: { value: 0 }, px: { value: .001 }, amount: { value: 0 }, wind: { value: new THREE.Vector3() }, mid: { value: new THREE.Vector3() }, size: { value: game.low ? new THREE.Vector3(9, 6, 9) : new THREE.Vector3(13, 7, 13) }, light: { value: new THREE.Color(1, 1, 1) },
      wTop: wetness.wTop, wArea: wetness.wArea, wSpan: wetness.wSpan };
    const [x0, z0, x1, z1] = this.area; wetness.wArea.value.set(x0, z0, x1 - x0, z1 - z0);
    this._build();
  }

  _build() {
    const { scene, U } = this, low = this.game.low, g = this.g = new THREE.Group(); g.userData.dynamic = g.userData.rain = true; scene.add(g);
    const quads = (n, at) => {
      const q = new THREE.InstancedBufferGeometry(); q.setIndex([0, 1, 2, 1, 3, 2]); q.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, -.5, .5, 0, .5, .5, 0], 3));
      const s = new Float32Array(n * 4); for (let i = 0; i < n; i++) s.set(at(i), i * 4); q.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); q.instanceCount = n; return q;
    };
    const R = Math.random, mat = (vertexShader, fragmentShader, defines) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, defines: defines || {}, uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = 5; o.visible = false; o.raycast = () => { }; g.add(o); return o; };
    this.n = { rain: low ? 2400 : 5200, splash: low ? 90 : 420 };
    this.streaks = add(quads(this.n.rain, (i) => [R(), R(), R(), i / this.n.rain]), mat(RAIN_VERT, RAIN_FRAG, low ? { FEWER: '' } : null));   // a phone gets fewer drops, closer to him and a little thicker
    this.splashes = add(quads(this.n.splash, (i) => [R(), R(), R(), i / this.n.splash]), mat(SPLASH_VERT, SPLASH_FRAG));
    const D = []; for (const [x0, y, z, x1] of this.o.drips || []) for (let x = x0; x < x1; x += low ? .34 : .15) D.push([x + R() * .1, y, z + R() * .02 - .01, R()]);
    if (D.length) this.drips = add(quads(D.length, i => D[i]), mat(RAIN_VERT, RAIN_FRAG, { DRIP: '' }));
    this.streaks.onBeforeRender = (r, s, cam) => { const h = r.getRenderTarget()?.height || r.getDrawingBufferSize(new THREE.Vector2()).y; U.px.value = 2 / (cam.projectionMatrix.elements[5] * h); };
    // clouds, in front of the painted sky
    this.clouds = new THREE.Mesh(new THREE.SphereGeometry(390, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { t: U.t, cover: { value: 0 }, bright: { value: 2 } },
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: CLOUD_FRAG }));
    this.clouds.frustumCulled = false; this.clouds.renderOrder = -.5; this.clouds.raycast = () => { }; g.add(this.clouds);
    // leaves that lie about until a gust takes them
    // plane-tree leaves, five points and a stalk, curled as they dry
    const n = low ? 14 : 40, pts = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * Math.PI * 2 - Math.PI / 2, lobe = Math.abs(Math.cos((a - Math.PI / 2) * 2.5 / 1.08)), r = i === 0 ? .034 : .013 + .019 * Math.pow(lobe, 1.4) * (i < 3 || i > 19 ? .55 : 1); return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); });
    const geo = new THREE.ShapeGeometry(new THREE.Shape(pts)); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, (x * x + y * y * .6) * 7); } geo.computeVertexNormals(); }
    this.leaves = new THREE.InstancedMesh(geo, plain('#ffffff', { roughness: .75, side: THREE.DoubleSide }), n); this.leaves.castShadow = !low; this.leaves.frustumCulled = false; this.leaves.raycast = () => { }; g.add(this.leaves);
    const [x0, , x1] = this.area; this.blown = Array.from({ length: n }, (_, i) => { this.leaves.setColorAt(i, new THREE.Color(['#6d5426', '#54391d', '#74451f', '#5f5c2c'][i % 4])); return { x: mix(x0, x1, R()), y: 0, z: -3.9 + R() * 3.9, vx: 0, vy: 0, vz: 0, a: R() * 6, b: 0, c: R() * 6, w: .6 + R() * .8 }; });
  }

  // The street seen from above, once: how high the highest thing is at every point.
  survey(renderer) {
    const [x0, z0, x1, z1] = this.area, W = x1 - x0, D = z1 - z0, w = this.game.low ? 640 : 1200, top = 26, deep = 28;
    const depth = new THREE.DepthTexture(w, Math.round(w * D / W), THREE.UnsignedIntType), rt = this.rt = new THREE.WebGLRenderTarget(w, Math.round(w * D / W), { depthTexture: depth });
    const cam = new THREE.OrthographicCamera(-W / 2, W / 2, D / 2, -D / 2, 0, deep); cam.up.set(0, 0, -1); cam.position.set((x0 + x1) / 2, top, (z0 + z1) / 2); cam.lookAt(cam.position.x, 0, cam.position.z);
    const off = []; this.scene.traverse(o => { if (o.visible && (o.userData.mover || o.userData.bus || Object.keys(o.userData).some(k => NOT_SEEN[k]) || o === this.game.cat?.root)) { o.visible = false; off.push(o); } });
    const fog = this.scene.fog, was = renderer.getRenderTarget(); this.scene.fog = null; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(this.scene, cam); renderer.setRenderTarget(was); this.scene.fog = fog;
    for (const o of off) o.visible = true;
    wetness.wTop.value = depth; wetness.wSpan.value.set(top, deep); this.surveyed = true;
  }

  // How much of the rain gets to a place (for people and animals): 1 in the open, 0 under something.
  open(p) { return (this.o.roofs || []).some(([a, b, c, d]) => p.x > a && p.x < c && p.z > b && p.z < d) ? 0 : 1; }

  update(dt) {
    const { U, K, game } = this, s = this;
    if (game.mode === 'play') this.t += dt;
    U.t.value += dt; const now = U.t.value;
    // the shower: clouds first, then drops, then it eases off and the sun comes back
    const q = this.t - this.at, raining = q > 5 && q < 5 + K.lasts;
    if (q > 5 + K.lasts + 55) { this.at = this.t + 20; }
    const cloudy = this.kind === 'shower' ? (q > 0 && q < 5 + K.lasts ? 1 : 0) : K.cloud || 0;
    s.cloud += clamp(cloudy - s.cloud, -dt / 7, dt / 4.5);
    s.rain += clamp((raining ? .55 + .45 * Math.sin(now * .21) ** 2 : 0) - s.rain, -dt / 5, dt / 4);
    s.wet = clamp(s.wet + (s.rain > .05 ? s.rain * dt / 7 : -dt / 110), this.damp, 1);
    if (game.skies) game.skies.wet = s.wet;
    // wind: always a little, with gusts that come and go
    const g = Math.max(0, Math.sin(now * .43) * .6 + Math.sin(now * .97 + 1.3) * .5 + Math.sin(now * .19 + 4) * .45 - .35);
    s.gust = g * K.wind; s.wind = .25 * K.wind + s.gust;
    U.wind.value.set(-(.5 + s.wind * 1.7), 0, .25 + s.wind * .3);
    if (s.rain > .02) U.wind.value.y = 0;

    // light: the sun goes in, the bounced light drops, the camera opens up a little
    const c = s.cloud * s.cloud * (3 - 2 * s.cloud);
    this.light.sun.intensity = this.base.sun * mix(1, .035, c);
    const L = game.look;
    if (L && L.g && L.level === this.level) { const k = this.hour ? c * .3 : c; wetness.wDim.value.set(mix(1, .62, k), mix(1, .71, k), mix(1, .82, k)); L.base = (this.level.light.exposure ?? 1) * mix(1, 1.8, k); }
    if (this.hour) { if (this.sky?.material.uniforms) this.sky.material.uniforms.dim.value = mix(1, .55, c); } else if (this.sky) this.sky.material.color.setScalar(this.skyK * mix(1, .7, c));
    this.clouds.visible = !this.hour && s.cloud > .01; this.clouds.material.uniforms.cover.value = s.cloud; this.clouds.material.uniforms.bright.value = mix(2.4, 1.25, c);
    if (this.scene.fog && this.base.fog) { const F = this.scene.fog, B = this.base.fog, k = s.rain; F.color.copy(B.c).multiplyScalar(mix(1, .62, c)); F.near = mix(B.near, 6, k); F.far = mix(B.far, 130, k); }
    wetness.wWet.value = s.wet; wetness.wRain.value = s.rain; wetness.wTime.value = now;

    const e = 1 - easeOf(game) * .7, on = s.rain > .01 && this.surveyed;
    for (const o of [this.streaks, this.splashes]) o.visible = on; if (this.drips) this.drips.visible = this.surveyed && s.wet > .25 && (s.rain > .01 || s.wet > .85);
    if (on) {
      this.streaks.geometry.instanceCount = Math.ceil(this.n.rain * e); this.splashes.geometry.instanceCount = Math.ceil(this.n.splash * e); U.amount.value = s.rain * e;
      const cam = game.camera, P = game.player.pos; cam.getWorldDirection(U.mid.value).multiplyScalar(4.2).add(cam.position); U.mid.value.y = Math.max(cam.position.y + 1.2, 2.6);
      if (P.distanceTo(cam.position) < 6) { this.splashMid = P; }
      if (this.hour) U.light.value.setRGB(.62, .60, .66).multiplyScalar(.42); else U.light.value.setRGB(.85, .92, 1).multiplyScalar(mix(1.9, 1.15, c));
    }
    this._leaves(dt);
    this._coat(dt);
  }

  _leaves(dt) {
    const m = this.m || (this.m = new THREE.Object3D()), W = this.gust * (1 - this.wet * .75), [x0, , x1] = this.area, h = Math.min(dt, .05);
    this.blown.forEach((l, i) => {
      const lift = Math.max(0, W * l.w - .3), air = l.y > .012;
      if (lift > 0 || air) {
        const swirl = Math.sin(this.U.t.value * 2.1 + l.x * .9) * 1.2;
        l.vx += ((-W * 3.2 * l.w) - l.vx) * h * (air ? 2.2 : 1.2); l.vz += (swirl * W - l.vz) * h * 2; l.vy += ((air ? -1.1 : 0) + lift * 3.4 * Math.max(0, Math.sin(this.U.t.value * 3.3 + i * 1.7))) * h;
        l.vy = clamp(l.vy, -.9, 1.3); l.a += (2 + l.vx * 2) * h; l.b += (3 + Math.abs(l.vx) * 4) * h * l.w; l.c += l.vz * 3 * h;
      } else { l.vx *= 1 - h * 5; l.vz *= 1 - h * 5; l.vy = 0; }
      l.x += l.vx * h; l.z = clamp(l.z + l.vz * h, -9, .15); l.y = Math.max(0, l.y + l.vy * h); if (l.y === 0 && l.vy < 0) l.vy = 0;
      if (l.x < x0) { l.x = x1; l.y = 0; }
      const floor = l.z < -4.1 ? -.12 : 0, flat = Math.min(1, l.y * 12);
      m.position.set(l.x, floor + l.y + .008, l.z); m.rotation.set(-Math.PI / 2 + Math.sin(l.b) * 1.4 * flat, Math.cos(l.b * .7) * flat, l.a); m.updateMatrix(); this.leaves.setMatrixAt(i, m.matrix);
    });
    this.leaves.instanceMatrix.needsUpdate = true;
  }

  // Rain in Pépin's coat: it lies flatter and shines, and the wind gets into it.
  _coat(dt) {
    const U = this.game.cat?.model?.uniforms; if (!U?.uGloss) return; const P = this.game.player;
    this.soak = clamp((this.soak || 0) + (this.rain > .1 && this.open(P.pos) && !P.hidden ? this.rain * dt / 16 : -dt / 25), 0, 1);
    U.uGloss.value = 1 + this.soak * 1.1; if (this.cloth !== false) U.uLength.value = Math.min(U.uLength.value, 1.4) * (1 - this.soak * .012);
    const a = P.yaw, x = -this.wind * .011 * (.7 + .3 * Math.sin(this.U.t.value * 7.3)); U.uSway.value.x += x * Math.cos(a); U.uSway.value.z += x * Math.sin(a);
  }

  leave() {
    const U = this.game.cat?.model?.uniforms; if (U?.uGloss) U.uGloss.value = 1;
    wetness.wWet.value = wetness.wRain.value = 0; wetness.wDim.value.set(1, 1, 1); wetness.wTop.value = null; this.rt?.depthTexture?.dispose(); this.rt?.dispose();
  }
}
