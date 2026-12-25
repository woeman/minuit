// Pépin's apartment. Everything is in metres, seen from above:
//   x runs left to right (west to east), z runs top to bottom (street side at z = 0, courtyard side at z = 8).
// To match a real flat, change the rooms, walls (with their doors and windows) and items below.
// Walls must run straight along x or z. "at" is the distance from a wall's start to the middle of an opening.
// Item "rot" is the way the furniture faces, in degrees: 0 = towards the courtyard (+z), 180 = towards the street,
// 90 = east (+x), -90 = west. This is a stand-in layout until Will's real one arrives.

export default {
  name: 'Appartement, 4e étage, rue des Martyrs (stand-in)',
  ceiling: 3.1,
  wall: .12,          // inside walls
  outerWall: .38,     // stone outside walls

  rooms: [
    { id: 'salon', name: 'Salon', x: 0, z: 0, w: 6, d: 4.6, floor: 'herringbone', walls: '#ede5d6', rose: true },
    { id: 'chambre', name: 'Chambre', x: 6, z: 0, w: 5, d: 4.6, floor: 'herringbone', walls: '#dfe4e1' },
    { id: 'cuisine', name: 'Cuisine', x: 0, z: 4.6, w: 3.4, d: 3.4, floor: 'tomette', walls: '#f1ece1', tiles: true },
    { id: 'entree', name: 'Entrée', x: 3.4, z: 4.6, w: 4, d: 3.4, floor: 'herringbone', walls: '#e9dfcf' },
    { id: 'wc', name: 'WC', x: 7.4, z: 4.6, w: 1.2, d: 3.4, floor: 'marble', walls: '#c7d3cf' },
    { id: 'sdb', name: 'Salle de bain', x: 8.6, z: 4.6, w: 2.4, d: 3.4, floor: 'marble', walls: '#f2f0ea', tiles: true },
  ],

  walls: [
    // Street facade with three tall French windows onto the wrought-iron balcony.
    { from: [0, 0], to: [11, 0], outer: true, openings: [
      { id: 'fenetre1', type: 'french', at: 1.6, w: 1.25, h: 2.7 },
      { id: 'fenetre2', type: 'french', at: 4.4, w: 1.25, h: 2.7 },
      { id: 'fenetre3', type: 'french', at: 8.5, w: 1.25, h: 2.7 } ] },
    // Courtyard side: kitchen window, the front door to the landing, the bathroom window.
    { from: [0, 8], to: [11, 8], outer: true, openings: [
      { id: 'fenetreCuisine', type: 'window', at: 1.7, w: 1, h: 1.35, sill: 1.05, view: 'courtyard' },
      { id: 'porte', type: 'front', at: 5.4, w: .95, h: 2.3 },
      { id: 'fenetreSdb', type: 'window', at: 9.8, w: .7, h: 1, sill: 1.3, view: 'courtyard' } ] },
    { from: [0, 0], to: [0, 8], outer: true },
    { from: [11, 0], to: [11, 8], outer: true },
    // Inside walls.
    { from: [0, 4.6], to: [11, 4.6], openings: [
      { id: 'portesVitrees', type: 'double', at: 4.7, w: 1.4, h: 2.45 },
      { id: 'porteChambre', type: 'door', at: 6.7, w: .85, h: 2.25 },
      { id: 'porteSdb', type: 'door', at: 9.4, w: .75, h: 2.2 } ] },
    { from: [6, 0], to: [6, 4.6], openings: [{ id: 'enfilade', type: 'door', at: 3.7, w: .85, h: 2.3 }] },
    { from: [3.4, 4.6], to: [3.4, 8], openings: [{ id: 'porteCuisine', type: 'door', at: 1.1, w: .8, h: 2.2 }] },
    { from: [7.4, 4.6], to: [7.4, 8], openings: [{ id: 'porteWc', type: 'door', at: 2.3, w: .7, h: 2.1 }] },
    { from: [8.6, 4.6], to: [8.6, 8] },
  ],

  items: [
    // Salon
    { type: 'fireplace', x: .22, z: 2.3, rot: 90 },
    { type: 'rug', x: 2.5, z: 2.3, w: 2.8, d: 2.0 },
    { type: 'sofa', x: 3.55, z: 2.3, rot: -90, color: '#55634a' },
    { type: 'armchair', x: 1.55, z: 1.15, rot: 25, color: '#8c3b2e' },
    { type: 'armchair', x: 1.55, z: 3.45, rot: 155, color: '#8c3b2e' },
    { type: 'coffeeTable', x: 2.5, z: 2.3, rot: 90 },
    { type: 'bookcase', x: 1.7, z: 4.37, rot: 180, w: 2.6, h: 2.6 },
    { type: 'recordCabinet', x: 5.78, z: 2.15, rot: -90 },
    { type: 'guitar', x: 5.62, z: 3.05, rot: -110 },
    { type: 'chair', x: 4.75, z: 1.2, rot: 200 },
    { type: 'catTree', x: 5.55, z: .7, rot: 180 },
    { type: 'plant', x: .55, z: .55, h: 1.5, leaves: 14 },
    { type: 'floorLamp', x: 3.2, z: .5 },
    { type: 'radiator', x: 3.0, z: .3, w: .9 },
    { type: 'picture', x: 5.93, z: 2.15, rot: -90, w: .8, h: .9, y: 1.45, seed: 1 },
    { type: 'picture', x: 3.6, z: 4.5, rot: 180, w: .5, h: .65, y: 1.45, seed: 2, frame: '#b8913f' },
    { type: 'chandelier', x: 2.5, z: 2.3, ceiling: true },

    // Chambre
    { type: 'bed', x: 10.0, z: 2.0, rot: -90 },
    { type: 'nightstand', x: 10.7, z: .75, rot: -90 },
    { type: 'nightstand', x: 10.7, z: 3.25, rot: -90, books: true },
    { type: 'armoire', x: 6.38, z: 1.5, rot: 90 },
    { type: 'desk', x: 7.6, z: 4.22, rot: 180 },
    { type: 'bistroChair', x: 7.6, z: 3.7, rot: 0 },
    { type: 'basket', x: 6.4, z: 3.1 },
    { type: 'rug', x: 8.6, z: 2.0, w: 1.6, d: 2.4, a: '#2e4a62', b: '#d9c39a' },
    { type: 'radiator', x: 10.2, z: .3, w: .8 },
    { type: 'picture', x: 10.9, z: 2.0, rot: -90, w: 1.0, h: .7, y: 1.35, seed: 3 },
    { type: 'pendant', x: 8.5, z: 2.0, ceiling: true, color: '#c8b27c' },

    // Cuisine
    { type: 'counter', x: 1.3, z: 7.69, rot: 180, w: 2.6, sink: -.4, front: '#5d7363' },
    { type: 'counter', x: .31, z: 6.0, rot: 90, w: 1.6, hob: 0, front: '#5d7363' },
    { type: 'fridge', x: 3.0, z: 7.65, rot: 180 },
    { type: 'bistroTable', x: 1.75, z: 5.5 },
    { type: 'bistroChair', x: 1.25, z: 5.3, rot: 70 },
    { type: 'bistroChair', x: 2.38, z: 5.82, rot: -110 },
    { type: 'bowls', x: 2.8, z: 4.95, rot: 0 },
    { type: 'shelf', x: 1.3, z: 7.88, rot: 180, w: 1.6, y: 1.65 },
    { type: 'pendant', x: 1.75, z: 5.5, ceiling: true, drop: 1.2, color: '#e8e1d3', on: true },

    // Entrée
    { type: 'shoeBench', x: 3.66, z: 7.0, rot: 90 },
    { type: 'consoleTable', x: 4.35, z: 7.8, rot: 180, w: 1.0 },
    { type: 'coatRack', x: 6.6, z: 7.92, rot: 180 },
    { type: 'umbrellaStand', x: 6.05, z: 7.75 },
    { type: 'tallMirror', x: 5.83, z: 4.78, rot: 0, id: 'miroir' },
    { type: 'rug', x: 5.4, z: 6.4, w: .9, d: 2.2, a: '#6b3a2a', b: '#d9c39a' },
    { type: 'pendant', x: 5.4, z: 6.3, ceiling: true, color: '#b8913f', drop: .7, on: true },

    // WC and bathroom
    { type: 'toilet', x: 8.0, z: 7.6, rot: 180 },
    { type: 'pendant', x: 8.0, z: 6.6, ceiling: true, drop: .4, on: true },
    { type: 'pendant', x: 9.5, z: 6.5, ceiling: true, drop: .4, on: true },
    { type: 'tub', x: 10.5, z: 6.4 },
    { type: 'pedestalSink', x: 9.2, z: 7.7, rot: 180 },
    { type: 'towelRail', x: 8.68, z: 5.6, rot: 90 },
    { type: 'plant', x: 10.6, z: 7.6, h: .6, potR: .12, potH: .22, leaves: 8, leafScale: .6, pot: '#e8e1d3', seed: 12 },
  ],

  // Where Pépin starts, and the route used by "watch me play" (x, z, and an optional action).
  spawn: { x: 3.2, z: 3.2, rot: -90 },
  owner: { x: 5.4, z: 6.8 },
  escape: { bench: 'shoeBench', console: 'consoleTable', door: 'porte' },
};
