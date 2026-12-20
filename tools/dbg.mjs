// Prints each autopilot step as watch-me-play runs, for debugging routes. Usage: node tools/dbg.mjs [seconds]
import { Game } from '../js/game.js';
import { Input } from '../js/input.js';
const ui = new Proxy({}, { get: (t, k) => k === 'fade' ? (v, d, cb) => cb && setTimeout(cb, 0) : k === 'caught' ? (i, done) => { console.log('CAUGHT by', i.who); setTimeout(done, 0); } : k === 'level' ? id => console.log('== level', id) : () => { } });
const G = new Game({ ui, input: new Input(), low: true });
G.start(true); await new Promise(r => setTimeout(r, 5));
let lastI = -1, lastL = null;
const secs = +(process.argv[2] || 60);
for (let f = 0; f < 30 * secs; f++) {
  G.update(1 / 30);
  if (G.autopilot && (G.autopilot.i !== lastI || G.levelId !== lastL)) { lastI = G.autopilot.i; lastL = G.levelId; const s = G.autopilot.steps[lastI]; console.log((f / 30).toFixed(1), G.levelId, 'step', lastI, JSON.stringify(s && (s.go || s.jump || s.wait || s.act || (s.fn ? 'fn' : s.until ? 'until' : '?'))), 'pos', G.player.pos.toArray().map(v => v.toFixed(2)).join(','), G.mode); }
  if (f % 10 === 0) await new Promise(r => setTimeout(r, 0));
}
process.exit(0);
