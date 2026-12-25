// The way out of each place, for a player who is stuck: guide.js draws a trail of paw prints to the next point.
// at: [x, y, z]. say: what to do there. r: how near counts as having got there (.7 unless given).
// done(game): finished some other way. stay: the last thing to do in a place, so it never counts as reached.
// A place that isn't listed points to the nearest thing there is to do.
export const WAYS = {
  lobby: [
    { at: [-2.0, 0, 7.8], say: 'Tuck in behind the first palm.' },
    { at: [-2.55, 0, 6.2], say: 'Next stop, under the bench.' },
    { at: [-2.0, 0, 3.3], say: 'Along the wall to the next palm.' },
    { at: [-2.0, 0, 1.05], say: 'Behind the palm by the big door.' },
    { at: [-.6, 0, .4], say: 'Wait by the big door. When somebody opens it, slip out.', stay: true },
  ],
  street: [
    { at: [-1.6, 0, -1.6], say: 'Get under the café tables.' },
    { at: [1.95, 0, -1.3], say: 'Carry on past the café. There’s a cat who wants a word.', r: 1 },
    { at: [4.85, 0, -2.0], say: 'Hide behind the potted tree till the bus comes.' },
    { at: [8.2, 0, -3.5], say: 'When the bus doors open, get in by the middle one.', stay: true },
  ],
  office: [
    { at: [1.35, .45, -.7], say: 'Jump up on the planter.' },
    { at: [1.4, .62, -.13], say: 'Up on the window ledge, and knock for the English.', stay: true },
  ],
  metro: [
    { at: [-11.45, 0, .4], say: 'Down the corridor to the platform.' },
    { at: [-9.5, 0, -.35], say: 'Get under the seats.' },
    { at: [-3.25, 0, -1.15], say: 'Past the ticket lady, and behind the music case.' },
    { at: [.6, 0, -.35], say: 'Under the next seats, till the train’s in.' },
    { at: [2.9, 0, -3.7], say: 'Doors open? On you get.', stay: true },
  ],
  boulangerie: [
    { at: [-4.1, 0, -.5], say: 'Wait by the door, and go in behind a customer.', r: .5 },
    { at: [-3.75, 0, 2.0], say: 'Under the little table.' },
    { at: [-2.4, 0, 5.4], say: 'When she’s not looking, through to the back.' },
    { at: [-3.7, 1.54, 7.02], say: 'Up the sacks to the high shelf, and knock the tin off.', done: g => g.level.spots?.some(s => /tin off/.test(s.label) && s.used) },
    { at: [2.95, 0, 8.5], say: 'He’s gone to look. Get in the basket.', stay: true },
  ],
  gare: [
    { at: [-3.6, 0, 6.3], say: 'Under the bench first.' },
    { at: [-6.5, 0, 4.2], say: 'Hitch a ride on the luggage trolley, past the gate.', done: g => g.player.pos.z < -6 },
    { at: [1.6, 0, -14.1], say: 'There’s a suitcase with YORKSHIRE on it. Climb in.', stay: true },
  ],
  quai: [
    { at: [-5.55, 0, -4.8], say: 'Let the ginger one out of the basket, while the waitress is busy.', done: g => g.level.spots?.some(s => s.key === 'latch' && s.used) },
    { at: [-5.0, 0, 6.5], say: 'Over the road and along to the coach. She’ll follow.' },
    { at: [1.4, 0, 5.9], say: 'Tell her to kick off, so the driver looks the other way.', done: g => g.level.spots?.some(s => s.key === 'kick' && s.used && s.pos.z < 90) },
    { at: [6.86, .86, 4.6], say: 'Up the suitcases, and press the green button.', stay: true },
  ],
  toits: [
    { at: [.8, 1, -7.0], say: 'Up to the planters, and wait till he’s back at his telescope.' },
    { at: [-.8, .75, -12.6], say: 'Under the bench on the terrace.' },
    { at: [.6, 1, -18.7], say: 'Jump the gap.', r: 1 },
    { at: [1.3, 1, -26.2], say: 'Keep to the far side of the ridge.', r: 1 },
    { at: [1.15, 1, -31.5], say: 'Over the ladder.', r: 1 },
    { at: [.6, 1, -34.9], say: 'Somebody’s talking Yorkshire. Follow it, and jump.', stay: true },
  ],
};

// The flat is where he learns to walk, jump and be a nuisance. text: [with keys, on a touch screen, with a controller].
const at = (g, y) => g.player.pos.y > y && !g.player.arc;
export const FIRST_STEPS = [
  { text: ['Walk with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>. Drag the mouse to look round.', 'Push the circle on the left to walk. Drag the picture to look round.', 'Left stick walks. Right stick looks round.'], done: (g, s) => s.walked > 1.2 },
  { at: [3.72, .5, 7.05], text: ['Now get that door open. Follow the paw prints to the shoe bench, and jump up with <kbd>Space</kbd>.', 'Now get that door open. Follow the paw prints to the shoe bench, and tap <b>Jump</b>.', 'Now get that door open. Follow the paw prints to the shoe bench, and jump up with <b>A</b>.'], done: g => at(g, .35) },
  { at: [4.15, .84, 7.78], text: ['Same again, up on to the side table.'], done: g => at(g, .75) },
  { at: [4.42, .84, 7.72], text: ['That’s his posh scent. Press <kbd>E</kbd> till it falls off. You’ll feel better.', 'That’s his posh scent. Tap <b>Do it</b> till it falls off. You’ll feel better.', 'That’s his posh scent. Press <b>X</b> till it falls off. You’ll feel better.'], done: g => g.stats.mischief.has('perfume') },
  { at: [4.74, .84, 7.8], text: ['Now the handle. Get to this end of the table and press <kbd>E</kbd>.', 'Now the handle. Get to this end of the table and tap <b>Do it</b>.', 'Now the handle. Get to this end of the table and press <b>X</b>.'], done: () => false },   // the door ends it (guide.js)
];
// Afterwards, or for anybody who knows how already.
WAYS.home = [
  { at: [3.72, .5, 7.05], say: 'Jump up on the shoe bench by the front door.', done: g => g.level.flags.open },
  { at: [4.15, .84, 7.78], say: 'Now the side table.', done: g => g.level.flags.open },
  { at: [4.74, .84, 7.8], say: 'Go for the door handle.', done: g => g.level.flags.open },
  { at: [5.35, 0, 7.75], say: 'Out the door, before he comes back again.', stay: true },
];
