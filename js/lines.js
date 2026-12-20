// Every spoken line in the game. Humans speak French; Pépin's thoughts are French too.
// en is the English subtitle (on by default, can be switched off).
export const WHO = {
  pepin: 'Pépin', owner: 'Théo', concierge: 'Mme Lefèvre', resident: 'M. Garnier', postman: 'Le facteur',
  commuter: 'Une passante', child: 'Lucas', mother: 'Sa maman', driver: 'Le chauffeur', colleague: 'Inès', voice: 'Annonce',
};

export const LINES = {
  // Home, morning
  leave1: { who: 'owner', fr: 'Bon, Pépin. Je file au boulot.', en: 'Right, Pépin. I\u2019m off to work.' },
  leave2: { who: 'owner', fr: 'Tu gardes l\u2019appart, d\u2019accord\u00a0? Pas de bêtises.', en: 'You look after the flat, okay? No mischief.' },
  leave3: { who: 'owner', fr: 'À ce soir, mon pote.', en: 'See you tonight, buddy.' },
  think1: { who: 'pepin', fr: 'Ce soir\u00a0? C\u2019est dans une éternité.', en: 'Tonight? That\u2019s an eternity away.' },
  think2: { who: 'pepin', fr: 'Il a juste tiré la porte. Elle n\u2019est pas fermée à clé…', en: 'He only pulled the door to. It isn\u2019t locked…' },
  tooHigh: { who: 'pepin', fr: 'La poignée est trop haute. Le banc, puis la console\u00a0?', en: 'The handle\u2019s too high. The bench, then the side table?' },
  handle: { who: 'pepin', fr: 'Allez… hop\u00a0!', en: 'Come on… hup!' },
  doorOpen: { who: 'pepin', fr: 'Ouverte. Je viens te chercher.', en: 'Open. I\u2019m coming to find you.' },
  glass: { who: 'pepin', fr: 'Oups. Il était au bord, ce verre.', en: 'Oops. That glass was right on the edge.' },
  bowl: { who: 'pepin', fr: 'Croquettes du matin. Correct.', en: 'Morning kibble. Acceptable.' },
  window: { who: 'pepin', fr: 'Des pigeons. Mes ennemis jurés.', en: 'Pigeons. My sworn enemies.' },
  bed: { who: 'pepin', fr: 'Encore tiède. Ça sent lui.', en: 'Still warm. It smells of him.' },
  scratch: { who: 'pepin', fr: 'Le canapé. Mon canapé.', en: 'The sofa. My sofa.' },
  record: { who: 'pepin', fr: 'Il écoute ça tous les soirs.', en: 'He plays this every evening.' },
  mirror: { who: 'pepin', fr: 'Pas mal, le chat dans le miroir.', en: 'Not bad, that cat in the mirror.' },
  sun: { who: 'pepin', fr: 'Un rayon de soleil. Juste cinq minutes…', en: 'A sunbeam. Just five minutes…' },
  // The building's hall
  hall1: { who: 'pepin', fr: 'La loge. Madame Lefèvre voit tout.', en: 'The lodge. Madame Lefèvre sees everything.' },
  hall2: { who: 'pepin', fr: 'Quelqu\u2019un va bien finir par ouvrir la grande porte.', en: 'Someone\u2019s bound to open the big door.' },
  read: { who: 'concierge', fr: 'Encore des prospectus…', en: 'More junk mail…' },
  huh: { who: 'concierge', fr: 'Hein\u00a0? Il y a quelqu\u2019un\u00a0?', en: 'Huh? Is someone there?' },
  bye: { who: 'resident', fr: 'Bonne journée, madame Lefèvre\u00a0!', en: 'Have a good day, Madame Lefèvre!' },
  byeBack: { who: 'concierge', fr: 'Bonne journée, monsieur Garnier.', en: 'Have a good day, Monsieur Garnier.' },
  post: { who: 'postman', fr: 'Bonjour\u00a0! Le courrier\u00a0!', en: 'Morning! Post!' },
  postBye: { who: 'postman', fr: 'À demain\u00a0!', en: 'See you tomorrow!' },
  closing: { who: 'pepin', fr: 'Elle se referme… vite\u00a0!', en: 'It\u2019s closing… quick!' },
  caughtC: { who: 'concierge', fr: 'Toi\u00a0! Tu es le chat du quatrième\u00a0!', en: 'You! You\u2019re the cat from the fourth floor!' },
  caughtR: { who: 'resident', fr: 'Tiens\u00a0! D\u2019où tu sors, toi\u00a0?', en: 'Well! Where did you come from?' },
  caughtP: { who: 'postman', fr: 'Oh là\u00a0! Un passager clandestin\u00a0!', en: 'Whoa! A stowaway!' },
  caughtS: { who: 'commuter', fr: 'Oh\u00a0! Il a un collier, ce chat.', en: 'Oh! This cat\u2019s got a collar.' },
  caughtD: { who: 'driver', fr: 'Pas d\u2019animaux sans panier, mon vieux.', en: 'No animals without a carrier, mate.' },
  backHome: { who: 'concierge', fr: 'Allez, hop\u00a0! Remonte chez toi.', en: 'Off you go! Back upstairs.' },
  // The street and the bus
  street1: { who: 'pepin', fr: 'Le 38. Il prend toujours le 38.', en: 'The 38. He always takes the 38.' },
  late: { who: 'commuter', fr: 'Il est encore en retard, ce bus…', en: 'This bus is late again…' },
  busHere: { who: 'pepin', fr: 'Le voilà. La porte du milieu…', en: 'Here it is. The middle door…' },
  doors: { who: 'driver', fr: 'Attention à la fermeture des portes.', en: 'Mind the closing doors.' },
  aboard: { who: 'pepin', fr: 'Sous le siège. Personne ne regarde sous les sièges.', en: 'Under the seat. Nobody looks under the seats.' },
  kid1: { who: 'child', fr: 'Maman\u00a0! Il y a un chat sous le siège\u00a0!', en: 'Mum! There\u2019s a cat under the seat!' },
  kid2: { who: 'mother', fr: 'Mais non, mon chéri. Regarde plutôt la Seine.', en: 'Don\u2019t be silly, darling. Look at the river.' },
  stop: { who: 'voice', fr: 'Prochain arrêt\u00a0: Quai des Lumières.', en: 'Next stop: Quai des Lumières.' },
  smell: { who: 'pepin', fr: 'Je le sens. Il est tout près.', en: 'I can smell him. He\u2019s close.' },
  // The office
  office1: { who: 'pepin', fr: 'Là\u00a0! Derrière la vitre\u00a0!', en: 'There! Behind the glass!' },
  tap: { who: 'pepin', fr: 'Toc toc.', en: 'Knock knock.' },
  what: { who: 'owner', fr: 'Quoi, mec\u00a0? Mais qu\u2019est-ce que tu fous là\u00a0?\u00a0!', en: 'What, dude? What the hell are you doing here?!' },
  ines: { who: 'colleague', fr: 'C\u2019est ton chat\u00a0?\u00a0! Il est venu tout seul\u00a0?', en: 'Is that your cat?! Did he come on his own?' },
  home: { who: 'owner', fr: 'Bon… Allez. On rentre à la maison.', en: 'Right… Come on. We\u2019re going home.' },
  end: { who: 'pepin', fr: 'Mission accomplie.', en: 'Mission accomplished.' },
};

export const UI = {
  objHome: ['Trouver un moyen de sortir', 'Find a way out'],
  objDoor: ['Ouvrir la porte d\u2019entrée', 'Open the front door'],
  objHall: ['Sortir de l\u2019immeuble sans être vu', 'Get out of the building unseen'],
  objStreet: ['Monter dans le bus 38 sans être vu', 'Board the number 38 bus unseen'],
  objBus: ['Rester caché', 'Stay hidden'],
  objOffice: ['Attirer l\u2019attention de Théo', 'Get Théo\u2019s attention'],
};
