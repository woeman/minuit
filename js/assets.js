// Real surfaces and scanned furniture: loads them, shares them, and says when they are ready.
// Without a browser (the checks in tools/) everything here quietly gives plain materials and no models.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { shrink } from './speed.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const HAS_DOM = typeof document !== 'undefined';
export const quality = { low: false };

// The surfaces in art/tex. m: metres covered by one tile; n and r: has a normal / roughness map;
// ns: strength of the normal map; grain: the pattern runs lengthwise, like wood.
const SURFACES = {
  parquet: { m: 1.92, n: 1, r: 1, ns: .8, turn: Math.PI / 4 },
  oak: { m: 1.3, n: 1, r: 1, ns: .5, grain: 1 },
  walnut: { m: 1.1, n: 1, r: 1, ns: .5, grain: 1 },
  linen: { m: .5, n: 1, r: 1, ns: 1 },
  velvet: { m: .6, n: 1, r: 1, ns: .8 },
  wool: { m: .5, n: 1, r: 1, ns: 1 },
  leather: { m: .6, n: 1, r: 1, ns: .8 },
  paint: { m: 1.6, n: 1, r: 1, ns: .45 },
  lacquer: { m: .7, n: 1, r: 1, ns: .35 },
  marble: { m: 1.4, r: 1 },
  tomette: { m: 1.04, n: 1, r: 1, ns: .9 },
  cabochon: { m: 1.2, n: 1, r: 1, ns: .7 },
  metro: { m: .9, n: 1, r: 1, ns: .8 },
  stone: { m: 1.5, n: 1, r: 1, ns: .8 },
  ashlar: { m: 2.56, n: 1, r: 1, ns: 1 },
  asphalt: { m: 3, n: 1, r: 1, ns: .8 },
  paving: { m: 2.4, n: 1, r: 1, ns: .8 },
  zinc: { m: 1.2, n: 1, r: 1, ns: .5 },
  bark: { m: .9, n: 1, r: 1, ns: 1 },
  rubber: { m: .4, n: 1, r: 1, ns: .7 },
};

const texs = new Map(), mats = new Map(), models = new Map();
let pending = [];
const track = p => { const q = p.catch(e => console.warn('Minuit: missing art', e?.message || e)); pending.push(q); return q; };

// Resolves once everything asked for so far has arrived.
export async function settle() { while (pending.length) { const p = pending; pending = []; await Promise.all(p); } }

const imgLoader = HAS_DOM ? new THREE.ImageLoader() : null;
// A shared, repeating picture from art/. Phones get smaller ones: 1024 across, 512 for shine. Bumps stay sharp, because a cat sees walls from close by.
export function picture(path, { srgb = true, repeat = null, turn = 0, wrap = true } = {}) {
  if (!HAS_DOM) return null;
  const key = [path, srgb, repeat, turn].join('|');
  if (texs.has(key)) return texs.get(key);
  const t = new THREE.Texture();
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(...[].concat(repeat, repeat).slice(0, 2));
  t.rotation = turn; t.anisotropy = quality.low ? 4 : 8;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.userData.keep = true;
  track(imgLoader.loadAsync(path).then(async img => {
    await img.decode?.();
    if (quality.low) img = shrink(img, /_r\./.test(path) ? 512 : 1024);
    t.image = img; t.needsUpdate = true;
  }));
  texs.set(key, t); return t;
}

const tag = ([kind, color, o]) => JSON.stringify([kind, color, Object.entries(o).map(([k, x]) => [k, x?.uuid ?? x])]);
// A material made from one of the surfaces above, tinted. The same request gives the same material.
// Geometry must carry UVs in metres (see metric below).
export function surface(name, color = '#ffffff', o = {}) {
  const { rough = 1, metal = 0, ns, scale = 1, physical, map, span, ...rest } = o;   // map: a picture of its own, laid once over span metres
  const key = tag([name, color, o]);
  if (mats.has(key)) return mats.get(key);
  const S = SURFACES[name], p = { color, metalness: metal, roughness: S?.r ? rough : rough === 1 ? .7 : rough, ...rest };
  if (S && HAS_DOM) {
    const q = { repeat: scale / S.m, turn: S.turn || 0 };
    p.map = map || picture(`art/tex/${name}_c.webp`, q);
    if (span) q.repeat = span.map(v => v * scale / S.m);
    if (S.n) { p.normalMap = picture(`art/tex/${name}_n.webp`, { ...q, srgb: false }); const k = ns ?? S.ns; p.normalScale = new THREE.Vector2(k, k); }
    if (S.r) p.roughnessMap = picture(`art/tex/${name}_r.webp`, { ...q, srgb: false });
  }
  const m = physical || p.sheen || p.clearcoat ? new THREE.MeshPhysicalMaterial(p) : new THREE.MeshStandardMaterial(p);
  m.userData = { shared: true, grain: !!S?.grain, metric: !!S };
  mats.set(key, m); return m;
}
// A plain shared material.
export function plain(color, o = {}) {
  const key = tag(['plain', color, o]);
  if (!mats.has(key)) { const M = o.clearcoat || o.sheen ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial; const m = new M({ color, roughness: .7, ...o }); m.userData.shared = true; mats.set(key, m); }
  return mats.get(key);
}

// Rewrites a shape's UVs so that one unit is one metre, looking straight at each face.
// Wood grain follows the longest side; offsets keep neighbours from showing the same knot.
export function metric(geo, { grain = false, ox = 0, oy = 0, oz = 0 } = {}) {
  const P = geo.attributes.position, N = geo.attributes.normal; if (!N) return geo;
  geo.computeBoundingBox(); const s = geo.boundingBox.getSize(new THREE.Vector3());
  const uv = new Float32Array(P.count * 2), soup = !geo.index;
  const n = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    if (soup) { if (i % 3 === 0) { n.fromBufferAttribute(N, i); for (let k = 1; k < 3; k++) n.add(t.fromBufferAttribute(N, i + k)); } }
    else n.fromBufferAttribute(N, i);
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    const x = P.getX(i) + ox, y = P.getY(i) + oy, z = P.getZ(i) + oz;
    let u, v, du, dv;
    if (ay >= ax && ay >= az) { u = x; v = -z; du = s.x; dv = s.z; }
    else if (ax >= az) { u = n.x > 0 ? -z : z; v = y; du = s.z; dv = s.y; }
    else { u = n.z > 0 ? x : -x; v = y; du = s.x; dv = s.y; }
    if (grain && dv > du) { const k = u; u = v; v = -k; }
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
}
// For turned shapes: scales existing 0..1 UVs to metres round and metres along.
export function metricRound(geo, round, along) {
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * round, uv.getY(i) * along); return geo;
}

// ---------- scanned models ----------
const gltf = HAS_DOM ? new GLTFLoader().setMeshoptDecoder(MeshoptDecoder) : null;
export function wantModels(names) {
  if (!HAS_DOM) return;
  for (const n of names) if (!models.has(n)) {
    models.set(n, null);
    track(gltf.loadAsync(`art/models/${n}${quality.low ? '-lite' : ''}.glb`).then(g => {
      g.scene.updateMatrixWorld(true);
      g.scene.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = true;
        for (const m of [o.material]) {
          m.userData.shared = true;
          if (m.transmission > 0) { m.transmission = 0; m.transparent = true; m.opacity = .3; m.depthWrite = false; }   // real see-through glass makes three.js draw the whole room twice
          for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (m[k]) { m[k].userData.keep = true; m[k].anisotropy = 4; }
        }
      });
      models.set(n, g.scene);
    }));
  }
}
// A copy of a scanned model, or null if it isn't there (the caller then builds a simple one).
// fit: [w, h, d] stretches it to exactly that size. swap(material) may return another material.
export function model(name, { fit = null, turn = 0, swap = null } = {}) {
  const src = models.get(name); if (!src) return null;
  const g = new THREE.Group(), c = src.clone(); c.rotation.y += turn * Math.PI / 180; g.add(c);
  if (swap) c.traverse(o => { if (o.isMesh) o.material = swap(o.material, o) || o.material; });
  if (fit) {
    g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(c), s = b.getSize(new THREE.Vector3()), w = new THREE.Group();
    c.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.remove(c); w.add(c);
    const k = fit.map((f, i) => f == null ? null : f / s.getComponent(i)), u = k.find(v => v != null) ?? 1;
    w.scale.set(k[0] ?? u, k[1] ?? u, k[2] ?? u); g.add(w);
  }
  return g;
}
