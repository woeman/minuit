import * as THREE from 'three';
import L from '../data/apartment.js';
import { buildApartment } from '../js/apartment.js';
import { World } from '../js/world.js';
import { render } from './raster.mjs';
const world = new World();
const scene = new THREE.Scene();
const { group, tags } = buildApartment(L, world);
scene.add(group);
// hide ceilings for the plan view
const ceil = []; group.traverse(o => { if (o.isMesh && o.position.y >= L.ceiling - .001 && o.rotation.x > 1) ceil.push(o); });
const shots = JSON.parse(process.argv[2] || '[]');
const cam = new THREE.PerspectiveCamera(50, 1.6, .05, 100);
for (const s of shots) {
  for (const c of ceil) c.visible = !!s.ceil;
  cam.fov = s.fov || 50; cam.updateProjectionMatrix();
  cam.position.set(...s.p); cam.lookAt(...s.t);
  const n = render(scene, cam, s.w || 800, s.h || 500, `/tmp/shots/apt-${s.n}.png`, { lift: .05 });
  console.log(s.n, n, 'tris');
}
console.log('boxes', world.boxes.length, 'hides', world.hides.length, 'front', !!tags.front);
