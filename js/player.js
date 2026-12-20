// Pépin as the player: walking, sneaking, jumping onto things, falling, hiding.
import * as THREE from 'three';
import { RAD, STEP } from './world.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

export class Player {
  constructor(cat) {
    this.cat = cat;
    this.pos = new THREE.Vector3();
    this.yaw = 0; this.vy = 0; this.speed = 0;
    this.arc = null; this.hang = 0; this.idle = 0;
    this.sneaking = false; this.hidden = false; this.locked = false;
    this.grounded = true; this.landed = 0;
    this.walkSpeed = 1.35; this.sneakSpeed = .5;
  }

  place(x, y, z, rotDeg = 0) {
    this.pos.set(x, y, z); this.yaw = rotDeg * Math.PI / 180; this.vy = 0; this.arc = null; this.speed = 0;
    this.sync(0);
  }

  get forward() { return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }

  // ctrl: { x, y (stick), jump, sneak }, camYaw: the camera's yaw so "up" means "away from the camera".
  update(dt, ctrl, camYaw, world) {
    const p = this.pos;
    let turn = 0;
    if (this.arc) {
      const a = this.arc; a.t += dt / a.dur;
      const t = clamp(a.t, 0, 1);
      p.lerpVectors(a.from, a.to, t);
      p.y = a.from.y + (a.to.y - a.from.y) * t + Math.sin(t * Math.PI) * a.peak;
      if (a.t >= 1) { this.arc = null; this.landed = .25; this.vy = 0; if (a.done) a.done(); }
    } else if (!this.locked) {
      // desired movement in the world
      const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
      const rx = -fz, rz = fx;
      let mx = ctrl.x * rx + ctrl.y * fx, mz = ctrl.x * rz + ctrl.y * fz;
      if (ctrl.world) { mx = ctrl.world.x; mz = ctrl.world.z; }
      const mag = Math.min(1, Math.hypot(mx, mz));
      this.sneaking = !!ctrl.sneak;
      const top = (this.sneaking ? this.sneakSpeed : this.walkSpeed) * (ctrl.speed || 1);
      const want = mag * top;
      this.speed += (want - this.speed) * clamp(dt * 7, 0, 1);
      if (mag > .05) {
        const wantYaw = Math.atan2(mx, mz);
        const d = angDiff(this.yaw, wantYaw);
        const step = clamp(d, -dt * 9, dt * 9);
        this.yaw += step; turn = step / Math.max(dt, 1e-3);
      }
      if (this.speed > .01 && this.landed <= 0) {
        const f = this.forward;
        // don't run forward while still turning hard
        const facing = mag > .05 ? Math.max(0, Math.cos(angDiff(this.yaw, Math.atan2(mx, mz)))) : 1;
        const v = this.speed * facing * dt;
        const nx = p.x + f.x * v, nz = p.z + f.z * v;
        if (!world.blocked(nx, p.z, p.y)) p.x = nx;
        if (!world.blocked(p.x, nz, p.y)) p.z = nz;
      }
      this.landed -= dt;
      // floors, steps and falling
      const g = world.groundAt(p.x, p.z, p.y, 0);
      if (p.y > g + .005) {
        this.vy -= 9.8 * dt; p.y += this.vy * dt;
        if (p.y <= g) { p.y = g; if (this.vy < -2.5) this.landed = .2; this.vy = 0; }
        this.grounded = false;
      } else { p.y = g; this.vy = 0; this.grounded = true; }
      // jumping: onto something if there is something to jump onto, otherwise a little hop
      if (ctrl.jump && this.grounded) {
        const dir = mag > .05 ? new THREE.Vector3(mx, 0, mz) : this.forward;
        const tgt = world.jumpTarget(p, dir.x, dir.z);
        if (tgt) this.jumpTo(new THREE.Vector3(tgt.x, tgt.y, tgt.z));
        else { this.vy = 2.4; p.y += .01; this.grounded = false; }
      }
    }
    const moving = this.speed > .05 && !this.arc;
    this.idle = moving || this.arc || !this.grounded ? 0 : this.idle + dt;
    this.hidden = !!world.hiddenAt(p.x, p.y, p.z) && (this.sneaking || this.speed < .15);
    this.sync(dt, turn);
  }

  jumpTo(to, done) {
    const from = this.pos.clone(), d = from.distanceTo(to);
    this.yaw = Math.atan2(to.x - from.x, to.z - from.z);
    this.arc = { from, to: to.clone(), t: 0, dur: .38 + d * .12, peak: .12 + Math.max(0, to.y - from.y) * .25 + d * .05, done };
  }

  sync(dt, turn = 0) {
    const c = this.cat;
    c.root.position.copy(this.pos);
    c.root.rotation.y = this.yaw;
    if (!this.posed) {
      if (this.sneaking) c.setPose('sneak', 8);
      else if (this.idle > 22) c.setPose('loaf', 2);
      else if (this.idle > 7) c.setPose('sit', 3);
      else c.setPose('stand', 7);
    }
    c.update(dt, { speed: this.arc ? 0 : this.speed, crouch: this.sneaking, air: !!this.arc || !this.grounded, hang: this.hang > 0, turn });
  }
}

export class CamRig {
  constructor(camera) {
    this.cam = camera;
    this.yaw = Math.PI; this.pitch = .32; this.dist = 1.25; this.minD = .45; this.maxD = 2.6;
    this.target = new THREE.Vector3(); this.manualT = 0; this.fixed = null;
    this.ray = new THREE.Raycaster();
    this.height = .22;
  }
  snap(player) { this.target.copy(player.pos); this.target.y += this.height; this.yaw = player.yaw + Math.PI; this.apply(0, []); }
  update(dt, input, player, blockers, opts = {}) {
    if (this.fixed) { this.fixed(dt); return; }
    const c = input.camera();
    if (c.yaw || c.pitch || c.zoom || input.look.x || input.look.y) this.manualT = 1.5;
    this.yaw += c.yaw * dt * 2 - input.look.x * .006;
    this.pitch = clamp(this.pitch + c.pitch * dt * 1.3 + input.look.y * .004, -.25, 1.25);
    this.dist = clamp(this.dist + c.zoom * dt * 1.6, this.minD, this.maxD);
    this.manualT -= dt;
    // follow from behind while walking, unless the player has just moved the camera
    if (this.manualT <= 0 && player.speed > .3 && !opts.noFollow) {
      const want = player.yaw + Math.PI;
      this.yaw += angDiff(this.yaw, want) * clamp(dt * 1.1, 0, 1);
    }
    const t = player.pos.clone(); t.y += this.height + (player.sneaking ? -.06 : 0);
    this.target.lerp(t, clamp(dt * 9, 0, 1));
    this.apply(dt, blockers, opts);
  }
  apply(dt, blockers, opts = {}) {
    const dir = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    let d = this.dist;
    if (blockers && blockers.length) {
      this.ray.set(this.target, dir); this.ray.far = d + .1;
      const hit = this.ray.intersectObjects(blockers, false)[0];
      if (hit) d = Math.max(.12, hit.distance - .12);
    }
    const pos = this.target.clone().addScaledVector(dir, d);
    if (opts.ceiling) pos.y = Math.min(pos.y, opts.ceiling - .15);
    pos.y = Math.max(pos.y, (opts.floor ?? 0) + .06);
    this.cam.position.copy(pos);
    this.cam.lookAt(this.target);
  }
}
