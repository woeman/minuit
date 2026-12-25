// Keyboard and touch. Camera is on I J K L (and U / O to zoom) so nothing needs the mouse.
// The walking keys and Q go by where they are on the keyboard, so a French one works the same (its Z Q S D are W A S D).
const PLACES = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', KeyQ: 'q' };
const named = e => PLACES[e.code] || e.key.toLowerCase();
const REACH = 46, RUN = 74;      // how far the touch stick goes, and how far past it a thumb has to be to run, in pixels
export class Input {
  constructor() {
    this.keys = new Set();
    this.pressed = new Set();   // keys pressed this frame
    this.stick = { x: 0, y: 0, run: false }; // touch stick
    this.look = { x: 0, y: 0 };  // touch camera drag
    this.pinch = 1;              // two fingers: how much further apart they got this frame
    this.btn = new Set();        // touch buttons held
    this.tapped = new Set();     // touch buttons tapped this frame
    this.enabled = true;
    if (typeof window === 'undefined') return;
    addEventListener('keydown', e => {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      const k = named(e);
      if ((k === ' ' || k === 'enter') && e.target?.tagName === 'BUTTON') return;   // that is for the button
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
    });
    addEventListener('keyup', e => this.keys.delete(named(e)));
    addEventListener('blur', () => this.keys.clear());
  }

  bindTouch(root) {
    const stick = root.querySelector('#stick'), knob = root.querySelector('#knob');
    let sid = null, cx = 0, cy = 0;
    const R = REACH, running = on => { this.stick.run = on; stick.classList.toggle('run', on); };
    stick.addEventListener('pointerdown', e => {
      sid = e.pointerId; stick.setPointerCapture(sid);
      const r = stick.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      move(e);
    });
    const move = e => {
      if (e.pointerId !== sid) return;
      let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy);
      running(d > (this.stick.run ? RUN - 14 : RUN));   // a thumb that wobbles doesn't stop him
      if (d > R) { dx *= R / d; dy *= R / d; }
      this.stick.x = dx / R; this.stick.y = -dy / R;
      knob.style.transform = `translate(${dx}px,${dy}px)`;
    };
    stick.addEventListener('pointermove', move);
    const end = e => { if (e.pointerId !== sid) return; sid = null; this.stick.x = this.stick.y = 0; running(false); knob.style.transform = ''; };
    stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end); stick.addEventListener('lostpointercapture', end);
    // drag anywhere else on the game to turn the camera
    const view = root.querySelector('#look');
    let lid = null, lx = 0, ly = 0;
    view.addEventListener('pointerdown', e => { lid = e.pointerId; lx = e.clientX; ly = e.clientY; view.setPointerCapture(lid); });
    view.addEventListener('pointermove', e => { if (e.pointerId !== lid) return; this.look.x += (e.clientX - lx); this.look.y += (e.clientY - ly); lx = e.clientX; ly = e.clientY; });
    const lend = e => { if (e.pointerId === lid) lid = null; };
    view.addEventListener('pointerup', lend); view.addEventListener('pointercancel', lend);
    // two fingers on the picture: pinch to zoom, and the camera stays put meanwhile
    const fingers = new Map(); let gap = 0;
    const apart = () => { const [a, b] = [...fingers.values()]; return Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)); };
    view.addEventListener('pointerdown', e => { fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) gap = apart(); });
    view.addEventListener('pointermove', e => {
      const f = fingers.get(e.pointerId); if (!f) return; f.x = e.clientX; f.y = e.clientY;
      if (fingers.size === 2) { const g = apart(); this.pinch *= g / gap; gap = g; }
      if (fingers.size > 1) this.look.x = this.look.y = 0;
    });
    const lift = e => { fingers.delete(e.pointerId); if (fingers.size === 2) gap = apart(); };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) view.addEventListener(t, lift);
    for (const b of root.querySelectorAll('[data-btn]')) {
      const id = b.dataset.btn;
      b.addEventListener('pointerdown', e => { e.preventDefault(); this.btn.add(id); this.tapped.add(id); b.classList.add('on'); });
      const up = () => { this.btn.delete(id); b.classList.remove('on'); };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
    }
  }

  down(...ks) { return ks.some(k => this.keys.has(k)); }
  hit(...ks) { return ks.some(k => this.pressed.has(k)); }

  // Movement as x (right) and y (forward), length up to 1.
  move() {
    if (!this.enabled) return { x: 0, y: 0 };
    let x = 0, y = 0;
    if (this.down('w', 'arrowup')) y += 1;
    if (this.down('s', 'arrowdown')) y -= 1;
    if (this.down('a', 'arrowleft')) x -= 1;
    if (this.down('d', 'arrowright')) x += 1;
    x += this.stick.x; y += this.stick.y;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return { x, y };
  }
  camera() {
    let yaw = 0, pitch = 0, zoom = 0;
    if (this.down('j')) yaw += 1;
    if (this.down('l')) yaw -= 1;
    if (this.down('i')) pitch += 1;
    if (this.down('k')) pitch -= 1;
    if (this.down('u')) zoom -= 1;
    if (this.down('o')) zoom += 1;
    return { yaw, pitch, zoom };
  }
  get jump() { return this.enabled && (this.hit(' ') || this.tapped.has('jump')); }
  get act() { return this.enabled && (this.hit('e', 'enter') || this.tapped.has('act')); }
  get sneak() { return this.enabled && (this.hit('c') || this.tapped.has('sneak')); }        // a tap: the game keeps it on or off
  get sprint() { return this.enabled && (this.down('shift') || this.stick.run); }
  get dash() { return this.enabled && (this.hit('q') || this.tapped.has('dash')); }
  get stance() { return this.enabled && (this.hit('f') || this.tapped.has('stance')); }
  get meow() { return this.enabled && (this.hit('m') || this.tapped.has('meow')); }

  endFrame() { this.pressed.clear(); this.tapped.clear(); this.look.x = this.look.y = 0; this.pinch = 1; }
}
