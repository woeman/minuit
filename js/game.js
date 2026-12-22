// The game itself: levels, Pépin, the camera, stealth, cutscenes, the mirror and the lost-and-found photo.
// It knows nothing about the page; main.js gives it a renderer and a ui object (tests give it stubs).
import * as THREE from 'three';
import { Cat, DEFAULT_LOOK, MIRROR_POSES } from './cat.js';
import { Player, CamRig } from './player.js';
import { Autopilot } from './autopilot.js';
import { LINES, WHO } from './lines.js';
import { tickChatter } from './chatter.js';
import * as home from './levels/home.js';
import * as lobby from './levels/lobby.js';
import * as street from './levels/street.js';
import * as busRide from './levels/bus.js';
import * as office from './levels/office.js';

const LEVELS = { home, lobby, street, bus: busRide, office };
export const ORDER = ['home', 'lobby', 'street', 'bus', 'office'];
const CAUGHT_LINE = {
  'Mme Lefèvre': 'caughtC', 'M. Garnier': 'caughtR', 'le facteur': 'caughtP', 'une passante': 'caughtS',
  'un étudiant': 'caughtStu', 'Camille': 'caughtM', 'Le serveur': 'caughtW', 'La marchande': 'caughtK',
  'Inès': 'caughtI', 'le chauffeur': 'caughtBusD',
};

export class Game {
  constructor({ renderer = null, ui, audio = null, input, low = false, aspect = 16 / 9 }) {
    this.renderer = renderer; this.ui = ui; this.audio = audio; this.input = input; this.low = low;
    this.camera = new THREE.PerspectiveCamera(55, aspect, .03, 600);
    this.rig = new CamRig(this.camera);
    this.cat = new Cat(this.loadLook());
    this.player = new Player(this.cat);
    this.time = 0; this.mode = 'title'; this.watch = false;
    this.anims = []; this.lineQ = []; this.lineT = 0; this.cut = null;
    this.stats = { caught: 0, start: 0, things: new Set() };
    this.huhSaid = new Set();
    this.heardLines = new Set();
    this.pendingLines = new Set();
  }

  loadLook() {
    try { return { ...DEFAULT_LOOK, ...JSON.parse(localStorage.getItem('minuit-look') || '{}') }; } catch { return { ...DEFAULT_LOOK }; }
  }
  saveLook() { try { localStorage.setItem('minuit-look', JSON.stringify(this.cat.look)); } catch { } }

  // ---------- levels ----------
  load(id, opts = {}) {
    this.cat.root.removeFromParent();
    if (this.level) this.dispose(this.level.scene);
    this.carrying = false;
    const L = LEVELS[id].build(this);
    this.level = L; this.levelId = id;
    L.scene.add(this.cat.root);
    const s = L.spawn; this.player.place(s.x, s.y, s.z, s.rot);
    this.player.locked = false; this.player.posed = false; this.player.hang = 0;
    this.rig.fixed = null; this.rig.snap(this.player);
    Object.assign(this.rig, { minD: .45, maxD: 2.6 });
    this.huhSaid.clear();
    for (const h of L.humans || []) h.meter = 0;
    this.ui.objective(L.objective);
    this.ui.meter(0);
    this.autopilot = this.watch ? new Autopilot(L.autopilot || []) : null;
    this.cut = null;
    if (opts.backdrop) { this.mode = 'title'; this.input.enabled = false; }
    else if (L.intro) this.cutscene(L.intro, true); else this.mode = 'play';
    this.ui.level(id);
    return L;
  }

  dispose(scene) {
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) for (const m of [].concat(o.material)) { for (const k in m) if (m[k] && m[k].isTexture && !m[k].userData.keep) { } m.dispose(); }
      if (o.isReflector || o.getRenderTarget) o.getRenderTarget?.().dispose?.();
    });
  }

  start(watch = false) {
    this.watch = watch; this.stats = { caught: 0, start: this.time, things: new Set() }; this.heardLines = new Set(); this.pendingLines = new Set(); this.extraSaid = {};
    this.ui.watch(watch);
    this.input.enabled = !watch;
    this.next('home', true);
  }

  next(id, instant = false) {
    if (this.switching) return;
    this.switching = true;
    this.ui.fade(1, instant ? 0 : .5, () => {
      this.load(id);
      this.switching = false;
      this.ui.fade(0, .6);
    });
  }

  // ---------- talking ----------
  say(key, opts = {}) {
    const line = typeof key === 'string' ? LINES[key] : key;
    if (!line) return;
    if (opts.only && !opts.only()) return;
    if (opts.quiet && (this.lineT > 0 || this.lineQ.length)) return;
    if (typeof key === 'string' && /^(pep|ppl|ear)\d+$/.test(key)) {
      if (this.heardLines.has(key) || this.pendingLines.has(key)) return;
      this.pendingLines.add(key);
      this.lineQ.push({ ...line, key });
    } else this.lineQ.push(line);
    if (this.lineT <= 0) this._nextLine();
  }
  hush(who) {
    this.lineQ = this.lineQ.filter(l => l.who !== who);
    for (const key of [...this.pendingLines]) if (LINES[key]?.who === who) this.pendingLines.delete(key);
    if (this.lineWho === who) {
      this.lineWho = null;
      this.lineT = 0;
      this._nextLine();
    }
  }
  _nextLine() {
    const l = this.lineQ.shift();
    if (!l) { this.ui.say(null); return; }
    if (l.key) { this.pendingLines.delete(l.key); this.heardLines.add(l.key); }
    this.lineWho = l.who;
    this.ui.say({ who: WHO[l.who] || l.who, fr: l.fr, en: l.en, cat: l.who === 'pepin' });
    this.lineT = Math.max(2.2, l.fr.length * .055 + 1);
    if (l.who === 'pepin' && Math.random() < .35) this.meow(true);
  }
  objective(o) { this.ui.objective(o); }
  sound(n) { this.audio?.play(n); }
  meow(quiet) {
    this.sound('meow');
    if (!quiet && !this.player.posed && this.mode === 'play') { this.player.posed = true; this.cat.setPose('meow', 9); setTimeout(() => { if (this.cat.poseName === 'meow') this.player.posed = false; }, 700); }
  }

  // ---------- cutscenes and camera shots ----------
  cutscene(steps, intro = false) {
    this.cut = { steps: steps.slice().sort((a, b) => a.t - b.t), t: 0, i: 0, intro };
    this.mode = 'cut';
    this.input.enabled = false;
    this.ui.cut(true);
  }
  endIntro() {
    if (!this.cut) return;
    this.cut.ended = true;
    this.mode = 'play'; this.rig.fixed = null; this.rig.snap(this.player);
    this.input.enabled = !this.watch; this.ui.cut(false);
  }
  skipCut() {
    if (!this.cut) return;
    // run the rest of the steps at once
    while (this.cut && this.cut.i < this.cut.steps.length) { const s = this.cut.steps[this.cut.i++]; s.fn(); }
    if (this.cut && !this.cut.ended && this.mode === 'cut') this.endIntro();
  }
  camShot(pos, target, o = {}) {
    const p = new THREE.Vector3(...pos), t = new THREE.Vector3(...target), slide = o.slide ? new THREE.Vector3(...o.slide) : new THREE.Vector3(.05, .02, 0);
    let k = 0;
    this.rig.fixed = (dt) => { k += dt; this.camera.position.copy(p).addScaledVector(slide, k * .12); this.camera.lookAt(t); };
  }
  anim(fn) { this.anims.push(fn); }
  posePlay(name, secs) {
    const P = this.player; P.posed = true; this.cat.setPose(name, 5);
    this.stats.things.add(name);
    clearTimeout(this._pt); this._pt = setTimeout(() => { if (this.mode !== 'mirror') P.posed = false; }, secs * 1000);
  }

  // ---------- the mirror ----------
  enterMirror() {
    const L = this.level; if (!L.mirrorSpot) return;
    this.mode = 'mirror';
    const P = this.player; P.posed = true; P.locked = true;
    P.place(L.mirrorSpot.x, 0, L.mirrorSpot.z, 180);
    this.cat.setPose('sit', 4);
    this.mirror = { orbit: .28, h: .44, d: .95, pose: 0, view: 'reflet' };
    const mz = L.mirrorSpot.z - .55;
    this.rig.fixed = (dt) => {
      const m = this.mirror, c = this.input.camera(), S = L.mirrorSpot;
      m.orbit = Math.max(-.6, Math.min(.6, m.orbit - c.yaw * dt * .8));
      m.h = Math.max(.18, Math.min(1.1, m.h + c.pitch * dt * .6));
      m.d = Math.max(.6, Math.min(1.6, m.d + c.zoom * dt));
      if (m.view === 'face') {
        // Pépin turned round to face the room; the camera looks straight at him
        this.camera.position.set(S.x + Math.sin(m.orbit) * m.d, m.h * .75, S.z + Math.cos(m.orbit) * m.d);
        this.camera.lookAt(S.x, .2, S.z);
      } else {
        // behind Pépin, looking at his reflection
        this.camera.position.set(S.x + Math.sin(m.orbit) * m.d, m.h, S.z + Math.cos(m.orbit) * m.d);
        this.camera.lookAt(S.x - Math.sin(m.orbit) * .15, .42, mz);
      }
    };
    this.ui.mirror(true, this);
  }
  setMirrorPose(i) {
    const n = MIRROR_POSES.length; this.mirror.pose = ((i % n) + n) % n;
    const [key] = MIRROR_POSES[this.mirror.pose];
    this.cat.setPose(key, 5); this.stats.things.add('mirror:' + key);
    if (key === 'meow') this.sound('meow');
    if (key === 'curl' || key === 'loaf') this.sound('purr');
    this.ui.mirrorPose(this.mirror.pose);
  }
  // 'reflet' (his reflection) or 'face' (turned round to face us)
  setMirrorView(v) {
    if (this.mode !== 'mirror') return;
    this.mirror.view = v || (this.mirror.view === 'face' ? 'reflet' : 'face');
    const S = this.level.mirrorSpot;
    this.player.place(S.x, 0, S.z, this.mirror.view === 'face' ? 0 : 180);
    this.ui.mirrorView?.(this.mirror.view);
  }
  setLook(part, value) { this.cat.setLook({ [part]: value }); this.saveLook(); }
  exitMirror() {
    if (this.mode !== 'mirror') return;
    this.mode = 'play'; this.player.posed = false; this.player.locked = false;
    this.rig.fixed = null; this.rig.snap(this.player); this.ui.mirror(false);
  }

  // ---------- stealth ----------
  stealth(dt) {
    const L = this.level, P = this.player;
    let worst = 0, who = null;
    for (const h of L.humans || []) {
      if (!h.root.visible) { h.meter = Math.max(0, h.meter - dt); continue; }
      const v = h.sees(P, L.world);
      if (v > 0) h.meter = Math.min(1, h.meter + v * dt * .85);
      else h.meter = Math.max(0, h.meter - dt * .4);
      if (h.meter > .42) {
        h.lookAt = P.pos.clone();
        if (!this.huhSaid.has(h)) { this.huhSaid.add(h); if (h.look.name === 'Mme Lefèvre') this.say('huh'); }
      } else if (h.meter < .1 && h.lookAt && !h.keepLook) h.lookAt = null;
      if (h.meter > worst) { worst = h.meter; who = h; }
    }
    if (L.flags?.lookWarn) worst = Math.max(worst, L.flags.lookWarn);
    this.ui.meter(worst, P.hidden);
    if (worst >= 1 && who) this.caught(who);
  }

  caught(h) {
    if (this.mode === 'caught') return;
    this.mode = 'caught'; this.stats.caught++;
    this.input.enabled = false;
    h.lookAt = this.player.pos.clone();
    // a photo of the moment, from just behind the person who noticed
    const P = this.player.pos, E = h.eye;
    const dir = new THREE.Vector3().subVectors(P, E).setY(0).normalize();
    const cam = new THREE.PerspectiveCamera(48, 4 / 3, .03, 200);
    cam.position.set(P.x - dir.x * 1.3 + dir.z * .35, .55, P.z - dir.z * 1.3 - dir.x * .35);
    cam.lookAt(P.x, .18, P.z);
    const photo = this.snapshot(cam, 640, 480);
    const line = LINES[CAUGHT_LINE[h.look.name] || 'caughtC'];
    this.sound('caught');
    this.ui.say(null); this.lineQ = []; this.lineT = 0; this.pendingLines.clear();
    this.ui.caught({ photo, who: h.look.name, line, caption: line.caption, count: this.stats.caught }, () => {
      // returned: back to the start of this part
      this.input.enabled = !this.watch;
      const id = this.levelId;
      this.load(id);
      if (this.watch && this.level.autopilotRetry) this.autopilot = new Autopilot(this.level.autopilotRetry);
      if (id === 'lobby') this.say('backHome');
    });
  }

  snapshot(cam, w, h) {
    if (!this.renderer || typeof document === 'undefined') return null;
    const rt = new THREE.WebGLRenderTarget(w, h, { colorSpace: THREE.SRGBColorSpace });
    const r = this.renderer;
    r.setRenderTarget(rt); r.render(this.level.scene, cam); r.setRenderTarget(null);
    const px = new Uint8Array(w * h * 4); r.readRenderTargetPixels(rt, 0, 0, w, h, px);
    rt.dispose();
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) img.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    g.putImageData(img, 0, 0);
    return c.toDataURL('image/jpeg', .9);
  }

  // ---------- the ending ----------
  carry(owner) {
    const c = this.cat.root;
    c.removeFromParent(); owner.chest.add(c);
    c.position.set(0, .18, .2); c.rotation.set(0, Math.PI / 2 - .2, 0);
    this.player.posed = true; this.player.locked = true; this.cat.setPose('carried', 3);
    this.carrying = true;
  }
  finish() {
    const cam = this.camera.clone();
    const photo = this.snapshot(cam, 800, 600);
    this.sound('win');
    this.mode = 'end'; this.input.enabled = true;
    const secs = Math.round(this.time - this.stats.start);
    this.ui.end({ photo, caught: this.stats.caught, secs, things: this.stats.things.size });
  }

  // ---------- every frame ----------
  update(dt) { this._update(dt); this.input.endFrame(); }
  _update(dt) {
    dt = Math.min(dt, 1 / 20);
    this.time += dt;
    const L = this.level; if (!L) return;
    const I = this.input;
    for (let i = this.anims.length - 1; i >= 0; i--) if (!this.anims[i](dt)) this.anims.splice(i, 1);
    if (this.lineT > 0) { this.lineT -= dt; if (this.lineT <= 0) this._nextLine(); }
    if (this.cut) {
      const C = this.cut; C.t += dt;
      while (C.i < C.steps.length && C.steps[C.i].t <= C.t) C.steps[C.i++].fn();
      if (C.i >= C.steps.length && (C.ended || !C.intro)) this.cut = null;
    }
    if (this.mode === 'caught') { L.update?.(dt * .1); this.cat.update(dt * .2, {}); return; }
    if (this.mode === 'end' || this.mode === 'title') { L.update?.(dt); this.player.update(dt, { x: 0, y: 0 }, this.rig.yaw, L.world); if (this.rig.fixed) this.rig.fixed(dt); return; }

    // controls: the player's, or the autopilot's in watch mode
    let ctrl = { x: 0, y: 0 };
    const auto = this.watch && this.autopilot && (this.mode === 'play' || this.mode === 'mirror');
    if (auto) ctrl = this.autopilot.update(dt, this);
    else if (this.mode === 'play') { const m = I.move(); ctrl = { x: m.x, y: m.y, jump: I.jump, sneak: I.sneak, act: I.act }; }
    if (this.mode === 'mirror') {
      if (!this.watch) {
        if (I.hit('arrowright', 'd')) this.setMirrorPose(this.mirror.pose + 1);
        if (I.hit('arrowleft', 'a', 'q')) this.setMirrorPose(this.mirror.pose - 1);
        if (I.hit('v')) this.setMirrorView();
        if (I.hit('escape', 'e')) this.exitMirror();
      } else {
        this.mirror.auto = (this.mirror.auto || 0) + dt;
        if (this.mirror.auto > 1.35) { this.mirror.auto = 0; this.setMirrorPose(this.mirror.pose + 1); }
        if (ctrl.act || this.autopilot?.steps[this.autopilot.i]?.fn) { /* the route exits the mirror itself */ }
      }
    }
    if (this.mode === 'play' && !this.player.locked && I.meow && !auto) this.meow();

    this.player.update(dt, this.mode === 'play' ? ctrl : { x: 0, y: 0 }, this.rig.yaw, L.world);
    L.update?.(dt);
    this._chatterDt = dt;
    if (this.mode === 'play' || this.mode === 'cut') tickChatter(this);
    if (this.mode === 'play' && !L.cinematic) this.stealth(dt);

    // things to do nearby
    let near = null;
    if (this.mode === 'play' && !this.player.locked && !this.player.arc) {
      const P = this.player.pos;
      let best = 1e9;
      for (const s of L.spots || []) {
        if (s.once && s.used) continue;
        if (s.floorOnly && P.y > .05) continue;
        if (Math.abs(s.pos.y - P.y) > .3) continue;
        const d = Math.hypot(s.pos.x - P.x, s.pos.z - P.z);
        if (d < s.r && d < best) { best = d; near = s; }
      }
      if (near && ctrl.act) { near.used = true; this.stats.things.add(near.label); near.fn(); near = null; }
    }
    this.ui.prompt(this.watch ? null : near ? near.label : null);
    this.ui.door(L.doorRing || 0);

    // camera
    this.rig.update(dt, I, this.player, L.blockers, L.camOpts);
  }

  render() {
    if (this.renderer && this.level) this.renderer.render(this.level.scene, this.camera);
  }
}
