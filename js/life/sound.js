// The sounds of rain, wings and a cross cat, made on the fly like the others in audio.js.
import { Audio } from '../audio.js';

// Tunes for the duel. notes: [MIDI number, quavers], bass: the same, but where in the bar. every, from: in bars.
const HABANERA = { every: 10, from: 2, bass: [[38, 0], [45, 1.5], [53, 2], [45, 3]], notes: [[74, 1], [73, 1], [72, 1], [72, .5], [72, .5], [71, 1], [70, 1], [69, 1], [69, .5], [69, .5], [68, 1], [67, 1], [65, .5], [67, .5], [65, .5], [64, .5], [65, .67], [67, .67], [65, .66], [64, 2],
      [72, 1], [71, 1], [70, 1], [70, .5], [70, .5], [69, 1], [68, 1], [67, 1], [67, .5], [67, .5], [65, 1], [64, 1], [62, .5], [64, .5], [62, .5], [61, .5], [62, .67], [64, .67], [62, .66], [62, 2]] };
const MARSEILLAISE = { every: 10, from: 0, wait: 3, drum: true, bass: [[48, 0], [55, 2]], notes: [[67, .25], [67, .5], [67, .25], [72, 1], [72, 1], [74, 1], [74, 1], [79, 1.5], [76, .5], [72, .5], [72, .25], [76, .25], [72, 1], [69, 1], [77, 2], [74, .75], [71, .25], [72, 2]] };

Object.assign(Audio.prototype, {
  // wings clap as they go up: quick soft slaps that thin out as the bird gets away
  flutter(gain = 1) { for (let i = 0; i < 13; i++) { const w = i * .062 + Math.random() * .008, k = (1 - i / 14) * gain; this.noise(.035, 900 + Math.random() * 500, .8, 'bandpass', .22 * k, .004, w); this.noise(.02, 3400, .9, 'bandpass', .05 * k, .002, w + .012); } },
  flutters() { for (let i = 0; i < 4; i++) setTimeout(() => this.flutter(.75), i * 55 + Math.random() * 40); },
  hiss() { this.noise(.75, 5200, .7, 'bandpass', .16, .05); this.noise(.6, 2600, 1.2, 'bandpass', .07, .06); },
  growl() { this.tone(92, 1.9, 'sawtooth', .06, .3, 0, 118); this.tone(97, 1.9, 'sawtooth', .05, .3, 0, 109); this.noise(1.7, 300, 2, 'bandpass', .05, .3); },
  yowl() { if (this.scape?.clips.meow) for (const [rate, when, gain] of [[.74, 0, .55], [.70, .85, .5]]) this.scape.clip('meow', { rate, when, gain }); else this.meow(); },
  // the duel: a paw going by, a soft slap, a loaf breaking, knuckles on marble
  swish() { this.noise(.13, 1500, 1.1, 'bandpass', .16, .035); },
  slap() { this.noise(.05, 1700, .8, 'bandpass', .5, .001); this.noise(.09, 420, .9, 'lowpass', .45, .002); },
  snap() { this.noise(.03, 2600, .8, 'bandpass', .5, .001); for (let i = 0; i < 7; i++) this.noise(.03, 2200 + Math.random() * 2600, 1.4, 'bandpass', .16, .001, .02 + i * .025); },
  knock() { this.noise(.07, 480, 2.5, 'bandpass', .5, .002); this.tone(310, .1, 'triangle', .12, .002, 0, 240); },
  // The Habanera from Carmen (Bizet, 1875), on the same soft piano as the waltz, which waits its turn.
  habanera(on) { this.duelTune(on, HABANERA); },
  // La Marseillaise (Rouget de Lisle, 1792), for when he calls up the army, and back to the Habanera when they have gone.
  marseillaise(on) { this.duelTune(true, on ? MARSEILLAISE : HABANERA); },
  duelTune(on, tune) {
    clearTimeout(this.duelT); this.duelT = null; if (!this.ctx) return;
    if (!on) { if (this.musicOn && !this.music) this.startMusic(); return; }
    this.stopMusic(); let next = this.t + .15, bar = 0; const Q = .27, hz = m => 440 * 2 ** ((m - 69) / 12);   // Q: a quaver, four to the bar
    const note = (m, when, dur, peak) => { const c = this.ctx, g = c.createGain(); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(peak, when + .012); g.gain.exponentialRampToValueAtTime(.0001, when + dur); g.connect(this.mus); for (const [k, v] of [[1, 1], [2.001, .22]]) { const o = c.createOscillator(), h = c.createGain(); h.gain.value = v; o.frequency.value = hz(m) * k; o.connect(h).connect(g); o.start(when); o.stop(when + dur + .05); } };
    const tick = () => {
      if (this.musicOn) while (next < this.t + 1.2) {
        for (const [m, at] of tune.bass) note(m, next + at * Q, Q * 1.6, .2); if (tune.drum) for (const at of [0, 1, 2, 2.5, 3, 3.5]) this.noise(.05, 900, .8, 'bandpass', at % 2 ? .05 : .09, .002, next - this.t + at * Q);
        if (bar % tune.every === tune.from) { let w = next + (tune.wait || 0) * Q; for (const [m, d] of tune.notes) { note(m, w, d * Q * 1.5, .13); w += d * Q; } }
        next += Q * 4; bar++;
      } else next = this.t + .3;
      this.duelT = setTimeout(tick, 300);
    };
    tick();
  },
  thunder() { this.noise(3.6, 90, .7, 'lowpass', .5, .5, .4); this.noise(2.2, 60, .7, 'lowpass', .45, .3, 1.7); this.noise(2.6, 130, .7, 'lowpass', .18, .8, 2.6); },
});

// Rain: a hiss in the air, a lower patter on the ground, and single drops close by.
export class RainSound {
  constructor(game, weather) { this.game = game; this.w = weather; this.next = 0; }
  update(dt) {
    const a = this.game.audio, S = a?.scape, r = this.w.rain; if (!S || S.level !== this.w.level) return; const t = a.ctx.currentTime;
    if (!this.on && r > .01) this.on = [['highpass', 3800, .5], ['bandpass', 950, .6], ['lowpass', 420, .5]].map(([type, f, q]) => { const c = a.ctx, s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); s.buffer = a.noiseBuf; s.loop = true; F.type = type; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; s.connect(F).connect(g).connect(S.out); s.start(t, Math.random()); const n = { s, f: F, g }; S.live.push(n); return n; });
    if (!this.on) return; const dry = this.w.open(this.game.player.pos) ? 1 : .6;
    [.030 * dry, .034, .05].forEach((k, i) => this.on[i].g.gain.setTargetAtTime(k * r, t, .4)); this.on[0].f.frequency.setTargetAtTime(dry < 1 ? 5200 : 3800, t, .3);
    if (r > .1 && (this.next -= dt) < 0) { this.next = .05 + Math.random() * .22 / r; a.tone(900 + Math.random() * 1700, .03, 'sine', .012 * r, .002, 0, 600 + Math.random() * 500); }
    if (S.level === this.w.level && S.level.id && this.w.gust > .5 && !(this.blew > 0)) { this.blew = 5; a.noise(2.4, 380, .8, 'bandpass', .05 * this.w.gust, 1.1); } this.blew = (this.blew || 0) - dt;
  }
}
