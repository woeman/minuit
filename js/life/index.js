// Everything that lives in a street besides the story: weather, pigeons, Marcel, people going by, and how they react.
// A level makes one of these, calls update() every frame, and keeps working if any part of it is left out.
import * as THREE from 'three';
import { Weather } from './weather.js';
import { Flock } from './pigeons.js';
import { Marcel } from './marcel.js';
import { Crowd } from './crowd.js';
import { RainSound } from './sound.js';
import { Lightning } from '../live.js';

export class Life {
  constructor(game, level, o) {
    this.game = game; this.level = level; level.life = this; this.said = {}; this.ups = 0;
    if (o.weather) { const w = this.weather = level.weather = new Weather(game, level.scene, o.weather); w.level = level; this.noise = new RainSound(game, w); this.storm = new Lightning(level, o.storm); this.bolt = 0; }
    if (o.flock) {
      const f = this.flock = new Flock(game, level, o.flock);
      f.onUp = (n, at) => { if (this.t - (this.clapped ?? -9) > .12) { this.clapped = this.t; game.sound(n > 3 ? 'flutters' : 'flutter'); } this.crowd?.turnHeads(at.clone().add(new THREE.Vector3(0, 2.2, 0)), 10, 2.6); };
      // a whole flock going up is worth a word, but not every time
      f.onScatter = (n) => { game.stats.pigeons = (game.stats.pigeons || 0) + n; if (n < 3 && game.player.stalking) this.once('pigeonNear'); if (n >= 3 && game.mode === 'play' && !this.marcel?.busy && !(this.t - (this.lastUp ?? -99) < 14)) { this.lastUp = this.t; game.say(['pigeonsUp', 'pigeonsUp2', 'pigeonsUp3', 'pigeonsUp4'][this.ups++ % 4], { quiet: true }); } };
    }
    if (o.crowd) { this.crowd = new Crowd(game, level, this.weather); o.crowd(this.crowd); level.people.push(...this.crowd.people); }
    if (o.marcel) {
      const m = this.marcel = new Marcel(game, level, o.marcel); (level.spots || (level.spots = [])).push(m.spot);
      m.onTell = () => this.crowd?.turnHeads(game.player.pos, 9, 2.6); m.onLost = () => { game.stats.stared = (game.stats.stared || 0) + 1; };
    }
    this.t = 0;
  }
  // Everyone in earshot looks round when he has a moan.
  heard() { this.marcel?.heard(); this.crowd?.turnHeads(this.game.player.pos, 5, 1.4); }
  reset() { this.crowd?.reset(); this.marcel?.reset(); }
  once(key, opts) { if (this.said[key] || this.game.talking || this.game.mode !== 'play' || this.marcel?.busy) return; this.said[key] = true; this.game.say(key, opts); }

  update(dt) {
    const G = this.game, W = this.weather; this.t += dt;
    if (W) {
      if (!W.surveyed && G.renderer && !G.loading && G.levelId === this.level.id) W.survey(G.renderer);
      W.update(dt); this.noise.update(dt);
      if (W.rain > .3) { this.once('rainOn'); if (this.said.rainOn && this.level.humans?.some(h => h.id === 'commuter' && h.root.visible)) this.once('rainThem'); }
      // lightning, with its thunder a moment behind it, and further behind each time as the storm goes off
      this.storm.update(dt, G.player.pos); if (this.clap > 0 && (this.clap -= dt) <= 0) G.sound('thunder');
      if (W.rain > .3 && G.mode === 'play' && (this.bolt -= dt) <= 0) { this.storm.strike(); this.clap = .7 + .5 * (this.bolts = (this.bolts || 0) + 1); this.bolt = 9 + Math.random() * 9; }
      if (this.said.rainOn && W.rain < .02) this.once('rainOff'); if (W.kind === 'clearing') this.once('wetFeet'); if (W.kind === 'gusty' && W.gust > .5 && this.t > 8) this.once('gusty');
    }
    this.flock?.update(dt); this.crowd?.update(dt); this.marcel?.update(dt);
  }
  leave() { this.weather?.leave(); this.flock?.dispose(); this.game.player.stalking = false; }
}
