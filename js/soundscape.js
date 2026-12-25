// What you hear without anyone acting: the room or the city around you, footsteps on whatever is underfoot,
// the bus's engine, birds, a clock. Everything has a place, so it gets louder and moves left or right as you turn.
// The recordings are in art/sounds (free, CC0; see art/CREDITS.md). The engine and the hum of traffic are made here.
import * as THREE from 'three';
import APARTMENT from '../data/apartment.js';

const FILES = { wood: 4, carpet: 4, concrete: 4, bird: 5, cup: 2, glass: 2, soft: 2, creak: 2, meow: 0, crowd: 0, clock: 0, bell: 0, typing: 0, eat: 0, leaves: 0, open: 0, close: 0, latch: 0, thud: 0, land: 0, ding: 0, paper: 0, page: 0, dog: 0, scratch: 0, smash: 2, china: 2, clang: 2, card: 2, rip: 0,
  mew: 5, cross: 5, growl: 3, hiss: 3, yowl: 2, trill: 4, purr: 0, sneeze: 0 };
// How long each place rings, how dull it sounds, how loud the city is, and what else is there: [sound, x, y, z, loudness, seconds between, or 0 for a loop]
const PLACES = {
  home: { ring: .45, wet: .16, city: .035, muffle: 420, things: [['clock', .8, 1.3, 2.2, .16, 0], ['bird', 3, 2, -6, .10, 9], ['dog', -9, -8, -14, .06, 47], ['bell', 8, -12, -8, .05, 38]] },
  lobby: { ring: 1.9, wet: .42, city: .03, muffle: 260, things: [['paper', 2.4, 1, 4.4, .10, 17], ['bird', 0, 3, -6, .04, 13]] },
  street: { ring: .5, wet: .08, city: .13, muffle: 900, things: [['bird', 8, 5, -4, .16, 6], ['bird', -8, 5, -6, .14, 8], ['crowd', 6, 1.2, 1.5, .10, 0], ['cup', 1, .8, -1, .10, 11], ['bell', -9, 1, -9, .10, 26], ['leaves', 14, 4, -3, .10, 12], ['dog', 20, 1, -15, .10, 41]] },
  bus: { ring: .16, wet: .10, city: .05, muffle: 500, things: [['page', 0, 1, -.7, .10, 9]] },
  office: { ring: .5, wet: .08, city: .10, muffle: 800, things: [['bird', 8, 5, -6, .16, 7], ['bird', -9, 5, -5, .13, 9], ['typing', 1.4, .8, 2, .10, 8], ['bell', 6, 1, -10, .10, 31], ['crowd', -7, 1, -17, .07, 0], ['leaves', -9, 4, -5, .10, 14]] },
  metro: { ring: 1.7, wet: .36, city: .035, muffle: 170, things: [['crowd', 5, 1.2, 1.5, .07, 0], ['paper', -3, 1, 1, .07, 19], ['thud', -9, 0, -3, .05, 23]] },
  boulangerie: { ring: .5, wet: .12, city: .07, muffle: 700, things: [['bird', 5, 5, 8, .10, 9], ['crowd', 1, 1.2, -2, .06, 0], ['paper', .6, 1, -3.6, .11, 8], ['ding', -1, 1, -4, .05, 21], ['bell', 9, 1, 9, .06, 33]] },
  toits: { ring: .9, wet: .07, city: .09, muffle: 330, things: [['bell', 9, -4, -60, .07, 31], ['dog', -10, -18, -20, .06, 37], ['cup', -1.7, 1, -12.4, .04, 23], ['paper', .9, 1, -39, .08, 14]] },
  quai: { ring: .6, wet: .08, city: .07, muffle: 700, things: [['bird', -5, 5, -2, .15, 7], ['bird', 6, 5, 7, .15, 9], ['crowd', 1, 1.2, -5, .08, 0], ['cup', 1.8, .8, -4.6, .12, 9], ['leaves', 4, 5, 7, .10, 13], ['bell', -30, 14, -40, .10, 29], ['page', -6, 1, 8, .10, 17]] },
  gare: { ring: 2.8, wet: .44, city: .05, muffle: 420, things: [['crowd', -9, 1.2, 2, .15, 0], ['crowd', 10, 1.2, 4, .10, 0], ['cup', -9.6, 1, -2.6, .10, 12], ['bird', 3, 9, -4, .08, 11], ['paper', 14, 1, 1, .07, 15]] },
};

export class Soundscape {
  constructor(audio) {
    const c = this.c = audio.ctx; this.audio = audio; this.clips = {}; this.live = [];
    this.out = c.createGain(); this.out.connect(audio.sfx);
    this.echo = c.createConvolver(); this.wet = c.createGain(); this.wet.gain.value = 0; this.echo.connect(this.wet).connect(audio.sfx);
    for (const [n, k] of Object.entries(FILES)) for (const f of k ? Array.from({ length: k }, (_, i) => n + (n === 'cup' || n === 'glass' || n === 'soft' || n === 'creak' || n === 'bird' ? i + 1 : i)) : [n])
      fetch(`art/sounds/${f}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => c.decodeAudioData(b)).then(b => { (this.clips[n] || (this.clips[n] = [])).push(b); }).catch(() => { });
    // four seconds of soft rumble that joins up with itself
    const N = c.sampleRate * 4, b = this.rumble = c.createBuffer(1, N, c.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < N; i++) { v = v * .985 + (Math.random() * 2 - 1) * .11; d[i] = v; } for (let i = 0; i < 9000; i++) { const k = i / 9000; d[i] = d[i] * k + d[N - 9000 + i] * (1 - k); } b.loopEnd = (N - 9000) / c.sampleRate;
    this.steps = new WeakMap(); this.paw = 0; this.ear = new THREE.Vector3(); this.right = new THREE.Vector3(); this.p = new THREE.Vector3();
  }

  // One recording, once (or round and round), at a place in the level. Returns the parts so a loop can be moved and stopped.
  clip(name, { at, gain = .5, rate = 1, loop = false, near = 1.2, low = 0, when = 0 } = {}) {
    const l = this.clips[name]; if (!l?.length || !this.audio.on) return null;
    const c = this.c, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = l[(Math.random() * l.length) | 0]; s.playbackRate.value = rate; s.loop = loop;
    let head = s; if (low) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; s.connect(f); head = f; }
    head.connect(g).connect(p); p.connect(this.out); p.connect(this.echo); const n = { s, g, p, at, gain, near }; this.place(n, true); s.start(c.currentTime + when); return n;
  }
  place(n, now) {
    let k = 1, pan = 0; if (n.at) { this.p.set(...n.at).sub(this.ear); const d = this.p.length(); k = n.near / Math.max(n.near, d); pan = d > .3 ? this.p.dot(this.right) / d * .75 : 0; }
    const t = this.c.currentTime; if (now) { n.g.gain.value = n.gain * k; n.p.pan.value = pan; } else { n.g.gain.setTargetAtTime(n.gain * k, t, .08); n.p.pan.setTargetAtTime(pan, t, .08); }
  }
  hum(freq, type, gain) { const c = this.c, o = type ? c.createOscillator() : c.createBufferSource(); if (type) { o.type = type; o.frequency.value = freq; } else { o.buffer = this.rumble; o.loop = true; o.loopEnd = this.rumble.loopEnd || 3.7; } const f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = gain; o.connect(f).connect(g).connect(this.out); o.start(); return { s: o, f, g }; }

  enter(level) {
    for (const n of this.live) { n.g.gain.setTargetAtTime(0, this.c.currentTime, .25); n.s.stop(this.c.currentTime + 1.2); } this.live = [];
    this.level = level; const L = this.L = PLACES[level.id] || PLACES.home, c = this.c;
    const n = Math.round(c.sampleRate * L.ring), b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let v = 0; for (let i = 0; i < n; i++) { const q = i / n; v += ((Math.random() * 2 - 1) - v) * (.75 - .5 * q); d[i] = v * Math.pow(1 - q, 2.6) * (i < 300 ? i / 300 : 1); } } this.echo.buffer = b; this.wet.gain.setTargetAtTime(L.wet, c.currentTime, .3);
    this.city = this.hum(L.muffle, null, 0); this.live.push(this.city); const birds = level.hour?.birds ?? 1;   // most of them sleep at night
    this.things = L.things.filter(t => t[0] !== 'bird' || birds).map(t => t[0] === 'bird' ? [...t.slice(0, 5), t[5] / birds] : t).map(t => ({ t, next: 1 + Math.random() * (t[5] || 1), on: null })); this.pass = 4;
    if (level.id === 'home') { this.fridge = this.hum(110, 'sawtooth', 0); this.fridge.s.frequency.value = 50; this.live.push(this.fridge); }
    if (level.id === 'street' || level.id === 'bus' || level.id === 'quai') { const e = this.engine = [this.hum(260, 'sawtooth', 0), this.hum(170, 'square', 0), this.hum(520, null, 0)]; this.live.push(...e); } else this.engine = null;
  }

  // What is underfoot: wood, carpet or concrete.
  floor(p) {
    const id = this.level.id; if (id === 'toits') return p.z > -17.2 && p.z < -8.1 || p.z < -36 ? 'wood' : 'concrete'; if (id === 'bus') return 'carpet'; if (id === 'metro' || id === 'boulangerie' || id === 'gare' || id === 'quai') return 'concrete'; if (id === 'street' || id === 'office') return p.y > .3 || (id === 'office' && p.z > .4) ? 'wood' : 'concrete';
    if (id === 'lobby') return Math.abs(p.x + .2) < .55 && p.z > .3 && p.z < 8.9 ? 'carpet' : 'concrete';
    if (p.y > .12) return 'carpet'; const r = APARTMENT.rooms.find(r => p.x >= r.x && p.x <= r.x + r.w && p.z >= r.z && p.z <= r.z + r.d);
    if (r && /tomette|marble/.test(r.floor)) return 'concrete'; const rug = APARTMENT.items.some(i => i.type === 'rug' && Math.abs(p.x - i.x) < (i.w || 2) / 2 && Math.abs(p.z - i.z) < (i.d || 1.4) / 2); return rug ? 'carpet' : 'wood';
  }

  update(dt, game) {
    const level = game.level, cam = game.camera; if (!level || !cam) return; if (level !== this.level) this.enter(level);
    const t = this.c.currentTime, L = this.L; this.ear.setFromMatrixPosition(cam.matrixWorld); this.right.set(1, 0, 0).transformDirection(cam.matrixWorld);
    // things in their places
    for (const q of this.things) { const [n, x, y, z, gain, every] = q.t; if (every) { if ((q.next -= dt) < 0) { q.next = every * (.5 + Math.random()); const far = /dog|bell/.test(n); this.clip(n, { at: [x + Math.random() * 4 - 2, y, z + Math.random() * 3 - 1.5], gain: gain * (n === 'clock' ? 1 : 2.2), near: far ? 5 : 3, rate: .92 + Math.random() * .16, low: level.id === 'home' || level.id === 'lobby' ? 2400 : 0 }); } } else if (!q.on) { q.on = this.clip(n, { at: [x, y, z], gain: gain * 2, loop: true, near: 1.6, low: n === 'crowd' ? 1500 : 0 }); if (q.on) this.live.push(q.on); } else this.place(q.on); }
    // the city: louder by a window or an open door, with a car going by now and then
    let open = 1; if (level.id === 'home') open = 1 + 1.6 * Math.max(0, 1 - this.ear.z / 3); if (level.id === 'lobby') open = 1 + 2 * Math.max(0, 1 - this.ear.z / 6);
    this.pass -= dt; const car = this.pass < 0 ? Math.sin(Math.min(1, -this.pass / 7) * Math.PI) : 0; if (this.pass < -7) this.pass = 5 + Math.random() * 14; this.city.g.gain.setTargetAtTime(L.city * (level.hour?.birds === 0 ? 1.7 : 2.6) * open * (1 + car * 1.3), t, .4); this.city.f.frequency.setTargetAtTime(L.muffle * (1 + car * .5) * Math.sqrt(open), t, .4);
    if (level.id === 'home') { const d = Math.hypot(this.ear.x - .5, this.ear.z - 5.2); this.fridge.g.gain.setTargetAtTime(.028 / (1 + d * d * .7), t, .2); }
    // the bus: engine note and road noise follow its speed
    if (this.engine) { const ride = level.id === 'bus', B = level.bus || {}, v = ride ? level.speed ?? 9 : B.phase === 'arrive' || B.phase === 'leave' ? B.v : 0, d = ride ? 0 : Math.hypot((B.x ?? 99) - this.ear.x, (B.z ?? -5.5) - this.ear.z), k = ride ? .55 : B.phase === 'wait' ? 0 : 1 / (1 + (d / 4.5) ** 2), gear = v < .3 ? 0 : (v % 4.6) / 4.6, f = 27 + gear * 17 + v * .6, shake = 1 + Math.sin(t * 31) * .05; const [a, b, r] = this.engine; a.s.frequency.setTargetAtTime(f * shake, t, .12); b.s.frequency.setTargetAtTime(f * 1.5, t, .12); a.g.gain.setTargetAtTime(.055 * k, t, .15); b.g.gain.setTargetAtTime(.014 * k, t, .15); r.g.gain.setTargetAtTime(k * (.07 + v * .026), t, .2); r.f.frequency.setTargetAtTime(240 + v * 60, t, .2); }
    // footsteps
    for (const h of new Set([...(level.humans || []), ...(level.people || [])])) { if (!h.root.visible || h.speed < .15) continue; const half = Math.floor(h.phase * 2), was = this.steps.get(h); this.steps.set(h, half); if (was == null || was === half) continue; const q = h.root.position; this.clip(this.floor(q), { at: [q.x, q.y + .05, q.z], gain: .42 * Math.min(1.2, .6 + h.speed * .35), near: 1.5, rate: (h.look.height || 1) < .8 ? 1.2 : .9 + Math.random() * .14 }); }
    // Pépin: soft pads, with a hint of claw on a hard floor
    const P = game.player, C = P.cat, n = Math.floor(C.gait * 4); if (n !== this.paw) { this.paw = n; if (!P.arc && !game.carrying && C.speed > .1 && C.root.visible) { const f = this.floor(P.pos), run = Math.min(1, C.speed / 2.4) * (P.sneaking ? .25 : 1 + (C.anger || 0) * .8); this.clip('soft', { at: P.pos.toArray(), gain: .10 * (.35 + run), near: .8, rate: 1.7 + Math.random() * .4, low: 1400 }); if (f !== 'carpet') this.clip(f, { at: P.pos.toArray(), gain: .055 * run, near: .8, rate: 2.1 + Math.random() * .4 }); } }
  }
}
