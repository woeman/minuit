// Start-up: the renderer, the page's interface, and the loop.
import * as THREE from 'three';
import { Game } from './game.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { setupMirror } from './mirror.js';
import { describe } from './album.js';

const $ = (s) => document.querySelector(s);
const app = $('#app');
const touch = matchMedia('(pointer: coarse)').matches;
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

// ---------- the page's interface, handed to the game ----------
let prefs = { en: true, music: true };
try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem('minuit-prefs') || '{}') }; } catch { }
const savePrefs = () => { try { localStorage.setItem('minuit-prefs', JSON.stringify(prefs)); } catch { } };
document.body.classList.toggle('noen', !prefs.en);
$('#bSubs').classList.toggle('off', !prefs.en);
$('#bMusic').classList.toggle('off', !prefs.music);
audio.musicOn = prefs.music;

let caughtDone = null, caughtTimer = null;
const ui = {
  say(l) {
    const s = $('#subs');
    if (!l) { s.classList.remove('on'); return; }
    s.querySelector('.who').textContent = l.who;
    const main = s.querySelector('.fr'); main.textContent = l.text; main.lang = l.cat ? 'en-GB' : 'fr';
    s.querySelector('.en').textContent = l.sub;
    s.classList.toggle('cat', !!l.cat);
    s.classList.add('on');
  },
  objective(o) {
    if (!o) return;
    const el = $('#objective'); el.style.opacity = 0;
    setTimeout(() => { el.querySelector('b').textContent = `Escape attempt no. ${G.attempt}`; el.querySelector('span').textContent = o; el.style.opacity = 1; }, 300);
  },
  prompt(t) { const p = $('#prompt'); if (t) { p.querySelector('span').textContent = t; p.classList.add('on'); } else p.classList.remove('on'); },
  meter(v, hidden) {
    const e = $('#eye');
    e.style.opacity = v > .03 || hidden ? 1 : 0;
    e.querySelector('.fill').style.clipPath = `inset(${(1 - v) * 100}% 0 0 0)`;
    e.classList.toggle('alert', v > .42);
    e.classList.toggle('hid', !!hidden);
  },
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
  level() { },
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
    c.querySelector('.by').textContent = info.own ? 'Avec son papa.' : 'Trouvé par ' + info.who + '.';
    c.querySelector('.mutter').textContent = info.mutter;
    c.querySelector('.said .fr').textContent = '« ' + info.line.fr + ' »';
    c.querySelector('.said .en').textContent = info.line.en;
    c.querySelector('.desc').innerHTML = `${describe(G.cat.look)} Répond au nom de <b>Pépin</b>.`;
    M.found(info);
    c.classList.remove('hidden');
    // restart the animations
    for (const el of c.querySelectorAll('.word,.board')) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
    $('#touch').classList.add('hidden');
    caughtDone = () => { clearTimeout(caughtTimer); c.classList.add('hidden'); caughtDone = null; $('#touch').classList.toggle('hidden', !touch || G.watch); done(); };
    caughtTimer = setTimeout(() => caughtDone?.(), G.watch ? 6500 : 12000);
  },
  end(info) {
    $('#end').classList.remove('hidden'); $('#hud').classList.add('hidden'); $('#touch').classList.add('hidden');
    $('#end img').src = info.photo || ''; M.home(info);
    const m = Math.floor(info.secs / 60), s = info.secs % 60;
    $('#end h2').textContent = `Attempt no. ${info.attempt}: carried home`;
    $('#stats').innerHTML = [
      [`${m}:${String(s).padStart(2, '0')}`, 'at large, and still in France'],
      [info.caught, info.caught === 1 ? 'other time carried home' : 'other times carried home'],
      [`${info.judged}/${info.toJudge}`, 'French things judged'],
      info.called.length && [info.called.length, 'names he\u2019s been called: ' + info.called.join(', ')],
    ].filter(Boolean).map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('');
  },
};
const G = new Game({ renderer, ui, audio, input, low, aspect: innerWidth / innerHeight });
const M = setupMirror(G), frame = M.frame;
window.minuit = G; // handy for testing in the console

// ---------- menus ----------
function show(id) { for (const s of ['#title', '#end', '#pause']) $(s).classList.toggle('hidden', s !== id); }
function startGame(watch) {
  audio.start();
  show(null); $('#hud').classList.remove('hidden');
  $('#touch').classList.toggle('hidden', !touch || watch);
  G.start(watch);
}
$('#bPlay').onclick = () => startGame(false);
$('#bWatch').onclick = () => startGame(true);
$('#bMirror').onclick = () => openMirror();
$('#bEndMirror').onclick = () => openMirror();
$('#bReplay').onclick = () => startGame(false);
$('#bMenu').onclick = () => toTitle();
$('#bQuit').onclick = () => toTitle();
$('#bResume').onclick = () => pause(false);
$('#bRestart').onclick = () => { pause(false); G.next(G.levelId); };
$('#bPause').onclick = () => pause(true);
$('#bAgain').onclick = () => caughtDone?.();
$('#bMirrorOut').onclick = () => { if (G.fromTitle) toTitle(); else G.exitMirror(); };
$('#bTake').onclick = () => { G.watch = false; G.autopilot = null; input.enabled = G.mode === 'play'; ui.watch(false); $('#touch').classList.toggle('hidden', !touch); };
$('#bSubs').onclick = () => { prefs.en = !prefs.en; savePrefs(); document.body.classList.toggle('noen', !prefs.en); $('#bSubs').classList.toggle('off', !prefs.en); };
$('#bMusic').onclick = () => { audio.start(); prefs.music = audio.toggleMusic(); savePrefs(); $('#bMusic').classList.toggle('off', !prefs.music); };

function openMirror() {
  audio.start();
  show(null); $('#hud').classList.remove('hidden');
  G.watch = false; ui.watch(false); input.enabled = true;
  if (G.levelId !== 'home' || G.mode === 'end' || G.mode !== 'title') return G.open('home', { backdrop: true }, atMirror);
  atMirror();
}
function atMirror() {
  G.level.owner.root.visible = false;
  G.fromTitle = true;
  G.player.place(G.level.mirrorSpot.x, 0, G.level.mirrorSpot.z, 180);
  G.enterMirror();
  G.setMirrorPose(0);
}
const showAttempt = () => { $('#title .no').textContent = G.attempt; };
function toTitle() {
  showAttempt();
  G.fromTitle = false;
  if (G.mode === 'mirror') G.exitMirror();
  show('#title'); $('#hud').classList.add('hidden'); $('#touch').classList.add('hidden'); $('#mirror').classList.add('hidden');
  ui.say(null); G.lineQ = [];
  G.watch = false; ui.watch(false);
  backdrop();
}
let paused = false;
function pause(on) {
  if (on && (G.mode === 'title' || G.mode === 'end')) return;
  paused = on; $('#pause').classList.toggle('hidden', !on);
}

// The title screen shows the flat in the morning, Pépin on the rug, dreaming of elsewhere.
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
    if (!$('#caught').classList.contains('hidden')) return caughtDone?.();
    if (G.mode === 'mirror') { if (G.fromTitle) toTitle(); return; }
    if (G.mode === 'title' || G.mode === 'end') return;
    pause(!paused);
  }
  if ((k === ' ' || k === 'enter') && G.mode === 'cut' && G.cut) { e.preventDefault(); G.skipCut(); }
  if ((k === ' ' || k === 'enter') && !$('#caught').classList.contains('hidden')) caughtDone?.();
});
$('#skip').onclick = () => G.skipCut();
addEventListener('pointerdown', () => audio.start(), { once: true });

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
backdrop().then(() => { const l = $('#loading'); l.style.opacity = 0; setTimeout(() => l.remove(), 900); });
// If the picture cannot keep up, draw it with fewer pixels, a step at a time. It never drops below what still looks sharp enough.
const full = renderer.getPixelRatio(), steps = [1, .84, .7, .58]; let step = 0, frames = 0, since = performance.now(), slow = 0;
function pace(now) {
  if (G.loading || paused || document.hidden || now - since > 4000) { frames = 0; since = now; slow = 0; return; }
  frames++; if (now - since < 1500) return;
  const fps = frames * 1000 / (now - since); frames = 0; since = now; slow = fps < (low ? 28 : 42) ? slow + 1 : 0;
  if (slow >= 2 && step < steps.length - 1) { slow = 0; step++; renderer.setPixelRatio(full * steps[step]); G.look.resize(); }
}
let last = performance.now(), odd = false;
renderer.setAnimationLoop(() => {
  const now = performance.now(), dt = (now - last) / 1000; last = now; pace(now);
  if (!paused) G.update(dt); else input.endFrame();
  if (low) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = (odd = !odd); } // shadows every other frame on phones
  G.render();
});
