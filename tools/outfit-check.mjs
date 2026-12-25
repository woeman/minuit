// Checks the wardrobe without a browser: every hat and scarf goes on in every pose, the scarf's ends keep their length and stay
// off the floor, his fur comes back when he takes things off, and every pose and garment has its words.
// Run: node tools/outfit-check.mjs   (after tools/sync.sh, from /tmp/mt)
import * as THREE from 'three';
import { Cat, POSES, MIRROR_POSES } from '../js/cat.js';
import { WARDROBE } from '../js/outfits.js';
import { DRESSING, SNAPS } from '../js/lines.js';

let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const cat = new Cat(), world = new THREE.Scene(); world.add(cat.root);
const fur = () => { let sum = 0; cat.root.traverse(o => { const a = o.isSkinnedMesh && o.geometry.attributes, A = a && (a.root ? a.kind : a.fur); if (A) for (let i = 0; i < A.count; i++) sum += A.getX(i); }); return sum; };
cat.setLook({ hat: 'cap:grey', scarf: 'wool:rose' }); const pressed = fur(); cat.setLook({ hat: null, scarf: null }); const free = fur();
const ids = (slot) => WARDROBE[slot].flatMap(k => (k.colours || []).map(c => [`${k.key}:${c.key}`, c, k]));
for (const slot of ['hat', 'scarf']) for (const [id, c, k] of ids(slot)) { cat.setLook({ hat: null, scarf: null, [slot]: id }); cat.update(1 / 30); check(c.fr && DRESSING[k.key]?.length && cat.model.outfit[slot], `${slot} ${id}`); }
cat.setLook({ hat: 'beret:red', scarf: 'theo:red' });
let long = 0, low = 1, lost = 0, where = '';
for (const p of Object.keys(POSES)) {
  cat.setPose(p, 6);
  for (let i = 0; i < 60; i++) {
    cat.root.position.x += p === 'stand' ? .04 : 0; cat.update(1 / 30, { speed: p === 'stand' ? 1.2 : 0 });
    for (const e of cat.model.outfit.scarf.ends) { let l = 0; for (let j = 1; j < e.p.length; j++) l += e.p[j].distanceTo(e.p[j - 1]); if (!(l < 1e3)) lost++; if (l / e.E.len > long) { long = l / e.E.len; where = p; } if (cat.model.uniforms.uFloor.value > -1) low = Math.min(low, ...e.p.slice(2).map(q => q.y)); }
  }
}
check(!lost && long < 1.35, `scarf ends stretch to ${long.toFixed(2)} of their length at most (${where})`);
check(low > -.001, `scarf ends stay above the floor (${low.toFixed(3)} m)`);
cat.root.position.set(40, 3, -20); cat.update(1 / 30); check(cat.model.outfit.scarf.ends.every(e => e.p.every(q => q.distanceTo(cat.root.position) < .6)), 'put down somewhere else, his scarf comes too');
cat.setLook({ hat: null, scarf: null }); check(pressed < free * .97 && Math.abs(fur() - free) < 1e-6 * free, 'fur lies flat under his things, and comes back');
check(MIRROR_POSES.every(([k]) => SNAPS[k]?.fr && SNAPS[k].en && SNAPS[k].back), 'every pose has a caption');
process.exit(bad ? 1 : 0);
