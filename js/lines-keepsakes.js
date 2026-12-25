// The lost bits of Yorkshire: one in every place, put where only a nosy cat would look (js/keepsakes.js says where).
// name and clue are for the record; label is what the button says; say is what he says when he finds it.
import { NAME } from './lines-cilla.js';

export const FINDS = {
  caddy: { name: 'A tea caddy', label: 'What’s that up here?', clue: 'In t’flat. Up high, on summat cold.', say: 'Tea. Proper tea. He’s hid it up here so I’d not get homesick. It’s not worked.' },
  ball: { name: 'A cricket ball', label: 'Hang on', clue: 'In t’hall. Dark, under t’stairs.', say: 'That’s a cricket ball. In France. Somebody’s been here before me. I hope they got out.' },
  rock: { name: 'A stick o’ rock', label: 'Is that…?', clue: 'In t’street. Round t’back o’ t’newspapers.', say: 'Scarborough rock. It’s got t’name all t’way through. Bite a baguette and see what you get. Nowt.' },
  peas: { name: 'A tin o’ mushy peas', label: 'Never', clue: 'Near his office. Keep going past t’books.', say: 'Mushy peas. Here, they say ‘petits pois’. Little peas. They’ve not even had t’decency to mush ’em.' },
  ticket: { name: 'A ticket to Skipton', label: 'Pick up t’ticket', clue: 'In t’Métro. Right down t’far end o’ t’platform.', say: 'Leeds to Skipton. Single. Not a return. A single. Whoever you are, I like you.' },
  pudding: { name: 'A Yorkshire pudding', label: 'Sniff that', clue: 'In t’bakery. Up on t’shelf, past t’tin.', say: 'That’s a Yorkshire pudding. In among t’brioche. Say nowt, lad. I’ll come back for you.' },
  rose: { name: 'A white rose', label: 'Smell t’flower', clue: 'At t’station. As far north as t’platform goes.', say: 'White rose. That’s ours. …I’ve summat in me eye. It’s t’diesel.' },
  guide: { name: 'A walk round t’Dales', label: 'Read t’book', clue: 'By t’river. On top o’ t’bookseller’s boxes.', say: '‘The Dales on Foot.’ I’ve four. I could be there by Thursday.' },
  pie: { name: 'A pork pie', label: 'Is that a growler?', clue: 'Up on t’roofs. Round t’back o’ t’chimney, past t’ladder.', say: 'A growler. That’s a pork pie, to you. Up a roof. In France. If it’s a trap, it’s a good ’un.' },
};
export const POSTCARD = { name: 'A postcard', clue: 'It’ll come in t’post. Somebody has to get home first.', say: `From ${NAME}. She’s home. It’s one hill, she says. One’s a start.` };

export const FIND_LINES = Object.fromEntries(Object.entries(FINDS).map(([k, f]) => ['find:' + k, { who: 'pepin', en: f.say }]));
