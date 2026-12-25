// How the people act: the faces they pull, what they do with their hands, and which of it goes with which line.
// human.js plays it on their bodies. Nothing here changes what anybody can see, so sneaking past them stays the same.
import { LINES } from './lines.js';

const smooth = (t) => t * t * (3 - 2 * t);
// The value at time t of a curve written as [time, value, time, value, ...]. It eases from one to the next and is 0 before and after.
export function at(c, t) {
  if (!c || t <= 0) return 0;
  let t0 = 0, v0 = 0;
  for (let i = 0; i < c.length; i += 2) { if (t < c[i]) return v0 + (c[i + 1] - v0) * smooth((t - t0) / (c[i] - t0)); t0 = c[i]; v0 = c[i + 1]; }
  return v0;
}

// ---------- faces ----------
// 1 is as far as a shape goes on a real face; a little more is allowed for a really big smile.
// Made of the face shapes in art/people (see MORPH in tools/people/build.py), plus a little posture:
// nod (+ chin down), tilt (head on one side), clav (shoulders up), lean (forward), and gx, gy (where the eyes go; + is his left, + is down).
export const MOODS = {
  calm: { smile: .12 },
  warm: { smile: .4, squint: .1 },
  polite: { smile: .45, browUpL: .3, browUpR: .3, nod: .04 },
  fond: { smile: 1.05, squint: .2, browIn: .45, tilt: .10 },
  tender: { smile: .85, squint: .25, browIn: .8, tilt: .13, nod: .05 },
  delighted: { smile: 1.35, squint: .12, wide: .3, browIn: .25, browUpL: .65, browUpR: .65, clav: .25 },
  jolly: { smile: 1.1, squint: .3, browUpL: .3, browUpR: .3 },
  proud: { smile: .8, browUpL: .5, browUpR: .3, nod: -.10, squint: .25 },
  shocked: { wide: 1, browUpL: 1, browUpR: 1, browIn: .3, open: .22, nod: -.05 },
  puzzled: { browUpL: .95, browDown: .35, pout: .3, tilt: .13 },
  wary: { squint: .55, browDown: .75, browUpL: .3, press: .3, lean: .05 },
  cross: { browDown: 1, squint: .3, frown: .7, sneer: .15, nod: .05 },
  scornful: { browUpR: .85, squint: .4, frown: .6, sneer: .3, nod: -.11 },
  weary: { blink: .3, browIn: .6, frown: .6, clav: -.12, nod: .05 },
  bored: { blink: .36, browUpL: .25, browUpR: .25, frown: .4, press: .15 },
  sad: { browIn: 1, frown: .5, tilt: .09, nod: .06 },
  stern: { browDown: .35, press: .35, frown: .2 },
  smug: { smile: .55, blink: .30, browUpL: .75, browUpR: .55, nod: -.11, press: .15, tilt: .05 },          // chin up, eyes half shut: Théo, being himself
  dreamy: { smile: .45, blink: .38, browIn: .3, tilt: .10, nod: -.05 },
  mime: { browUpL: .55, browUpR: .55, wide: .25, pout: .25 },
  gleeful: { smile: 1.5, wide: 1, browUpL: .9, browUpR: .9, open: .12, nod: .10, lean: .10 },          // you would run too
};

// ---------- hands ----------
// Where a hand goes, from its own shoulder: out to the side, up, and forward, in metres on a grown-up.
// face: measured from between their eyes instead, along with the head.
// elbow: which way it points. turn: how far the forearm is rolled (+ palm up, - palm down). curl: of the fingers; index: of the first finger, when it does something else.
export const HANDS = {
  open: { p: [.13, -.30, .27], elbow: [.15, -1, -.45], turn: 1.5, curl: .22, bend: -.1 },          // palm up, out to the side
  show: { p: [.12, -.18, .38], elbow: [.6, -1, -.2], turn: 1.25, curl: .2 },                       // palm up, held out
  tell: { p: [.02, -.23, .33], elbow: [.7, -1, -.2], turn: .55, curl: .4 },                        // palms facing, talking height
  tellHigh: { p: [.09, -.13, .34], elbow: [.7, -1, -.2], turn: .9, curl: .28 },
  heart: { p: [-.15, -.13, .145], elbow: [.8, -.9, .1], turn: .35, curl: .25 },
  lips: { face: 1, p: [.05, -.175, .10], elbow: [.7, -1, .25], turn: .3, curl: .75, index: .45 },
  blow: { p: [.02, .07, .44], elbow: [.6, -1, 0], turn: 1.3, curl: .12 },
  cheek: { face: 1, p: [.115, -.15, .03], elbow: [.22, -1, .25], turn: .5, curl: .25 },
  brow: { face: 1, p: [.10, -.045, .09], elbow: [.8, -.7, .35], turn: .1, curl: .45 },
  nape: { face: 1, p: [.105, -.05, -.15], elbow: [1, .15, .3], turn: .3, curl: .6 },
  up: { p: [.17, .18, .20], elbow: [.6, -1, -.1], turn: -.25, curl: .12 },                          // a wave
  finger: { p: [.15, .11, .20], elbow: [.6, -1, -.1], turn: -.2, curl: 1.35, index: .05 },         // one finger, raised
  aim: { p: [.03, -.08, .47], elbow: [.6, -1, -.2], turn: -.7, curl: 1.4, index: .02 },             // pointing
  toss: { p: [.27, .06, .28], elbow: [.6, -1, -.2], turn: -.6, curl: .2 },                         // away with it
  hip: { p: [.055, -.43, .055], elbow: [1, -.1, -.75], turn: -.9, curl: .9 },
  wrist: { p: [-.12, -.15, .26], elbow: [1, -.35, .1], turn: -.7, curl: .7 },
  tash: { face: 1, p: [.055, -.150, .085], elbow: [.75, -1, .2], turn: .3, curl: 1.0, index: .5 },   // finger and thumb on the end of a moustache
  beret: { face: 1, p: [.115, .055, .035], elbow: [1, -.35, .15], turn: .15, curl: .5 },
  high: { p: [.20, .33, .12], elbow: [1, -.5, .1], turn: .1, curl: .1 },
  // the mimes: a wall that isn't there, a rope that isn't there
  palm: { p: [.02, .02, .41], elbow: [1, -.9, -.3], turn: -1.35, curl: .03, bend: 1.25 },
  palmOut: { p: [.26, .10, .33], elbow: [1, -.9, -.3], turn: -1.35, curl: .03, bend: 1.25 },
  side: { p: [.36, -.02, .12], elbow: [.3, -1, -.5], turn: -.2, curl: .03, bend: 1.2 },
  pull: { p: [-.06, -.08, .47], elbow: [.8, -1, -.2], turn: -.5, curl: 1.5 },
  pullIn: { p: [-.03, -.20, .15], elbow: [.8, -.7, -.7], turn: -.5, curl: 1.5 },
  shade: { face: 1, p: [.075, .045, .085], elbow: [1, -.35, .35], turn: -1.3, curl: .06 },
  ear: { face: 1, p: [.115, -.065, -.02], elbow: [1, -.5, .0], turn: .5, curl: .4 },
  strap: { p: [.06, .27, .20], elbow: [.9, -.8, .3], turn: 0, curl: 1.5 },
  brolly: { p: [-.10, .02, .30], elbow: [.7, -1, -.1], turn: 0, curl: 1.5 },
};

// ---------- moves ----------
// secs: how long. hands: 'both', or 'one' (whichever is free). from, to: hand places; h: how much of the way there; mix: from one to the other;
// lag: the right hand does it this many seconds after the left. shake: [curve, how often, which way]. Everything else is a curve for part of the body or the face.
export const MOVES = {
  // the Gallic shrug: shoulders to the ears, palms up, mouth turned down, brows up
  shrug: { secs: 1.7, hands: 'both', from: 'open', h: [.28, 1, 1.0, 1, 1.7, 0], clav: [.3, 1, .95, 1, 1.45, 0], tilt: [.35, .14, 1.0, .14, 1.6, 0], nod: [.35, -.07, 1.6, 0], browUpL: [.25, .9, 1.1, .9, 1.6, 0], browUpR: [.25, .9, 1.1, .9, 1.6, 0], frown: [.28, 1, 1.15, 1, 1.65, 0], pout: [.35, .3, 1.1, .3, 1.5, 0] },
  bof: { secs: 1.5, hands: 'one', from: 'open', h: [.25, .85, .75, .85, 1.5, 0], clav: [.25, .7, .7, .7, 1.2, 0], tilt: [.3, -.12, .9, -.12, 1.4, 0], puff: [.3, .8, .55, .9, .8, 0], frown: [.3, .8, 1.0, .8, 1.5, 0], browUpL: [.3, .7, .9, .7, 1.4, 0], gy: [.4, -.22, .9, -.22, 1.2, 0] },
  // pfff: fill up, hold it, let it all go
  huff: { secs: 2.0, clav: [.45, .75, .7, .75, 1.15, -.3, 2, 0], swell: [.45, 1, .75, 1, 1.2, -.4, 2, 0], puff: [.45, .5, .75, 1, 1.05, .3, 1.3, 0], pout: [.65, 0, .85, .7, 1.2, .4, 1.4, 0], nod: [.45, -.08, .8, -.08, 1.25, .12, 2, 0], frown: [1.1, 0, 1.4, .6, 2, 0], browUpL: [.5, .6, 1, .6, 1.4, 0], browUpR: [.5, .6, 1, .6, 1.4, 0], gy: [.5, -.25, .95, -.25, 1.3, .1, 2, 0] },
  eyeroll: { secs: 1.35, gx: [.25, -.3, .55, .05, .85, .32, 1.35, 0], gy: [.25, -.1, .55, -.38, .85, -.12, 1.35, 0], turn: [.55, .06, 1.35, 0], nod: [.5, -.07, 1.35, 0], browUpL: [.4, .6, 1.3, 0], browUpR: [.4, .6, 1.3, 0], press: [.3, .4, 1.3, 0] },
  wave: { secs: 1.7, hands: 'one', from: 'up', h: [.35, 1, 1.25, 1, 1.7, 0], shake: [[.3, 0, .5, .055, 1.15, .055, 1.4, 0], 2.6, 'x'], tilt: [.4, .08, 1.7, 0], browUpL: [.2, .5, 1.5, 0], browUpR: [.2, .5, 1.5, 0] },
  coucou: { secs: 1.3, hands: 'one', from: 'up', h: [.3, .85, .9, .85, 1.3, 0], shake: [[.25, 0, .4, .035, .85, .035, 1.0, 0], 3.4, 'x'], tilt: [.35, .13, 1.3, 0], clav: [.3, .4, 1.1, 0], browUpL: [.2, .8, 1, 0], browUpR: [.2, .8, 1, 0] },
  // fingertips to the lips, and off it goes
  kiss: { secs: 1.8, hands: 'one', from: 'lips', to: 'blow', h: [.4, 1, 1.35, 1, 1.8, 0], mix: [.72, 0, 1.05, 1], pout: [.3, 1, .75, 1, .95, 0], nod: [.45, .07, .7, .07, 1.0, -.05, 1.8, 0], lean: [.7, 0, 1.05, .09, 1.8, 0], blink: [.4, .75, .72, .75, .9, 0], browUpL: [.85, 0, 1.05, .7, 1.6, 0], browUpR: [.85, 0, 1.05, .7, 1.6, 0] },
  heart: { secs: 2.0, hands: 'one', from: 'heart', h: [.4, 1, 1.5, 1, 2, 0], tilt: [.5, .13, 1.5, .13, 2, 0], browIn: [.4, .8, 1.6, .8, 2, 0], clav: [.4, .3, 1.5, 0], swell: [.5, .6, 1.6, 0] },
  // both hands fly up to the cheeks
  gasp: { secs: 1.9, hands: 'both', from: 'tellHigh', to: 'cheek', h: [.2, 1, 1.35, 1, 1.9, 0], mix: [.12, 0, .4, 1], lean: [.16, -.13, .6, -.07, 1.5, 0], wide: [.12, 1, 1.2, .8, 1.7, 0], browUpL: [.12, 1, 1.3, .8, 1.8, 0], browUpR: [.12, 1, 1.3, .8, 1.8, 0], open: [.12, .55, .5, .3, 1.0, 0], clav: [.15, .8, .6, .35, 1.6, 0] },
  start: { secs: 1.0, lean: [.12, -.10, 1, 0], wide: [.1, 1, .6, .7, 1, 0], browUpL: [.1, 1, .7, .6, 1, 0], browUpR: [.1, 1, .7, .6, 1, 0], clav: [.12, .7, .8, 0], open: [.1, .3, .5, 0] },
  facepalm: { secs: 2.1, hands: 'one', from: 'brow', h: [.35, 1, 1.5, 1, 2.1, 0], nod: [.4, .22, 1.5, .22, 2.0, 0], blink: [.35, 1, 1.4, 1, 1.7, 0], browIn: [.3, .9, 1.7, 0], turn: [.5, .07, .75, -.07, 1.0, .07, 1.25, 0], frown: [.4, .6, 1.8, 0] },
  // non, non, non
  wag: { secs: 1.8, hands: 'one', from: 'finger', h: [.3, 1, 1.4, 1, 1.8, 0], shake: [[.25, 0, .4, .05, 1.3, .05, 1.5, 0], 2.3, 'x'], turn: [.45, .09, .75, -.09, 1.05, .09, 1.35, 0], browUpR: [.3, .6, 1.6, 0], press: [.3, .3, 1.4, 0], nod: [.3, .05, 1.5, 0] },
  finger: { secs: 1.6, hands: 'one', from: 'finger', h: [.3, 1, 1.15, 1, 1.6, 0], shake: [[.3, 0, .45, .03, 1.1, .03, 1.3, 0], 2.4, 'y'], nod: [.35, .08, .6, 0, .85, .08, 1.3, 0], browUpL: [.25, .7, 1.4, 0], browUpR: [.25, .7, 1.4, 0] },
  point: { secs: 1.7, hands: 'one', from: 'aim', h: [.3, 1, 1.25, 1, 1.7, 0], lean: [.3, .07, 1.2, .07, 1.7, 0], browUpL: [.25, .5, 1.4, 0], browUpR: [.25, .5, 1.4, 0] },
  offer: { secs: 1.8, hands: 'one', from: 'tell', to: 'show', h: [.3, 1, 1.35, 1, 1.8, 0], mix: [.2, 0, .55, 1], lean: [.4, .05, 1.8, 0], tilt: [.4, .07, 1.8, 0], browUpL: [.4, .6, 1.5, 0], browUpR: [.4, .6, 1.5, 0] },
  voila: { secs: 1.8, hands: 'both', from: 'tell', to: 'open', h: [.25, 1, 1.3, 1, 1.8, 0], mix: [.2, 0, .5, 1], swell: [.45, .6, 1.8, 0], nod: [.45, -.08, 1.6, 0], browUpL: [.35, .7, 1.5, 0], browUpR: [.35, .7, 1.5, 0] },
  tell: { secs: 1.7, hands: 'one', from: 'tell', to: 'tellHigh', h: [.35, .85, 1.25, .85, 1.7, 0], mix: [.35, 0, .55, 1, .75, .2, .95, .9, 1.2, .2], nod: [.55, .05, .75, 0, .95, .05, 1.2, 0] },
  lively: { secs: 1.9, hands: 'both', from: 'tell', to: 'tellHigh', h: [.3, 1, 1.45, 1, 1.9, 0], mix: [.3, 0, .48, 1, .66, 0, .84, 1, 1.02, 0, 1.2, 1, 1.45, .3], nod: [.48, .07, .66, 0, .84, .07, 1.02, 0, 1.2, .07, 1.5, 0], twist: [.5, .06, 1.0, -.06, 1.6, 0], browUpL: [.48, .5, .7, .1, .84, .5, 1.4, 0], browUpR: [.48, .5, .7, .1, .84, .5, 1.4, 0] },
  ask: { secs: 1.6, hands: 'one', from: 'show', h: [.35, .8, 1.1, .8, 1.6, 0], tilt: [.35, .12, 1.2, .12, 1.6, 0], browUpL: [.3, .9, 1.2, .9, 1.6, 0], browUpR: [.3, .55, 1.2, .55, 1.6, 0], lean: [.4, .05, 1.6, 0], clav: [.35, .3, 1.3, 0] },
  toss: { secs: 1.2, hands: 'one', from: 'tell', to: 'toss', h: [.25, 1, .75, 1, 1.2, 0], mix: [.25, 0, .5, 1], turn: [.3, 0, .5, -.12, 1.2, 0], frown: [.3, .6, 1.1, 0], browUpL: [.35, .5, 1, 0] },
  cheer: { secs: 1.8, hands: 'both', from: 'high', h: [.3, 1, 1.15, 1, 1.8, 0], shake: [[.3, 0, .45, .03, 1.1, .03, 1.3, 0], 2.8, 'y'], swell: [.35, 1, 1.6, 0], nod: [.3, -.13, 1.5, 0], browUpL: [.2, .9, 1.5, 0], browUpR: [.2, .9, 1.5, 0] },
  hips: { secs: 3.2, hands: 'both', from: 'hip', h: [.45, 1, 2.6, 1, 3.2, 0], lean: [.5, .05, 2.6, .05, 3.2, 0], tilt: [.6, -.08, 2.6, -.08, 3.2, 0], browUpR: [.5, .7, 2.7, 0], press: [.5, .5, 2.7, 0] },
  scratch: { secs: 2.2, hands: 'one', from: 'nape', h: [.45, 1, 1.7, 1, 2.2, 0], shake: [[.45, 0, .6, .016, 1.5, .016, 1.7, 0], 3.2, 'y'], tilt: [.5, -.12, 1.7, -.12, 2.2, 0], nod: [.5, .07, 1.8, 0], pout: [.4, .4, 1.8, 0], gx: [.6, .25, 1.6, .25, 1.9, 0], gy: [.6, -.15, 1.7, 0] },
  watch: { secs: 2.0, hands: 'one', from: 'wrist', h: [.4, 1, 1.35, 1, 2, 0], nod: [.45, .30, 1.25, .30, 1.7, 0], gy: [.45, .2, 1.25, .2, 1.6, 0], browUpL: [.9, 0, 1.15, .8, 1.8, 0], browUpR: [.9, 0, 1.15, .8, 1.8, 0], press: [.9, 0, 1.2, .6, 1.9, 0] },
  sniff: { secs: 1.8, nod: [.25, -.10, .5, -.06, .75, -.13, 1.0, -.08, 1.8, 0], sneer: [.25, .9, .5, .4, .75, 1, 1.4, .7, 1.8, 0], swell: [.25, .4, .5, .2, .75, .7, 1.5, 0], browDown: [.3, .6, 1.5, 0], turn: [.4, .10, .9, -.10, 1.5, 0] },
  crane: { secs: 2.0, lean: [.5, .16, 1.5, .16, 2, 0], squint: [.4, .7, 1.6, .7, 2, 0], tilt: [.6, .10, 1.1, -.08, 2, 0], browDown: [.4, .6, 1.6, 0], nod: [.5, -.08, 1.5, -.08, 2, 0] },
  nod: { secs: 1.1, nod: [.2, .14, .42, -.03, .64, .11, 1.1, 0], blink: [.2, .6, .42, 0] },
  shake: { secs: 1.3, turn: [.2, .17, .45, -.17, .7, .14, .95, -.08, 1.3, 0], browDown: [.2, .3, 1.1, 0], press: [.2, .3, 1.1, 0] },
  bow: { secs: 1.3, lean: [.35, .15, .7, .15, 1.3, 0], nod: [.35, .16, .7, .12, 1.3, 0], blink: [.3, .7, .7, .3, .9, 0], browUpL: [.7, 0, .9, .4, 1.3, 0], browUpR: [.7, 0, .9, .4, 1.3, 0] },
  brow: { secs: 1.1, browUpR: [.18, 1, .7, 1, 1.1, 0], browDown: [.18, .3, .7, .3, 1.1, 0], tilt: [.25, -.06, 1.1, 0] },
  sigh: { secs: 2.2, swell: [.6, .9, .85, .9, 1.6, -.5, 2.2, 0], clav: [.6, .4, .85, .4, 1.6, -.3, 2.2, 0], nod: [.6, -.06, 1.6, .10, 2.2, 0], blink: [1, 0, 1.4, .8, 1.8, 0], pout: [.9, 0, 1.15, .4, 1.6, 0] },
  // Théo's own: twirling his moustache, seeing to his beret, admiring his bread, and waiting to be admired himself
  twirl: { secs: 2.4, hands: 'one', from: 'tash', h: [.45, 1, 1.9, 1, 2.4, 0], shake: [[.45, 0, .6, .009, 1.7, .009, 1.9, 0], 2.2, 'y'], nod: [.5, -.07, 1.9, -.07, 2.4, 0], browUpR: [.5, .9, 1.8, .9, 2.3, 0], gx: [.6, .25, 1.7, .25, 2.1, 0], smile: [.5, .4, 2, .4, 2.4, 0] },
  beret: { secs: 2.0, hands: 'one', from: 'beret', h: [.45, 1, 1.45, 1, 2, 0], shake: [[.45, 0, .6, .012, 1.3, .012, 1.45, 0], 1.8, 'x'], tilt: [.5, -.10, 1.4, .06, 2, 0], nod: [.5, -.05, 1.6, -.05, 2, 0], browUpL: [.5, .8, 1.6, 0], browUpR: [.5, .8, 1.6, 0], blink: [.6, .5, 1.3, .5, 1.7, 0] },
  bread: { secs: 2.8, turn: [.6, .42, 2.0, .42, 2.8, 0], nod: [.6, .20, 1.1, .14, 1.9, -.04, 2.8, 0], swell: [.7, 0, 1.5, 1, 1.9, 1, 2.6, 0], blink: [.8, 0, 1.1, 1, 2.0, 1, 2.3, 0], smile: [1.2, 0, 1.6, .7, 2.3, .7, 2.8, 0], browIn: [1.1, 0, 1.4, .8, 2.2, 0] },
  preen: { secs: 2.4, swell: [.6, 1, 1.7, 1, 2.4, 0], nod: [.6, -.12, 1.8, -.12, 2.4, 0], blink: [.6, .8, 1.5, .8, 1.9, 0], turn: [.7, -.16, 1.3, .16, 2.0, 0], browUpL: [.5, .7, 1.8, 0], browUpR: [.5, .7, 1.8, 0] },
  // the mimes at work
  wall: { secs: 6.4, hands: 'both', lag: .8, from: 'palm', to: 'palmOut', h: [.5, 1, 5.0, 1, 5.6, 0], mix: [.6, 0, .9, 1, 1.4, 1, 1.7, 0, 2.2, 0, 2.5, 1, 3.0, 1, 3.3, 0, 3.8, 0, 4.1, 1, 5.2, 1], lean: [.6, .07, 5.2, .07, 6.2, 0], turn: [.9, .25, 1.7, -.25, 2.5, .25, 3.3, -.25, 4.1, .25, 5.8, 0], gx: [.9, .3, 1.7, -.3, 2.5, .3, 3.3, -.3, 4.1, .3, 5.8, 0], browIn: [.5, .8, 5.5, 0], pout: [.5, .5, 5.5, 0] },
  rope: { secs: 6.4, hands: 'both', lag: .65, from: 'pull', to: 'pullIn', h: [.4, 1, 5.2, 1, 5.7, 0], mix: [.5, 0, 1.1, 1, 1.75, 0, 2.4, 1, 3.05, 0, 3.7, 1, 4.35, 0, 5.0, 1], lean: [.6, -.17, 5.3, -.17, 6.2, 0], twist: [.5, .1, 1.1, -.1, 1.75, .1, 2.4, -.1, 3.05, .1, 3.7, -.1, 4.35, .1, 5.0, -.1, 6, 0], puff: [.8, .7, 5.2, .7, 5.8, 0], squint: [.6, .7, 5.3, 0], browDown: [.6, .8, 5.3, 0] },
  glassBox: { secs: 6.0, hands: 'both', from: 'palm', to: 'side', h: [.5, 1, 5.3, 1, 6, 0], mix: [1.3, 0, 1.9, 1, 2.7, 1, 3.3, 0, 4.0, 0, 4.6, 1], shake: [[.5, 0, .7, .02, 1.2, 0, 2.0, 0, 2.2, .02, 2.6, 0, 3.4, .0, 3.6, .02, 4.0, 0], 3, 'z'], turn: [1.3, 0, 2.0, .3, 2.6, -.3, 3.3, 0, 4.7, .3, 5.3, 0], wide: [.5, .8, 5.5, 0], browIn: [.5, 1, 5.5, 0], open: [.5, .15, 5.4, 0] },
  brolly: { secs: 6.2, hands: 'both', from: 'brolly', h: [.5, 1, 5.4, 1, 6.2, 0], shake: [[.5, 0, .8, .05, 5.2, .05, 5.6, 0], .8, 'x'], lean: [.8, .22, 1.8, .12, 2.6, .26, 3.7, .12, 4.6, .24, 6, 0], squint: [.6, .8, 5.6, 0], tilt: [.8, .12, 2.2, -.1, 3.8, .12, 5.8, 0], pout: [.6, .8, 5.6, 0] },
  pull: { secs: 6.4, hands: 'one', from: 'strap', h: [.4, 1, 5.8, 1, 6.4, 0], shake: [[.4, 0, .8, .02, 5.4, .02, 5.8, 0], .7, 'x'], tilt: [.8, .1, 2.4, -.08, 4.0, .1, 6, 0], lean: [.8, .06, 2.4, -.05, 4.0, .07, 6, 0], pout: [.6, .4, 5.8, 0] },   // a strap to hang on to
  boxUp: { secs: 1.5, hands: 'both', from: 'palm', to: 'side', h: [.15, 1, 1.2, 1, 1.5, 0], mix: [.3, 0, .5, 1, .7, 1, .9, 0], shake: [[.2, 0, .3, .03, .55, .03, 1.1, .03, 1.2, 0], 4, 'z'], lean: [.2, .08, 1.2, .08, 1.5, 0], turn: [.3, 0, .5, .25, .7, -.25, .9, 0] },   // four walls, quickly
  lasso: { secs: 1.9, hands: 'one', from: 'high', to: 'aim', h: [.2, 1, 1.6, 1, 1.9, 0], mix: [.92, 0, 1.1, 1], shake: [[.2, 0, .3, .07, .9, .07, 1.0, 0], 2.1, 'x'], lean: [.3, -.10, .9, -.12, 1.1, .16, 1.9, 0], twist: [.3, -.12, .9, -.15, 1.1, .2, 1.9, 0], pout: [.2, .5, .9, .5, 1.1, 0] },
  topple: { secs: 2.4, hands: 'both', from: 'high', h: [.12, 1, .9, 1, 1.6, 0], shake: [[.1, 0, .2, .07, .9, .07, 1.2, 0], 2.4, 'y'], lean: [.15, -.38, .5, -.30, .9, .22, 1.3, -.06, 2.4, 0], wide: [.1, 1, 1.6, 0], open: [.1, .4, 1.2, 0], browUpL: [.1, 1, 1.8, 0], browUpR: [.1, 1, 1.8, 0] },
  shade: { secs: 3.4, hands: 'one', from: 'shade', h: [.3, 1, 2.9, 1, 3.4, 0], lean: [.4, .10, 2.9, .10, 3.4, 0], squint: [.3, .5, 3.0, 0] },
  listen: { secs: 1.8, hands: 'one', from: 'ear', h: [.2, 1, 1.4, 1, 1.8, 0], tilt: [.25, -.16, 1.4, -.16, 1.8, 0], lean: [.25, .08, 1.8, 0], wide: [.2, 1, 1.5, 0], browUpL: [.2, 1, 1.6, 0], browUpR: [.2, 1, 1.6, 0] },
  weep: { secs: 2.6, hands: 'both', from: 'brow', h: [.4, 1, 2.0, 1, 2.6, 0], shake: [[.4, 0, .6, .012, 1.9, .012, 2.1, 0], 3, 'x'], nod: [.4, .25, 2.0, .25, 2.6, 0], browIn: [.3, 1, 2.4, 0], frown: [.3, 1, 2.4, 0], clav: [.5, .4, .8, 0, 1.1, .4, 1.4, 0, 1.7, .4, 2.4, 0] },
  smack: { secs: 1.4, pout: [.3, 1, .7, 1, .85, 0], nod: [.35, .22, .7, .22, 1.2, 0], blink: [.3, 1, .75, 1, 1.0, 0], tilt: [.35, .06, 1.2, 0] },   // a kiss on the head of whoever he is holding
};

// ---------- who does what ----------
// What people do when nobody is looking, every so often. face: what their own face settles into.
export const MANNERS = {
  owner: { face: 'smug', habits: ['twirl', 'beret', 'bread', 'preen', 'sigh'] },
  concierge: { face: 'stern', habits: ['eyeroll', 'huff', 'shake', 'crane', 'brow'] },
  resident: { face: 'stern', habits: ['sniff', 'huff', 'brow'] },
  mother: { face: 'warm', habits: ['sigh', 'nod', 'brow'] },
  postman: { face: 'jolly', habits: ['nod', 'brow', 'scratch'] },
  commuter: { face: 'bored', habits: ['watch', 'huff', 'eyeroll', 'bof', 'sigh'] },
  student: { face: 'bored', habits: ['bof', 'scratch', 'brow'] },
  child: { face: 'warm', habits: ['brow', 'nod', 'scratch'] },
  driver: { face: 'bored', habits: ['huff', 'eyeroll', 'shake'] },
  colleague: { face: 'warm', habits: ['brow', 'sigh', 'nod'] },
  baker: { face: 'jolly', habits: ['nod', 'huff'] },
  seller: { face: 'polite', habits: ['nod', 'brow', 'sigh'] },
  agent: { face: 'stern', habits: ['brow', 'huff', 'eyeroll'] },
  busker: { face: 'dreamy', habits: ['nod', 'sigh'] },
  porter: { face: 'weary', habits: ['huff', 'scratch'] },
  waitress: { face: 'polite', habits: ['sigh', 'brow', 'eyeroll'] },
  coachman: { face: 'bored', habits: ['watch', 'sigh', 'huff', 'sniff'] },
  mime: { face: 'mime', habits: ['brow'] },      // mime.js tells them what to do
  mimette: { face: 'mime', habits: ['brow'] },
};

// Line by line: the face it is said with, then the moves and how far through the line they come (0 to 1).
// A line that isn't here gets something from its punctuation (see guess).
const SAID = {
  // the flat
  leave1: 'fond wave@.05 kiss@.62', leave2: 'smug beret@.02 wag@.62', leave3: 'delighted kiss@.12',
  forgot: 'delighted start@0 facepalm@.42', daddy: 'tender smack@.75', leave4: 'fond finger@.02 kiss@.55',
  coda1: 'tender sigh@.15 heart@.45', damage: 'shocked start@0 shake@.4',
  // the hall
  lureC: 'wary crane@0 ask@.35', lureC2: 'weary shake@.1 huff@.5', lureA: 'puzzled ask@.1', lureV: 'shocked start@0 shake@.4', lureB: 'cross crane@0 finger@.4', lureW: 'fond coucou@.05', lureD: 'puzzled brow@.05 crane@.3',
  read: 'cross shake@.2 huff@.6', read2: 'weary eyeroll@.15 shrug@.5', huh: 'wary crane@0 brow@.6',
  bye: 'polite bow@0 wave@.5', byeBack: 'polite nod@0 coucou@.4', post: 'jolly wave@0 lively@.45', postBye: 'jolly wave@.1',
  hallT1: 'smug coucou@0 twirl@.5', hallT2: 'weary eyeroll@0 ask@.55', hallT3: 'fond heart@.05 kiss@.6',
  whiff: 'scornful sniff@0 toss@.6', carton: 'puzzled crane@0 scratch@.35', bruit: 'wary start@0 crane@.3',
  backHome: 'delighted smack@.55', backStreet: 'tender smack@.6', backMetro: 'fond shake@.3', backBread: 'polite smack@.5', backGare: 'tender smack@.6',
  // the street
  call: 'smug sigh@.3 toss@.5', late: 'cross watch@0 huff@.55', doors: 'bored huff@.2',
  kidCat: 'delighted point@.1 cheer@.5', mumCat: 'stern wag@0 offer@.55', blackCat: 'shocked start@0 toss@.5', postCat: 'jolly coucou@0 ask@.5',
  maybeS: 'puzzled crane@0', maybeE: 'puzzled scratch@.1', maybeO: 'fond crane@0 shake@.35 heart@.55', maybeR: 'cross sniff@.1 bof@.5', maybeP: 'puzzled brow@0', rainThem: 'shocked huff@.3',
  // the bus
  myCat: 'proud offer@.02 heart@.55', aww: 'tender heart@.05', myStop: 'smug bow@.1 kiss@.5',
  spot1: 'delighted start@0 point@.3', spot2: 'delighted start@0 point@.35', spot3: 'jolly point@.1',
  mum1: 'tender shake@.05', mum2: 'weary eyeroll@.1 brow@.6', mum3: 'stern wag@.15', seine: 'fond point@.05',
  tickle: 'puzzled crane@0 brow@.5', coffee: 'shocked start@0 heart@.4', back: 'cross start@0 toss@.6', oups: 'shocked start@0',
  smell1: 'puzzled sniff@0 brow@.6', smell2: 'scornful crane@0 brow@.55', smell3: 'shocked start@0 shake@.4',
  bell2: 'cross nod@0 huff@.5', bell3: 'cross wag@.3', bell4: 'shocked start@0 shrug@.4', trip1: 'shocked start@.4', trip2: 'puzzled brow@.1 shake@.5',
  // the office
  what: 'shocked gasp@0 shrug@.6', ines: 'delighted gasp@0 heart@.5', poster: 'proud nod@.1 sigh@.6', home: 'tender smack@.55',
  // the Métro
  metroGate: 'stern offer@.05 nod@.7', metroBusk: 'jolly bow@.05 offer@.45', metroBusk2: 'polite bow@0 ask@.5', metroPhone: 'cross ask@.02 shake@.3 toss@.62',
  metroT1: 'delighted gasp@0 heart@.45', metroT2: 'fond nod@0 smack@.6', codaMetro: 'proud nod@.1 finger@.45',
  // the bakery
  shopHi: 'polite coucou@0 ask@.45', shopA: 'polite finger@.1 nod@.7', shopB: 'polite finger@0 sigh@.6', shopBye: 'polite nod@0 wave@.35 nod@.8',
  bakerSing: 'tender lively@.2', bakerHuh: 'cross start@0 toss@.35', bakerWhere: 'puzzled scratch@.02 shrug@.55', order: 'proud voila@0 nod@.7',
  breadT1: 'dreamy sniff@0 start@.52', breadS: 'cross wag@0 shake@.5', breadT2: 'proud smack@.6', codaBread: 'dreamy sniff@0 smack@.6',
  // the Gare du Nord
  garePorter: 'cross toss@.05 toss@.5', garePass: 'stern offer@0 nod@.5 wave@.68', gareKid1: 'delighted point@0', gareKid2: 'fond nod@0 ask@.5',
  gareT1: 'puzzled scratch@0 ask@.5', gareT2: 'shocked gasp@0 shrug@.42', gareT3: 'tender shake@.2 toss@.5', codaGare: 'dreamy heart@.1 finger@.55',
  // the rooftops: the student is up to his neck in a hatch, so he does it all with his face
  moonMan: 'dreamy sigh@.1 nod@.65', moonMan2: 'dreamy brow@.1 nod@.6', hatchMum: 'warm nod@.25 eyeroll@.6', hatchRent: 'scornful huff@.15 shake@.6',
  toitsT1: 'proud finger@.05 shake@.4 nod@.8', toitsT2: 'delighted gasp@0 heart@.45', toitsT3: 'dreamy crane@0 brow@.4', backToits: 'tender shake@.15 smack@.6', codaToits: 'proud nod@.15 finger@.4',
  // the coach to Liverpool
  waitGo: 'fond finger@.02 coucou@.6', waitCoffee: 'polite offer@.05 nod@.7', waitGone: 'shocked gasp@0 shrug@.5',
  fuss: 'delighted start@0', fuss2: 'tender nod@.2', fussEnd: 'polite nod@.1', finT1: 'delighted gasp@0 heart@.5', finT2: 'jolly wave@0 lively@.45', finT3: 'tender smack@.5',
  // Théo's hot air, and the people who have to stand in it
  airTV: 'smug wag@.05 twirl@.55', airTV2: 'bored nod@0 eyeroll@.3', airBread: 'dreamy bread@0 heart@.6', airBread2: 'polite start@0 bof@.4', airRain: 'smug toss@.05 preen@.45', airRain2: 'scornful brow@0 eyeroll@.4', airBus: 'smug wag@.1 heart@.55',
  airPhone: 'smug wag@.05 preen@.5', airBridge: 'scornful sigh@0 toss@.6', airBridge2: 'stern brow@.05 shake@.5', airSelfie: 'smug', airCat: 'tender heart@.1 nod@.6', airCat2: 'puzzled brow@.1', airHello: 'dreamy sigh@.05 preen@.5', airHello2: 'weary shake@.1', airMemo: 'dreamy sigh@.35 heart@.6',
  sofa1: 'delighted', sofa2: 'smug brow@.4', sofa3: 'dreamy preen@.45',
  backQuai: 'tender smack@.6', codaQuai: 'puzzled brow@.2',
  // the mimes, who never say a word
  mimeBox: 'gleeful glassBox@0', mimeRope: 'gleeful rope@0', mimetteBox: 'gleeful glassBox@0', mimetteRope: 'gleeful rope@0', mimeWall: 'gleeful wall@0', mimeWeep: 'sad weep@0', mimeBus: 'mime glassBox@0',
};
const names = new Map(Object.entries(LINES).map(([k, l]) => [l, k]));
const read = (s) => { const [face, ...m] = s.split(' '); return { face, moves: m.map(x => { const [n, t] = x.split('@'); return [n, +t]; }) }; };
const guess = (fr) => /\?\s*!|!\s*\?/.test(fr) ? 'shocked start@0 ask@.4' : /pff|bof/i.test(fr) ? 'bored huff@.2' : /\?$/.test(fr) ? 'puzzled ask@.2' : /!/.test(fr) ? 'jolly lively@.1' : /…/.test(fr) ? 'weary sigh@.2' : 'calm tell@.1';
export const acting = (line) => read(SAID[names.get(line)] || guess(line.fr || ''));
export const ACTED = SAID;   // for tools/acting-check.mjs

// ---------- lips ----------
// The shape of the mouth through a French sentence: a list of [starts at (0 to 1), open, pout, ee, press], and the beats (0 to 1) where a phrase lands.
const SOUNDS = [
  [/^(eau|au|ou|oû|où|on|om|eu|œu|œ)/, [.20, .75, 0, 0], 1.3], [/^(oi|oy)/, [.50, .25, 0, 0], 1.4], [/^(ain|ein|in|un|ai|ei|et|ez|er)(?![aeiouy])/, [.30, 0, .55, 0], 1.2], [/^(an|en|am|em)(?![aeiouynm])/, [.48, .25, 0, 0], 1.3],
  [/^[aàâ]/, [.55, 0, .1, 0], 1.1], [/^[oôuùû]/, [.18, .8, 0, 0], 1], [/^[éèêëiîïy]/, [.20, 0, .7, 0], 1], [/^e(?![a-zà-ÿœ])/, [0, 0, 0, 0], .3], [/^e/, [.16, .3, 0, 0], .7],
  [/^(ch|j|ge|gi)/, [.08, .65, 0, 0], .8], [/^[mbp]+/, [0, 0, 0, 1], .7], [/^[fv]+/, [.05, 0, .2, .45], .7], [/^[stdnlzcçxr]+(?![a-zà-ÿœ])/, [.05, 0, .1, 0], .3], [/^[a-zç]/, [.12, 0, .2, 0], .5],
  [/^[.!?…]+/, [0, 0, 0, .1], 3.2, true], [/^[,;:]/, [0, 0, 0, .1], 2, true], [/^./, [.02, 0, 0, 0], .15],
];
export function lips(text) {
  const out = [], beats = []; let s = (text || '').toLowerCase(), n = 0, last = 0;
  while (s) { const [re, shape, long, end] = SOUNDS.find(x => x[0].test(s)); if (end && n > 0) beats.push(last); if (shape[0] > .15) last = n; out.push([n, ...shape]); n += long; s = s.slice(s.match(re)[0].length); }
  if (last && beats.at(-1) !== last) beats.push(last);
  for (const o of out) o[0] /= n;
  return { out, beats: beats.map(b => b / n) };
}
// Nobody knows what is being said: something that looks like talking.
export const MUMBLE = lips('bonjour madame et voilà monsieur comme ça oui alors on y va');
