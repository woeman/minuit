import * as THREE from 'three';
import { Cat, POSES, MIRROR_POSES } from '../js/cat.js';
import { render } from './raster.mjs';
const names = process.argv.slice(2).length ? process.argv.slice(2) : MIRROR_POSES.map(p => p[0]);
for (const n of names) {
  const scene = new THREE.Scene();
  const cat = new Cat(); scene.add(cat.root);
  cat.setPose(n); cat.update(0); for (let i = 0; i < 30; i++) cat.update(1 / 30);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshStandardMaterial({ color: '#c8b08a' })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const cam = new THREE.PerspectiveCamera(35, 1.6, .01, 10);
  for (const [k, p] of [['side', [.75, .2, .05]], ['q', [.45, .32, .5]]]) {
    cam.position.set(...p); cam.lookAt(0, .14, 0);
    render(scene, cam, 480, 300, `/tmp/shots/cat-${n}-${k}.png`);
  }
}
