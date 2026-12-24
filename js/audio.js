// Sounds made on the fly with Web Audio: meows, purrs, doors, the bus, and a quiet waltz.
// Real recordings can replace any of these later.
export class Audio {
  constructor() { this.ctx = null; this.on = true; this.musicOn = true; this.music = null; }
  start() {
    if (this.ctx || typeof window === 'undefined') return;
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    this.master = this.ctx.createGain(); this.master.gain.value = .8; this.master.connect(this.ctx.destination);
    this.sfx = this.ctx.createGain(); this.sfx.connect(this.master);
    this.mus = this.ctx.createGain(); this.mus.gain.value = .22; this.mus.connect(this.master);
    const len = this.ctx.sampleRate * 2, b = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = b;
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
    const f = this[name]; if (f) f.call(this);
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
  purr() { for (let i = 0; i < 40; i++) this.noise(.03, 120, 1.2, 'lowpass', .25, .015, i * .045); }
  clink() { this.tone(2900, .25, 'sine', .12); this.tone(4100, .2, 'sine', .08, .01, .02); this.tone(2600, .3, 'sine', .1, .01, .42); this.noise(.08, 5000, 2, 'bandpass', .2, .002, .42); }
  crunch() { for (let i = 0; i < 6; i++) this.noise(.04, 2500 + Math.random() * 2000, 1, 'bandpass', .25, .002, i * .18 + Math.random() * .05); }
  coo() { for (let i = 0; i < 3; i++) this.tone(430, .22, 'sine', .08, .05, i * .35, 380); }
  scratch() { for (let i = 0; i < 8; i++) this.noise(.06, 3500, 1.5, 'bandpass', .18, .01, i * .11); }
  handle() { this.noise(.05, 2200, 4, 'bandpass', .4); this.noise(.06, 900, 3, 'bandpass', .3, .002, .12); }
  creak() { this.tone(180, .9, 'sawtooth', .05, .2, 0, 120); this.noise(.8, 400, 8, 'bandpass', .06, .2); }
  slam() { this.noise(.35, 140, 1, 'lowpass', .7, .002); this.tone(70, .3, 'sine', .4, .002); }
  bigdoor() { this.tone(110, 1.5, 'sawtooth', .04, .3, 0, 80); this.noise(1.4, 300, 6, 'bandpass', .05, .3); }
  doors() { this.noise(.7, 3000, .7, 'highpass', .15, .02); this.tone(880, .12, 'square', .03, .005, .02); }
  bus() { this.noise(3, 90, .8, 'lowpass', .35, .6); this.tone(55, 3, 'sawtooth', .05, .8); }
  busRide() { for (let i = 0; i < 6; i++) { this.noise(4, 80, .7, 'lowpass', .25, .8, i * 4); } }
  ding() { this.tone(988, .6, 'sine', .12); this.tone(784, .8, 'sine', .12, .01, .35); }
  // jumping: claws and a push of air, then soft paws or a heavier landing
  leap() { this.noise(.05, 2600, 1.2, 'bandpass', .07, .004); this.noise(.16, 700, .8, 'bandpass', .06, .04, .02); }
  pad() { this.noise(.07, 260, .9, 'lowpass', .28, .003); this.noise(.06, 220, .9, 'lowpass', .2, .003, .07); }
  thump() { this.noise(.12, 170, .9, 'lowpass', .6, .003); this.noise(.1, 150, .9, 'lowpass', .4, .003, .07); this.noise(.05, 1500, 1, 'bandpass', .05, .003); }
  tap() { for (let i = 0; i < 3; i++) this.noise(.03, 1800, 3, 'bandpass', .35, .001, i * .22); }
  gasp() { this.noise(.4, 1600, 1, 'bandpass', .08, .08); }
  caught() { this.tone(392, .5, 'triangle', .2); this.tone(311, .7, 'triangle', .2, .01, .35); this.tone(233, 1.2, 'triangle', .2, .01, .7); }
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
  stopMusic() { clearTimeout(this.music); this.music = null; }
  toggleMusic() { this.musicOn = !this.musicOn; if (this.musicOn) this.startMusic(); else this.stopMusic(); return this.musicOn; }
}
