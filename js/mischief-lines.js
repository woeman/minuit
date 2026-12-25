// What Pépin says about his crimes, and what people say when they notice. lines.js folds these in with the rest.
const P = (en) => ({ who: 'pepin', en });

export const MISCHIEF_LINES = {
  // ---------- knocking things off ----------
  'm:glass': P('Whoops. \u2018Verre\u2019, that were. Now it\u2019s bits.'),
  'm:tower': P('There. Eiffel over.'),
  'm:cockerel': P('Cock-a-doodle-don\u2019t.'),
  'm:perfume': P('\u2018Eau de toilette.\u2019 Toilet water. They put it on their necks.'),
  'm:wine': P('\u2018Millésime.\u2019 Means it\u2019s old. It\u2019s older than that now, it\u2019s finished.'),
  'm:maquette': P('Three weeks, that took him. \u2018Architecture.\u2019 Not any more.'),
  'm:boule': P('\u2018Pétanque.\u2019 It\u2019s bowls, for folk who can\u2019t be bothered to mow.'),
  'm:boule2': P('Off you roll. Go and be French over there.'),
  // ---------- scratching ----------
  'm:sofa': P('\u2018Canapé.\u2019 It\u2019s a settee. It\u2019s an old settee, now.'),
  'm:sofa2': P('He paid extra for that leather. I\u2019ve put me name on it.'),
  'm:armchair': P('\u2018Fauteuil.\u2019 I\u2019ve improved it. It\u2019s got ventilation.'),
  'm:armchair2': P('That\u2019s stuffing, is that. French stuffing. Not a sage leaf in it.'),
  'm:bench': P('Genuine leather, that. Well. It were.'),
  'm:bench2': P('If she asks, it were t\u2019postman.'),
  // ---------- cheese ----------
  'm:nick': P('\u2018Camembert.\u2019 It stinks. I\u2019m having it.'),
  'm:nick2': P('Somebody\u2019s left their shopping. Somebody\u2019s a fool.'),
  'm:scoff': P('\u2026It\u2019s not Wensleydale. It\u2019s\u2026 it\u2019s all right. Nobody heard that.'),
  'm:scoff2': P('Disgusting. Absolutely disgusting. Is there any more?'),
  whiff: { who: 'concierge', fr: 'Mais\u2026 ça sent le fromage, ici\u00a0!', en: 'But\u2026 it smells of cheese in here!', back: [
    'That\u2019s t\u2019cheese, love. That\u2019s not me. For once.',
    '\u2018Fromage.\u2019 Say it quieter. I\u2019m smuggling.',
  ] },
  // ---------- boxes ----------
  'm:box': P('\u2018Carton.\u2019 It\u2019s a box. First decent room in t\u2019whole flat.'),
  'm:disguise': P('Nobody looks twice at a box. Stand still, say nowt. Like a proper Yorkshireman.'),
  carton: { who: 'concierge', fr: 'Tiens\u2026 il était là, ce carton\u00a0?', en: 'Hang on\u2026 was that box there before?', back: [
    'I\u2019m a box, love. Boxes don\u2019t answer.',
    '\u2018Carton.\u2019 Even their boxes talk down their nose.',
  ] },
  // ---------- on the 38 (levels/bus-ride.js) ----------
  'm:laces': P('Left to right, right to left, granny knot. Me grandad were in t\u2019navy.'),
  'm:coffee': P('\u2018Café allongé.\u2019 It means \u2018lying down\u2019. It is now.'),
  'm:reblochon': P('\u2018Reblochon.\u2019 It\u2019s not a cheese, it\u2019s a chest complaint.'),
  'm:bell': P('Three rings. That\u2019s all it took to turn a whole bus on him.'),
  'm:moquette': P('\u2018Moquette.\u2019 Come here, moquette. I\u2019ve summat for you.'),
  'm:moquette2': P('That\u2019s t\u2019back of his seat done. T\u2019back of his jacket\u2019s a bonus.'),
  // ---------- being noticed ----------
  bruit: { who: 'concierge', fr: 'C\u2019est quoi, ce bruit\u00a0?', en: 'What was that noise?', back: [
    '\u2018Bruit.\u2019 It\u2019s \u2018noise\u2019. Yours is worse.',
    'That were gravity. They\u2019ve got it here and all.',
  ] },
  // the last scene, if there is anything to come home to
  damage: { who: 'owner', fr: 'Oh, tu as refait la déco, mon petit monstre\u00a0!', en: 'Oh, you\u2019ve redecorated, my little monster!', called: 'monster', back: [
    ['Monster. First thing he\u2019s got right.'],
    ['\u2018Déco.\u2019 He\u2019s not even cross. What do I have to break?'],
  ] },
};

// With a gob full of cheese, he still has opinions.
export const MUFFLED = [
  '\u2018Fwomage.\u2019 Mmf. Daft word.',
  'Mmf mmf \u2018bonjour\u2019 mmf. Never.',
  'Can\u2019t moan. Mmf. Mouf\u2019s full o\u2019 France.',
  'Mmf. Tell nobody.',
];

// Every bit of mischief there is, and what it will cost Théo and the neighbours, in euros.
export const CRIMES = {
  glass: 4, tower: 12, cockerel: 65, perfume: 88, wine: 34, maquette: 450, sofa: 1200, armchair: 380, camembert: 6, box: 0,
  boule: 0, boule2: 0, bench: 210, comte: 9, disguise: 0,
  laces: 3, coffee: 4, reblochon: 14, bell: 60, moquette: 240,
};
