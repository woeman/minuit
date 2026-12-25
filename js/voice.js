// Everyone's voice. Each line in lines.js has a recording in art/voices, made by tools/voices.
// A recording is found by who says it and the exact words, so a line that is new or reworded is simply
// silent (its caption still shows) until tools/voices/build.sh is run again.
import { VOICES } from './voice-list.js';
import { broad } from './dialect.js';

export const words = (l) => (l.who === 'pepin' ? broad(l.en) : l.fr || l.en) || '';
export function voiceKey(who, text) {
  let a = 0x811c9dc5, b = 0x1000193;
  for (const c of `${who}|${text}`) { const n = c.codePointAt(0); a = Math.imul(a ^ n, 0x01000193); b = Math.imul(b ^ n, 0x5bd1e995) ^ (b >>> 15); }
  return (a >>> 0).toString(36).padStart(7, '0') + (b >>> 0).toString(36).slice(-3).padStart(3, '0');
}
// How long the recording of a line lasts, in seconds; 0 if there isn't one.
export const spoken = (l) => VOICES[voiceKey(l.who, words(l))] || 0;

const KEEP = 40;   // recordings held in memory, unpacked

export class Voice {
  constructor(audio) { this.audio = audio; this.clips = new Map(); this.now = null; this.turn = 0; this.chain = null; }

  // Get a line ready before it is needed.
  fetch(l) {
    const c = this.audio.ctx, k = voiceKey(l.who, words(l));
    if (!c || !this.audio.voicesOn || !VOICES[k]) return Promise.resolve(null);
    let p = this.clips.get(k); this.clips.delete(k);
    if (!p) p = fetch(`art/voices/${k}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => c.decodeAudioData(b)).catch(() => { this.clips.delete(k); return null; });
    this.clips.set(k, p);
    if (this.clips.size > KEEP) this.clips.delete(this.clips.keys().next().value);
    return p;
  }

  // Say a line, cutting off whatever was being said. started(secs) is called when it is heard.
  async say(l, { delay = 0, from = null, started } = {}) {
    this.stop();
    const c = this.audio.ctx, turn = this.turn; if (!c || !this.audio.voicesOn) return;
    const at = c.currentTime + delay, buf = await this.fetch(l);
    if (!buf || turn !== this.turn) return;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = buf;
    s.connect(g).connect(p); p.connect(this.audio.voices);
    // people are in the room; Pépin is in his own head
    if (l.who !== 'pepin' && this.audio.scape) p.connect(this.audio.scape.echo);
    const n = this.now = { s, g, p, from, who: l.who }; this.place(true);
    s.onended = () => { if (this.now === n) { this.now = null; this.duck(false); } };
    s.start(Math.max(at, c.currentTime)); this.duck(true);
    started?.(buf.duration + Math.max(0, at - c.currentTime));
  }
  // Several lines, one after another.
  run(lines, delay = 0) {
    this.hush(); const chain = this.chain = {}; let t = delay;
    for (const l of lines) { this.fetch(l); setTimeout(() => { if (this.chain === chain) this.say(l); }, t * 1000); t += spoken(l) + .35; }
  }
  stop() {
    this.turn++; const n = this.now; this.now = null; if (!n) return;
    const t = this.audio.t; n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, .025); n.s.stop(t + .15); this.duck(false);
  }
  hush() { this.chain = null; this.stop(); }

  // The music and the city step back while someone is talking.
  duck(on) {
    const t = this.audio.t, k = on ? .12 : .5;
    this.audio.mus.gain.setTargetAtTime(on ? .09 : .22, t, k);
    this.audio.scape?.out.gain.setTargetAtTime(on ? .55 : 1, t, k);
  }
  // Voices come from whoever is speaking, but never too far off to follow.
  place(now) {
    const n = this.now, S = this.audio.scape; if (!n) return;
    let k = 1, pan = 0;
    if (n.from && S) { const e = n.from.eye, v = S.p.set(e.x, e.y, e.z).sub(S.ear), d = v.length(); k = Math.max(.5, Math.min(1, 2.2 / Math.max(d, .1))); pan = d > .3 ? v.dot(S.right) / d * .6 : 0; }
    const t = this.audio.t;
    if (now) { n.g.gain.value = k; n.p.pan.value = pan; } else { n.g.gain.setTargetAtTime(k, t, .1); n.p.pan.setTargetAtTime(pan, t, .1); }
  }
}
