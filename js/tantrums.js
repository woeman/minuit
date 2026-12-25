// What Pépin's temper looks like: how he stands when he is seething, the four ways he loses it, and how he walks it off.
// temper.js decides when. The numbers in POSES are those of cat.js: metres and radians in his own space, +z forward.
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const span = (t, a, b) => smooth((t - a) / (b - a));

export const TANTRUM_POSES = {
  // low in front, chin down, looking out from under his brow
  seethe: { hipY: .182, hipZ: -.1, shY: .15, shZ: .115, arch: .02, headY: .205, headZ: .21, headP: .14, fl: [.036, .02, .15], fr: [-.036, .02, .15], hock: [.06, -.036], tailUp: .02, tailCurl: .04, sway: .5, ears: 1, eyes: .78, grump: 1, jaw: .1, elbow: .5 },
  // up on his toes, back arched, and everything he has got
  hiss: { hipY: .208, hipZ: -.09, shY: .178, shZ: .1, arch: .07, headY: .228, headZ: .185, headP: .02, fl: [.04, .02, .135], fr: [-.04, .02, .135], bl: [.042, .012, -.1], br: [-.042, .012, -.1], hock: [.07, -.02], tailUp: 1.05, tailCurl: -.16, sway: .1, ears: 1.05, eyes: .85, grump: 1, jaw: .35 },
  // a paw in the air, and somebody is going to get it
  swat: { hipY: .19, hipZ: -.105, shY: .196, shZ: .098, arch: .018, headY: .262, headZ: .165, headP: .1, fl: [.012, .02, .125], fr: [-.055, .235, .2], tailUp: .3, tailCurl: .06, sway: .5, ears: 1, eyes: .85, grump: 1 },
  // both front feet, one after the other, as hard as a small cat can
  stamp: { hipY: .196, hipZ: -.105, shY: .198, shZ: .105, arch: .02, headY: .25, headZ: .18, headP: .16, fl: [.034, .02, .13], fr: [-.034, .02, .13], tailUp: .75, tailCurl: .02, sway: .4, ears: 1, eyes: .8, grump: 1 },
};

// Each one: how long it lasts, the noise that goes with it, and the moments [seconds in, sound] when a paw lands.
const SLAPS = [.42, .72, 1.02, 1.95], STAMPS = [.3, .52, .74, .96, 1.18, 1.75, 1.97];
export const TANTRUMS = {
  seethe: { secs: 3.4, noise: 'growl', beats: [] },
  hiss: { secs: 2.3, noise: 'hiss', beats: [] },
  swat: { secs: 2.7, noise: 'cross', beats: SLAPS.map(t => [t, 'leap']) },
  stamp: { secs: 2.6, noise: 'cross', beats: STAMPS.map(t => [t, 'pad']) },
};

// Changes the pose q, which starts as one of the poses above, for t seconds in.
export function tantrum(name, q, t) {
  if (name === 'hiss') {
    const lunge = span(t, 0, .14) * (1 - span(t, .5, .95)), spit = span(t, 0, .1) * (1 - span(t, .75, 1.1));
    q.headZ += .042 * lunge; q.headY -= .012 * lunge; q.shZ += .02 * lunge; q.hipZ += .008 * lunge; q.jaw = lerp(q.jaw, 1.5, spit); q.eyes = lerp(q.eyes, .5, spit);
  } else if (name === 'swat') {
    let up = 1; for (const at of SLAPS) up -= span(t, at - .07, at) * (1 - span(t, at + .05, at + .2));   // down quickly, up again slower
    up = clamp(up, 0, 1); const wind = span(t, 1.2, 1.7) * (1 - span(t, 1.88, 1.95));
    q.fr = [lerp(.01, -.055, up), lerp(.075, .235 + .025 * wind, up), lerp(.235, .2 - .03 * wind, up)];
    q.headP += .1 * (1 - up); q.headZ += .012 * (1 - up); q.shZ += .01 * (1 - up); q.headRoll = -.12 * wind; q.jaw = .3 * (1 - up);
  } else if (name === 'stamp') {
    STAMPS.forEach((at, i) => { const f = i % 2 ? 'fr' : 'fl', up = span(t, at - .17, at - .06) * (1 - span(t, at - .05, at)), hit = span(t, at - .01, at + .01) * (1 - span(t, at + .02, at + .14)); q[f] = [q[f][0], q[f][1] + .085 * up, q[f][2] + .01 * up]; q.shY -= .012 * hit; q.headY -= .014 * hit; q.headP += .08 * hit; });
  } else if (name === 'seethe') { q.headZ += .014 * span(t, .2, 1.4); q.headY -= .012 * span(t, .2, 1.4); }
}

// Cross, whatever else he is doing: ears back, brow down, head low and forward, tail out. a: how cross, 0 to 1. Returns a copy of the pose p.
export function fume(p, a) {
  if (p.eyes < .1 || Math.abs(p.roll) > .1) return p;                          // not in his sleep
  const up = clamp((p.headY - .17) / .1, 0, 1) * a;
  return { ...p, ears: Math.max(p.ears, lerp(p.ears, 1, a)), grump: Math.max(p.grump, lerp(p.grump, 1, a)), eyes: Math.min(p.eyes, lerp(p.eyes, .84, a)), headY: p.headY - .026 * up, headZ: p.headZ + .014 * up, headP: p.headP + .13 * up, arch: p.arch + .008 * a, tailUp: lerp(p.tailUp, Math.min(p.tailUp, .1), a * (1 - p.tailWrap) * .8), sway: p.sway + .2 * a };
}

// Walking it off: heavy, quick and stiff. The same measures as a stance's walk (stances.js). low: his head stays down.
export const STOMP = { freq: 1.12, duty: .94, lift: 1.55, width: .8, sway: 1.5, bounce: 1.8, low: true };
