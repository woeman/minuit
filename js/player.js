// Pépin as the player: walking, sneaking, running, dashing, jumping onto things, falling, hiding.
import * as THREE from 'three';
import { STEP } from './world.js';
import { STANCES } from './stances.js';
import { settle, behind } from './body.js';
import { Jump, Suspension, Dust } from './jump.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

// What he does with himself when nobody is telling him what to do, secs after he first sits down.
const PASTIMES = [['sit', 3, 6], ['groom', 4, 17.2], ['sit', 4, 4], ['sulk', 2, 24], ['sit', 3, 2.2], ['stretch', 3, 2.4], ['loaf', 2, 30]];   // [pose, rate, seconds]
function pastime(secs) {
  secs %= PASTIMES.reduce((n, p) => n + p[2], 0);
  for (const p of PASTIMES) if ((secs -= p[2]) < 0) return p;
}

export class Player {
  constructor(cat) {
    this.cat = cat;
    this.pos = new THREE.Vector3();
    this.yaw = 0; this.vy = 0; this.speed = 0;
    this.arc = null; this.hang = 0; this.idle = 0;
    this.sneaking = false; this.hidden = false; this.locked = false;
    this.grounded = true; this.jumpAsk = 0;
    this.suspension = new Suspension(); this.dust = new Dust();
    this.onSound = null;                    // (name) => {}, set by the game
    this.walkSpeed = 1.35; this.sneakSpeed = .5; this.runSpeed = 2.75;
    this.sprinting = false;                 // running flat out
    this.dashWait = 0;                      // seconds until he can dash again
    this.others = [];                       // people's legs near him, { x, z, r }, set by the game
    this.stance = null;                     // a key of STANCES, or null for his usual self
  }

  place(x, y, z, rotDeg = 0) {
    this.pos.set(x, y, z); this.yaw = rotDeg * Math.PI / 180; this.vy = 0; this.arc = null; this.speed = 0;
    this.suspension.reset(); this.jumpAsk = 0; this.cover = null; this.sprinting = false; this.dashWait = 0; this.swing = 0;
    this.sync(0);
  }

  // From the start of a dash until he lands.
  get dashing() { return !!this.arc?.dash; }
  get forward() { return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }

  // ctrl: { x, y (stick), jump, sneak, sprint, dash, scene (a cutscene has placed him: leave him there) }, camYaw: the camera's yaw so "up" means "away from the camera".
  update(dt, ctrl, camYaw, world) {
    const p = this.pos;
    let turn = 0; const was = { x: p.x, z: p.z, yaw: this.yaw };
    this.world = world; this.dashWait = Math.max(0, this.dashWait - dt);
    // a jump asked for just before he lands still counts
    this.jumpAsk = ctrl.jump ? .2 : Math.max(0, this.jumpAsk - dt);
    // where the stick or keys are asking him to go, in the world
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
    const rx = -fz, rz = fx;
    let mx = ctrl.x * rx + ctrl.y * fx, mz = ctrl.x * rz + ctrl.y * fz;
    if (ctrl.world) { mx = ctrl.world.x; mz = ctrl.world.z; }
    const mag = Math.min(1, Math.hypot(mx, mz));
    const hurry = !!ctrl.sprint && mag > .5 && !this.sneaking && !this.cover && !this.locked && !this.dashing;
    if (this.arc) {
      const a = this.arc, hop = !a.to;
      if (!this.locked) this.sneaking = !!ctrl.sneak;
      if (!a.update(dt, this, mag > .05 && !this.locked ? new THREE.Vector3(mx / mag, 0, mz / mag) : null, world)) {
        this.arc = null; if (a.dash) this.dashWait = .7; if (a.done) a.done();
      }
      if (hop && !this.locked) settle(this, world, dt, was, { give: 2.6, stand: a.phase !== 'push' && a.phase !== 'air' });
    } else if (!this.locked) {
      this.sneaking = !!ctrl.sneak;
      const top = (this.cover ? .42 : this.sneaking ? this.sneakSpeed : hurry ? this.runSpeed : this.walkSpeed * (STANCES[this.stance]?.walk.speed ?? 1)) * (ctrl.speed || 1);
      const want = mag * top;
      this.speed += (want - this.speed) * clamp(dt * 7, 0, 1);
      if (mag > .05) {
        const wantYaw = Math.atan2(mx, mz);
        const d = angDiff(this.yaw, wantYaw);
        const step = clamp(d, -dt * 9, dt * 9);
        this.yaw += step; turn = step / Math.max(dt, 1e-3);
      }
      if (this.speed > .01) {
        const f = this.forward;
        // don't run forward while still turning hard
        const facing = mag > .05 ? Math.max(0, Math.cos(angDiff(this.yaw, Math.atan2(mx, mz)))) : 1;
        const v = this.speed * facing * dt;
        this.slide(f.x * v, f.z * v, world);
      }
      // floors, steps, and walking off an edge
      const g = world.groundAt(p.x, p.z, p.y, 0);
      this.grounded = p.y <= g + STEP + .005;
      if (this.grounded) p.y = g;
      else this.arc = new Jump(this, { fall: true });
      // jumping: onto something if there is something to jump onto, otherwise a leap or a hop
      if (this.jumpAsk > 0 && this.grounded) {
        this.jumpAsk = 0;
        const dir = mag > .05 ? new THREE.Vector3(mx, 0, mz) : this.forward;
        const tgt = world.jumpTarget(p, dir.x, dir.z);
        if (tgt) this.jumpTo(new THREE.Vector3(tgt.x, tgt.y, tgt.z));
        else this.arc = new Jump(this, { hop: true });
      } else if (ctrl.dash) this.dash(mag > .05 ? new THREE.Vector3(mx / mag, 0, mz / mag) : null);
      if (!ctrl.scene && !this.arc) { const s = Math.min(this.speed, .5) * dt; settle(this, world, dt, was, { want: mag > .05 ? { x: mx / mag * s, z: mz / mag * s } : null }); }
    }
    this.sprinting = hurry && this.speed > this.walkSpeed + .1;
    const moving = this.speed > .05 && !this.arc;
    this.idle = moving || this.arc || !this.grounded ? 0 : this.idle + dt;
    // cover: something he is wearing (mischief.js), which only fools anyone while it keeps still
    this.hidden = this.cover ? this.speed < .06 : !!world.hiddenAt(p.x, p.y, p.z) && (this.sneaking || this.speed < .15);
    this.sync(dt, turn);
  }

  // A low, flat dart in this direction, or the way he is facing. False if he can't: he is in the air, busy, or has only just done it.
  dash(dir) {
    if (this.arc || this.locked || this.cover || !this.grounded || this.dashWait > 0) return false;
    this.arc = new Jump(this, { hop: true, dash: true, dir }); return true;
  }

  // Move sideways, stopping at anything solid. vel, if given, loses its speed in a blocked direction.
  slide(dx, dz, world, vel) {
    const p = this.pos, far = Math.hypot(dx, dz);
    if (far > .08) { const n = Math.ceil(far / .08); for (let i = 0; i < n; i++) this.slide(dx / n, dz / n, world, vel); return; }   // never over a thin wall in one go
    if (!world.blocked(p.x + dx, p.z, p.y, undefined, undefined, p.x, p.z)) p.x += dx; else if (vel) vel.x = 0;
    if (!world.blocked(p.x, p.z + dz, p.y, undefined, undefined, p.x, p.z)) p.z += dz; else if (vel) vel.z = 0;
  }

  // Jump to an exact point. If nothing is there to stand on, he ends up hanging by his front paws.
  jumpTo(to, done) {
    const under = this.world ? this.world.groundAt(to.x, to.z, to.y, 0) : to.y;
    this.arc = new Jump(this, { to: to.clone(), done, hang: under < to.y - .1, drop: this.wasHanging });
  }

  onJump(kind, strength) {
    this.onSound?.(kind === 'leap' ? 'leap' : strength > .6 ? 'thump' : 'pad');
    if (kind === 'land' && strength > .3) this.dust.puff(this.cat.root.parent, this.pos, strength);
  }

  sync(dt, turn = 0) {
    const c = this.cat;
    c.root.position.copy(this.pos);
    c.root.rotation.y = this.yaw;
    if (!this.posed) {
      if (this.sneaking) c.setPose(this.stalking && this.speed < .05 ? 'hunt' : 'sneak', 8);   // see life/pigeons.js
      else if (this.idle > 7) { const [name, rate] = pastime(this.idle - 7); c.setPose(name === 'sit' && this.stance ? this.stance + 'Sit' : name, rate); }
      else c.setPose(this.stance || 'stand', 7);
    }
    this.wasHanging = this.hang > 0;
    this.suspension.update(dt); this.dust.update(dt);
    const a = this.arc;
    c.update(dt, { speed: a ? 0 : this.speed, crouch: this.sneaking, stance: this.posed || this.cover || this.sprinting ? null : this.stance, room: this.world && !this.posed ? behind(this, this.world) : 1, hang: this.hang > 0, turn, jump: a?.pose, pitch: a?.pitch, air: a?.phase === 'air', give: this.suspension });
  }
}

export class CamRig {
  constructor(camera) {
    this.cam = camera;
    this.yaw = Math.PI; this.pitch = .32; this.dist = 1.25; this.minD = .45; this.maxD = 2.6;
    this.target = new THREE.Vector3(); this.manualT = 0; this.fixed = null;
    this.ray = new THREE.Raycaster();
    this.height = .22; this.airK = 0; this.rush = 0; this.fov = 0;   // rush: 0 to 1, how much of a hurry he is in
  }
  snap(player) { this.target.copy(player.pos); this.target.y += this.height; this.yaw = player.yaw + Math.PI; this.apply(0, [], {}, player.world); }
  update(dt, input, player, blockers, opts = {}) {
    this._lens(this.fixed ? 0 : this.rush += ((player.dashing ? 1 : player.sprinting ? .7 : 0) - this.rush) * clamp(dt * (player.dashing ? 12 : 4), 0, 1));
    if (this.fixed) { this.rush = 0; this.fixed(dt); this.show?.reset(); return; }
    if (this.show) { this.show.update(dt, player); return; }   // the game is playing itself (show/cam.js)
    const c = input.camera();
    if (c.yaw || c.pitch || c.zoom || input.look.x || input.look.y) this.manualT = 1.5;
    this.yaw += c.yaw * dt * 2 - input.look.x * .006;
    this.pitch = clamp(this.pitch + c.pitch * dt * 1.3 + input.look.y * .004, -.25, 1.25);
    this.dist = clamp(this.dist + c.zoom * dt * 1.6, this.minD, this.maxD);
    this.manualT -= dt;
    // follow from behind while walking, unless the player has just moved the camera
    if (this.manualT <= 0 && player.speed > .3 && !opts.noFollow) {
      const want = player.yaw + Math.PI;
      this.yaw += angDiff(this.yaw, want) * clamp(dt * (1.1 + this.rush), 0, 1);
    }
    const t = player.pos.clone(); t.y += this.height + (player.sneaking ? -.06 : 0);
    // in the air the camera hangs back a touch, then settles with him
    const air = player.arc && player.arc.phase === 'air';
    this.airK += ((air ? 1 : 0) - this.airK) * clamp(dt * 5, 0, 1);
    t.y += player.suspension.f * .5;
    const k = clamp(dt * 9, 0, 1);
    this.target.x += (t.x - this.target.x) * k; this.target.z += (t.z - this.target.z) * k;
    this.target.y += (t.y - this.target.y) * clamp(dt * (9 - 3.5 * this.airK), 0, 1);
    this.apply(dt, blockers, opts, player.world);
  }
  // running, the picture opens out a little
  _lens(k) {
    const c = this.cam; if (c.fov !== this.set) this.fov = c.fov;            // the page sets the usual width of view
    const f = this.fov + 9 * k; if (Math.abs(f - c.fov) > .02 || !k && f !== c.fov) { c.fov = f; c.updateProjectionMatrix(); } this.set = c.fov;
  }
  apply(dt, blockers, opts = {}, world) {
    const dir = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    let d = this.dist * (1 + .12 * this.airK + .1 * this.rush);
    if (blockers && blockers.length) {
      this.ray.set(this.target, dir); this.ray.far = d + .1;
      const hit = this.ray.intersectObjects(blockers, false)[0];
      if (hit) d = Math.max(.12, hit.distance - .12);
    }
    if (world) {
      // stay this side of tall things (a fridge, a bookcase, the front of a building), and out of everything else
      const at = k => new THREE.Vector3().copy(this.target).addScaledVector(dir, k), here = world.inside(this.target);
      for (let k = .15; k < d; k += .06) { const b = world.inside(at(k), this.target.y + .5); if (b && b !== here) { d = Math.max(.12, k - .12); break; } }
      for (let b; d > .15 && (b = world.inside(at(d))) && b !== here;) d = Math.max(.12, d - .06);
    }
    const pos = this.target.clone().addScaledVector(dir, d);
    if (d < .4) pos.y += (.4 - d) * 1.5;   // no room behind him: look down from above, not out of his fur
    if (opts.ceiling) pos.y = Math.min(pos.y, opts.ceiling - .15);
    pos.y = Math.max(pos.y, (opts.floor ?? 0) + .06);
    this.cam.position.copy(pos);
    this.cam.lookAt(this.target);
  }
}
