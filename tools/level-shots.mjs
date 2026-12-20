// Renders views of each level with the little software rasteriser. Usage: node tools/level-shots.mjs lobby '[[px,py,pz,tx,ty,tz],...]'
import * as THREE from 'three';
import { render } from './raster.mjs';
import { Cat } from '../js/cat.js';
const id = process.argv[2], views = JSON.parse(process.argv[3]);
const mod = await import(`../js/levels/${id}.js`);
const game = { low: true, renderer: null, say() { }, sound() { }, anim() { }, camShot() { }, player: { pos: new THREE.Vector3() } };
const L = mod.build(game);
const cat = new Cat(); cat.root.position.set(L.spawn.x, L.spawn.y, L.spawn.z); cat.root.rotation.y = L.spawn.rot * Math.PI / 180; cat.update(0); L.scene.add(cat.root);
const cam = new THREE.PerspectiveCamera(55, 1.6, .05, 400);
views.forEach((v, i) => { cam.position.set(v[0], v[1], v[2]); cam.lookAt(v[3], v[4], v[5]); const n = render(L.scene, cam, 720, 450, `/tmp/shots/${id}-${i}.png`, { lift: .05 }); console.log(id, i, n); });
