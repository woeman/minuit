// The people of Paris: they walk, sit, look around, talk and notice cats.
// Their bodies come from art/people/ (see people.js); this file moves them.
import * as THREE from 'three';
import { loadPerson, loadBaguette, preloadPeople } from './people.js';
import { MOODS, MOVES, HANDS, MANNERS, MUMBLE, acting, lips, at as curveAt } from './acting.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const ease = (now, to, rate, dt) => now + (to - now) * (1 - Math.exp(-rate * dt));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const DEG = Math.PI / 180, X = V(1), Y = V(0, 1), Z = V(0, 0, 1), DOWN = V(0, -1);

// Who's who. height only sets where their eyes are; the bodies are built to size.
// hands: what they do while sitting. phone: holds one while looking down. baguette: never without it. What Théo wears is in wardrobe.js.
export const PEOPLE = {
  owner: { name: 'Théo', hands: 'desk', baguette: true },
  concierge: { name: 'Mme Lefèvre', height: .93, hands: 'desk' },
  resident: { name: 'M. Garnier', height: 1.04 },
  mother: { name: 'Camille', height: .96 },
  postman: { name: 'le facteur' },
  commuter: { name: 'une passante', height: .97 },
  student: { name: 'un étudiant', phone: true },
  child: { name: 'Lucas', height: .62, scale: .88 },
  driver: { name: 'le chauffeur', hands: 'wheel' },
  colleague: { name: 'Inès', hands: 'desk' },
  // from the other escape attempts; later: not fetched until their level is
  baker: { name: 'le boulanger', later: true },
  seller: { name: 'la boulangère', height: .93, later: true },
  agent: { name: 'l’agente', later: true },
  busker: { name: 'l’accordéoniste', height: .98, hands: 'desk', later: true },
  waitress: { name: 'la serveuse', height: .97, later: true },
  coachman: { name: 'M. Dubreuil', height: 1.01, later: true },
  porter: { name: 'le bagagiste', height: 1.03, later: true },
};

// One step of a normal adult walk, from heel strike to heel strike, every 5% of the way.
// Joint angles in degrees, close to the averages measured in gait studies: + bends the hip and knee, + lifts the toes.
const GAIT = {
  hip: [25, 24, 21, 16, 11, 6, 1, -3, -7, -10, -11, -9, -3, 6, 15, 22, 27, 30, 30, 28],
  knee: [4, 11, 16, 17, 15, 11, 8, 5, 4, 6, 12, 24, 40, 54, 61, 58, 46, 29, 12, 3],
  ankle: [0, -5, -4, 0, 3, 5, 7, 8, 10, 10, 5, -8, -17, -15, -8, -2, 1, 2, 2, 1],
};
const curve = (k, t) => { // smooth, endless curve through the points
  const a = GAIT[k], n = a.length, x = ((t % 1) + 1) % 1 * n, i = Math.floor(x), f = x - i;
  const p0 = a[(i + n - 1) % n], p1 = a[i], p2 = a[(i + 1) % n], p3 = a[(i + 2) % n];
  return (p1 + .5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)))) * DEG;
};

// How they hold a telephone: it lies across straight fingers with the thumb over its edge, so nothing goes through it.
// at: from the shoulder's height, for the hand; the rest as for a gesture. selfie: at arm's length, looking back at them.
const PHONE = {
  read: { at: [-.14, -.17, .30], elbow: [-1, -.6, -.1], turn: -1.75, bend: 0 }, selfie: { at: [-.24, .10, .48], elbow: [-1, -.5, 0], turn: -.9, bend: -.8 }, snap: { at: [-.45, -.34, .40], elbow: [-1, -.6, 0], turn: -.5, bend: 0, curl: .9 },
  curl: -.2, lies: V(.0445, -.036, .014), turned: Q().setFromEuler(new THREE.Euler(1.3, 1.67, 0, 'ZXY')), thumb: Q().setFromUnitVectors(V(.76, -.36, .54).normalize(), V(.58, -.8, .25).normalize()),
};
// Whoever says a line moves their lips and acts it out (called with the ids used in lines.js).
// Called again without the line, once it is known how long it really takes, it starts the same line over at that length.
const talking = new Map();
export function speak(id, secs, line = null) {
  const e = talking.get(id);
  if (line?.fr) talking.set(id, { ...acting(line), lips: lips(line.fr), secs, t: 0, n: 0, beat: 0, i: 0, by: null });
  else if (e && e.t < e.secs) { e.secs = secs; e.t = e.beat = e.i = 0; }
  else talking.set(id, { face: null, moves: [], lips: MUMBLE, secs, t: 0, n: 0, beat: 0, i: 0, by: null });
}
const POSTURE = ['nod', 'turn', 'tilt', 'clav', 'lean', 'twist', 'swell', 'gx', 'gy'];
const FACE = ['blink', 'squint', 'wide', 'browUpL', 'browUpR', 'browIn', 'browDown', 'smile', 'frown', 'open', 'pout', 'ee', 'press', 'puff', 'sneer'];
const PARTS = [...POSTURE, ...FACE];

if (typeof window !== 'undefined') addEventListener('load', () => setTimeout(() => preloadPeople(Object.keys(PEOPLE).filter(k => !PEOPLE[k].later)), 1200));

export class Human {
  constructor(look = PEOPLE.resident) {
    this.look = look;
    this.id = Object.keys(PEOPLE).find(k => PEOPLE[k] === look) || 'resident';
    this.root = new THREE.Group(); this.root.userData.dynamic = this.root.userData.mover = true;   // see look.js
    this.speed = 0; this.yaw = 0;
    this.path = []; this.pi = 0; this.wait = 0; this.loop = false;
    this.headYaw = 0; this.headTarget = 0; this.scan = 0;
    this.fov = 70 * Math.PI / 180; this.range = 6;
    this.meter = 0; this.alert = 0; this.state = 'idle';
    this.say = null; this.carry = null; this.held = null;   // held: a small flat thing he looks at in his right hand
    this.crouch = 0; this.reach = 0; this.selfie = false; this.glass = V();   // selfie: holds the phone out and looks into it ('snap': we are the phone)
    this.stoop = 0;       // sitting: how far they lean down to look at the floor, 0 to 1
    this.seat = .47;      // height of what they sit on
    this.grip = null;     // a point in the world the nearest hand holds on to, such as a pole
    // Other things hang on these two. head.rotation.x is also how a level makes someone look down.
    this.body = new THREE.Group(); this.root.add(this.body);
    this.chest = new THREE.Group(); this.chest.position.y = 1.05; this.body.add(this.chest);
    this.head = new THREE.Group();
    // slow-moving amounts, so nothing ever snaps
    this.k = { walk: 0, sit: 0, bend: 0, reach: 0, carry: 0, look: 0, phone: 0, selfie: 0, held: 0, grip: 0, amp: 1, loaf: 0, talk: 0, stoop: 0 };
    this.mood = null;     // a face from acting.js to keep on, whatever happens (null: up to them)
    this.moves = []; this.mien = {}; this.act = {}; this.lip = [0, 0, 0, 0]; this.beat = 0; this.habit = 3 + Math.random() * 6; this.smack = 2.5;
    this.phase = Math.random(); this.age = Math.random() * 60; this.blinkT = 1 + Math.random() * 3; this.blink = 0;
    this.gaze = { x: 0, y: 0, t: 0, tx: 0, ty: 0 }; this.headPitch = 0; this.first = true;
    loadPerson(this.id).then(m => { if (m) this._wear(m); }).catch(err => console.warn('person', this.id, err));
    if (look.baguette) loadBaguette().then(b => { if (b) { this.loaf = b; b.visible = !!this.B; this.body.add(b); this.first = true; } }).catch(err => console.warn('baguette', err));
  }

  // Take the loaded body: learn its bones and how it stands, so any body can use the same movements.
  _wear(model) {
    this.model = model; model.scale.setScalar(1); this.body.scale.setScalar(this.look.scale || 1); this.body.add(model);
    const B = this.B = {}, R = this.R = {}; this.par = {}; this.morphs = [];
    model.updateMatrixWorld(true);
    model.traverse(o => {
      if (o.isBone) { B[o.name] = o; if (o.parent?.isBone) this.par[o.name] = o.parent.name; }
      if (o.isMesh && o.morphTargetDictionary) this.morphs.push(o);
    });
    for (const n in B) { R[n] = V(); for (let o = B[n]; o?.isBone; o = o.parent) R[n].add(o.position); }
    this.q = {}; this.p = {}; for (const n in B) { this.q[n] = Q(); this.p[n] = V(); }
    // turns that bring the modelling pose (arms and legs apart) to straight down
    const to = (a, b, d = DOWN) => Q().setFromUnitVectors(R[b].clone().sub(R[a]).normalize(), d);
    this.fix = {};
    for (const s of 'LR') {
      const f = this.fix[s] = { arm: to('arm' + s, 'fore' + s), fore: to('fore' + s, 'hand' + s), hand: to('hand' + s, 'fing' + s), thigh: to('thigh' + s, 'shin' + s), shin: to('shin' + s, 'foot' + s) };
      const t = R['toes' + s].clone().sub(R['foot' + s]); f.foot = Q().setFromAxisAngle(Y, -Math.atan2(t.x, t.z) + (s === 'L' ? 1 : -1) * 7 * DEG);
    }
    const len = (a, b) => R[a].distanceTo(R[b]);
    this.len = { arm: len('armL', 'foreL'), fore: len('foreL', 'handL'), thigh: len('thighL', 'shinL'), shin: len('shinL', 'footL') };
    // how far one full stride carries this body, so feet don't slide
    const z = t => Math.sin(curve('hip', t)) * this.len.thigh + Math.sin(curve('hip', t) - curve('knee', t)) * this.len.shin;
    this.stride = (z(.08) - z(.5)) / .42;
    if (this.look.phone) this._phone();
    if (this.loaf) this.loaf.visible = true;
    this.first = true; this._pose(0, false);
  }
  _phone() {
    const g = new THREE.Mesh(new THREE.BoxGeometry(.072, .148, .008), new THREE.MeshStandardMaterial({ color: '#15161a', roughness: .25, metalness: .3 }));
    const s = new THREE.Mesh(new THREE.PlaneGeometry(.066, .14), new THREE.MeshStandardMaterial({ color: '#0b0d12', emissive: '#b9cbe6', emissiveIntensity: .7, roughness: .1 })); s.position.z = .0045; g.add(s);
    g.castShadow = true; g.visible = false; this.phone = g; this.body.add(g);
  }

  get eye() { const s = this.look.height || 1; return this.root.position.clone().add(new THREE.Vector3(0, 1.62 * s - this.crouch * .5 + (this.eyeUp || 0), 0)); }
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
    if (this.selfie === true && this.k.selfie > .3) this.lookAt = this.glass; else if (this.lookAt === this.glass) this.lookAt = null;
    if (this.lookAt) {
      const d = this.lookAt.clone().sub(this.root.position);
      this.headTarget = clamp(angDiff(this.yaw, Math.atan2(d.x, d.z)), -1.2, 1.2);
    } else if (this.scanAmp) this.headTarget = Math.sin(this.scan * (this.scanRate || .6)) * this.scanAmp;
    else this.headTarget = 0;
    this.headYaw += (this.headTarget - this.headYaw) * clamp(dt * 3, 0, 1);
    this.root.rotation.y = this.yaw;
    this._pose(dt, moving);
  }

  // ---------- acting ----------
  // Make a move from acting.js. If both this and the last one need hands, the last one gives way.
  play(name) {
    const m = MOVES[name]; if (!m) return;
    for (const o of this.moves) if (m.hands && o.m.hands || o.m === m) o.off = true;
    this.moves.push({ m, t: 0, w: 1, side: 0 });
  }
  // What they feel like and what they are doing about it, added up into this.act.
  _feel(dt, now, moving, down) {
    const k = this.k, C = this.act, F = this.mien, me = MANNERS[this.id] || MANNERS.resident, owner = this.id === 'owner';
    const e = talking.get(this.id); let said = null;
    if (e) {
      // if there are two of them about, whoever has just noticed something is the one speaking
      if (!e.by || !e.by.root.visible || this.busy && !e.by.busy && e.t < .3) e.by = this;
      if (e.by === this) {
        e.t += dt; if (e.t < e.secs + 1.1) said = e;
        for (let m; (m = e.moves[e.n]) && e.t >= m[1] * e.secs; e.n++) this.play(m[0]);
      }
    }
    const holding = owner && !!this.carry, seen = this.meter > .15;
    let mood = this.mood || said?.face;
    if (!mood) mood = holding ? 'delighted' : seen ? (this.meter > .42 ? 'wary' : 'puzzled') : this.glance > 0 ? 'puzzled' : owner && this.reach > .3 ? 'fond' : me.face;
    const want = MOODS[mood] || MOODS.calm;
    for (const n of PARTS) F[n] = now ? want[n] || 0 : ease(F[n] || 0, want[n] || 0, want.wide > .5 ? 14 : 6, dt);
    for (const n of PARTS) C[n] = F[n];

    // alone with their thoughts
    if (this.meter > .42 && !this.wondered) { this.wondered = true; if (!moving && !said) this.play('crane'); } else if (this.meter < .1) this.wondered = false;
    if (!said && !moving && !holding && !seen && !this.busy && !this.reach && k.bend < .1) {
      this.habit -= dt;
      if (this.habit < 0) { this.habit = 6 + Math.random() * 9; const h = me.habits[Math.floor(Math.random() * me.habits.length)]; if (down < .3 || !MOVES[h].nod) this.play(h); }
    }
    // Théo cannot leave the cat alone
    if (holding) { this.smack -= dt; if (this.smack < 0 && !(said && said.t < said.secs)) { this.smack = 3 + Math.random() * 3; this.play('smack'); } }

    for (const o of this.moves) {
      o.t += dt; if (o.off) o.w = Math.max(0, o.w - dt * 5);
      for (const n of PARTS) if (o.m[n]) C[n] += curveAt(o.m[n], o.t) * o.w;
    }
    this.moves = this.moves.filter(o => o.t < o.m.secs && o.w > 0);

    // lips and beats
    const L = this.lip, on = said && said.t < said.secs; k.talk = now ? 0 : ease(k.talk, on ? 1 : 0, 10, dt);
    let shape = null;
    if (on) {
      const S = said.lips.out, B = said.lips.beats, u = said.t / said.secs / .94;
      while (said.i < S.length - 1 && S[said.i + 1][0] <= u) said.i++;
      shape = u < 1 ? S[said.i] : null;
      while (said.beat < B.length && B[said.beat] <= u) { said.beat++; this.beat = 1; }
    }
    for (let i = 0; i < 4; i++) L[i] = ease(L[i], shape ? shape[i + 1] : 0, 24, dt);
    this.beat = Math.max(0, this.beat - dt * 2.6);
    const hit = Math.sin(Math.min(1, this.beat) * Math.PI);
    C.nod += hit * .045; C.browUpL += hit * .3; C.browUpR += hit * .3;
    // speech and feelings share one mouth
    const own = 1 - clamp(C.pout + C.puff, 0, 1), T = k.talk;
    C.smile *= 1 - .25 * T; C.frown *= 1 - .6 * T; C.open = Math.max(C.open * (1 - .5 * T), L[0] * .85 * own); C.pout = Math.max(C.pout, L[1] * own); C.ee += L[2] * .8 * own; C.press = C.press * (1 - T) + L[3] * own;
    return said;
  }
  // The hand that is free for a gesture: the right one unless it has something in it.
  _spare() {
    const g = this.grip ? (this.body.worldToLocal(this.grip.clone()).x > 0 ? 'L' : 'R') : '', l = this.loaf ? (g === 'L' ? 'R' : 'L') : '';
    return s => s !== g && s !== l && !(s === 'R' && (this.held || this.k.phone > .3));
  }

  // ---------- moving the body ----------
  // Everything is worked out in the body's own space (feet at 0, facing +z), then handed to the bones.
  _set(n, q) { // turn bone n to q and put it where its parent carries it
    this.q[n].copy(q);
    const pa = this.par[n];
    if (pa) this.p[n].copy(this.R[n]).sub(this.R[pa]).applyQuaternion(this.q[pa]).add(this.p[pa]);
  }
  // Two-bone reach: turns for the upper and lower part so the end lands on target; pole is where the joint points.
  _reach(from, target, pole, l1, l2, side) {
    const d = target.clone().sub(from), D = clamp(d.length(), Math.abs(l1 - l2) + .02, (l1 + l2) * .998); d.normalize();
    const perp = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
    const a = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), h = Math.sqrt(1 - a * a);
    const d1 = d.clone().multiplyScalar(a).addScaledVector(perp, h);
    const d2 = d.clone().multiplyScalar(D).addScaledVector(d1, -l1).normalize();
    const ax = V().crossVectors(d, perp).multiplyScalar(side).normalize(), m = new THREE.Matrix4();
    const turn = dir => { const y = dir.clone().negate(); return Q().setFromRotationMatrix(m.makeBasis(ax, y, V().crossVectors(ax, y))); };
    return [turn(d1), turn(d2)];
  }

  // Where the baguette is: under the arm, or, when his hands are full or he sits down, up against the shoulder in the crook of it.
  _holdLoaf(k, p, q0) {
    const left = !(this.grip && this.body.worldToLocal(this.grip.clone()).x > 0), sd = left ? 1 : -1, side = left ? 'L' : 'R';
    const at = p['arm' + side], place = (x, y, z) => V(sd * x, y, z).applyQuaternion(q0).add(at), u = smooth(0, 1, k.loaf);
    const under = Q().setFromUnitVectors(Y, V(sd * .12, .55, 1).normalize()), up = Q().setFromUnitVectors(Y, V(sd * .20, 1, -.10).normalize());
    const turn = q0.clone().multiply(under.slerp(up, u));
    const mid = place(.065, -.13, .09 + .05 * k.sit).lerp(place(.03, .03, .125), u);
    this.loaf.position.copy(mid); this.loaf.quaternion.copy(turn);
    // the hand holds the paper from below, a little in front of the elbow
    return { side, hand: V(sd * .01, .09 - .27 * u, 0).applyQuaternion(turn).add(mid).add(V(0, -.055 * (1 - u), .02 * u)) };
  }

  _pose(dt, moving) {
    const k = this.k, t = this.age += dt, now = this.first;
    const go = (n, to, rate) => { k[n] = now ? to : ease(k[n], to, rate, dt); };
    const sitting = !moving && this.crouch >= .3;
    go('walk', moving ? 1 : 0, 7); go('sit', sitting ? 1 : 0, 3.2); go('bend', sitting ? 0 : this.crouch / .25, 3.5);
    go('reach', this.reach, 4); go('stoop', this.stoop, 3); go('carry', this.carry ? 1 : 0, 5); go('grip', this.grip ? 1 : 0, 4);
    go('amp', clamp(Math.sqrt((this.speed || 1.1) / 1.35), .55, 1.2), 4);
    const down = this.head.rotation.x; this.headPitch = now ? down : ease(this.headPitch, down, 4, dt);
    go('loaf', this.carry || (sitting && this.look.hands !== 'desk') ? 1 : 0, 5);
    go('held', this.held ? 1 : 0, 4);
    go('phone', (this.selfie || this.look.phone && down > .3) && !moving && !this.grip ? 1 : 0, 3.5); go('selfie', this.selfie ? 1 : 0, 4);
    if (!this.B) return;
    if (this.selfie && !this.phone) this._phone();
    if (!this.root.visible && !now) return;
    const { R, q, p, fix, len } = this, E = new THREE.Euler();
    const turn = (x, y = 0, z = 0) => Q().setFromEuler(E.set(x, y, z, 'YXZ'));
    this.phase = (this.phase + dt * this.speed / (this.stride * k.amp * (this.look.scale || 1))) % 1;
    const w = k.walk, A = k.amp * w, ph = this.phase, c = Math.cos(ph * Math.PI * 2), s1 = Math.sin(ph * Math.PI * 2);
    this._feel(dt, now, moving, down); const C = this.act, hug = this.id === 'owner' ? k.carry : 0;
    const breath = Math.sin(t * 1.55) + C.swell * 3, idle = (1 - w) * (1 - k.sit);
    const sway = Math.sin(t * .37) * .6 + Math.sin(t * .23 + 1) * .4 + hug * Math.sin(t * 1.7) * 1.3;            // shifting weight from foot to foot, or rocking the cat

    // hips and back. The left heel lands at phase 0, the right one at .5.
    const drop = k.bend * .17;
    const hip = V(s1 * .018 * A + sway * .016 * idle, R.hips.y, -.045 * k.bend + -.03 * k.sit);
    const seatY = (this.seat + .095) / (this.look.scale || 1) + (R.hips.y - R.thighL.y);
    hip.y += (seatY - hip.y) * k.sit - drop;
    this.p.hips.copy(hip);
    this._set('hips', turn(.03 * A + k.bend * .35 - k.sit * .12, -c * .075 * A, -s1 * .045 * A - sway * .02 * idle));
    this.p.hips.copy(hip);
    const lean = k.bend * .55 + k.sit * (this.look.hands ? .16 : .05) + k.carry * -.05 + k.stoop * .95 + C.lean - C.swell * .035, yaw = this.headYaw;
    this._set('spine', turn(.02 * A + lean * .5, c * .03 * A + yaw * .06 + C.twist * .5, s1 * .02 * A + sway * .012 * idle));
    this._set('chest', turn(.03 * A + lean + breath * .006, c * .07 * A + yaw * .14 + C.twist, s1 * .012 * A - sway * .008 * idle));
    const q0 = q.chest;

    // head and eyes
    let pitch = this.headPitch;
    if (this.lookAt) { const e = this.lookAt.clone().sub(this.root.position); e.y -= p.chest.y + .35; k.look = now ? 0 : ease(k.look, clamp(Math.atan2(-e.y, Math.hypot(e.x, e.z)), -.5, .75), 4, dt); }
    else k.look = ease(k.look, 0, 4, dt);
    pitch += k.look * .7 + Math.sin(t * .61) * .015 + (sitting && this.look.hands === 'desk' && !this.lookAt && !this.scanAmp ? .16 : 0) + C.nod + hug * .12;
    const hy = yaw + Math.sin(t * .43 + 2) * .02 + C.turn, hq = turn(pitch, hy, Math.sin(t * .31) * .015 - hy * .06 - C.tilt * 1.3 - hug * .06);
    this._set('neck', turn(lean * .5 + pitch * .35, hy * .5, -C.tilt * .4));
    this._set('head', hq); this._set('jaw', hq);
    const G = this.gaze; G.t -= dt;
    if (G.t <= 0) { G.t = .5 + Math.random() * 2.2; G.tx = (Math.random() - .5) * (this.lookAt ? .06 : .35); G.ty = (Math.random() - .5) * (this.lookAt ? .04 : .12) + (down > .3 ? .18 : 0); }
    G.x = ease(G.x, G.tx + clamp(angDiff(this.headYaw, this.headTarget), -.4, .4), 25, dt); G.y = ease(G.y, G.ty, 25, dt);
    const eq = hq.clone().multiply(turn(G.y + C.gy + k.look * .3, G.x + C.gx));
    this._set('eyeL', eq); this._set('eyeR', eq);

    // legs
    for (const s of 'LR') {
      const f = fix[s], sd = s === 'L' ? 1 : -1, at = ph + (s === 'L' ? 0 : .5), T = 'thigh' + s, S = 'shin' + s, F = 'foot' + s;
      const h = curve('hip', at) * A, kn = curve('knee', at) * (.3 + .7 * k.amp) * w + .05 * (1 - w), an = curve('ankle', at) * A;
      const out = turn(0, 0, sd * .035 * (1 - w) + sd * .012 * w);
      let a = turn(-h - .025 * (1 - w)).multiply(out), b = turn(kn - h - .025 * (1 - w)).multiply(out); let foot = turn(kn - h - an, 0, 0);
      if (w < 1) foot.slerp(Q(), 1 - w);
      this._set(T, a);
      const low = Math.max(k.sit, Math.min(1, k.bend * 3));
      if (low > .001) { // sitting or bending: the feet choose where they are and the knees follow
        const ankle = R[F].y, goal = V(sd * (.105 + .02 * k.bend), ankle, -.02);
        const hang = p[T].y - len.shin * .96, sitY = hang > ankle + .1 ? hang : ankle;
        goal.lerp(V(sd * .11, sitY, p[T].z + len.thigh * .97 + (s === 'L' ? .03 : -.05)), k.sit);
        const [u, l] = this._reach(p[T], goal, V(sd * .12, .25 * k.sit, 1), len.thigh, len.shin, -1);
        a.slerp(u, low); b.slerp(l, low); foot.slerp(turn(sitY > ankle + .02 ? .35 * k.sit : 0), low);
      }
      this._set(T, a.multiply(f.thigh)); this._set(S, b.multiply(f.shin)); this._set(F, foot.clone().multiply(f.foot));
      // the toes stay flat while the heel lifts, and swing with the foot in the air
      const tip = Math.max(0, kn - h - an) * w, u = ((at % 1) + 1) % 1;
      this._set('toes' + s, turn(-tip * (u > .35 && u < .66 ? .85 : .1)).multiply(q[F]));
    }
    // stand on whichever foot is lowest
    if (k.sit < .99) {
      let low = 9;
      for (const s of 'LR') {
        const F = 'foot' + s, h = R[F].y, inv = fix[s].foot.clone().invert();
        for (const [z, base] of [[-.055, F], [.0, 'toes' + s], [.07, 'toes' + s]]) {
          const o = V(0, -R[base].y, z).applyQuaternion(inv).applyQuaternion(q[base]); low = Math.min(low, p[base].y + o.y);
        }
      }
      const up = -low * (1 - k.sit); for (const n in p) p[n].y += up;
    }

    // arms
    const shoulder = p.armL.y, ahead = turn(0, yaw * .14), S = this.look.scale || 1;
    const loaf = this.loaf && this._holdLoaf(k, p, q0), free = s => !loaf || loaf.side !== s;
    const spare = this.moves.length ? this._spare() : null, size = (len.arm + len.fore) / .53, eyes = p.eyeL.clone().lerp(p.eyeR, .5);
    for (const o of this.moves) if (o.m.hands === 'one' && !o.side) o.side = spare('R') ? 'R' : 'L';
    for (const s of 'LR') {
      const f = fix[s], sd = s === 'L' ? 1 : -1, at = ph + (s === 'L' ? .5 : 0);
      const c0 = q0.clone().slerp(Q(), .1);
      this._set('clav' + s, turn(0, 0, sd * (.02 + breath * .006 + k.reach * .05 + C.clav * .38)).premultiply(q0));
      const swing = Math.cos(at * Math.PI * 2 - .25) * .36 * A + .02 * w, bent = .16 + .06 * Math.sin(t * .5 + sd) + (.14 + .22 * Math.max(0, Math.cos(at * Math.PI * 2 - .25))) * w;
      let a = c0.clone().multiply(turn(-swing + .04 * (1 - w), 0, sd * (.09 + .015 * breath))), b = a.clone().multiply(turn(-bent, -sd * .15)), twist = -sd * .35 * (1 - w * .3), curl = .62, index = .5, bendHand = 0;
      const use = (amount, goal, pole, tw, cu, bh = 0, ix = cu) => {
        if (amount < .002) return;
        const [u, l] = this._reach(p['arm' + s], goal, pole, len.arm, len.fore, 1);
        a.slerp(u, amount); b.slerp(l, amount); twist += (tw - twist) * amount; curl += (cu - curl) * amount; index += (ix - index) * amount; bendHand += (bh - bendHand) * amount;
      };
      const z0 = p.chest.z;
      if (!free(s)) use(1, loaf.hand, V(sd * .8, -.75, -.5), sd * (2.8 - 1.3 * k.loaf), 1.6, .05);   // the arm the bread is under
      if (k.sit > .002) { // sitting: at a desk, at the wheel, or hands resting on the thighs
        const H = this.look.hands, y = p.thighL.y;
        if (H === 'desk') use(k.sit, V(sd * .17, y + .235 + Math.sin(t * 5.1 + sd * 2) * .003, p.hips.z + .43 + (s === 'L' ? .02 : 0)), V(sd * .7, -.6, -.4), -sd * 1.2, .35, .1);
        else if (H === 'wheel') use(k.sit, V(sd * .19, y + .34, p.hips.z + .47), V(sd * .7, -.8, 0), -sd * .7, 1.1);
        else if (free(s)) use(k.sit, V(sd * .10, y + .125, p.hips.z + .30), V(sd * .8, -.3, -.5), -sd * 1.2, .35);
      }
      if (k.phone > .002 && s === 'R') {
        const a = PHONE.read, b = this.selfie === 'snap' ? PHONE.snap : PHONE.selfie, u = k.selfie, mix = i => a.at[i] + (b.at[i] - a.at[i]) * u;
        use(k.phone, V(mix(0), shoulder + mix(1), z0 + mix(2)), V(...a.elbow).lerp(V(...b.elbow), u), a.turn + (b.turn - a.turn) * u, b.curl ?? PHONE.curl, a.bend + (b.bend - a.bend) * u);
      }
      if (k.reach > .002) {
        const both = k.sit < .5; // sitting people point with one hand
        const goal = this.lookAt ? this.body.worldToLocal(this.lookAt.clone().setY(this.lookAt.y + (both ? .12 : .45))) : V(0, shoulder - .28 - k.bend * .3, z0 + .5);
        goal.x += sd * .10; const from = p['arm' + s], d = goal.clone().sub(from); goal.copy(from).addScaledVector(d.normalize(), Math.min(goal.distanceTo(from) || 9, len.arm + len.fore - .02));
        if (!this.grip && (both ? free(s) : s === (this.held ? 'L' : 'R'))) use(Math.min(1, k.reach * (both ? 1 : 1.4)), goal, V(sd * .7, -.7, -.3), both ? -sd * .3 : 0, both ? .15 : .1);
      }
      if (k.held > .002 && s === 'R') use(k.held, V(-.13, shoulder - .12, z0 + .34), V(-.7, -1, -.1), -1.35, .5);
      if (k.grip > .002 && this.grip) { const goal = this.body.worldToLocal(this.grip.clone()); if ((goal.x > 0) === (s === 'L')) { goal.add(p['arm' + s].clone().sub(goal).setLength(.085)); use(k.grip, goal, V(sd * .5, -1, 0), -sd * .4, 1.45); } }
      if (k.carry > .002) use(k.carry, s === 'R' ? V(-.02, p.chest.y + .02, z0 + .30) : V(.05, p.chest.y - .10, z0 + .28), V(sd * .8, -.8, -.2), sd * 1.5, 1, .1);
      // gestures, with whichever hands have nothing better to do
      for (const o of this.moves) {
        const m = o.m; if (!m.hands || m.hands === 'one' && o.side !== s || !spare(s) || this.look.hands === 'wheel') continue;
        const h = curveAt(m.h, o.t) * o.w * (1 - Math.min(1, Math.max(k.reach * 2, k.carry, k.bend))); if (h < .002) continue;
        const H = HANDS[m.from], J = HANDS[m.to] || H, u = m.to ? curveAt(m.mix, o.t) : 0, mix = (a, b) => a + (b - a) * u;
        const spot = P => V(sd * P.p[0], P.p[1], P.p[2]).multiplyScalar(size).applyQuaternion(P.face ? q.head : q0).add(P.face ? eyes : p['arm' + s]);
        const goal = spot(H); if (u) goal.lerp(spot(J), u);
        if (m.shake) goal[m.shake[2]] += Math.sin(o.t * m.shake[1] * Math.PI * 2) * curveAt(m.shake[0], o.t);
        if (m.from === 'aim' && this.lookAt) goal.copy(this.body.worldToLocal(this.lookAt.clone())).sub(p['arm' + s]).setLength((len.arm + len.fore) * .93).add(p['arm' + s]);
        const pole = V(sd * mix(H.elbow[0], J.elbow[0]), mix(H.elbow[1], J.elbow[1]), mix(H.elbow[2], J.elbow[2])).applyQuaternion(q0);
        use(h, goal, pole, sd * mix(H.turn, J.turn), mix(H.curl, J.curl), mix(H.bend || 0, J.bend || 0), mix(H.index ?? H.curl, J.index ?? J.curl));
      }
      const Tw = x => Q().setFromAxisAngle(Y, x);
      this._set('arm' + s, a.clone().multiply(f.arm)); this._set('fore' + s, b.clone().multiply(Tw(twist * .55)).multiply(f.fore));
      const hb = b.clone().multiply(Tw(twist)).multiply(turn(0, 0, sd * (.06 + bendHand))); this._set('hand' + s, hb.clone().multiply(f.hand));
      if (s === 'R' && this.phone) { this.phone.position.copy(PHONE.lies).applyQuaternion(hb).add(p.fingR); this.phone.quaternion.copy(hb).multiply(PHONE.turned); }
      if (s === 'R' && this.held) { this.held.position.copy(p.fingR); this.held.quaternion.copy(hb).multiply(turn(0, 0, -.9)); }
      const fb = hb.clone().multiply(turn(0, 0, -sd * curl * .8)); this._set('fing' + s, fb.multiply(f.hand));
      this._set('tips' + s, hb.clone().multiply(turn(0, 0, -sd * curl * 2.0)).multiply(f.hand));
      const fist = this.B['point' + s] ? clamp((curl - 1) * 3, 0, 1) : 0;
      if (this.B['point' + s]) { const ib = hb.clone().multiply(turn(.45 * fist, 0, -sd * (index * .8 - .25 * fist))); this._set('point' + s, ib.multiply(f.hand)); this._set('ptip' + s, hb.clone().multiply(turn(.45 * fist, 0, -sd * (index * 2 - .25 * fist))).multiply(f.hand)); }
      const tq = turn((-.1 - curl * .2) * (1 - fist) + .9 * fist, sd * .4 * fist, sd * (.5 * fist - curl * .35 * (1 - fist)));
      if (s === 'R' && k.phone > .002) tq.slerp(PHONE.thumb, k.phone);
      this._set('thumb' + s, hb.clone().multiply(tq).multiply(f.hand));
    }

    // hand it all to the bones (each one turns relative to its parent)
    const inv = Q();
    for (const n in this.B) { const o = this.B[n], pa = this.par[n]; if (pa) o.quaternion.copy(inv.copy(q[pa]).invert().multiply(q[n])); else { o.position.copy(p[n]); o.quaternion.copy(q[n]); } }
    this.chest.position.copy(p.chest).y -= .12; this.chest.quaternion.copy(q0);
    if (this.phone) { this.phone.visible = k.phone > .3 && this.selfie !== 'snap'; if (this.selfie === true) this.body.localToWorld(this.glass.copy(this.phone.position)); }

    // the face
    this.blinkT -= dt; if (this.blinkT < 0) { this.blinkT = 1.8 + Math.random() * 4.5; this.blink = 1; }
    this.blink = Math.max(0, this.blink - dt * 6.5);
    const shut = Math.sin(Math.min(1, this.blink) * Math.PI), M = this.morphs;
    C.blink = Math.max(C.blink, shut, down > .3 || k.look > .35 ? .28 : 0) * (1 - .8 * clamp(C.wide, 0, 1) * (1 - shut));
    C.browUp = (C.browUpL + C.browUpR) / 2;     // people built before each brow could move alone
    for (const m of M) { const I = m.morphTargetInfluences, D = m.morphTargetDictionary; for (const n in D) I[D[n]] = clamp(C[n] || 0, 0, n === 'smile' ? 1.4 : 1); }
    this.first = false;
  }
}
