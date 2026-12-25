// The eye at the top of the screen: how close anybody is to catching him.
// Shut: nobody can see him. It opens as somebody notices, fills with red, and stares when one is after him.
// The marks round it point to whoever it is, as seen from where the camera looks (up is ahead).
const NS = 'http://www.w3.org/2000/svg', LIDS = (k) => `M4 32 Q36 ${32 - 30 * k} 68 32 Q36 ${32 + 30 * k} 4 32Z`;

export class Gauge {
  constructor(el) {
    this.el = el; this.word = el.querySelector('.word'); this.lid = el.querySelector('.lid'); this.fill = el.querySelector('.fill'); this.ball = el.querySelector('.ball'); this.pupil = el.querySelector('.pupil'); this.clip = el.querySelector('clipPath path'); this.marks = el.querySelector('.marks');
    this.open = 0; this.v = 0; this.x = 0; this.last = 0;
  }
  // v: 0 to 1. info: { hunted, heard, sneaking, near, from: [{ a, v, hunting }] } from stealth.js
  set(v, hidden, info = {}) {
    const now = performance.now(), dt = Math.min(.1, (now - this.last) / 1000); this.last = now;
    const { hunted, heard, sneaking, near, from = [] } = info, to = (a, b, r) => a + (b - a) * (1 - Math.exp(-dt * r)), E = this.el;
    const lead = from.reduce((m, f) => (!m || f.v > m.v ? f : m), null);
    this.v = to(this.v, v, 14); this.open = to(this.open, hunted ? 1 : hidden && v < .3 ? 0 : .16 + .84 * v, 9); this.x = to(this.x, lead ? Math.sin(lead.a) * 9 * Math.min(1, v * 2) : 0, 7);
    E.style.opacity = v > .03 || hidden || hunted ? 1 : sneaking || near ? .72 : 0;
    const d = LIDS(this.open); this.lid.setAttribute('d', d); this.clip.setAttribute('d', d);
    this.ball.setAttribute('transform', `translate(${this.x.toFixed(2)} 0)`); this.pupil.setAttribute('rx', (2 + 3.4 * this.v).toFixed(2));
    this.fill.setAttribute('height', (60 * this.v).toFixed(1)); this.fill.setAttribute('y', (62 - 60 * this.v).toFixed(1));
    E.classList.toggle('alert', v > .42); E.classList.toggle('hunted', !!hunted); E.classList.toggle('hid', !!hidden && !hunted);
    const word = hunted ? 'Run!' : hidden ? 'Hidden' : v > .42 ? 'Noticed' : heard ? 'Heard' : sneaking ? 'Sneaking' : '';
    if (word !== this.said) this.word.textContent = this.said = word;
    while (this.marks.children.length < from.length) { const m = document.createElementNS(NS, 'path'); m.setAttribute('d', 'M36 -9 l5 8 q-5 -2.6 -10 0z'); this.marks.append(m); }
    [...this.marks.children].forEach((m, i) => { const f = from[i]; m.style.opacity = f ? Math.min(1, .25 + f.v) : 0; if (f) { m.setAttribute('transform', `rotate(${(f.a * 57.3).toFixed(1)} 36 32)`); m.classList.toggle('on', f.v > .42); } });
  }
}
