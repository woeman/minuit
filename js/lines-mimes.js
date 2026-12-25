// What the mimes do instead of talking, and what Pépin makes of it.
// silent: nobody says it. It is a stage direction, so it has a caption, no lips and no recording.
export const WHO = { mime: 'Un mime', mimette: 'Une mime' };

export const LINES = {
  mimeBox: { who: 'mime', silent: true, fr: '(Il mime une boîte. Tu es dedans.)', en: '(He mimes a box. You are in it.)', back: [
    'It’s not even a real box. I’ve been done by a box that’s not there.',
    'Never said a word. Best-behaved Frenchman I’ve ever met. Still hate him.',
  ] },
  mimeRope: { who: 'mime', silent: true, fr: '(Il te ramène avec une corde. Il n’y a pas de corde.)', en: '(He reels you in on a rope. There is no rope.)', back: [
    'There’s no rope. THERE’S NO ROPE. Why am I moving?',
    'Grown man. Pulling nowt. And it works.',
  ] },
  // the same two, when it is her (mime-tricks.js)
  mimetteBox: { who: 'mimette', silent: true, fr: '(Elle mime une boîte. Tu es dedans.)', en: '(She mimes a box. You are in it.)', back: ['It’s not even a real box. I’ve been done by a box that’s not there.'] },
  mimetteRope: { who: 'mimette', silent: true, fr: '(Elle te ramène avec une corde. Il n’y a pas de corde.)', en: '(She reels you in on a rope. There is no rope.)', back: ['There’s no rope. THERE’S NO ROPE. Why am I moving?'] },
  mimeWall: { who: 'mimette', silent: true, fr: '(Elle mime un mur. Tu es du mauvais côté.)', en: '(She mimes a wall. You are on the wrong side of it.)', back: [
    'I could walk straight through that. I’m choosing not to.',
    'France. Even t’walls are made up.',
  ] },
  mimeWeep: { who: 'mimette', silent: true, fr: '(Elle pleure de joie, sans un bruit.)', en: '(She weeps for joy, without a sound.)', back: [
    'What’s SHE crying for? I’m t’one that got caught.',
    'Quietest breakdown I’ve ever seen.',
  ] },
  mimeBus: { who: 'mimette', silent: true, fr: '(Elle mime un chat. Tout le bus applaudit.)', en: '(She mimes a cat. The whole bus claps.)', back: [
    'That’s meant to be ME? I don’t walk like that. Do I walk like that?',
    'Shopped by a bobbed haircut in a stripy jumper.',
  ] },
};

// The first time he sees one, and how to get about without being seen (lesson.js).
export const FIRST_SIGHT = [{ who: 'pepin', en: 'Oh, good grief. A mime. In t’hall.' }, { who: 'pepin', en: 'It’s t’only French I can’t hear, and I still don’t like it.' }];
// Lines with he or him in are only said about the man.
// When one gives chase, when he has shaken it off, and when an ordinary person has looked at him and shrugged.
export const CHASED = ['He’s coming. He’s COMING. He’s not even making a noise.', 'Leg it!', 'Get away from me, you stripy lunatic!', 'I’ve been chased by dogs with more to say.', 'Oh no. He’s got his hands out.'];
export const SHAKEN = ['Ha. Lost him. Go and climb a ladder that’s not there.', 'That’s it. Go back to your invisible rope.', 'Can’t see me. Now who’s invisible?'];
export const IGNORED = ['Looked right at me. Shrugged. That’s Paris for you.', 'Couldn’t care less. First thing we’ve had in common.', 'Not bothered. Lovely. Stay not bothered.'];
