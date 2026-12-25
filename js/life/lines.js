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
  // ---------- Marcel on his doorstep, before anything has been said to him ----------
  marcelShoes: { who: 'marcel', fr: 'Des chaussures marron. Le soir. Mon Dieu.', en: 'Brown shoes. In the evening. My God.', back: ['He\u2019s stark naked. He\u2019s in no position.', 'A cat wi\u2019 opinions on shoes. Only in Paris.'] },
  marcelRain: { who: 'marcel', fr: 'Même la pluie est mieux ici.', en: 'Even the rain is better here.', back: ['It is NOT. You\u2019ve never been to Hebden Bridge.'] },
  marcelPigeon: { who: 'marcel', fr: 'Ce pigeon n\u2019a aucune conversation.', en: 'That pigeon has no conversation.', back: ['Lucky pigeon.', 'That\u2019s what I like about it.'] },
  marcelNever: { who: 'marcel', fr: 'On se connaît\u00a0?', en: 'Have we met?', back: ['You\u2019ve a croissant on your head.'] },
  // ---------- the duel (duel.js). Those marked quick are said in the thick of it, and usually get no answer ----------
  duelAsk: { who: 'marcel', fr: 'Monsieur\u00a0! Je demande réparation\u00a0!', en: 'Sir! I demand satisfaction!', back: ['You\u2019ll get a thick ear.', ['He\u2019s patted me on t\u2019nose.', 'Right. That\u2019s war.']] },
  duelGarde: { who: 'marcel', fr: 'En garde, petit Anglais\u00a0!', en: 'On guard, little Englishman!', back: ['YORKSHIRE. I\u2019ll slap it into you.'] },
  duelParry: { who: 'marcel', fr: 'Prévisible.', en: 'Predictable.', back: ['I\u2019ll predict you in a minute.'] },   // quick
  duelParry2: { who: 'marcel', fr: 'Non.', en: 'No.', back: ['Aye.'] },   // quick
  duelTouche: { who: 'marcel', fr: 'Touché\u00a0!', en: 'Touché!', back: ['Aye, I know you touched me. I were there.'] },   // quick
  duelTouche2: { who: 'marcel', fr: 'Quelle élégance\u00a0! La mienne.', en: 'What elegance! Mine.', back: ['Lucky, that. Lucky and French.'] },   // quick
  duelTouche3: { who: 'marcel', fr: 'Et voilà.', en: 'And there you have it.', back: ['Don\u2019t you \u2018voilà\u2019 me.'] },   // quick
  duelMeant: { who: 'marcel', fr: 'C\u2019était voulu.', en: 'I meant to do that.', back: ['Course you did.'] },   // quick
  duelOw: { who: 'marcel', fr: 'Mais\u00a0! Ça ne se fait pas\u00a0!', en: 'I say! That is simply not done!', back: ['It is in Barnsley.'] },   // quick
  duelOw2: { who: 'marcel', fr: 'Pas le visage\u00a0!', en: 'Not the face!', back: ['It\u2019s mostly face, is that.'] },   // quick
  duelOw3: { who: 'marcel', fr: 'Mes moustaches\u00a0! Barbare\u00a0!', en: 'My whiskers! Barbarian!', back: ['They wanted straightening.'] },   // quick
  duelOw4: { who: 'marcel', fr: 'J\u2019écrirai au maire\u00a0!', en: 'I shall write to the mayor!', back: ['He\u2019ll not write back.'] },   // quick
  duelIdea: { who: 'marcel', fr: 'Un duel, voyez-vous, c\u2019est d\u2019abord une idée…', en: 'A duel, you see, is above all an idea…', back: ['Oh, he\u2019s off.'] },   // quick
  duelPoet: { who: 'marcel', fr: 'Jadis, j\u2019ai dormi sur les genoux d\u2019un poète…', en: 'Long ago, I slept on the lap of a poet…', back: ['I\u2019ve slept on a poet\u2019s dinner.'] },   // quick
  duelWhat: { who: 'marcel', fr: 'Après tout… qu\u2019est-ce qu\u2019une gifle\u00a0?', en: 'After all… what is a slap?', back: ['Come here. I\u2019ll show you.'] },   // quick
  duelShout: { who: 'marcel', fr: 'On ne crie pas sur un philosophe\u00a0!', en: 'One does not shout at a philosopher!', back: ['One just did.'] },   // quick
  duelBeret: { who: 'marcel', fr: 'Mon béret\u00a0! Mon BÉRET\u00a0!', en: 'My beret! My BERET!', back: ['It were doing you no favours.'] },
  duelSword: { who: 'marcel', fr: 'Garçon\u00a0! Mon épée\u00a0!', en: 'Waiter! My sword!', back: ['That\u2019s a loaf. He\u2019s sent for a loaf.'] },
  duelLoaf: { who: 'marcel', fr: 'Ma baguette… Une tradition\u00a0!', en: 'My baguette… A traditional one!', back: ['It\u2019s a sandwich now.'] },
  duelTerrace: { who: 'marcel', fr: 'La terrasse, c\u2019est MOI\u00a0!', en: 'The terrace is ME!', back: ['Get down, you daft ornament.'] },
  duelThrow: { who: 'marcel', fr: 'Prenez ça\u00a0! Au beurre\u00a0!', en: 'Take that! All butter!', back: ['It\u2019s raining breakfast.'] },   // quick
  duelEmpty: { who: 'marcel', fr: 'Il n\u2019y a plus de croissants\u00a0?', en: 'Are there no more croissants?', back: ['Now there\u2019s a tragedy.'] },   // quick
  duelWaiter: { who: 'marcel', fr: 'Garçon\u00a0! La même chose\u00a0!', en: 'Waiter! The same again!', back: ['He\u2019s got a tab. Of course he has.'] },   // quick
  duelTable: { who: 'marcel', fr: 'Pas la table\u00a0! C\u2019est du marbre\u00a0!', en: 'Not the table! It\u2019s marble!', back: ['It\u2019s wobbly, is what it is.'] },   // quick
  duelTable2: { who: 'marcel', fr: 'Arrêtez\u00a0! J\u2019ai le vertige\u00a0!', en: 'Stop! I\u2019m afraid of heights!', back: ['You\u2019re two foot off t\u2019floor.'] },   // quick
  duelNoo: { who: 'marcel', fr: 'Non… non, non, non, NON\u00a0!', en: 'No… no, no, no, NO!', back: ['Timber.'] },   // quick
  duelWin: { who: 'marcel', fr: 'C\u2019était… exactement ce que je voulais faire.', en: 'That was… exactly what I meant to do.', back: ['Aye. Suits you, that hat.'] },
  duelLost: { who: 'marcel', fr: 'Angleterre\u00a0: zéro.', en: 'England: nil.', back: ['I\u2019m not ENGLAND. I\u2019m YORKSHIRE.'] },
  duelWon: P('Yorkshire one, France nil. Put that on a stamp.'),
  duelClose: P('I\u2019m this close, pal. THIS close.'),
  // ---------- Marcel again, somewhere else ----------
  marcelAgain: { who: 'marcel', fr: 'Encore vous\u00a0! …Enfin\u00a0: on se connaît\u00a0?', en: 'You again! …I mean: have we met?', back: ['You\u2019re still wearing it. You\u2019re still wearing t\u2019croissant.'] },
  marcelFashion: { who: 'marcel', fr: 'Ce n\u2019est pas un croissant. C\u2019est la mode.', en: 'It is not a croissant. It is fashion.', back: ['It\u2019s two croissants. One\u2019s gone green.'] },
  marcelThree: { who: 'marcel', fr: 'Trois croissants. C\u2019est une collection.', en: 'Three croissants. It is a collection.', back: ['It\u2019s a bakery, is that. You\u2019ve a bakery on your head.'] },
  marcelGloat: { who: 'marcel', fr: 'Ah\u00a0! Mon vaincu préféré\u00a0!', en: 'Ah! My favourite loser!', back: ['It were best of three. I never said it weren\u2019t.', 'I had summat in me eye. It were your paw.'] },
  revancheAsk: { who: 'marcel', fr: 'J\u2019avais mon béret dans les yeux. Je veux ma revanche\u00a0!', en: 'I had my beret in my eyes. I want a rematch!', back: ['You\u2019ll want a hat box.', 'Right you are. Bring your own croissant.'] },
  revancheMore: { who: 'marcel', fr: 'Encore une leçon\u00a0? La maison offre.', en: 'Another lesson? On the house.', back: ['I\u2019ll put YOU on t\u2019house.'] },
  revancheSpeech: { who: 'marcel', fr: 'J\u2019ai beaucoup réfléchi à notre dernier duel…', en: 'I have thought a great deal about our last duel…', back: ['I haven\u2019t. I had me tea.'] },   // quick
  duelHat: { who: 'marcel', fr: 'Mon chapeau\u00a0! Il était frais\u00a0!', en: 'My hat! It was fresh!', back: ['It were never fresh.'] },
  revancheWin: { who: 'marcel', fr: 'La revanche de la revanche, alors\u00a0?', en: 'A rematch of the rematch, then?', back: ['I\u2019m washing me tail that night.'] },
  duelWonAgain: P('And again. They\u2019ll run out o\u2019 croissants before I run out o\u2019 paw.'),
  quaiMarcel1: { who: 'marcel', fr: 'Ma deuxième terrasse. Vue sur la Seine.', en: 'My second terrace. With a view of the Seine.', back: ['How many\u2019s he GOT?', 'View of a coach park, is that.'] },
  quaiMarcel2: { who: 'marcel', fr: 'Au bord de l\u2019eau, je pense mieux.', en: 'I think better by the water.', back: ['Go and think IN it.'] },
  gareMarcel1: { who: 'marcel', fr: 'Je pars. Vers la gloire.', en: 'I am leaving. For glory.', back: ['It\u2019s t\u2019slow train to Amiens.'] },
  gareMarcel2: { who: 'marcel', fr: 'On ne court pas dans une gare. On arrive en retard, avec grâce.', en: 'One does not run in a station. One is late, with grace.', back: ['He\u2019s missed it, then.'] },
  toitsMarcel1: { who: 'marcel', fr: 'La lune. Les toits. Moi. Quel tableau.', en: 'The moon. The rooftops. Me. What a picture.', back: ['He\u2019s climbed six floors to look at himself.'] },
  toitsMarcel2: { who: 'marcel', fr: 'Ce soir, l\u2019un de nous descend par l\u2019escalier.', en: 'Tonight, one of us goes down by the stairs.', back: ['They\u2019re nice stairs. You\u2019ll like \u2019em.'] },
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
