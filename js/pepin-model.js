// Pépin's skin, fur, eyes, whiskers and collar.
// His shape comes from pepin-mesh.js and follows the bones in pepin-rig.js. The fur is grown in the
// graphics card in three parts: thin layers over the skin, each showing a slice through the hairs, for
// the thick undercoat; thousands of soft tufts that lie over each other like the real coat; and long
// single hairs that break up his outline. All of them are lit as strands, not as a surface.
import * as THREE from 'three';
import DATA from './pepin-mesh.js';
import LOD from './pepin-lod.js';
import { speed } from './speed.js';
import { liveU, keyU, lights } from './live.js';
import { BONES, HEAD_SCALE, MAX_FUR, placeBones } from './pepin-rig.js';
import { Outfit } from './outfits.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;

// The most he can have. How much of it is drawn changes with speed.now (see speed.js). Tests without a browser get a small version.
const small = typeof window === 'undefined' || matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 700;
const none = typeof window === 'undefined';
const LAYERS = none ? 10 : 18, HALF = LAYERS / 2 + 1 | 0, FEW = 6;
const HAIRS = none ? 7000 : small ? 16000 : 32000;
const TUFTS = none ? 6500 : small ? 15000 : 23000;

function random(seed) { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// ---------- the mesh, shared by every Pépin ----------
let shape = null;
function loadShape() {
  if (shape) return shape;
  const bytes = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a; };
  const q = new Uint16Array(bytes(DATA.position).buffer), pos = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) pos[i] = q[i] / 65535 * DATA.size + DATA.origin[i % 3];
  const at = {
    position: new THREE.BufferAttribute(pos, 3),
    normal: new THREE.BufferAttribute(new Int8Array(bytes(DATA.normal).buffer), 3, true),
    comb: new THREE.BufferAttribute(new Int8Array(bytes(DATA.comb).buffer), 3, true),
    skinIndex: new THREE.BufferAttribute(bytes(DATA.skinIndex), 4),
    skinWeight: new THREE.BufferAttribute(bytes(DATA.skinWeight), 4, true),
    fur: new THREE.BufferAttribute(bytes(DATA.fur), 4, true),      // length, open to the light, how dense, how wet
    tint: new THREE.BufferAttribute(bytes(DATA.tint), 4, true),    // skin colour, and where white markings go
  };
  const index = new Uint16Array(bytes(DATA.index).buffer), rough = LOD.points === at.position.count ? new Uint16Array(bytes(LOD.index).buffer) : index;
  const both = new Uint16Array(index.length + rough.length); both.set(index); both.set(rough, index.length);   // one after the other, so either can be drawn
  shape = { at, index: new THREE.BufferAttribute(index, 1), both: new THREE.BufferAttribute(both, 1), fine: [0, index.length], rough: [index.length, rough.length] };
  return shape;
}

// ---------- hair patterns ----------
let patterns = null;
function hairPatterns() {
  if (patterns) return patterns;
  // Single hairs seen end-on. red: how far up the hair reaches here, green: its shade, blue: its lean.
  const S = 256, N = 44, r = random(7), d = new Uint8Array(S * S * 4);
  const best = new Float32Array(S * S);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const cx = (i + .15 + r() * .7) * S / N, cy = (j + .15 + r() * .7) * S / N, R = S / N * (.62 + r() * .3);
    const tall = .45 + .55 * Math.sqrt(r()), shade = r() * 255, lean = r() * 255;
    for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const k = Math.hypot(x - cx, y - cy) / R; if (k >= 1) continue;
      const v = tall * (1 - k ** 1.5), a = ((y + S) % S) * S + (x + S) % S;
      if (v > best[a]) { best[a] = v; d.set([v * 255, shade, lean, 255], a * 4); }
    }
  }
  const strands = new THREE.DataTexture(d, S, S);
  // Locks of hair. red and green: the way to the middle of the lock, blue: its shade, alpha: its length.
  const C = 128, M = 9, e = new Uint8Array(C * C * 4), pts = [], q = random(23);
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) pts.push([(i + q()) * C / M, (j + q()) * C / M, q(), q()]);
  for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
    let bd = 1e9, b = null, dx = 0, dy = 0;
    for (const p of pts) {
      let ax = p[0] - x, ay = p[1] - y; ax -= Math.round(ax / C) * C; ay -= Math.round(ay / C) * C;
      const dd = ax * ax + ay * ay; if (dd < bd) { bd = dd; b = p; dx = ax; dy = ay; }
    }
    const k = M / C * .5; e.set([clamp(dx * k + .5, 0, 1) * 255, clamp(dy * k + .5, 0, 1) * 255, b[2] * 255, b[3] * 255], (y * C + x) * 4);
  }
  const locks = new THREE.DataTexture(e, C, C);
  for (const t of [strands, locks]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; t.userData.keep = true; }
  strands.minFilter = THREE.LinearMipmapLinearFilter; strands.generateMipmaps = true; strands.anisotropy = 4;
  locks.minFilter = THREE.LinearFilter;
  // Four different tufts side by side, roots at the bottom. red: hair or gap, green: the shade of that hair.
  const W = 256, H = 256, f = new Uint8Array(W * H * 4), t3 = random(311), row = new Float32Array(W), tone = new Float32Array(W);
  const tufts = [0, 1, 2, 3].map(() => Array.from({ length: 23 }, (_, i) => {
    const at = (i + .2 + t3() * .6) / 23 * 2 - 1;
    return { at, tip: at * (.5 + t3() * .6) + (t3() - .5) * .3, bow: (t3() - .5) * .35, end: 1 - Math.abs(at) * .3 - t3() * .45, wide: .040 + t3() * .035, shade: t3() };
  }));
  for (let y = 0; y < H; y++) {
    const h = y / (H - 1); row.fill(0); tone.fill(.5);
    tufts.forEach((hairs, k) => { for (const s of hairs) {
      const e = h / s.end; if (e >= 1) continue;
      const mid = lerp(s.at * .82, s.tip, h ** 1.5) + s.bow * Math.sin(h * Math.PI) * .5, w = s.wide * (1 - e ** 2.2) + .012, x0 = (k + .5 + mid * .46) * 64, R = w * 30;
      for (let x = Math.max(k * 64, Math.floor(x0 - R)); x <= Math.min(k * 64 + 63, x0 + R); x++) { const v = 1 - (Math.abs(x + .5 - x0) / R) ** 2; if (v > row[x]) { row[x] = v; tone[x] = s.shade; } }
    } });
    for (let x = 0; x < W; x++) f.set([row[x] * 255, tone[x] * 255, 0, 255], (y * W + x) * 4);
  }
  const tuft = new THREE.DataTexture(f, W, H);
  tuft.magFilter = THREE.LinearFilter; tuft.minFilter = THREE.LinearMipmapLinearFilter; tuft.generateMipmaps = true; tuft.anisotropy = 4; tuft.needsUpdate = true; tuft.userData.keep = true;
  return patterns = { strands, locks, tuft };
}

// ---------- shader pieces ----------
const VERT_HEAD = /* glsl */`
attribute vec3 comb; attribute vec4 fur; attribute vec4 tint;
uniform float uLength; uniform vec3 uDown; uniform vec3 uSway; uniform float uFloor;
varying vec3 vStrand; varying vec4 vFur; varying vec4 vTint; varying float vUp;
// where a hair has got to, h of the way along (in his rest pose)
vec3 hairAt(vec3 n, float h, float len) { return len * (n * h * (1.02 - .28 * h) + comb * h * (.14 + .54 * h)); }
vec3 hairDir(vec3 n, float h) { return n * (1.02 - .56 * h) + comb * (.14 + 1.08 * h); }
vec3 settle(vec3 p, float h, float len) {
  p += (uDown * .3 * len + uSway * len * 26.) * h * h;
  p.y = max(p.y, uFloor + .0015 * h);
  return p;
}
`;
// Markings: a ginger tabby's stripes and her cream parts, worked out from where a hair grows in the rest pose.
// Pépin has none (uTabby is 0), so he pays for one comparison.
const MARKS = /* glsl */`
uniform float uTabby; uniform vec3 uStripe; uniform vec3 uCream; varying vec3 vPlace;
float mHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5); }
float mNoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(mHash(i), mHash(i + vec3(1, 0, 0)), f.x), mix(mHash(i + vec3(0, 1, 0)), mHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(mHash(i + vec3(0, 0, 1)), mHash(i + vec3(1, 0, 1)), f.x), mix(mHash(i + vec3(0, 1, 1)), mHash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
// x: how much stripe, y: how much cream
vec2 marks(vec3 p) {
  float x = abs(p.x), n = mNoise(p * 38.), m = mNoise(p * 90. + 7.);
  vec3 h = (p - vec3(0., .292, .182)) / ${HEAD_SCALE.toFixed(2)}; h.x = abs(h.x);
  float isHead = smoothstep(-.050, -.030, h.z) * smoothstep(-.045, -.025, h.y + h.z * .3), isTail = smoothstep(-.150, -.175, p.z), low = smoothstep(.150, .115, p.y);
  // ribs of darker ginger down his sides, leaning back and breaking up towards the belly, and a line along the spine
  float side = sin((p.z + (p.y - .2) * .22 + (n - .5) * .026) * 262.);
  float s = smoothstep(-.05, .7, side + (m - .5) * .9) * smoothstep(.135, .175, p.y + (n - .5) * .03);
  s = max(s, smoothstep(.017, .006, x + (n - .5) * .008) * smoothstep(.2, .225, p.y));
  s = mix(s, smoothstep(-.1, .6, sin((p.y + p.z * .3 + (n - .5) * .012) * 330.)) * .85, low);                      // bars on the legs
  s = mix(s, smoothstep(-.25, .5, sin((p.z + (n - .5) * .008) * 178.)), isTail);                                   // rings on the tail
  // the head: the M on the forehead, lines back over the crown, and two along each cheek
  float brow = smoothstep(.1, .8, cos((h.x + (n - .5) * .002) * mix(560., 430., smoothstep(.02, .04, h.y)))) * smoothstep(.012, .022, h.y) * smoothstep(.034, .028, h.x);
  float cheek = smoothstep(.1, .75, sin((h.y - h.z * .35 + .004) * 440.)) * smoothstep(.026, .034, h.x) * smoothstep(.016, .006, h.y) * smoothstep(.022, .008, h.z);
  s = mix(s, max(brow, cheek), isHead);
  // cream: muzzle, chin, rings round the eyes, throat and bib, belly, and the ends of her feet and tail
  float muzzle = smoothstep(.004, -.004, h.y - .55 * (h.z - .036) + (n - .5) * .004) * smoothstep(.014, .030, h.z + (n - .5) * .006), eyes = smoothstep(.0225, .0165, length(h - vec3(.0203, .0012, .0272))) * .5;
  float chin = smoothstep(-.012, -.020, h.y) * smoothstep(-.02, .01, h.z);
  float bib = smoothstep(.060, .032, x + (n - .5) * .022) * smoothstep(.118, .150, p.z + (n - .5) * .015) * smoothstep(.105, .135, p.y) * smoothstep(.275, .235, p.y);
  float belly = smoothstep(.160, .142, p.y + (n - .5) * .02) * smoothstep(.115, .13, p.y) * smoothstep(.045, .02, x);
  float feet = smoothstep(.052, .036, p.y + (n - .5) * .014) * (1. - isTail);
  float c = max(max(mix(max(bib, belly), max(max(muzzle, eyes), chin), isHead), feet), isTail * smoothstep(-.405, -.425, p.z + (n - .5) * .02));
  return vec2(s * (1. - c), c);
}
vec3 marked(vec3 c, float up) {
  if (uTabby <= 0.) return c;
  vec2 k = marks(vPlace) * uTabby;
  c = mix(c, uStripe * (.35 + .75 * up), k.x * .85);
  return mix(c, uCream * (.45 + .6 * up), k.y);
}
`;
// Light on hair: brightest across the strand, with a pale shine near the root and a warm one behind it.
const FRAG_LIGHT = /* glsl */`
uniform vec3 uShine; uniform vec3 uGlow; uniform float uGloss; uniform float uLift; uniform vec4 uCalm;
varying vec3 vStrand;
float furShade = 1., furLean = 0., furIs = 1., furEdge = 0.;
void RE_Direct_Fur(const in IncidentLight l, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cn, const in PhysicalMaterial m, inout ReflectedLight o) {
  if (furIs < .5) { RE_Direct_Physical(l, p, n, v, cn, m, o); return; }
  vec3 t = normalize(vStrand + n * furLean);
  float tl = dot(t, l.direction), across = sqrt(max(0., 1. - tl * tl));
  float nl = dot(n, l.direction), facing = clamp((nl + .3) / 1.3, 0., 1.);
  vec3 h = normalize(l.direction + v);
  float a = dot(t, h) + .06 + furLean * .25, b = dot(t, h) - .12 + furLean * .35;
  float s1 = pow(max(0., 1. - a * a), 20.), s2 = pow(max(0., 1. - b * b), 11.);
  o.directDiffuse += l.color * facing * mix(.35, 1., across) * m.diffuseColor * RECIPROCAL_PI;
  o.directSpecular += l.color * facing * furShade * uGloss * (uShine * s1 * .30 + uGlow * s2 * .42) * RECIPROCAL_PI;
  // light coming through the edge of the coat from behind
  float through = pow(clamp(dot(-l.direction, v), 0., 1.), 2.) * .8 + .2;
  o.directSpecular += l.color * uGlow * furEdge * through * clamp(nl + .75, 0., 1.) * furShade * .8 * RECIPROCAL_PI;
}
`;

function hook(mat, uniforms, vert, frag) {
  mat.defines = { ...mat.defines, MINUIT_LIVE: lights(), MINUIT_KEY: '' };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, liveU, keyU);
    for (const [k, v] of vert) s.vertexShader = s.vertexShader.replace(k, v);
    for (const [k, v] of frag) s.fragmentShader = s.fragmentShader.replace(k, v);
  };
  const key = mat.name; mat.customProgramCacheKey = () => key;
  return mat;
}
// Soft light from the sky and the room also catches the hair tips, or a black cat turns into a hole.
const SKY_HOOK = ['#include <lights_fragment_end>', `#include <lights_fragment_end>
  if (furIs > .5) reflectedLight.indirectSpecular += irradiance * RECIPROCAL_PI * furShade * (uShine * (.10 + .34 * furEdge) + uGlow * (.14 + .75 * furEdge));
  // daylight in the levels is as strong as real daylight; black fur sends back very little of it
  if (furIs > .5) { reflectedLight.directDiffuse *= uCalm.x; reflectedLight.directSpecular *= uCalm.y; reflectedLight.indirectDiffuse *= uCalm.z; reflectedLight.indirectSpecular *= uCalm.w; }
  // where a scene leaves him in deep shade (under the bus seat), a little light on the hair tips keeps his shape
  if (furIs > .5) reflectedLight.indirectSpecular += uLift * furShade * (uShine * (.12 + furEdge) + uGlow * (.2 + furEdge));`];
// One bad pixel would bloom into a glowing spot on his forehead, so nothing on him may be brighter than a highlight.
const CALM_HOOK = ['#include <opaque_fragment>', 'outgoingLight = clamp(outgoingLight, 0., 3.); if (!(dot(outgoingLight, vec3(1.)) >= 0.)) outgoingLight = vec3(.01);\n#include <opaque_fragment>'];
const LIGHT_HOOK = ['#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + FRAG_LIGHT + '#undef RE_Direct\n#define RE_Direct RE_Direct_Fur\n'];

function coatMaterial(U) {
  return hook(new THREE.MeshStandardMaterial({ name: 'pepin-coat', roughness: .8, color: '#ffffff' }), U, [
    ['#include <common>', '#include <common>\n' + VERT_HEAD + 'attribute float layer; varying vec3 vRoot; varying vec3 vFlat; varying vec3 vPlace;'],
    ['#include <skinnormal_vertex>', `
      vec3 strand = hairDir(objectNormal, layer), flatN = objectNormal;
      #include <skinnormal_vertex>
      #ifdef USE_SKINNING
        strand = (skinMatrix * vec4(strand, 0.)).xyz;
      #endif`],
    ['#include <begin_vertex>', `
      float len = fur.x * ${MAX_FUR} * uLength;
      vec3 transformed = position + hairAt(normal, layer, len);
      vStrand = normalize(normalMatrix * strand); vFur = fur; vTint = tint; vUp = layer; vRoot = vPlace = position; vFlat = flatN;`],
    ['#include <skinning_vertex>', '#include <skinning_vertex>\n if (layer > 0.) transformed = settle(transformed, layer, len);'],
  ], [
    ['#include <common>', `#include <common>
      uniform sampler2D uStrands; uniform sampler2D uLocks; uniform vec3 uRoot; uniform vec3 uTip; uniform vec3 uWarm; uniform vec2 uWhite;
      varying vec4 vFur; varying vec4 vTint; varying float vUp; varying vec3 vRoot; varying vec3 vFlat; uniform vec4 uNose;` + MARKS],
    LIGHT_HOOK, SKY_HOOK, CALM_HOOK,
    ['#include <map_fragment>', `
      float ao = mix(.3, 1., vFur.y);
      if (vFur.z < .5 || vFur.x < .012) {
        if (vUp > 0.) discard;
        diffuseColor.rgb = pow(max(vTint.rgb, 0.), vec3(2.2)) * ao; furIs = 0.;
        if (uNose.w > 0.) {   // a ginger's nose, pads and ears are pink, and the skin shows ginger where the fur is short
          vec3 e = (vPlace - vec3(0., .292, .182)) / ${HEAD_SCALE.toFixed(2)} - vec3(0., .0012, .0272); e.x = abs(e.x) - .0203;
          if (vFur.z > .5) diffuseColor.rgb = marked(uTip * .8, 1.) * ao;
          else if (vFur.w > .9 || vFur.w < .32) diffuseColor.rgb = uNose.rgb * ao * (vFur.w > .9 ? 1. : length(e) < .022 ? .20 : .85);
        }
      } else {
        vec3 an = abs(vFlat);
        vec2 at = an.x > an.y && an.x > an.z ? vRoot.yz : an.y > an.z ? vRoot.xz : vRoot.xy;
        float len = vFur.x * ${(MAX_FUR * 1000).toFixed(1)};             // millimetres
        float big = smoothstep(4., 16., len);
        // hairs gather into locks towards their tips
        vec4 lock = texture2D(uLocks, at * 17.);
        vec2 mid = (lock.xy - .5) * ${(1 / 17 / 9 * 2).toFixed(5)};
        float pull = vUp * vUp * .55 * big;
        vec2 root = at - mid * pull / (1. - pull);
        vec4 hair = texture2D(uStrands, root * 38.);
        float reach = hair.r * mix(1., .55 + .6 * lock.a, big);
        // far away the hairs blur together, so let more of each layer through
        float blur = clamp(length(fwidth(at)) * 1100., 0., 1.);
        float up = vUp / .82, need = mix(up * .95, up * up * .72, blur * .8);
        if (vUp > 0. && reach < need) discard;
        float shade = mix(hair.g, .5, blur * .6);
        vec3 dark = uRoot, light = mix(uTip, uWarm, smoothstep(.45, 1.05, mix(.5, lock.b, big) * .35 + shade * .65) * .8);
        vec3 c = mix(dark, light, vUp * (.45 + .55 * shade) * mix(.95, .78 + .34 * lock.a, big));
        c = marked(c, vUp);
        c = mix(c, uTip * 4., step(.988, hair.g) * vUp * .4 * (1. - uTabby));         // the odd pale hair
        float white = vTint.a > .75 ? uWhite.x : vTint.a > .25 ? uWhite.y : 0.;
        c = mix(c, vec3(.78, .75, .7) * mix(.45, 1., vUp), white);
        furShade = mix(.12, 1., vUp) * ao; furLean = (hair.b - .5) * .4 + (lock.b - .5) * .15 * big;
        diffuseColor.rgb = c * mix(.35, 1., vUp) * ao;
      }`],
    ['#include <roughnessmap_fragment>', 'float roughnessFactor = furIs > .5 ? 1. : mix(.75, .28, vFur.w);'],
    ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (furIs > .5) { normal = normalize(normal + vStrand * .35); furEdge = pow(max(0., 1. - abs(dot(normal, normalize(vViewPosition)))), 2.5) * vUp; }
      else if (vFur.w > .9) { vec2 g = fract(vRoot.xy * 1700. + sin(vRoot.yx * 5200.) * .4) - .5; normal = normalize(normal + vec3(g, 0.) * .22); }`],
  ]);
}

// Separate hairs: thin ribbons that always face the camera and never get narrower than a pixel.
function hairMaterial(U) {
  return hook(new THREE.MeshStandardMaterial({ name: 'pepin-hairs', roughness: 1, transparent: true, depthWrite: false, side: THREE.DoubleSide }), U, [
    ['#include <common>', '#include <common>\n' + VERT_HEAD + 'attribute vec3 root; attribute vec3 grow; attribute vec4 kind; uniform float uPixels; varying float vShow; varying vec4 vKind; varying vec3 vPlace;'],
    ['#include <beginnormal_vertex>', 'vec3 objectNormal = grow;'],
    ['#include <skinnormal_vertex>', `
      float h = position.y, len = kind.x;
      vec3 strand = kind.z > .5 ? grow + comb * 2. * h * kind.w : hairDir(grow, h);
      #include <skinnormal_vertex>
      #ifdef USE_SKINNING
        strand = (skinMatrix * vec4(strand, 0.)).xyz;
      #endif`],
    ['#include <begin_vertex>', `
      vec3 transformed = root + (kind.z > .5 ? len * (grow * h + comb * h * h * kind.w) : hairAt(grow, h, len * uLength));
      vStrand = normalize(normalMatrix * strand); vUp = h; vTint = tint; vKind = kind; vFur = fur; vPlace = root;`],
    ['#include <skinning_vertex>', '#include <skinning_vertex>\n if (h > 0.) transformed = settle(transformed, h, kind.z > .5 ? len * .12 : len);'],
    ['#include <project_vertex>', `
      vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.);
      vec3 sideways = normalize(cross(vStrand, normalize(mvPosition.xyz)) + vec3(1e-5));
      float wide = kind.y * (1. - h * h * .85), px = -mvPosition.z * 2. / (projectionMatrix[1][1] * uPixels);
      vShow = min(1., wide / px);
      mvPosition.xyz += sideways * position.x * max(wide, px);
      gl_Position = projectionMatrix * mvPosition;`],
  ], [
    ['#include <common>', '#include <common>\nuniform vec3 uTip; uniform vec3 uWarm; uniform vec2 uWhite; varying float vUp; varying float vShow; varying vec4 vKind; varying vec4 vFur; varying vec4 vTint;' + MARKS],
    LIGHT_HOOK, SKY_HOOK, CALM_HOOK,
    ['#include <map_fragment>', `
      float white = vTint.a > .75 ? uWhite.x : vTint.a > .25 ? uWhite.y : 0.;
      vec3 c = vKind.z > 1.5 ? vec3(.62, .6, .56) : vKind.z > .5 ? mix(uTip * 1.6, uCream, uTabby) : mix(uTip, uWarm, vKind.w) * mix(.5, 1.25, vUp);
      if (vKind.z < .5) c = marked(c, vUp);
      if (vKind.z < 1.5) c = mix(c, vec3(.8, .77, .72), white);
      diffuseColor.rgb = c; diffuseColor.a = vShow * (vKind.z > 1.5 ? .95 : .62) * smoothstep(0., .12, vUp + (vKind.z > .5 ? .1 : 0.));
      furShade = mix(.4, 1., vUp) * vFur.y; furLean = (vKind.w - .5) * .4;`],
    ['#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'],
    ['#include <normal_fragment_maps>', 'furEdge = pow(max(0., 1. - abs(dot(normal, normalize(vViewPosition)))), 2.) * vUp;'],
  ]);
}

// Tufts: wide ribbons with many hairs drawn on them, turned mostly towards the camera.
function tuftMaterial(U) {
  return hook(new THREE.MeshStandardMaterial({ name: 'pepin-tufts', roughness: 1, side: THREE.DoubleSide, alphaToCoverage: true }), U, [
    ['#include <common>', '#include <common>\n' + VERT_HEAD + 'attribute vec3 root; attribute vec3 grow; attribute vec4 kind; uniform float uThick; varying vec4 vKind; varying vec2 vAt; varying vec3 vPlace;'],
    ['#include <beginnormal_vertex>', 'vec3 objectNormal = grow;'],
    ['#include <skinnormal_vertex>', `
      float h = position.y, len = kind.x * uLength;
      vec3 strand = hairDir(grow, h);
      #include <skinnormal_vertex>
      #ifdef USE_SKINNING
        strand = (skinMatrix * vec4(strand, 0.)).xyz;
      #endif`],
    ['#include <begin_vertex>', `
      vec3 transformed = root + hairAt(grow, h, len);
      vStrand = normalize(normalMatrix * strand); vUp = h; vTint = tint; vKind = kind; vFur = fur; vAt = vec2((position.x + .5 + kind.z) * .25, h); vPlace = root;`],
    ['#include <skinning_vertex>', '#include <skinning_vertex>\n if (h > 0.) transformed = settle(transformed, h, len);'],
    ['#include <project_vertex>', `
      vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.);
      vec3 sideways = normalize(cross(vStrand, normalize(mvPosition.xyz)) + vec3(1e-5));
      mvPosition.xyz += sideways * position.x * kind.y * uThick * (kind.w > .5 ? 1. : -1.);
      gl_Position = projectionMatrix * mvPosition;`],
  ], [
    ['#include <common>', '#include <common>\nuniform sampler2D uTuft; uniform vec3 uRoot; uniform vec3 uTip; uniform vec3 uWarm; uniform vec2 uWhite; varying float vUp; varying vec4 vKind; varying vec4 vFur; varying vec4 vTint; varying vec2 vAt;' + MARKS],
    LIGHT_HOOK, SKY_HOOK, CALM_HOOK,
    ['#include <map_fragment>', `
      vec4 tuft = texture2D(uTuft, vAt);
      float cover = clamp((tuft.r - .38) / max(fwidth(tuft.r), .02) + .5, 0., 1.) * smoothstep(0., .1, vUp);
      if (cover < .12) discard;
      float tone = fract(vKind.w * 7.13), shade = tuft.g, ao = mix(.3, 1., vFur.y);
      vec3 light = mix(uTip, uWarm, smoothstep(.35, 1., tone * .6 + shade * .4) * .75);
      vec3 c = mix(uRoot, light, smoothstep(.05, .75, vUp) * (.4 + .6 * shade)) * mix(.86, 1.18, tone);
      c = marked(c, smoothstep(.05, .75, vUp) * (.5 + .5 * shade));
      float white = vTint.a > .75 ? uWhite.x : vTint.a > .25 ? uWhite.y : 0.;
      c = mix(c, vec3(.78, .75, .7) * mix(.5, 1., vUp), white);
      diffuseColor.rgb = c * ao; diffuseColor.a = cover;
      furShade = mix(.15, 1., smoothstep(0., .7, vUp)) * mix(.55, 1.35, shade) * ao; furLean = (shade - .5) * .5 + (tone - .5) * .16;`],
    ['#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'],
    ['#include <normal_fragment_maps>', 'normal = normalize(normal + vStrand * .35); furEdge = pow(max(0., 1. - abs(dot(normal, normalize(vViewPosition)))), 2.5) * vUp;'],
  ]);
}

// Shadows are cast by his skin puffed out a little into the fur.
function shadowMaterial(U) {
  return hook(new THREE.MeshDepthMaterial({ name: 'pepin-shadow', depthPacking: THREE.RGBADepthPacking }), U, [
    ['#include <common>', '#include <common>\n' + VERT_HEAD],
    ['#include <begin_vertex>', `float len = fur.x * ${MAX_FUR} * uLength; vec3 transformed = position + hairAt(normal, .3, len);
      vStrand = comb; vFur = fur; vTint = tint; vUp = .3;`],
    ['#include <skinning_vertex>', '#include <skinning_vertex>\n transformed = settle(transformed, .3, len);'],
  ], []);
}

// An eye: iris drawn behind a clear, wet dome, with a slit that opens and closes.
function eyeMaterial(U) {
  return hook(new THREE.MeshStandardMaterial({ name: 'pepin-eye', roughness: .06, metalness: 0 }), U, [
    ['#include <common>', '#include <common>\nvarying vec3 vEye; varying vec3 vLook;'],
    ['#include <begin_vertex>', `#include <begin_vertex>
      vEye = position; vLook = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz - position;`],
  ], [
    ['#include <common>', `#include <common>
      varying vec3 vEye; varying vec3 vLook; uniform vec3 uIris; uniform float uPupil;
      float eyeHash(float n) { return fract(sin(n * 91.7) * 4375.5); }
      float eyeNoise(float x) { float i = floor(x), f = fract(x); return mix(eyeHash(i), eyeHash(i + 1.), f * f * (3. - 2. * f)); }`],
    ['#include <map_fragment>', `
      // look through the dome onto the iris a little way behind it
      vec3 look = normalize(vLook), e = vEye;
      vec2 q = e.xy - look.xy / max(look.z, .35) * max(0., e.z - ${(DATA.eye.r * .55).toFixed(5)}) * .55;
      q /= ${(DATA.eye.r * .87).toFixed(5)};
      float r = length(q), an = atan(q.y, q.x);
      vec2 slit = vec2(mix(.10, .80, uPupil), mix(.74, .82, uPupil));
      vec2 k = q / slit; float pupil = length(vec2(k.x / max(.05, sqrt(max(0., 1. - k.y * k.y * .75))), k.y * .9));
      float fibres = eyeNoise(an * 34. + 200.) * .5 + eyeNoise(an * 13. + r * 3. + 90.) * .5;
      vec3 deep = uIris * vec3(.72, .86, .55), c = mix(deep, uIris * 1.12, smoothstep(.25, .8, r));
      c *= .68 + .55 * fibres; c *= mix(1., .28, smoothstep(.84, 1.02, r));
      c *= mix(.55, 1.05, smoothstep(.75, -.55, q.y));               // shade from the upper lid
      c = mix(c, vec3(.004), smoothstep(1.06, .94, pupil));
      diffuseColor.rgb = c;`],
    ['#include <emissivemap_fragment>', `
      // the window he is looking at, reflected
      vec3 rn = normalize(vEye), rr = reflect(-look, rn);
      vec2 w = (rr.xy / max(.2, rr.z + .35) - vec2(-.42, .62)) / vec2(.30, .40);
      float pane = smoothstep(1., .82, abs(w.x)) * smoothstep(1., .82, abs(w.y)) * (1. - .55 * smoothstep(.10, .04, abs(w.x)));
      totalEmissiveRadiance = diffuseColor.rgb * .16 + vec3(.75, .8, .85) * pane * .5 * uDay;
      // and what they send back in the dark: see drama.js
      totalEmissiveRadiance += uBeam * smoothstep(.45, .97, look.z) * mix(1., .1, smoothstep(1.08, .92, pupil)) * (.45 + .75 * fibres) * smoothstep(1.02, .7, r);`],
    ['uniform vec3 emissive;', 'uniform vec3 emissive; uniform float uDay; uniform vec3 uBeam;'],
  ]);
}

// Eyelids: short fur combed down towards the lashes, with a dark line where the lids meet.
function lidMaterial(U) {
  return hook(new THREE.MeshStandardMaterial({ name: 'pepin-lid', roughness: 1 }), U, [
    ['#include <common>', '#include <common>\nvarying vec3 vStrand; varying vec3 vLid;'],
    ['#include <begin_vertex>', `#include <begin_vertex>
      vLid = position / ${DATA.eye.r.toFixed(5)}; vStrand = normalize(normalMatrix * (vec3(vLid.x * vLid.y, -dot(vLid.xz, vLid.xz), vLid.z * vLid.y) + vec3(0., -.001, 0.)));`],
  ], [
    ['#include <common>', '#include <common>\nuniform sampler2D uStrands; uniform vec3 uRoot; uniform vec3 uTip; uniform vec3 uWarm; varying vec3 vLid;'],
    LIGHT_HOOK, SKY_HOOK, CALM_HOOK,
    ['#include <map_fragment>', `
      vec4 hair = texture2D(uStrands, vec2(atan(vLid.x, vLid.z) * .42, vLid.y * .07 + vLid.x * .02)), fine = texture2D(uStrands, vec2(atan(vLid.x, vLid.z) * .8 + .3, vLid.y * .13));
      float lash = smoothstep(.03, .16, vLid.y), shade = mix(hair.r * .5 + hair.g * .5, fine.g, .4);
      diffuseColor.rgb = mix(uRoot, mix(uTip, uWarm, fine.g * .4), .25 + .7 * shade) * mix(.12, .85, lash);
      furShade = mix(.35, 1.1, shade) * mix(.1, 1., lash); furLean = (hair.g - .5) * .5;`],
    ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n furEdge = .12;'],
  ]);
}

// ---------- Pépin ----------
export const steady = { on: false };   // two small mendings of his fur, for when the game plays itself (show/)
export class PepinModel {
  constructor(cat) {
    this.cat = cat;
    const { at, index, both, fine, rough } = loadShape(), { strands, locks, tuft } = hairPatterns();
    const c = (h) => new THREE.Color(h);
    const U = this.uniforms = {
      uStrands: { value: strands }, uLocks: { value: locks }, uTuft: { value: tuft }, uLength: { value: 1 }, uDown: { value: new THREE.Vector3(0, -1, 0) },
      uSway: { value: new THREE.Vector3() }, uFloor: { value: .001 }, uPixels: { value: 800 }, uThick: { value: 1 },
      uRoot: { value: c('#0b0808') }, uTip: { value: c('#2a201c') }, uWarm: { value: c('#4a3022') }, uWhite: { value: new THREE.Vector2() },
      uShine: { value: c('#5d5f6b') }, uGlow: { value: c('#6b3d24') }, uGloss: { value: 1 }, uLift: { value: 0 },
      uTabby: { value: 0 }, uStripe: { value: c('#000') }, uCream: { value: c('#fff') }, uNose: { value: new THREE.Vector4() }, uCalm: { value: new THREE.Vector4() },
      uIris: { value: c('#b3ab58') }, uPupil: { value: .9 }, uDay: { value: 1 }, uBeam: { value: new THREE.Vector3() },
    };

    // bones
    this.bones = {};
    const list = [], inverse = [], v = new THREE.Vector3(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
    for (const n of BONES) {
      const b = this.bones[n] = new THREE.Bone(), r = DATA.rest[n]; b.name = n; cat.body.add(b); list.push(b);
      inverse.push(new THREE.Matrix4().compose(v.fromArray(r), q.fromArray(r, 3), one).invert());
    }
    const skeleton = this.skeleton = new THREE.Skeleton(list, inverse), still = new THREE.Matrix4();
    const skinned = (g, m) => { const s = new THREE.SkinnedMesh(g, m); s.bind(skeleton, still); s.frustumCulled = false; s.raycast = () => { }; cat.root.add(s); return s; };

    // the coat: every layer in one draw
    const coat = new THREE.InstancedBufferGeometry(); coat.setIndex(both); coat.setDrawRange(...fine);
    for (const k in at) coat.setAttribute(k, at[k]);
    // A few layers spread through the coat come first, then as many again, then the rest, so drawing can stop early and still show the whole coat.
    const order = Array.from({ length: LAYERS }, (_, i) => i), turn = i => i % 4 === 0 || i === LAYERS - 1 ? 0 : i % 2 === 0 ? 1 : 2;
    order.sort((a, b) => turn(a) - turn(b) || b - a);   // outside in, so hidden ones cost little
    coat.setAttribute('layer', new THREE.InstancedBufferAttribute(Float32Array.from(order, i => (i / (LAYERS - 1)) ** .85 * .82), 1));
    coat.instanceCount = LAYERS;
    this.coat = skinned(coat, coatMaterial(U)); this.coat.receiveShadow = true; this.coat.renderOrder = 1;   // after the tufts, which hide most of it
    const here = new THREE.Vector3(), eye = new THREE.Vector3();
    // three.js can miss a turn at moving the bones when the shadows are not redrawn, and then his fur is a step behind his eyes
    let moved = -1; const keepUp = (r) => { if (!steady.on) return; const n = r.info.render.frame; if (n !== moved) { moved = n; skeleton.update(); } };
    this.coat.onBeforeRender = (r, scene, cam) => {
      keepUp(r);
      const far = here.setFromMatrixPosition(cat.root.matrixWorld).distanceTo(eye.setFromMatrixPosition(cam.matrixWorld));
      const glass = small && r.getRenderTarget();   // in the mirror
      coat.instanceCount = Math.min(LAYERS, glass ? FEW : far > 2.2 ? HALF : LAYERS, speed.now.layers);
      coat.setDrawRange(...(far > 2.2 || glass || speed.now.layers < LAYERS ? rough : fine));
    };

    // his shadow
    const puff = new THREE.BufferGeometry(); puff.setIndex(both); puff.setDrawRange(...rough); for (const k in at) puff.setAttribute(k, at[k]);
    this.shade = skinned(puff, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    this.shade.onBeforeRender = () => puff.setDrawRange(0, 0); this.shade.onAfterRender = () => puff.setDrawRange(...rough);   // only his shadow is ever drawn from it
    this.shade.castShadow = true; this.shade.customDepthMaterial = shadowMaterial(U);

    const tufts = this._tufts(at, index), all = tufts.instanceCount;
    this.tufts = skinned(tufts, tuftMaterial(U)); this.tufts.receiveShadow = true;
    this.tufts.onBeforeRender = (r, scene, cam) => {
      keepUp(r);
      const far = here.setFromMatrixPosition(cat.root.matrixWorld).distanceTo(eye.setFromMatrixPosition(cam.matrixWorld));
      const n = Math.min(all, speed.now.tufts), k = clamp(2.4 / far, .3, 1); tufts.instanceCount = Math.round(n * k); U.uThick.value = k ** -.6 * (none ? 1 : (n / 23000) ** -.22);   // fewer, wider tufts far away
    };

    this.hairs = skinned(this._hairs(at, index), hairMaterial(U)); this.hairs.renderOrder = 2; this.hairs.receiveShadow = true; this.hairs.userData.long = true;
    const size = new THREE.Vector2();
    const every = this.hairs.geometry.instanceCount;
    this.hairs.onBeforeRender = (r) => { keepUp(r); this.hairs.geometry.instanceCount = Math.min(every, speed.now.hairs); const t = r.getRenderTarget(); U.uPixels.value = t ? t.height : r.getDrawingBufferSize(size).y; };

    this._face(U);
    this._collar();
    this.outfit = new Outfit(this);
    this._q = new THREE.Quaternion();
    this.sway = new THREE.Vector3(); this.swayV = new THREE.Vector3(); this.last = new THREE.Vector3(); this.lastV = new THREE.Vector3(); this.first = true;
  }

  // Picks n places on his skin, more where the fur is long, and hands each to add().
  _scatter(at, index, n, seed, weigh, add) {
    const r = random(seed), P = at.position, N = at.normal, C = at.comb, F = at.fur;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), up = new THREE.Vector3(), lie = new THREE.Vector3();
    const tris = index.count / 3, sum = new Float32Array(tris); let total = 0;
    for (let i = 0; i < tris; i++) {
      const [x, y, z] = [0, 1, 2].map(j => index.getX(i * 3 + j));
      a.fromBufferAttribute(P, x); b.fromBufferAttribute(P, y).sub(a); c.fromBufferAttribute(P, z).sub(a);
      total += b.cross(c).length() * weigh(F.getX(x) * MAX_FUR, x); sum[i] = total;
    }
    for (let h = 0; h < n; h++) {
      let lo = 0, hi = tris - 1; const w = r() * total;
      while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m] < w) lo = m + 1; else hi = m; }
      let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const V = [0, 1, 2].map(j => index.getX(lo * 3 + j)), W = [1 - u - v, u, v];
      a.set(0, 0, 0); up.set(0, 0, 0); lie.set(0, 0, 0); let len = 0;
      V.forEach((x, j) => { a.addScaledVector(b.fromBufferAttribute(P, x), W[j]); up.addScaledVector(b.fromBufferAttribute(N, x), W[j]); lie.addScaledVector(b.fromBufferAttribute(C, x), W[j]); len += F.getX(x) * MAX_FUR * W[j]; });
      add(V[0], a, up.normalize(), lie.normalize(), len, r);
    }
  }
  // One ribbon, drawn once for every row.
  _ribbons(at, rows, steps) {
    const g = new THREE.InstancedBufferGeometry(), pos = [], idx = [];
    for (let i = 0; i <= steps; i++) pos.push(-.5, i / steps, 0, .5, i / steps, 0);
    for (let i = 0; i < steps; i++) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.instanceCount = rows.length;
    const inst = (name, size, get, T = Float32Array, norm = false) => { const d = new T(rows.length * size); rows.forEach((x, i) => d.set(get(x), i * size)); g.setAttribute(name, new THREE.InstancedBufferAttribute(d, size, norm)); };
    const from = (A) => (x) => { const o = x.i * A.itemSize; return A.array.subarray(o, o + A.itemSize); };
    inst('root', 3, x => x.root); inst('grow', 3, x => x.grow); inst('comb', 3, x => x.comb); inst('kind', 4, x => x.kind);
    inst('fur', 4, from(at.fur), Uint8Array, true); inst('tint', 4, from(at.tint), Uint8Array, true);
    inst('skinIndex', 4, x => x.bone >= 0 ? [x.bone, 0, 0, 0] : from(at.skinIndex)(x), Uint8Array); inst('skinWeight', 4, x => x.bone >= 0 ? [255, 0, 0, 0] : from(at.skinWeight)(x), Uint8Array, true);
    return g;
  }

  // Soft tufts: a dozen or so hairs each, lying over one another down his body.
  _tufts(at, index) {
    const rows = [], head = BONES.indexOf('head'), jaw = BONES.indexOf('jaw');
    const tail = BONES.indexOf('tail0'), onTail = (i) => { const b = at.skinIndex.getX(i); return b >= tail && b < tail + 9; };
    const onHead = (i) => { const b = at.skinIndex.getX(i); return b === head || b === jaw; };
    this._scatter(at, index, TUFTS, 57, (len, i) => len < .002 ? 0 : (.55 + Math.min(1, len / .03) * .6) * (onHead(i) ? 3.4 : onTail(i) ? 2 : 1), (i, p, up, lie, len, r) => {
      const loose = Math.min(1, len / .02), j = (k) => (r() - .5) * k * (.35 + .65 * loose);
      lie.x += j(.75); lie.y += j(.75); lie.z += j(.75); up.x += j(.4); up.y += j(.4); up.z += j(.4);
      const long = len * (.72 + r() * .42 + (r() < .1 ? .22 : 0));
      rows.push({ i, root: p.toArray(), grow: up.normalize().toArray(), comb: lie.toArray(), kind: [long, clamp(long * lerp(.24, .42, r()), .0026, .0120), Math.floor(r() * 4), r()] });
    });
    return this._ribbons(at, rows, small ? 3 : 4);
  }

  // Long guard hairs scattered over the coat, tufts on his ears, and whiskers.
  _hairs(at, index) {
    const r = random(91), P = at.position, rows = [], a = new THREE.Vector3();
    this._scatter(at, index, HAIRS, 91, (len) => len < .0035 ? 0 : .3 + Math.min(1, len / .02), (i, p, up, lie, len, r) => {
      const j = (k) => (r() - .5) * k;
      lie.x += j(.8); lie.y += j(.8); lie.z += j(.8); up.x += j(.4); up.y += j(.4); up.z += j(.4);
      const long = r() < .12 ? 1.2 + r() * .25 : .85 + r() * .3;
      rows.push({ i, root: p.toArray(), grow: up.normalize().toArray(), comb: lie.toArray(), kind: [len * long, lerp(.00012, .00022, r()) * (len < .008 ? .7 : 1), 0, r()] });
    });
    // Hairs placed by hand, in the head's (or an ear's) own space.
    const near = (p) => { let bd = 1e9, bi = 0; for (let i = 0; i < P.count; i++) { const d = (P.getX(i) - p.x) ** 2 + (P.getY(i) - p.y) ** 2 + (P.getZ(i) - p.z) ** 2; if (d < bd) { bd = d; bi = i; } } return bi; };
    const place = (bone, scale, p, dir, bend, len, wide, type, curl) => {
      const R = DATA.rest[bone], q = new THREE.Quaternion().fromArray(R, 3);
      const root = p.clone().multiplyScalar(scale).applyQuaternion(q).add(a.fromArray(R));
      const row = { i: near(root), root: root.toArray(), grow: dir.clone().normalize().applyQuaternion(q).toArray(), comb: bend.clone().applyQuaternion(q).toArray(), kind: [len, wide, type, curl], bone: BONES.indexOf(bone) };
      rows.push(row);
    };
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    for (const s of [1, -1]) {
      for (let row = 0; row < 4; row++) for (let i = 0; i < 4 - (row === 0 || row === 3 ? 1 : 0); i++) {   // whiskers
        const up = (1.5 - row) * .17 + (r() - .5) * .1, back = .15 - i * .28 + (r() - .5) * .12;
        place('head', HEAD_SCALE, V3(s * (.0125 + i * .0022), -.0115 - row * .0028, .0445 - i * .0042), V3(s, up + .05, back), V3(s * -.05, -.35 - r() * .15, -.3), (.05 + i * .011) * (.8 + r() * .35) * (row === 3 ? .7 : 1), .00042, 2, .8);
      }
      for (let i = 0; i < 4; i++) place('head', HEAD_SCALE, V3(s * (.0145 + i * .002), .0245 + i * .0008, .029 - i * .001), V3(s * (.35 + i * .16), 1, .45 - i * .1), V3(s * .3, -.2, -.6), .032 + r() * .012, .0003, 2, .6); // brows
      for (let i = 0; i < (small ? 110 : 260); i++) {                  // hair across the ear opening
        const v = r() ** 1.4;
        place(s > 0 ? 'earl' : 'earr', HEAD_SCALE, V3(s * -(.017 - v * .010) * (1 - r() * .25), .002 + v * .026, .001 - v * .002), V3(s * (.75 + r() * .5), .7 + r() * .9, .55 + r() * .3), V3(s * .3, .3, -.3), .014 + r() * .018, .00017, 1, .7);
      }
      for (let i = 0; i < 26; i++) place(s > 0 ? 'earl' : 'earr', HEAD_SCALE, V3(s * .003 + (r() - .5) * .004, .0375 + r() * .004, .0005), V3((r() - .5) * .35 + s * .15, 1, -.15 + (r() - .5) * .3), V3(s * .2, 0, -.4), .009 + r() * .011, .0002, 1, .6); // lynx tips
    }
    for (const paw of ['fpawl', 'fpawr', 'bpawl', 'bpawr']) for (let i = 0; i < 34; i++) {   // fluff between his toes
      const toe = [-.0088, 0, .0088][i % 3];
      place(paw, 1, V3(toe + (r() - .5) * .003, -DATA.rest[paw][1] + .004 + r() * .006, .019 + r() * .004), V3((r() - .5) * .5 + toe * 20, .15 + r() * .5, 1), V3(0, -.7, .1), .008 + r() * .008, .00022, 1, .6);
    }
    rows.sort((a, b) => (b.bone >= 0) - (a.bone >= 0));   // whiskers and the like first: they are always drawn
    return this._ribbons(at, rows, small ? 4 : 6);
  }

  // Eyes, eyelids, teeth and tongue.
  _face(U) {
    const E = DATA.eye, H = this.bones.head, J = this.bones.jaw, K = HEAD_SCALE;
    const lidMat = lidMaterial(U), eye = eyeMaterial(U);
    const ball = new THREE.SphereGeometry(E.r - .0002, 32, 24), lidGeo = new THREE.SphereGeometry(E.r + .0004, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    this.eyes = [];
    for (const s of [1, -1]) {
      const g = new THREE.Group(); g.scale.setScalar(K); g.position.set(s * E.x, E.y, E.z).multiplyScalar(K);
      g.rotation.set(-E.pitch, s * E.yaw, 0, 'YXZ'); H.add(g);
      const globe = new THREE.Mesh(ball, eye); globe.rotation.y = -s * .11; g.add(globe);        // both eyes on the same thing
      const tilt = new THREE.Group(); tilt.rotation.z = s * E.tilt; g.add(tilt);
      const up = new THREE.Mesh(lidGeo, lidMat), low = new THREE.Mesh(lidGeo, lidMat), lid = new THREE.Group(); lid.rotation.z = tilt.rotation.z; lid.add(up); tilt.add(low); g.add(lid);
      for (const m of g.children) m.receiveShadow = true;
      this.eyes.push({ up, low, lid, s });
    }
    const ivory = new THREE.MeshStandardMaterial({ color: '#e9dfcb', roughness: .3 }), pink = new THREE.MeshStandardMaterial({ color: '#a8565c', roughness: .45 });
    this.mouth = [];
    const tooth = (bone, x, y, z, len, r, down) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, len, 8), ivory); m.position.set(x, y + (down ? -len / 2 : len / 2), z).multiplyScalar(K); m.scale.setScalar(K); m.rotation.x = down ? Math.PI - .15 : .1; bone.add(m); this.mouth.push(m);
    };
    const jy = .016, jz = -.008;      // from head space to the jaw's own space
    for (const s of [1, -1]) {
      tooth(H, s * .0064, -.0190, .0392, .0082, .0014, true); tooth(J, s * .0050, -.0243 + jy, .0375 + jz, .0062, .0012, false);
      for (let i = 0; i < 3; i++) tooth(H, s * (.0009 + i * .0016), -.0195, .0428 - i * .0006, .0016, .0007, true);
    }
    const tongue = this.tongue = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), pink);
    tongue.scale.set(.0085, .0019, .0175).multiplyScalar(K); this.tongueAt = [0, (-.0236 + jy) * K, (.0265 + jz) * K]; tongue.position.fromArray(this.tongueAt); J.add(tongue); this.mouth.push(tongue);
  }

  _collar() {
    this.leather = new THREE.MeshStandardMaterial({ roughness: .55 }); this.metal = new THREE.MeshStandardMaterial({ metalness: .7, roughness: .34 });
    const strap = new THREE.TorusGeometry(1, .5, 10, 48); strap.scale(1, 1, 1);
    this.collar = new THREE.Group(); this.cat.body.add(this.collar);
    const band = new THREE.Mesh(strap, this.leather); band.scale.set(.0725, .0725, .0125); this.collar.add(band);
    // flatten the ring into a strap about 9 mm wide
    const p = strap.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)), k = (1 + (r - 1) * .07) / r; p.setXY(i, p.getX(i) * k, p.getY(i) * k); } strap.computeVertexNormals();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.0042, .0007, 8, 18), this.metal); ring.position.set(0, -.0772, .0015); ring.rotation.y = Math.PI / 2;
    this.tag = new THREE.Group(); this.tag.position.set(0, -.0812, .005);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(.0095, .0095, .0016, 28), this.metal); disc.rotation.x = Math.PI / 2; disc.position.y = -.0085;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.0092, .0008, 8, 28), this.metal); rim.position.y = -.0085; this.tag.add(disc, rim);
    this.collar.add(ring, this.tag);
    this.collar.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  }

  // How the hour of the night catches his coat and eyes: [shine, glow, eyes]. See night.js.
  hour(c) { this.hourCoat = c; const [s, g, e] = c || [1, 1, 1], U = this.uniforms, B = this.plainCoat; if (!B) return; U.uShine.value.copy(B[0]).multiplyScalar(s); U.uGlow.value.copy(B[1]).multiplyScalar(g); U.uIris.value.copy(B[2]).multiplyScalar(e); }

  setLook(L) {
    const U = this.uniforms;
    U.uTip.value.set(L.fur); U.uShine.value.set(L.sheen); U.uIris.value.set(L.eyes);
    U.uRoot.value.set(L.fur).multiplyScalar(.22);
    U.uWarm.value.set(L.warm); U.uGlow.value.set(L.warm).multiplyScalar(1.2);
    this.plainCoat = [U.uShine.value.clone(), U.uGlow.value.clone(), U.uIris.value.clone()];
    U.uWhite.value.set(L.socks ? 1 : 0, L.locket ? 1 : 0);
    this.hour(this.hourCoat); this.outfit.wear(L);
    this.collar.visible = !!L.collar && !L.scarf; if (L.collar) this.leather.color.set(L.collar);
    this.metal.color.set(L.tag);
    // Another cat's coat: stripes, cream, a pink nose, and how much daylight pale fur sends back (black sends very little).
    const T = L.tabby, k = this._c || (this._c = new THREE.Color());
    U.uTabby.value = T ? 1 : 0; U.uCalm.value.set(...(L.calm || [.22, .14, .38, .44]));
    if (T) { U.uStripe.value.set(T.stripe); U.uCream.value.set(T.cream); k.set(T.nose); U.uNose.value.set(k.r, k.g, k.b, 1); U.uRoot.value.set(L.fur).multiplyScalar(T.root ?? .4); } else U.uNose.value.w = 0;
  }

  // J: the joints from cat.js (see placeBones), plus open (eyes), lick, speed and pose.
  update(dt, J) {
    placeBones(J, (n, p, q) => { const b = this.bones[n]; b.position.copy(p); b.quaternion.copy(q); });
    for (let i = 1; i < 4; i++) this.bones['spine' + i].scale.set(J.breath, J.breath, 1);
    if (this.outfit.cross && !this.cat.look.tabby) J.grump = Math.max(J.grump, .9);
    this.bones.jaw.rotateX(J.jaw.rotation.x * .55 - DATA.mouthOpen - .01);
    const wide = J.jaw.rotation.x > .03 || J.lick > .4; for (const m of this.mouth) m.visible = wide;
    const out = J.lick ? Math.max(0, Math.sin(this.cat.time * 10)) * J.lick : 0;
    this.tongue.position.set(0, this.tongueAt[1] + out * .002, this.tongueAt[2] + out * .013);

    const shut = 1 - clamp(J.open, 0, 1);
    for (const e of this.eyes) { e.up.rotation.x = lerp(-1.05 + J.grump * 1.1, .62, shut); e.lid.rotation.z = e.s * (DATA.eye.tilt + J.grump * .30 * (1 - shut)); e.low.rotation.x = Math.PI + lerp(.95, .60, shut); }
    const want = this.cat.look.pupil && J.pose !== 'hunt' && !J.motion.jump ? this.cat.look.pupil : J.pose === 'hunt' ? 1 : J.pose === 'arch' ? 1 : J.motion.crouch ? .95 : J.motion.air || J.motion.jump ? 1 : J.pose === 'hiss' ? .5 : .9 - .4 * this.cat.anger;   // narrow, when he means it
    this.uniforms.uPupil.value += (want - this.uniforms.uPupil.value) * clamp(dt * 3, 0, 1);
    this.uniforms.uLength.value += ((J.pose === 'arch' || J.pose === 'hiss' ? 1.4 : 1 + .16 * this.cat.anger) - this.uniforms.uLength.value) * clamp(dt * 5, 0, 1);  // he puffs up

    // the collar sits low on the neck, half lost in the ruff
    const [a, b, c] = J.neck, d = this._d || (this._d = new THREE.Vector3());
    this.collar.position.copy(b).lerp(c, .1); d.subVectors(c, a).normalize();
    this.collar.quaternion.copy(this.bones.neck1.quaternion);

    // the tag hangs straight down, or rests on his chest
    d.set(0, -1, 0).applyQuaternion(this._q.copy(this.collar.quaternion).invert());
    this.tag.rotation.x = clamp(Math.atan2(-d.z, -d.y) - .3, -1.35, 1.35);

    this._drift(dt, J.motion);
    this.outfit.update(dt, J);
  }

  // Long fur lags behind when he moves and settles with a little bounce.
  _drift(dt, motion = {}) {
    const root = this.cat.root, U = this.uniforms;
    if (root.parent && root.parent.type !== 'Scene') { U.uFloor.value = -9; this.first = true; if (steady.on) U.uSway.value.copy(this.sway.multiplyScalar(.9)); return; }  // being carried: the wind (weather.js) adds to this every frame
    U.uFloor.value = this.cat.poseName === 'hang' || this.cat.pose.hipY < .035 || motion.air || motion.pitch ? -9 : .001;   // off the ground: no floor to flatten the fur
    const v = this._v || (this._v = new THREE.Vector3());
    if (dt > 0) v.subVectors(root.position, this.last).divideScalar(dt); else v.set(0, 0, 0);
    this.last.copy(root.position);
    if (this.first || v.length() > 9) { this.first = false; v.set(0, 0, 0); }
    v.applyAxisAngle(THREE.Object3D.DEFAULT_UP, -root.rotation.y);
    const t = this.cat.time, s = this.sway, sv = this.swayV, h = Math.min(dt, .033);
    const air = .0012;
    sv.x += ((-v.x * .010 + Math.sin(t * 1.3) * air) - s.x) * 260 * h - sv.x * 13 * h;
    sv.y += ((-v.y * .010) - s.y) * 260 * h - sv.y * 13 * h;
    sv.z += ((-v.z * .010 + Math.sin(t * .9 + 1) * air) - s.z) * 260 * h - sv.z * 13 * h;
    s.addScaledVector(sv, h); if (s.length() > .03) s.setLength(.03);
    U.uSway.value.copy(s);
  }
}
