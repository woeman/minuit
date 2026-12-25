// The escape attempts: which levels each one is made of, in order. Every one ends on the sofa with Théo.
// name: on the title screen. home: the line Théo says at the end (in lines.js). To add an attempt, add it here.
export const ATTEMPTS = [
  { id: 'bus', name: 'The 38 bus', levels: ['home', 'lobby', 'street', 'bus', 'office'], home: 'coda1' },
  { id: 'quai', name: 'The Liverpool coach', levels: ['quai'], home: 'codaQuai' },
  { id: 'metro', name: 'The Métro', levels: ['metro'], home: 'codaMetro' },
  { id: 'boulangerie', name: 'The bread van', levels: ['boulangerie'], home: 'codaBread' },
  { id: 'gare', name: 'Gare du Nord', levels: ['gare'], home: 'codaGare' },
  { id: 'toits', name: 'The rooftops', levels: ['toits'], home: 'codaToits' },
];
export const attempt = (id) => ATTEMPTS.find(a => a.id === id) || ATTEMPTS[0];
export const after = (id) => ATTEMPTS[(ATTEMPTS.indexOf(attempt(id)) + 1) % ATTEMPTS.length];
