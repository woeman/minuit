// People going about their day: they walk the street, put umbrellas up when it rains, step round things,
// and when they notice Pépin they each do something about it. They don't catch him, but they do draw attention.
import * as THREE from 'three';
import { Human, PEOPLE } from '../human.js';
import { plain } from '../assets.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// An umbrella that opens. It stands on its handle's end.
export function umbrella(color = '#23262e') {
  const g = new THREE.Group(), N = 8, R = .54, cloth = plain(color, { roughness: .62, side: THREE.DoubleSide }), steel = plain('#9a9da0', { metalness: .8, roughness: .3 }), wood = plain('#5a3520', { roughness: .4 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .92, 10), steel); pole.position.y = .46; const hook = new THREE.Mesh(new THREE.TorusGeometry(.034, .0095, 10, 20, Math.PI), wood); hook.rotation.z = Math.PI; hook.position.set(-.034, -.035, 0); const grip = new THREE.Mesh(new THREE.CylinderGeometry(.0095, .0095, .1, 10), wood); grip.position.y = .012; const tip = new THREE.Mesh(new THREE.CylinderGeometry(.002, .005, .055, 8), steel); tip.position.y = .945;
  g.add(pole, hook, grip, tip);
  // eight panels, tight between the ribs and hollowed at the hem; k = 0 is furled round the pole
  const nu = 48, nv = 8, geo = new THREE.BufferGeometry(), p = new Float32Array((nu + 1) * (nv + 1) * 3), idx = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j; idx.push(a, a + nv + 1, a + 1, a + 1, a + nv + 1, a + nv + 2); } geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setIndex(idx);
  const top = new THREE.Mesh(geo, cloth); top.castShadow = top.receiveShadow = true; top.frustumCulled = false; g.add(top); let was = -1;
  g.userData.open = (k) => { if (Math.abs(k - was) < .004) return; was = k; const e = k * k * (3 - 2 * k); for (let i = 0; i <= nu; i++) { const a = i / nu * Math.PI * 2, w = i / nu * N % 1, sag = Math.sin(w * Math.PI); for (let j = 0; j <= nv; j++) { const v = j / nv, r = THREE.MathUtils.lerp(.016 + .012 * Math.sin(v * 2.6) * (1 + .5 * sag), Math.sin(v * 1.22) / Math.sin(1.22) * R * (1 - .075 * sag * v * v), e), y = THREE.MathUtils.lerp(.90 - v * .56, .90 - (1 - Math.cos(v * 1.22)) * .34 + .018 * sag * v * v, e); p.set([Math.cos(a) * r, y, Math.sin(a) * r], (i * (nv + 1) + j) * 3); } } geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); };
  g.userData.open(0); return g;
}

export class Crowd {
  constructor(game, level, weather) { this.game = game; this.level = level; this.weather = weather; this.list = []; this.cool = 2; }

  // o: who, route [[x, z], ...], from (seconds of play before setting off), umbrella (a colour), says, does ('reach' | 'round' | 'nod'), ride ([[x, z], ...], how they board) and bus (says whether it is there to board)
  add(o) {
    const h = new Human(PEOPLE[o.who]); h.range = 3.4; h.fov = 2.5; h.walk = o.walk || 1.1; h.root.position.set(o.route[0][0], 0, o.route[0][1]); h.root.visible = false; this.level.scene.add(h.root);
    const m = { ...o, h, t: 0, state: 'wait', noticed: false, up: 0 }; if (o.umbrella) { m.brolly = umbrella(o.umbrella); m.brolly.userData.mover = m.brolly.userData.dynamic = true; h.body.add(m.brolly); m.brolly.visible = false; }
    this.list.push(m); return m;
  }
  get people() { return this.list.map(m => m.h); }
  _go(m, i = 0) { const last = m.route.length - 1; m.h.setPath(m.route.slice(i).map(([x, z], k) => ({ x, z, fn: i + k === last ? () => { m.state = 'end'; m.h.setPath([]); } : () => { m.at = i + k + 1; } }))); m.at = Math.max(m.at || 0, i); }
  send(m) { m.state = 'walk'; m.at = 0; m.h.root.visible = true; m.h.root.position.set(m.route[0][0], 0, m.route[0][1]); const [a, b] = m.route; m.h.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); m.h.first = true; this._go(m); }
  reset() { for (const m of this.list) { if (m.state === 'stop') { m.h.reach = m.h.crouch = 0; m.h.lookAt = null; } if (m.state !== 'gone') { m.state = 'wait'; m.h.faceTo = null; m.h.root.visible = false; m.h.setPath([]); } } this.t = 0; }

  // Everybody near enough looks round at a place for a moment.
  turnHeads(at, r, secs = 1.8, all = true) {
    const who = all ? [...new Set([...(this.level.humans || []), ...this.people])] : this.people;
    for (const h of who) if (h.root.visible && !h.carry && !h.blind && h.root.position.distanceTo(at) < r && !(h.meter > .42) && !h.busy) { h.lookAt = at.clone(); h.keepLook = true; h.glance = secs * (.7 + Math.random() * .6); }
  }

  _notice(m) {
    const G = this.game, P = G.player; m.noticed = true; this.cool = 7; m.state = 'stop'; m.t = 0; m.h.setPath([]); m.h.busy = true; m.h.lookAt = P.pos.clone(); m.h.faceTo = null; if (m.friend) { m.friend.h.setPath([]); m.friend.state = 'beside'; m.friend.h.lookAt = P.pos.clone(); }
    G.say(m.says); this.turnHeads(P.pos, 6.5, 1.5, true); m.onNotice?.();
  }

  update(dt) {
    const G = this.game, P = G.player, play = G.mode === 'play'; if (play) this.t = (this.t || 0) + dt; this.cool -= dt; const rain = this.weather?.rain || 0;
    for (const h of new Set([...(this.level.humans || []), ...this.people])) if (h.glance > 0 && (h.glance -= dt) <= 0) { h.keepLook = false; if (!h.busy) h.lookAt = null; }
    for (const m of this.list) {
      const h = m.h, q = h.root.position; m.t += dt;
      if (m.state === 'wait' && play && this.t > m.from && this._far(m.route[0])) this.send(m);
      if (m.state === 'end') this._end(m);
      if (!h.root.visible) continue;
      h.walk = (m.walk || 1.1) * (1 + rain * .22);
      // nobody walks through the middle of a staring match
      const M = this.level.life?.marcel; if (M?.busy) { const dx = (M.p.x + P.pos.x) / 2 - q.x, dz = (M.p.z + P.pos.z) / 2 - q.z, r = Math.hypot(dx, dz); if (r > .45 && r < 4 && Math.sin(h.yaw) * dx + Math.cos(h.yaw) * dz > 0) h.walk = .02; }
      const d = Math.hypot(P.pos.x - q.x, P.pos.z - q.z);
      if (m.state === 'walk') {
        if (!m.noticed && m.says && play && this.cool < 0 && !G.talking && !P.locked && !M?.busy && d < 2.7 && h.sees(P, this.level.world) > 0) this._notice(m);
        else if (d < 1.4 && h.speed && !G.carrying) this._stepRound(h, P.pos, d, dt);
      } else if (m.state === 'stop') {
        const a = Math.atan2(P.pos.x - q.x, P.pos.z - q.z); h.lookAt.copy(P.pos); 
        if (m.does === 'reach') { h.faceTo = a; if (m.t > .5) { h.crouch = Math.min(.25, d * .3); h.reach = m.t < 3 ? .9 : 0; } if (!m.patted && m.t > 1.4 && m.t < 3 && d < .85) { m.patted = true; m.onPat?.(); } }
        else if (m.does === 'nod') h.faceTo = a;
        else if (m.does === 'round' && m.t > .9 && !m.round) { m.round = true; h.faceTo = null; const s = P.pos.z < q.z ? 1 : -1, dir = Math.sign(m.route.at(-1)[0] - q.x) || 1, z = clamp(q.z + s * .5, -3.6, -.12); h.busy = false; m.state = 'walk'; h.setPath([{ x: q.x - dir * .35, z }, { x: P.pos.x + dir * 1.3, z, fn: () => { h.lookAt = null; this._go(m, m.at); } }]); }
        if (m.state === 'stop' && m.t > (m.does === 'reach' ? 3.6 : 2.2)) { h.busy = false; h.lookAt = null; h.faceTo = null; h.reach = 0; h.crouch = 0; m.state = 'walk'; this._go(m, m.at); if (m.friend) { const f = m.friend; f.state = 'walk'; f.h.lookAt = null; if (m.reply) G.say(m.reply); this._go(f, f.at); } }
      }
      if (m.brolly) this._brolly(m, dt, rain);
      h.update(dt);
    }
  }

  // Nobody comes or goes under his nose: they wait until he is some way off, or until their bus is in.
  _far([x, z]) { return Math.hypot(this.game.player.pos.x - x, this.game.player.pos.z - z) > 6; }
  _end(m) {
    const gone = () => { m.h.root.visible = false; m.state = 'gone'; };
    if (!m.ride) { const q = m.h.root.position; if (this._far([q.x, q.z])) gone(); }
    else if (m.bus()) { m.state = 'ride'; m.h.faceTo = null; m.h.setPath(m.ride.map(([x, z], i) => ({ x, z, fn: i === m.ride.length - 1 ? gone : null }))); }
    else m.h.faceTo = Math.PI;
  }

  // Give a cat on the pavement half a metre: drift to the nearer clear side while he is still ahead.
  _stepRound(h, cat, d, dt) {
    const q = h.root.position, off = turn(h.yaw, Math.atan2(cat.x - q.x, cat.z - q.z)), ahead = Math.cos(off) * d, side = Math.sin(off) * d; if (ahead < -.15 || Math.abs(side) > .5) return;
    const W = this.level.world, v = Math.min(.9, (.5 - Math.abs(side)) * 5) * dt, near = side >= 0 ? -1 : 1;
    for (const s of [near, -near]) { const x = q.x + Math.cos(h.yaw) * s * v, z = q.z - Math.sin(h.yaw) * s * v, w = .22 / Math.max(v, 1e-4); if (!W.blocked(q.x + (x - q.x) * w, q.z + (z - q.z) * w, .12, .1, 1)) { q.x = x; q.z = z; return; } }
  }

  // Up when it rains, carried just ahead of the shoulder; put away under a roof or when a hand is needed.
  _brolly(m, dt, rain) {
    const h = m.h, want = rain > .12 && this.weather.open(h.root.position) && !h.carry ? 1 : 0; m.up += clamp(want - m.up, -dt * 1.6, dt * 1.9); const on = m.up > .01, b = m.brolly; b.visible = on;
    if (!on) { if (m.held) { h.grip = null; m.held = false; } return; }
    const s = h.look.scale || 1, bob = Math.sin(h.phase * Math.PI * 4) * .008 * (h.speed ? 1 : 0), x = -.15, y = 1.13 * s + bob, z = .24, lean = (this.weather?.wind || 0) * .10; b.position.set(x, y, z); b.rotation.set(.10, 0, -.05 + lean * Math.cos(h.yaw)); b.scale.setScalar(s); b.userData.open(m.up);
    m.held = true; h.grip = h.body.localToWorld(V(x, y + .01, z));
  }
}
const turn = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
