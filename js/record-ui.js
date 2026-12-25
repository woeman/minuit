// The record on the page: the map of his escapes, his medals, what he has found, and what it all cost. Also the note that slides in
// when a medal is won, and the paw marks beside each escape on the title screen. What it shows comes from record.js.
import { record } from './record.js';
import { MEDALS, NAMES } from './medals.js';
import { ATTEMPTS } from './attempts.js';
import { JUDGE, JUDGE_AT } from './lines.js';
import { CRIMES } from './mischief-lines.js';
import { KEEPSAKES } from './keepsakes.js';
import { FINDS, POSTCARD } from './lines-keepsakes.js';
import { NAME } from './lines-cilla.js';
import { PLACES, BILL, RECORD } from './record-words.js';
import { drawMap, reached } from './record-map.js';
import { album } from './album.js';
import { postcard } from './coach.js';

const $ = (s) => document.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const euros = (n) => n.toLocaleString('en-GB') + ' €';
export const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const PAW = '<svg viewBox="0 0 20 20" aria-hidden="true"><ellipse cx="10" cy="13.4" rx="4.6" ry="3.8"/><ellipse cx="3.9" cy="9" rx="1.9" ry="2.5"/><ellipse cx="7.7" cy="5" rx="1.9" ry="2.7"/><ellipse cx="12.3" cy="5" rx="1.9" ry="2.7"/><ellipse cx="16.1" cy="9" rx="1.9" ry="2.5"/></svg>';
export const paws = (plan) => { const m = record.marks(plan), n = m.filter(x => x.done).length; return `<span class="paws" role="img" aria-label="${n} of ${m.length} done">${m.map(x => `<i class="${x.done ? 'on' : ''}">${PAW}</i>`).join('')}</span>`; };

// A brass medal on a ribbon.
export function medal(m, won) {
  const n = m.ribbon.length, w = 26 / (n * 2 - 1), stripes = Array.from({ length: n * 2 - 1 }, (_, i) => `<rect x="${(19 + i * w).toFixed(2)}" y="0" width="${(w + .2).toFixed(2)}" height="30" fill="${m.ribbon[i < n ? i : n * 2 - 2 - i]}"/>`).join('');
  return `<svg class="medal${won ? ' won' : ''}" viewBox="0 0 64 82" aria-hidden="true"><g class="ribbon">${stripes}<path d="M19 0h26v30H19z" fill="url(#mSheen)"/></g><path class="bar" d="M16 27h32v5H16z"/><path class="loop" d="M32 31v5"/><circle class="disc" cx="32" cy="57" r="22"/><circle class="rim" cx="32" cy="57" r="18.5"/><g transform="translate(20 45)"><path class="cut" d="${m.glyph}"/><path class="glyph" d="${m.glyph}"/></g></svg>`;
}
const DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="mSheen" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".35" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient><radialGradient id="mBrass" cx=".35" cy=".28" r=".9"><stop offset="0" stop-color="#f7e3a8"/><stop offset=".45" stop-color="#cfa64e"/><stop offset="1" stop-color="#7d5a1e"/></radialGradient></defs></svg>';

export function setupRecord({ play, back, mirror, sound, watching }) {
  const el = $('#record'); let tab = 'map', picked = null, shown = null, card = null;
  document.body.insertAdjacentHTML('beforeend', DEFS);

  // ---------- the map ----------
  const place = (id) => PLACES[id] || ATTEMPTS.find(a => a.levels.includes(id))?.name || id;
  function drawPlan() {
    const a = ATTEMPTS.find(x => x.id === picked), p = record.data.plans[a.id], way = reached(a.id), photo = album.found().find(x => x.kind === 'home' && x.plan === a.id);
    const said = !p ? RECORD.untried : RECORD.tried[(ATTEMPTS.indexOf(a) + p.done) % RECORD.tried.length];
    $('#recPlan').innerHTML = `${photo ? `<div class="polaroid"><img src="${photo.photo}" alt="Théo and Pépin on the sofa"><span class="date" lang="fr">${new Date(photo.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</span></div>` : ''}
      <div class="what"><h3>${esc(a.name)}</h3><p class="his">${said}</p>
      ${p ? `<p class="facts"><b>${p.done}</b> ${p.done === 1 ? 'go' : 'goes'} · best time <b>${clock(p.best)}</b> · got <b>${way.from.toFixed(1)} km</b></p>` : ''}
      <ul class="marks">${record.marks(a).map(m => `<li class="${m.done ? 'on' : ''}">${PAW}<span>${m.name}</span>${m.of > 1 ? `<b>${m.n}/${m.of}</b>` : ''}</li>`).join('')}</ul>
      <button class="big" data-go="${a.id}">${p ? 'Have another go' : 'Have a go'}</button></div>`;
  }
  function drawRoads() {
    const been = new Set(ATTEMPTS.filter(a => record.data.plans[a.id]?.done).map(a => a.id)), near = Math.min(...ATTEMPTS.filter(a => been.has(a.id)).map(a => reached(a.id).left));
    $('#recMap').innerHTML = `<p class="his">${RECORD.map(been.size, near)}</p><div class="desk"><div class="sheet">${drawMap(been, picked)}</div><div class="side"><div class="roads" role="radiogroup" aria-label="Escapes">${ATTEMPTS.map(a => `<button role="radio" aria-checked="${a.id === picked}" data-plan="${a.id}">${esc(a.name)}${paws(a)}</button>`).join('')}</div><div id="recPlan"></div></div></div>`;
    drawPlan();
  }

  // ---------- medals ----------
  function drawMedals() {
    const D = record.data, n = MEDALS.filter(m => D.medals[m.id]).length;
    $('#recMedals').innerHTML = `<p class="his">${RECORD.medals(n, MEDALS.length)}</p><ul class="case">${MEDALS.map(m => { const won = D.medals[m.id], [a, of] = m.have(record); return `<li class="${won ? 'won' : ''}">${medal(m, won)}<div><h3>${esc(m.name)}</h3><p>${esc(m.how)}</p>${won ? `<p class="his">${esc(m.say)}</p>` : of > 1 ? `<div class="bar"><i style="width:${Math.min(100, a / of * 100)}%"></i></div><small>${Math.min(a, of).toLocaleString('en-GB')} of ${of.toLocaleString('en-GB')}</small>` : ''}</div></li>`; }).join('')}</ul>`;
  }

  // ---------- bits of home ----------
  function drawFinds() {
    const got = record.has('found'), post = record.data.plans.quai?.done, n = KEEPSAKES.filter(k => got.has(k.id)).length;
    const tile = (on, img, name, words, where) => `<li class="${on ? 'on' : ''}"><div class="pic">${img}</div><div><h3>${on ? esc(name) : 'Not found yet'}</h3><small>${esc(where)}</small><p class="his">${esc(words)}</p></div></li>`;
    if (post && !card) try { card = postcard(NAME).children.map(c => c.material.map?.image?.toDataURL('image/jpeg', .85)); } catch { card = []; }
    $('#recFinds').innerHTML = `<p class="his">${RECORD.finds(n, KEEPSAKES.length)}</p><ul class="finds">${KEEPSAKES.map(k => { const w = FINDS[k.id], on = got.has(k.id); return tile(on, `<img src="art/record/${k.id}.webp" alt="" onerror="this.remove()">`, w.name, on ? w.say : w.clue, place(k.level)); }).join('')}${tile(post, card?.[0] ? `<img class="card" src="${card[0]}" alt="">` : '<i class="card"></i>', POSTCARD.name, post ? POSTCARD.say : POSTCARD.clue, 'The post')}</ul>`;
  }

  // ---------- the ledger ----------
  function drawLedger() {
    const D = record.data, by = Object.entries(D.by).sort((a, b) => b[1] - a[1]), crimes = Object.keys(CRIMES).filter(k => D.mischief.includes(k)), names = [...NAMES].filter(n => D.called.includes(n));
    const things = Object.keys(JUDGE).length, seen = Object.keys(D.judged).filter(k => JUDGE[k]), thing = (k) => JUDGE[k][0].replace(/^(Judge|Read) (the )?/, '');
    $('#recLedger').innerHTML = `<section class="wide"><h3>French things judged <span>${seen.length} of ${things}</span></h3><p class="his" id="recSaid">${RECORD.judged}</p>
      ${Object.keys(JUDGE_AT).map(id => { const here = seen.filter(k => D.judged[k] === id), left = JUDGE_AT[id] - here.length; return `<div class="row"><b>${esc(place(id))}</b><div>${here.map(k => `<button data-thing="${k}">${esc(thing(k))}</button>`).join('')}${left > 0 ? `<i>${here.length ? left + ' more' : left + ' to find'}</i>` : ''}</div></div>`; }).join('')}</section>
      <section><h3>What Théo’s called him <span>${names.length} of ${NAMES.size}</span></h3><p class="his">${RECORD.names}</p><p class="names">${names.map(n => `<b>${esc(n)}</b>`).join('')}${names.length < NAMES.size ? `<i>${NAMES.size - names.length} to come</i>` : ''}</p></section>
      <section class="bill"><h3>The bill <span>${crimes.length} of ${Object.keys(CRIMES).length}</span></h3><p class="his">${crimes.length ? RECORD.bill : RECORD.noBill}</p>${crimes.length ? `<table>${crimes.map(k => `<tr><td>${esc(BILL[k] || k)}</td><td>${CRIMES[k] ? euros(CRIMES[k]) : 'nowt'}</td></tr>`).join('')}<tr class="sum"><td>Owed</td><td>${euros(record.damage())}</td></tr></table>` : ''}</section>
      <section><h3>Who’s caught him <span>${by.reduce((t, x) => t + x[1], 0) || ''}</span></h3><p class="his">${by.length ? RECORD.by : RECORD.noBy}</p>${by.length ? `<table lang="fr">${by.map(([who, n]) => `<tr><td>${esc(who)}</td><td>${n}</td></tr>`).join('')}</table>` : ''}<button data-album>Open the photo album</button></section>`;
  }

  const DRAW = { map: drawRoads, medals: drawMedals, finds: drawFinds, ledger: drawLedger }, PANE = { map: '#recMap', medals: '#recMedals', finds: '#recFinds', ledger: '#recLedger' };
  function setTab(t) {
    tab = t; el.querySelectorAll('.tabs button').forEach(b => { b.classList.toggle('sel', b.dataset.tab === t); b.setAttribute('aria-selected', b.dataset.tab === t); });
    for (const k in PANE) $(PANE[k]).classList.toggle('hidden', k !== t);
    DRAW[t](); el.querySelector('.body').scrollTop = 0;
  }
  function pick(id, focus) { picked = id; drawRoads(); if (focus) el.querySelector(`.roads [data-plan="${id}"]`)?.focus(); }
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-tab],[data-plan],[data-go],[data-thing],[data-album]'); if (!b) return; const d = b.dataset;
    if (d.tab) setTab(d.tab); else if (d.plan) pick(d.plan, b.tagName === 'BUTTON'); else if (d.go) { close(true); play(d.go); }
    else if (d.thing) { $('#recSaid').textContent = JUDGE[d.thing][1]; el.querySelectorAll('[data-thing]').forEach(x => x.classList.toggle('sel', x === b)); } else { close(true); mirror('album'); }
  });
  $('#bRecordOut').onclick = () => close();
  const close = (gone) => { el.classList.add('hidden'); if (!gone) back(shown); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !el.classList.contains('hidden')) { e.stopImmediatePropagation(); close(); } }, true);

  // ---------- the note when a medal is won ----------
  const queue = []; let busy = false;
  const next = () => {
    const m = queue.shift(), t = $('#won'); if (!m) { busy = false; return; } busy = true;
    t.innerHTML = `${medal(m, true)}<div><b>${esc(m.name)}</b><span>${esc(m.how)}</span></div>`; t.classList.add('on'); sound('medal');
    setTimeout(() => { t.classList.remove('on'); setTimeout(next, 450); }, 3600);
  };
  record.onMedal(m => { if (watching() || !$('#end').classList.contains('hidden')) return; queue.push(m); if (!busy) next(); });

  // Photos already in the album count, and so does everybody who ever took one.
  const photos = () => { if (record.add('poses', album.poses().map(p => p.pose))) record.save(); };
  album.onChange(photos);
  album.load().then(() => {
    if (!Object.keys(record.data.by).length) for (const p of album.found()) if (p.kind === 'found' && p.who) record.data.by[p.who] = (record.data.by[p.who] || 0) + 1;
    photos(); if (!el.classList.contains('hidden')) DRAW[tab]();
  });

  return {
    open(from, plan, t = 'map') { shown = from; picked = plan; el.classList.remove('hidden'); setTab(t); },
    tally: () => `${MEDALS.filter(m => record.data.medals[m.id]).length} of ${MEDALS.length}<i> medals</i>`,
    // the medals an escape has just earned, for the last screen
    gains: (list) => list.map(m => `<li>${medal(m, true)}<div><b>${esc(m.name)}</b><span>${esc(m.say)}</span></div></li>`).join(''),
  };
}
