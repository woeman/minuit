// Start-up: the renderer, the page's interface, and the loop.
import * as THREE from 'three';
import { Game } from './game.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { ATTEMPTS, attempt, after } from './attempts.js';
import { MIRROR_POSES, LOOK_OPTIONS } from './cat.js';
import { Speed, PICKS, speed } from './speed.js';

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

let caughtDone = null, caughtTimer = null, caughtAt = 0;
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
  level(id) { document.body.dataset.level = id; },
  leaveMirror() { toTitle(); },
  mirror(on, game) {
    $('#mirror').classList.toggle('hidden', !on);
    document.body.classList.toggle('mirroring', on);
    if (on) { setTab('poses'); $('#mirror').classList.remove('folded'); ui.mirrorView('reflet'); }
    requestAnimationFrame(frame);
    $('#touch').classList.toggle('hidden', on || !touch || game?.watch);
    if (on) buildMirror(game);
    else $('#touch').classList.toggle('hidden', !touch || G.watch);
  },
  mirrorView(v) { $('#bView').textContent = v === 'face' ? 'Reflection' : 'Face on'; },
  mirrorPose(i) { document.querySelectorAll('#poses button').forEach((b, k) => b.classList.toggle('sel', k === i)); },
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
    const col = G.cat.look.collar;
    c.querySelector('.desc').innerHTML = `Noir, très bavard.${col ? ' Collier ' + (COLLAR_FR(col) || 'rouge') + '.' : ''} Répond au nom de <b>Pépin</b>.`;
    c.classList.remove('hidden'); caughtAt = performance.now();
    // restart the animations
    for (const el of c.querySelectorAll('.word,.board')) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
    $('#touch').classList.add('hidden');
    caughtDone = () => { clearTimeout(caughtTimer); c.classList.add('hidden'); caughtDone = null; $('#touch').classList.toggle('hidden', !touch || G.watch); done(); };
    caughtTimer = setTimeout(() => caughtDone?.(), G.watch ? 6500 : 12000);
  },
  end(info) {
    $('#end').classList.remove('hidden'); $('#hud').classList.add('hidden'); $('#touch').classList.add('hidden');
    $('#end img').src = info.photo || '';
    choosePlan(after(info.plan).id); $('#bNext').textContent = `Next: ${after(info.plan).name}`;
    const m = Math.floor(info.secs / 60), s = info.secs % 60;
    $('#end h2').textContent = `Attempt no. ${info.attempt}: carried home`;
    $('#stats').innerHTML = [
      [`${m}:${String(s).padStart(2, '0')}`, 'at large, and still in France'],
      [info.caught, info.caught === 1 ? 'other time carried home' : 'other times carried home'],
      [`${info.judged}/${info.toJudge}`, 'French things judged'],
      info.mischief && [`${info.mischief}/${info.crimes}`, `bits of mischief, at a cost of ${info.damage.toLocaleString('en-GB')} \u20ac`],
      info.pigeons && [info.pigeons, info.pigeons === 1 ? 'pigeon put to flight' : 'pigeons put to flight'],
      info.stared && [info.stared, info.stared === 1 ? 'French cat stared out' : 'French cats stared out'],
      info.called.length && [info.called.length, 'names he\u2019s been called: ' + info.called.join(', ')],
    ].filter(Boolean).map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('');
  },
};
// Keep Pépin in the open part of the screen: shift the picture away from the mirror panel.
function frame() {
  const m = $('#mirror'), cam = G.camera, W = innerWidth, H = innerHeight;
  if (G.mode !== 'mirror' || m.classList.contains('hidden')) { cam.clearViewOffset(); for (const k of ['--sheet', '--side']) document.body.style.setProperty(k, '0px'); return; }
  const r = m.getBoundingClientRect();
  const side = r.top < H * .4 && r.width < W * .6;   // a side panel, not a bottom sheet
  if (side) cam.setViewOffset(W, H, (W - r.left) / 2, 0, W, H);
  else cam.setViewOffset(W, H, 0, (H - r.top) / 2, W, H);
  document.body.style.setProperty('--sheet', side ? '0px' : `${Math.round(H - r.top)}px`);
  document.body.style.setProperty('--side', side ? `${Math.round(W - r.left)}px` : '0px');
}
function setTab(t) {
  document.querySelectorAll('#mirror .tabs button').forEach(b => b.classList.toggle('sel', b.dataset.tab === t));
  $('#poses').classList.toggle('hidden', t !== 'poses'); $('#looks').classList.toggle('hidden', t !== 'looks');
  $('#mirror').classList.remove('folded');
  requestAnimationFrame(frame);
}
$('#mirror .tabs').onclick = e => { const b = e.target.closest('button'); if (b) setTab(b.dataset.tab); };
$('#bFold').onclick = () => { $('#mirror').classList.toggle('folded'); requestAnimationFrame(frame); };
$('#bView').onclick = () => G.setMirrorView();
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => frame()).observe($('#mirror'));
const COLLAR_FR = (hex) => LOOK_OPTIONS.collar.find(c => c[1] === hex)?.[2];

function buildMirror(game) {
  $('#poses').innerHTML = MIRROR_POSES.map(([, n], i) => `<button data-i="${i}">${n}</button>`).join('');
  $('#poses').onclick = e => { const b = e.target.closest('button'); if (b) game.setMirrorPose(+b.dataset.i); };
  const L = game.cat.look;
  const rows = [['eyes', 'Eyes', true], ['collar', 'Collar', true], ['tag', 'Tag', true], ['socks', 'Socks', false], ['locket', 'Bib', false]];
  $('#looks').innerHTML = rows.map(([k, label, sw]) => `<div class="row" data-k="${k}"><b>${label}</b>${LOOK_OPTIONS[k].map(([n, v], i) =>
    sw ? `<button class="sw${v === null ? ' none' : ''}${L[k] === v ? ' sel' : ''}" data-i="${i}" title="${n}" aria-label="${n}" style="background:${v || ''}"></button>`
      : `<button class="txtsw${L[k] === v ? ' sel' : ''}" data-i="${i}">${n}</button>`).join('')}</div>`).join('');
  $('#looks').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const k = b.closest('.row').dataset.k, v = LOOK_OPTIONS[k][+b.dataset.i][1];
    game.setLook(k, v);
    b.closest('.row').querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b));
  };
  ui.mirrorPose(game.mirror.pose);
}

speed.low = low;   // before anyone loads their pictures
const G = new Game({ renderer, ui, audio, input, low, aspect: innerWidth / innerHeight });
window.minuit = G; // handy for testing in the console

// ---------- menus ----------
function show(id) { for (const s of ['#title', '#end', '#pause']) $(s).classList.toggle('hidden', s !== id); }
// Which way out he tries next. It moves on by itself each time he is carried home.
let plan = 'bus';
try { plan = attempt(localStorage.getItem('minuit-plan')).id; } catch { }
function choosePlan(id) {
  plan = id; try { localStorage.setItem('minuit-plan', id); } catch { }
  $('#plans').replaceChildren(...ATTEMPTS.map(a => { const b = document.createElement('button'); b.textContent = a.name; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', a.id === id); b.onclick = () => choosePlan(a.id); return b; }));
}
choosePlan(plan);
function startGame(watch, id = plan) {
  audio.start();
  show(null); $('#hud').classList.remove('hidden');
  $('#touch').classList.toggle('hidden', !touch || watch);
  G.start(watch, id);
}
$('#bPlay').onclick = () => startGame(false);
$('#bWatch').onclick = () => startGame(true);
$('#bMirror').onclick = () => openMirror();
$('#bEndMirror').onclick = () => openMirror();
$('#bReplay').onclick = () => startGame(false, G.plan.id);
$('#bNext').onclick = () => startGame(false);
$('#bMenu').onclick = () => toTitle();
$('#bQuit').onclick = () => toTitle();
$('#bResume').onclick = () => pause(false);
$('#bRestart').onclick = () => { pause(false); G.next(G.levelId); };
$('#hud').addEventListener('click', e => e.target.closest('button')?.blur());   // or Space and Enter would press it again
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
  G.fromTitle = true; input.enabled = true;
  G.player.place(G.level.mirrorSpot.x, 0, G.level.mirrorSpot.z, 180);
  G.enterMirror();
  G.setMirrorPose(0);
}
const showAttempt = () => { $('#title .no').textContent = G.attempt; };
function toTitle() {
  pause(false); G.cancelNext();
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
  if (on) $('#pace').textContent = quick.pace.fps ? `${Math.round(quick.pace.fps)} frames a second` : '';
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
  const dt = (now - last) / 1000; last = now;
  if (G.loading || paused || document.hidden) quick.rest(); else quick.drew(now);
  if (!paused) G.update(dt); else input.endFrame();
  const every = speed.now.shadow; renderer.shadowMap.autoUpdate = every === 1; if (every > 1 && turn++ % every === 0) renderer.shadowMap.needsUpdate = true;
  G.render();
});
