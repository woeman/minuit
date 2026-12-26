// For shoot.mjs: when Minuit has its first picture, and what is going on in it.
window.__ready = () => { const G = window.minuit; return !!G && (location.search.includes('watch') ? !!G.show && !G.show.going && G.show.told : !G.loading && !!G.level); };
window.__note = () => { const G = window.minuit, S = G?.show, p = G?.player.pos; return p ? `${G.levelId} ${G.mode} ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)} ${S ? `${S.list[S.i]} ${S.t.toFixed(0)} s, ${S.cam.name}` : ''}${G.level?.hiding?.in ? ' hidden' : ''}` : ''; };
const heard = []; window.addEventListener('DOMContentLoaded', () => { setInterval(() => { for (const m of window.watchSaid || []) if (!heard.includes(m)) { heard.push(m); console.log('[watch] told: ' + JSON.stringify(m)); } }, 500); });
// While a place is being built it paints its sky and its shadows off the screen: those are wanted.
let calm = 0; window.__busy = () => { const G = window.minuit, now = window.__now(); if (!G || G.loading || G.show?.going) calm = now + 2; return now < calm; };
