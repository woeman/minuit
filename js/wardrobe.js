// What Théo has on. Always a beret, a very thin moustache and a baguette; everything else changes from one scene to the next.
// Each look is a file, art/people/owner-<look>.glb, made by tools/people/theo.py. To add one, make it there and name it here.
// scarf: has something round his neck that Pépin can recognise. coat: long, so only for scenes where he stays on his feet.
export const LOOKS = {
  mariniere: { scarf: true },
  camel: { scarf: true, coat: true },
  trench: { scarf: true, coat: true },
  velours: { scarf: true },
  atelier: { scarf: true },
  tweed: {},
  smoking: { scarf: true },
  gilet: { scarf: true },
  salopette: { scarf: true },
  rose: { scarf: true },
};
const ON_FOOT = ['home', 'lobby', 'street', 'quai', 'toits'];
const suits = (look, level) => (!LOOKS[look].coat || ON_FOOT.includes(level)) && (LOOKS[look].scarf || level !== 'office');

class Wardrobe {
  constructor() {
    this.planned = new Map();
    let last = []; try { last = JSON.parse(localStorage.getItem('minuit-wardrobe') || '[]').filter(l => LOOKS[l]); } catch { }
    this.rail = [...Object.keys(LOOKS).filter(l => !last.includes(l)), ...last];   // worn longest ago first
    this.fresh = !last.length; this.worn = this.plan('home'); this.fresh = false;
  }
  // What he will wear in a level: one of the three things he hasn't worn for the longest time. The very first is the sailor's jersey.
  plan(level) {
    if (!this.planned.has(level)) {
      const taken = [...this.planned.values()], can = this.rail.filter(l => suits(l, level) && !taken.includes(l)).slice(0, 3);
      this.planned.set(level, can[this.fresh ? 0 : Math.floor(Math.random() * can.length)]);
    }
    return this.planned.get(level);
  }
  // Called when a level opens. keep: it is still the same scene to him, such as carrying Pépin home.
  dress(level, keep) {
    if (keep) return this.worn;
    this.worn = this.plan(level); this.planned.delete(level);
    this.rail = [...this.rail.filter(l => l !== this.worn), this.worn];
    try { localStorage.setItem('minuit-wardrobe', JSON.stringify(this.rail)); } catch { }
    return this.worn;
  }
}
export const wardrobe = new Wardrobe();
