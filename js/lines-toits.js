// The words for the way out over the roofs. Written the same way as js/lines.js, which joins these to its own.
const P = (en) => ({ who: 'pepin', en });

export const WHO = { tape: 'La cassette' };

export const LINES = {
  toits1: P('He came up for a bit of air and left t’door open. Amateur.'),
  toits2: P('Paris, from t’top. Same mess. Further away.'),
  toits3: P('England’s that way. Over t’roofs, right at t’pylon, keep going till it rains.'),
  toitsLight: P('That light. Every time it comes round I’m lit up like Blackpool.'),
  toitsGap: P('It’s only a gap. I’ve jumped wider than that for a sausage.'),
  toitsLadder: P('It’s a ladder. It’s lying down. Don’t look at t’street. …I looked at t’street.'),
  toitsBirds: P('Pigeons. Right in t’road. Nobody sneeze.'),
  toitsHear: P('…Hang on. That’s not French.'),
  toitsHear2: P('That’s YORKSHIRE. There’s somebody up here talking PROPERLY.'),
  toitsNear: P('He’s just over that wall. Some grand old lad wi’ a flat cap and a van. I can feel it.'),
  moonMan: { who: 'resident', fr: 'Ah… la mer de la Tranquillité. Quelle merveille\u00a0!', en: 'Ah… the Sea of Tranquillity. What a marvel!', back: [
    'It’s t’moon. We’ve got same one. Ours has clouds on, like it should.',
    'A sea wi’ no water in. That’s a French beach, is that.',
    '‘Merveille.’ Four of those letters are asleep.',
  ] },
  moonMan2: { who: 'resident', fr: 'Voyons voir… Saturne se lève derrière la cheminée.', en: 'Let’s see now… Saturn is rising behind the chimney.', back: [
    'So am I, pal. Keep your eye on Saturn.',
    '‘Cheminée.’ That’s a chimney. They’ve took a good solid chimney and made it skip.',
    'Behind t’chimney. That’s where I am. Don’t look.',
  ] },
  hatchMum: { who: 'student', fr: 'Allô, maman\u00a0? Mais oui, je mange bien. Des pâtes.', en: 'Hello, Mum? Of course I’m eating properly. Pasta.', back: [
    'Nine hundred cheeses in this country, and he’s having plain pasta.',
    'Ring your mother in a whisper, lad. Some of us are escaping.',
    '‘Maman.’ At least that one’s nearly a word.',
  ] },
  hatchRent: { who: 'student', fr: '«\u00a0Vue sur la tour Eiffel\u00a0», ils disaient. Neuf mètres carrés\u00a0!', en: '“Eiffel Tower view”, they said. Nine square metres!', back: [
    'Nine square metre. I’ve been in bigger pies.',
    'He’s got his head out o’ t’roof ’cause t’rest of him won’t fit in.',
    'You can see t’pylon, though. So that’s eight hundred euro well spent.',
  ] },
  tape1: { who: 'tape', fr: '«\u00a0Ey up. How do. Nah then.\u00a0»', en: '(a crackly old recording, somewhere ahead)', back: [
    ['…Say that again.', 'Say that AGAIN.'], ['Me ears have gone all warm.', 'That’s ‘ey up’. That’s a proper ‘ey up’.'],
  ] },
  tape2: { who: 'tape', fr: '«\u00a0It’s nobbut a bit o’ drizzle.\u00a0»', en: '(nearer now)', back: [
    'It IS. It’s nobbut a bit o’ drizzle. Oh, keep talking, love.', 'Drizzle. He said drizzle. I’m not crying, it’s soot.',
  ] },
  tape3: { who: 'tape', fr: '«\u00a0Put t’kettle on, love.\u00a0»', en: '(just over the wall)', back: [
    'I’m coming! Two sugars! I’M COMING!', 'He’s got a kettle. He’s one of us and he’s got a KETTLE.',
  ] },
  toitsCall: P('Ey up! EY UP, PAL! Over here! Yorkshire! Take us home!'),
  toitsT1: { who: 'owner', fr: '«\u00a0É-yeup… mon loup.\u00a0» Non. «\u00a0É-yeup, leuve\u00a0!\u00a0» C’est mieux.', en: '“Ey up… my wolf.” No. “Ey up, love!” That’s better.', back: [
    ['…That’s not a Yorkshireman.', 'That’s a Frenchman wi’ a cassette.'],
    ['No. No, that’s not him. That’s… not… him.', '‘É-yeup.’ He’s made it sound like a hiccup in a church.'],
  ] },
  toitsT2: { who: 'owner', fr: 'Pépin\u00a0?! Tu m’as entendu\u00a0! J’apprends ta langue, mon petit hibou\u00a0!', en: 'Pépin?! You heard me! I’m learning your language, my little owl!', called: 'owl', back: [
    ['Six roofs. A LADDER. For a TAPE.', '‘Hibou.’ That’s an owl. Owls don’t get carried home.'],
    ['He’s learning it. He’s coming for t’language now.', 'It were all I had left.'],
  ] },
  toitsT3: { who: 'owner', fr: 'Oh, regarde\u00a0! Elle brille rien que pour nous\u00a0!', en: 'Oh, look! She’s sparkling just for us!', back: [
    ['It’s a pylon. It’s a pylon wi’ Christmas lights on.', 'We’ve a better one at Emley. It does t’telly.'],
    ['It’s scaffolding. They forgot to take it down.', 'Emley Moor’s taller. And it’s never once asked to be looked at.'],
  ] },
  toitsT4: { who: 'tape', fr: '«\u00a0Tha’s a long way from home, lad.\u00a0»', en: '(end of lesson one)', back: [
    ['…Aye.', 'Aye, I am.'], ['Rub it in.', '…Put it on again, though.'],
  ] },
  backToits: { who: 'owner', fr: 'Encore sur le toit, mon petit ramoneur\u00a0?', en: 'On the roof again, my little chimney sweep?', called: 'chimney sweep', back: [
    ['‘Ramoneur.’ I’m black ’cause I’m BLACK, you daft lad.', 'I were nearly at t’pylon.'],
    ['Chimney sweep. That’s a job. I’ve been given a job.', 'Put me down. Not there. NORTH.'],
    ['Hundred thousand chimneys, and he looks behind mine.', 'I’m not a sweep, I’m a fugitive.'],
  ] },
  caughtTM: { who: 'resident', fr: 'Un chat… sur la Lune\u00a0?!', en: 'A cat… on the Moon?!', back: [
    'One small step for a cat. One giant gob on him.', 'I wish. They don’t speak French on t’moon.', 'He’s going to write to somebody about this.',
  ] },
  caughtTH: { who: 'student', fr: 'Oh, un chat\u00a0! Tu veux des pâtes\u00a0?', en: 'Oh, a cat! Do you want some pasta?', back: [
    'Plain? No sauce? I’d sooner be arrested.', '…What sort o’ pasta? No. NO. I’m escaping.', 'Kind lad. Terrible cook. Wrong country.',
  ] },
  codaToits: { who: 'owner', fr: 'Alors, mon accent\u00a0? «\u00a0É-yeup\u00a0»\u00a0! Pas mal, hein\u00a0?', en: 'So, how’s my accent? “Ey up”! Not bad, eh?', back: [
    ['I’ve heard drains do it better.', '…Tomorrow. And I’m having that cassette.'],
    ['Say it again and I’ll learn French. Out o’ spite.', '…Tomorrow.'],
  ] },
};

export const JUDGE = {
  pylon: ['Judge the Eiffel Tower', 'A thousand foot of iron, and not one pigeon loft. Waste.'],
  scope: ['Judge the telescope', 'All that glass, and he’s never once pointed it at Yorkshire.'],
  aerial: ['Judge the aerial', 'Six hundred channels, all of ’em arguing about lunch.'],
  zinc: ['Judge the chimney pots', '‘Mitron.’ That’s what they call a chimney pot. It’s also a baker’s lad. They’re not even trying.'],
};
export const JUDGE_AT = { toits: 4 };

export const MOANS = {
  toits: ['‘Toit.’ Twah. That’s a roof. I’ve had hairballs wi’ more letters in ’em.', '‘Gouttière.’ It’s a gutter. It sounds like a duchess.', 'It’s all chimneys and not one of ’em smells o’ coal.', '‘La Ville Lumière.’ City of Light. Turn some off, then.', '‘Clair de lune.’ Moonlight. They’ve named a piano after it.', 'I can see eleven cafés from here, and nowhere to get a brew.'],
};

export const UI = {
  objToits: 'Over t’roofs and north. Keep behind summat when t’light comes round',
  objToits2: 'Find whoever’s talking Yorkshire',
};
