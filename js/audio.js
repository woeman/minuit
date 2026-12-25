// Sounds: recordings from art/sounds where there is one, otherwise made on the fly with Web Audio, and a quiet waltz.
// What surrounds you (city, footsteps, engine) is in soundscape.js.
import { Soundscape } from './soundscape.js';
import { Voice } from './voice.js';
import { NOISES } from './cat-noises.js';

// Which recordings stand for a sound: [name, loudness, speed, seconds later]
const TAKES = {
  meow: [['meow', .5, () => .92 + Math.random() * .2]], grumble: [['meow', .3, () => .56 + Math.random() * .12]], clink: [['cup', .5, 1], ['cup', .35, 1.12, .4]], crunch: [['eat', .5, 1.15], ['eat', .5, 1.3, .8]], scratch: [0, .13, .27, .4, .55].map((w, i) => ['scratch', .4, .8 + i * .05, w]),
  handle: [['latch', .7, 1]], keys: [['latch', .3, 1.9], ['latch', .25, 2.2, .12], ['latch', .2, 2.05, .25]], creak: [['open', .6, .9], ['creak', .35, .8, .25]], slam: [['close', .9, .9], ['thud', .6, .7, .02]], bigdoor: [['latch', .7, .7], ['creak', .5, .6, .3], ['thud', .5, .55, 1.3]], ding: [['ding', .45, 1]],
  nudge: [['glass', .4, () => 1.3 + Math.random() * .2]], nudgeMetal: [['clang', .16, 1.7]], nudgeCard: [['card', .3, 1.6]], smash: [['smash', .75, 1], ['smash', .5, 1.25, .05], ['glass', .35, 1.5, .16], ['glass', .25, 1.8, .3], ['glass', .18, 2.1, .46]],
  crash: [['china', .7, 1], ['smash', .4, .85, .03], ['china', .3, 1.7, .17], ['china', .2, 2.1, .33]], clang: [['clang', .6, () => .8 + Math.random() * .15]], crumple: [['card', .55, .8], ['soft', .3, .8, .08]], rake: [['scratch', .4, () => .85 + Math.random() * .25], ['rip', .3, () => .75 + Math.random() * .2, .06]],
  tap: [0, .22, .44].map(w => ['glass', .5, () => 1.1 + Math.random() * .1, w]), pad: [['soft', .4, 1.2], ['soft', .3, 1.35, .06]], thump: [['land', .55, 1.1], ['soft', .4, 1, .07]],
  hiss: [['hiss', .4, () => .84 + Math.random() * .1]], growl: [['growl', .5, () => .8 + Math.random() * .1]], purr: [['purr', .42, 1]],   // any cat; Pépin's own noises are in cat-noises.js
};
export class Audio {
  constructor() { this.ctx = null; this.on = true; this.musicOn = true; this.music = null; this.voicesOn = true; this.voice = new Voice(this); }
  start() {
    if (this.ctx || typeof window === 'undefined') return;
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    this.master = this.ctx.createGain(); this.master.gain.value = .8; const lid = this.ctx.createDynamicsCompressor(); lid.threshold.value = -12; lid.ratio.value = 8; lid.attack.value = .004; lid.release.value = .2; this.master.connect(lid).connect(this.ctx.destination); // never harsh
    this.sfx = this.ctx.createGain(); this.sfx.connect(this.master);
    this.mus = this.ctx.createGain(); this.mus.gain.value = .22; this.mus.connect(this.master);
    this.voices = this.ctx.createGain(); this.voices.gain.value = 1.25; this.voices.connect(this.master);
    const len = this.ctx.sampleRate * 2, b = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = b;
    this.scape = new Soundscape(this);
    if (this.musicOn) this.startMusic();
  }
  get t() { return this.ctx.currentTime; }
  env(g, t, a, peak, dec) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + dec); }
  noise(dur, freq, q = 1, type = 'bandpass', peak = .5, a = .005, when = 0) {
    const c = this.ctx, t = this.t + when, s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); this.env(g, t, a, peak, dur);
    s.connect(f).connect(g).connect(this.sfx); s.start(t, Math.random()); s.stop(t + a + dur + .05);
    return { f, g, t };
  }
  tone(freq, dur, type = 'sine', peak = .3, a = .01, when = 0, glide) {
    const c = this.ctx, t = this.t + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
    this.env(g, t, a, peak, dur); o.connect(g).connect(this.sfx); o.start(t); o.stop(t + a + dur + .05);
  }
  play(name) {
    if (!this.ctx || !this.on) return;
    const takes = TAKES[name];
    if (takes && this.scape?.clips[takes[0][0]]) { for (const [n, gain, rate, when] of takes) this.scape.clip(n, { gain, rate: typeof rate === 'function' ? rate() : rate, when }); return; }
    const f = this[name]; if (f) f.call(this);
  }
  // One of Pépin's cat noises. Returns how long it lasts, in seconds, or 0 if nothing can be heard.
  cat(kind) {
    if (!this.ctx || !this.on) return 0;
    const N = NOISES[kind], clip = N.clips[(Math.random() * N.clips.length) | 0], rate = N.rate[0] + Math.random() * (N.rate[1] - N.rate[0]), n = this.scape?.clip(clip, { gain: N.gain, rate });
    if (!n) { this[N.made]?.(); return .6; }
    return n.s.buffer.duration / rate;
  }
  meow() {
    const c = this.ctx, t = this.t, o = c.createOscillator(), g = c.createGain();
    const p = .9 + Math.random() * .25;
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(420 * p, t); o.frequency.linearRampToValueAtTime(760 * p, t + .18); o.frequency.linearRampToValueAtTime(540 * p, t + .55);
    const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 6;
    f1.frequency.setValueAtTime(700, t); f1.frequency.linearRampToValueAtTime(1500, t + .2); f1.frequency.linearRampToValueAtTime(900, t + .55);
    const f2 = c.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = 3200;
    const vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 7; vg.gain.value = 12; vib.connect(vg).connect(o.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.35, t + .06); g.gain.setValueAtTime(.3, t + .4); g.gain.exponentialRampToValueAtTime(.0001, t + .62);
    o.connect(f1).connect(f2).connect(g).connect(this.sfx); o.start(t); vib.start(t); o.stop(t + .7); vib.stop(t + .7);
  }
  grumble() { this.tone(230, .5, 'sawtooth', .05, .08, 0, 130); this.noise(.45, 420, 3, 'bandpass', .08, .08); }   // low, short and going down at the end
  purr() { // about 25 little pulses a second, louder breathing in than out
    const c = this.ctx, t = this.t, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), o = c.createOscillator(), d = c.createGain(), e = c.createGain(); s.buffer = this.noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 260; f.Q.value = 2; o.type = 'sawtooth'; o.frequency.value = 25; d.gain.value = .5; g.gain.value = .5; o.connect(d).connect(g.gain);
    e.gain.setValueAtTime(0, t); for (let i = 0; i < 4; i++) { e.gain.linearRampToValueAtTime(.55, t + i * 1.5 + .5); e.gain.linearRampToValueAtTime(.12, t + i * 1.5 + .75); e.gain.linearRampToValueAtTime(.38, t + i * 1.5 + 1.1); e.gain.linearRampToValueAtTime(.08, t + i * 1.5 + 1.5); } e.gain.linearRampToValueAtTime(0, t + 6.4); s.connect(f).connect(g).connect(e).connect(this.sfx); s.start(t); o.start(t); s.stop(t + 6.5); o.stop(t + 6.5);
  }
  clink() { this.tone(2900, .25, 'sine', .12); this.tone(4100, .2, 'sine', .08, .01, .02); this.tone(2600, .3, 'sine', .1, .01, .42); this.noise(.08, 5000, 2, 'bandpass', .2, .002, .42); }
  crunch() { for (let i = 0; i < 6; i++) this.noise(.04, 2500 + Math.random() * 2000, 1, 'bandpass', .25, .002, i * .18 + Math.random() * .05); }
  coo() { for (let i = 0; i < 3; i++) this.tone(430, .22, 'sine', .08, .05, i * .35, 380); }
  nudge() { this.tone(2700, .12, 'sine', .08); }
  nudgeMetal() { this.tone(1500, .1, 'triangle', .06); }
  nudgeCard() { this.noise(.06, 900, 1, 'bandpass', .15); }
  smash() { this.noise(.25, 5200, .8, 'highpass', .4, .002); for (let i = 0; i < 6; i++) this.tone(2400 + Math.random() * 3200, .12, 'sine', .07, .002, .03 + Math.random() * .35); }
  crash() { this.noise(.2, 2200, .7, 'bandpass', .5, .002); for (let i = 0; i < 5; i++) this.tone(1100 + Math.random() * 1500, .08, 'triangle', .07, .002, .03 + Math.random() * .3); }
  clang() { this.tone(640, .5, 'triangle', .14, .002); this.tone(1730, .35, 'sine', .08, .002); }
  crumple() { for (let i = 0; i < 4; i++) this.noise(.06, 700 + Math.random() * 900, 1, 'bandpass', .2, .004, i * .06); }
  rake() { this.noise(.22, 2600, 1.2, 'bandpass', .22, .02); }
  scratch() { for (let i = 0; i < 8; i++) this.noise(.06, 3500, 1.5, 'bandpass', .18, .01, i * .11); }
  keys() { for (let i = 0; i < 4; i++) this.tone(3200 + i * 370, .09, 'sine', .06, .002, i * .07); }
  handle() { this.noise(.05, 2200, 4, 'bandpass', .4); this.noise(.06, 900, 3, 'bandpass', .3, .002, .12); }
  creak() { this.tone(180, .9, 'sawtooth', .05, .2, 0, 120); this.noise(.8, 400, 8, 'bandpass', .06, .2); }
  slam() { this.noise(.35, 140, 1, 'lowpass', .7, .002); this.tone(70, .3, 'sine', .4, .002); }
  bigdoor() { this.tone(110, 1.5, 'sawtooth', .04, .3, 0, 80); this.noise(1.4, 300, 6, 'bandpass', .05, .3); }
  doors() { this.noise(.9, 2600, .6, 'highpass', .13, .03); this.noise(.12, 180, 1, 'lowpass', .5, .004, .75); this.tone(880, .12, 'square', .02, .005, .02); } // air, then the leaves meet
  ding() { this.tone(988, .6, 'sine', .12); this.tone(784, .8, 'sine', .12, .01, .35); }
  shutter() { this.noise(.03, 4200, 2, 'bandpass', .3, .001); this.noise(.04, 2600, 2, 'bandpass', .22, .002, .07); }
  // jumping: claws and a push of air, then soft paws or a heavier landing
  leap() { this.noise(.05, 2600, 1.2, 'bandpass', .07, .004); this.noise(.16, 700, .8, 'bandpass', .06, .04, .02); }
  pad() { this.noise(.07, 260, .9, 'lowpass', .28, .003); this.noise(.06, 220, .9, 'lowpass', .2, .003, .07); }
  thump() { this.noise(.12, 170, .9, 'lowpass', .6, .003); this.noise(.1, 150, .9, 'lowpass', .4, .003, .07); this.noise(.05, 1500, 1, 'bandpass', .05, .003); }
  tap() { for (let i = 0; i < 3; i++) this.noise(.03, 1800, 3, 'bandpass', .35, .001, i * .22); }
  gasp() { this.noise(.4, 1600, 1, 'bandpass', .08, .08); }
  caught() { this.tone(392, .5, 'triangle', .2); this.tone(311, .7, 'triangle', .2, .01, .35); this.tone(233, 1.2, 'triangle', .2, .01, .7); }
  // a mime has seen him: two plucked strings, a long way apart
  spotted() { [[196, 0], [277, .02], [588, .13], [831, .15]].forEach(([f, w]) => this.tone(f, .55, 'sawtooth', .045, .004, w, f * .985)); this.noise(.12, 2400, 1.5, 'bandpass', .12); }
  // the mimes' tricks (mime-tricks.js): knocking on nothing, and a rope of it
  boxUp() { for (let i = 0; i < 4; i++) { this.tone(520 + i * 90, .09, 'sine', .11, .003, .1 + i * .26); this.noise(.04, 1500 + i * 200, 5, 'bandpass', .2, .002, .1 + i * .26); } }
  boxShut() { this.tone(210, .35, 'sine', .28, .003, 0, 140); this.tone(1320, .7, 'sine', .06, .003); this.noise(.09, 700, 3, 'bandpass', .3, .002); }
  boxThud() { this.tone(165, .22, 'sine', .3, .002, 0, 110); this.tone(980, .3, 'sine', .05, .002); this.noise(.06, 480, 3, 'bandpass', .25, .002); }
  boxLoose() { this.noise(.05, 2300, 5, 'bandpass', .25, .002); this.noise(.05, 1700, 5, 'bandpass', .2, .002, .11); }
  twirl() { for (let i = 0; i < 4; i++) this.noise(.16, 620 + i * 90, 2.5, 'bandpass', .14, .07, i * .23); }
  swish() { const n = this.noise(.3, 700, 2, 'bandpass', .3, .05); n.f.frequency.exponentialRampToValueAtTime(2600, n.t + .3); }
  taut() { this.tone(120, .3, 'triangle', .25, .003, 0, 210); this.noise(.2, 900, 4, 'bandpass', .15, .02); }
  haul() { this.tone(95, .35, 'sawtooth', .035, .08, 0, 125); this.noise(.3, 420, 5, 'bandpass', .1, .08); }
  snap() { this.noise(.05, 2600, 1, 'highpass', .45, .001); this.tone(420, .5, 'triangle', .2, .002, 0, 70); }
  spotOn() { this.noise(.07, 1500, 1.5, 'bandpass', .4, .001); this.noise(.16, 190, 1, 'lowpass', .5, .002, .02); }   // a big lamp being thrown on
  spotOff() { this.noise(.05, 1100, 1.5, 'bandpass', .2, .001); this.noise(.1, 160, 1, 'lowpass', .25, .002, .02); }
  chime() { [784, 1175].forEach((f, i) => this.tone(f, .5, 'triangle', .1, .01, i * .11)); }
  medal() { [523, 784, 988].forEach((f, i) => this.tone(f, .55, 'triangle', .1, .01, i * .12)); }
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .6, 'triangle', .14, .01, i * .14)); }

  // A slow, quiet waltz in 3/4 (original): soft electric-piano chords and a wandering tune.
  startMusic() {
    if (!this.ctx || this.music) return;
    const chords = [[50, 57, 61, 66], [55, 59, 62, 66], [47, 54, 59, 62], [52, 56, 59, 64], [50, 57, 62, 64], [55, 59, 64, 67], [45, 52, 57, 61], [52, 57, 59, 64]];
    const scale = [62, 64, 66, 69, 71, 74, 76, 78];
    const beat = .62; let bar = 0, next = this.t + .1, note = 3;
    const hz = m => 440 * Math.pow(2, (m - 69) / 12);
    const ep = (m, when, dur, peak) => {
      const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o2.type = 'sine'; o.frequency.value = hz(m); o2.frequency.value = hz(m) * 2.001;
      const g2 = c.createGain(); g2.gain.value = .18;
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(peak, when + .015); g.gain.exponentialRampToValueAtTime(.0001, when + dur);
      o.connect(g); o2.connect(g2).connect(g); g.connect(this.mus); o.start(when); o2.start(when); o.stop(when + dur + .1); o2.stop(when + dur + .1);
    };
    const tick = () => {
      if (!this.musicOn) return;
      while (next < this.t + 1.5) {
        const ch = chords[bar % chords.length];
        ep(ch[0] - 12, next, beat * 3, .18);
        ep(ch[1], next + beat, beat * 1.6, .07); ep(ch[2], next + beat, beat * 1.6, .07);
        ep(ch[1], next + beat * 2, beat * 1.6, .06); ep(ch[3], next + beat * 2, beat * 1.6, .06);
        if (bar % 2 === 0 || Math.random() < .6) {
          note = Math.max(0, Math.min(scale.length - 1, note + [-2, -1, -1, 0, 1, 1, 2][(Math.random() * 7) | 0]));
          ep(scale[note], next + (Math.random() < .5 ? 0 : beat), beat * 2.6, .1);
          if (Math.random() < .5) ep(scale[Math.max(0, note - 1)], next + beat * 2, beat * 1.2, .07);
        }
        next += beat * 3; bar++;
      }
      this.music = setTimeout(tick, 500);
    };
    tick();
  }
  toggleVoices() { this.voicesOn = !this.voicesOn; if (!this.voicesOn) this.voice.hush(); return this.voicesOn; }
  // The pause menu stops every sound where it is.
  pause(on) { if (on) this.ctx?.suspend(); else this.ctx?.resume(); }
  stopMusic() { clearTimeout(this.music); this.music = null; }
  toggleMusic() { this.musicOn = !this.musicOn; if (this.musicOn) this.startMusic(); else this.stopMusic(); return this.musicOn; }
}
