// What moves in the light of each level: headlights, neon, fires, lamps that go out. The lights themselves are in live.js.
// Each function is given its level when that is built, and hands back something to call every frame.
import * as THREE from 'three';
import { lamp, neon, calm, flame, liveU, Fireworks, Lightning, Sparks } from './live.js';
import { plain } from './assets.js';
import { cyl } from './shapes.js';

const V3 = THREE.Vector3, mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const add = (level, o) => { const l = lamp(o); (level.live || (level.live = [])).push(l); return l; };

// A pair of headlamps on the front of something: `z` is how far forward its front is, `w` half the space between them. x: true if it faces +x. The answer switches them.
function headlamps(level, on, z, w, { x, y = .78, ...o } = {}) {
  const two = [-1, 1].map(s => add(level, { on, pos: x ? [z + .1, y, s * w] : [s * w, y, z + .1], dir: x ? [1, -.06, s * .03] : [s * .03, -.06, 1], color: [1, .86, .62], power: 46, range: 34, angle: 25, soft: .75, shadow: true, beam: .16, near: .35, first: s < 0 ? 6 : 5, ...o }));
  return (yes, k = 1) => { for (const l of two) { l.lit = yes; l.power = (o.power || 46) * k; } };
}

// The chemist's cross: rows of little green lamps that chase each other. at: its middle; it shows both ways along the street.
function cross(level, at, size = .62) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: `varying vec2 u; uniform float t; void main(){ vec2 p = u * 2. - 1., q = abs( p ), g = fract( u * 21. ) - .5; if ( min( q.x, q.y ) > .32 ) discard; vec2 c = ( floor( u * 21. ) + .5 ) / 21. * 2. - 1.; float e = max( min( abs( c.x ), abs( c.y ) ) * 3.1, max( abs( c.x ), abs( c.y ) ) ), s = mod( t, 9. ), k;
      if ( s < 4. ) k = smoothstep( .3, 0., abs( fract( e - t * .75 ) - .5 ) ); else if ( s < 6.5 ) k = step( .0, sin( atan( c.y, c.x ) * 2. + t * 5. ) ); else k = .55 + .45 * sin( t * 6. );
      gl_FragColor = vec4( vec3( .06, 1., .42 ) * ( .06 + k ) * 3.4 * smoothstep( .5, .22, length( g ) ), 1. );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  const two = [-1, 1].map(s => { const c = s < 0 ? m : m.clone(); c.position.set(at[0] + s * .057, at[1], at[2]); c.rotation.y = s * Math.PI / 2; c.raycast = () => { }; c.renderOrder = 3; c.userData.dynamic = true; level.scene.add(c); return c; });
  const l = add(level, { pos: [at[0], at[1] - .1, at[2] - .35], color: [.1, 1, .45], power: 5, range: 9, beam: .35 });
  return (t) => { two[0].material.uniforms.t.value = t % 900; const s = t % 9; l.power = 5 * (s < 4 ? .7 + .3 * Math.sin(t * 4.7) : s < 6.5 ? .75 : .55 + .45 * Math.sin(t * 6)); };
}

// A police car goes across the end of the street now and then, on its way to somebody else: blue light up all the fronts, and that two-note horn.
function police(game, level, { x, from, to, first = 20, every = 55 }) {
  const V = 17, l = add(level, { color: [.03, .12, 1], power: 0, range: 75, angle: 50, soft: .9, beam: .06, first: 9 }), glow = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 8), new THREE.MeshBasicMaterial({ color: '#4d7dff', fog: false })); m.material.color.multiplyScalar(5); m.visible = false; m.raycast = () => { }; m.userData.dynamic = true; level.scene.add(m); return m; });
  let wait = first, z = null, note = 0, t = 0; l.dir = [1, 0, 0]; const len = Math.abs(to - from), way = Math.sign(to - from);
  const horn = (loud) => { const A = game.audio; if (A?.ctx && A.on && A.ctx.state === 'running') A.tone(note++ % 2 ? 435 : 580, .5, 'triangle', .05 * loud, .03); };
  return Object.assign((dt) => {
    t += dt; if (z === null) { if ((wait -= dt) < 0) { z = 0; note = 0; } else return; }
    const was = z; z += V * dt; if (z > len) { z = null; wait = every * (.7 + Math.random() * .6); l.power = 0; for (const m of glow) m.visible = false; return; }
    const at = from + way * z, a = t * 9, near = Math.sin(Math.PI * z / len); if (Math.floor(was / V / .52) !== Math.floor(z / V / .52)) horn(near);
    l.pos = [x, 1.5, at]; l.dir = [Math.cos(a), .1, Math.sin(a)]; l.angle = calm ? 80 : 50; l.power = (calm ? 900 : 6000) * Math.min(1, near * 2.5);
    glow.forEach((m, i) => { m.visible = calm || Math.sin(t * 16 + i * Math.PI) > -.2; m.position.set(x, 1.45, at + (i - .5) * .8); });
  }, { now() { wait = 0; } });
}

export function streetLive(game, level, { bus }) {
  let t = 0; const head = headlamps(level, bus, 5.93, .83), green = cross(level, [-9.48, 3.1, -.15]);
  const cafe = neon(level, level.scene, 'CAFÉ', { up: true, both: true, color: '#ff3a24', h: .46, at: [.62, 4.0, -.55], ry: Math.PI / 2, power: 7, range: 10, beam: .4, tired: 11, seed: 2 }); cafe.lamp.pos = [0, -.6, 0];
  const blue = level.police = police(game, level, { x: -35, from: -30, to: 14 });
  return (dt) => { t += dt; head(bus.visible); green(t); cafe.tick(t); blue(dt); };
}

// ---------- the hall: its light goes out by itself, as they do in every Paris stairwell, until somebody comes in and presses the switch ----------
// level.dark is how dark it is, 0 to 1. Then all there is comes from the lodge, the moon over the door, and the torch Madame Lefèvre holds.
export function lobbyLive(game, level, { concierge }) {
  const LASTS = 13, LOW = [.2, .23, .31]; let t = 0, left = LASTS, dark = 0, seen = 0; const aim = new V3(), to = new V3();
  const lodge = add(level, { pos: [2.62, 2.45, 4.15], dir: [-1, -.95, .1], color: [1, .7, .38], power: 0, range: 9, angle: 62, soft: .5, shadow: true, near: .25, beam: .25 });
  const torch = add(level, { pos: [2.12, 1.42, 4.4], color: [.86, .93, 1], power: 0, range: 12, angle: 15, soft: .45, shadow: true, near: .3, beam: .9, first: 5 }); torch.target = aim;
  const hall = level.light.lamps.filter(l => l.pos[0] < 1.9 && l.pos[2] < 12); level.dark = 0;
  return (dt) => {
    t += dt; const here = level.humans.filter(h => h !== concierge && h.root.visible).length; if (here > seen || game.mode !== 'play') { if (dark > .5) game.sound('nudgeMetal'); left = LASTS; } seen = here;
    if (left > 0 && (left -= dt) <= 0) game.sound('nudge');
    dark = clamp(dark + (left > 0 ? 9 : -9) * -dt); level.dark = dark; for (const l of hall) l.off = dark > .5;
    liveU.lvDim.value.set(...LOW.map(k => mix(1, k, dark))); lodge.power = 7 * dark;
    // she only looks up now and then; the torch goes where she looks, and finds him if she has
    const up = !concierge.blind && concierge.root.visible, f = concierge.facing; torch.power += ((up ? 40 * dark : 0) - torch.power) * Math.min(1, dt * 14);
    to.set(torch.pos[0] + f.x * 4, .35 + .25 * Math.sin(t * .9), torch.pos[2] + f.z * 4); if (concierge.meter > .15) to.copy(game.player.pos).setY(game.player.pos.y + .15); aim.lerp(to, t < .1 ? 1 : Math.min(1, dt * 5));
  };
}

// ---------- the night bus: every street lamp, lit shop and red light goes by along the seats ----------
export function busLive(game, level, { posts, fronts }) {
  let t = 0, held = 0; const mid = new V3(.4, .75, 0), TINTS = [[.35, 1, .55], [1, .3, .2], [1, .62, .3], [.45, .6, 1], [1, .45, .75]];
  const street = add(level, { color: [1, .63, .32], power: 170, range: 26, angle: 24, soft: .3, shadow: true, near: 4.6, first: 9 }); street.target = mid;
  const shop = add(level, { color: [1, .4, .3], power: 0, range: 20, angle: 26, soft: .4, shadow: true, near: 6, first: 6 }); shop.target = mid;
  const signal = add(level, { pos: [11.5, 2.9, -2.4], dir: [-1, -.2, .2], color: [1, .08, .04], power: 0, range: 20, angle: 32, soft: .5, first: 4 });
  const nearest = (list) => list.reduce((a, o) => Math.abs(o.position.x) < Math.abs(a.position.x) ? o : a);
  return (dt) => {
    t += dt; liveU.lvDim.value.set(.36, .38, .42);   // the driver has turned the lights down
    const p = nearest(posts).position; street.pos = [p.x, p.y + 3.4, p.z]; street.power = 900 * clamp(1.6 - Math.abs(p.x) / 11);
    const f = nearest(fronts), i = fronts.indexOf(f) % 5, x = f.position.x; shop.pos = [x, 1.5, -9.6]; shop.color = TINTS[i]; shop.power = (i % 2 || i === 4 ? 420 : 0) * clamp(1.5 - Math.abs(x) / 5.5);
    const v = level.speed || 0; if (v < 2.5) { held = 1.2; signal.color = [1, .08, .04]; } else if (held > 0) { held -= dt; signal.color = [.12, 1, .4]; } signal.power += ((v < 2.5 || held > 0 ? 260 : 0) - signal.power) * Math.min(1, dt * 7);
  };
}

// ---------- the Métro: a train's lamps come up the tunnel before it does ----------
export function metroLive(game, level, { near, far, state, other }) {
  let t = 0, dip = 0, spark = 0, flash = 0, was = [0, 0]; const runs = [[near, state], [far, other]], heads = runs.map(([m]) => headlamps(level, m.g, 10.1, .72, { x: true, y: .35, power: 260, range: 46, angle: 30, color: [1, .9, .7], beam: 3 }));
  const panes = add(level, { on: near.g, pos: [0, 1.7, 1.3], dir: [0, -.75, 1], color: [1, .88, .66], power: 0, range: 8, angle: 64, soft: .8, first: 2 });
  const arc = add(level, { color: [.5, .72, 1], power: 0, range: 16, first: 30 }), bits = new Sparks(level, -1.05, game.low ? 50 : 130);
  return (dt) => {
    t += dt;
    runs.forEach(([m, s], i) => {
      heads[i](s.phase !== 'wait' && s.phase !== 'open', s.phase === 'leave' ? .6 : 1);
      // everything dims for a moment as a train draws its current, and the pick-up shoe spits on the rail
      if (s.v && !was[i]) dip = 1; if (s.phase === 'leave' && was[i] === 'open') dip = 1; was[i] = s.phase === 'wait' ? 0 : s.phase;
      if (s.phase !== 'wait' && s.v > .6 && s.v < 9 && (spark -= dt) < 0) { spark = .12 + Math.random() * Math.random() * 1.6; flash = 1; arc.pos = [m.g.position.x + (Math.random() < .5 ? 10.3 : (Math.random() - .5) * 14), -.85, i ? -9.0 : -4.25]; bits.burst(arc.pos, m.g.position.x > 0 ? .6 : -.6); }
    });
    bits.update(dt); flash *= Math.exp(-dt * 26); arc.power = calm ? 6 * flash : 130 * flash; panes.power = 16;
    dip = Math.max(0, dip - dt * .55); liveU.lvDim.value.set(.5, .54, .56).multiplyScalar(dip > 0 ? 1 - .6 * dip * (.6 + .4 * Math.sin(t * 38)) : 1);
  };
}

// ---------- the rooftops: a storm a long way off, and fireworks when the Tower does its bit ----------
export function roofsLive(game, level, { tower, low }) {
  const show = new Fireworks(level, low), storm = new Lightning(level, { pos: [90, 46, -120], strong: .32 }), COLOURS = ['#ffb347', '#ff4d5e', '#6fa8ff', '#fff2c8', '#7dffa8', '#d58bff']; let t = 0, next = .25, n = 0, bolt = 9, booms = [];
  return (dt) => {
    t += dt; show.update(dt); storm.update(dt, game.player.pos); if (!level.flags.shine && (bolt -= dt) < 0) { bolt = 11 + Math.random() * 12; storm.strike(); }
    if (level.flags.shine && (next -= dt) < 0) {
      next = .3 + Math.random() * .55; const p = game.player.pos, a = Math.atan2(tower.x - p.x, tower.z - p.z) + (((n * 5) % 7) / 6 - .5) * .85, d = 130 + (n * 37 % 50), at = [p.x + Math.sin(a) * d, 30 + (n * 29 % 32), p.z + Math.cos(a) * d];
      show.burst(at, COLOURS[n++ % 6], [p.x + Math.sin(a) * 26, p.y + 17, p.z + Math.cos(a) * 26], 22 + (n * 7 % 12)); booms.push(.45);
    }
    booms = booms.filter(b => b > 0).map(b => { if ((b -= dt) <= 0) { const A = game.audio; if (A?.ctx && A.on && A.ctx.state === 'running') { A.noise(.9, 90, .7, 'lowpass', .5, .01); A.noise(.5, 2600, .8, 'bandpass', .03, .15, .35); } } return b; });
  };
}

// ---------- the office street: a hotel sign in the wet, and the end of the storm ----------
export function officeLive(game, level) {
  const hotel = neon(level, level.scene, 'HÔTEL', { up: true, both: true, color: '#ff2f6d', h: .8, at: [-.9, 8.9, -17.6], ry: Math.PI / 2, power: 60, range: 22, beam: .3, tired: 8, seed: 1 }); hotel.lamp.pos = [0, -3.4, 0]; let t = 0;
  return (dt) => { t += dt; hotel.tick(t); };
}

// ---------- the bakery: the ovens, and a sign that has just come on ----------
export function breadLive(game, level, { truck }) {
  const sign = neon(level, level.scene, 'PAIN', { up: true, both: true, color: '#ff7a1e', h: .42, at: [4.05, 3.9, -.6], ry: Math.PI / 2, power: 12, range: 10, beam: .4, tired: 13, seed: 3 }); sign.lamp.pos = [0, -.6, 0];
  const fire = add(level, { pos: [2.72, 1.25, 7.35], dir: [-1, -.3, 0], color: [1, .42, .12], power: 0, range: 8, angle: 68, soft: .6, shadow: true, near: .22, first: 3 }), van = headlamps(level, truck, 2.36, .62, { x: true, y: .8, power: 140 }); let t = 0;
  return (dt) => { t += dt; sign.tick(t); fire.power = 34 * flame(t) * (.8 + .2 * Math.sin(t * .7)); van(level.flags.van != null); };
}

// ---------- the Gare du Nord: the porter's warning light, and somebody having four photos taken ----------
export function gareLive(game, level, { trolley, booth }) {
  const cap = cyl(.045, .055, .09, plain('#ff7a10', { emissive: '#ff5200', emissiveIntensity: 1.7, roughness: .2 }), .78, 1.08, .3, trolley, 20), pole = cyl(.012, .012, .52, plain('#c4c7c9', { roughness: .3, metalness: .85 }), .78, .56, .3, trolley, 10); cap.castShadow = pole.castShadow = false;
  const amber = add(level, { on: trolley, pos: [.78, 1.13, .3], dir: [1, -.12, 0], color: [1, .36, .03], power: 70, range: 17, angle: 27, soft: .6, shadow: true, near: .12, beam: .5, first: 2 });
  const pop = add(level, { on: booth, pos: [-.3, 1.25, -.2], dir: [0, -.55, 1], color: [.9, .95, 1], power: 0, range: 9, angle: 66, soft: .3, shadow: true, near: .1, first: 60 }); let t = 0;
  return (dt) => { t += dt; const a = t * 3.6; amber.dir = [Math.cos(a), -.12, Math.sin(a)]; const s = (t + 14) % 24, k = s < 6.4 ? s % 1.6 : 9; pop.power = (calm ? 12 : 90) * (k < .04 ? k / .04 : Math.exp(-(k - .04) * 9)); if (pop.power < .3) pop.power = 0; };
}

// ---------- the quay: the sun comes up off the river, and moves on the walls ----------
export function quayLive(game, level, { coach }) {
  add(level, { pos: [-34, -4.5, 58], dir: [.42, .12, -1], color: [1, .62, .36], power: game.low ? 7000 : 11000, range: 130, angle: 27, soft: .3, shadow: true, near: 20, ripple: .92, first: 3 });
  const L = 5.9, go = headlamps(level, coach, L, .85, { power: 40, beam: .1 }), wink = add(level, { on: coach, pos: [1.35, .8, L - .1], color: [1, .5, .08], power: 0, range: 6 }); let t = 0;
  return (dt) => { t += dt; const off = level.bus.phase === 'leave'; go(off); wink.power = (off || level.flags.ending) && t % .8 < .4 ? 9 : 0; };
}

// ---------- the flat: at the end of the night Théo has lit the fire ----------
const FLAMES = { vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: `varying vec2 u; uniform float t, s; float h( vec2 p ){ return fract( sin( dot( p, vec2( 41.3, 289.1 ) ) ) * 43758.5 ); } float n( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + 1. ), f.x ), f.y ); }
  void main(){ vec2 p = vec2( ( u.x - .5 ) * 2., u.y ); float w = n( vec2( p.x * 3. + s, p.y * 2.2 - t * 1.9 ) ) + .5 * n( vec2( p.x * 7. - s, p.y * 5. - t * 3.4 ) ); p.x += ( w - .75 ) * .5 * p.y; float tall = .45 + .55 * n( vec2( p.x * 2.6 + s * 3., t * .9 ) ), k = smoothstep( 0., .5, tall - p.y - .35 * abs( p.x ) + ( w - .75 ) * .55 ) * smoothstep( 1., .6, abs( p.x ) ) * smoothstep( 0., .07, p.y );
    gl_FragColor = vec4( mix( vec3( 1., .13, .01 ), vec3( 1., .62, .16 ), k ) * k * 3.2, 1. );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` };
export function homeLive(game, level, at) {
  const g = new THREE.Group(), T = { value: 0 }; g.userData.dynamic = true; g.visible = false; g.position.set(...at); g.rotation.y = Math.PI / 2; level.scene.add(g);
  for (const [z, w, h, s] of [[.02, .56, .42, 1], [-.05, .5, .5, 4.3], [-.1, .56, .4, 8.1]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ ...FLAMES, uniforms: { t: T, s: { value: s } }, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.position.set(0, h / 2, z); m.raycast = () => { }; g.add(m); }
  const l = add(level, { on: g, pos: [0, .28, .2], dir: [0, .22, 1], color: [1, .45, .14], power: 0, range: 8, angle: 72, soft: .5, shadow: true, near: .15, first: 3 }); let t = 0;
  return (dt) => { t += dt; T.value = t % 600; const on = !!level.flags.fire; g.visible = on; l.power = on ? 12 * flame(t) : 0; if (on) l.pos = [.03 * Math.sin(t * 5.3), .28 + .03 * Math.sin(t * 7.1), .2]; };
}
