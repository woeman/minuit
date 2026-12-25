// The noises Pépin makes when he is only being a cat. The recordings are real cats (art/sounds, cut by tools/art/cat-noises.sh).
// clips: which recordings, one picked at random    gain: loudness    rate: slowest and quickest it is played
// open: how wide his mouth goes, 0 to 1            made: the sound audio.js makes up if the recording isn't here yet
// pose: what a complaint (M) in this voice looks like
export const NOISES = {
  mew: { clips: ['mew', 'mew', 'mew', 'meow'], gain: .5, rate: [.84, .98], open: .8, made: 'meow', pose: 'meow' },
  cross: { clips: ['cross'], gain: .55, rate: [.8, .94], open: 1, made: 'meow', pose: 'meow' },
  yowl: { clips: ['yowl'], gain: .55, rate: [.92, 1.04], open: .9, made: 'meow', pose: 'meow' },
  growl: { clips: ['growl'], gain: .6, rate: [.86, 1], open: .16, made: 'growl', pose: 'seethe' },
  hiss: { clips: ['hiss'], gain: .5, rate: [.9, 1.05], open: 1, made: 'hiss', pose: 'hiss' },
  trill: { clips: ['trill'], gain: .34, rate: [.88, 1], open: .12, made: 'grumble' },
  sneeze: { clips: ['sneeze'], gain: .4, rate: [.95, 1.05], open: .4, made: 'gasp' },
};

// What comes out, by how cross he is: [up to this cross, { noise: how often }]
const COMPLAINTS = [[.4, { mew: 8, cross: 2 }], [.7, { mew: 3, cross: 7 }], [9, { cross: 4, growl: 3, yowl: 2, hiss: 2 }]];
const ALONE = [[.4, { mew: 5, trill: 5, sneeze: 1 }], [.7, { cross: 5, mew: 3, growl: 2 }], [9, { growl: 5, cross: 4, hiss: 2 }]];
const pick = (table, heat) => {
  const odds = table.find(([to]) => heat < to)[1]; let r = Math.random() * Object.values(odds).reduce((a, b) => a + b, 0);
  for (const k in odds) if ((r -= odds[k]) < 0) return k;
  return Object.keys(odds)[0];
};
export const complaint = (heat) => pick(COMPLAINTS, heat);
export const alone = (heat) => pick(ALONE, heat);
