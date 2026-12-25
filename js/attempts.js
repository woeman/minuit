// The escape attempts: which levels each one is made of, in order. Every one ends on the sofa with Théo.
// name: on the title screen. home: the line Théo says at the end (in lines.js). To add an attempt, add it here.
// map: where it went, for the map in his record, as [longitude, latitude] from the flat to where Théo turned up. label: which side of the
// end the name goes (n, e, s, w or sw). An attempt without a map gets a road of its own, pointing somewhere nothing else goes.
export const ATTEMPTS = [
  { id: 'bus', name: 'The 38 bus', levels: ['home', 'lobby', 'street', 'bus', 'office'], home: 'coda1',
    map: [[2.3478, 48.8768], [2.3565, 48.8752], [2.3520, 48.8650], [2.3475, 48.8575], [2.3437, 48.8515], [2.3375, 48.8425], [2.3326, 48.8341], [2.3275, 48.8262]], label: 'e' },
  { id: 'quai', name: 'The Liverpool coach', levels: ['quai'], home: 'codaQuai',
    map: [[2.3372, 48.8745], [2.3345, 48.8690], [2.3305, 48.8640], [2.3288, 48.8597]], label: 'sw' },
  { id: 'metro', name: 'The Métro', levels: ['metro'], home: 'codaMetro',
    map: [[2.3385, 48.8822], [2.3440, 48.8842], [2.3498, 48.8838], [2.3560, 48.8850]], label: 'e' },
  { id: 'boulangerie', name: 'The bread van', levels: ['boulangerie'], home: 'codaBread',
    map: [[2.3360, 48.8812], [2.3300, 48.8822], [2.3255, 48.8858]], label: 'w' },
  { id: 'gare', name: 'Gare du Nord', levels: ['gare'], home: 'codaGare',
    map: [[2.3452, 48.8783], [2.3510, 48.8782], [2.3556, 48.8806]], label: 'e' },
  { id: 'toits', name: 'The rooftops', levels: ['toits'], home: 'codaToits',
    map: [[2.3372, 48.8790], [2.3338, 48.8778], [2.3308, 48.8762]], label: 'w' },
];
export const attempt = (id) => ATTEMPTS.find(a => a.id === id) || ATTEMPTS[0];
export const after = (id) => ATTEMPTS[(ATTEMPTS.indexOf(attempt(id)) + 1) % ATTEMPTS.length];
