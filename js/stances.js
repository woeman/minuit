// Pépin's stances: four ways of carrying himself, chosen by the player with F or the Stance button.
// Each has a way of standing and of sitting (changes to the poses in cat.js), a way of walking, and something to say for itself.
// They are only for show: people see and hear him just the same, and sneaking always looks like sneaking.
//   speed: of his usual walking speed       freq, duty: stride rate, and how long each paw stays down, against usual
//   lift: how high he picks his paws up     width: 1 is paws under his shoulders, 0 is all along one line
//   trot: how early he breaks into a trot   hold: how long a lifted paw hangs in the air (0 to .8)
//   sway, bounce: how much his body swings and rises   tap: how high his front paws dance when he stands still
const SAT = { hipY: .078, hipZ: -.065, shY: .218, shZ: .062, arch: 0, fl: [.026, .02, .085], fr: [-.026, .02, .085], bl: [.046, .012, .02], br: [-.046, .012, .02], hock: [.012, -.074], tailWrap: 1, sway: .06 };

export const STANCES = {
  creepy: {
    name: 'Creepy', mirror: 'Watching you sleep',
    stand: { hipY: .178, hipZ: -.105, shY: .15, shZ: .115, arch: .022, headY: .186, headZ: .212, headP: .04, fl: [.036, .02, .14], fr: [-.036, .02, .14], hock: [.06, -.036], tailUp: -.12, tailCurl: .16, sway: .5, ears: .3, grump: .12, elbow: .5 },
    sit: { ...SAT, shY: .19, shZ: .07, arch: .02, headY: .272, headZ: .135, headP: .1, tailWrap: .55, tailUp: -.05, sway: .4, ears: .3, grump: .12 },
    walk: { speed: .55, freq: .8, duty: 1.12, lift: 1.5, width: .9, trot: 0, hold: .65, sway: 1.6, bounce: 0 },
    lines: ['I\u2019m not blinking. You blink.', 'I watched him sleep for four hours last night. Four.', 'Don\u2019t mind me. I\u2019m only stood here.', 'Someone\u2019ll feel eyes on t\u2019back of their neck. They\u2019ll be mine.'],
    snap: { fr: 'Il me regarde dormir. Trop mignon\u00a0!', en: 'He watches me sleep. So cute!', back: 'It isn\u2019t cute. I\u2019m counting.' },
  },
  proud: {
    name: 'Proud', mirror: 'Lord o\u2019 t\u2019manor',
    stand: { hipY: .204, shY: .213, shZ: .106, arch: .004, headY: .33, headZ: .152, headP: -.24, tailUp: 1.42, tailCurl: .09, sway: .08, ears: -.02, eyes: .72, grump: .55 },
    sit: { ...SAT, shY: .236, shZ: .046, headY: .358, headZ: .08, headP: -.24, eyes: .7, ears: -.02, sway: .03, grump: .55, fl: [.017, .02, .075], fr: [-.017, .02, .075] },
    walk: { speed: .72, freq: 1.1, duty: 1, lift: 1.15, width: .5, trot: 0, hold: .15, sway: 1.5, bounce: .7 },
    lines: ['Chin up. Tail up. God\u2019s own county.', 'Best cat in France. It\u2019s not a long list.', 'Make way. Somebody from Yorkshire\u2019s coming through.', 'They\u2019ve a palace at Versailles. I\u2019ve a shed in Skipton. I win.'],
    snap: { fr: 'Monsieur est magnifique.', en: 'Sir is magnificent.', back: 'First sensible thing he\u2019s ever said.' },
  },
  prancy: {
    name: 'Prancy', mirror: 'Show pony',
    stand: { hipY: .206, shY: .209, headY: .318, headZ: .168, headP: -.16, tailUp: 1.2, tailCurl: .2, sway: .55, ears: -.12, grump: .22 },
    sit: { ...SAT, shY: .226, headY: .345, headZ: .09, headP: -.16, headRoll: .1, tailWrap: .2, tailUp: .5, tailCurl: .25, sway: .5, ears: -.12, grump: .22 },
    walk: { speed: .95, freq: 1.12, duty: .86, lift: 2.1, width: .45, trot: .6, hold: .3, sway: 1.8, bounce: 2 }, tap: .05,
    lines: ['Hup, two, three. If anyone from home sees this, I\u2019ve been poisoned.', 'I\u2019m not prancing. T\u2019floor\u2019s cold.', 'Look at me knees go.', 'This is how they walk round here. I\u2019m blending in.'],
    snap: { fr: 'Un vrai petit rat de l\u2019Opéra\u00a0!', en: 'A proper little ballet dancer!', back: 'Rat. He\u2019s called me a rat, and he thinks it\u2019s nice.' },
  },
  sheepish: {
    name: 'Sheepish', mirror: 'Weren\u2019t me',
    stand: { hipY: .168, hipZ: -.1, shY: .176, shZ: .1, arch: .026, headY: .212, headZ: .186, headP: .16, headRoll: .08, fl: [.026, .02, .115], fr: [-.026, .02, .115], hock: [.054, -.043], tailUp: -.42, tailCurl: .09, tailSide: .25, sway: .06, ears: .72, eyes: .85, grump: 0 },
    sit: { ...SAT, shY: .184, shZ: .06, arch: .026, headY: .25, headZ: .118, headP: .3, headRoll: .1, ears: .75, eyes: .85, grump: 0, sway: .02 },
    walk: { speed: .6, freq: 1.3, duty: 1.06, lift: .7, width: .8, trot: 0, hold: 0, sway: .8, bounce: .5 },
    lines: ['It were like that when I got here.', 'What vase?', 'I\u2019m sorry. \u2026I\u2019m not, but I\u2019m stood like I am.', 'Nobody saw owt. Keep walking.'],
    snap: { fr: 'Qu\u2019est-ce que tu as encore fait\u00a0?', en: 'What have you done now?', back: 'Nowt. \u2026Don\u2019t go in t\u2019kitchen.' },
  },
};
export const USUAL = { lines: ['Right. Back to normal.', 'That\u2019s enough o\u2019 that.', 'As you were.'] };
// The order the button goes through; null is his usual self.
export const STANCE_ORDER = [null, ...Object.keys(STANCES)];
