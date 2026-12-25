// The record of his escapes: everything worth remembering from one visit to the next. Kept on this device, in the browser's storage.
// The game calls note() about once a second and the record picks up whatever is new, so nothing else has to report to it.
// While the game plays itself nothing goes in. The page shows it all in record-ui.js.
import { ATTEMPTS } from './attempts.js';
import { JUDGE_AT } from './lines.js';
import { CRIMES } from './mischief-lines.js';
import { KEEPSAKES } from './keepsakes.js';
import { MEDALS } from './medals.js';

const KEY = 'minuit-record';
const blank = () => ({ v: 1, attempt: 0, plans: {}, judged: {}, called: [], mischief: [], found: [], worn: [], poses: [], by: {}, pigeons: 0, stared: 0, duels: 0, marcel: '', moans: 0, medals: {} });   // marcel: what he did last time, 'won' or 'lost'
const heard = new Set();
let marks = new WeakMap();   // how much of each go has been written down already

export const record = {
  data: blank(),
  load(text) {
    const d = blank(); let s = null; try { s = JSON.parse(text ?? localStorage.getItem(KEY)); } catch { }
    if (s && typeof s === 'object') for (const k in d) if (s[k] != null && typeof s[k] === typeof d[k] && Array.isArray(s[k]) === Array.isArray(d[k])) d[k] = s[k];
    record.data = d; marks = new WeakMap(); return record;
  },
  has: (list) => new Set(list === 'judged' ? Object.keys(record.data.judged) : record.data[list]),
  damage: () => record.data.mischief.reduce((t, k) => t + (CRIMES[k] || 0), 0),
  onMedal(fn) { heard.add(fn); },

  // Adds to one of the lists. True if anything in it was new.
  add(list, keys) { const L = record.data[list], more = [...new Set(keys)].filter(k => !L.includes(k)); L.push(...more); return more.length > 0; },
  // Whatever has happened in this go since last time.
  note(game) {
    const S = game.stats, D = record.data; if (!S) return;
    const m = marks.get(S) || { judged: new Set(), called: new Set(), mischief: new Set(), by: 0, pigeons: 0, stared: 0, duels: 0, moans: 0 }; marks.set(S, m);
    const quiet = game.watch; let news = false;
    for (const k of ['called', 'mischief']) { const more = [...S[k]].filter(x => !m[k].has(x)); more.forEach(x => m[k].add(x)); if (!quiet && more.length) news = record.add(k, more) || news; }
    for (const k of S.judged) if (!m.judged.has(k)) { m.judged.add(k); if (!quiet && !D.judged[k]) { D.judged[k] = game.levelId; news = true; } }
    for (const k of ['pigeons', 'stared', 'duels', 'moans']) { const n = (S[k] || 0) - m[k]; m[k] += n; if (!quiet && n > 0) { D[k] += n; news = true; } }
    if (S.marcel !== m.marcel) { m.marcel = S.marcel; if (!quiet && S.marcel) { D.marcel = S.marcel; news = true; } }
    for (const who of S.by.slice(m.by)) if (!quiet) { D.by[who] = (D.by[who] || 0) + 1; news = true; } m.by = S.by.length;
    if (quiet) return;
    const L = game.cat?.look || {}, on = ['hat', 'scarf'].filter(s => L[s]).map(s => `${s}:${L[s].split(':')[0]}`); news = record.add('worn', on) || news;
    if (game.attempt > D.attempt) { D.attempt = game.attempt; news = true; }
    if (news) record.save();
  },
  find(id) { if (record.add('found', [id])) record.save(); },
  // An escape is over. Gives back the medals won since it began.
  finish(plan, { secs, spotted, attempt, watched }) {
    if (watched) return [];
    const p = record.data.plans[plan.id] ||= { done: 0, best: 0, unseen: 0, first: attempt };
    p.done++; p.last = attempt; if (!p.best || secs < p.best) p.best = secs; if (!spotted) p.unseen++;
    record.save(); const won = record.fresh; record.fresh = []; return won;
  },
  fresh: [],

  save() {
    for (const m of MEDALS) if (!record.data.medals[m.id]) { const [n, of] = m.have(record); if (n >= of) { record.data.medals[m.id] = Date.now(); record.fresh.push(m); heard.forEach(f => f(m)); } }
    try { localStorage.setItem(KEY, JSON.stringify(record.data)); } catch { }
  },

  // How an escape stands: the paw marks beside its name. Only what that escape has to offer is counted.
  marks(plan) {
    const D = record.data, p = D.plans[plan.id], here = (id) => plan.levels.includes(id);
    const things = plan.levels.reduce((n, id) => n + (JUDGE_AT[id] || 0), 0), lost = KEEPSAKES.filter(k => here(k.level));
    const judged = Object.values(D.judged).filter(here).length, found = lost.filter(k => D.found.includes(k.id)).length;
    return [
      { name: 'Carried home', n: p?.done ? 1 : 0, of: 1 }, { name: 'Not spotted once', n: p?.unseen ? 1 : 0, of: 1 },
      things && { name: 'French things judged', n: Math.min(judged, things), of: things }, lost.length && { name: 'Bits of Yorkshire found', n: found, of: lost.length },
    ].filter(Boolean).map(m => ({ ...m, done: m.n >= m.of }));
  },
  plans: ATTEMPTS,
};
record.load();
