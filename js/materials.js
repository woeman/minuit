// Minuit: the everyday materials, by name.
import * as THREE from 'three';
import { surface, plain } from './assets.js';

// Small seeded random so things look the same every visit.
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}

export function std(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...opts });
}

// The everyday materials, made from the scanned and painted surfaces in art/tex (see js/assets.js).
export const M = {
  wood: (c = '#d9b48c') => surface('oak', c),
  darkWood: (c = '#ffffff') => surface('walnut', c),
  paint: (c, o) => surface('lacquer', c, o),
  brass: () => surface('lacquer', '#d8a955', { metal: 1, rough: .5, ns: .25 }),
  gilt: () => surface('lacquer', '#d9a94e', { metal: 1, rough: .75, ns: .6, scale: 2 }),
  iron: () => surface('lacquer', '#2b2c2e', { metal: .35, rough: 1, ns: .7, scale: 3 }),
  chrome: () => plain('#e6e8ea', { metalness: 1, roughness: .09 }),
  steel: () => surface('lacquer', '#c3c6c8', { metal: 1, rough: .62, ns: .2 }),
  mirror: () => plain('#dfe3e2', { metalness: 1, roughness: .02 }),
  fabric: (c, o) => surface('linen', c, o),
  velvet: (c) => surface('velvet', c, { sheen: .6, sheenColor: c, sheenRoughness: .45 }),
  wool: (c, o) => surface('wool', c, o),
  leather: (c) => surface('leather', c, { rough: .9 }),
  ceramic: (c = '#f4f2ec') => plain(c, { roughness: .12 }),
  marble: (c = '#ffffff') => surface('marble', c),
  glass: (o = .16) => plain('#e8f1f2', { roughness: .02, transparent: true, opacity: o, depthWrite: false, envMapIntensity: 2.4 }),
};
