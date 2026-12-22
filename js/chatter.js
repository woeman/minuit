// Where the extra lines are heard. A line with x/z waits until Pépin is close.
// A line with `at` is spoken once that many seconds have passed in the level.
// Both kinds wait for a free subtitle slot, so they do not pile up.

export const CHATTER = {
  home: [
    { key: 'pep01', x: 4.9, z: 5.6, r: 1.3, watchAt: 12 },
    { key: 'pep04', x: 0.7, z: 0.8, r: .8, watchAt: 13 },
    { key: 'pep05', x: 2.1, z: 1.2, r: .8, watchAt: 14 },
    { key: 'pep07', x: 5.15, z: 3.05, r: .8, watchAt: 15 },
    { key: 'pep10', x: 3.0, z: 0.75, r: .7, watchAt: 16 },
    { key: 'pep14', x: 1.8, z: 3.9, r: .8, watchAt: 17 },
    { key: 'pep15', x: 5.1, z: 1.05, r: .75, watchAt: 18 },
    { key: 'pep18', x: 2.5, z: 2.9, r: .9, watchAt: 19 },
    { key: 'pep02', x: 1.4, z: 6.9, r: .9, watchAt: 20 },
    { key: 'pep03', x: 1.8, z: 5.6, r: .9, watchAt: 21 },
    { key: 'pep08', x: 2.5, z: 7.15, r: .8, watchAt: 22 },
    { key: 'pep06', x: 6.5, z: 2.6, r: .8, watchAt: 23 },
    { key: 'pep13', x: 6.9, z: 3.15, r: .75, watchAt: 24 },
    { key: 'pep11', x: 9.7, z: 6.3, r: .9, watchAt: 25 },
    { key: 'pep16', x: 9.2, z: 7.15, r: .75, watchAt: 26 },
    { key: 'pep17', x: 7.9, z: 6.6, r: .7, watchAt: 27 },
    { key: 'pep09', x: 4.15, z: 7.0, r: .7, watchAt: 28 },
    { key: 'pep12', x: 6.15, z: 7.35, r: .7, watchAt: 29 },
    { key: 'pep19', x: 4.4, z: 7.35, r: .7, watchAt: 30 },
    { key: 'pep20', x: 5.2, z: 7.15, r: .8, watchAt: 31 },
  ],
  lobby: [
    { key: 'pep28', x: -1.0, z: 8.6, r: 1.1, watchAt: 8 },
    { key: 'pep21', x: 0.2, z: 10.1, r: .9, watchAt: 9 },
    { key: 'pep24', x: -0.7, z: 10.6, r: .9, watchAt: 10 },
    { key: 'pep25', x: 1.7, z: 8.0, r: .8, watchAt: 11 },
    { key: 'pep22', x: -2.3, z: 4.3, r: .8, watchAt: 15 },
    { key: 'pep26', x: -1.9, z: 3.3, r: .8, watchAt: 17 },
    { key: 'pep27', x: 1.2, z: 4.6, r: .85, watchAt: 19 },
    { key: 'pep23', x: -0.2, z: 5.2, r: 1.0, watchAt: 21 },
    { key: 'pep30', x: -0.4, z: 2.4, r: 1.0, watchAt: 23 },
    { key: 'pep29', x: -0.4, z: 1.0, r: .9, watchAt: 25 },
    { key: 'ppl16', at: 11 },
    { key: 'ppl13', at: 14 },
    { key: 'ppl15', at: 18 },
    { key: 'ppl14', at: 21 },
    { key: 'ppl17', at: 23 },
    { key: 'ppl18', at: 32 },
    { key: 'ppl21', at: 34 },
    { key: 'ppl19', at: 37 },
    { key: 'ppl20', at: 38 },
    { key: 'ppl22', at: 39 },
    { key: 'ppl56', at: 42 },
    { key: 'ppl07', at: 7 },
    { key: 'ppl10', at: 12 },
    { key: 'ppl12', at: 18 },
    { key: 'ppl08', at: 24 },
    { key: 'ppl11', at: 28 },
    { key: 'ppl09', at: 34 },
    { key: 'ppl55', at: 40 },
    { key: 'ear11', at: 9 },
    { key: 'ear12', at: 16 },
    { key: 'ear26', at: 22 },
    { key: 'ear01', at: 6 },
    { key: 'ear02', at: 14 },
    { key: 'ear27', at: 30 },
  ],
  street: [
    { key: 'pep31', x: -4.5, z: -0.6, r: 1.2, watchAt: 4 },
    { key: 'pep40', x: -3.2, z: -1.4, r: 1.1, watchAt: 5 },
    { key: 'pep34', x: -6.5, z: -2.5, r: .9, watchAt: 6 },
    { key: 'pep35', x: -8.0, z: -2.5, r: .9, watchAt: 8 },
    { key: 'pep36', x: -1.6, z: -1.3, r: .9, watchAt: 9 },
    { key: 'pep32', x: 2.6, z: -1.2, r: .9, watchAt: 11 },
    { key: 'pep33', x: 6.3, z: -1.5, r: .9, watchAt: 13 },
    { key: 'pep38', x: 1.0, z: -3.2, r: .8, watchAt: 15 },
    { key: 'pep39', x: 4.0, z: -3.6, r: .8, watchAt: 17 },
    { key: 'pep37', x: 9.2, z: -2.9, r: .9, watchAt: 19 },
    { key: 'ppl23', at: 5 },
    { key: 'ppl24', at: 8 },
    { key: 'ppl27', at: 11 },
    { key: 'ppl25', at: 14 },
    { key: 'ppl28', at: 6.5 },
    { key: 'ppl29', at: 9.5 },
    { key: 'ppl31', at: 12.5 },
    { key: 'ppl30', at: 16 },
    { key: 'ppl32', at: 18 },
    { key: 'ear03', at: 4 },
    { key: 'ear04', at: 7 },
    { key: 'ear24', at: 10 },
    { key: 'ear30', at: 13 },
    { key: 'ear05', at: 7.5 },
    { key: 'ear06', at: 11.5 },
    { key: 'ear28', at: 15 },
    { key: 'ear07', at: 9 },
    { key: 'ear08', at: 17 },
    { key: 'ear09', at: 5.5 },
    { key: 'ear10', at: 12 },
    { key: 'ear25', at: 19 },
    { key: 'ear13', at: 8.5 },
    { key: 'ear14', at: 14.5 },
    { key: 'ear15', at: 6 },
    { key: 'ear16', at: 16.5 },
    { key: 'ear29', at: 20 },
    { key: 'ear17', at: 10.5 },
    { key: 'ear18', at: 18.5 },
    { key: 'ear19', at: 13.5 },
    { key: 'ear20', at: 15.5 },
    { key: 'ear21', at: 21 },
  ],
  bus: [
    { key: 'pep41', at: 1.2 },
    { key: 'pep45', at: 3.2 },
    { key: 'pep47', at: 5.0 },
    { key: 'ppl41', at: 2.0 },
    { key: 'ppl42', at: 3.6 },
    { key: 'ppl33', at: 5.4 },
    { key: 'ppl34', at: 7.2 },
    { key: 'ppl40', at: 8.4 },
    { key: 'pep43', at: 10.2 },
    { key: 'ppl35', at: 11.0 },
    { key: 'ppl38', at: 12.0 },
    { key: 'ear22', at: 13.0 },
    { key: 'pep42', at: 13.4 },
    { key: 'pep44', at: 13.8 },
    { key: 'ppl36', at: 14.2 },
    { key: 'ppl60', at: 15.0 },
    { key: 'ppl43', at: 15.8 },
    { key: 'ppl45', at: 16.6 },
    { key: 'ppl51', at: 17.2 },
    { key: 'pep46', at: 17.8 },
    { key: 'ppl44', at: 18.4 },
    { key: 'ppl52', at: 19.0 },
    { key: 'ppl37', at: 19.6 },
    { key: 'ppl39', at: 20.2 },
    { key: 'ear23', at: 20.8 },
    { key: 'ppl26', at: 21.2 },
    { key: 'ppl57', at: 21.6 },
    { key: 'ppl58', at: 22.0 },
    { key: 'pep48', at: 22.4 },
  ],
  office: [
    { key: 'pep54', x: -8.2, z: -3.5, r: 1.2, watchAt: 4 },
    { key: 'pep59', x: -5.5, z: -2.6, r: 1.2, watchAt: 5 },
    { key: 'pep58', x: -3.2, z: -2.2, r: 1.1, watchAt: 6 },
    { key: 'pep49', x: 1.4, z: -1.15, r: .9, watchAt: 7 },
    { key: 'pep50', x: 1.3, z: -0.7, r: .8, watchAt: 9 },
    { key: 'pep51', x: 0.4, z: -1.3, r: .8, watchAt: 10 },
    { key: 'pep52', x: 6.1, z: -0.8, r: .9, watchAt: 11 },
    { key: 'pep53', x: 1.5, z: -1.6, r: 1.3, watchAt: 13 },
    { key: 'pep56', x: -1.5, z: -2.4, r: 1.1, watchAt: 14 },
    { key: 'pep55', x: 1.4, z: -0.4, r: .7, watchAt: 15 },
    { key: 'pep57', x: 2.2, z: -1.0, r: 1.0, watchAt: 16 },
    { key: 'pep60', x: -7.0, z: -3.2, r: 1.2, watchAt: 17 },
    { key: 'ppl46', at: 4 },
    { key: 'ppl53', at: 6 },
    { key: 'ppl47', at: 8 },
    { key: 'ppl49', at: 10 },
    { key: 'ppl48', at: 12 },
    { key: 'ppl50', at: 14 },
    { key: 'ppl54', at: 16 },
    { key: 'ppl59', at: 18 },
  ],
};

export function tickChatter(game) {
  const L = game.level;
  if (!L || game.mode === 'caught' || game.mode === 'title' || game.mode === 'end' || game.mode === 'mirror') return;
  if (L.flags?.talkOff) return;
  const list = CHATTER[L.id];
  if (!list) return;
  L.talkT = (L.talkT || 0) + (game._chatterDt || 0);
  if (game.lineT > 0 || game.lineQ.length) return;
  const P = game.player.pos;
  for (const c of list) {
    if (game.heardLines.has(c.key)) continue;
    if (c.needFree && !L.flags?.free) continue;
    const near = c.x == null || Math.hypot(P.x - c.x, P.z - c.z) < (c.r || 1);
    const watchDue = game.watch && c.watchAt != null && L.talkT >= c.watchAt;
    const timed = c.at == null || L.talkT >= c.at;
    if ((!near && !watchDue) || !timed) continue;
    game.say(c.key);
    return;
  }
}

// Timed lines, and in watch mode the thoughts that route would otherwise skip,
// must be spoken before the level lets Pépin leave.
export function chatterReady(game) {
  const L = game.level;
  if (!L) return true;
  const list = CHATTER[L.id] || [];
  for (const c of list) {
    const due = c.at != null || (game.watch && c.watchAt != null);
    if (due && !game.heardLines.has(c.key)) return false;
  }
  return game.lineT <= 0 && game.lineQ.length === 0;
}
