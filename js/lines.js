// Every spoken line in the game.
// The people speak French, with an English subtitle (on by default, can be switched off).
// Pépin is a miserable Yorkshireman. He thinks in Yorkshire, he is trying to get home, and he can't abide French.
//
// fr, en: what a person says, and its subtitle
// back:   what Pépin mutters about it afterwards. Each entry is one ad lib (a list is said line by line); they take turns,
//         starting anywhere, or with the first one if the line is inOrder.
// called: the pet name Théo has just used, in English. They are totted up on the last screen.
import { STANCES } from './stances.js';
import * as MORE from './lines-attempts.js';   // the words for the Métro, the bread van and the Gare du Nord
import * as ROOFS from './lines-toits.js';
import * as COACH from './lines-cilla.js';   // Cilla, and the coach to Liverpool
import { MISCHIEF_LINES } from './mischief-lines.js';
import { BUS_LINES } from './lines-bus.js';
import { STREET_LINES, STREET_WHO } from './life/lines.js';
import * as MIMES from './lines-mimes.js';
import { LINES as LURES } from './lines-lure.js';
import { THEO_LINES } from './lines-theo.js';   // Théo's hot air
import { FIND_LINES } from './lines-keepsakes.js';
import { TEMPER_LINES } from './lines-temper.js';

export const WHO = {
  ...MIMES.WHO, ...MORE.WHO, ...COACH.WHO, ...ROOFS.WHO,
  ...STREET_WHO,
  pepin: 'Pépin', owner: 'Théo', concierge: 'Mme Lefèvre', resident: 'M. Garnier', postman: 'Le facteur',
  commuter: 'Une passante', child: 'Lucas', mother: 'Sa maman', driver: 'Le chauffeur', colleague: 'Inès', voice: 'Annonce',
};

const P = (en) => ({ who: 'pepin', en });

export const LINES = {
  ...MIMES.LINES, ...LURES, ...MORE.LINES, ...COACH.LINES, ...ROOFS.LINES,
  // ---------- the flat, at sunset. Théo has a deadline: he works through the night ----------
  leave1: { who: 'owner', fr: 'Bon, mon petit chou, je file au boulot\u00a0!', en: 'Right, my little cabbage, I\u2019m off to work!', called: 'cabbage', inOrder: true, back: [
    ['What did he just call me? Mon SHOE?', 'I\u2019m nobody\u2019s shoe, pal.'],
    ['What did he just call me?', 'Cabbage. A little cabbage. I\u2019m a grown cat.'],
    ['What did he just call me?', '\u2018Shoo.\u2019 In English that means clear off. If only.'],
    ['What did he just call me?', 'A vegetable. At bedtime. In me own hallway.'],
  ] },
  leave2: { who: 'owner', fr: 'Si je te manque, écoute mon podcast, hein, mon gros\u00a0?', en: 'If you miss me, listen to my podcast, eh, big fella?', called: 'fatty', back: [
    '\u2018Gros.\u2019 That\u2019s \u2018fat\u2019, is that. It\u2019s fur, you cheeky beggar.',
    'Two insults, and he\u2019s not even got his coat on.',
    'His podcast. It\u2019s about me. I\u2019ve asked for it to stop.',
    '\u2018Hein.\u2019 That\u2019s not a word. That\u2019s a door wants oiling.',
  ] },
  leave3: { who: 'owner', fr: 'On est charrette\u00a0! À demain matin, ma puce\u00a0!', en: 'Up against a deadline! See you in the morning, sweetheart!', called: 'flea', back: [
    ['\u2018Ma puce.\u2019 My flea.', 'He\u2019s called a cat a flea. There\u2019s lines, lad.'],
    ['Flea. He\u2019s only gone and called me his flea.', 'I\u2019ve scratched better than him.'],
    ['\u2018Puce.\u2019 Flea. To me face.', 'And he said it like it were a present.'],
  ] },
  plan: P('Right. That\u2019s me done wi\u2019 France. I\u2019m off home. Yorkshire.'),
  hint: P('He\u2019s only pulled t\u2019door to. It\u2019s not locked.'),
  tooHigh: P('Can\u2019t reach t\u2019handle. Shoe bench, then t\u2019side table.'),
  handle: P('Come on, then. Hup.'),
  doorOpen: P('Open. Ta-ra, Paris. I\u2019ll not write.'),
  // the first of many
  forgot: { who: 'owner', fr: 'Oh\u00a0! Mon lapin\u00a0! J\u2019ai oublié mes clés\u00a0!', en: 'Oh! Sweetie! I forgot my keys!', called: 'rabbit', back: [
    ['Oh, for heaven\u2019s\u2014 it\u2019s him.', 'Rabbit, now. That\u2019s two animals and a vegetable.'],
    ['You have got to be joking.', '\u2018Lapin.\u2019 Rabbit. Does he know what a cat is?'],
  ] },
  daddy: { who: 'owner', fr: 'Oh, il voulait venir avec papa\u00a0!', en: 'Aw, he wanted to come with Daddy!', back: [
    '\u2018Papa.\u2019 I\u2019ve met me father. He were a mouser at a mill in Keighley.',
    'I were leaving, you daft lad. I were leaving because of you.',
    'Put me down. He smells of coffee and vowels.',
  ] },
  leave4: { who: 'owner', fr: 'Allez, sois sage, mon canard\u00a0!', en: 'Now be good, my darling!', called: 'duck', back: [
    'Duck. They can say that in Derby. He can\u2019t.',
    '\u2018Canard.\u2019 Duck. He\u2019s just working his way round t\u2019farm.',
    'Duck. Flea, rabbit, duck. It\u2019s not a name, it\u2019s a petting zoo.',
  ] },
  ajar: P('\u2026He\u2019s not shut it. Went back for his keys, and he\u2019s not shut it.'),
  // things in the flat
  bowl: P('\u2018Croquettes.\u2019 Dinner, wi\u2019 delusions.'),
  window: P('Pigeons. Even they coo wi\u2019 an accent.'),
  bed: P('\u2018Faire dodo\u2019, he calls this. It\u2019s a kip.'),
  record: P('Him wi\u2019 his jazz. But that picture\u2026 That\u2019s home, is that.'),
  mirror: P('Look at that. Face like a wet weekend in Whitby.'),
  // ---------- the building's hall ----------
  hall1: P('T\u2019concierge. Sees everything. Says it all twice, in French.'),
  hall2: P('Somebody\u2019ll open t\u2019big door. Keep low. Don\u2019t get spoken to.'),
  read: { who: 'concierge', fr: 'Encore des pubs\u2026 Quatre-vingt-dix-sept euros, le matelas\u00a0!', en: 'More junk mail\u2026 Ninety-seven euros for a mattress!', back: [
    'Four-twenties-seventeen. That\u2019s their ninety-seven. It\u2019s not a number, it\u2019s homework.',
    'They got as far as sixty and stopped making numbers. Just gave up.',
    'By t\u2019time you\u2019ve said t\u2019price, it\u2019s gone up.',
  ] },
  read2: { who: 'concierge', fr: 'Encore une facture\u2026 Et même pas pour moi\u00a0!', en: 'Another bill\u2026 And it\u2019s not even mine!', back: [
    '\u2018Facture.\u2019 That\u2019s a bill. Sounds like it\u2019s already broke your arm.',
    'She\u2019s reading other folk\u2019s post. Out loud. In French. That\u2019s two crimes.',
  ] },
  huh: { who: 'concierge', fr: 'Hein\u00a0? Il y a quelqu\u2019un\u00a0?', en: 'Huh? Is someone there?', back: [
    '\u2018Quelqu\u2019un.\u2019 Three Us, two Qs. Greedy.',
    'Nobody. And if there were, he\u2019d not answer to that.',
    '\u2018Hein.\u2019 Bless you.',
  ] },
  bye: { who: 'resident', fr: 'Bonne soirée, madame Lefèvre\u00a0!', en: 'Have a good evening, Madame Lefèvre!', back: [
    '\u2018Soirée.\u2019 They\u2019ve two words for \u2018evening\u2019 and I\u2019ve not enjoyed either.',
    'Every blessed night. \u2018Now then\u2019 does t\u2019same job.',
    'It\u2019s like being sung at by a drain.',
  ] },
  byeBack: { who: 'concierge', fr: 'Bonne soirée, monsieur Garnier\u00a0!', en: 'Have a good evening, Monsieur Garnier!', back: [
    'And she\u2019s said it back. That\u2019s seven syllables. A nod\u2019s free.',
    '\u2018Monsieur.\u2019 There\u2019s an N and an R in that. Go on, find \u2019em.',
    'They\u2019ll be at it all night if nobody stops \u2019em.',
  ] },
  post: { who: 'postman', fr: 'Bonsoir, bonsoir\u00a0! Le courrier, avec un peu de retard\u00a0!', en: 'Evening, evening! Post, a little bit late!', back: [
    '\u2018Un peu.\u2019 A little bit late. It\u2019s gone ten at night.', '\u2018Bonsoir.\u2019 Good evening. We\u2019ll be t\u2019judge of that.',
    'Twice. He said it twice. Once were plenty.',
    '\u2018Courrier.\u2019 You could\u2019ve said \u2018post\u2019 and been back in t\u2019van.',
  ] },
  postBye: { who: 'postman', fr: 'Allez, à demain\u00a0!', en: 'Right, see you tomorrow!', back: [
    'You\u2019ll not see me tomorrow. I\u2019ll be in Skipton.',
    '\u2018Allez.\u2019 It means \u2018go\u2019. So go.',
  ] },
  hallT1: { who: 'owner', fr: 'Coucou, madame Lefèvre\u00a0! Vous avez écouté mon podcast\u00a0?', en: 'Hello, Madame Lefèvre! Have you listened to my podcast?', back: [
    ['Him. Again. He\u2019s supposed to be at work.', 'And he said \u2018coucou\u2019. He\u2019s thirty-four.'],
    ['Oh, not you.', '\u2018Coucou.\u2019 That\u2019s a clock.'],
  ] },
  hallT2: { who: 'concierge', fr: 'Pas du tout, monsieur Laurent. Et le petit Pépin\u00a0?', en: 'Not at all, Monsieur Laurent. And how\u2019s little Pépin?', back: [
    '\u2018Petit.\u2019 I\u2019ll give her petit.',
    '\u2018Pépin.\u2019 Said through t\u2019nose, like it\u2019s stuck up there.',
  ] },
  hallT3: { who: 'owner', fr: 'Il fait dodo, mon petit loulou. Il adore la maison\u00a0!', en: 'He\u2019s gone bye-byes, my little pooch. He loves being at home!', called: 'pooch', back: [
    ['\u2018Dodo.\u2019 A grown man. In public.', 'I\u2019m right behind you, you great lemon.'],
    ['\u2018Loulou.\u2019 That\u2019s a Pomeranian. Look it up.', 'He\u2019s called me a dog.'],
  ] },
  closing: P('It\u2019s shutting. Shift!'),
  backHome: { who: 'owner', fr: 'Et voilà\u00a0! On rentre, mon petit poulet\u00a0!', en: 'There we go! Home again, my little chick!', called: 'chicken', back: [
    ['Carried. Like shopping.', 'And he\u2019s called me poultry.'],
    ['\u2018Voilà.\u2019 He says that when he\u2019s found his own shoes.', 'Put me down. I\u2019ve got legs.'],
    ['Chicken. He\u2019s called me his little chicken.', 'I hope somebody from home isn\u2019t watching.'],
  ] },
  backStreet: { who: 'owner', fr: 'Oh là là, mon petit asticot\u00a0! Quelle aventure\u00a0!', en: 'Oh dear, my little wriggler! What an adventure!', called: 'maggot', back: [
    ['Maggot. That one means maggot.', 'I\u2019ve been cuddled and called a maggot.'],
    ['\u2018Oh là là.\u2019 They really say it. Out loud. Sober.', 'Get your chin off me head.'],
    ['Don\u2019t look at me. Nobody look at me.', '\u2018Asticot.\u2019 Maggot. Lovely. Cheers.'],
  ] },
  // being found, and the note at the bottom of the poster
  caughtC: { who: 'concierge', fr: 'Toi\u00a0! Tu es le chat du quatrième\u00a0!', en: 'You! You\u2019re the cat from the fourth floor!', back: ['Being shouted at is bad enough. She did it in cursive.', '\u2018Quatrième.\u2019 It\u2019s \u2018fourth\u2019. Six letters. Done.'] },
  caughtR: { who: 'resident', fr: 'Tiens\u00a0! D\u2019où tu sors, toi\u00a0?', en: 'Well! Where did you spring from?', back: ['\u2018Toi.\u2019 Said \u2018twah\u2019. That\u2019s not talking, that\u2019s spitting.', 'Yorkshire, pal. And I\u2019d like to go back.'] },
  caughtP: { who: 'postman', fr: 'Oh là\u00a0! Un passager clandestin\u00a0!', en: 'Whoa! A stowaway!', back: ['\u2018Clandestin.\u2019 Sounds like summat you\u2019d get cream for.', 'Post me, then. Skipton. First class.'] },
  caughtS: { who: 'commuter', fr: 'Oh, le minou\u00a0! Il est tout doux\u00a0!', en: 'Oh, a kitty! He\u2019s so soft!', back: ['\u2018Minou.\u2019 \u2018Tout doux.\u2019 It\u2019s like being mugged by an owl.', 'Soft? I\u2019ll have you know I\u2019m from Skipton.'] },
  caughtO: { who: 'owner', fr: 'Pépin\u00a0?! Mais\u2026 mon petit lardon\u00a0! Tu m\u2019as suivi\u00a0!', en: 'Pépin?! But\u2026 my little rascal! You followed me!', called: 'bacon bit', back: ['Followed him. FOLLOWED him. I were going the other way.', 'Lardon. A bit o\u2019 bacon. He\u2019s taken a photo and called me bacon.', 'All o\u2019 Paris to stand in, and he stands there.'] },
  // ---------- the street ----------
  street1: P('There\u2019s a bus stop. Bus to t\u2019station, train under t\u2019sea, home for tea.'),
  street2: P('Oh, give over. He\u2019s there. He\u2019s stood right there.'),
  call: { who: 'owner', fr: 'Allô, Inès\u00a0? J\u2019arrive\u00a0! Ce café n\u2019avait pas d\u2019âme. Je prends le 38\u00a0!', en: 'Hello, Inès? I\u2019m coming! That coffee had no soul. I\u2019m getting the 38!', back: [
    ['\u2018J\u2019arrive.\u2019 I\u2019m arriving. He\u2019s stood outside a caff.', 'And he\u2019s getting my bus.'],
    ['\u2018Trente-huit.\u2019 Sounds like he\u2019s trying to shift a fishbone.', 'That\u2019s my bus, is that.'],
  ] },
  late: { who: 'commuter', fr: 'Il est encore en retard, ce bus\u2026 Pfff\u2026', en: 'This bus is late again\u2026 Pfff\u2026', back: [
    '\u2018Pfff.\u2019 First bit o\u2019 French I\u2019ve agreed with.',
    '\u2018En retard.\u2019 Three days I\u2019ve waited for a bus in Skipton. Never pulled that face.',
  ] },
  busHere: P('\u2018Quai des\u2019 summat, it says on t\u2019front. That\u2019ll be French for \u2018station\u2019. Middle door.'),
  doors: { who: 'driver', fr: 'Attention à la fermeture des portes\u00a0!', en: 'Mind the closing doors!', back: [
    'Ten syllables. \u2018Mind t\u2019doors.\u2019 There. Two.',
    '\u2018Fermeture.\u2019 They\u2019ve made shutting a door sound like an operation.',
  ] },
  // ---------- the bus ----------
  aboard: P('Under a seat. Nobody\u2019ll find me here. Next stop, t\u2019station.'),
  shoes: P('\u2026I know them shoes.'),
  myCat: { who: 'owner', fr: 'Regardez, c\u2019est mon chat\u00a0! Il s\u2019appelle Pépin. Il m\u2019adore.', en: 'Look, this is my cat! His name\u2019s Pépin. He adores me.', back: [
    ['Forty seats on this bus. Forty.', '\u2018Pépin.\u2019 It means a pip. It also means a spot o\u2019 bother. That bit\u2019s right.'],
    ['He\u2019s sat on me. He\u2019s showing folk photos and he\u2019s sat on me.', '\u2018Il m\u2019adore.\u2019 I don\u2019t need a dictionary for that. It\u2019s a lie.'],
  ] },
  aww: { who: 'mother', fr: 'Oh, le petit bout de chou\u00a0!', en: 'Oh, what a little sweetheart!', back: [
    '\u2018Bit of cabbage.\u2019 Cabbage again! It\u2019s t\u2019whole country!',
    'It\u2019s cabbage again. They see a cat, they think of coleslaw.',
  ] },
  stop: { who: 'voice', fr: 'Prochain arrêt\u00a0: Quai des Lumières.', en: 'Next stop: Quai des Lumières.', back: [
    ['\u2018Quai.\u2019 Four letters, and they say \u2018kay\u2019.', '\u2026I\u2019m on t\u2019wrong bus.'],
    ['\u2018Prochain arrêt.\u2019 Sounds like a threat.', '\u2026I\u2019m on t\u2019wrong bus.'],
  ] },
  myStop: { who: 'owner', fr: 'Pardon, pardon\u2026 Ne soyez pas tristes, c\u2019est mon arrêt\u00a0!', en: 'Excuse me, excuse me\u2026 Don\u2019t be sad, this is my stop!', back: [
    'He\u2019s off. Good. I\u2019ll give him a minute, then I\u2019ll never see him again.',
    '\u2018Pardon.\u2019 We got that off them. Should\u2019ve kept t\u2019receipt.',
    'Sad? There\u2019s folk back there trying not to clap.',
  ] },
  // ---------- outside the office ----------
  office1: P('Lost. In France. On foot. And there\u2019s nowt here but French.'),
  office2: P('Hang on. That poster. That\u2019s\u2026 that\u2019s YORKSHIRE.'),
  office3: P('There\u2019s English folk in there! They\u2019ll have a kettle on!'),
  tap: P('Now then! Shop! Single to Yorkshire, please!'),
  realise: P('\u2026I know that scarf.'),
  what: { who: 'owner', fr: 'Quoi, mec\u00a0? Mais qu\u2019est-ce que tu fous là\u00a0?\u00a0!', en: 'What, dude? What the hell are you doing here?!', called: 'dude', back: [
    ['You. YOU. A city o\u2019 two million, and it\u2019s you.', '\u2018Mec.\u2019 That\u2019s t\u2019noise I make before a hairball.'],
    ['Oh, you are having me on.', '\u2018Qu\u2019est-ce que.\u2019 That\u2019s \u2018what\u2019. That\u2019s how they say \u2018what\u2019.'],
  ] },
  ines: { who: 'colleague', fr: 'C\u2019est ton chat\u00a0?\u00a0! Il est trop chou\u00a0!', en: 'Is that your cat?! He\u2019s too cute!', back: [
    '\u2018Too cabbage.\u2019 She said I\u2019m too cabbage. I want a solicitor.',
    'Cabbage! Three folk! Three separate folk have called me cabbage!',
  ] },
  poster: { who: 'owner', fr: 'Il a reconnu mon affiche\u00a0! C\u2019est là que je l\u2019ai trouvé\u00a0!', en: 'He recognised my poster! That\u2019s where I found him!', back: [
    ['\u2018Trouvé.\u2019 Found.', 'I weren\u2019t lost. I were sat on a wall.'],
    ['Found me? I had a wall. I had a view.', 'I had a nice quiet life and nobody said \u2018coucou\u2019.'],
  ] },
  home: { who: 'owner', fr: 'Allez, on rentre à la maison, mon petit cœur.', en: 'Come on, let\u2019s go home, my little sweetheart.', called: 'little heart', back: [
    ['\u2018Mon petit cœur.\u2019 I\u2019m going to be sick on his sleeve.', 'Don\u2019t show me to folk. Don\u2019t. He\u2019s showing me to folk.'],
    ['Little heart. They\u2019ve stuck an O and an E together there. Even t\u2019letters can\u2019t get away.', 'Carried. Again. Through t\u2019streets.'],
  ] },
  // ---------- back where he started ----------
  coda1: { who: 'owner', fr: 'Voilà\u00a0! On est pas bien, là, tous les deux\u00a0?', en: 'There! Isn\u2019t this nice, just the two of us?', back: [
    ['Same settee. Same radiator. Same daft language.', '\u2026Tomorrow.'],
    ['\u2018On est pas bien.\u2019 That means \u2018aren\u2019t we fine\u2019. They say it backwards.', '\u2026Tomorrow, then.'],
  ] },
};

// ---------- things to turn his nose up at ----------
// Each level hands out the places; the words are here. label is what the prompt says.
export const JUDGE = {
  ...MORE.JUDGE, ...COACH.JUDGE, ...ROOFS.JUDGE,
  fire: ['Judge the fireplace', '\u2018Cheminée.\u2019 Sounds like a perfume. It\u2019s a hole wi\u2019 soot in.'],
  books: ['Judge the books', 'Not one in English. Hundreds o\u2019 pages, and half t\u2019letters are silent.'],
  guitar: ['Judge the guitar', 'He sings to me on that. \u2018La la la.\u2019 That\u2019s t\u2019best French he does.'],
  tree: ['Judge the cat tree', '\u2018Arbre à chat.\u2019 It\u2019s not a tree. I\u2019ve seen a tree. It\u2019s a post in a cardigan.'],
  fridge: ['Judge the cheese', 'There\u2019s a cheese in there you can hear. \u2018Fromage.\u2019 Wensleydale never needed a warning.'],
  toilet: ['Judge the toilet', '\u2018Les toilettes.\u2019 Plural. There\u2019s one. I\u2019ve counted.'],
  bath: ['Judge the bath', '\u2018Baignoire.\u2019 Even t\u2019word wants to get out of it.'],
  brolly: ['Judge the umbrella', '\u2018Parapluie.\u2019 Listen to it. It\u2019s a stick wi\u2019 a skirt on.'],
  coats: ['Judge the scarves', '\u2018Écharpe.\u2019 That\u2019s not a scarf, that\u2019s a sneeze. He\u2019s got three.'],
  boxes: ['Read the letterboxes', '\u2018T. Laurent et Pépin.\u2019 He\u2019s put me name on it. That\u2019ll never stand up in court.'],
  lift: ['Judge the lift', '\u2018Ascenseur.\u2019 An S and a C, both doing one job. And t\u2019lift\u2019s still broke.'],
  loge: ['Read the sign', '\u2018Loge.\u2019 It\u2019s a cupboard wi\u2019 a woman in.'],
  pram: ['Judge the pram', '\u2018Landau.\u2019 That\u2019s a town in Germany. They\u2019ve run out o\u2019 their own words.'],
  menu: ['Read the menu', '\u2018Croque-monsieur.\u2019 It\u2019s a cheese toastie wi\u2019 a title.'],
  papers: ['Read the papers', 'One \u2018journal\u2019, two \u2018journaux\u2019. They\u2019re just making it up now.'],
  chemist: ['Judge the chemist\u2019s', '\u2018Pharmacie.\u2019 Said \u2018farmer see\u2019. Farmer sees what?'],
  shop: ['Judge the bookshop', '\u2018Librairie.\u2019 It\u2019s not a library. It\u2019s a shop. They\u2019ve done that on purpose.'],
  bakery: ['Judge the bakery', '\u2018Boulangerie.\u2019 Smells grand. Shame you\u2019ve to say all that to get a bun.'],
  bike: ['Judge the bicycles', '\u2018Vélo.\u2019 It\u2019s half a word. T\u2019other half\u2019s got a puncture.'],
  bstop: ['Read the bus stop', '\u2018Arrêt.\u2019 It means stop. I wish they would.'],
};
for (const [k, [, en]] of Object.entries(JUDGE)) LINES['judge:' + k] = P(en);
export const JUDGE_AT = { home: 9, lobby: 4, street: 4, office: 3, ...MORE.JUDGE_AT, ...COACH.JUDGE_AT, ...ROOFS.JUDGE_AT };   // how many there are in each level

Object.assign(LINES, MISCHIEF_LINES);
Object.assign(LINES, BUS_LINES);
Object.assign(LINES, THEO_LINES);
Object.assign(LINES, STREET_LINES);   // Marcel, passers-by, pigeons and the weather
Object.assign(LINES, FIND_LINES);     // lost bits of Yorkshire
Object.assign(LINES, TEMPER_LINES);   // losing his temper

// ---------- having a moan (M) ----------
// Every meow is a dig at the French language. any: anywhere at all; the rest: only in that place.
// They are shuffled and dealt like cards, so none comes round again until he has got through the lot.
export const MOANS = {
  ...MORE.MOANS, ...COACH.MOANS, ...ROOFS.MOANS,
  any: [
    'Half their letters don\u2019t turn up for work.',
    '\u2018Oiseaux.\u2019 That\u2019s \u2018birds\u2019. Seven letters, and they say \u2018wazzo\u2019.',
    'They say \u2018pomme de terre\u2019. Apple of the earth. It\u2019s a spud.',
    '\u2018Pamplemousse.\u2019 That\u2019s a grapefruit. Sounds like a posh elk.',
    'They call a bat a \u2018bald mouse\u2019. Nobody\u2019s checked owt.',
    'Two words for \u2018you\u2019, and they fall out over which.',
    'A table\u2019s a she. A moustache is a she. A moustache!',
    '\u2018Ça va?\u2019 \u2018Ça va.\u2019 That\u2019s a whole conversation, is that.',
    '\u2018Qu\u2019est-ce que c\u2019est que ça?\u2019 That\u2019s \u2018what\u2019s that?\u2019 I\u2019ve had shorter winters.',
    '\u2018Août.\u2019 That\u2019s August. They say \u2018oot\u2019. Like an owl wi\u2019 a cold.',
    'They spell me own noise wrong. \u2018Miaou.\u2019 I\u2019ve never said a U in me life.',
    '\u2018Eau.\u2019 Three vowels for a drop o\u2019 water, and they say \u2018oh\u2019. Oh, indeed.',
    'Ninety-nine\u2019s \u2018four-twenties-ten-nine\u2019. Imagine t\u2019darts.',
    'It all comes out o\u2019 t\u2019nose. That\u2019s what t\u2019nose is for, apparently. Talking.',
    'If they\u2019re fed up, they say they\u2019ve \u2018got the cockroach\u2019. \u2026Fair do\u2019s. That one\u2019s good.',
    'A lie-in\u2019s a \u2018fat morning\u2019. They\u2019re obsessed wi\u2019 fat.',
    '\u2018S\u2019il vous plaît.\u2019 If it pleases you. It doesn\u2019t.',
    'Candyfloss is \u2018dad\u2019s beard\u2019. I\u2019ll have nowt, thanks.',
    'They\u2019ve a C wi\u2019 a tail on. I\u2019ve a tail. You don\u2019t see me making a fuss.',
    'I miss vowels you could stand a spoon up in.',
    '\u2018Merci.\u2019 Mercy. I\u2019ve been asking for some since I got here.',
    '\u2018Beurre.\u2019 That\u2019s butter. It\u2019s also t\u2019noise you make getting in t\u2019sea at Scarborough.',
    '\u2018Œuf.\u2019 That\u2019s an egg. It\u2019s what you say when you sit on one.',
    '\u2018Oui.\u2019 Wee. All day long. And nobody laughs but me.',
    '\u2018Pain\u2019 means bread. That tells you all you need to know.',
    '\u2018Chat.\u2019 That\u2019s me, that. They can\u2019t even be bothered wi\u2019 t\u2019T.',
    '\u2018Poubelle.\u2019 It\u2019s a bin. They\u2019ve made it sound like a duchess.',
    '\u2018Serrurerie.\u2019 That\u2019s a locksmith\u2019s. That\u2019s not a word, that\u2019s a motorbike.',
    '\u2018Écureuil.\u2019 Squirrel. Nobody can say it. Not even squirrels.',
    '\u2018Grenouille.\u2019 Frog. Sounds like you\u2019ve stood on one.',
    '\u2018Yaourt.\u2019 Yoghurt. Only word they\u2019ve got you could shout across a valley.',
    '\u2018Le week-end.\u2019 That\u2019s ours. Give it back.',
    '\u2018Le parking.\u2019 \u2018Le shopping.\u2019 Half of it\u2019s English in a beret.',
    'Their dogs go \u2018ouaf\u2019. Even t\u2019dogs can\u2019t do it right.',
    'Their cockerels say \u2018cocorico\u2019. No cockerel\u2019s ever said that.',
    '\u2018Euh.\u2019 That\u2019s t\u2019only word they all agree on.',
    '\u2018Du coup.\u2019 Every other sentence. It means nowt. I\u2019ve listened.',
    '\u2018Avocat.\u2019 Same word for a lawyer and an avocado. Careful what you put on toast.',
    '\u2018Four\u2019 is an oven. \u2018Main\u2019 is a hand. They\u2019ve had our words and put \u2019em back wrong.',
    '\u2018Ours\u2019 is a bear. Not ours. A bear.',
    '\u2018Hier\u2019 is yesterday. Not here. Yesterday. I ask you.',
    '\u2018Thé.\u2019 They can\u2019t say tea, and they can\u2019t make it neither.',
    '\u2018Chuchoter.\u2019 That\u2019s \u2018whisper\u2019. Sounds like a steam train.',
    '\u2018Lunettes.\u2019 That\u2019s glasses. It means \u2018little moons\u2019. Put \u2019em on and look at yourself.',
    '\u2018Pantoufles.\u2019 Slippers. I\u2019d not put me feet in owt called that.',
    '\u2018Fauteuil.\u2019 An armchair. You need a sit-down after saying it.',
    '\u2018Bibliothèque.\u2019 All that racket, for a place you\u2019ve to be quiet in.',
    '\u2018Vingt.\u2019 There\u2019s a G in there and nobody\u2019ll own up to it.',
    '\u2018Croissant.\u2019 That T\u2019s been stood at t\u2019end for years doing nothing.',
    '\u2018Temps\u2019 is time. It\u2019s also weather. No wonder nowt\u2019s on time.',
    '\u2018Je ne sais quoi.\u2019 I don\u2019t know what. Well, at least they admit it.',
    '\u2018Enchanté.\u2019 You say hello, and they tell you they\u2019re enchanted. Give over.',
    '\u2018Ronronner.\u2019 That\u2019s purring. Not while I\u2019m here, it isn\u2019t.',
    '\u2018Huit.\u2019 That\u2019s eight. Sounds like a kettle that\u2019s lost heart.',
    '\u2018Un, deux, trois.\u2019 They count like they\u2019re being pushed downstairs.',
    '\u2018Eh bien.\u2019 That\u2019s \u2018well\u2019. Two words, and they\u2019ve still said nowt.',
    '\u2018Bon appétit.\u2019 Just eat it, love.',
    '\u2018Chaussette.\u2019 It\u2019s a sock. It\u2019s not a pudding.',
    'There\u2019s an E wi\u2019 two dots on. Looks like it\u2019s seen a ghost.',
    '\u2018Rouge.\u2019 That\u2019s not a colour, that\u2019s a gargle.',
    '\u2018Au revoir.\u2019 Now that one I like. Say that one more.',
    '\u2018Heureux.\u2019 Happy, that means. Listen to it. Does that sound happy to you?',
    'I said one word o\u2019 French once. Had to have a lie-down and a pork pie.',
    'Accents on this, accents on that. It\u2019s not a language, it\u2019s a cake wi\u2019 sprinkles.',
    '\u2018Non.\u2019 First word they learn. Last one they give up.',
  ],
  home: ['\u2018Chez moi\u2019, he says. Shay mwah. Sounds like he\u2019s kissing a trout.', 'It\u2019s \u2018minou\u2019 this and \u2018chouchou\u2019 that. I had a name once. It were \u2018Oi\u2019.', '\u2018Aspirateur.\u2019 That\u2019s t\u2019hoover. I\u2019d rather listen to t\u2019hoover.', 'He talks to t\u2019plants in French an\u2019 all. That\u2019s why they\u2019re dying.', '\u2018Appartement.\u2019 It\u2019s a flat. It\u2019s got a flat floor. Flat.', '\u2018La cuisine.\u2019 That\u2019s where t\u2019tin opener lives. That\u2019s all it is.'],
  lobby: ['It echoes in here. One \u2018bonjour\u2019 and it\u2019s still going at dinnertime.', 'I could whisper \u2018bonjour\u2019 and be out in a second. I\u2019d rather live here.', '\u2018Escalier.\u2019 It\u2019s stairs. It goes up, it goes down. Calm down.', '\u2018Rez-de-chaussée.\u2019 It\u2019s downstairs, you daft beggars.', 'If she says \u2018oh là là\u2019 I\u2019m going back up and starting again.', '\u2018Boîte aux lettres.\u2019 It\u2019s a hole for post.'],
  street: ['Everything on this street\u2019s got \u2018La\u2019 or \u2018Le\u2019 in front. Like it\u2019s being introduced.', 'All these signs, and not one says \u2018Chips\u2019.', 'You can hear \u2019em ordering. Ten minutes for a coffee. It\u2019s all verbs.', '\u2018Trottoir.\u2019 Pavement. Sounds like a horse wi\u2019 a secret.', '\u2018Café crème.\u2019 That\u2019s a coffee wi\u2019 milk. You\u2019ve not invented owt.', 'I\u2019ve been called \u2018minou\u2019 by a man on a scooter. Never again.'],
  office: ['Smell that. Fresh bread and adjectives.', 'I\u2019d ask for directions, but they\u2019d only tell me.', '\u2018Rue\u2019, \u2018quai\u2019, \u2018place\u2019. It\u2019s a road, you wazzocks.', '\u2018Fenêtre.\u2019 Another letter in a hat. It\u2019s like Ascot.', '\u2018Architecture.\u2019 Same as ours. First sense I\u2019ve had out of \u2019em.', 'Wrong bus, wrong end o\u2019 town, wrong country.'],
};

// What he is up to: his own words, in the corner of the screen.
export const UI = {
  ...MORE.UI, ...COACH.UI, ...ROOFS.UI,
  objHome: 'Get out o\u2019 this flat',
  objDoor: 'Get that front door open',
  objLeave: 'Leg it, before he comes back again',
  objHall: 'Get out t\u2019big door. No seeing, no speaking',
  objStreet: 'Get on t\u2019bus. Not wi\u2019 him',
  objBus: 'Don\u2019t. Make. A. Sound',
  objRide: 'Ruin his journey, unseen',
  objOffice: 'Get t\u2019attention o\u2019 them English folk',
};

// What he says when he puts something on at the mirror (or takes it off). They take turns.
export const DRESSING = {
  cap: ['Now that\u2019s a hat.', 'Sits right, does that. Me grandad had one.', 'Flat cap. First sensible thing in this flat.'],
  bobble: ['It\u2019s a hat wi\u2019 a ball on. It\u2019s warm. Say nowt.', 'Somebody\u2019s gran knitted that. Show some respect.'],
  beret: ['No. No. Get it off me.', 'A beret. On me. I can never go home now.', 'If anyone from Skipton sees this, I\u2019m on an exchange.'],
  wool: ['Proper wool, that. Off a proper sheep.', 'That\u2019ll do for a wet Tuesday at t\u2019match.'],
  reds: ['Red and white. She\u2019d be unbearable about this.', 'It\u2019s a football scarf. It\u2019s a LANCASHIRE football scarf. \u2026It\u2019s right warm, mind.'],
  theo: ['It\u2019s HIS. It smells of him. Coffee and vowels.', '\u2018Écharpe.\u2019 Get this sneeze off me neck.'],
  hat: ['Draughty, now.', 'Ears are cold. Thanks for that.'],
  scarf: ['Neck\u2019s cold. That\u2019s Paris for you.', 'Collar\u2019s back, then. Like a parcel wi\u2019 a label on.'],
};

// The photos taken at the mirror end up on Théo's lost-cat posters. For each pose: what Théo writes under it,
// what that means, and what Pépin thinks of it.
export const SNAPS = {
  ...Object.fromEntries(Object.entries(STANCES).map(([k, s]) => [k, s.snap])),
  scorn: { fr: 'Il est un peu timide.', en: 'He\u2019s a bit shy.', back: 'Shy. I\u2019m not shy, I\u2019m judging.' },
  sit: { fr: 'Sage comme une image\u00a0!', en: 'Good as gold!', back: 'I\u2019m sat down. That\u2019s all this is.' },
  sulk: { fr: 'Mon petit boudin boude.', en: 'My little sausage is sulking.', back: '\u2018Boudin.\u2019 That\u2019s black pudding. \u2026I\u2019ll allow that one.' },
  statue: { fr: 'Un vrai petit roi\u00a0!', en: 'A proper little king!', back: 'King. And we all know what they did wi\u2019 theirs.' },
  loaf: { fr: 'Mon petit pain de mie\u00a0!', en: 'My little loaf of bread!', back: 'Bread. He\u2019s called me bread.' },
  groom: { fr: 'Quel coquet\u00a0!', en: 'So vain!', back: 'It\u2019s called washing. You should try it.' },
  stretch: { fr: 'Il fait son yoga\u00a0!', en: 'He\u2019s doing his yoga!', back: 'It\u2019s a stretch. It were a stretch before yoga were.' },
  arch: { fr: 'Oh, le gros dos\u00a0!', en: 'Oh, look at that back!', back: 'That\u2019s a warning, pal.' },
  meow: { fr: 'Il me parle\u00a0!', en: 'He\u2019s talking to me!', back: 'I am. And you\u2019d not like it.' },
  tilt: { fr: 'Il comprend tout\u00a0!', en: 'He understands everything!', back: 'Every word. That\u2019s the trouble.' },
  question: { fr: 'Quelle queue magnifique\u00a0!', en: 'What a magnificent tail!', back: '\u2018Queue.\u2019 Five letters, one sound. Typical.' },
  hunt: { fr: 'Le grand chasseur\u00a0!', en: 'The mighty hunter!', back: 'There were a pigeon. Then you shouted.' },
  meerkat: { fr: 'Il veut un bisou\u00a0!', en: 'He wants a kiss!', back: 'I want a window.' },
  roll: { fr: 'Il veut des papouilles\u00a0!', en: 'He wants a tummy rub!', back: 'Go on, then. Count your fingers after.' },
  side: { fr: 'Ma petite crevette\u00a0!', en: 'My little shrimp!', back: 'Can\u2019t even lie down without being called summat.' },
  curl: { fr: 'Mon petit croissant\u00a0!', en: 'My little croissant!', back: 'Croissant. He went there. I were asleep.' },
  stand: { fr: 'Un vrai petit gentleman anglais.', en: 'A proper little English gentleman.', back: 'ENGLISH? Yorkshire.' },
};
