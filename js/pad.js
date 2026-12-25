// A game controller. It fills in the same stick and buttons as a touch screen, so nothing else has to know about it.
//   left stick: walk · right stick: camera · A jump · X do it, slap · B sneak · Y moan · RB dash · RT run · R3 stance · Start pause
const BUTTONS = { 0: 'jump', 2: 'act', 1: 'sneak', 3: 'meow', 5: 'dash', 11: 'stance' }, DEAD = .18;

export class Pad {
  // o: { pause(), ok(), change(on) }: Start; A or X when a menu, a scene or a photo is up (returns true if it used it); a controller has taken over, or stopped
  constructor(input, o) { this.input = input; this.o = o; this.was = []; this.moving = false; this.used = false; }
  update(dt) {
    const p = typeof navigator !== 'undefined' && [...navigator.getGamepads?.() || []].find(p => p?.connected && p.mapping === 'standard'), I = this.input; if (!p) { if (this.used) this._let(); return; }
    const b = p.buttons.map(b => b.pressed), hit = (i) => b[i] && !this.was[i], ax = (i) => { const v = p.axes[i] || 0; return Math.abs(v) < DEAD ? 0 : (v - Math.sign(v) * DEAD) / (1 - DEAD); };
    const x = ax(0) + (b[15] ? 1 : 0) - (b[14] ? 1 : 0), y = -ax(1) + (b[12] ? 1 : 0) - (b[13] ? 1 : 0), lx = ax(2), ly = ax(3);
    if (!this.used && (x || y || lx || ly || b.some(Boolean))) { this.used = true; this.o.change?.(true); }
    if (x || y || this.moving) { I.stick.x = Math.max(-1, Math.min(1, x)); I.stick.y = Math.max(-1, Math.min(1, y)); this.moving = !!(x || y); }
    I.stick.run = !!(b[7] || b[10]); if (lx || ly) { I.look.x += lx * 520 * dt; I.look.y += ly * 300 * dt; }
    if (hit(9)) this.o.pause?.();
    const taken = (hit(0) || hit(2)) && this.o.ok?.(hit(0));
    if (!taken) for (const i in BUTTONS) { const id = BUTTONS[i]; if (hit(i)) { I.btn.add(id); I.tapped.add(id); } else if (!b[i] && this.was[i]) I.btn.delete(id); }
    this.was = b;
  }
  _let() { this.used = false; this.was = []; this.input.stick.x = this.input.stick.y = 0; this.input.stick.run = false; for (const k in BUTTONS) this.input.btn.delete(BUTTONS[k]); this.o.change?.(false); }
}
