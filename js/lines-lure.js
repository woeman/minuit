// What people say when a cat meows somewhere they can't see, and what Pépin mutters from his hiding places.
// lines.js folds LINES in with the rest.
export const LINES = {
  lureC: { who: 'concierge', fr: 'Minou ? C’est toi, ce vacarme ?', en: 'Puss? Is that you, making that racket?', back: [
    '‘Minou.’ Come and find me, then. Bring your slippers.',
    'It’s not a racket. It’s a complaint. There’s a difference.',
  ] },
  lureC2: { who: 'concierge', fr: 'Personne. C’est encore la plomberie.', en: 'Nobody. It’s the plumbing again.', back: [
    'I’ve been called some things. Never plumbing.',
    'Forty year on that door and she can’t tell a cat from a tap.',
  ] },
  lureA: { who: 'agent', fr: 'Il y a un chat, là-bas ?', en: 'Is there a cat over there?', back: ['There was. Keep walking, love.', 'No. It’s a very small Frenchman. Go and check.'] },
  lureV: { who: 'seller', fr: 'Un chat ? Dans ma boutique ?', en: 'A cat? In my shop?', back: ['Your bread’s been in worse company.', 'It’s t’cat that should be complaining.'] },
  lureB: { who: 'baker', fr: 'Qui miaule dans ma farine ?', en: 'Who’s meowing in my flour?', back: ['Nobody’s in your flour. Yet.', 'Follow your nose, pal. There’s enough of it.'] },
  lureW: { who: 'waitress', fr: 'Minou, minou ? Tu as faim ?', en: 'Puss, puss? Are you hungry?', back: ['Not for owt on that menu.', 'She’s nice, her. Shame she’s in t’way.'] },
  lureD: { who: 'coachman', fr: 'Tiens, un passager clandestin ?', en: 'Hello, a stowaway?', back: ['Clandestine. Me? I’m stood here shouting.', 'Come and look, then. Leave t’door open.'] },
};
// Which of those each person says on hearing him, and on giving up.
export const COMES = { concierge: 'lureC', agent: 'lureA', seller: 'lureV', baker: 'lureB', waitress: 'lureW', coachman: 'lureD' };
export const GIVES_UP = { concierge: 'lureC2' };

// Somebody is on the way to where he was. And the third time running, when they have stopped falling for it.
export const TAKEN_IN = ['Here he comes. Like a dog to a biscuit.', 'That’s it. Over there. Nowt to do wi’ me.', 'One meow and they come running. Now shift, Pépin.', 'Daft as a brush, t’lot of ’em.'];
export const WISE = ['They’re not falling for that again.', 'That’s one meow too many, that.', 'Right. They’ve gone and learnt summat.'];

// Getting in, by the kind of place it is.
export const DENS = {
  table: ['I’m not here. I’m a table.', 'There’s chewing gum under here. French chewing gum.', 'Nobody looks under t’table. Nobody wants to know.'],
  bench: ['Under a bench, in Paris, in t’dark. Living t’dream.', 'If anybody sits down, I’m biting an ankle.'],
  bin: ['Best smell in France, this.', 'Behind t’bins. Still nicer than his flat.', 'I’ve found where they keep t’culture.'],
  plant: ['I’m a shrub. A very angry shrub.', 'Don’t mind me. Just photosynthesising.'],
  box: ['Four walls and no French. I could live in here.', 'It’s small, it’s damp, it’s mine.'],
  other: ['Black cat. Dark corner. Do your worst.', 'Nowt here but shadows, pal.', 'I’ve gone. You never saw me.'],
};
// One of them has stopped right beside him, and hasn't looked down.
export const NEAR = ['Don’t breathe. Don’t breathe. Don’t sneeze on his shoes.', 'I can see up his nose from here.', 'Go away. Go away. Go away.', 'Them shoes want a polish.'];
