// The words in the record of his escapes. Pépin's own, except the plain ones that say what to do. None of these are spoken aloud.
export const PLACES = { home: 'The flat', lobby: 'The hall', street: 'The street', bus: 'The bus', office: 'Théo’s office', metro: 'The Métro', boulangerie: 'The bakery', gare: 'Gare du Nord', quai: 'The river', toits: 'The rooftops' };

export const BILL = { glass: 'One glass', tower: 'Eiffel Tower, small', cockerel: 'Cockerel, china', perfume: 'Toilet water', wine: 'Wine, old', maquette: 'Three weeks’ work', sofa: 'Settee, ventilated', armchair: 'Armchair, ditto', camembert: 'Camembert', box: 'Box, sat in', boule: 'Bowl', boule2: 'Other bowl', bench: 'Bench, signed', comte: 'Neighbour’s cheese', disguise: 'Box, worn', laces: 'Laces, knotted', coffee: 'Coffee, lying down', reblochon: 'Cheese off a stranger', bell: 'Bell, wrongful ringing', moquette: 'Bus seat, back of' };

export const RECORD = {
  map: (n, km) => n ? `${n === 1 ? 'One road' : n + ' roads'} out of France. Nearest I’ve got to Skipton is ${km} kilometres. In a straight line. Which they don’t do.` : 'Forty-six goes before anybody wrote owt down. This is where we start counting.',
  untried: 'Not tried this one. How bad can it be?',
  tried: ['That were a good plan. It were t’execution.', 'It’d have worked in Bradford.', 'I’d do it again. I’ll have to.', 'He turned up. He always turns up.', 'So close. Well. Not close.'],
  finds: (n, of) => n === of ? 'That’s a whole county, is that. It just wants putting back together.' : n ? 'Somebody’s been leaving these about. I’m not asking questions.' : 'There’s bits of home in this city. I can smell ’em.',
  medals: (n, of) => n === of ? 'That’s t’lot. Can I go home now?' : n ? 'Medals. For failing. Very French.' : 'Nowt yet. Suits me.',
  judged: 'Tap one to hear it again.',
  names: 'I’ve a name. It’s none o’ these.',
  bill: 'He can put it on t’slate.', noBill: 'Not a scratch. Give me a minute.',
  by: 'Hands I have known.', noBy: 'Nobody’s laid a finger on me. Yet.',
};
