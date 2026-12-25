// The people's bodies: loads art/people/<id>.glb and gives skin, hair and cloth their look.
// The files are built by tools/people/ from MakeHuman's free (CC0) characters.
import * as THREE from 'three';
import { speed, shrink } from './speed.js';
import { LOOKS, wardrobe } from './wardrobe.js';

const HAS_DOM = typeof document !== 'undefined';
const files = new Map();
let loader = null;

async function getLoader() {
  if (!loader) {
    loader = Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js')])
      .then(([a, b]) => { const l = new a.GLTFLoader(); l.setMeshoptDecoder(b.MeshoptDecoder); return l; });
  }
  return loader;
}

const fetchFile = (name) => {
  if (!files.has(name)) {
    const p = getLoader().then(l => l.loadAsync(new URL(`../art/people/${name}.glb`, import.meta.url).href)).then(g => { dress(g.scene); return g.scene; });
    p.catch(() => files.delete(name));   // try again next time
    files.set(name, p);
  }
  return files.get(name);
};

// Every call gives a person of its own; pictures and shapes are shared.
// Théo comes in two parts: his head, and whatever he is wearing today.
export async function loadPerson(id, look = wardrobe.worn) {
  if (!HAS_DOM) return null;
  const [scene, clothes, { clone }] = await Promise.all([fetchFile(id), id === 'owner' ? outfit(look) : null, import('three/addons/utils/SkeletonUtils.js')]);
  return clothes ? join(clone(scene), clone(clothes)) : clone(scene);
}
// Offline he can only wear what he has worn before.
async function outfit(look) {
  try { return await fetchFile('owner-' + look); } catch (err) {
    for (const l in LOOKS) if (l !== look) try { return await fetchFile('owner-' + l); } catch { }
    throw err;
  }
}
// Put the head on the clothes: its meshes move to the bones of the other body.
function join(head, body) {
  const bones = {}, made = new Map(), parts = []; body.traverse(o => { if (o.isBone) bones[o.name] = o; }); head.traverse(o => { if (o.isSkinnedMesh) parts.push(o); });
  for (const o of parts) {
    const s = o.skeleton; if (!made.has(s)) made.set(s, new THREE.Skeleton(s.bones.map(b => bones[b.name]), s.boneInverses));
    body.add(o); o.bind(made.get(s), o.bindMatrix);
  }
  return body;
}
export async function loadBaguette() { return HAS_DOM ? (await fetchFile('baguette')).clone() : null; }

// Fetch everyone quietly, one after the other, in the order they appear in the story, and then the rest of Théo's wardrobe.
export async function preloadPeople(ids) {
  if (!HAS_DOM || navigator.connection?.saveData) return;
  for (const id of ids) { try { await loadPerson(id); } catch { return; } }
  for (const l in LOOKS) { try { await fetchFile('owner-' + l); } catch { return; } }
}

// ---------- surfaces ----------
const NOISE = /* glsl */`
float mHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float mNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mHash(i), mHash(i + vec2(1, 0)), f.x), mix(mHash(i + vec2(0, 1)), mHash(i + vec2(1, 1)), f.x), f.y); }
// tilt the normal by the slope of a height, measured on screen
vec3 mBump(vec3 n, vec3 p, float h, float k, float face){
  vec3 dx = dFdx(p), dy = dFdy(p); vec3 a = cross(dy, n), b = cross(n, dx); float det = dot(dx, a) * face;
  vec3 g = sign(det) * (dFdx(h) * a + dFdy(h) * b); return normalize(abs(det) * n - k * g); }
`;

// Light that soaks in: red travels furthest, so shadows on skin end in a warm edge.
const SOAK = (r, g, b) => /* glsl */`
void RE_Direct_Soft(const in IncidentLight dl, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gcn, const in PhysicalMaterial m, inout ReflectedLight r){
  RE_Direct_Physical(dl, gp, gn, gv, gcn, m, r);
  float nl = dot(gn, dl.direction); vec3 w = vec3(${r}, ${g}, ${b});
  vec3 soft = max(vec3(0.), (nl + w) / ((1. + w) * (1. + w))) - max(0., nl) ;
  r.directDiffuse += max(soft, vec3(0.)) * dl.color * BRDF_Lambert(m.diffuseColor);
}
#undef RE_Direct
#define RE_Direct RE_Direct_Soft
`;

function patch(m, key, { pars = '', normal = '', light = '', end = '', rough = '' }) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + NOISE + pars)
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + light)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal)
      .replace('#include <opaque_fragment>', end + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'person-' + key;
}

const FACE = 'float(gl_FrontFacing) * 2. - 1.';
const SKIN = {
  light: SOAK('.42', '.16', '.09'),
  // pores and fine lines, only where the camera is close enough to see them
  normal: /* glsl */`{ vec2 q = vMapUv * PORES; float fw = max(length(dFdx(q)), length(dFdy(q))); float k = 1. - smoothstep(.25, .9, fw);
    if (k > 0.) { float h = mNoise(q) * .6 + mNoise(q * 2.3 + 7.) * .4; normal = mBump(normal, -vViewPosition, h, .00022 * k, faceDirection); } }`,
  rough: /* glsl */`{ float s = mNoise(vMapUv * 22.); float lum = dot(diffuseColor.rgb, vec3(.33)); roughnessFactor = .50 + .16 * s - .08 * lum; }`,
};
const CLOTH = {
  light: SOAK('.10', '.10', '.10'),
  normal: /* glsl */`{ vec2 q = vMapUv * THREADS; float fw = max(length(dFdx(q)), length(dFdy(q))); float k = 1. - smoothstep(.06, .22, fw);
    if (k > 0.) { float h = sin(q.x * 6.2832) * sin(q.y * 6.2832) * .5 + mNoise(q * .5) * .7; normal = mBump(normal, -vViewPosition, h, .00012 * k, faceDirection); } }`,
  rough: /* glsl */`roughnessFactor = clamp(roughnessFactor + .12 * (mNoise(vMapUv * 60.) - .5), 0., 1.);
    diffuseColor.rgb *= .93 + .14 * mNoise(vMapUv * 13.);`,
  // tiny fibres catch the light along the outline
  end: /* glsl */`{ float f = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.5); outgoingLight += f * .35 * (reflectedLight.indirectDiffuse + reflectedLight.directDiffuse); }`,
};
const HAIR = {
  // strands run along the picture's height: two soft bands of shine across them
  light: /* glsl */`
vec3 mStrand;
void RE_Direct_Hair(const in IncidentLight dl, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gcn, const in PhysicalMaterial m, inout ReflectedLight r){
  float nl = dot(gn, dl.direction); float d = saturate((nl + .35) / 1.35);
  r.directDiffuse += d * .72 * dl.color * BRDF_Lambert(m.diffuseColor);
  vec3 h = normalize(dl.direction + gv); float n = mNoise(vMapUv * vec2(260., 3.)) - .5;
  float a = dot(normalize(mStrand + gn * (.10 + n * .22)), h), b = dot(normalize(mStrand + gn * (-.12 + n * .22)), h);
  float s1 = pow(sqrt(max(0., 1. - a * a)), 130.), s2 = pow(sqrt(max(0., 1. - b * b)), 34.);
  r.directSpecular += saturate(nl * 2. + .3) * dl.color * (s1 * .045 + s2 * .32 * m.diffuseColor);
}
#undef RE_Direct
#define RE_Direct RE_Direct_Hair
`,
  normal: /* glsl */`{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv);
    vec3 t = py * ux.x - px * uy.x; mStrand = normalize(t - normal * dot(t, normal) + vec3(0., 1e-5, 0.)); }`,
};

function dress(scene) {
  scene.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material, n = o.name;
    o.castShadow = !/eye|teeth|lash|beard|glasses/.test(n); o.receiveShadow = true;
    o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, .1), 1.5);
    if (m.map) m.map.anisotropy = 4;
    if (speed.low) for (const k of ['normalMap', 'roughnessMap', 'metalnessMap']) if (m[k]?.image) m[k].image = shrink(m[k].image, 512);
    if (n === 'head' || n === 'skin') { m.defines = { ...m.defines, PORES: n === 'head' ? '420.' : '260.' }; patch(m, 'skin' + n, SKIN); }
    else if (/cloth|scarf|apron|cap|hat|bag/.test(n)) { m.defines = { ...m.defines, THREADS: n === 'cloth' ? '340.' : '90.' }; if (n !== 'bag') patch(m, 'cloth' + (n === 'cloth'), CLOTH); }
    else if (n === 'hair') {
      m.alphaTest = .5; m.side = THREE.DoubleSide; patch(m, 'hair', HAIR);
      // a second, see-through layer softens the cut edge of every lock
      const soft = m.clone(); soft.alphaTest = .02; soft.transparent = true; soft.depthWrite = false; patch(soft, 'hairsoft', HAIR);
      o.userData.soft = soft;
    } else if (/brow|lash/.test(n)) { m.transparent = true; m.alphaTest = .02; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; if (/lash/.test(n)) m.opacity = .8; }
    else if (n === 'eyes') { m.roughness = .06; m.color.setScalar(.92); }
    else if (n === 'glasses') { m.metalness = .4; m.roughness = .25; }
    else if (n === 'beard') m.side = THREE.DoubleSide;
  });
  const hair = scene.getObjectByName('hair');
  if (hair?.isSkinnedMesh && !matchMedia('(pointer: coarse)').matches) {   // phones keep the plain cut edge
    const s = hair.clone(); s.material = hair.userData.soft; s.name = 'hairSoft'; s.castShadow = false; s.renderOrder = 2; s.boundingSphere = hair.boundingSphere;
    hair.userData = {}; s.userData = {}; hair.parent.add(s);
  }
}
