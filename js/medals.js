// The medals. have(r) says how far along he is, as [so far, needed]; r is the record (record.js). They count for every escape
// and level there is, so a new one is included by itself. A medal once won is kept.
// name and say are his; how is plain English. glyph is drawn in a 24 x 24 box; ribbon is its colours.
import { ATTEMPTS } from './attempts.js';
import { LINES, JUDGE } from './lines.js';
import { CRIMES } from './mischief-lines.js';
import { MIRROR_POSES } from './cat.js';
import { WARDROBE } from './outfits.js';
import { KEEPSAKES } from './keepsakes.js';
import { NAME } from './lines-cilla.js';

export const NAMES = new Set(Object.values(LINES).map(l => l.called).filter(Boolean));
const CLOTHES = Object.entries(WARDROBE).flatMap(([slot, list]) => list.filter(k => k.key).map(k => `${slot}:${k.key}`));
const plans = (r, ok) => [ATTEMPTS.filter(a => r.data.plans[a.id] && ok(r.data.plans[a.id])).length, ATTEMPTS.length];
const any = (r, ok) => [plans(r, ok)[0] ? 1 : 0, 1];
const count = (r, list, set) => [list.filter(k => r.has(set).has(k)).length, list.length];

export const MEDALS = [
  { id: 'carried', name: 'Carried Home', how: 'Be carried home at the end of an escape', say: 'You get a medal for this? Go on, then.', ribbon: ['#8fb4d6', '#f4efe2'], glyph: 'M4 12l8-7 8 7M6 11v8h12v-8M10 19v-5h4v5', have: r => any(r, p => p.done) },
  { id: 'every', name: 'Every Which Way', how: 'Try every way out', say: 'Every road out o’ France. They all end at t’settee.', ribbon: ['#2f5d50', '#e3c46a'], glyph: 'M12 21v-9M12 12L5 5M12 12l7-7M12 12V3M5 9V5h4M15 5h4v4', have: r => plans(r, p => p.done) },
  { id: 'unseen', name: 'Seen Nowt, Said Nowt', how: 'Get to the end of an escape without being spotted', say: 'Like I were never there. I wish.', ribbon: ['#26262b', '#8d8a96'], glyph: 'M3 12q9-8 18 0q-9 8-18 0zM4 20L20 4', have: r => any(r, p => p.unseen) },
  { id: 'ghost', name: 'The Ghost o’ Skipton', how: 'Do every escape without being spotted', say: 'They’ll say it were t’wind.', ribbon: ['#e9e6f2', '#6d6790'], glyph: 'M6 20V11a6 6 0 0 1 12 0v9l-3-2-3 2-3-2zM10 11v1M14 11v1', have: r => plans(r, p => p.unseen) },
  { id: 'quick', name: 'In a Hurry', how: 'Finish an escape in under a minute and a half', say: 'I’ve had longer arguments wi’ a door.', ribbon: ['#c8553d', '#f4efe2'], glyph: 'M12 6a7 7 0 1 0 .01 0M12 13V9M12 13l3 2M10 3h4', have: r => any(r, p => p.best && p.best < 90) },
  { id: 'sixty', name: 'Stubborn', how: 'Reach escape attempt no. 60', say: 'Fifty-nine lessons. Learnt nowt.', ribbon: ['#7a5a3a', '#d9c39a'], glyph: 'M4 18h16M6 18v-6h12v6M8 12V8h8v4M10 8V5h4v3', have: r => [Math.max(0, r.data.attempt - 47), 13] },
  { id: 'critic', name: 'The Critic', how: 'Judge 15 French things', say: 'I don’t know much about art. I know it’s rubbish.', ribbon: ['#9e2a2b', '#e3c46a'], glyph: 'M7 4v7l-3 1 3 2v6M7 14h7a3 3 0 0 0 3-3V9M14 5l5 3', have: r => [count(r, Object.keys(JUDGE), 'judged')[0], 15] },
  { id: 'wrong', name: 'All of It’s Wrong', how: 'Judge every French thing there is', say: 'That’s France done. Two out o’ ten.', ribbon: ['#23407a', '#f4efe2', '#a5302a'], glyph: 'M5 5l14 14M19 5L5 19', have: r => count(r, Object.keys(JUDGE), 'judged') },
  { id: 'names', name: 'Not Me Name', how: 'Be called 10 different things by Théo', say: 'Cabbage. Flea. Bacon bit. I’m a grown cat.', ribbon: ['#d58aa0', '#f4efe2'], glyph: 'M4 6h16v9h-8l-4 4v-4H4zM8 9.5h8M8 12h5', have: r => [count(r, [...NAMES], 'called')[0], 10] },
  { id: 'allnames', name: 'Everything But Cat', how: 'Hear every name Théo has for him', say: 'He’s run out. He’ll make some more.', ribbon: ['#b04a6a', '#e3c46a'], glyph: 'M12 20C4 14 4 10 4 8.5a4 4 0 0 1 8-1a4 4 0 0 1 8 1c0 1.5 0 5.5-8 11.5z', have: r => count(r, [...NAMES], 'called') },
  { id: 'bill', name: 'No Nice Things', how: 'Do €1,000 of damage', say: 'He can put it on t’slate.', ribbon: ['#c07d17', '#2b2620'], glyph: 'M17 6a7 7 0 1 0 0 12M4 10.5h9M4 13.5h9', have: r => [Math.min(1000, r.damage()), 1000] },
  { id: 'wreck', name: 'Total Loss', how: 'Commit every bit of mischief', say: 'I’ve run out o’ flat.', ribbon: ['#5a1f1c', '#e98f5a'], glyph: 'M8 3h8l-1 7a3 3 0 0 1-6 0zM12 13v7M8 20h8M13 3l-2 4 2 2-1 3', have: r => count(r, Object.keys(CRIMES), 'mischief') },
  { id: 'cheese', name: 'Not Wensleydale', how: 'Nick every cheese going', say: 'What cheese? I see no cheese.', ribbon: ['#e3c46a', '#f4efe2'], glyph: 'M3 13L17 6a5 5 0 0 1 4 7zM3 13v6h18v-6M8 16v.01M14 16.5v.01M15 10v.01', have: r => count(r, ['camembert', 'comte', 'reblochon'], 'mischief') },
  { id: 'pigeons', name: 'Pigeon Fancier', how: 'Put 50 pigeons to flight', say: 'I don’t fancy ’em. That’s t’point.', ribbon: ['#7f8ca0', '#cfd6df'], glyph: 'M3 9c4-4 7-1 9 3c2-4 5-7 9-3c-4 0-6 3-7 7l-2 3-2-3C9 12 7 9 3 9z', have: r => [r.data.pigeons, 50] },
  { id: 'stare', name: 'Hard Stare', how: 'Stare out Marcel, the café cat', say: 'He blinked. They always blink.', ribbon: ['#c9b52a', '#26262b'], glyph: 'M2.5 12q9.5-9 19 0q-9.5 9-19 0zM12 7.5v9', have: r => [Math.min(1, r.data.stared), 1] },
  { id: 'duel', name: 'Slapped Into Tuesday', how: 'Beat Marcel in a duel', say: 'He were asking for it. In French.', ribbon: ['#2f3f6a', '#e3c46a'], glyph: 'M4 20L17 7l3-3-1 4L7 20zM20 20L7 7 4 4l1 4 12 12zM3 17l4 4M21 17l-4 4', have: r => [Math.min(1, r.data.duels), 1] },
  { id: 'moan', name: 'Proper Moaner', how: 'Have 100 moans', say: 'That were just clearing me throat.', ribbon: ['#4d5a78', '#c7b8ff'], glyph: 'M4 10v4h3l6 4V6L7 10zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11', have: r => [r.data.moans, 100] },
  { id: 'wanted', name: 'Known to Everybody', how: 'Be caught by 6 different people', say: 'I’m not lost. I’m popular.', ribbon: ['#a5342a', '#f4ecd9'], glyph: 'M6 3h12v18H6zM9 7h6v5H9zM9 15h6M9 18h4', have: r => [Object.keys(r.data.by).length, 6] },
  { id: 'poses', name: 'Me Bad Side', how: 'Take a photo of every pose in the mirror', say: 'They’re all me bad side.', ribbon: ['#3f7a73', '#f4efe2'], glyph: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.5 3.5 0 1 0 .01 0', have: r => count(r, MIRROR_POSES.map(p => p[0]), 'poses') },
  { id: 'dressed', name: 'Ilkla Moor, Wi’ Hat', how: 'Try on every kind of hat and scarf', say: 'T’cap’s grand. We’ll not discuss t’beret.', ribbon: ['#666743', '#a66a20'], glyph: 'M4 15c0-6 5-8 9-8s7 3 7 7l1.5 2.5H4zM4 15h16', have: r => count(r, CLOTHES, 'worn') },
  { id: 'gotaway', name: 'One Got Away', how: `Help ${NAME} get home to Liverpool`, say: 'One of us got out. I’m not crying. It’s t’onions.', ribbon: ['#a3141c', '#f4efe2'], glyph: 'M3 14h18l-3 5H6zM7 14V9h8l2 5M10 9V5h3v4', have: r => [r.data.plans.quai?.done ? 1 : 0, 1] },
  { id: 'found', name: 'A Bit of Home', how: 'Find something from Yorkshire', say: 'It’s nowt. It’s everything. It’s nowt.', ribbon: ['#143263', '#f4efe2'], glyph: 'M12 4l2.3 5 5.5.5-4.2 3.7 1.3 5.5L12 15.8 7.1 18.7l1.3-5.5L4.2 9.5 9.7 9z', have: r => [Math.min(1, r.has('found').size), 1] },
  { id: 'county', name: 'God’s Own County', how: 'Find every lost bit of Yorkshire', say: 'That’s t’lot. It just wants putting back together.', ribbon: ['#143263', '#8fb4d6', '#f4efe2'], glyph: 'M12 9.5a2.5 2.5 0 1 0 .01 0M12 9.5c-4-2-2-6 0-6s4 4 0 6M14.4 11.3c.7-4.4 5-3.5 5.7-1.6s-2.6 5-5.7 1.6M13.5 14c4.4.8 3.4 5 1.6 6.1s-5.3-2-1.6-6.1M10.5 14c-2.2 3.9 1.1 6.7 2.8 5.5M10.5 14c-4.4.8-3.4 5-1.6 6.1M9.6 11.3c-.7-4.4-5-3.5-5.7-1.6s2.6 5 5.7 1.6', have: r => count(r, KEEPSAKES.map(k => k.id), 'found') },
];
