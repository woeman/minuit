// The game itself: levels, Pépin, the camera, stealth, cutscenes, the mirror and the lost-and-found photo.
// It knows nothing about the page; main.js gives it a renderer and a ui object (tests give it stubs).
import * as THREE from 'three';
import { Cat, DEFAULT_LOOK, MIRROR_POSES } from './cat.js';
import { Player, CamRig } from './player.js';
import { Autopilot } from './autopilot.js';
import { LINES, WHO, JUDGE, MOANS, JUDGE_AT, DRESSING } from './lines.js';
import { CRIMES } from './mischief-lines.js';
import { speak } from './human.js';
import { spoken, words } from './voice.js';
import * as home from './levels/home.js';
import * as lobby from './levels/lobby.js';
import * as street from './levels/street.js';
import * as busRide from './levels/bus.js';
import * as office from './levels/office.js';
import * as metro from './levels/metro.js';
import * as boulangerie from './levels/boulangerie.js';
import * as gare from './levels/gare.js';
import * as quai from './levels/quai.js';
import * as toits from './levels/toits.js';
import { ATTEMPTS, attempt } from './attempts.js';
import { Look } from './look.js';
import { STANCES, STANCE_ORDER, USUAL } from './stances.js';
import { wardrobe } from './wardrobe.js';
import { loadPerson } from './people.js';
import { settle, wantModels, quality } from './assets.js';
import { everyoneHere, getReady, rest } from './speed.js';
import { nightfall, now, lampsOn } from './night.js';
import { Stealth, NOISE } from './stealth.js';
import { MimeTricks } from './mime-tricks.js';
import { Lure } from './lure.js';
import { Hiding } from './hiding.js';
import { record } from './record.js';
import { hide } from './keepsakes.js';
import { Drama } from './drama.js';
import { liveU } from './live.js';
import { Temper } from './temper.js';
import { NOISES } from './cat-noises.js';
import { Guide } from './guide.js';
import { Comeback } from './comeback.js';
import { Havoc } from './havoc.js';

const LEVELS = { home, lobby, street, bus: busRide, office, metro, boulangerie, gare, quai, toits };
const CAUGHT_LINE = { 'Mme Lefèvre': 'caughtC', 'M. Garnier': 'caughtR', 'le facteur': 'caughtP', 'une passante': 'caughtS', 'un étudiant': 'caughtS', 'Théo': 'caughtO' };
const FIRST_ATTEMPT = 47;   // he has been at this a while

const RINGSIDE = new Set(['pepin', 'marcel', 'gaz', 'cilla']);   // who may speak while Marcel's duel is on
export class Game {
  constructor({ renderer = null, ui, audio = null, input, low = false, aspect = 16 / 9 }) {
    this.renderer = renderer; this.ui = ui; this.audio = audio; this.input = input; this.low = low;
    quality.low = low;
    this.look = renderer ? new Look(renderer, low) : null;   // light, reflections and the camera's film
    this.camera = new THREE.PerspectiveCamera(55, aspect, .03, 600);
    this.rig = new CamRig(this.camera);
    this.cat = new Cat(this.loadLook());
    this.player = new Player(this.cat);
    this.player.onSound = n => { this.sound(n); if (n !== 'pad') this.temper.jumped(n); };
    this.temper = new Temper(this);
    this.time = 0; this.mode = 'title'; this.watch = false;
    this.anims = []; this.lineQ = []; this.lineT = 0; this.cut = null;
    this.stats = this.freshStats();
    this.huhSaid = new Set(); this.senses = new Stealth(this); this.lure = new Lure(this);
    this.guide = new Guide(this); this.comeback = new Comeback(this); this.havoc = new Havoc(this);
    this.turns = new Map();   // whose turn it is among the ad libs for each line
    this.packs = new Map();   // shuffled moans still to come
    this.plan = ATTEMPTS[0];   // which escape this is (attempts.js)
    this.attempt = FIRST_ATTEMPT;
    try { this.attempt = Math.max(FIRST_ATTEMPT, +localStorage.getItem('minuit-attempt') || 0); } catch { }
  }
  freshStats() { return { caught: 0, start: this.time, things: new Set(), judged: new Set(), called: new Set(), mischief: new Set(), spotted: 0, by: [], moans: 0 }; }
  // Every time he is brought home, that attempt is over.
  failed() { if (this.show) return; this.attempt++; try { localStorage.setItem('minuit-attempt', this.attempt); } catch { } }

  loadLook() {
    // Looks saved before he was modelled on the real Pépin keep their accessories, not the old coat and eye colours.
    try {
      const saved = JSON.parse(localStorage.getItem('minuit-look') || '{}');
      if (saved.v !== 2) { delete saved.eyes; delete saved.fur; delete saved.sheen; }
      return { ...DEFAULT_LOOK, ...saved };
    } catch { return { ...DEFAULT_LOOK }; }
  }
  saveLook() { try { localStorage.setItem('minuit-look', JSON.stringify({ ...this.cat.look, v: 2 })); } catch { } }

  // ---------- levels ----------
  // Fetches a level's furniture and light, builds it, then runs then(). Without a renderer it all happens at once.
  async open(id, opts = {}, then) {
    if (!this.look) { this.load(id, opts); then?.(); return; }
    const my = this.opening = (this.opening || 0) + 1;   // if another level is asked for meanwhile, that one wins
    this.loading = true;
    wantModels(LEVELS[id].MODELS || []);
    const [baked] = await Promise.all([LEVELS[id].OWN_LIGHT ? null : this.look.light(id), settle(), loadPerson('owner').catch(() => { })]);
    if (my !== this.opening) return;
    this.load(id, opts);
    const gi = this.level.light?.volume ? this.level.light.volume() : baked;   // out under the open sky a level works out its own bounced light
    await settle(); if (!opts.backdrop) await everyoneHere(this.level);
    if (my !== this.opening) return;
    this.cat.root.userData.fur = this.cat.root.userData.dynamic = true; this.level.hideFromProbes = [this.cat.root];
    this.look.dress(this.level, gi);
    rest(this.level.scene);
    const glass = this.level.reflector?.getRenderTarget(), draw = () => { this.look.frame(this.level, this.player, this.camera); this.look.render(this.level.scene, this.camera); };
    await getReady(this.renderer, this.level.scene, this.camera, [this.look.post?.main || null, ...glass ? [glass] : []], this.low, draw);
    if (my !== this.opening) return;
    this.loading = false;
    then?.();
    const parts = this.plan.levels, next = parts[parts.indexOf(id) + 1];   // fetch the next part while this one is played
    if (next && parts.includes(id)) { wantModels(LEVELS[next].MODELS || []); if (!LEVELS[next].OWN_LIGHT) this.look.light(next); }
  }
  load(id, opts = {}) {
    record.note(this);
    if (this.mode === 'mirror') this.ui.mirror(false);
    this.fromTitle = false; this.ui.cut(false);
    this.cat.root.removeFromParent();
    this.level?.life?.leave(); this.guide.leave();
    if (this.level) this.dispose(this.level.scene);
    if (this.duel) { this.duel = null; this.ui.duel?.(null); this.audio?.habanera?.(false); }
    this.carrying = false; this.lineQ = []; this.lineT = 0; this.speaker = null; this.ui.say(null); if (!opts.hold) this.audio?.voice.hush();
    this.ui.lesson?.(null);
    nightfall();   // daylight, unless the level names its hour
    const L = LEVELS[id].build(this);
    L.hour = now.day ? null : now; lampsOn(L, this.low);
    this.drama = new Drama(this, L, id);
    this.level = L; this.levelId = id; L.start = { ...L.spawn };
    this.comeback.enter(id, opts.returned); if (opts.returned) this.comeback.place(L);
    if (!opts.backdrop && !opts.scene) this.guide.enter(L); else this.guide.level = null;
    if (!opts.backdrop && !opts.scene) hide(this, L, id, record.has('found'));
    L.hiding = L.humans?.length && id !== 'bus' ? new Hiding(this, L) : null;   // on the bus the seats see to it (bus-ride.js)
    L.scene.add(this.cat.root);
    const fur = this.cat.model?.uniforms; if (fur?.uLift) fur.uLift.value = L.light?.lift || 0; this.cat.model?.hour?.(L.hour?.coat);   // see pepin-model.js
    const s = L.spawn; this.player.place(s.x, s.y, s.z, s.rot);
    this.player.locked = false; this.player.posed = false; this.player.hang = 0; this.creeping = false;
    this.rig.fixed = null; this.rig.snap(this.player);
    Object.assign(this.rig, { minD: .45, maxD: 2.6 });
    this.huhSaid.clear();
    this.senses.reset(); this.tricks = L.mimes?.length ? new MimeTricks(this, L) : null; this.lure.reset(); this.ui.den?.(false);
    this.ui.objective(L.objective);
    this.ui.meter(0);
    this.autopilot = !this.watch ? null : this.show ? this.show.route(L, !!opts.returned) : new Autopilot(L.autopilot || []);
    this.cut = null;
    if (opts.backdrop) { this.mode = 'title'; this.input.enabled = false; }
    else if (opts.scene) this.cutscene(L[opts.scene], false);
    else if (opts.returned && L.returned) this.cutscene(this.broughtBack(L), true);
    else if (L.intro) this.cutscene(L.intro, true); else this.mode = 'play';
    if (opts.hold) {   // made ready behind the photo: it all waits, with Théo already at the door
      if (this.cut && L.returned) { this.cut.steps[this.cut.i++].fn(); this.rig.fixed?.(0); }
      this.held = this.mode; this.mode = 'caught';
    }
    this.ui.level(id);
    return L;
  }

  dispose(scene) {
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) for (const m of [].concat(o.material)) m.dispose();
      if (o.isReflector || o.getRenderTarget) o.getRenderTarget?.().dispose?.();
    });
  }

  start(watch = false, plan = this.plan.id) {
    this.plan = attempt(plan); wardrobe.dress(this.plan.id);   // Théo puts something new on, and keeps it on until the sofa
    if (watch) { this.player.stance = null; this.ui.stance?.('Stance'); }
    record.note(this); this.watch = watch; this.stats = this.freshStats(); this.stats.watched = watch; this.havoc.reset(); this.comeback.forget();   // watching doesn't go in the record
    this.ui.watch(watch);
    this.input.enabled = !watch;
    this.next(this.plan.levels[0], true);
  }

  next(id, instant = false, opts = {}) {
    if (this.show) { this.show.next(); return; }   // the show has its own running order (show/show.js)
    if (this.switching) return;
    this.switching = true;
    const way = this.plan.levels; if (!instant && way.indexOf(id) > 0 && way.indexOf(id) === way.indexOf(this.levelId) + 1 && !this.comeback.tries) this.havoc.add('In and out, never caught', 80);
    const trip = this.trip = (this.trip || 0) + 1;
    this.ui.fade(1, instant ? 0 : .3, () => {
      if (trip === this.trip) this.open(id, opts, () => { this.switching = false; this.ui.fade(0, .4); });
    });
  }
  // Going back to the menu in the middle of a change of level.
  cancelNext() { if (this.switching) { this.trip++; this.switching = false; this.ui.fade(0, .3); } }

  // ---------- talking ----------
  say(key, opts = {}) {
    const line = typeof key === 'string' ? LINES[key] : key;
    if (!line || this.hush) return;
    if (this.duel?.on && this.mode === 'play' && !RINGSIDE.has(line.who)) return;   // nobody else gets a word in during a fight
    if (opts.only && !opts.only()) return;
    if (opts.quiet && this.talking) return;
    if (this.lineQ.some(l => l.of === line) || this.lineT > 0 && this.line?.of === line) return;   // he is already on about it
    if (line.called) this.stats.called.add(line.called);
    const said = { ...line, of: line, at: this.mode === 'cut' ? null : this.time };   // what is said in a scene is always worth hearing
    if (opts.now) { this.lineQ.unshift(said); if (this.lineT <= 0 || this.speaker === 'pepin') this._nextLine(); return; }
    this.lineQ.push(said);
    // nobody speaks French at Pépin and gets away with it (unless there is a queue to be disgusted by)
    if (line.back && !opts.plain && this.lineQ.length < 5) for (const b of this.retort(line.back, line.inOrder)) this.lineQ.push({ ...(b.who ? b : { who: 'pepin', en: b }), after: said });
    if (this.audio) for (const l of this.lineQ) this.audio.voice.fetch(l);
    if (this.lineT <= 0) this._nextLine();
  }
  // Several lines in a row, each waiting its turn however long that takes.
  chat(lines) { if (this.hush) return; this.lineQ.push(...lines.map(l => ({ ...(typeof l === 'string' ? LINES[l] : l) }))); if (this.lineT <= 0) this._nextLine(); }
  // Straight after whatever Pépin has just said.
  reply(line) { if (!this.hush) this.lineQ.splice(this.lineQ[0]?.moan ? 1 : 0, 0, { ...line, moan: true }); }
  get speaking() { return this.lineT > 0 || this.lineQ.length > 0; }
  // Is anybody saying anything worth waiting for? Théo's hot air doesn't count (see theo.js).
  get talking() { return this.speaking && !this.level?.airs?.on; }
  // The next ad lib from a list. They take turns, starting somewhere different each time the game is opened.
  retort(list, inOrder) {
    const i = this.turns.get(list) ?? (inOrder ? 0 : Math.floor(Math.random() * list.length));
    this.turns.set(list, (i + 1) % list.length);
    return [].concat(list[i]);
  }
  // Pépin gives his opinion of something French nearby.
  judge(key) {
    this.say('judge:' + key); this.level.cilla?.judged(key); this.stats.judged.add(key); this.temper.vex(.14); this.havoc.add('Judged', 15, 'judge:' + key); this.posePlay('scorn', 2.6);
  }
  // Something of his own, found.
  keep(id) { this.say('find:' + id, { now: true }); this.sound('chime'); this.posePlay('tilt', 3); if (!this.watch) record.find(id); }
  // A place in a level where there is something to judge.
  judgeSpot(key, x, z, r = .6, y = 0) {
    return { pos: new THREE.Vector3(x, y, z), r, label: JUDGE[key][0], once: true, used: this.stats.judged.has(key), judge: true, fn: () => this.judge(key) };
  }
  // M: a meow to everyone else, and another complaint about French from him, every single time.
  // He talks over himself, but lets a person finish: he needs something to complain about.
  moan() {
    const secs = this.meow(); this.stats.moans++; this.level.life?.heard();
    if (!this.duel) { this.lure.call(); if (this.mode === 'play') this.senses.noise(NOISE.meow); }   // in a duel it is only for Marcel
    this.remark(this.level.mischief?.muffled() || this.deal(), Math.max(.45, this.temper.words(secs))); this.level.cilla?.heard();
  }
  // lead: how long a noise he has just made goes on before the words
  remark(en, lead = .45) {
    const line = { who: 'pepin', en, moan: true, lead };
    this.lineQ = this.lineQ.filter(l => !l.moan); this.lineQ.unshift(line);
    if (this.lineT <= 0 || this.speaker === 'pepin') {
      const l = this.line;   // cut off before it could be read: he comes back to it
      if (this.lineT > 0 && l && !l.moan && this.time - l.from < 1.2) this.lineQ.splice(1, 0, l);
      this._nextLine();
    }
  }
  // F: the next way of carrying himself, or the one named.
  setStance(key) {
    const P = this.player, i = STANCE_ORDER.indexOf(P.stance); P.stance = key !== undefined ? key : STANCE_ORDER[(i + 1) % STANCE_ORDER.length];
    if (P.idle > 0) P.idle = Math.min(P.idle, .01);   // up on his feet to show it
    const S = STANCES[P.stance] || USUAL, n = this.turns.get(S) ?? 0; this.turns.set(S, (n + 1) % S.lines.length);
    this.ui.stance?.(S.name || 'Stance'); this.remark(S.lines[n]);
  }
  // Creepy: he looks at whoever is nearest. If there is nobody, he looks at you.
  _stare() {
    const p = this.player.pos; let best = null, near = 4.5;
    for (const h of this.level.people || this.level.humans || []) { const d = h.root.position.distanceTo(p); if (h.root.visible && d < near) { near = d; best = h; } }
    this.cat.habits.stare = best ? best.eye : this.camera.position;
  }
  // The next moan from the shuffled pack; the ones about this place come up more often while he is here.
  deal() {
    const from = (id) => {
      const all = MOANS[id]; let pack = this.packs.get(id);
      if (!pack?.length) {
        pack = all.slice(); for (let i = pack.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pack[i], pack[j]] = [pack[j], pack[i]]; }
        if (pack.at(-1) === this.lastMoan) pack.unshift(pack.pop());
        this.packs.set(id, pack);
      }
      return pack.pop();
    };
    return this.lastMoan = from(MOANS[this.levelId] && Math.random() < .25 ? this.levelId : 'any');
  }
  _nextLine() {
    // whatever has waited too long is no longer worth saying: the bus has come, the postman has gone
    if (this.mode === 'play') for (let l; (l = this.lineQ[0]) && l.at != null && l.from == null && this.time - l.at > (l.fr ? 8 : 12);) this.lineQ = this.lineQ.filter(x => x !== l && x.after !== l);
    const l = this.line = this.lineQ.shift();
    this.speaker = l ? l.who : null;
    if (l) l.from = this.time;
    if (!l) { this.ui.say(null); this.audio?.voice.hush(); return; }
    // people: French, with an English subtitle. Pépin and Cilla: their own words, as they come.
    const cat = !l.fr, text = words(l);
    this.ui.say({ who: WHO[l.who] || l.who, text, sub: cat ? '' : l.en, cat, id: l.who });
    // The recording sets the pace; without one, the time it takes to read. A cat noise comes before the words.
    const secs = this.audio?.voicesOn === false ? 0 : spoken(l), delay = l.who === 'pepin' ? l.lead ?? this.temper.before() : 0;
    speak(l.who, secs || .4 + text.length * .055, l.of || l);
    this.lineT = secs ? Math.max(1.4, delay + secs + .3) : Math.max(1.9, text.length * .05 + 1 + (l.moan ? 0 : delay));
    if (secs) {
      const from = cat ? null : [...(this.level.humans || []), ...(this.level.people || [])].find(h => h.id === l.who);
      this.audio?.voice.say(l, { delay, from, started: s => { this.lineT = Math.max(this.lineT, s + .3); speak(l.who, s); } });
    } else { this.audio?.voice.hush(); if (l.who === 'pepin' && !delay && Math.random() < .5) this.sound('grumble'); }
  }
  objective(o) { this.ui.objective(o); }
  sound(n) { this.audio?.play(n); }
  meow(quiet) {
    const [kind, secs] = this.temper.complain(), pose = NOISES[kind].pose;
    if (!quiet && !this.player.posed && this.mode === 'play') { this.player.posed = this.posing = true; this.cat.setPose(pose, 9); setTimeout(() => { if (this.cat.poseName === pose && !this.temper.act) this.player.posed = false; }, Math.max(700, Math.min(1300, secs * 1000))); }
    return secs;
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
    this.input.enabled = !this.watch; this.input.endFrame(); this.ui.cut(false);   // the key that skipped it isn't also a jump
  }
  skipCut() {
    if (!this.cut || this.loading || this.switching) return;
    // run the rest of the steps at once, without anyone saying their piece
    this.hush = true; this.lineQ = []; this.lineT = 0; this._nextLine();
    while (this.cut && this.cut.i < this.cut.steps.length) { const s = this.cut.steps[this.cut.i++]; s.fn(); }
    this.hush = false;
    if (this.cut && !this.cut.ended && this.mode === 'cut') this.endIntro();
  }
  camShot(pos, target, o = {}) {
    const p = new THREE.Vector3(...pos), t = new THREE.Vector3(...target), slide = o.slide ? new THREE.Vector3(...o.slide) : new THREE.Vector3(.05, .02, 0);
    let k = 0;
    this.rig.fixed = (dt) => { k += dt; this.camera.position.copy(p).addScaledVector(slide, k * .12); this.camera.lookAt(t); };
  }
  anim(fn) { this.anims.push(fn); }
  posePlay(name, secs) {
    const P = this.player; P.posed = this.posing = true; this.cat.setPose(name, 5);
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
      const m = this.mirror, c = this.input.camera(), drag = this.input.look, S = L.mirrorSpot;
      m.orbit = Math.max(-.6, Math.min(.6, m.orbit - c.yaw * dt * .8 + drag.x * .004));
      m.h = Math.max(.18, Math.min(1.1, m.h + c.pitch * dt * .6 + drag.y * .003));
      m.d = Math.max(.6, Math.min(1.6, (m.d + c.zoom * dt) / (this.input.pinch || 1)));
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
    if (key === 'meow') this.moan();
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
  // Put on a hat or a scarf (an id from outfits.js, or null to take it off), and hear about it.
  wear(slot, id) { this.setLook(slot, id); const said = DRESSING[id ? id.split(':')[0] : slot]; if (said) this.remark(this.retort(said, true)[0]); }
  // A photo of what the mirror shows now: through the same camera, but without the panel in the way.
  mirrorPhoto() {
    if (this.mode !== 'mirror') return null;
    const cam = this.camera.clone(); cam.clearViewOffset(); cam.aspect = 4 / 3; cam.fov = this.mirror.view === 'face' ? 32 : 50; cam.updateProjectionMatrix();
    const r = this.renderer, e = r?.toneMappingExposure; if (r) r.toneMappingExposure *= 1.35;   // he is black, and the hall is dim
    const photo = this.snapshot(cam, 800, 600); if (r) r.toneMappingExposure = e;
    this.sound('shutter');
    return photo && { photo, pose: MIRROR_POSES[this.mirror.pose][0] };
  }
  exitMirror() {
    if (this.mode !== 'mirror') return;
    this.mode = 'play'; this.player.posed = false; this.player.locked = false; this.input.enabled = !this.watch;
    this.rig.fixed = null; this.rig.snap(this.player); this.ui.mirror(false);
  }

  // ---------- stealth ----------
  // Who sees and hears him: stealth.js. The mimes: mime.js.
  // The way he is being asked to go, in the world: { x, z } of length 1, or null.
  _heading(c) {
    if (c.world) return c.world; const l = Math.hypot(c.x || 0, c.y || 0); if (l < .2) return null;
    const s = Math.sin(this.rig.yaw), k = Math.cos(this.rig.yaw); return { x: (c.x * k - c.y * s) / l, z: (-c.x * s - c.y * k) / l };
  }
  stealth(dt) { this.senses.update(dt); }
  chased(m) { this.senses.chased(m); }
  shaken(m) { this.senses.shaken(m); this.havoc.scared(); this.havoc.add('Shook off a mime', 60); }

  caught(h) {
    if (this.mode === 'caught' || this.switching) return;
    this.mode = 'caught'; this.comeback.caught(); this.havoc.scared(); this.stats.caught++; this.stats.spotted++; this.stats.by.push(h.look.name);
    this.level.mischief?.unmask();   // no box in the photo
    this.input.enabled = false; this.ui.prompt(null);
    const shot = this.level.found?.(h);   // a level can get people into place for the photo, and say where it is taken from
    h.lookAt = this.player.pos.clone();
    const own = h.id === 'owner', line = LINES[h.lines ? this.retort(h.lines)[0] : h.caughtLine || CAUGHT_LINE[h.look.name] || 'caughtC'];
    if (line.called) this.stats.called.add(line.called);
    // Théo picks him up and takes a photo of the two of them; anyone else takes one
    // of the moment, from just behind them
    const P = this.player.pos, E = h.eye, base = this.level.heights ? P.y : 0;   // heights: the floor is not all at 0
    const dir = new THREE.Vector3().subVectors(P, E).setY(0).normalize();
    const cam = new THREE.PerspectiveCamera(48, 4 / 3, .03, 600);
    if (own) {
      const o = h.root.position, f = new THREE.Vector3(Math.sin(h.yaw), 0, Math.cos(h.yaw));
      h.setPath([]); h.lookAt = null; h.carry = true; h.first = true; h.mood = 'delighted'; this.carry(h); h.update(0); this.cat.update(0);
      cam.position.set(o.x + f.x * 1.4 + f.z * .35, o.y + 1.66, o.z + f.z * 1.4 - f.x * .35); cam.lookAt(o.x + f.x * .1, o.y + 1.42, o.z + f.z * .1);
    } else if (h.mime) { this._withMime(h, cam, dir, base);
    } else if (shot) { cam.position.copy(shot); cam.lookAt(P.x, P.y + .16, P.z);
    } else {
      cam.position.set(P.x - dir.x * 1.3 + dir.z * .35, base + .55, P.z - dir.z * 1.3 - dir.x * .35);
      cam.lookAt(P.x, base + .18, P.z);
    }
    if (shot && !h.mime) h.root.visible = false;   // nobody is in their own photo
    const photo = this.snapshot(cam, 640, 480);
    if (shot) h.root.visible = true;
    this.sound('caught');
    this.ui.say(null); this.lineQ = []; this.lineT = 0; this.speaker = null;
    this.failed();
    const mutter = this.retort(line.back)[0], lines = [line, { who: 'pepin', en: mutter }];
    this.audio?.voice.run(lines, 1.1);
    const talk = this.audio?.voicesOn ? 1.1 + lines.reduce((t, l) => t + spoken(l) + .35, 0) : 0;
    // The way back to the start of this part is made ready while the photo is being looked at.
    const id = this.levelId; let began = false, ready = false, seen = false;
    const go = () => { if (!ready || !seen) return; this.mode = this.held; this.input.enabled = this.mode === 'play' && !this.watch; };
    const fetch = () => {
      if (began) return; began = true;
      this.open(id, { returned: true, hold: true }, () => {
        if (this.watch && !this.show && this.level.autopilotRetry) this.autopilot = new Autopilot(this.level.autopilotRetry);
        ready = true; go();
      });
    };
    if (this.look) setTimeout(() => { if (this.mode === 'caught' && this.levelId === id) fetch(); }, 2600);   // once the card has settled
    this.ui.caught({ photo, who: h.look.name, own, line, mutter: words(lines[1]), talk, count: this.stats.caught }, () => {
      this.audio?.voice.hush(); seen = true; fetch(); go();
    });
  }

  // A mime is in the picture with him, looming up behind with both hands out. From whichever side there is room.
  _withMime(h, cam, dir, base) {
    const P = this.player.pos, o = h.root.position, eye = P.clone().setY(base + .3), W = this.level.world;
    h.setPath([]); h.moves.length = 0; h.yaw = h.faceTo = Math.atan2(dir.x, dir.z); h.mood = 'gleeful'; h.reach = 1; h.lookAt = P.clone(); for (let i = 0; i < 12; i++) h.update(.05);
    const way = [.35, -.35, .8, -.8, 1.3, -1.3, 1.8, -1.8].map(a => { const s = Math.sin(a), c = Math.cos(a); return new THREE.Vector3(P.x + (dir.x * c + dir.z * s) * 1.25, base + .5, P.z + (dir.z * c - dir.x * s) * 1.25); });
    cam.fov = 66; cam.updateProjectionMatrix(); cam.position.copy(way.find(p => W.lineClear(eye, p) && !W.blocked(p.x, p.z, 0, .1, .8)) || way[0]);
    cam.lookAt((P.x + o.x) / 2, base + .78, (P.z + o.z) / 2);
  }

  snapshot(cam, w, h) {
    if (!this.renderer || typeof document === 'undefined') return null;
    return this.look.photo(this.level.scene, cam, w, h);
  }

  // While anyone is speaking French his ears go back and his brow comes down. The pose he is in pulls them round again.
  wince(dt) {
    if (!this.line?.fr || this.line.silent) return;
    if (this.heard !== this.line) { this.heard = this.line; this._whoSaidThat(this.line.who); }
    const p = this.cat.pose, k = Math.min(1, dt * 22);
    p.ears += (.95 - p.ears) * k; p.grump += (1 - p.grump) * k;
  }

  // Somebody near him has started up in French: he looks round at them, and wishes he hadn't.
  _whoSaidThat(who) {
    const h = (this.level?.people || this.level?.humans || []).find(h => h.id === who && h.root.visible); if (!h || this.carrying) return;
    const at = h.root.position.clone(); if (at.distanceTo(this.player.pos) > 6) return;
    at.y += 1.5 - (h.crouch || 0); this.cat.notice(at, .9); this.temper.vex(this.line.called ? .26 : .12);
  }

  // ---------- the ending ----------
  carry(owner) {
    const c = this.cat.root;
    c.removeFromParent(); owner.chest.add(c);
    this.player.posed = true; this.player.locked = true; this.cat.setPose('disgust', 3);
    this.carrying = true; this._inArms();
    this.temper.heat = 1; if (!this.hush) this.temper.noise('growl');
  }
  // Back on the floor, at a place in the level.
  putDown(x, y, z, rot) {
    this.carrying = false; this.level.scene.add(this.cat.root);
    const P = this.player; P.posed = P.locked = false; P.place(x, y, z, rot);
  }
  // Every capture ends the same way: Théo carries him back to where he started, delighted, and Pépin is not.
  broughtBack(L) {
    const R = L.returned, S = L.spawn, o = L.owner, [fx, fz] = R.from, y = R.y || 0, a = Math.atan2(S.x - fx, S.z - fz);
    const dx = Math.sin(a), dz = Math.cos(a), at = [S.x - dx * .55, S.z - dz * .55], far = Math.min(1.5, Math.hypot(at[0] - fx, at[1] - fz));   // he comes in on his last few steps
    return [
      { t: 0, fn: () => {
        o.root.visible = true; o.blind = true; o.root.position.set(at[0] - dx * far, y, at[1] - dz * far); o.yaw = a; o.faceTo = null; o.lookAt = null; o.carry = true; o.walk = .95;
        o.setPath([{ x: at[0], z: at[1] }]); this.carry(o); this.cat.setPose('disgust', 20);
        this.camShot(R.cam, [at[0] - dx * .3, y + 1.12, at[1] - dz * .3], { slide: [0, 0, 0] });
      } },
      { t: .3, fn: () => this.say(R.line) },   // and he is still saying it when Pépin has got away from him
      { t: 1.9, fn: () => { o.carry = null; o.crouch = 0; o.reach = .8; this.putDown(S.x, S.y, S.z, S.rot); this.cat.setPose('scorn', 6); this.player.posed = true; this.camShot(R.cam, [S.x, y + .55, S.z], { slide: [0, 0, 0] }); } },
      { t: 2.5, fn: () => { o.reach = 0; o.walk = 1.3; o.setPath([{ x: fx, z: fz }]); } },
      { t: 3.4, fn: () => { o.root.visible = false; o.blind = false; o.setPath([]); this.player.posed = false; L.afterReturn?.(); this.endIntro(); } },
    ];
  }
  // The player moves Pépin's root every frame; in Théo's arms it belongs to Théo's chest instead.
  _inArms() { if (this.carrying) { const c = this.cat.root; c.position.set(.03, .02, .22); c.rotation.set(0, -Math.PI / 2 + .45, 0); } }
  finish() {
    if (this.show) { this.show.next(); return; }
    const cam = this.camera.clone();
    const photo = this.snapshot(cam, 800, 600);
    this.sound('win');
    this.mode = 'end'; this.input.enabled = true; this.ui.cut(false);
    const secs = Math.round(this.time - this.stats.start), S = this.stats;
    record.note(this); const gained = record.finish(this.plan, { secs, spotted: S.spotted, attempt: this.attempt, watched: S.watched });
    this.ui.end({ havoc: S.watched ? null : this.havoc.finish(this.plan.id), gained, photo, caught: S.caught, secs, attempt: this.attempt, called: [...S.called], judged: S.judged.size, toJudge: this.plan.levels.reduce((n, id) => n + (JUDGE_AT[id] || 0), 0), plan: this.plan.id,
      mischief: S.mischief.size, crimes: Object.keys(CRIMES).length, damage: [...S.mischief].reduce((t, k) => t + (CRIMES[k] || 0), 0), pigeons: S.pigeons || 0, stared: S.stared || 0, duels: S.duels || 0 });
    this.failed();
  }

  // Sneaking stays on until it is switched off, or he breaks into a run.
  _creep(I, m) {
    if (I.sneak) this.creeping = !this.creeping;
    if (this.creeping && I.sprint && Math.hypot(m.x, m.y) > .5) this.creeping = false;
    if (this.creeping !== this._crept) this.ui.sneak?.(this._crept = this.creeping);
    return this.creeping;
  }
  // People whose legs are near enough to bump into. Anybody sat down has a seat round them already.
  _legs() {
    const p = this.player.pos, out = [], L = this.level; if (this.carrying) return out;
    for (const h of new Set([...(L.humans || []), ...(L.people || [])])) {
      const q = h.root.position; if (h.root.visible && !h.seat && !h.falling && Math.abs(q.y - p.y) < .5 && Math.abs(q.x - p.x) < 1 && Math.abs(q.z - p.z) < 1) out.push({ x: q.x, z: q.z, r: .13 });
    }
    return out;
  }

  // ---------- every frame ----------
  update(dt) { this._update(dt); this.input.endFrame(); }
  _update(dt) {
    dt = Math.min(dt, 1 / 20);
    this.time += dt;
    const L = this.level; if (!L || this.loading) return;
    this.show?.update(dt);
    if ((this.noted = (this.noted || 0) + dt) > .7) { this.noted = 0; record.note(this); }
    this.audio?.scape?.update(dt, this); this.audio?.voice.place();
    const I = this.input;
    for (let i = this.anims.length - 1; i >= 0; i--) if (!this.anims[i](dt)) this.anims.splice(i, 1);
    if (this.lineT > 0) { this.lineT -= dt; if (this.lineT <= 0) this._nextLine(); }
    if (this.cut && this.mode !== 'caught') {
      // a step marked hush waits until everyone has finished talking, however long the ad libs were
      const C = this.cut; C.t += dt;
      while (C.i < C.steps.length && C.steps[C.i].t <= C.t) {
        const s = C.steps[C.i];
        if (s.hush && this.talking) { C.t = s.t; break; }
        C.i++; s.fn();
      }
      if (C.i >= C.steps.length && (C.ended || !C.intro)) this.cut = null;
    }
    this.temper.update(dt);
    if (this.mode === 'caught') { L.update?.(dt * .1); this.cat.update(dt * .2, {}); return; }
    if (this.mode === 'end' || this.mode === 'title') { L.update?.(dt); this.player.update(dt, { x: 0, y: 0 }, this.rig.yaw, L.world); this._inArms(); if (this.rig.fixed) this.rig.fixed(dt); return; }

    // controls: the player's, or the autopilot's in watch mode
    let ctrl = { x: 0, y: 0 };
    const auto = this.watch && this.autopilot && (this.mode === 'play' || this.mode === 'mirror');
    if (auto && this.tricks?.holding) ctrl = this.tricks.steer(ctrl);
    else if (auto && this.temper.holding) ctrl = { x: 0, y: 0 };
    else if (auto) ctrl = this.autopilot.update(dt, this);
    else if (this.mode === 'play') { const m = I.move(); ctrl = { x: m.x, y: m.y, jump: I.jump, sneak: this._creep(I, m), sprint: I.sprint, dash: I.dash, act: I.act }; }
    if (this.mode === 'mirror') {
      if (!this.watch) {
        if (I.hit('arrowright', 'd')) this.setMirrorPose(this.mirror.pose + 1);
        if (I.hit('arrowleft', 'a', 'q')) this.setMirrorPose(this.mirror.pose - 1);
        if (I.meow) this.setMirrorPose(MIRROR_POSES.findIndex(p => p[0] === 'meow'));
        if (I.hit('v')) this.setMirrorView();
        if (I.hit('p')) this.ui.mirrorShoot?.();
        if (I.hit('escape', 'e')) { if (this.fromTitle && this.ui.leaveMirror) { this.ui.leaveMirror(); return; } this.exitMirror(); }
      } else {
        if (!this.show || this.mirror.auto > 0) this.mirror.auto = (this.mirror.auto || 0) + dt;
        if (this.mirror.auto > 1.35) { this.mirror.auto = 0; this.setMirrorPose(this.mirror.pose + 1); }
        if (ctrl.act || this.autopilot?.steps[this.autopilot.i]?.fn) { /* the route exits the mirror itself */ }
      }
    }
    if (this.mode === 'play' && !this.player.locked && I.meow && !auto) this.moan();
    if (this.mode === 'play' && !this.player.locked && I.stance && !auto) this.setStance();
    if (this.duel && this.mode === 'play') ctrl = this.duel.steer(ctrl, dt);   // a fight reads the controls first (life/duel.js)
    this._stare();
    this.wince(dt);
    // he gets up when he is asked to move
    if (this.posing && this.mode === 'play' && !this.player.locked && (ctrl.x || ctrl.y || ctrl.jump || ctrl.dash || ctrl.world)) { this.posing = false; this.player.posed = false; }

    this.player.others = this.mode === 'play' ? this._legs() : [];
    this.player.update(dt, this.mode === 'play' ? ctrl : { x: 0, y: 0, scene: true }, this.rig.yaw, L.world);
    this._inArms();
    liveU.lvDim.value.set(1, 1, 1); L.update?.(dt); this.lure.update(dt); L.hiding?.update(dt);
    const live = this.mode === 'play' && !L.cinematic && !this.switching && !this.duel;   // nobody interrupts a duel
    this.senses.mimes(dt, live); this.tricks?.update(dt, live, this._heading(ctrl)); if (live && this.mode === 'play') this.stealth(dt); L.lesson?.update(dt, live);
    if (live) { this.comeback.update(dt); this.havoc.update(dt); if (I.hit('h')) this.guide.ask(true); }
    this.guide.update(dt, live && !this.tricks?.holding);

    this.drama.update(dt);

    // things to do nearby
    let near = null;
    if (this.mode === 'play' && !this.player.locked && !this.player.arc && !this.tricks?.holding && !this.duel) {
      const P = this.player.pos;
      let best = 1e9;
      for (const s of L.spots || []) {
        if (s.once && s.used || s.when && !s.when()) continue;
        if (s.floorOnly && P.y > .05) continue;
        if (!s.here && Math.abs(s.pos.y - P.y) > .3) continue;
        const d = s.here ? 8 : Math.hypot(s.pos.x - P.x, s.pos.z - P.z);
        if (d < s.r && d < best) { best = d; near = s; }
      }
      if (near && ctrl.act) { near.used = true; if (!near.judge) this.stats.things.add(near.label); near.fn(); near = null; }
    }
    const hint = this.mode === 'play' && this.tricks?.hint;
    this.ui.prompt(this.watch ? null : hint || (near ? near.label : null), !!hint);
    this.ui.door(L.doorRing || 0);

    // camera
    this.rig.update(dt, I, this.player, L.blockers, L.camOpts);
  }

  render() {
    if (!this.renderer || !this.level || this.loading) return;
    this.look.frame(this.level, this.player, this.camera);
    this.look.render(this.level.scene, this.camera);
  }
}
