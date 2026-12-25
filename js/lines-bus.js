// The words for the ride on the 38: what the passengers say, and what Pépin mutters from under the seats.
// lines.js folds these in with the rest. What he says about each crime is in mischief-lines.js.
const P = (en) => ({ who: 'pepin', en });

export const BUS_LINES = {
  ridePlan: P('Right. If I\u2019m stuck wi\u2019 him, he\u2019s not enjoying it.'),
  rideList: P('Laces. Coffee. That cheese. That little red button. So much to do.'),
  rideHint: P('His laces are just there. Dangling. It\u2019d be rude not to.'),
  rideKip: P('I\u2019ve seen enough o\u2019 France. Wake me at t\u2019station.'),
  rideAgain: P('Same bus. Same seat. Same shoes.'),
  // ---------- Lucas, who sees everything and is believed by nobody ----------
  spot1: { who: 'child', fr: 'Maman\u00a0! Il est là, le chat du monsieur\u00a0!', en: 'Mum! The man\u2019s cat is right there!', back: ['Shurrup, Lucas.', 'Four year old and he\u2019s fluent. Tragic.'] },
  spot2: { who: 'child', fr: 'Maman\u00a0! Il a bougé, le chat\u00a0!', en: 'Mum! The cat moved!', back: ['Nobody likes a grass, Lucas.', 'I\u2019ve not moved. You\u2019ve moved. It\u2019s a bus.'] },
  spot3: { who: 'child', fr: 'Il fait une bêtise, le chat\u00a0!', en: 'The cat\u2019s being naughty!', back: ['\u2018Bêtise.\u2019 It\u2019s not a bêtise. It\u2019s a campaign.', 'He\u2019ll go far, that lad. I wish he\u2019d start now.'] },
  // ---------- his mother looks, and sees nothing ----------
  mum1: { who: 'mother', fr: 'Mais non, mon trésor. Il n\u2019y a pas de chat.', en: 'Don\u2019t be silly, treasure. There\u2019s no cat.', back: [
    '\u2018Treasure.\u2019 T\u2019lad gets \u2018treasure\u2019. I get \u2018flea\u2019.',
    'There\u2019s no cat. You heard your mother.',
  ] },
  mum2: { who: 'mother', fr: 'Oui, oui. Et il conduit le bus, aussi\u00a0?', en: 'Yes, yes. And is he driving the bus, too?', back: [
    'If I were driving, love, we\u2019d be in Leeds.',
    'Sarcasm. In French. It\u2019s like being hit wi\u2019 a cushion.',
  ] },
  mum3: { who: 'mother', fr: 'Lucas, ça suffit, avec ce chat.', en: 'Lucas, that\u2019s enough about that cat.', back: ['Hear, hear.', '\u2018Ça suffit.\u2019 That\u2019s enough. First sense I\u2019ve heard all day.'] },
  seine: { who: 'mother', fr: 'Regarde plutôt la Seine, mon trésor.', en: 'Look at the Seine instead, treasure.', back: [
    'Hang on. River? There\u2019s no river on t\u2019way to t\u2019station.',
    ['\u2018La Seine.\u2019 It\u2019s a she, t\u2019river. So\u2019s t\u2019table. I give up.', 'Hang on. What river?'],
  ] },
  // ---------- being found ----------
  caughtM: { who: 'mother', fr: 'Oh\u00a0! Lucas avait raison\u00a0!', en: 'Oh! Lucas was right!', back: ['Grassed up. By a four year old.', '\u2018Raison.\u2019 He weren\u2019t a raisin, he were a snitch.'] },
  caughtE: { who: 'student', fr: 'Euh\u2026 il y a un chat dans le bus, là.', en: 'Uh\u2026 there\u2019s a cat on the bus.', back: ['\u2018Euh.\u2019 Hours o\u2019 study, and that\u2019s what he opens with.', 'There\u2019s a cat on t\u2019bus. There\u2019s a genius on it and all.'] },
  // ---------- crimes, and who gets the blame ----------
  tickle: { who: 'owner', fr: 'Hm\u00a0? Ça chatouille\u2026', en: 'Hm? That tickles\u2026', back: ['\u2018Chatouille.\u2019 There\u2019s a cat in that word. There\u2019s a cat in your shoes and all.', 'Don\u2019t look down. Don\u2019t look down. Don\u2019t look down.'] },
  coffee: { who: 'owner', fr: 'Mon café\u00a0! Oh non, non, non\u2026', en: 'My coffee! Oh no, no, no\u2026', back: ['Four euros, that. For a thimbleful.', 'Three \u2018no\u2019s. Same word as ours. They only borrow t\u2019good ones.'] },
  smell1: { who: 'student', fr: 'Ça sent le fromage, non\u00a0?', en: 'Does it smell of cheese in here?', back: ['It does now.', '\u2018Fromage.\u2019 Keep going, lad. Follow it to t\u2019wrong fella.'] },
  smell2: { who: 'mother', fr: 'C\u2019est vous, monsieur\u00a0?', en: 'Is that you, sir?', back: ['Ask him again, love. Louder.', 'She\u2019s got him bang to rights.'] },
  smell3: { who: 'owner', fr: 'Moi\u00a0?\u00a0! Mais\u2026 mais non\u00a0!', en: 'Me?! But\u2026 of course not!', back: ['Best day o\u2019 me life.', 'Aye. It\u2019s him. He\u2019s known for it.'] },
  back: { who: 'owner', fr: 'Aïe\u00a0! C\u2019est quoi, ce siège\u00a0?', en: 'Ow! What\u2019s wrong with this seat?', back: ['It\u2019s got a cat in it, pal.', '\u2018Siège.\u2019 Aye, it is a siege. And I\u2019m winning.'] },
  bell1: { who: 'voice', fr: 'Arrêt demandé.', en: 'Stop requested.', back: ['One little button, and a grown woman talks. I\u2019m having another go.'] },
  bell2: { who: 'driver', fr: 'Oui, oui, j\u2019ai compris\u00a0!', en: 'Yes, yes, I heard you!', back: ['\u2018Compris.\u2019 He hasn\u2019t. Again.'] },
  bell3: { who: 'driver', fr: 'Monsieur au béret\u00a0! On ne joue pas avec le bouton\u00a0!', en: 'You in the beret! Stop playing with the button!', back: ['Monsieur au béret. That\u2019s him told.', 'On a bus. In front o\u2019 folk. Oh, that\u2019s lovely.'] },
  bell4: { who: 'owner', fr: 'Quoi\u00a0? Mais c\u2019est pas moi\u00a0!', en: 'What? But it wasn\u2019t me!', back: ['He says it weren\u2019t him. That\u2019s what they all say.', '\u2018C\u2019est pas moi.\u2019 And for once he\u2019s right.'] },
  // ---------- on the way ----------
  oups: { who: 'owner', fr: 'Oups\u00a0! Mon téléphone\u2026', en: 'Oops! My phone\u2026', back: ['Oh, heck. He\u2019s coming down. Statue. I\u2019m a statue.'] },
  phew: P('\u2026He looked right at me. He looked right at me and saw a shadow. That\u2019s black fur, is that. Never goes out o\u2019 style.'),
  brake: P('Red light. Hang on to summat.'),
  soon: { who: 'voice', fr: 'Quai des Lumières, dans une minute.', en: 'Quai des Lumières in one minute.', back: ['One minute. I can do a lot in a minute.', '\u2018Une minute.\u2019 Same word. Get your own.'] },
  // ---------- getting off ----------
  trip1: { who: 'owner', fr: 'Pardon, par\u2014 aaah\u00a0!', en: 'Excuse me, excu\u2014 aaah!', back: ['Oh, that\u2019s better than telly.', 'Down he goes.'] },
  trip2: { who: 'owner', fr: 'Mes lacets\u00a0?\u00a0! Mais qui\u2026\u00a0?', en: 'My laces?! But who\u2026?', back: ['\u2018Qui.\u2019 Who. Who indeed, pal. Who indeed.', 'Timber.'] },
  rideAll: P('Five out o\u2019 five. I\u2019ve had worse holidays.'),
  rideSome: P('He got off lightly, did he.'),
};
