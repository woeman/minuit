// The sounds of rain, wings and a cross cat, made on the fly like the others in audio.js.
import { Audio } from '../audio.js';

Object.assign(Audio.prototype, {
  // wings clap as they go up: quick soft slaps that thin out as the bird gets away
  flutter(gain = 1) { for (let i = 0; i < 13; i++) { const w = i * .062 + Math.random() * .008, k = (1 - i / 14) * gain; this.noise(.035, 900 + Math.random() * 500, .8, 'bandpass', .22 * k, .004, w); this.noise(.02, 3400, .9, 'bandpass', .05 * k, .002, w + .012); } },
  flutters() { for (let i = 0; i < 4; i++) setTimeout(() => this.flutter(.75), i * 55 + Math.random() * 40); },
  hiss() { this.noise(.75, 5200, .7, 'bandpass', .16, .05); this.noise(.6, 2600, 1.2, 'bandpass', .07, .06); },
  growl() { this.tone(92, 1.9, 'sawtooth', .06, .3, 0, 118); this.tone(97, 1.9, 'sawtooth', .05, .3, 0, 109); this.noise(1.7, 300, 2, 'bandpass', .05, .3); },
  yowl() { if (this.scape?.clips.meow) for (const [rate, when, gain] of [[.74, 0, .55], [.70, .85, .5]]) this.scape.clip('meow', { rate, when, gain }); else this.meow(); },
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
