// How Minuit is lit and photographed.
//  - Bounced light: each level has a small 3D picture of its indirect light (art/light/*.bin, made by tools/light).
//    Every surface and character reads it at its own position, so daylight falls off into rooms and corners darken.
//  - Reflections: a few cube pictures per level, taken when it loads, one per room.
//  - Contact shadows: Pépin and the people darken what they stand on or lean against.
//  - The camera: soft bloom, film response, a little vignette and grain.
import * as THREE from 'three';
import { Bucket, kin, tint } from './shapes.js';
import { keepStillShadows, lightShadowLookups } from './shadows.js';
import { trim } from './speed.js';
import { WET, WET_PARS } from './life/wet.js';
import { Mist, Mirror } from './mist.js';
import { speed } from './speed.js';
import { Live, liveU, lights, LIVE_PARS, LIVE_LIGHT } from './live.js';

const V3 = THREE.Vector3;
export const beamView = { depth: { value: null }, res: { value: new THREE.Vector2(1, 1) }, nf: { value: new THREE.Vector2(.1, 100) } }; // for the sunbeams in levels/common.js

// ---------- shader pieces ----------
const PARS = /* glsl */`
#ifdef MINUIT
  uniform sampler3D giA, giB; uniform vec3 giMin, giSize; uniform float giMax, giOff;
  #ifdef MINUIT_WET
    uniform vec3 wDim;
  #endif
  uniform vec3 lvFlash, lvDim;   // lightning, and lamps that go out: see live.js
  uniform vec4 giOcc[ 10 ]; uniform vec3 pbPos, pbMin, pbMax; uniform float pbE;
  vec3 mWorldPos() { return cameraPosition - ( vec4( vViewPosition, 0. ) * viewMatrix ).xyz; }
  vec3 mIrradiance( vec3 p, vec3 n, vec3 gn ) {
    vec3 q = ( p + gn * giOff - giMin ) / giSize;
    vec3 a = texture( giA, q ).rgb, d = texture( giB, q ).xyz * 2. - 1.;
    float r = clamp( length( d ), .001, .96 ), k = ( 1. - r ) / ( 1. + r ), e = 1. + 2. * r;
    float c = .5 + .5 * dot( n, d ) / r;
    vec3 E = a * a * giMax * ( k + ( 1. - k ) * ( e + 1. ) * pow( max( c, 0. ), e ) );
    #ifndef MINUIT_MOVER
      float o = 1.;
      for ( int i = 0; i < 10; i ++ ) {
        float s = giOcc[ i ].w; if ( s <= 0. ) break; // the rest are empty
        vec3 v = giOcc[ i ].xyz - p; float l = dot( v, v );
        if ( l < 4. ) { l = max( l, s * s ); o *= 1. - .92 * max( 0., dot( gn, v ) / sqrt( l ) ) * s * s / l; }
      }
      E *= o;
    #endif
    #ifdef MINUIT_WET
      E *= wDim;   // clouds
    #endif
    E *= lvDim; if ( lvFlash.x > 0. ) E += lvFlash * ( abs( n.y ) <= 1.1 ? .55 + .45 * n.y : .5 );   // a few shapes have a broken normal or two
    return E;
  }
#endif
` + LIVE_PARS;
const C = THREE.ShaderChunk;
C.emissivemap_fragment += '\n#if defined( MINUIT_DIMS ) && defined( MINUIT )\n  totalEmissiveRadiance *= lvDim * lvDim;   // lamps that go out: see live.js\n#endif\n';
C.lights_fragment_begin = C.lights_fragment_begin.replace('#if defined( RE_IndirectSpecular )', LIVE_LIGHT + /* glsl */`
#if defined( RE_IndirectDiffuse ) && defined( MINUIT )
  vec3 mP = mWorldPos();
  vec3 mE = mIrradiance( mP, inverseTransformDirection( geometryNormal, viewMatrix ), inverseTransformDirection( nonPerturbedNormal, viewMatrix ) );
  irradiance = mE; // in place of the sky light, which is only there for Pépin's fur
#endif
#if defined( RE_IndirectSpecular )`);
C.lights_fragment_maps = C.lights_fragment_maps
  .replace('iblIrradiance += getIBLIrradiance( geometryNormal );', `#ifndef MINUIT
    iblIrradiance += getIBLIrradiance( geometryNormal );
  #endif`)
  .replace('#ifdef USE_CLEARCOAT', /* glsl */`#ifdef MINUIT
    // reflections fade where little light reaches
    float mS = mix( 1., min( dot( mE, vec3( .33 ) ) / pbE, 1.25 ), .3 + .7 * smoothstep( .05, .6, material.roughness ) );
    radiance *= mS;
  #endif
  #ifdef USE_CLEARCOAT`);
C.envmap_physical_pars_fragment = PARS + C.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );', /* glsl */`
      #ifdef MINUIT
        if ( pbMax.x > pbMin.x ) { // bend the reflection to the room's walls
          vec3 wp = mWorldPos(), inv = 1. / ( reflectVec + vec3( 1e-5 ) );
          vec3 t = max( ( pbMax - wp ) * inv, ( pbMin - wp ) * inv ); float k = min( min( t.x, t.y ), t.z );
          if ( k > 0. ) reflectVec = normalize( wp + reflectVec * k - pbPos );
        }
      #endif
      vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );`);

// Film: AgX, which lets bright windows roll off gently, with some colour and contrast put back.
C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', /* glsl */`
  vec3 CustomToneMapping( vec3 color ) { color = AgXToneMapping( color * vec3( .94, 1., 1.13 ) ); /* a camera balances its whites */ color = max( mix( vec3( dot( color, vec3( .2126, .7152, .0722 ) ) ), color, 1.22 ), 0. ); color = pow( color, vec3( 1.13 ) ) * 1.07;
    /* cool shadows, warm lights */ color *= mix( vec3( .93, .985, 1.10 ), vec3( 1.045, 1., .94 ), smoothstep( 0., .6, dot( color, vec3( .2126, .7152, .0722 ) ) ) ); return min( color, 1. ); }`);

// Rain (see life/weather.js): how wet the ground is, and a picture from above that says what is under cover.
export const wetness = { wWet: { value: 0 }, wRain: { value: 0 }, wTime: { value: 0 }, wDim: { value: new V3(1, 1, 1) }, wTop: { value: null }, wArea: { value: new THREE.Vector4(0, 0, 1, 1) }, wSpan: { value: new THREE.Vector2(26, 28) } };
C.lights_fragment_maps = C.lights_fragment_maps.replace('radiance *= mS;', `radiance *= mS;
    #ifdef MINUIT_WET
      radiance *= wDim;
      #ifndef MINUIT_MOVER
        if ( wShine > .01 ) radiance = wReflect( radiance, mP, inverseTransformDirection( normal, viewMatrix ), material.roughness );
      #endif
    #endif`);
C.envmap_physical_pars_fragment += WET_PARS;
C.lights_physical_fragment = WET + C.lights_physical_fragment;

// What wet ground reflects (life/wet.js): the picture from below, or failing that the nearest lamps.
const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
const wetU = { nMirror: { value: blank }, nMirrorM: { value: new THREE.Matrix4() }, nMirrorOn: { value: 0 }, nLamp: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, nLampC: { value: Array.from({ length: 8 }, () => new V3()) } };

export const giU = {
  giA: { value: null }, giB: { value: null }, giMin: { value: new V3() }, giSize: { value: new V3(1, 1, 1) },
  giMax: { value: 1 }, giOff: { value: .1 }, giOcc: { value: Array.from({ length: 10 }, () => new THREE.Vector4()) },
};

// Lets a material take part in the level's light. Safe to call twice.
function join(mat, probe, mover) {
  const u = mat.userData.look || (mat.userData.look = { pbPos: { value: new V3() }, pbMin: { value: new V3() }, pbMax: { value: new V3() }, pbE: { value: 1 } });
  if (probe) { u.pbPos.value.copy(probe.pos); u.pbMin.value.copy(probe.min); u.pbMax.value.copy(probe.max); u.pbE.value = probe.e; mat.envMap = probe.map; }
  if (mat.userData.joined) return;
  mat.userData.joined = true;
  const before = mat.onBeforeCompile;
  mat.defines = { ...mat.defines, MINUIT: '' }; if (mover) mat.defines.MINUIT_MOVER = ''; if (join.wet) mat.defines.MINUIT_WET = ''; mat.defines.MINUIT_LIVE = lights(); if (mat.userData.dims) mat.defines.MINUIT_DIMS = '';
  mat.onBeforeCompile = (s, r) => { before.call(mat, s, r); Object.assign(s.uniforms, giU, u, wetness, liveU); if (mat.defines.MINUIT_WET === '') Object.assign(s.uniforms, wetU); };
  mat.shadowSide = THREE.DoubleSide; // no slits of sun where walls meet
  mat.needsUpdate = true;
}

// ---------- joining still shapes together, so a room costs a handful of draw calls ----------
const still = o => { for (let p = o; p; p = p.parent) if (p.userData.dynamic || !p.visible) return false; return true; };
export class Look {
  constructor(renderer, low) {
    this.r = renderer; this.low = low; this.pmrem = new THREE.PMREMGenerator(renderer); this.gi = new Map(); this.made = [];
    this.post = low ? null : new Post(renderer); this.live = new Live(renderer, low);
    if (low) lightShadowLookups(); keepStillShadows(renderer);
  }

  async light(id) { // the level's bounced light, from its file
    if (this.gi.has(id)) return this.gi.get(id);
    try {
      const res = await fetch(`art/light/${id}.bin`); if (!res.ok) throw new Error(`no light for ${id}`);
      const b = new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
      const n = new DataView(b.buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n)));
      const [w, ht, d] = h.dim, size = w * ht * d * 4, tex = o => {
        const t = new THREE.Data3DTexture(b.slice(4 + n + o, 4 + n + o + size), w, ht, d);
        t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
      };
      this.gi.set(id, { ...h, A: tex(0), B: tex(size) });
    } catch (e) { console.warn('Minuit:', e.message); this.gi.set(id, null); }
    return this.gi.get(id);
  }

  // average bounced light at a point, for exposing reflections
  energy(gi, p) {
    const f = (v, i) => Math.max(0, Math.min(gi.dim[i] - 1, Math.floor((v - gi.min[i]) / gi.cell))), k = (f(p.x, 0) + gi.dim[0] * (f(p.y, 1) + gi.dim[1] * f(p.z, 2))) * 4, a = gi.A.image.data;
    return Math.max(.02, (a[k] ** 2 + a[k + 1] ** 2 + a[k + 2] ** 2) / 3 / 65025 * gi.max);
  }

  // bounced light at a point from above (up = 1) or below (up = -1), the same sum as in the shader
  sample(gi, p, up, out) {
    const [w, h, d] = gi.dim, a = gi.A.image.data, b = gi.B.image.data, m = [p.x, p.y, p.z].map((v, i) => Math.max(0, Math.min(gi.dim[i] - 1.001, (v - gi.min[i]) / gi.cell - .5)));
    const i = m.map(Math.floor), f = m.map((v, k) => v - i[k]), c = [0, 0, 0]; let dy = 0, dl = 0, dx = 0, dz = 0;
    for (let k = 0; k < 8; k++) { const t = [k & 1, k >> 1 & 1, k >> 2], q = t.reduce((s, v, j) => s * (v ? f[j] : 1 - f[j]), 1), o = (i[0] + t[0] + w * (i[1] + t[1] + h * (i[2] + t[2]))) * 4; for (let j = 0; j < 3; j++) c[j] += q * a[o + j] / 255; dx += q * (b[o] / 127.5 - 1); dy += q * (b[o + 1] / 127.5 - 1); dz += q * (b[o + 2] / 127.5 - 1); }
    dl = Math.min(.96, Math.max(.001, Math.hypot(dx, dy, dz))); const k = (1 - dl) / (1 + dl), e = 1 + 2 * dl, s = (k + (1 - k) * (e + 1) * Math.pow(Math.max(0, .5 + .5 * up * dy / dl), e));
    const D = wetness.wDim.value, O = liveU.lvDim.value, F = liveU.lvFlash.value, f1 = .55 + .45 * up; return out.setRGB(c[0] ** 2 * gi.max * s * D.x * O.x + F.x * f1, c[1] ** 2 * gi.max * s * D.y * O.y + F.y * f1, c[2] ** 2 * gi.max * s * D.z * O.z + F.z * f1, THREE.LinearSRGBColorSpace);
  }

  // Called once when a level has been built and its art has arrived.
  dress(level, gi) {
    const { scene } = level, L = level.light || {}; this.live.clear();
    for (const o of this.made) o.dispose(); this.made = []; join.wet = !!level.weather;
    scene.traverse(o => o.userData.paint?.(this.r));   // the night sky's clouds
    if (gi && level.hour?.fill) gi = { ...gi, max: gi.max * level.hour.fill };
    scene.updateMatrixWorld(true);
    const probes = (L.probes || [{ pos: [0, 1.5, 0] }]).map(p => ({ pos: new V3(...p.pos), min: new V3(...(p.min || [0, 0, 0])), max: new V3(...(p.max || [0, 0, 0])), e: 1, map: null }));
    const nearest = c => probes.reduce((a, p) => {
      const inside = p.max.x > p.min.x && c.x > p.min.x - .2 && c.x < p.max.x + .2 && c.z > p.min.z - .2 && c.z < p.max.z + .2;
      const d = inside ? p.pos.distanceTo(c) * .001 : p.pos.distanceTo(c); return d < a.d ? { d, p } : a;
    }, { d: 1e9, p: probes[0] }).p;

    // join still meshes that share a material, room by room
    const people = level.humans?.concat((level.people || []).filter(h => !level.humans.includes(h))) || level.people || [];
    for (const h of people) h.root.userData.dynamic = h.root.userData.mover = true;
    this.people = people; this.probes = probes; this.nearest = nearest;
    const buckets = new Map(), gone = [], box = new THREE.Box3(), c = new V3();
    scene.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isReflector || !o.geometry.attributes.normal || !still(o) || o.userData.keep) return;
      const ms = [].concat(o.material); if (ms.some(m => m.transparent || m.isShaderMaterial || m.isMeshBasicMaterial)) return;
      box.setFromObject(o).getCenter(c); const pi = probes.indexOf(nearest(c));
      const groups = Array.isArray(o.material) ? o.geometry.groups : [{ start: 0, count: Infinity, materialIndex: 0 }];
      for (const g of groups) {
        const m = ms[g.materialIndex], key = [kin(m) || m.uuid, pi, o.castShadow, o.receiveShadow].join();
        if (!buckets.has(key)) buckets.set(key, { b: new Bucket(), m, pi, o, tints: [] });
        const q = buckets.get(key), from = q.b.c; q.b.add(o.geometry, o.matrixWorld, g.start, g.count); q.tints.push([m, q.b.c - from]);
      }
      gone.push(o);
    });
    for (const o of gone) { o.updateMatrixWorld(); o.matrixAutoUpdate = false; o.userData.wasAt = o.matrixWorld.clone(); if (o.children.length) o.visible = true, o.geometry.dispose(), o.isMesh = false; else o.removeFromParent(); }
    // things the camera must not pass through are still tested where they stood
    for (const o of level.blockers || []) if (o.userData.wasAt) { o.isMesh = true; o.matrixWorldAutoUpdate = false; o.matrixWorld.copy(o.userData.wasAt); }
    const variants = new Map();
    const forProbe = (m, pi) => { const k = m.uuid + pi; if (!variants.has(k)) { const first = ![...variants.keys()].some(q => q.startsWith(m.uuid)); const v = first && !m.userData.shared ? m : m.clone(); if (v !== m) { v.userData = { ...m.userData, look: undefined, joined: false }; v.defines = { ...m.defines }; delete v.defines.MINUIT; v.onBeforeCompile = m.userData.raw || m.onBeforeCompile; this.made.push(v); } variants.set(k, v); } return variants.get(k); };
    const world = new THREE.Group(); world.name = 'joined'; scene.add(world); scene.userData.still = world;   // see shadows.js
    const users = [];  // [material, probe index]
    for (const q of buckets.values()) {
      const { b, pi, o } = q, g = b.geometry(); let m = q.m;
      if (kin(m)) m = tint(g, m, q.tints);         // even when there is only one tint, so that they share shaders
      const v = forProbe(m, pi), mesh = new THREE.Mesh(g, v);
      mesh.castShadow = o.castShadow; mesh.receiveShadow = o.receiveShadow; mesh.matrixAutoUpdate = false; world.add(mesh); users.push([v, pi]);
    }
    scene.traverse(o => {
      if (!o.isMesh || o.parent === world || !o.material) return;
      let mover = false; for (let p = o; p; p = p.parent) { if (p.userData.mover) mover = true; if (p.userData.fur) return; }
      box.setFromObject(o).getCenter(c); const pi = probes.indexOf(nearest(c));
      const fix = m => { if (!m.isMeshStandardMaterial) return m; const v = mover ? m : forProbe(m, pi); users.push([v, pi, mover]); return v; };
      o.material = Array.isArray(o.material) ? o.material.map(fix) : fix(o.material);
    });

    if (gi) {
      let hemi = null; Object.assign(giU.giA, { value: gi.A }); giU.giB.value = gi.B; giU.giMax.value = gi.max; giU.giOff.value = gi.cell * .75;
      giU.giMin.value.set(...gi.min); giU.giSize.value.set(gi.dim[0] * gi.cell, gi.dim[1] * gi.cell, gi.dim[2] * gi.cell);
      scene.traverse(o => { if (o.isHemisphereLight) hemi = o; });
      this.hemi = hemi; for (const p of probes) p.e = this.energy(gi, p.pos);
    }
    const apply = () => { for (const [m, pi, mover] of users) { if (gi) join(m, probes[pi], mover); else { m.envMap = probes[pi].map; m.envMapIntensity = .4; } } };
    // take the pictures the reflections are made from, each from the middle of its room
    apply();
    const cat = level.hideFromProbes || []; for (const o of cat) o.visible = false;
    const rt = new THREE.WebGLCubeRenderTarget(this.low ? 64 : 128, { type: THREE.HalfFloatType, generateMipmaps: false }), cc = new THREE.CubeCamera(.05, 300, rt); this.made.push(rt);
    const tm = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping;
    scene.add(cc);
    for (const p of probes) { cc.position.copy(p.pos); cc.updateMatrixWorld(true); cc.update(this.r, scene); const t = this.pmrem.fromCubemap(rt.texture); this.made.push(t); p.next = t.texture; this.r.shadowMap.needsUpdate = false; }
    cc.removeFromParent(); this.r.toneMapping = tm;
    for (const o of cat) o.visible = true;
    for (const p of probes) p.map = p.next; apply();
    for (const [m] of users) m.needsUpdate = true;
    this.base = L.exposure ?? 1; this.exp = null; this.dark = (L.adapt ?? .36) + (this.brighter || 0); this.level = level; this.g = gi; this.r.toneMappingExposure = this.base; this.live.use(level);
  }

  // Every frame: where Pépin and the people are, for their contact shadows.
  frame(level, player, cam) {
    const o = giU.giOcc.value; let k = 0; const put = (x, y, z, r) => { if (k < 10) o[k++].set(x, y, z, r); };
    const P = player.pos, s = Math.sin(player.yaw), c = Math.cos(player.yaw), low = player.sneaking || player.cat.poseName === 'loaf' || player.cat.poseName === 'curl' ? .07 : .13;
    if (player.cat.root.visible) { put(P.x + s * .1, P.y + low, P.z + c * .1, .075); put(P.x - s * .1, P.y + low, P.z - c * .1, .08); }
    const near = (level.people || level.humans || []).filter(h => h.root.visible).map(h => [h.root.position.distanceToSquared(cam.position), h]).sort((a, b) => a[0] - b[0]).slice(0, 4);
    for (const [, h] of near) { const q = h.root.position; put(q.x, q.y + .14, q.z, .13); put(q.x, q.y + .95 - (h.crouch || 0) * .4, q.z, .24); }
    while (k < 10) o[k++].w = 0;
    level.carryHalos?.(); this.live.frame(level, player, cam);
    if (level.weather && level.halos) { // the lamps he is likeliest to see in a puddle
      const D = this.fwd || (this.fwd = new V3()); cam.getWorldDirection(D); const q = level.halos.map(h => { const x = h.at[0] - cam.position.x, z = h.at[2] - cam.position.z; return [Math.hypot(x, z) - (x * D.x + z * D.z) * .8, h]; }).sort((a, b) => a[0] - b[0]);
      for (let i = 0; i < 8; i++) { const h = q[i]?.[1]; wetU.nLamp.value[i].set(...(h?.at || [0, 0, 0]), h?.k || 0); if (h) wetU.nLampC.value[i].set(...h.color).multiplyScalar(9); }
    }
    trim(this.people || [], cam.position);
    // people arrive a moment after their level; they join its light when they do
    for (const h of this.people || []) if (this.g && h.model && h.litBy !== level) { h.litBy = level; const p = this.nearest(h.root.position); h.root.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial) join(m, p, true); }); }
    // Pépin's fur takes the same bounced light through the sky light
    if (this.g && this.hemi) { const q = this.at || (this.at = new V3()), u = this.cu || (this.cu = [new THREE.Color(), new THREE.Color()]); q.copy(P); q.y += .2; const first = this.hemi.userData.by !== level, k = first ? 1 : .12; this.hemi.userData.by = level; this.hemi.intensity = 1; this.hemi.color.lerp(this.sample(this.g, q, 1, u[0]), k); this.hemi.groundColor.lerp(this.sample(this.g, q, -1, u[1]), k); }
    // the eye gets used to dark and bright rooms, part of the way
    if (this.g) { const now = performance.now() / 1000, e = (this.energy(this.g, cam.position) + this.energy(this.g, P)) / 2, want = this.base * Math.min(2.6, Math.max(.45, Math.pow(1.6 / e, this.dark))), dt = Math.min(.1, now - (this.was || 0)); this.was = now; this.exp = this.exp == null ? want : this.exp + (want - this.exp) * (1 - Math.exp(-dt * 1.6)); this.r.toneMappingExposure = this.exp; }
  }

  render(scene, cam) {
    this.live.shadows(scene);
    if (!this.post) return this.r.render(scene, cam);
    const l = this.level, rich = speed.step <= 1 && l?.scene === scene && l.hour;     // the mist and the wet mirror are for computers that keep up
    const fur = l?.hideFromProbes || [];
    if (rich && l.weather?.wet > .15) this.mirror = (this.mirror || new Mirror(this.r)).draw(scene, cam, this.post, wetU, blank, l, fur); else wetU.nMirrorOn.value = 0;
    this.post.render(scene, cam, rich && l.hour.mist ? l : null);
  }

  // A still picture, as a data URL.
  photo(scene, cam, w, h) {
    const r = this.r, size = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio();
    r.setPixelRatio(1); r.setSize(w, h, false); this.post?.size(w, h); this.render(scene, cam);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(r.domElement, 0, 0, w, h);
    r.setPixelRatio(pr); r.setSize(size.x, size.y); this.resize();
    return c.toDataURL('image/jpeg', .9);
  }
  resize() { if (this.post) { const s = this.r.getDrawingBufferSize(new THREE.Vector2()); this.post.size(s.x, s.y); } }
}

// ---------- the camera's film ----------
class Post {
  constructor(r) {
    this.r = r; const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.main = new THREE.WebGLRenderTarget(4, 4, { ...o, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); this.beams = new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false });
    this.steps = [0, 1, 2, 3, 4].map(() => new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false }));
    const vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4( position.xy, 0., 1. ); }';
    const mk = (fs, uniforms, x = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, ...x });
    this.down = mk(`varying vec2 u; uniform sampler2D t; uniform vec2 p; uniform float first; void main(){ vec3 c = vec3(0.);
      for ( int x = -1; x <= 1; x ++ ) for ( int y = -1; y <= 1; y ++ ) { vec3 s = min( texture2D( t, u + vec2( x, y ) * p * 1.3 ).rgb, vec3( 60. ) ); float w = ( 2. - abs( float( x ) ) ) * ( 2. - abs( float( y ) ) ) / 16.;
        if ( first > .5 ) s /= 1. + dot( s, vec3( .02 ) ); c += s * w; } gl_FragColor = vec4( c, 1. ); }`, { t: { value: null }, p: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.up = mk(`varying vec2 u; uniform sampler2D t; uniform vec2 p; void main(){ vec3 c = vec3(0.);
      for ( int x = -1; x <= 1; x ++ ) for ( int y = -1; y <= 1; y ++ ) c += texture2D( t, u + vec2( x, y ) * p ).rgb * ( 2. - abs( float( x ) ) ) * ( 2. - abs( float( y ) ) ) / 16.; gl_FragColor = vec4( c * .9, 1. ); }`,
      { t: { value: null }, p: { value: new THREE.Vector2() } }, { blending: THREE.AdditiveBlending, transparent: true });
    this.out = mk(`varying vec2 u; uniform sampler2D t, b, f; uniform float time, bloom; uniform vec2 res;
      float h( vec2 p ){ vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
      void main(){ vec3 c = mix( texture2D( t, u ).rgb, texture2D( b, u ).rgb * .3, bloom ) + texture2D( f, u ).rgb; vec2 v = u - .5; v.x *= min( res.x / res.y, 1.6 ); c *= 1. - .42 * smoothstep( .3, 1.05, length( v ) );
      gl_FragColor = vec4( c, 1. );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb += ( h( gl_FragCoord.xy + fract( time ) * 91. ) - .5 ) * .022; }`,
      { t: { value: null }, b: { value: null }, f: { value: this.beams.texture }, time: { value: 0 }, bloom: { value: .07 }, res: { value: new THREE.Vector2(1, 1) } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.w = 0;
  }
  size(w, h) { this.w = w; this.h = h; this.mist?.size(w, h); this.main.setSize(w, h); this.beams.setSize(w >> 1, h >> 1); this.out.uniforms.res.value.set(w, h); this.steps.forEach((s, i) => s.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); }
  draw(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.quad, this.cam); }
  render(scene, cam, level = null) {   // level: when it is given, its mist is drawn too
    const r = this.r; if (!this.w) { const s = r.getDrawingBufferSize(new THREE.Vector2()); this.size(s.x, s.y); }
    const painted = level ? [level.haloes, scene.userData.cones].filter(Boolean) : []; for (const o of painted) o.visible = false;   // the mist draws these properly
    r.setRenderTarget(this.main); r.render(scene, cam); for (const o of painted) o.visible = true;
    const calls = r.info.render.calls, tris = r.info.render.triangles, auto = r.autoClear;
    beamView.depth.value = this.main.depthTexture; beamView.res.value.set(this.w >> 1, this.h >> 1); beamView.nf.value.set(cam.near, cam.far);
    const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(); r.setClearColor(0, 1); r.setRenderTarget(this.beams); r.clear(); if (scene.userData.beams && !level) r.render(scene.userData.beams, cam); r.setClearColor(cc, ca);
    let src = this.main;
    if (level) { if (!this.mist) { this.mist = new Mist(this); this.mist.size(this.w, this.h); } src = this.mist.draw(level, cam); }
    const sharp = src.texture;
    this.steps.forEach((s, i) => { this.down.uniforms.t.value = src.texture; this.down.uniforms.p.value.set(1 / src.width, 1 / src.height); this.down.uniforms.first.value = i ? 0 : 1; this.draw(this.down, s); src = s; });
    r.autoClear = false;
    for (let i = this.steps.length - 1; i > 0; i--) { const s = this.steps[i]; this.up.uniforms.t.value = s.texture; this.up.uniforms.p.value.set(1 / s.width, 1 / s.height); this.draw(this.up, this.steps[i - 1]); }
    r.autoClear = auto;
    this.out.uniforms.t.value = sharp; this.out.uniforms.b.value = this.steps[0].texture; this.out.uniforms.time.value = performance.now() % 1000 / 1000; this.draw(this.out, null);
    r.info.render.calls = calls; r.info.render.triangles = tris;
  }
}
