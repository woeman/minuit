// The game playing itself: picks a style, goes through its chapters one after another, and tells the channel what is going on.
// The styles and the routes are in chapters.js, how he gets about in actor.js, the camera in cam.js, the address and the channel in link.js.
import { STYLES, CHAPTERS } from './chapters.js';
import { Actor } from './actor.js';
import { ShowCam } from './cam.js';
import { tell } from './link.js';
import { attempt } from '../attempts.js';
import { wardrobe } from '../wardrobe.js';

const LENGTH = { tour: 1910, prowl: 350, menace: 430, moonlight: 560 };    // roughly, in seconds
const MOST = 420, TRIES = 2;              // a chapter is never longer than this, and he is brought back so many times before it goes on without him

export class Show {
  // card(title, time): puts the caption up. over(): the last chapter is done. chapter: only that one.
  constructor(game, { style = null, chapter = null, card = () => { }, over = () => { } } = {}) {
    const ids = Object.keys(STYLES); this.id = STYLES[style] ? style : ids[(Math.random() * ids.length) | 0]; this.style = STYLES[this.id]; this.game = game; this.card = card; this.over = over;
    this.list = CHAPTERS[chapter] ? [chapter] : this.style.list; this.i = -1; this.told = false; this.cam = new ShowCam(game, this.style.taste); this.mine = { ...game.cat.look }; this.stopped = false;
  }
  start() { if (this.game.look) this.game.look.brighter = .22; this.step(true); }   // nobody is leaning in to a television: dark corners a little lighter
  get seconds() { return this.list === this.style.list ? LENGTH[this.id] : 150; }

  // On to the next chapter, in the dark.
  step(first) {
    if (this.stopped || this.going) return; this.i++; const id = this.list[this.i], C = this.C = CHAPTERS[id], G = this.game;
    if (!C) { this.stopped = true; tell('ended', { game: 'minuit', style: this.id }); this.over(); return; }
    this.going = true; this.t = 0; this.tries = 0;
    G.ui.fade(1, first ? 0 : .6, () => {
      if (this.stopped) return; this.actor = null; G.plan = attempt(C.plan); wardrobe.dress(id); G.stats = G.freshStats(); G.stats.watched = true; G.havoc.reset(); G.comeback.forget(); G.switching = false; G.player.stance = null;
      this.dress({ hat: null, scarf: null, ...this.style.look, ...C.look });
      this.build(C.scene ? { scene: C.scene } : {}, () => {
        if ((C.intro ?? this.style.intro) === false && G.mode === 'cut' && !C.scene) G.skipCut();
        this.going = false; G.whenReady?.(); G.whenReady = null; G.ui.fade(0, .9); this.card(C.title, C.time);
        if (!this.told) { this.told = true; tell('ready', { game: 'minuit', style: this.id, seconds: this.seconds }); }
        tell('chapter', { title: C.title || 'Home' });
      });
    });
  }
  build(opts, then) { this.cam.reset(); this.game.open(this.C.level, opts, then); }
  dress(look) { const G = this.game, L = { ...this.mine, ...look }; G.cat.setLook({ hat: L.hat || null, scarf: L.scarf || null }); }

  // The game asks for these: the route for a level it has just built; whether a level that says it is finished is.
  route(level, returned) {
    const C = this.C; if (returned) this.tries++;
    if (C.camera === false) this.game.rig.show = null; else this.game.rig.show = this.cam; this.cam.reset();
    return this.actor = new Actor(this.game, returned ? C.again || C.play : C.play || function* () { }, { nerve: this.style.nerve, gait: this.style.gait });
  }
  // A level is over: what comes after it is up to the running order.
  next() { this.step(); }

  update(dt) {
    if (this.stopped || this.going) return; const G = this.game; this.t += dt;
    if (G.mode === 'caught') return;
    if (this.tries > TRIES || this.t > MOST || G.mode === 'play' && this.actor?.done && (this.idle = (this.idle || 0) + dt) > 3) { this.idle = 0; this.step(); }
  }
  // Somebody has taken over.
  stop() { this.stopped = true; this.game.rig.show = null; this.game.show = null; if (this.game.look) this.game.look.brighter = 0; this.dress({}); }
}
