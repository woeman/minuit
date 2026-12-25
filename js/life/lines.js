// What is said in the street: the café cat, the people going by, and what Pépin makes of the birds and the weather.
// Same shape as js/lines.js, which adds these to its own list. No two people talk at once, so these stay short.
const P = (en) => ({ who: 'pepin', en });

export const STREET_WHO = { marcel: 'Marcel, chat de café', gaz: 'Gaz, from Wakefield' };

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
  marcelTell: { who: 'marcel', fr: 'Miaaaaou\u00a0! Il est là\u00a0! Il est là\u00a0!', en: 'Miaaaow! He\u2019s over here! He\u2019s over here!', back: [
    'Grass. You furry little grass.',
    'He\u2019s shopped me. In French. That\u2019s two crimes.',
  ] },
  marcelAccent: { who: 'marcel', fr: 'Quel accent\u2026', en: 'What an accent\u2026', back: [
    'ME? You\u2019ve never finished a consonant in your life.',
    'I haven\u2019t got an accent. This is what words sound like.',
  ] },
  // ---------- Marcel on his doorstep, before anything has been said to him ----------
  // ---------- he hates him. From his seat, and then not from his seat ----------
  hateSmell: { who: 'marcel', fr: 'Ça sent la pluie. Ça sent le thé. Ça sent… LUI.', en: 'I smell rain. I smell tea. I smell… HIM.', back: ['I had a wash this morning. Three licks.', 'That\u2019s Yorkshire, is that. Breathe in.'] },
  hateEars: { who: 'marcel', fr: 'Regarde-moi ces oreilles. Même tes oreilles sont anglaises.', en: 'Look at those ears. Even your ears are English.', back: [['What\u2019s up wi\u2019 me ears?', 'They\u2019re good ears, these.']] },
  hateFirst: { who: 'marcel', fr: 'TOI. Je te hais depuis ce matin.', en: 'YOU. I have hated you since this morning.', back: [['This morning? I\u2019ve never met you.', 'Any road, it\u2019s mutual.'], 'Join t\u2019queue, pal. It goes round t\u2019block.'] },
  hateLooked: { who: 'marcel', fr: 'Tu m\u2019as REGARDÉ\u00a0?! MOI\u00a0?!', en: 'You LOOKED at me?! At ME?!', back: ['You blinked. I saw you blink.', 'Aye. It were horrible.'] },
  hateAsk: { who: 'marcel', fr: 'Je vais te renvoyer en Angleterre. En MORCEAUX\u00a0!', en: 'I will send you back to England. In PIECES!', back: [['He\u2019s slapped me. On t\u2019nose.', 'Right. RIGHT.'], 'You\u2019d be paying t\u2019postage, would you?'] },
  hateLater: { who: 'marcel', fr: 'Je te retrouverai. Je te retrouverai TOUJOURS.', en: 'I will find you. I will ALWAYS find you.', back: ['You\u2019ve a croissant on your head.'] },
  quaiHate: { who: 'marcel', fr: 'La Seine est froide. Tu vas adorer.', en: 'The Seine is cold. You will love it.', back: ['I\u2019ve paddled at Whitby. That\u2019s a bath, is that.'] },
  gareHate: { who: 'marcel', fr: 'Un aller simple pour Londres. C\u2019est moi qui paie.', en: 'One single to London. I am paying.', back: [['He\u2019s paying?', 'Hang on. Let\u2019s not be hasty.']] },
  // the fight itself
  hateGarde: { who: 'marcel', fr: 'Je vais te faire avaler ton accent\u00a0!', en: 'I will make you swallow your accent!', back: ['You couldn\u2019t PRONOUNCE it, pal.'] },
  hateParry: { who: 'marcel', fr: 'Trop lent, rosbif\u00a0!', en: 'Too slow, roast beef!', back: ['Don\u2019t you \u2019rosbif\u2019 me.'] },   // quick
  hateTouche: { who: 'marcel', fr: 'Ça, c\u2019est pour ma terrasse\u00a0!', en: 'That is for my terrace!', back: ['It\u2019s a PAVEMENT.'] },   // quick
  hateTouche2: { who: 'marcel', fr: 'Et ça, c\u2019est pour la cuisine anglaise\u00a0!', en: 'And that is for English cooking!', back: ['You leave gravy out of it.'] },   // quick
  hateMoved: { who: 'marcel', fr: 'Ne BOUGE pas quand je te hais\u00a0!', en: 'Do not MOVE when I am hating you!', back: ['Hate a bit quicker, then.'] },   // quick
  hateOw: { who: 'marcel', fr: 'Il m\u2019a touché\u00a0! Je suis SALE\u00a0!', en: 'He touched me! I am DIRTY!', back: ['I washed that paw specially.'] },   // quick
  hateOw2: { who: 'marcel', fr: 'Je le dirai à la France ENTIÈRE\u00a0!', en: 'I shall tell ALL of France!', back: ['Tell \u2019em I said now then.'] },   // quick
  hateShout: { who: 'marcel', fr: 'Ne crie pas\u00a0! Moi, je crie\u00a0!', en: 'Do not shout! I do the shouting!', back: ['You\u2019re not very good at it.'] },   // quick
  rantTea: { who: 'marcel', fr: 'Ton thé\u00a0! Du thé avec du LAIT\u00a0! Sauvage\u00a0!', en: 'Your tea! Tea with MILK! Savage!', back: ['Say that again about tea.'] },   // quick
  rantBread: { who: 'marcel', fr: 'Votre pain est CARRÉ\u00a0! Pourquoi est-il CARRÉ\u00a0?!', en: 'Your bread is SQUARE! Why is it SQUARE?!', back: ['So it fits in t\u2019toaster!'] },   // quick
  rantWar: { who: 'marcel', fr: 'Cent ans\u00a0! On s\u2019est battus CENT ANS\u00a0! Et tu REVIENS\u00a0?!', en: 'A hundred years! We fought for A HUNDRED YEARS! And you come BACK?!', back: ['I\u2019m trying to LEAVE!'] },   // quick
  hateLast: { who: 'marcel', fr: 'J\u2019ai un croissant sur la tête… et je te hais ENCORE PLUS.', en: 'I have a croissant on my head… and I hate you EVEN MORE.', back: ['It\u2019s breakfast, is that. You\u2019re wearing breakfast.'] },
  // the war (war.js). The English cats came over on the same lorry and have been looking for a chip shop since
  warCall: { who: 'marcel', fr: 'Ça suffit. À MOI, LA FRANCE\u00a0!', en: 'That is enough. TO ME, FRANCE!', back: [['He\u2019s fetched his mates.', 'He\u2019s got FLAGS.']] },
  warLate: { who: 'gaz', en: 'Sorry we\u2019re late, lad. There were a queue.' },   // quick
  warCry: { who: 'gaz', en: 'For England! And a sit-down after!' },   // quick
  warCry2: { who: 'gaz', en: 'Excuse me! Pardon! Coming through!' },   // quick
  warCry3: { who: 'gaz', en: 'That\u2019s for t\u2019exchange rate!' },   // quick
  warFr1: { who: 'marcel', fr: 'Pas la moustache\u00a0! Tout sauf la moustache\u00a0!', en: 'Not the whiskers! Anything but the whiskers!', back: ['He\u2019ll grow more.'] },   // quick
  warFr2: { who: 'marcel', fr: 'Debout\u00a0! La France ne tombe pas\u00a0! Elle se REPOSE\u00a0!', en: 'Get up! France does not fall! It RESTS!', back: ['It\u2019s having a right good rest.'] },   // quick
  warFr3: { who: 'marcel', fr: 'Lâches\u00a0! Revenez\u00a0! Il n\u2019est même pas GRAND\u00a0!', en: 'Cowards! Come back! He is not even BIG!', back: ['It\u2019s all fur, this. And spite.'] },   // quick
  warRun: { who: 'marcel', fr: 'Une TRÊVE\u00a0?! Qui a sorti la serviette\u00a0?!', en: 'A TRUCE?! Who got the napkin out?!', back: ['Your lot. It\u2019s got jam on it.'] },
  // ---------- the duel (duel.js). Those marked quick are said in the thick of it, and usually get no answer ----------
  duelParry2: { who: 'marcel', fr: 'Non.', en: 'No.', back: ['Aye.'] },   // quick
  duelOw: { who: 'marcel', fr: 'Mais\u00a0! Ça ne se fait pas\u00a0!', en: 'I say! That is simply not done!', back: ['It is in Barnsley.'] },   // quick
  duelOw2: { who: 'marcel', fr: 'Pas le visage\u00a0!', en: 'Not the face!', back: ['It\u2019s mostly face, is that.'] },   // quick
  duelOw3: { who: 'marcel', fr: 'Mes moustaches\u00a0! Barbare\u00a0!', en: 'My whiskers! Barbarian!', back: ['They wanted straightening.'] },   // quick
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
  duelLost: { who: 'marcel', fr: 'Angleterre\u00a0: zéro.', en: 'England: nil.', back: ['I\u2019m not ENGLAND. I\u2019m YORKSHIRE.'] },
  duelWon: P('Yorkshire one, France nil. Put that on a stamp.'),
  duelClose: P('I\u2019m this close, pal. THIS close.'),
  // ---------- Marcel again, somewhere else ----------
  marcelAgain: { who: 'marcel', fr: 'Encore TOI\u00a0! Je rêve de toi. Des CAUCHEMARS\u00a0!', en: 'YOU again! I dream about you. NIGHTMARES!', back: ['You\u2019re still wearing it. You\u2019re still wearing t\u2019croissant.'] },
  marcelFashion: { who: 'marcel', fr: 'TOI. Ce n\u2019est pas un croissant. C\u2019est la mode.', en: 'YOU. It is not a croissant. It is fashion.', back: ['It\u2019s two croissants. One\u2019s gone green.'] },
  marcelThree: { who: 'marcel', fr: 'TOI\u00a0! Trois croissants\u00a0! Tu vas PAYER les trois\u00a0!', en: 'YOU! Three croissants! You will PAY for all three!', back: ['It\u2019s a bakery, is that. You\u2019ve a bakery on your head.'] },
  marcelGloat: { who: 'marcel', fr: 'Le vaincu\u00a0! Tu oses revenir CHEZ MOI\u00a0?', en: 'The loser! You dare come back to MY place?', back: ['It were best of three. I never said it weren\u2019t.', 'I had summat in me eye. It were your paw.'] },
  revancheAsk: { who: 'marcel', fr: 'J\u2019avais mon béret dans les yeux. Cette fois, je t\u2019ÉCRASE\u00a0!', en: 'I had my beret in my eyes. This time I CRUSH you!', back: ['You\u2019ll want a hat box.', 'Right you are. Bring your own croissant.'] },
  revancheMore: { who: 'marcel', fr: 'Je t\u2019ai battu. Ça ne m\u2019a pas suffi\u00a0!', en: 'I beat you. It was not ENOUGH for me!', back: ['I\u2019ll put YOU on t\u2019house.'] },
  duelHat: { who: 'marcel', fr: 'Mon chapeau\u00a0! Il était frais\u00a0!', en: 'My hat! It was fresh!', back: ['It were never fresh.'] },
  duelWonAgain: P('And again. They\u2019ll run out o\u2019 croissants before I run out o\u2019 paw.'),
  quaiMarcel1: { who: 'marcel', fr: 'Ma deuxième terrasse. Vue sur la Seine.', en: 'My second terrace. With a view of the Seine.', back: ['How many\u2019s he GOT?', 'View of a coach park, is that.'] },
  gareMarcel1: { who: 'marcel', fr: 'Je pars. Vers la gloire.', en: 'I am leaving. For glory.', back: ['It\u2019s t\u2019slow train to Amiens.'] },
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
