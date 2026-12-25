// The running tally of what he has done to France this evening. Everything he does for the fun of it is worth something,
// and doing the next thing soon after the last one multiplies it. It is only for show: nothing is locked behind it.
const SOON = 9, MOST = 5, KEY = 'minuit-havoc';
export const RANKS = [[0, 'House-trained'], [150, 'A bit mardy'], [500, 'Right nuisance'], [1200, 'Proper menace'], [2500, 'National emergency'], [4500, 'Yorkshire’s finest']];
export const rank = (n) => RANKS.filter(r => n >= r[0]).at(-1)[1];
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

export class Havoc {
  constructor(game) { this.game = game; this.reset(); }
  reset() { this.total = 0; this.chain = 0; this.left = 0; this.done = new Set(); this.scare = 0; this.game.ui.havoc?.(null); }
  // once: something that only counts the first time, by name.
  add(label, points, once) {
    if (this.game.watch || once && this.done.has(once)) return; if (once) this.done.add(once);
    this.chain = this.left > 0 ? Math.min(MOST, this.chain + 1) : 1; this.left = SOON; const n = Math.round(points * this.chain); this.total += n;
    this.game.ui.havoc?.({ label, points: n, chain: this.chain, total: this.total });
  }
  update(dt) {
    if (this.left > 0 && (this.left -= dt) <= 0) this.chain = 0;
    // a close one: somebody nearly had him, and then he was gone
    const S = this.game.senses; if (S.worst > .78) this.scare = 1; else if (this.scare && S.worst < .3 && !S.hunted) { this.scare = 0; this.add('Close one', 40); }
  }
  scared() { this.scare = 0; }
  finish(plan) { const all = load(), was = all[plan] || 0, best = this.total > was; if (best) { all[plan] = this.total; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { } } return { total: this.total, rank: rank(this.total), best: best && was > 0, was }; }
}
