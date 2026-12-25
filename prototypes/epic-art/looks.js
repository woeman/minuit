// The four looks. Each takes a level of the real game, already open, and relights it. See README.md.
import * as THREE from 'three';
import { lin, nightSky, eachMat, spot, point } from './epic.js';
import { giU, wetness } from '../../js/look.js';
const V3 = THREE.Vector3, V4 = THREE.Vector4;

// Put back whatever an earlier try added, so a look can be applied again and again while it is tuned.
function fresh(G) { const s = G.level.scene; for (const o of s.userData.epic || []) { o.removeFromParent(); o.shadow?.map?.dispose(); } s.userData.epic = []; const add = s.add; const kept = new Set(s.children); return () => { s.userData.epic = s.children.filter(c => !kept.has(c)); }; }
const once = (o, k, v) => (o.userData[k] ??= v);
export function rim(G, shine, glow, gloss = 1, eyes = 1) { const U = G.cat.model.uniforms, k = G.cat; k.epic ??= { s: U.uShine.value.clone(), g: U.uGlow.value.clone(), i: U.uIris.value.clone() }; k.epic.i ??= U.uIris.value.clone(); U.uIris.value.copy(k.epic.i).multiplyScalar(eyes); U.uShine.value.copy(k.epic.s).multiplyScalar(shine); U.uGlow.value.copy(k.epic.g).multiplyScalar(glow); U.uGloss.value = gloss; }
export function fixBus(G, B, x, S) { G.level.bus.phase = 'x'; S.placeBus(B, x); B.visible = true; B.updateMatrixWorld(true); }

// ---------- 1. Midnight, just after rain ----------
export function midnight(G, post, o = {}) {
  const L = G.level, s = L.scene, done = fresh(G); s.fog = null;
  let sun; s.traverse(q => { if (q.isDirectionalLight) sun = q; if (q.userData.sky) q.visible = false; }); if (L.weather?.clouds) L.weather.clouds.visible = false;
  wetness.wDim.value.set(.0055, .0085, .017).multiplyScalar(o.dim ?? 1); wetness.wWet.value = 1; wetness.wRain.value = 0;
  if (G.look.hemi) G.look.hemi.userData.by = null;
  const mk = nightSky(s, { moon: o.moon || [-.8, .42, -.22], cloud: .62, low: '#1d2a4c', top: '#040817', glow: '#c87a45', gk: .10, size: .03, mk: 5, k: 1.3, ...o.sky });
  sun.color.set('#9db8ff'); sun.intensity = o.moonI ?? .32;
  // windows with somebody still up, shop lamps, the lanterns
  eachMat(s, m => {
    if (m.isShaderMaterial || !m.isMeshStandardMaterial) return; const e = m.userData.e0 ??= { i: m.emissiveIntensity, c: m.emissive.clone(), m: m.emissiveMap };
    if (m.map && Math.abs(m.roughness - .06) < 1e-3 && m.envMapIntensity > .4 && m.map.image?.width === 1024 && !e.m) { if (!m.emissiveMap) { m.emissiveMap = m.map; m.needsUpdate = true; } m.emissive.set('#ffc78a'); m.emissiveIntensity = o.win ?? 1.5; m.color.setScalar(.1); }
    else if (m.emissiveMap) m.emissiveIntensity = e.i * (o.shop ?? 1.1);
    else if (m.color.getHexString() === 'f4ead0' && m.transparent) { m.emissive.set('#ffb45e'); m.emissiveIntensity = 5; }
    else if (m.color.getHexString() === 'fff4dd') { m.emissive.set('#ffc27a'); m.emissiveIntensity = 60; }
  });
  post.halos = []; post.cones = [];
  const warm = '#ffa552';
  for (const [x, z, near] of o.lamps || [[-11, -3.7, 1], [1, -3.7, 1], [17, -3.7], [-10, -13.6], [12, -13.6]]) {
    point(s, [x, 3.6, z], warm, near ? 26 : 22, 26); if (near) { const l = spot(s, [x, 3.35, z], [x, 0, z + .01], warm, 46, 1.25, .9, 1024, 24); l.shadow.camera.near = .3; }
    post.halos.push({ at: [x, 3.6, z], c: lin(warm, o.halo ?? 5) });
  }
  // shops spill their light on the pavement
  for (const [x, c, k] of [[-14, '#5dffb0', 7], [5.5, '#ffb264', 16], [15.5, '#ffc98a', 8]]) { point(s, [x, 1.9, -.25], c, k, 12); post.halos.push({ at: [x, 2.0, -.3], c: lin(c, .1) }); }
  point(s, [-9.2, 3.2, -.4], '#22ff8a', 5, 9); post.halos.push({ at: [-9.4, 3.1, -.3], c: lin('#22ff8a', .25) });
  if (o.bus !== undefined) {
    const x = o.bus + 5.5, z = -5.55; for (const e of [-1, 1]) { const at = [x + .15, .62, z + e * .85], to = [x + 14, .0, z + e * 1.0]; const l = spot(s, at, to, '#fff0d2', 420, .42, .7, 1024, 60); l.shadow.camera.near = .4; post.cones.push({ at, to: [x + 14, .35, z + e * .9], cos: Math.cos(.36), c: lin('#ffedcf', o.beam ?? 26), fall: .035 }); post.halos.push({ at, c: lin('#fff0d2', .8) }); }
    for (const q of [-3.5, 0, 3.5]) point(s, [o.bus + q, 2.0, z], '#ffe2b0', 7, 9);
    post.halos.push({ at: [x + .1, 2.55, z], c: lin('#ff9a30', .3) });
    G.level.people.find(h => h.id === 'driver');
  }
  post.sun = sun; post.set({ sunCol: lin('#8fb0ff', .25), amb: lin('#22335e', .16), ambUp: lin('#16244a', .12), g: .5, dens: .035, fall: 3.2, base: .0035, patchy: .5, floorY: -.12, reach: 140,
    wet: 1, pool: .56, wetK: 1.5, ao: 1, aoR: .45, exposure: 1.5, bloom: .13, sat: 1.12, con: .3, vig: .5, shadows: lin('#ffffff').set(.86, .97, 1.16), lights: new V3(1.06, 1, .92), wb: new V3(1, 1, 1.02), ...o.post });
  rim(G, ...(o.rim || [5, 4, 1.4, 6])); done(); return mk;
}

// Daylight levels: keep the baked bounce, but tint and dim it, and let a low sun do the talking.
export function lowSun(G, post, o = {}) {
  const L = G.level, s = L.scene, done = fresh(G); s.fog = null; let sun; s.traverse(q => { if (q.isDirectionalLight) sun = q; if (q.userData.sky) q.visible = !o.sky; });
  if (s.userData.beams) s.userData.beams.visible = false;
  once(s, 'gi0', giU.giMax.value); giU.giMax.value = s.userData.gi0 * (o.gi ?? .4); if (G.look.hemi) G.look.hemi.userData.by = null;
  eachMat(s, m => { if (m.envMapIntensity === undefined) return; once(m, 'env0', m.envMapIntensity); m.envMapIntensity = m.userData.env0 * (o.env ?? .5); if (m.emissiveIntensity && m.emissive?.getHex()) { once(m, 'em0', m.emissiveIntensity); m.emissiveIntensity = m.userData.em0 * (o.glow ?? 1); } });
  if (o.sky) nightSky(s, o.sky);
  const at = new V3(...o.at), from = at.clone().add(new V3(...o.dir).normalize().multiplyScalar(o.far ?? 40)); sun.position.copy(from); sun.target.position.copy(at); sun.color.set(o.color || '#ffb765'); sun.intensity = o.sunI ?? 60;
  const S = o.span ?? 9, c = sun.shadow.camera; Object.assign(c, { left: -S, right: S, top: S, bottom: -S, near: .5, far: (o.far ?? 40) + (o.deep ?? 40) }); c.updateProjectionMatrix(); sun.shadow.needsUpdate = true; sun.updateMatrixWorld(true); sun.target.updateMatrixWorld(true); if (o.map && sun.shadow.mapSize.x !== o.map) { sun.shadow.mapSize.set(o.map, o.map); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  post.halos = o.halos || []; post.cones = []; post.sun = sun;
  post.set({ sunCol: lin(o.color || '#ffb765', o.beam ?? 6), amb: lin('#8a6a58', .1), ambUp: lin('#6a6a80', .1), g: .62, dens: .03, fall: 30, base: .0, patchy: .35, floorY: 0, reach: 90, wet: 0, ao: 1.1, aoR: .5, exposure: 1, bloom: .12, sat: 1.1, con: .28, vig: .5, shadows: new V3(.9, .96, 1.1), lights: new V3(1.05, 1, .93), wb: new V3(1, 1, 1), ...o.post });
  rim(G, ...(o.rim || [2, 4, 1.4])); done(); return sun;
}
