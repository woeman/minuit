// What the page shows during the duel (js/life/duel.js): Pépin's patience, Marcel's dignity, a hint, and the name of each round.
const $ = (s) => document.querySelector(s);
const PAW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12.2c-3 0-5.6 2.7-5.6 5.2 0 1.9 1.4 2.9 3 2.9 1.1 0 1.7-.5 2.6-.5s1.5.5 2.6.5c1.6 0 3-1 3-2.9 0-2.5-2.6-5.2-5.6-5.2z"/><circle cx="5" cy="11.3" r="2.1"/><circle cx="9.3" cy="6.8" r="2.2"/><circle cx="14.7" cy="6.8" r="2.2"/><circle cx="19" cy="11.3" r="2.1"/></svg>';
const TOUCH = { E: 'Slap', M: 'Moan', Q: 'Dash', Space: 'Jump' };   // the same thing on a phone's buttons
let cardT = 0, label = null;

// s: { patience, of, dignity: [one for each round, from 0 to 1], tip: { text, key }, card: [French name, English name] }, or null when it is over
export function showDuel(s) {
  const el = $('#duel'), act = $('[data-btn="act"]'), touch = document.body.classList.contains('touch');
  document.body.classList.toggle('duelling', !!s); label ??= act.textContent; act.textContent = s ? 'Slap' : label;
  for (const b of document.querySelectorAll('[data-btn]')) b.classList.toggle('now', !!s?.tip?.key && TOUCH[s.tip.key] === b.textContent);
  if (!s) { clearTimeout(cardT); el.querySelector('.card').classList.remove('on'); return; }
  const paws = el.querySelector('.paws'); if (paws.children.length !== s.of) paws.innerHTML = PAW.repeat(s.of);
  [...paws.children].forEach((p, i) => p.classList.toggle('gone', i >= s.patience)); paws.setAttribute('aria-label', `${s.patience} of ${s.of}`);
  el.querySelectorAll('.bars span').forEach((b, i) => { b.hidden = i >= s.dignity.length; b.style.setProperty('--left', s.dignity[i] ?? 0); });
  const tip = el.querySelector('.tip'); tip.classList.toggle('on', !!s.tip); if (s.tip) { const k = tip.querySelector('kbd'); const there = !touch || [...document.querySelectorAll('[data-btn]')].some(b => b.textContent === TOUCH[s.tip.key]); k.textContent = touch ? TOUCH[s.tip.key] || '' : s.tip.key || ''; k.hidden = !s.tip.key || !there; tip.querySelector('span').textContent = s.tip.text; }
  if (s.card) {
    const c = el.querySelector('.card'); c.querySelector('b').textContent = s.card[0]; c.querySelector('span').textContent = s.card[1];
    c.classList.add('on'); clearTimeout(cardT); cardT = setTimeout(() => c.classList.remove('on'), 1400);
  }
}
