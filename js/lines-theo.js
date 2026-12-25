// Théo's hot air: what he comes out with, unasked, whenever he has an audience, and what his audience thinks of it.
// js/theo.js decides when. Written the same way as js/lines.js, which joins these to its own.
export const THEO_LINES = {
  // ---------- at the bus stop ----------
  airTV: { who: 'owner', fr: 'Vous savez, moi, je n’ai pas la télé.', en: 'You know, I don’t own a television.', back: ['Nobody asked.'] },
  airTV2: { who: 'commuter', fr: 'Oui. Vous me l’avez dit hier.', en: 'Yes. You told me yesterday.', back: [
    'I’ve not got a telly either. You don’t hear me going on. I’m a cat.',
    'Every night he tells ’em. Every night. Get a telly, lad, and give us all a rest.',
  ] },
  airBread: { who: 'owner', fr: 'Cette baguette\u00a0? Levain naturel. Je lui parle, le matin.', en: 'This baguette? Natural sourdough. I talk to it in the mornings.', back: ['It’s true. I’ve heard him.'] },
  airBread2: { who: 'student', fr: 'Euh… pardon, j’ai un appel.', en: 'Er… sorry, I’ve got a call.', back: [
    'He’s not got a call. That lad’s phone’s off. I like that lad.',
    'He calls t’bread ‘mon amour’. I were just glad it weren’t me.',
  ] },
  airRain: { who: 'owner', fr: 'Je ne crains pas la pluie. C’est elle qui m’évite.', en: 'I’m not afraid of the rain. The rain avoids me.', back: ['It’s got sense, has rain.'] },
  airRain2: { who: 'commuter', fr: 'Elle a de la chance.', en: 'Lucky rain.', back: [
    'Oh, she’s good. She could be from Barnsley.',
    'I’ve gone and agreed wi’ a Frenchwoman. I need a lie-down.',
  ] },
  airBus: { who: 'owner', fr: 'Moi, je ne prends pas le bus. Je l’habite.', en: 'I don’t take the bus. I inhabit it.', back: [
    'He what?',
    'He inhabits it. He’s got a season ticket and a loaf.',
  ] },
  // ---------- on the bus, for as long as it lasts ----------
  airPhone: { who: 'owner', fr: 'Je ne regarde jamais mon téléphone. Je le consulte.', en: 'I never look at my phone. I consult it.', back: [
    'He’s not looked up since we set off.',
    'He walked into a door on Tuesday. He were consulting.',
  ] },
  airBridge: { who: 'owner', fr: 'Ce pont est raté. Moi, je l’aurais fait plus… silencieux.', en: 'That bridge is a failure. I’d have made it more… silent.', back: ['A silent bridge. Has he met many loud ones?'] },
  airBridge2: { who: 'mother', fr: 'Il a quatre cents ans, monsieur.', en: 'It’s four hundred years old, sir.', back: [
    'Four hundred year it’s stood there, and it’s never once mentioned its podcast.',
    'Make HIM more silent. Start there.',
  ] },
  airSelfie: { who: 'owner', fr: 'Un petit selfie\u00a0! Sans filtre. Enfin… juste un.', en: 'A little selfie! No filter. Well… just the one.', back: [
    'He’s taking his own photo. On a bus. Wi’ a loaf.',
    'That’s forty of him today. I’ve seen t’phone. It’s all him.',
  ] },
  airCat: { who: 'owner', fr: 'Mon chat et moi, on a la même sensibilité.', en: 'My cat and I share the same sensitivity.', back: ['I’ve a sensitivity to HIM.'] },
  airCat2: { who: 'child', fr: 'Il a l’air fâché, votre chat.', en: 'Your cat looks cross.', back: [
    'Thank you, Lucas. FINALLY.',
    'Four year old, and he’s worked it out from a photo.',
  ] },
  airHello: { who: 'owner', fr: 'Je ne dis plus bonjour. Je préfère… être là.', en: 'I’ve stopped saying hello. I prefer to simply… be.', back: ['Can he not be somewhere else?'] },
  airHello2: { who: 'student', fr: 'Monsieur, vous parlez fort.', en: 'Sir, you’re talking quite loudly.', back: [
    'Give that lad a medal.',
    'It’s a rare thing, is this. I’m on t’same side as a bus full o’ French.',
  ] },
  airMemo: { who: 'owner', fr: 'Note vocale. Épisode quarante-sept\u00a0: l’absence du chat.', en: 'Voice note. Episode forty-seven: the absence of the cat.', back: [
    ['Absence. ABSENCE.', 'I’m under your backside, you great lemon.'],
    'Forty-seven episodes. I’ve heard one. It’s mostly him breathing.',
  ] },
  // ---------- on the sofa, at the end of every escape ----------
  sofa1: { who: 'owner', fr: 'Souris, mon petit chou\u00a0! C’est pour nos abonnés. Tous les onze\u00a0!', en: 'Smile, my little cabbage! It’s for our followers. All eleven of them!', called: 'cabbage', back: [
    ['Eleven. Eleven folk have seen this.', 'And one of ’em’s his mother.'],
    '‘Souris.’ It means smile. It also means mouse. I’ll take t’mouse.',
  ] },
  sofa2: { who: 'owner', fr: 'Attends, mon bon profil… Ah non. Les deux sont bons.', en: 'Wait, my good side… Oh no. They’re both good.', back: [
    'There’s a third side. It’s t’back of him, leaving.',
    'I’ve given it me worst face. I’ve only t’one.',
  ] },
  sofa3: { who: 'owner', fr: 'Je vais écrire un livre sur nous deux. Enfin… surtout sur moi.', en: 'I’m going to write a book about the two of us. Well… mostly about me.', back: [
    'I’ll scratch it. That’ll be its first review.',
    'Put me wall in it. Then stop.',
  ] },
};
