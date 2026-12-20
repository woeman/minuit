// The people of Paris: smooth, simple figures that walk, look around and notice cats.
import * as THREE from 'three';
import { std } from './materials.js';
import { limbGeometry } from './loft.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

// Looks: skin, hair, coat, trousers, shoes, and extras.
export const PEOPLE = {
  owner: { name: 'Théo', skin: '#e2b896', hair: '#3a2a1f', hairStyle: 'short', coat: '#3c4a5a', coatLen: .55, trousers: '#2b2e35', shoes: '#4a2f1e', scarf: '#9e2a2b', bag: '#6b4a2e', beard: true },
  concierge: { name: 'Mme Lefèvre', skin: '#e9c4a4', hair: '#b9b4ad', hairStyle: 'bun', coat: '#6a4a5e', coatLen: .7, trousers: '#3b3340', shoes: '#2a2224', apron: '#d8cbb4', glasses: true, height: .93 },
  resident: { name: 'M. Garnier', skin: '#c98d62', hair: '#1d1a18', hairStyle: 'short', coat: '#7a6a4a', coatLen: .75, trousers: '#3a3a3a', shoes: '#1d1d1d', hat: '#2a2a2a', height: 1.04 },
  mother: { name: 'Camille', skin: '#f0cdb0', hair: '#7a4a2a', hairStyle: 'long', coat: '#b65a3a', coatLen: .7, trousers: '#2f3b52', shoes: '#3a2a22', scarf: '#e0c070', height: .96 },
  postman: { name: 'le facteur', skin: '#8d5a3c', hair: '#151312', hairStyle: 'short', coat: '#e8c547', coatLen: .45, trousers: '#2c3d5c', shoes: '#1f1f1f', cap: '#2c3d5c', bag: '#2c3d5c' },
  commuter: { name: 'une passante', skin: '#d9a982', hair: '#2a1d16', hairStyle: 'bob', coat: '#2e2e2e', coatLen: .8, trousers: '#1f1f1f', shoes: '#5a1f1f', bag: '#b8913f', height: .97 },
  student: { name: 'un étudiant', skin: '#f2d3b8', hair: '#c9a15a', hairStyle: 'short', coat: '#4f6b4a', coatLen: .5, trousers: '#5a6a7a', shoes: '#e9e6df', bag: '#2d2d2d' },
  child: { name: 'Lucas', skin: '#f1cfae', hair: '#5a3a20', hairStyle: 'short', coat: '#2f7fa8', coatLen: .4, trousers: '#3a3f4a', shoes: '#c9473b', height: .62 },
  driver: { name: 'le chauffeur', skin: '#b98060', hair: '#2a2420', hairStyle: 'short', coat: '#3a5a7a', coatLen: .45, trousers: '#2a2e3a', shoes: '#1a1a1a', height: 1.0 },
  colleague: { name: 'Inès', skin: '#a8714f', hair: '#1a1210', hairStyle: 'long', coat: '#e8e1d3', coatLen: .5, trousers: '#2f2f3a', shoes: '#2a2020', glasses: true },
};

export class Human {
  constructor(look = PEOPLE.resident) {
    this.look = look;
    this.root = new THREE.Group();
    this.walkT = 0; this.speed = 0; this.yaw = 0;
    this.path = []; this.pi = 0; this.wait = 0; this.loop = false;
    this.headYaw = 0; this.headTarget = 0; this.scan = 0;
    this.fov = 70 * Math.PI / 180; this.range = 6;
    this.meter = 0; this.alert = 0; this.state = 'idle';
    this.say = null; this.carry = null; this.crouch = 0; this.reach = 0;
    this._build();
  }

  _build() {
    const L = this.look, s = L.height || 1;
    const skin = std(L.skin, { roughness: .6 }), hair = std(L.hair, { roughness: .8 });
    const coat = std(L.coat, { roughness: .85 }), trou = std(L.trousers, { roughness: .9 }), shoe = std(L.shoes, { roughness: .45 });
    const R = this.root, body = this.body = new THREE.Group(); body.scale.setScalar(s); R.add(body);
    const mk = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
    // hips and legs (pivot at the hip joint, legs hang down)
    this.hips = new THREE.Group(); this.hips.position.y = .92; body.add(this.hips);
    this.legs = [];
    for (const sd of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(sd * .095, 0, 0); this.hips.add(hip);
      mk(limbGeometry(.075, .058, .42), trou, hip);
      const knee = new THREE.Group(); knee.position.y = -.43; hip.add(knee);
      mk(limbGeometry(.056, .045, .42), trou, knee);
      const foot = mk(new THREE.SphereGeometry(1, 14, 10), shoe, knee, 0, -.45, .05); foot.scale.set(.055, .04, .12);
      this.legs.push({ hip, knee });
    }
    // torso: a lathed coat that flares a little below the waist
    this.chest = new THREE.Group(); this.chest.position.y = .92; body.add(this.chest);
    const cl = L.coatLen || .6;
    const prof = [[0, -cl], [.2, -cl], [.21, -cl * .5], [.19, 0], [.2, .2], [.24, .4], [.22, .5], [.14, .56], [.07, .6], [0, .6]];
    const torso = mk(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), 28), coat, this.chest);
    torso.scale.z = .68;
    if (L.apron) { const a = mk(new THREE.PlaneGeometry(.32, .62), std(L.apron, { side: THREE.DoubleSide }), this.chest, 0, .02, .15); }
    // arms
    this.arms = [];
    for (const sd of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(sd * .23, .49, 0); this.chest.add(sh);
      mk(limbGeometry(.055, .045, .3), coat, sh);
      const el = new THREE.Group(); el.position.y = -.31; sh.add(el);
      mk(limbGeometry(.045, .038, .27), coat, el);
      const hand = mk(new THREE.SphereGeometry(1, 12, 10), skin, el, 0, -.31, .01); hand.scale.set(.045, .06, .03);
      this.arms.push({ sh, el, hand });
    }
    // neck and head
    mk(new THREE.CylinderGeometry(.05, .055, .1, 14), skin, this.chest, 0, .64, 0);
    this.head = new THREE.Group(); this.head.position.y = .79; this.chest.add(this.head);
    const hd = mk(new THREE.SphereGeometry(1, 24, 18), skin, this.head); hd.scale.set(.1, .125, .112);
    const jaw = mk(new THREE.SphereGeometry(1, 18, 12), skin, this.head, 0, -.055, .02); jaw.scale.set(.08, .07, .085);
    const nose = mk(new THREE.SphereGeometry(1, 10, 8), skin, this.head, 0, -.01, .112); nose.scale.set(.016, .03, .022);
    for (const sd of [-1, 1]) {
      const eye = mk(new THREE.SphereGeometry(.012, 10, 8), std('#1a1410', { roughness: .2 }), this.head, sd * .038, .02, .095);
      const brow = mk(new THREE.BoxGeometry(.045, .008, .01), hair, this.head, sd * .04, .05, .1);
      const ear = mk(new THREE.SphereGeometry(1, 10, 8), skin, this.head, sd * .1, 0, 0); ear.scale.set(.015, .03, .022);
    }
    if (L.glasses) for (const sd of [-1, 1]) { const g = mk(new THREE.TorusGeometry(.026, .004, 6, 16), std('#1d1d1d'), this.head, sd * .04, .02, .108); }
    if (L.beard) { const b = mk(new THREE.SphereGeometry(1, 16, 10), hair, this.head, 0, -.07, .035); b.scale.set(.085, .065, .08); }
    // hair
    const hs = L.hairStyle;
    const cap = mk(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * (hs === 'long' || hs === 'bob' ? .62 : .5)), hair, this.head, 0, .012, -.005);
    cap.scale.set(.108, .132, .12);
    if (hs === 'bun') { const bn = mk(new THREE.SphereGeometry(.05, 14, 10), hair, this.head, 0, .1, -.08); }
    if (hs === 'long') { const lg = mk(new THREE.CapsuleGeometry(.09, .2, 6, 14), hair, this.head, 0, -.12, -.05); lg.scale.set(1.15, 1, .6); }
    if (hs === 'bob') { const lg = mk(new THREE.SphereGeometry(1, 18, 12), hair, this.head, 0, -.03, -.02); lg.scale.set(.12, .11, .115); }
    if (L.hat) { mk(new THREE.CylinderGeometry(.15, .15, .01, 24), std(L.hat), this.head, 0, .1, 0); mk(new THREE.CylinderGeometry(.095, .1, .1, 20), std(L.hat), this.head, 0, .15, 0); }
    if (L.cap) { const c = mk(new THREE.SphereGeometry(.11, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(L.cap), this.head, 0, .05, 0); mk(new THREE.BoxGeometry(.12, .01, .08), std(L.cap), this.head, 0, .06, .12); }
    if (L.scarf) { const sc = mk(new THREE.TorusGeometry(.085, .035, 10, 20), std(L.scarf, { roughness: .95 }), this.chest, 0, .6, 0); sc.rotation.x = Math.PI / 2; sc.scale.set(1, .8, 1); }
    if (L.bag) {
      const bag = mk(new THREE.BoxGeometry(.3, .25, .08), std(L.bag, { roughness: .5 }), this.chest, .22, -.05, .02);
      const strap = mk(new THREE.TorusGeometry(.33, .01, 6, 24, Math.PI * .8), std(L.bag), this.chest, .05, .25, 0); strap.rotation.set(0, Math.PI / 2, -1.1);
    }
  }

  get eye() { const s = this.look.height || 1; return this.root.position.clone().add(new THREE.Vector3(0, 1.62 * s - this.crouch * .5, 0)); }
  get facing() { const a = this.yaw + this.headYaw; return new THREE.Vector3(Math.sin(a), 0, Math.cos(a)); }

  setPath(pts, loop = false) { this.path = pts; this.pi = 0; this.loop = loop; this.wait = 0; }

  // How well does this person see Pépin right now? 0 = not at all, up to about 1.
  sees(player, world) {
    if (player.hidden || this.blind) return 0;
    const cp = player.pos.clone(); cp.y += player.sneaking ? .1 : .16;
    const e = this.eye, to = cp.clone().sub(e);
    const flat = Math.hypot(to.x, to.z);
    if (flat > this.range) return 0;
    const f = this.facing;
    const ang = Math.acos(clamp((to.x * f.x + to.z * f.z) / Math.max(flat, 1e-3), -1, 1));
    const near = flat < .9;  // right at their feet they'd notice anyway
    if (ang > this.fov / 2 && !near) return 0;
    if (!world.lineClear(e, cp)) return 0;
    let v = (1 - flat / this.range) * 1.4 + .25;
    if (player.sneaking) v *= .5;
    if (player.speed < .1) v *= .7;
    if (ang > this.fov / 3) v *= .6;
    return clamp(v, 0, 1.4);
  }

  update(dt) {
    // follow the path
    let moving = false;
    if (this.path.length && this.state !== 'catch' && this.state !== 'frozen') {
      const p = this.path[this.pi];
      if (this.wait > 0) { this.wait -= dt; }
      else {
        const pos = this.root.position, dx = p.x - pos.x, dz = p.z - pos.z, d = Math.hypot(dx, dz);
        if (d < .06) {
          if (p.wait) this.wait = p.wait;
          if (p.face != null) this.faceTo = p.face * Math.PI / 180;
          if (p.fn) p.fn(this);
          this.pi++;
          if (this.pi >= this.path.length) { if (this.loop) this.pi = 0; else { this.path = []; this.pi = 0; } }
        } else {
          const sp = (p.speed || this.walk || 1.25) * (this.state === 'look' ? 0 : 1);
          const step = Math.min(d, sp * dt);
          pos.x += dx / d * step; pos.z += dz / d * step;
          const want = Math.atan2(dx, dz);
          this.yaw += angDiff(this.yaw, want) * clamp(dt * 7, 0, 1);
          moving = sp > 0; this.speed = sp;
        }
      }
    }
    if (!moving) this.speed = 0;
    if (!moving && this.faceTo != null) this.yaw += angDiff(this.yaw, this.faceTo) * clamp(dt * 4, 0, 1);
    // head: glance around when idle, or look at a target
    this.scan += dt;
    if (this.lookAt) {
      const d = this.lookAt.clone().sub(this.root.position);
      this.headTarget = clamp(angDiff(this.yaw, Math.atan2(d.x, d.z)), -1.2, 1.2);
    } else if (this.scanAmp) this.headTarget = Math.sin(this.scan * (this.scanRate || .6)) * this.scanAmp;
    else this.headTarget = 0;
    this.headYaw += (this.headTarget - this.headYaw) * clamp(dt * 3, 0, 1);
    this.root.rotation.y = this.yaw;
    this.head.rotation.y = this.headYaw;
    // walk cycle
    const sw = moving ? 1 : 0;
    this.walkT += dt * this.speed * 3.6;
    const ph = this.walkT;
    this.legs[0].hip.rotation.x = Math.sin(ph) * .45 * sw - this.crouch * 1.3;
    this.legs[1].hip.rotation.x = -Math.sin(ph) * .45 * sw - this.crouch * 1.3;
    this.legs[0].knee.rotation.x = Math.max(0, -Math.cos(ph)) * .6 * sw + this.crouch * 2.2;
    this.legs[1].knee.rotation.x = Math.max(0, Math.cos(ph)) * .6 * sw + this.crouch * 2.2;
    this.body.position.y = Math.abs(Math.sin(ph)) * .025 * sw - this.crouch * .38;
    this.chest.rotation.x = this.crouch * .6;
    for (let i = 0; i < 2; i++) {
      const a = this.arms[i];
      const sgn = i ? 1 : -1;
      a.sh.rotation.x = Math.sin(ph) * .35 * sw * sgn - this.reach * (1.1 + this.crouch * .3);
      a.sh.rotation.z = -sgn * (.08 + this.reach * .15);
      a.el.rotation.x = -.15 - this.reach * .3 - (this.carry ? 1.2 : 0);
    }
    if (this.carry) { this.arms[0].sh.rotation.x = -.6; this.arms[1].sh.rotation.x = -.6; }
  }
}
