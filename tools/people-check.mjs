// Sends people for walks without a browser and fails if they set off or stop dead, overshoot, moonwalk, or if a foot that is down slides.
// Run: node tools/people-check.mjs   (after tools/sync.sh, from /tmp/mt)
import { Human, PEOPLE } from '../js/human.js';

let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const dt = 1 / 60, diff = (a, b) => Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
function walk(name, secs, path, { walk = 1.25, yaw = 0, face = null, end = path.at(-1) } = {}) {
  const h = new Human(PEOPLE.owner), p = h.root.position; h.walk = walk; h.yaw = yaw; h.faceTo = face; h.setPath(path.map(([x, z, more]) => ({ x, z, ...more })));
  let v = { x: 0, z: 0 }, push = 0, slide = 0, back = 0, both = 0, steps = 0, done = 0, far = 0;
  for (let t = 0; t < secs; t += dt) {
    const x = p.x, z = p.z, was = ['L', 'R'].map(s => ({ ...h.steps[s] })); h.update(dt); h.steps.update(dt, { sit: false, reach: .4, amp: 1, S: 1 });
    const u = { x: (p.x - x) / dt, z: (p.z - z) / dt }, s = Math.hypot(u.x, u.z); push = Math.max(push, Math.hypot(u.x - v.x, u.z - v.z) / dt); v = u;
    if (s > .4) back = Math.max(back, diff(h.yaw, Math.atan2(u.x, u.z)));
    ['L', 'R'].forEach((k, i) => { const f = h.steps[k], o = was[i]; if (o.t >= 1 && f.t >= 1 && t > dt * 2) slide = Math.max(slide, Math.hypot(f.x - o.x, f.z - o.z)); if (o.t >= 1 && f.t < 1) steps++; if (f.t >= 1) far = Math.max(far, Math.hypot(f.x - p.x, f.z - p.z)); });
    if (h.steps.L.t < 1 && h.steps.R.t < 1) both++; if (!done && !h.path.length) done = t;
  }
  const off = Math.hypot(p.x - end[0], p.z - end[1]);
  check(off < .03 && push < 9 && slide < 1e-9 && !both && back < 1.2 && far < .75 && steps > 1 && (!path.length || done), `${name}: ${steps} steps, there after ${done.toFixed(1)} s and ${(off * 100).toFixed(1)} cm out, hardest push ${push.toFixed(1)} m/s², furthest foot ${far.toFixed(2)} m, never more than ${(back * 57.3).toFixed(0)}° off the way he is facing`);
}
walk('straight on', 6, [[0, 4]]);
walk('slowly', 8, [[0, 2]], { walk: .55 });
walk('in a hurry', 5, [[0, 5]], { walk: 1.9 });
walk('round corners', 9, [[0, 2], [2, 2], [2, 0]]);
walk('about turn', 5, [[0, -2]]);
walk('with a wait', 8, [[0, 1.5, { wait: 1, face: 90 }], [1.5, 1.5, { face: 180 }]]);
walk('turning on the spot', 4, [], { face: 2.8, end: [0, 0] });
console.log(bad ? `${bad} failed` : 'all well'); process.exit(bad ? 1 : 0);
