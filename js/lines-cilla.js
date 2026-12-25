// The words for the coach to Liverpool, and for Cilla: a ginger cat from Liverpool who wants to go home as much as Pépin does.
// See lines.js for how lines work. A line of hers has an en and no fr: she speaks plain Scouse, so it needs no subtitle.
// In a back list a plain string is Pépin's, as everywhere, and an object is somebody else's.
export const NAME = 'Cilla';   // change it here and it changes everywhere, on the postcard too

const P = (en) => ({ who: 'pepin', en });
const C = (en) => ({ who: 'cilla', en });

export const WHO = { cilla: NAME, waitress: 'La serveuse', coachman: 'M. Dubreuil' };

export const LINES = {
  quai1: P('That coach. T’front of it. Read what it says.'),
  quai2: P('‘Liverpool.’ …Wrong side o’ t’hills, is that. But they do chips.'),
  hey1: C('Eh! Eh, lad! You in the big black coat!'),
  hey2: P('Who said that? Somebody said ‘lad’. Nobody says ‘lad’ here.'),
  hey3: C('Down ’ere, soft lad! In the picnic!'),
  hey4: P('It’s a basket. It’s a talking basket, wi’ a football scarf on.'),
  hey5: C(`I’m ${NAME}. I’m from Liverpool, I’ve been cat-napped by a waitress, and I want me mam. Get us out!`),
  heyAgain: C('Back already, are yer? Come ’ead, lad. Same again, only good this time.'),
  stuck: C('Any time yer like, la! It’s only me ’ole life in ’ere!'),

  ringside1: C('A SCRAP! Go ’ead, Pépin! Batter ’im!'),
  ringside2: C('Get in! Right in the baguette!'),
  ringside3: C('Mind yer whiskers, lad! ’E’s a dirty fighter, that one!'),
  ringside4: C('Ta-ra, croissant ’ead! …I’ve not laughed like that since Birkenhead.'),
  ringside5: C('Ah, never mind, la. ’E only won on points.'),

  waitGo: { who: 'waitress', fr: 'Sois sage, ma petite Clémentine, je reviens\u00a0!', en: 'Be good, my little Clementine, I’ll be right back!', inOrder: true, back: [
    [C('CLÉMENTINE! I’m a CAT, girl! I’m not a satsuma!'), 'She’s named after a fruit. I’m named after a pip. They just want their dinner.'],
    [C('She’s off! Now, lad! While she’s doin’ the coffees!')],
    ['‘Sois sage.’ Be good. She doesn’t know you, does she?', C('Me? I’m an angel. Ask no one.')],
  ] },
  waitCoffee: { who: 'waitress', fr: 'Et voilà, un petit crème\u00a0!', en: 'There you go, a small white coffee!', back: [
    '‘Un petit crème.’ It’s a thimble. She’s sold him a warm thimble.',
    '‘Et voilà.’ They say it like they’ve done a magic trick. It’s a coffee.',
  ] },
  waitGone: { who: 'waitress', fr: 'Clémentine\u00a0?! Mais où est passée ma Clémentine\u00a0?', en: 'Clementine?! Where has my Clementine gone?', back: [
    [C('Ta for the sardines, queen! They were boss!'), 'Lost: one orange. Answers to nowt.'],
    [C('Don’t look back, lad. She’ll only want to brush us.')],
  ] },

  free1: C('Ahh, yer a star, lad! Two weeks in that! I’ve got wicker marks on me bum!'),
  free2: P('Right. Grand. Well. Ta-ra, then.'),
  free3: C('Ta-ra? TA-RA? Come ’ead, yer divvy, the coach is over there! We’re goin’ ’ome!'),
  free4: P('‘We’. I’ve been free of company two minutes. Two minutes.'),

  atCoach1: P('Door’s shut. And there’s a fella stood next to it.'),
  atCoach2: C('That’s the driver. Soft as butter, ’im. Leave ’im to me.'),
  atCoach3: P('Why, what are you going to do?'),
  atCoach4: C('I’m from Liverpool, lad. I’m gonna kick off. You just say when.'),
  kick: C('EH! TASH! OVER ’ERE! LOOK AT ME! I’M ONLY A POOR LITTLE KITTEN!'),
  fuss: { who: 'coachman', fr: 'Oh, le joli chat roux\u00a0! Viens voir papa, ma belle\u00a0!', en: 'Oh, what a lovely ginger cat! Come to Daddy, gorgeous!', inOrder: true, back: [
    [C('That’s it, la, behind the ears! Go ’ead, lad, I’ve GOT ’im! THE BUTTON!')],
    ['‘Papa.’ He’s known her four seconds.', C('Never mind that! THE BUTTON, yer meff!')],
    [C('Oh, ’e’s good at this. Take yer time, lad. Actually, no. Don’t.')],
  ] },
  fuss2: { who: 'coachman', fr: 'Mais c’est qu’elle ronronne\u00a0!', en: 'Well, listen to her purr!', back: [
    [C('I’m not purrin’, mate. I’m laughin’.')],
    [C('That’s me stomach, that. I’ve ’ad nothin’ but olives.')],
  ] },
  fussEnd: { who: 'coachman', fr: 'Allez, au travail\u00a0!', en: 'Right, back to work!', back: [
    ['He’s going back to t’door. Go again, love.', C('I’m out of belly, lad! Give us a sec and I’ll go again!')],
    [C('What were yer DOIN’ up there? Knittin’?'), 'It’s high up. I were pacing meself.'],
  ] },
  button: P('Green button. ‘Porte.’ That’s a door. Best word they’ve got, and it’s only a door.'),

  fin1: C('Yer DID it! Yer absolute beauty! Get on, lad, I’ve bagsied the back seat!'),
  fin2: P('Where’s it stop, exactly?'),
  fin3: C('Liverpool! All the way! I’ll get yer a chip butty!'),
  fin4: P('It’s just… it’s Lancashire way, is that. It’s t’wrong side o’ t’hill. What’ll folk say?'),
  fin5: C('It’s ONE ’ILL, lad! Ye can WALK it! GET ON THE COACH!'),
  fin6: P('…Aye. Go on, then. Budge up. I’ll just take a run at it.'),
  fin7: P('That’s a shoe. I’ve backed into a shoe. …I know that shoe.'),
  finT1: { who: 'owner', fr: 'Pépin\u00a0?! Tu t’es fait une copine, mon petit cœur\u00a0?', en: 'Pépin?! Have you made a friend, sweetheart?', called: 'sweetheart', back: [
    [C('EH! Put ’im DOWN, yer big baguette! ’E’s with ME!'), 'One step. I took it BACKWARDS.'],
    [C('Gerroff ’im! That’s me mate, that!'), 'I were getting ON. I were nearly ON.'],
  ] },
  finT2: { who: 'coachman', fr: 'En voiture\u00a0! Prochain arrêt, Calais\u00a0!', en: 'All aboard! Next stop, Calais!', back: [
    'Not all. NOT ALL. Count again!',
    '‘En voiture.’ I’m not in t’voiture! Hold that door!',
  ] },
  bye1: C('TA-RA, LA! I’LL SEND YER A POSTCARD!'),
  bye2: P('…She’ll have a chip butty by bedtime. Wi’ vinegar.'),
  finT3: { who: 'owner', fr: 'Elle va te manquer, hein\u00a0?', en: 'You’re going to miss her, aren’t you?', back: [
    ['I am not. There’s summat in me eye.', '…It’s France. France is in me eye.'],
    ['Miss her? She never shut up.', '…It’s right quiet, isn’t it.'],
  ] },
  backQuai: { who: 'owner', fr: 'On prenait l’air au bord de l’eau, mon petit poisson\u00a0?', en: 'Taking the air by the river, my little fish?', called: 'fish', back: [
    ['Fish. He’s stood next to a river, and that’s t’best he could do.', 'Put me down. I’ve a ginger to see to.'],
    ['‘Poisson.’ One S off poison. I’ve thought about it.', 'She’s watching. A Scouser’s watching me get carried.'],
  ] },
  caughtW: { who: 'waitress', fr: 'Oh, un gros minou\u00a0! Tu veux être copain avec Clémentine\u00a0?', en: 'Oh, a big puss! Do you want to be friends with Clementine?', back: ['She’ll have me in a basket an’ all. She’ll call me Aubergine.', '‘Gros’ again. It’s a big coat. It’s a big, big coat.'] },
  caughtD: { who: 'coachman', fr: 'Eh, toi\u00a0! Pas de passager clandestin dans mon car\u00a0!', en: 'Hey, you! No stowaways on my coach!', back: ['Clandestine? I’m t’size of a sheep and I’m stood right here.', 'I’ve money. I’ve not. But he didn’t ask.'] },
  codaQuai: { who: 'owner', fr: `Tiens, une carte postale de Liverpool… Mais qui est ${NAME}\u00a0?`, en: `Look, a postcard from Liverpool… But who’s ${NAME}?`, back: [
    ['She made it. She only went and made it.', '…Good lass. Not that I’m bothered. Give it here.'],
    ['She’s put a kiss on it. Don’t you read that out.', '…One hill. Tomorrow.'],
  ] },
};

// ---------- the two of them, on the way ----------
export const BANTER = [
  [C('What’s that accent, then? Ye’re from YORKSHIRE!'), P('God’s own county.'), C('Ahh, never mind, lad. Could ’appen to anyone.')],
  [C('Did yer know they eat snails? On PURPOSE?'), P('I know.'), C('I’ve only ever ate one by accident!')],
  [P('How’ve you stood it? All that French?'), C('I just shout ‘YER WHAT?’ till they stop, la.'), P('…That’s t’best idea I’ve ever heard.')],
  [C('So what does yours call yer?'), P('…Cabbage.'), C('CABBAGE! Ahahaha! Oh, I’m made up with that! CABBAGE!')],
  [C('D’yer know what you are? Yer a wool.'), P('I’m a what?'), C('A woollyback. Someone who’s not from Liverpool.'), P('I’ve wool on me back, love. That’s just a fact.')],
  [C('First thing I’m ’avin’ is a chip butty.'), P('Wi’ vinegar?'), C('Obviously with vinegar.'), P('…Right. You can stop.')],
  [C('The Beatles were from ours, yer know.'), P('There’s nowt wrong wi’ a brass band.'), C('There’s EVERYTHIN’ wrong with a brass band, la.')],
  [C('Do yer ever smile, lad?'), P('I did once. In Skipton. It rained on it.')],
  [C('I only got off that coach for a look at the big tower. One look! Next thing, I’m in a basket called fruit.'), P('That’s how they get you. It’s always a basket.')],
];
// what she says when he has a moan, now and then
export const REPLIES = [
  'Go ’ead, lad, let it all out!', 'You tell ’em, la!', 'Is ’e always like this?', 'I could listen to you moan all day. It’s like the sea.',
  'Yer not wrong. Yer dead borin’, but yer not wrong.', 'Eh, ’ave a sardine and calm down.', 'Say it LOUDER, lad, they can’t ’ear yer in Belgium!', 'Me nan was like you. Lovely woman. Bit everyone.',
].map(C);

// ---------- things to turn his nose up at ----------
export const JUDGE = {
  tour: ['Judge the big tower', 'All that scaffolding, and they never came back to build owt.'],
  bouquin: ['Judge the booksellers', '‘Bouquinistes.’ It’s a bloke wi’ a box o’ damp books. He’s not an artist.'],
  soupe: ['Read the blackboard', '‘Soupe du jour.’ Soup o’ t’day. They’ll not say what soup. That’s how you end up wi’ frog.'],
  seine: ['Judge the river', '‘La Seine.’ It’s brown, it’s wide and it’s in no hurry. It’s t’River Aire wi’ an agent.'],
};
// and what she thinks of them, if she is there
export const JUDGE_TOO = {
  tour: C('There’s one o’ them in Blackpool, and yer can get candyfloss up it.'),
  bouquin: C('Can yer eat ’em? No? Come ’ead, then.'),
  soupe: C('Does it say scouse on it? It doesn’t say scouse. Shut it down.'),
  seine: C('That’s not a river, lad. The MERSEY’s a river. Yer can ’ear it think.'),
};
export const JUDGE_AT = { quai: 4 };

export const MOANS = {
  quai: ['‘Autocar.’ That’s a coach. ‘Auto’ is a car, and ‘car’ is a car. They’ve called it a car car.', '‘Terrasse.’ It’s t’pavement. They’ve put a chair on it.', '‘Bateau-mouche.’ That’s a fly boat. Full o’ folk waving. I’ll not be waving.', '‘Pigeon.’ That’s pigeon. Same word. Even t’pigeons couldn’t be bothered.', 'Look at that river. Leaving Paris as fast as it can. I know how it feels.', '‘Roux.’ That’s ginger. It’s also what you start a white sauce with. I’ll not tell her.'],
};

export const UI = {
  objQuai: 'Let t’ginger lass out, while t’waitress is busy',
  objQuai2: 'Get to that coach. She’s coming an’ all, apparently',
  objQuai3: 'Get her to kick off, then up t’suitcases to t’green button',
};
