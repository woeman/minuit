// Watch-me-play from the address, and talking to a page that shows it in a frame (Will's TV channel).
//   ?watch=1            it starts by itself      &style=tour|prowl|menace|moonlight      &tv=1  inside the channel: no buttons, no sound
//   &chapter=toits      only that place          &seed=7  the same choices every time
const HOME = 'https://woeman.github.io';
const Q = typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.search);
export const asked = { watch: Q.get('watch') === '1', style: Q.get('style'), tv: Q.get('tv') === '1', chapter: Q.get('chapter'), seed: Q.get('seed') };

const framed = typeof window !== 'undefined' && window.parent !== window;
const friends = typeof location === 'undefined' ? [] : [HOME, location.origin];
const to = typeof document !== 'undefined' && friends.find(o => document.referrer.startsWith(o + '/')) || (typeof location === 'undefined' ? HOME : location.origin);
export function tell(event, more = {}) {
  const said = { app: 'watch', event, ...more };
  if (framed) try { window.parent.postMessage(said, to); } catch { }
  (globalThis.watchSaid ||= []).push(said);
}
// fn('play') or fn('pause'), when the channel says so.
export function hear(fn) {
  if (framed) addEventListener('message', e => { if (e.source === window.parent && friends.includes(e.origin) && e.data?.app === 'watch' && ['play', 'pause'].includes(e.data.do)) fn(e.data.do); });
}

// Something broke: the channel moves on to something else.
let broke = false;
export function failed(reason) { if (broke) return; broke = true; tell('failed', { game: 'minuit', reason: String(reason || 'stopped').slice(0, 200) }); }
if (asked.watch && typeof addEventListener !== 'undefined') { addEventListener('error', e => { if (e.message) failed(e.message); }); addEventListener('unhandledrejection', e => failed(e.reason?.message || e.reason)); }

// While the game plays itself nothing is kept on the device: not a score, not a setting, not a hat. Returns a function that puts that right again.
export function keepNothing() {
  if (typeof Storage === 'undefined') return () => { };
  const S = Storage.prototype, { setItem, removeItem, clear } = S; S.setItem = S.removeItem = S.clear = function () { };
  return () => Object.assign(S, { setItem, removeItem, clear });
}

// Asked for in the address: from before anything else has been read, and for good.
export const kept = asked.watch ? keepNothing() : null;
