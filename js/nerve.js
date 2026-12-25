// How hard the sneaking is. The player picks it on the title or in the pause menu, and it takes effect at once.
// It only touches those who catch cats: ordinary people shrug just the same. Watch me play always runs on 'normal'.
//
// see: how fast a good look at him fills the eye. range, hear: how far they see and hear. drain: how fast it goes down again.
// chase: how fast a mime runs, in metres a second (Pépin walks slower and runs faster). keen: seconds a mime keeps after a cat he can no longer see.
// slack: how much time there is to get out of a mime's box or off his rope. rest: seconds between two of those tricks. The warning before one is always the same.
const LEVELS = {
  relaxed: { name: 'Relaxed', what: 'Half asleep, the lot of them.', see: .6, range: .85, hear: .7, drain: 1.8, chase: 1.7, keen: .7, slack: 1.5, rest: 18 },
  normal: { name: 'Normal', what: 'They’re watching.', see: 1, range: 1, hear: 1, drain: 1, chase: 1.95, keen: 1.1, slack: 1, rest: 11 },
  yorkshire: { name: 'Proper Yorkshire', what: 'Eyes like hawks, ears like bats, quick on their feet. No whingeing.', see: 1.5, range: 1.2, hear: 1.3, drain: .65, chase: 2.25, keen: 1.9, slack: .75, rest: 6 },
};
const KEY = 'minuit-nerve';

export const nerve = {
  LEVELS, pick: 'normal', now: LEVELS.normal,
  choose(id) { this.pick = LEVELS[id] ? id : 'normal'; try { localStorage.setItem(KEY, this.pick); } catch { } },
  use(watch) { this.now = LEVELS[watch ? 'normal' : this.pick]; },
};
try { const s = localStorage.getItem(KEY); if (LEVELS[s]) nerve.pick = s; } catch { }
