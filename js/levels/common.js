// Pieces shared by the levels: the sun, beams of light, signs and lamps. Buildings and street furniture are in ../town.js.
import * as THREE from 'three';
import { beamView } from '../look.js';
import { std } from '../materials.js';
export { facade, streetLamp, tree, kiosk, column, bench, planter, scooter, sky, marking, manhole, bollard, bin, bicycle, rack, ripples, eiffel } from '../town.js';
export { bus, shell, cabin, display } from '../vehicle.js';

// o.hour: the level's hour from night.js, which wins over the daylight settings
export function lights(scene, o = {}) {
  const H = o.hour; if (H?.dir) { const a = o.sunAt || [0, 0, 0], from = o.sunPos.map((v, i) => v - a[i]), k = Math.hypot(...from) / Math.hypot(...H.dir); o = { ...o, sun: H.color, sunI: H.power, sky: H.hemi, ground: H.ground, sunPos: H.dir.map((v, i) => a[i] + v * k) }; }
  const hemi = new THREE.HemisphereLight(o.sky || '#dfe8f0', o.ground || '#6b5240', o.hemi ?? .9);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(o.sun || '#ffe2b8', o.sunI ?? 2.6);
  sun.position.set(...(o.sunPos || [-4, 9, -8]));
  sun.target.position.set(...(o.sunAt || [3, 0, 3]));
  sun.castShadow = true;
  const S = o.shadowSize || 9;
  Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: .5, far: o.far || 40 });
  sun.shadow.mapSize.set(o.mapSize || 2048, o.mapSize || 2048);
  sun.shadow.bias = -.00025; sun.shadow.normalBias = .018; sun.shadow.radius = 2.4;
  scene.add(sun, sun.target);
  // moves the shadows along with Pépin, in whole shadow pixels so that their edges stay still
  const from = sun.position.clone().sub(sun.target.position), m = new THREE.Matrix4().lookAt(from, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), t = new THREE.Vector3(); m.extractBasis(a, b, c);
  const follow = (x, z) => { const p1 = 2 * S / sun.shadow.mapSize.x, px = p1 * Math.round(.8 / p1); /* long strides, because each one redraws the shadows of everything */ t.set(x, 0, z); const u = t.dot(a), v = t.dot(b); t.addScaledVector(a, Math.round(u / px) * px - u).addScaledVector(b, Math.round(v / px) * px - v); sun.target.position.copy(t); sun.position.copy(t).add(from); };
  return { hemi, sun, follow };
}

// A beam of sunlight from a window, with dust turning in it. at: the middle of the glass; dir: towards the sun.
export function shaft(scene, at, w, h, dir, len = 5, strength = .011, color = null) {
  const tint = { value: color ? new THREE.Color(color) : new THREE.Color().setRGB(1, .88, .7) };
  const d = new THREE.Vector3(...dir).normalize().negate(), g = new THREE.Group(); g.userData.dynamic = true; scene.add(g);
  const P = (x, y, t) => [at[0] + x * w / 2 + d.x * t, at[1] + y * h / 2 + d.y * t, at[2] + d.z * t];
  // a slanted box the light fills; the shader adds up the dust it lights along each line of sight
  const G = new THREE.BoxGeometry(2, 2, 1), p = G.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...P(p.getX(i), p.getY(i), (p.getZ(i) + .5) * len));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { ...beamView, tint, k: { value: strength * 17 }, t: { value: 0 }, at: { value: new THREE.Vector3(...at) }, d: { value: d }, hw: { value: new THREE.Vector3(w / 2, h / 2, len) } },
    vertexShader: 'varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: `varying vec3 w; uniform sampler2D depth; uniform vec2 res, nf; uniform float k, t; uniform vec3 at, d, hw, tint;
      vec3 loc( vec3 p ){ p -= at; float q = p.z / d.z; return vec3( ( p.x - d.x * q ) / hw.x, ( p.y - d.y * q ) / hw.y, q / hw.z * 2. - 1. ); }
      float n( vec3 p ){ return .5 + .25 * sin( p.x * 2.3 + t * .13 + 2. * sin( p.y * 1.9 + t * .05 ) ) + .25 * sin( p.z * 2.9 - t * .16 + p.y * 1.6 ); }
      void main(){ vec3 r = normalize( w - cameraPosition ), a = loc( cameraPosition ), b = loc( cameraPosition + r ) - a, i = 1. / ( b + vec3( 1e-6 ) ), x = ( vec3( -1. ) - a ) * i, y = ( vec3( 1. ) - a ) * i, lo = min( x, y ), hi = max( x, y );
        float t0 = max( max( lo.x, lo.y ), max( lo.z, 0. ) ), t1 = min( min( hi.x, hi.y ), hi.z ); if ( r.y < 0. ) t1 = min( t1, -cameraPosition.y / r.y ); 
        // stop at whatever stands in the beam
        float z = texture2D( depth, gl_FragCoord.xy / res ).x * 2. - 1., far = 2. * nf.x * nf.y / ( nf.y + nf.x - z * ( nf.y - nf.x ) ) / max( .05, dot( r, -vec3( viewMatrix[ 0 ].z, viewMatrix[ 1 ].z, viewMatrix[ 2 ].z ) ) );
        t1 = min( t1, far ); if ( t1 <= t0 ) discard;
        float s = 0., j = fract( 52.98 * fract( dot( gl_FragCoord.xy, vec2( .0671, .00584 ) ) ) );
        for ( int q = 0; q < 10; q ++ ) { float l = mix( t0, t1, ( float( q ) + j ) / 10. ); vec3 c = a + b * l; vec2 e = 1. - smoothstep( vec2( .72 ), vec2( 1. ), abs( c.xy ) ); s += e.x * e.y * exp( -1.1 * ( c.z + 1. ) ) * ( .4 + .6 * n( cameraPosition + r * l ) ); }
        float mu = dot( r, -d ), ph = .55 + 1.5 * pow( max( mu, 0. ), 5. ); gl_FragColor = vec4( tint * k * ph * s * .1 * ( t1 - t0 ), 1. ); }` });
  const beam = new THREE.Mesh(G, m); beam.frustumCulled = false;
  // drawn by look.js after the room, when it is known what stands in the way
  (scene.userData.beams || (scene.userData.beams = new THREE.Scene())).add(beam);
  const n = 70, q = new Float32Array(n * 3), s = new Float32Array(n * 4); for (let i = 0; i < n; i++) { q.set(P(Math.random() * 1.8 - .9, Math.random() * 1.8 - .9, Math.random() ** 1.3 * len * .85), i * 3); s.set([Math.random(), Math.random(), Math.random(), .5 + Math.random()], i * 4); }
  const D = new THREE.BufferGeometry(); D.setAttribute('position', new THREE.BufferAttribute(q, 3)); D.setAttribute('seed', new THREE.BufferAttribute(s, 4));
  const dm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: m.uniforms.t, h: { value: 700 }, tint },
    vertexShader: 'attribute vec4 seed; uniform float t, h; varying float a; void main(){ vec3 p = position + vec3( sin( t * .17 * seed.w + seed.x * 6.3 ), sin( t * .13 * seed.w + seed.y * 6.3 ), cos( t * .15 + seed.z * 6.3 ) ) * .14; vec4 v = modelViewMatrix * vec4( p, 1. ); a = pow( .5 + .5 * sin( t * ( .6 + seed.y ) + seed.x * 40. ), 4. ) * smoothstep( .15, .5, -v.z ); gl_Position = projectionMatrix * v; gl_PointSize = clamp( .0022 * seed.w * h / -v.z, 1., 5. ); }',
    fragmentShader: 'varying float a; uniform vec3 tint; void main(){ float d = length( gl_PointCoord - .5 ); gl_FragColor = vec4( tint * a * 2.4 * smoothstep( .5, .1, d ), 1. ); }' });
  const pts = new THREE.Points(D, dm); pts.frustumCulled = false; g.add(pts);
  return { g, tick(time) { m.uniforms.t.value = time; } };
}

export function sign(text, o = {}) {
  const w = o.w || 2, h = o.h || .4;
  let map = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w);
    const g = c.getContext('2d');
    g.fillStyle = o.bg || '#1f3a2f'; g.fillRect(0, 0, c.width, c.height);
    if (o.border !== false) { g.strokeStyle = o.fg || '#e8d9a8'; g.lineWidth = c.height * .05; g.strokeRect(c.height * .08, c.height * .08, c.width - c.height * .16, c.height - c.height * .16); }
    g.fillStyle = o.fg || '#e8d9a8'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `${o.weight || 600} ${Math.round(c.height * (o.size || .5))}px ${o.font || '"Cormorant Garamond", Georgia, serif'}`;
    g.fillText(text, c.width / 2, c.height * .53);
    map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std(o.bg || '#1f3a2f', { map, roughness: .6, envMapIntensity: .5, emissive: o.glow ? '#ffffff' : '#000000', emissiveMap: o.glow ? map : null, emissiveIntensity: o.glow || 0 }));
  if (map) m.material.color.set('#ffffff');
  return m;
}
