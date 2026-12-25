// What Théo has on. Always a beret, a very thin moustache and a baguette; everything else changes from one escape to the next.
// What he sets out in he keeps on until he is home on the sofa, cutscenes and all.
// Each look is a file, art/people/owner-<look>.glb, made by tools/people/theo.py. To add one, make it there and name it here.
// scarf: has something round his neck that Pépin can recognise. coat: long, so only for escapes where he stays on his feet until the sofa.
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
// By escape (see attempts.js). On the 38 he sits down on the bus, and at the office Pépin says "I know that scarf".
const ON_FOOT = ['quai', 'toits'], NEEDS_SCARF = ['bus'];
const suits = (look, trip) => (!LOOKS[look].coat || ON_FOOT.includes(trip)) && (LOOKS[look].scarf || !NEEDS_SCARF.includes(trip));

class Wardrobe {
  constructor() {
    let last = []; try { last = JSON.parse(localStorage.getItem('minuit-wardrobe') || '[]').filter(l => LOOKS[l]); } catch { }
    this.rail = [...Object.keys(LOOKS).filter(l => !last.includes(l)), ...last];   // worn longest ago first
    this.fresh = !last.length; this.worn = this.next = this.pick('bus');
  }
  // One of the three things he hasn't worn for the longest time. The very first is the sailor's jersey.
  pick(trip) { const can = this.rail.filter(l => suits(l, trip)).slice(0, 3); return can[this.fresh ? 0 : Math.floor(Math.random() * can.length)]; }
  // Called when an escape sets off, and at no other time. What he has on behind the title is for the first one, if it will do.
  dress(trip) {
    this.worn = this.next && suits(this.next, trip) ? this.next : this.pick(trip); this.next = null; this.fresh = false;
    this.rail = [...this.rail.filter(l => l !== this.worn), this.worn];
    try { localStorage.setItem('minuit-wardrobe', JSON.stringify(this.rail)); } catch { }
    return this.worn;
  }
}
export const wardrobe = new Wardrobe();
