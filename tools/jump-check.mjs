// Jumps Pépin up, down, along and from awkward spots, without a browser, and fails if a paw goes
// into the floor or furniture, or if any joint skips from one place to another.
// Run: node tools/jump-check.mjs   (after tools/sync.sh, from /tmp/mt)
import * as THREE from 'three';
import { Cat } from '../js/cat.js';
import { Player } from '../js/player.js';
import { World } from '../js/world.js';

const dt = 1 / 240;
let bad = 0;
// at: [x, y, z, facing], box: the furniture, to: an exact target (otherwise the jump key), run: a direction held
function check(name, { at, box, to, run, end }) {
  const world = new World(); if (box) world.add(...box);
  const P = new Player(new Cat()); P.place(...at);
  const ctrl = (jump) => ({ x: 0, y: 0, jump, ...(run ? { world: run } : {}) });
  for (let i = 0; i < 120; i++) P.update(dt, ctrl(false), 0, world);
  if (to) P.jumpTo(new THREE.Vector3(...to));
  let prev = null, fastest = 0, lowest = 9;
  for (let i = 0; i < 400; i++) {
    P.update(dt, ctrl(!to && i === 0), 0, world);
    P.cat.root.updateMatrixWorld(true);
    const now = Object.values(P.cat.feet).map(f => P.cat.body.localToWorld(f.clone()));
    for (const p of now) lowest = Math.min(lowest, p.y - world.groundAt(p.x, p.z, p.y + .02, 0));
    now.push(P.cat.head.getWorldPosition(new THREE.Vector3()));
    if (prev) now.forEach((p, k) => { fastest = Math.max(fastest, p.distanceTo(prev[k]) / dt); });
    prev = now;
  }
  const ok = lowest > -.005 && fastest < 18 && !P.arc && Math.abs(P.pos.y - end) < .01;
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', name, `lowest paw ${lowest.toFixed(3)} m, fastest joint ${fastest.toFixed(1)} m/s, ends at ${P.pos.y.toFixed(2)} m`);
}

const bench = [[-.4, 0, 0], [.4, .45, .6]], tall = [[-.4, 0, 0], [.4, .9, .6]];
check('onto a bench', { at: [0, 0, -.35, 0], box: bench, end: .45 });
check('onto a cabinet', { at: [0, 0, -.4, 0], box: tall, end: .9 });
check('bench, nose against it', { at: [0, 0, -.11, 0], box: bench, end: .45 });
check('cabinet, nose against it', { at: [0, 0, -.11, 0], box: tall, end: .9 });
check('behind him', { at: [0, 0, -.2, 180], box: bench, to: [0, .45, .2], end: .45 });
check('down off a bench', { at: [0, .45, .2, 0], box: [[-.4, 0, -.4], [.4, .45, .35]], to: [0, 0, .75], end: 0 });
check('running leap', { at: [0, 0, 0, 0], run: { x: 0, z: 1 }, end: 0 });
check('hop on the spot', { at: [0, 0, 0, 0], end: 0 });
check('hop under a table', { at: [0, 0, 0, 0], box: [[-1, .42, -1], [1, .45, 1]], end: 0 });
process.exit(bad ? 1 : 0);
