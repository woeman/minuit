// Start-up: the renderer, the page's interface, and the loop.
import { asked, hear, failed, keepNothing, kept } from './show/link.js';   // first, so that nothing is written down while he plays by himself
import * as THREE from 'three';
import { Game } from './game.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { ATTEMPTS, attempt, after } from './attempts.js';
import { Speed, PICKS, speed } from './speed.js';
import { nerve } from './nerve.js';
import { showDuel } from './duel-ui.js';
import { setupMirror } from './mirror.js';
import { describe } from './album.js';
import { setupRecord, clock, paws } from './record-ui.js';
import { record } from './record.js';
import { JUDGE } from './lines.js';
import { Gauge } from './gauge.js';
import { Pad } from './pad.js';
import { showHavoc, showNudge } from './havoc-ui.js';
import { Show } from './show/show.js';
import { steady } from './pepin-model.js';

const $ = (s) => document.querySelector(s);
const app = $('#app');
const touch = matchMedia('(pointer: coarse)').matches;
const gauge = new Gauge($('#eye'));
const low = touch || Math.min(innerWidth, innerHeight) < 480;
document.body.classList.toggle('touch', touch);

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: low, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1.6 : 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.CustomToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.prepend(renderer.domElement);

const input = new Input();
input.bindTouch(app);
const audio = new Audio();
if (asked.tv) { audio.start = () => { }; audio.musicOn = audio.voicesOn = false; }   // the channel is silent

// ---------- the page's interface, handed to the game ----------
let prefs = { en: true, music: true, voices: true };
try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem('minuit-prefs') || '{}') }; } catch { }
const savePrefs = () => { try { localStorage.setItem('minuit-prefs', JSON.stringify(prefs)); } catch { } };
document.body.classList.toggle('noen', !prefs.en);
$('#bSubs').classList.toggle('off', !prefs.en);
$('#bMusic').classList.toggle('off', !prefs.music);
audio.musicOn = prefs.music && !asked.tv;
$('#bVoice').classList.toggle('off', !prefs.voices);
audio.voicesOn = prefs.voices && !asked.tv;

let caughtDone = null, caughtTimer = null, caughtAt = 0;
const ui = {
  say(l) {
    const s = $('#subs');
    if (!l) { s.classList.remove('on'); return; }
    s.querySelector('.who').textContent = l.who;
    const main = s.querySelector('.fr'); main.textContent = l.text; main.lang = l.cat ? 'en-GB' : 'fr';
    s.querySelector('.en').textContent = l.sub;
    s.classList.toggle('cat', !!l.cat); s.classList.toggle('ginger', l.id === 'cilla');
    s.classList.add('on');
  },
  objective(o) {
    if (!o) return;
    const el = $('#objective'); el.style.opacity = 0;
    setTimeout(() => { el.querySelector('b').textContent = `Escape attempt no. ${G.attempt}`; el.querySelector('span').textContent = o; el.style.opacity = 1; }, 300);
  },
  // plain: advice, with no key to press
  prompt(t, plain) { const p = $('#prompt'); if (t) { p.classList.toggle('plain', !!plain); p.querySelector('span').textContent = t; p.classList.add('on'); } else p.classList.remove('on'); },
  duel: showDuel,
  sneak(on) { $('[data-btn="sneak"]').setAttribute('aria-pressed', on); },
  stance(name) { $('[data-btn="stance"]').textContent = name; },
  meter(v, hidden, info) {
    gauge.set(v, hidden, info);
  },
  // Tucked into a hiding place (hiding.js), or not.
  den(on) { $('#den').classList.toggle('on', on); },
  // One line of the run-through at the start (lesson.js), or null when it is over. text: for keys, and for a touch screen if that differs.
  lesson(l) {
    const e = $('#lesson'); e.classList.toggle('on', !!l); if (!l) return;
    e.querySelector('p').innerHTML = pad?.used && l.text[2] || (touch || pad?.used) && l.text[1] || l.text[0]; e.querySelector('span').textContent = `${l.n} of ${l.of}`;
  },
  havoc: showHavoc,
  nudge: showNudge,
  door(v) {
    const d = $('#doorRing'); d.style.opacity = v > .01 ? 1 : 0;
    d.querySelector('.arc').style.strokeDashoffset = 100.5 * (1 - v);
  },
  fade(v, dur, cb) {
    const f = $('#fade'); f.style.transition = `opacity ${dur}s`; f.style.opacity = v;
    if (cb) setTimeout(cb, dur * 1000 + 30);
  },
  cut(on) { document.body.classList.toggle('cut', on); },
  watch(on) { document.body.classList.toggle('watching', on); },
  level(id) { document.body.dataset.level = id; },
  leaveMirror() { toTitle(); },
  mirror(on) {
    M.mirror(on);
    $('#touch').classList.toggle('hidden', on || !touch || G.watch);
  },
  mirrorView(v) { M.mirrorView(v); },
  mirrorPose(i) { M.mirrorPose(i); },
  mirrorShoot() { M.shoot(); },
  caught(info, done) {
    const c = $('#caught');
    c.querySelector('img').src = info.photo || '';
    c.querySelector('.date').textContent = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + ' · n° ' + info.count;
    // strangers put up a notice; Théo has already got what he was after
    c.classList.toggle('own', !!info.own);
    c.querySelector('.word').textContent = info.own ? 'Encore lui' : 'Trouvé';
    c.querySelector('h2').textContent = info.own ? 'Chat retrouvé\u00a0!' : 'Chat trouvé';
    c.querySelector('.stamp').textContent = info.own ? 'Mon petit chou' : 'Rendu à son propriétaire';
    c.querySelector('.by').textContent = info.own ? 'Avec son papa. © Théo Laurent.' : 'Trouvé par ' + info.who + '.';
    c.querySelector('.mutter').textContent = info.mutter;
    c.querySelector('.said .fr').textContent = info.line.silent ? info.line.fr : '« ' + info.line.fr + ' »';
    c.querySelector('.said .en').textContent = info.line.en;
    c.querySelector('.desc').innerHTML = `${describe(G.cat.look)} Répond au nom de <b>Pépin</b>.`;
    M.found(info);
    c.classList.remove('hidden'); caughtAt = performance.now();
    // restart the animations
    for (const el of c.querySelectorAll('.word,.board')) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
    $('#touch').classList.add('hidden');
    caughtDone = () => { clearTimeout(caughtTimer); c.classList.add('hidden'); caughtDone = null; $('#touch').classList.toggle('hidden', !touch || G.watch); done(); };
    caughtTimer = setTimeout(() => caughtDone?.(), Math.max(G.watch ? 6500 : 12000, (info.talk + .8) * 1000));
  },
  end(info) {
    $('#end').classList.remove('hidden'); $('#hud').classList.add('hidden'); $('#touch').classList.add('hidden');
    $('#end img').src = info.photo || ''; M.home(info);
    choosePlan(after(info.plan).id); $('#bNext').textContent = `Next: ${after(info.plan).name}`;
    $('#end h2').textContent = `Attempt no. ${info.attempt}: carried home`;
    $('#stats').innerHTML = [
      [clock(info.secs), 'at large, and still in France'],
      [info.caught, info.caught === 1 ? 'other time carried home' : 'other times carried home'],
      [`${info.judged}/${info.toJudge}`, `French things judged, and ${record.has('judged').size} of ${Object.keys(JUDGE).length} all told`],
      info.mischief && [`${info.mischief}/${info.crimes}`, `bits of mischief, at a cost of ${info.damage.toLocaleString('en-GB')} \u20ac`],
      info.pigeons && [info.pigeons, info.pigeons === 1 ? 'pigeon put to flight' : 'pigeons put to flight'],
      info.stared && [info.stared, info.stared === 1 ? 'French cat stared out' : 'French cats stared out'],
      info.duels && ['Won', 'a duel with a French cat, over nothing'],
      info.called.length && [info.called.length, (info.called.length === 1 ? 'name' : 'names') + ' he\u2019s been called: ' + info.called.join(', ')],
    ].filter(Boolean).map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('');
    $('#havocEnd').innerHTML = info.havoc ? `<b>${info.havoc.rank}</b>${info.havoc.total.toLocaleString('en-GB')} havoc${info.havoc.best ? `, your best yet by this road` : info.havoc.was > info.havoc.total ? `. Best by this road: ${info.havoc.was.toLocaleString('en-GB')}` : ''}` : '';
    $('#gains').innerHTML = R.gains(info.gained || []);
  },
};
speed.low = low;   // before anyone loads their pictures
const G = new Game({ renderer, ui, audio, input, low, aspect: innerWidth / innerHeight });
const M = setupMirror(G), frame = M.frame;
const R = setupRecord({ play: (id) => { choosePlan(id); startGame(false); }, back: (from) => { show(from); if (from === '#title') showAttempt(); }, mirror: (tab) => openMirror(tab), sound: (n) => audio.play(n), watching: () => G.watch });
const openRecord = (from, id, tab) => { audio.start(); show('#record'); R.open(from, id, tab); };
window.minuit = G; // handy for testing in the console

// ---------- menus ----------
function show(id) { for (const s of ['#title', '#end', '#pause', '#record']) $(s).classList.toggle('hidden', s !== id); }
// Which way out he tries next. It moves on by itself each time he is carried home.
let plan = 'bus';
try { plan = attempt(localStorage.getItem('minuit-plan')).id; } catch { }
function choosePlan(id) {
  plan = id; try { localStorage.setItem('minuit-plan', id); } catch { }
  $('#bPlay small').textContent = attempt(id).name;
  $('#plans').replaceChildren(...ATTEMPTS.map(a => { const b = document.createElement('button'); b.innerHTML = a.name + paws(a); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', a.id === id); b.onclick = () => choosePlan(a.id); return b; }));
}
choosePlan(plan);
// How sharp the mimes and the staff are: the same choice on the title and in the pause menu.
function chooseNerve(id) {
  nerve.choose(id);
  for (const el of document.querySelectorAll('.nerve')) {
    el.querySelector('.is').textContent = nerve.LEVELS[id].what;
    el.querySelector('[role=radiogroup]').replaceChildren(...Object.entries(nerve.LEVELS).map(([k, l]) => { const b = document.createElement('button'); b.textContent = l.name; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', k === id); b.onclick = () => chooseNerve(k); return b; }));
  }
}
chooseNerve(nerve.pick);
// The title asks a newcomer nothing: the plans and the difficulty stay folded away until they are wanted.
function unfold(on) { $('#title').classList.toggle('more', on); $('#bMore').setAttribute('aria-expanded', on); $('#bMore').textContent = on ? 'Less' : 'Other ways out, and how hard it is'; }
$('#bMore').onclick = () => unfold(!$('#title').classList.contains('more'));
unfold(false);
function startGame(watch, id = plan) {
  audio.start();
  show(null); $('#hud').classList.remove('hidden');
  $('#touch').classList.toggle('hidden', !touch || watch);
  G.start(watch, id);
}
$('#bPlay').onclick = () => startGame(false);
$('#bWatch').onclick = () => watchMe();
$('#bMirror').onclick = () => openMirror();
$('#bRecord').onclick = () => openRecord('#title', plan);
$('#bEndRecord').onclick = () => openRecord('#end', G.plan.id);
$('#bEndMirror').onclick = () => openMirror();
$('#bReplay').onclick = () => startGame(false, G.plan.id);
$('#bNext').onclick = () => startGame(false);
$('#bMenu').onclick = () => toTitle();
$('#bQuit').onclick = () => toTitle();
$('#bResume').onclick = () => pause(false);
$('#bRestart').onclick = () => { pause(false); G.next(G.levelId); };
$('#hud').addEventListener('click', e => e.target.closest('button')?.blur());   // or Space and Enter would press it again
$('#bPause').onclick = () => pause(true);
$('#bHelp').onclick = () => G.guide.ask(true);
const showHelp = () => { const b = $('#bGuide'); b.setAttribute('aria-pressed', G.guide.on); b.textContent = G.guide.on ? 'Hints when I’m stuck: on' : 'Hints when I’m stuck: off'; };
$('#bGuide').onclick = () => { G.guide.set(!G.guide.on); showHelp(); };
showHelp();
$('#bAgain').onclick = () => caughtDone?.();
$('#bMirrorOut').onclick = () => { if (G.fromTitle) toTitle(); else G.exitMirror(); };
$('#bLesson').onclick = () => G.lessonDone?.();
$('#bTake').onclick = () => takeOver();

// ---------- the game playing itself (show/) ----------
let putBack = kept, cardTimer = 0;
function card(title, time) {
  const c = $('#card'); clearTimeout(cardTimer); c.classList.remove('on'); if (!title) return;
  cardTimer = setTimeout(() => { c.querySelector('b').textContent = title; c.querySelector('span').textContent = time || ''; c.classList.add('on'); cardTimer = setTimeout(() => c.classList.remove('on'), 4200); }, 900);
}
function watchMe({ style, chapter, seed } = {}) {
  steady.on = true; putBack ||= keepNothing(); if (!asked.tv) audio.start();
  if (seed) { let s = Math.max(1, +seed | 0); Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; }
  show(null); $('#hud').classList.remove('hidden'); $('#touch').classList.add('hidden'); document.body.classList.add('show'); document.body.classList.toggle('tv', asked.tv); ui.watch(true);
  G.cancelNext(); G.watch = true; G.fromTitle = false; input.enabled = false; G.show = new Show(G, { style, chapter, card, over: () => { if (asked.tv) paused = true; else toTitle(); } }); watching = performance.now(); G.show.start();
}
let watching = 0;
function endShow() { const S = G.show; if (!S) return false; const between = S.going || S.stopped || G.mode !== 'play' && G.mode !== 'cut'; S.stop(); G.watch = false; G.autopilot = null; G.player.posed = false; putBack?.(); putBack = null; steady.on = false; card(null); document.body.classList.remove('show', 'tv'); ui.watch(false); return between; }
// Somebody wants to play: from where he is, or from the title if he is between two places.
function takeOver() {
  if (G.show) { if (endShow()) { $('#fade').style.transition = 'none'; $('#fade').style.opacity = 0; return toTitle(); } } else { G.watch = false; G.autopilot = null; ui.watch(false); }
  input.enabled = G.mode === 'play'; $('#touch').classList.toggle('hidden', !touch);
}
const hands = (e) => { if (!G.show || asked.tv || performance.now() - watching < 600 || ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return; e.stopImmediatePropagation(); e.preventDefault(); takeOver(); };
let tapped = -999;   // the tap that stops the show presses nothing underneath it
addEventListener('keydown', hands, true); addEventListener('pointerdown', e => { const on = !!G.show; hands(e); if (on && !G.show) tapped = performance.now(); }, true);
addEventListener('click', e => { if (performance.now() - tapped < 600) { tapped = -999; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
hear(what => { paused = what === 'pause'; audio.pause(paused); });
renderer.domElement.addEventListener('webglcontextlost', () => { if (G.show) failed('the picture was lost'); });
$('#bSubs').onclick = () => { prefs.en = !prefs.en; savePrefs(); document.body.classList.toggle('noen', !prefs.en); $('#bSubs').classList.toggle('off', !prefs.en); };
$('#bMusic').onclick = () => { audio.start(); prefs.music = audio.toggleMusic(); savePrefs(); $('#bMusic').classList.toggle('off', !prefs.music); };
$('#bVoice').onclick = () => { prefs.voices = audio.toggleVoices(); savePrefs(); $('#bVoice').classList.toggle('off', !prefs.voices); };

function openMirror(tab) {
  audio.start();
  show(null); $('#hud').classList.remove('hidden');
  endShow(); G.watch = false; ui.watch(false); input.enabled = true;
  if (G.levelId !== 'home' || G.mode === 'end' || G.mode !== 'title') return G.open('home', { backdrop: true }, () => atMirror(tab));
  atMirror(tab);
}
function atMirror(tab) {
  G.level.owner.root.visible = false;
  G.fromTitle = true; input.enabled = true;
  G.player.place(G.level.mirrorSpot.x, 0, G.level.mirrorSpot.z, 180);
  G.enterMirror();
  G.setMirrorPose(0); if (tab) M.setTab(tab);
}
let paused = false;
const showAttempt = () => { record.note(G); $('#title .no').textContent = G.attempt; $('#bRecord small').innerHTML = R.tally(); choosePlan(plan); };
function toTitle() {
  pause(false); G.cancelNext(); endShow();
  showAttempt();
  G.fromTitle = false;
  if (G.mode === 'mirror') G.exitMirror();
  show('#title'); $('#hud').classList.add('hidden'); $('#touch').classList.add('hidden'); $('#mirror').classList.add('hidden');
  ui.say(null); G.lineQ = []; audio.voice.hush();
  G.watch = false; ui.watch(false);
  backdrop();
}
function pause(on) {
  if (on && (G.mode === 'title' || G.mode === 'end')) return;
  paused = on; audio.pause(on); $('#pause').classList.toggle('hidden', !on);
  if (on) $('#pace').textContent = quick.pace.fps ? `${Math.round(quick.pace.fps)} frames a second` : '';
}

// The title screen shows the flat at sunset, Pépin on the rug, dreaming of elsewhere.
function backdrop() { return G.open('home', { backdrop: true }, dozing); }
function dozing() {
  G.mode = 'title';
  G.player.place(2.45, 0, 1.35, 113); G.player.posed = true; G.cat.setPose('curl', 50);
  G.level.owner.root.visible = false;
  let a = 0;
  G.rig.fixed = (dt) => {
    a += dt;
    G.camera.position.set(3.3 + Math.sin(a * .06) * .12, .56 + Math.sin(a * .09) * .03, .55 + Math.cos(a * .05) * .04);
    // the menu covers the left of a wide screen, so he sleeps on the right; on a tall one he is in the middle
    if (G.camera.aspect > 1) G.camera.lookAt(2.3, .27, 2.4); else G.camera.lookAt(2.4, .48, 1.55);
  };
}

// ---------- keys that work everywhere ----------
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'escape') {
    if (paused) return pause(false);
    if (!$('#caught').classList.contains('hidden')) return caughtDone?.();
    if (G.mode === 'mirror') { if (G.fromTitle) toTitle(); return; }
    if (G.mode === 'title' || G.mode === 'end') return;
    pause(!paused);
  }
  if (paused || e.repeat || e.target?.tagName === 'BUTTON') return;
  if ((k === ' ' || k === 'enter') && G.mode === 'cut' && G.cut) { e.preventDefault(); G.skipCut(); }
  if ((k === ' ' || k === 'enter') && performance.now() - caughtAt > 1000) caughtDone?.();
});
$('#skip').onclick = () => G.skipCut();
addEventListener('pointerdown', () => audio.start(), { once: true });

// ---------- a game controller ----------
const stick = () => { if (G.show && !asked.tv && (navigator.getGamepads?.() || []).some(p => p && (p.buttons.some(b => b.pressed) || p.axes.some(a => Math.abs(a) > .5)))) takeOver(); };
const button = () => [...document.querySelectorAll('#title nav button.big, #end:not(.hidden) #bNext, #pause:not(.hidden) #bResume')].find(b => b.offsetParent);
const pad = new Pad(input, {
  pause: () => { if (G.mode !== 'title' && G.mode !== 'end' && G.mode !== 'mirror') pause(!paused); },
  ok: () => { if (!$('#caught').classList.contains('hidden')) { if (performance.now() - caughtAt > 1000) caughtDone?.(); return true; } const b = button(); if (b) { b.click(); return true; } if (G.mode === 'cut' && G.cut) { G.skipCut(); return true; } return false; },
  change: (on) => document.body.classList.toggle('pad', on),
});

// ---------- size ----------
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  G.look.resize();
  G.camera.aspect = innerWidth / innerHeight;
  G.camera.fov = innerWidth < innerHeight ? 68 : 55;
  G.camera.updateProjectionMatrix();
  frame();
}
addEventListener('resize', resize);
resize();

// ---------- loop ----------
showAttempt();
const loaded = () => { const l = $('#loading'); if (l) { l.style.opacity = 0; setTimeout(() => l.remove(), 900); } };
if (asked.watch) { G.whenReady = loaded; watchMe(asked); } else backdrop().then(loaded);
// Draws at a steady pace, and lets speed.js trade detail for smoothness when the device can't keep up.
const drawn = new URLSearchParams(location.search), full = Math.min(devicePixelRatio, 1.75);
const quick = window.minuitSpeed = new Speed({ low, force: drawn.get('quality'), apply(rung) {
  G.ease = rung.ease;                                       // levels thin out their extras by this
  const px = full * rung.scale; if (Math.abs(renderer.getPixelRatio() - px) > .01) { renderer.setPixelRatio(px); G.look.resize(); }
} });
$('#picks').innerHTML = PICKS.map(([k, n]) => `<button data-k="${k}">${n}</button>`).join('');
const showPick = () => document.querySelectorAll('#picks button').forEach(b => b.classList.toggle('sel', b.dataset.k === quick.pick));
$('#picks').onclick = e => { const b = e.target.closest('button'); if (b) { quick.choose(b.dataset.k); showPick(); } };
showPick();
if (drawn.has('speed')) { const t = document.createElement('div'); t.id = 'speed'; app.append(t); setInterval(() => { t.textContent = `${Math.round(quick.pace.fps)} fps · step ${quick.step}`; }, 500); }
let last = performance.now(), turn = 0;
renderer.setAnimationLoop(() => {
  const now = performance.now(); if (!quick.due(now)) return;
  const dt = (now - last) / 1000; last = now; if (G.show) stick(); else pad.update(Math.min(dt, .05));
  if (G.loading || paused || document.hidden) quick.rest(); else quick.drew(now);
  if (!paused) G.update(dt); else input.endFrame();
  const every = speed.now.shadow; renderer.shadowMap.autoUpdate = every === 1; if (every > 1 && turn++ % every === 0) renderer.shadowMap.needsUpdate = true;
  G.render();
});
