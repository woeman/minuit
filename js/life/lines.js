// What is said in the street: the café cat, the people going by, and what Pépin makes of the birds and the weather.
// Same shape as js/lines.js, which adds these to its own list. No two people talk at once, so these stay short.
const P = (en) => ({ who: 'pepin', en });

export const STREET_WHO = { marcel: 'Marcel, chat de café' };

export const STREET_LINES = {
  // ---------- Marcel, the café's cat. Blue-grey, copper-eyed, and as French as they come ----------
  marcel1: { who: 'marcel', fr: 'Tiens, voilà l\u2019Anglais.', en: 'Well, well. Here comes the Englishman.', back: [
    ['ENGLISH?', 'I\u2019m from YORKSHIRE, pal.'],
    ['Oh, grand. It\u2019s him from t\u2019caff.', 'Even his whiskers are French.'],
    ['\u2018L\u2019Anglais.\u2019 He\u2019s lumped me in wi\u2019 Surrey.'],
  ] },
  marcel2: { who: 'marcel', fr: 'C\u2019est ma terrasse, ici.', en: 'This is my terrace.', back: [
    'It\u2019s three chairs and an ashtray.',
    '\u2018Terrasse.\u2019 It\u2019s a pavement, you great pudding.',
    'He\u2019s got a job. At a caff. He\u2019s a cat.',
  ] },
  marcelLost: { who: 'marcel', fr: 'Bof.', en: 'Meh.', back: [
    ['\u2018Bof.\u2019', 'That\u2019s French for \u2018I\u2019ve lost\u2019.'],
    ['Three letters, and he\u2019s still shrugged through two of \u2019em.'],
    ['Aye. You go and have a wash.'],
  ] },
  marcelTell: { who: 'marcel', fr: 'Miaaaaou\u00a0! Il est là\u00a0! Il est là\u00a0!', en: 'Miaaaow! He\u2019s over here! He\u2019s over here!', back: [
    'Grass. You furry little grass.',
    'He\u2019s shopped me. In French. That\u2019s two crimes.',
  ] },
  marcelAccent: { who: 'marcel', fr: 'Quel accent\u2026', en: 'What an accent\u2026', back: [
    'ME? You\u2019ve never finished a consonant in your life.',
    'I haven\u2019t got an accent. This is what words sound like.',
  ] },
  // ---------- people going by ----------
  kidCat: { who: 'child', fr: 'Maman\u00a0! Maman\u00a0! Un minou\u00a0!', en: 'Mummy! Mummy! A kitty!', back: [
    'There\u2019s nowt here, lad. Eat your biscuit.',
    '\u2018Minou.\u2019 Four year old and already at it.',
    'That\u2019s it. Tell t\u2019whole street.',
  ] },
  mumCat: { who: 'mother', fr: 'On ne touche pas, mon ange. Allez, le bus\u00a0!', en: 'Don\u2019t touch, my angel. Come on, the bus!', back: [
    'Best thing anybody\u2019s said in French all week.',
    '\u2018On ne touche pas.\u2019 Have that put on a sign.',
  ] },
  patted: P('He\u2019s touched me. He had jam on that hand.'),
  blackCat: { who: 'resident', fr: 'Aïe\u00a0! Un chat noir\u2026 Je fais le tour.', en: 'Yikes! A black cat\u2026 I\u2019m going round.', back: [
    'Good. Tell your friends.',
    'Bad luck, am I? You should see it from in here.',
    '\u2018Chat noir.\u2019 Black cat. Observant, this one.',
  ] },
  postCat: { who: 'postman', fr: 'Salut, mon pote\u00a0! On fait sa tournée\u00a0?', en: 'Hi there, mate! Out on your rounds?', back: [
    '\u2018Mon pote.\u2019 I\u2019m not your pot.',
    'I\u2019m emigrating. Keep walking.',
  ] },
  // ---------- somebody thinks they have seen something ----------
  maybeS: { who: 'commuter', fr: 'Tiens\u2026 c\u2019est quoi, ça\u00a0?', en: 'Hm\u2026 what\u2019s that?', back: [
    'Nowt. It\u2019s a bag. I\u2019m a bag.',
    '\u2018C\u2019est quoi, ça.\u2019 Five letters\u2019 worth o\u2019 question, that.',
  ] },
  maybeE: { who: 'student', fr: 'Euh\u2026 j\u2019ai rêvé, là\u00a0?', en: 'Er\u2026 did I imagine that?', back: ['Aye. Back to your telephone.', 'You dreamt it. Go back to sleep, there\u2019s a good lad.'] },
  maybeO: { who: 'owner', fr: 'Oh, on dirait Pépin\u00a0! Mais non\u2026 il fait dodo, mon bébé.', en: 'Oh, that one looks like Pépin! But no\u2026 my baby\u2019s having his nap.', called: 'baby', back: [
    ['He\u2019s looking straight at me.', 'Eyes like a hawk, him. A dead one.'],
    ['\u2018Bébé.\u2019 I\u2019m nine.', 'And thank God he\u2019s thick.'],
  ] },
  maybeR: { who: 'resident', fr: 'Il y a un courant d\u2019air, ou quoi\u00a0?', en: 'Is there a draught, or what?', back: ['\u2018Courant d\u2019air.\u2019 It\u2019s a draught. Shut t\u2019door.', 'Aye. A draught. Wi\u2019 a tail.'] },
  maybeP: { who: 'postman', fr: 'Ça a bougé, non\u00a0?', en: 'Something moved, didn\u2019t it?', back: ['Non. You said it yourself.', 'It\u2019s a parcel. Leave it.'] },
  // ---------- pigeons ----------
  pigeonsUp: P('Go on! Clear off! And take your accents wi\u2019 you!'),
  pigeonsUp2: P('Look at that. Even their pigeons surrender.'),
  pigeonsUp3: P('Ha! That\u2019s for t\u2019cooing.'),
  pigeonsUp4: P('I weren\u2019t even going to eat \u2019em. They\u2019d taste o\u2019 garlic.'),
  pigeonNear: P('Nearly. That one\u2019d have made a pie.'),
  // ---------- weather ----------
  rainOn: P('Rain! Oh, that\u2019s better. That\u2019s like home, is that.'),
  rainThem: { who: 'commuter', fr: 'Oh non\u2026 il pleut des cordes\u00a0!', en: 'Oh no\u2026 it\u2019s pouring! (\u2018It\u2019s raining ropes!\u2019)', back: [
    'Ropes. It\u2019s raining ropes. It\u2019s spitting, love.',
    'This? This is a dry day in Halifax.',
  ] },
  rainOff: P('And it\u2019s stopped. Typical. Only thing here worth having.'),
  wetFeet: P('Wet pavement. First thing in Paris that\u2019s felt right.'),
  gusty: P('Bit of a breeze. They\u2019ll have a name for it, wi\u2019 three accents on.'),
};

// Who says what when they think they have seen him, by the person's id.
export const MAYBE = { concierge: 'huh', commuter: 'maybeS', student: 'maybeE', owner: 'maybeO', resident: 'maybeR', postman: 'maybeP' };
