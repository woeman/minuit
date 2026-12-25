// Plays the whole mission in "watch me play" mode without a browser, to check every level can be finished.
// Run: node tools/sim.mjs [bus|quai|metro|boulangerie|gare|toits]   (after tools/sync.sh, from /tmp/mt)
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';
const log = [];
let pendingCaught = null, ended = null;
const ui = {
  say(l) { if (l) log.push(`  ${l.who}: ${l.text}${l.sub ? `  (${l.sub})` : ''}`); }, objective(o) { if (o) log.push(`  [${o}]`); }, prompt() { }, meter() { }, door() { },
  fade(v, d, cb) { if (cb) setTimeout(cb, 0); }, cut() { }, watch() { }, level(id) { log.push(`== level ${id} at ${G.time.toFixed(1)}s`); },
  mirror(on) { log.push(`  mirror ${on}`); }, mirrorPose() { },
  caught(info, done) { log.push(`  !! caught by ${info.who} (${G.levelId}) at ${G.time.toFixed(1)}s`); pendingCaught = done; },
  end(info) { ended = info; log.push(`== END at ${G.time.toFixed(1)}s caught=${info.caught}`); },
};
const G = new Game({ ui, input: new Input(), low: true });
G.start(true, process.argv[2] || 'bus');
await new Promise(r => setTimeout(r, 5));
const dt = 1 / 30;
let t = 0, lastLevel = null, stuck = 0, lastPos = null;
const posLog = [];
while (t < 700 && !ended) {
  G.update(dt); t += dt;
  if (pendingCaught) { const d = pendingCaught; pendingCaught = null; d(); }
  await null;
  if (Math.round(t * 30) % 30 === 0) { await new Promise(r => setTimeout(r, 0)); posLog.push(`${t.toFixed(0)} ${G.levelId} ${G.mode} p=(${G.player.pos.x.toFixed(2)},${G.player.pos.y.toFixed(2)},${G.player.pos.z.toFixed(2)}) step=${G.autopilot?.i}`); }
}
console.log(log.join('\n'));
if (!ended) console.log(posLog.slice(-25).join('\n'));
process.exit(0);
