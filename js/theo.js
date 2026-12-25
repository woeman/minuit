// Théo holds forth. Given an audience and a moment's quiet he shares a thought, and everybody within reach suffers.
//
//   const airs = new Airs(game, owner, { talks: AIRS.street, crowd: () => [commuter, student], when: () => atTheStop });
//   airs.update(dt);    every frame
//   airs.on             the first line he is saying (a key in lines-theo.js), or null
//   level.airs = airs    so that nobody waits for him to finish (Game.talking)
//   airs.at             whose eyes he is talking to
//
// While he talks he only has eyes for his audience (or, for a selfie, for himself), so it is a good moment to get past him.
// He never holds anything up: as soon as anybody else has something to say, whatever he had left to say goes unsaid.
import { LINES } from './lines.js';

// What he has ready for each audience: his line, and what somebody says back. They take turns.
export const AIRS = {
  street: [['airTV', 'airTV2'], ['airBread', 'airBread2'], ['airRain', 'airRain2'], ['airBus']],
  bus: [['airPhone'], ['airBridge', 'airBridge2'], ['airSelfie'], ['airCat', 'airCat2'], ['airHello', 'airHello2'], ['airMemo']],
  sofa: [['sofa1'], ['sofa2'], ['sofa3']],
};

const SUFFER = ['eyeroll', 'huff', 'eyeroll', 'watch', 'sigh'], pick = (a) => a[Math.floor(Math.random() * a.length)];

export class Airs {
  constructor(game, owner, { talks, crowd = () => [], when = () => true, first = 5, every = 11 }) { Object.assign(this, { game, owner, talks, crowd, when, every }); this.wait = first; this.on = null; }

  update(dt) {
    const G = this.game, o = this.owner, able = G.mode === 'play' && o.root.visible && !o.carry && !(o.meter > .42) && this.when();
    if (!this.on) { if (able && !G.talking && (this.wait -= dt) < 0) this.start(); return; }
    const mine = (l) => this.lines.includes(l.of) || this.lines.includes(l.after?.of), saying = G.line?.of === this.lines[0];
    if (G.lineQ.some(l => !mine(l) && !l.moan)) { G.lineQ = G.lineQ.filter(l => !mine(l)); return this.stop(); }
    if (!able || !G.speaking) return this.stop();
    if (saying) { this.t += dt; if (o.selfie && !this.snapped && this.t > 1.6) { this.snapped = true; G.sound('shutter'); } } else if (this.t > 0 && !this.over) { this.over = true; for (const h of this.near()) h.play(pick(SUFFER)); this.face(null); }
  }
  near() { return this.crowd().filter(h => h.root.visible && h.root.position.distanceTo(this.owner.root.position) < 4); }
  start() {
    const G = this.game, [key, answer] = G.retort(this.talks); this.on = key; this.lines = [LINES[key], LINES[answer]].filter(Boolean); this.t = 0; this.over = this.snapped = false; this.wait = this.every;
    const to = this.near().find(h => h.id === LINES[answer]?.who) || pick(this.near());
    this.face(key === 'airSelfie' ? 'selfie' : key === 'airPhone' || key === 'airMemo' ? null : to);   // those two he says to his phone
    G.say(key); if (answer && (!to || to.id === LINES[answer].who)) G.say(answer);
  }
  // who: somebody to talk at, 'selfie', or null when he has finished
  face(who) {
    const o = this.owner; o.selfie = who === 'selfie';
    if (this.at && o.lookAt === this.at) { o.lookAt = null; o.keepLook = false; }
    this.at = who?.root ? who.eye : null; o.blind = !!who; if (this.at) { o.lookAt = this.at; o.keepLook = true; }
  }
  stop() { this.on = null; this.face(null); }
}
