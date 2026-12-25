// What the page shows of the havoc tally (havoc.js) and of a word of advice (guide.js).
const $ = (s) => document.querySelector(s);
let gone = 0, told = 0;
// s: { label, points, chain, total }, or null to clear it
export function showHavoc(s) {
  const e = $('#havoc'); clearTimeout(gone); if (!s) { e.classList.remove('on'); return; }
  e.querySelector('b').textContent = `${s.label}  +${s.points}`; e.querySelector('span').textContent = s.chain > 1 ? `${s.chain} in a row · havoc ${s.total}` : `havoc ${s.total}`;
  e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); gone = setTimeout(() => e.classList.remove('on'), 2600);
}
export function showNudge(text) { const e = $('#nudge'); e.textContent = text; e.classList.add('on'); clearTimeout(told); told = setTimeout(() => e.classList.remove('on'), 7000); }
