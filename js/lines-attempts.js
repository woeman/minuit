// The words for the later escape attempts: the Métro, the bread van and the Gare du Nord.
// Written the same way as js/lines.js, which joins these to its own.
const P = (en) => ({ who: 'pepin', en });

export const WHO = {
  agent: 'L’agente', busker: 'L’accordéoniste', baker: 'Le boulanger', seller: 'La boulangère', porter: 'Le bagagiste', student: 'Un étudiant',
};

export const LINES = {
  // ---------- the Métro ----------
  metro1: P('T’Métro. It’s a railway that’s ashamed of itself.'),
  metro2: P('‘Direction Gare du Nord.’ Nord. That’s north. North’s where I live.'),
  metro3: P('Under t’gates, along t’platform, on t’train. And no talking.'),
  metroGate: { who: 'agent', fr: 'On valide son ticket, messieurs-dames\u00a0! Merci\u00a0!', en: 'Tickets at the gates, ladies and gentlemen! Thank you!', back: [
    '‘Valide.’ I’m not validating owt. I’m a cat.',
    '‘Messieurs-dames.’ Neither. Crack on.',
    'Two euro fifty, to be shouted at in a tunnel.',
  ] },
  metroBusk: { who: 'busker', fr: 'Et maintenant, une petite valse, rien que pour vous\u00a0!', en: 'And now, a little waltz, just for you!', back: [
    'An accordion. It’s a piano having an asthma attack.',
    '‘Rien que pour vous.’ Just for me. What have I done?',
    'Give me a brass band. In t’rain. Wi’ half of ’em poorly.',
  ] },
  metroBusk2: { who: 'busker', fr: 'Merci, messieurs-dames\u00a0! Une petite pièce\u00a0?', en: 'Thank you, ladies and gentlemen! Any spare change?', back: [
    'I’d pay him to stop. I’ve no pockets, that’s all.',
    '‘Pièce.’ A coin. Also a room. Also a play. Buy another word, love.',
  ] },
  metroNext: { who: 'voice', fr: 'Direction Gare du Nord. Prochain train dans une minute.', en: 'Towards Gare du Nord. Next train in one minute.', back: [
    'Even t’wall’s speaking it now.',
    '‘Une minute.’ Meenoot. That’s not how long a minute is.',
    ['‘Prochain.’', 'It means ‘next’. Sounds like somebody treading on a pheasant.'],
  ] },
  metroStep: { who: 'voice', fr: 'Attention à la marche en descendant du train.', en: 'Mind the gap when leaving the train.', back: [
    '‘Mind t’gap.’ Three words. It’s on a mug.',
    'That’s twelve syllables for a hole.',
  ] },
  metroPhone: { who: 'commuter', fr: 'Allô\u00a0? Allô\u00a0? Je suis dans le métro, je te capte pas\u00a0!', en: 'Hello? Hello? I’m in the Métro, you’re breaking up!', back: [
    'Lucky them.',
    '‘Allô.’ They’ve taken t’H off and put a hat on t’O. Nobody asked.',
  ] },
  metroIn: P('I’m on. I’m actually on. Ta-ra, Paris. Ta-ra, snails.'),
  metroShoes: P('…No. No, no, no. Not them shoes.'),
  metroT1: { who: 'owner', fr: 'Pépin\u00a0?! Tu es venu me chercher au métro\u00a0! Oh, mon petit bouchon\u00a0!', en: 'Pépin?! You came to meet me off the Métro! Oh, my little poppet!', called: 'cork', back: [
    ['Forty trains an hour. FORTY. And he’s on this one.', '‘Bouchon.’ Cork. It’s also a traffic jam. I’ve been called a traffic jam.'],
    ['I’ve not come to meet you! I’ve come to never see you again!', '‘Bouchon.’ He’s called me a cork.'],
  ] },
  metroT2: { who: 'owner', fr: 'Allez, on descend, mon petit escargot. C’est notre station\u00a0!', en: 'Come on, off we get, my little snail. This is our stop!', called: 'snail', back: [
    ['Snail. They eat them. He knows they eat them.', 'It’s not ‘our’ stop. There’s no ‘our’.'],
    ['‘Escargot.’ I’m t’fastest thing on this platform and he’s called me a snail.', 'Get your hand off me belly.'],
  ] },
  metroNorth: P('That’s it going. That’s north, is that. That’s north, leaving wi’out me.'),
  backMetro: { who: 'owner', fr: 'Hop là, mon petit poussin\u00a0! C’est pas un jouet, le métro\u00a0!', en: 'Upsy-daisy, my little chick! The Métro’s not a toy!', called: 'chick', back: [
    ['‘Hop là.’ I’m not a parcel.', 'Everybody’s looking. An accordionist is looking.'],
    ['Chick. I’ve eaten chicks.', '‘Hop là.’ That’s not even words. That’s hiccups.'],
    ['How does he keep FINDING me?', 'I’m going to have this collar looked at.'],
  ] },
  caughtA: { who: 'agent', fr: 'Hé, toi\u00a0! Tu as ton ticket\u00a0?', en: 'Hey, you! Got a ticket?', back: ['Ticket? I’ve no thumbs and no trousers. Where would I put a ticket?', '‘Toi.’ She’s known me four seconds and she’s using ‘toi’.', 'Done for fare-dodging. Me mother’d weep.'] },
  codaMetro: { who: 'owner', fr: 'Ça t’a plu, hein, le métro\u00a0? On y retourne dimanche\u00a0!', en: 'You liked the Métro, didn’t you? We’ll go again on Sunday!', back: [
    ['Sunday. He’s making it a thing.', '…Tomorrow. And not by train.'],
    ['‘Dimanche.’ That’s Sunday. Sounds like summat you’d catch.', '…Tomorrow.'],
  ] },

  // ---------- the bread van ----------
  bread1: P('That bakery. There’s a van out t’back, and it says ‘Calais’ on it.'),
  bread2: P('You can see England from Calais. On a clear day. So, once.'),
  bread3: P('In wi’ t’customers, through t’back, into t’bread basket. And I’ll be loaves.'),
  shopHi: { who: 'seller', fr: 'Bonjour\u00a0! Et avec ceci\u00a0?', en: 'Hello! Anything else with that?', back: [
    'They’ve not bought owt yet and she’s asking what else.',
    '‘Avec ceci.’ That’s ‘with this’. With what? There’s nowt there.',
    'In Skipton it’s ‘Now, love’. Two words. Bun. Done.',
  ] },
  shopA: { who: 'commuter', fr: 'Une tradition bien cuite, s’il vous plaît.', en: 'A traditional baguette, well done, please.', back: [
    'It’s bread. She’s ordering it like a steak.',
    ['‘Une tradition.’', 'You can’t buy a tradition. You can’t. Not for one euro thirty.'],
  ] },
  shopB: { who: 'resident', fr: 'Deux croissants, et une religieuse pour ma femme.', en: 'Two croissants, and a cream nun for my wife.', back: [
    '‘Religieuse.’ That’s a nun. He’s buying his wife a nun.',
    'Two crossonts. Say t’T. It’s RIGHT THERE.',
  ] },
  shopBye: { who: 'seller', fr: 'Merci, bonne journée, au revoir, à bientôt\u00a0!', en: 'Thank you, have a good day, goodbye, see you soon!', back: [
    'That’s four goodbyes. He’s only bought a stick.',
    'Just say ‘ta’. It’s been invented. It’s free.',
  ] },
  bakerSing: { who: 'baker', fr: 'Allez, ma belle… lève, lève, lève\u00a0!', en: 'Come on, my beauty… rise, rise, rise!', back: [
    'He’s talking to a lump o’ dough. In French. That’s why it’s flat.',
    'He’s nicer to t’bread than anybody’s been to me.',
  ] },
  bakerHuh: { who: 'baker', fr: 'Oh, zut\u00a0! Mon moule\u00a0!', en: 'Oh, blast! My tin!', back: [
    '‘Zut.’ That’s their worst word, is that. I’ve heard worse off a vicar.',
    '‘Moule.’ That’s a tin. It’s also a mussel. Hope he’s got t’right one.',
  ] },
  bakerWhere: { who: 'baker', fr: 'Ça doit être les courants d’air…', en: 'Must be the draught…', back: [
    '‘Courant d’air.’ Aye. A draught wi’ whiskers.',
    'Course it is, love. You get back to your buns.',
  ] },
  tin: P('That tin looks precarious. Be a shame if somebody helped.'),
  inBasket: P('Budge up, buns. Calais, please, driver. And don’t spare t’horses.'),
  smellsNice: P('…I’ll say nowt about t’smell. It’s all right, is t’smell. Tell nobody.'),
  moving: P('We’re off! We’re moving! …That were a short trip.'),
  order: { who: 'seller', fr: 'Et voilà la commande de l’atelier Morel\u00a0: quarante croissants\u00a0!', en: 'And here’s the order for Atelier Morel: forty croissants!', back: [
    ['Atelier Morel. Morel. Why do I know that name?', '…Oh, you’re joking.'],
    ['‘La commande.’ That’s an order. I’ve been ordered.', 'Hang on. ‘Morel’?'],
  ] },
  breadT1: { who: 'owner', fr: 'Levain… beurre… une note de… Pépin\u00a0?! Mon petit croissant\u00a0!', en: 'Sourdough… butter… a hint of… Pépin?! My little croissant!', called: 'croissant', back: [
    ['Three thousand bakeries in Paris. I counted on there being three thousand.', 'He’s called me a croissant. I’m in a basket o’ croissants. He’s not even had to try.'],
    ['Thirty-nine croissants and me, and he’s spotted me straight off.', 'That’s it. I’m a bun now. That’s me life.'],
  ] },
  breadS: { who: 'seller', fr: 'Ah non, lui, il n’est pas sur la commande\u00a0!', en: 'Oh no, he’s not on the order!', back: [
    'No. I’m not. Somebody talking sense at last. Put me back.',
    'She’s right. Return to sender. SENDER’S IN SKIPTON.',
  ] },
  breadT2: { who: 'owner', fr: 'Je le prends quand même, mon petit pain au chocolat\u00a0!', en: 'I’ll take him anyway, my little chocolate bun!', called: 'chocolate bun', back: [
    ['Bought. Over a counter. Wi’ a loyalty card.', 'And that’s t’van going. That’s t’van to Calais, going.'],
    ['He’s paid for me. I’m on a receipt.', 'Listen. That’s t’van. That’s it gone.'],
  ] },
  backBread: { who: 'owner', fr: 'Pardon, pardon… Oh, mon petit biscuit, tu as faim\u00a0?', en: 'Sorry, sorry… Oh, my little biscuit, are you hungry?', called: 'biscuit', back: [
    ['‘Biscuit.’ Bisk-wee. They’ve ruined biscuits.', 'I were nearly at t’seaside.'],
    ['Biscuit. At least that’s a proper word. Shame about what he does to it.', 'Not hungry. LEAVING.'],
  ] },
  caughtB: { who: 'baker', fr: 'Ah non\u00a0! Pas de poils dans ma farine\u00a0!', en: 'Oh no! No fur in my flour!', back: ['There’s fur in it now, pal. That’s flavour.', '‘Poils.’ That’s fur. Pwal. Sounds like I’ve coughed it up.', 'I’ve seen what he puts in a brioche. I’m t’least of his worries.'] },
  caughtV: { who: 'seller', fr: 'Un chat dans la boutique\u00a0! Oh, qu’il est mignon\u00a0!', en: 'A cat in the shop! Oh, isn’t he cute!', back: ['‘Mignon.’ That’s a cut o’ beef. Get off.', 'Cute. I’ve been in a fight wi’ a badger. Cute.'] },
  caughtQ: { who: 'resident', fr: 'Tiens, il fait la queue, celui-là\u00a0!', en: 'Look at that, he’s queueing up!', back: ['‘La queue.’ It means a queue AND a tail. I’ve been insulted twice.', 'Queueing’s t’only decent thing anybody’s done all day.'] },
  codaBread: { who: 'owner', fr: 'Mmm… tu sens la brioche chaude, mon petit chou à la crème.', en: 'Mmm… you smell of warm brioche, my little cream puff.', called: 'cream puff', back: [
    ['He’s back on cabbage. Cabbage wi’ cream on.', '…Smell were nice, though. Tomorrow.'],
    ['He’s sniffing me. A grown man, sniffing me.', '…Tomorrow.'],
  ] },

  // ---------- the Gare du Nord ----------
  gare1: P('Gare du Nord. T’North Station. This is it. This is t’one.'),
  gare2: P('‘Londres.’ London. Change at King’s Cross. Leeds. Skipton. HOME.'),
  gare3: P('There’s a woman on t’gate. But nobody looks at luggage.'),
  gareCall: { who: 'voice', fr: 'Le train à destination de Londres partira voie trois.', en: 'The train to London will depart from platform three.', back: [
    'Right through his nose, and it still made t’hairs stand up on me back.',
    '‘Voie.’ Vwah. That’s a platform. That’s not a platform, that’s a kiss.',
    ['Say it again. Not t’French bit.', 'T’London bit.'],
  ] },
  gareJingle: { who: 'voice', fr: 'Pour votre sécurité, ne laissez pas vos bagages sans surveillance.', en: 'For your safety, please do not leave your luggage unattended.', back: [
    'Oh, leave ’em. Leave all of ’em. Open.',
    '‘Bagages.’ They’ve pinched ‘baggage’ and dropped a G on t’way out.',
  ] },
  garePorter: { who: 'porter', fr: 'Chaud devant\u00a0! Attention, chariot\u00a0!', en: 'Coming through! Mind the trolley!', back: [
    '‘Chaud devant.’ Hot in front. It’s a suitcase. It’s not a pie.',
    '‘Chariot.’ He’s got a trolley and thinks he’s Ben-Hur.',
  ] },
  garePass: { who: 'agent', fr: 'Passeport, s’il vous plaît. Merci. Bon voyage\u00a0!', en: 'Passport, please. Thank you. Have a good trip!', back: [
    'Passport. I’ve a face. It’s from Skipton. Look at it.',
    '‘Bon voyage.’ Ta very much. Don’t mind if I do.',
  ] },
  gareKid1: { who: 'child', fr: 'Maman\u00a0! Y a un chat dans les bagages\u00a0!', en: 'Mum! There’s a cat in the luggage!', back: ['Lucas. LUCAS. We’ve talked about this.', 'Him again. That lad’s wasted on t’French. He should be police.'] },
  gareKid2: { who: 'mother', fr: 'Mais oui, mon trésor. Et il a un billet\u00a0?', en: 'Of course there is, treasure. And has he got a ticket?', back: ['She never believes him. God bless her.', 'Never listen to your kids, love. Keep it up.'] },
  gareOn: P('And I’m through. Never touched t’floor. Ta, love.'),
  caseHint: P('Hang on. That case. That’s got YORKSHIRE on it.'),
  caseIn: P('Wool jumper. Walking boots. Proper tea bags. …Oh, that’s home, is that.'),
  casePurr: P('Whoever you are, I like you. I might even— no. Don’t. Don’t you dare purr.'),
  gareT1: { who: 'owner', fr: 'Euh… ma valise… elle ronronne\u00a0?', en: 'Er… my suitcase… is it purring?', back: [
    ['…I know that voice.', 'Two years in this country. Never purred once. NOT ONCE.'],
    ['No. NO.', 'One purr. In two years. ONE.'],
  ] },
  gareT2: { who: 'owner', fr: 'Pépin\u00a0?! Mais… je partais dans le Yorkshire, mon petit sucre\u00a0!', en: 'Pépin?! But… I was just off to Yorkshire, sweetie!', called: 'sugar', back: [
    ['You were WHAT.', 'You were going to YORKSHIRE?', 'I were in t’case! I were IN T’CASE!'],
    ['Say that again.', '…He were going. He were going to Yorkshire, and I were in his LUGGAGE.'],
  ] },
  gareT3: { who: 'owner', fr: 'Sans toi\u00a0? Jamais de la vie. Tant pis, on rentre\u00a0!', en: 'Without you? Not on your life. Never mind, we’re going home!', back: [
    ['No! Wi’ me! WI’ ME! Shut t’lid! SHUT T’LID!', 'I’ll be quiet! I’ll be a jumper!'],
    ['Tant pis? TANT PIS? Get on t’train, you great soft wazzock!', 'I’ll be good! I’ll learn t’alphabet!'],
  ] },
  gareGone: { who: 'voice', fr: 'Le train pour Londres est parti. Merci de votre visite.', en: 'The London train has departed. Thank you for visiting.', back: [
    ['Leeds by teatime. I’d have been in Leeds by teatime.', '‘Merci.’ Mercy. There’s none. There’s none anywhere.'],
    ['Four hours. I were four hours from a wall.', 'All I had to do were not enjoy meself.'],
  ] },
  backGare: { who: 'owner', fr: 'Tu voulais voir les trains, mon petit wagon\u00a0?', en: 'Did you want to see the trains, my little choo-choo?', called: 'railway carriage', back: [
    ['‘See’ ’em? I want to be IN one. Going THAT way.', '‘Wagon.’ I’ve been called a wagon.'],
    ['Wagon. That’s not a pet name. That’s haulage.', 'It’s t’North Station, and he’s carrying me south.'],
  ] },
  caughtGA: { who: 'agent', fr: 'Et ton passeport, mon grand\u00a0?', en: 'And where’s your passport, big fella?', back: ['It’s in me other fur.', '‘Mon grand.’ My big one. That’s t’nicest thing anybody’s called me here, and I’m under arrest.'] },
  caughtGP: { who: 'porter', fr: 'Oh\u00a0! Un bagage qui miaule\u00a0!', en: 'Oh! A piece of luggage that meows!', back: ['I’m not luggage. Luggage gets to leave.', '‘Bagage.’ I’ve been called worse. I’ve been called ‘cabbage’.'] },
  codaGare: { who: 'owner', fr: 'On ira ensemble un jour, hein\u00a0? Quand tu parleras français\u00a0!', en: 'We’ll go together one day, eh? When you can speak French!', back: [
    ['When I can speak…', '…', '‘Bonjour.’ There. I feel sick. Get your coat.'],
    ['He had a ticket. He had a ticket in his POCKET.', '…Tomorrow. I’m bringing gaffer tape for me own throat.'],
  ] },
};

// ---------- things to turn his nose up at ----------
export const JUDGE = {
  sortie: ['Read the sign', '‘Sortie.’ That’s t’way out. Two year I’ve been looking for one of them.'],
  metromap: ['Judge the map', 'Somebody’s dropped a plate o’ spaghetti and put names on it.'],
  crisps: ['Judge the vending machine', 'They call crisps ‘chips’. Then they call chips ‘frites’. There’s been wars for less.'],
  tiles: ['Judge the tiles', 'It’s a bathroom. They’ve built a railway in a bathroom.'],
  eclair: ['Judge the éclairs', '‘Éclair.’ That’s lightning. It’s a bun. Calm down.'],
  stick: ['Judge the baguettes', '‘Baguette’ means a stick. They’ve baked a stick, and they’re proud of it.'],
  leaves: ['Judge the mille-feuille', '‘A thousand leaves.’ I’ve counted. It’s custard on a fence.'],
  oven: ['Judge the oven', '‘Four.’ That’s an oven. There’s one of it, and it’s called four.'],
  board: ['Read the departures', '‘Londres.’ They’ve put an R and an S on London. They weren’t asked.'],
  horloge: ['Judge the clock', '‘Six heures dix-sept.’ They’ve said ‘hours’ and they’ve said a sum. It’s quarter past six.'],
  booth: ['Judge the photo booth', '‘Photomaton.’ Sounds like a robot that’s going to arrest you.'],
  butty: ['Judge the sandwiches', '‘Sandwich.’ That’s ours. Nine euro, and they’ve put it in a stick.'],
};
export const JUDGE_AT = { metro: 4, boulangerie: 4, gare: 4 };

export const MOANS = {
  metro: ['‘Correspondance.’ That’s changing trains. It’s not a letter. Nobody’s written.', '‘Strapontin.’ It’s a seat that folds up. I’d fold up and all, called that.', '‘Métropolitain.’ Six syllables, and it only goes to t’next street.', 'It’s warm, it’s damp and it smells o’ feet. That’s French, that is.', 'If I hear that accordion do one more waltz, I’m going under t’train.', '‘Quai.’ Kay. It’s spelt like a sneeze and said like a letter.'],
  boulangerie: ['‘Pain aux raisins.’ Pan oh ray-zan. It’s a currant bun. Say currant bun.', '‘Pâtisserie.’ Another letter in a hat. It’ll have a scarf next.', 'You couldn’t get a barm cake in here if you were dying.', '‘Tarte aux pommes.’ Apple pie wi’ t’lid off. They forgot t’lid.', '‘Farine.’ Flour. It’s all over me. I look like me own ghost.', 'Not one pork pie. Not one. I’ve looked.'],
  gare: ['‘Gare.’ It’s a station. Sounds like a dog that’s seen a postman.', '‘Voyageurs.’ They’ve five vowels in that and none of ’em are pulling their weight.', '‘Composter son billet.’ Compost your ticket. They want you to COMPOST it.', '‘Chemin de fer.’ A path of iron. It’s a railway. It’s not a saga.', '‘TGV.’ Tay zhay vay. They can’t even leave initials alone.', 'I can smell England. It smells o’ rain and somebody’s crisps.'],
};

export const UI = {
  objMetro: 'Get on t’train north. Mind t’ticket woman',
  objBread: 'Get in t’shop when somebody opens t’door',
  objBread2: 'Into t’back, and into t’big bread basket',
  objGare: 'Hitch a ride on t’luggage, past t’gate',
  objGare2: 'Find a way onto that London train',
};
