// The mirror's panel: poses, wardrobe and album, the shutter button, and the poster a photo opens as.
import { MIRROR_POSES, LOOK_OPTIONS } from './cat.js';
import { WARDROBE, garment } from './outfits.js';
import { album, describe } from './album.js';
import { SNAPS } from './lines.js';

// Mimes don't speak: theirs is a stage direction, in brackets, and it goes without quotation marks.
const quoted = (fr) => fr[0] === '(' ? fr : `«\u00a0${fr}\u00a0»`;

const $ = (s) => document.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const poseName = (key) => MIRROR_POSES.find(p => p[0] === key)?.[1] || '';
const day = (at) => new Date(at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });

export function setupMirror(G) {
  const panel = $('#mirror');
  let tab = 'poses', open = null, note = null;     // open: the photo on show and its neighbours

  // Keep Pépin in the open part of the screen: shift the picture away from the panel.
  function frame() {
    const cam = G.camera, W = innerWidth, H = innerHeight;
    if (G.mode !== 'mirror' || panel.classList.contains('hidden')) { cam.clearViewOffset(); for (const k of ['--sheet', '--side']) document.body.style.setProperty(k, '0px'); return; }
    const r = panel.getBoundingClientRect(), side = r.top < H * .4 && r.width < W * .6;   // a side panel, not a bottom sheet
    if (side) cam.setViewOffset(W, H, (W - r.left) / 2, 0, W, H);
    else cam.setViewOffset(W, H, 0, (H - r.top) / 2, W, H);
    document.body.style.setProperty('--sheet', side ? '0px' : `${Math.round(H - r.top)}px`);
    document.body.style.setProperty('--side', side ? `${Math.round(W - r.left)}px` : '0px');
  }
  const soon = () => requestAnimationFrame(frame);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(frame).observe(panel);

  function setTab(t) {
    tab = t; panel.dataset.tab = t;
    panel.querySelectorAll('.tabs button').forEach(b => { b.classList.toggle('sel', b.dataset.tab === t); b.setAttribute('aria-selected', b.dataset.tab === t); });
    for (const k of ['poses', 'looks', 'album']) $('#' + k).classList.toggle('hidden', k !== t);
    panel.querySelector('.body').scrollTop = 0; panel.classList.remove('folded');
    if (t === 'album') { drawAlbum(); album.load().then(drawAlbum); }
    soon();
  }
  panel.querySelector('.tabs').onclick = e => { const b = e.target.closest('button'); if (b) setTab(b.dataset.tab); };
  $('#bFold').onclick = () => { panel.classList.toggle('folded'); soon(); };
  $('#bView').onclick = () => G.setMirrorView();

  // ---------- poses ----------
  $('#poses').innerHTML = MIRROR_POSES.map(([, n], i) => `<button data-i="${i}">${n}</button>`).join('');
  $('#poses').onclick = e => { const b = e.target.closest('button'); if (b) G.setMirrorPose(+b.dataset.i); };
  const mirrorPose = (i) => $('#poses').querySelectorAll('button').forEach((b, k) => b.classList.toggle('sel', k === i));

  // ---------- wardrobe ----------
  const chip = (on, data, name) => `<button class="txtsw${on ? ' sel' : ''}" aria-pressed="${on}" ${data}>${name}</button>`;
  const dot = (on, data, name, css, none) => `<button class="sw${none ? ' none' : ''}${on ? ' sel' : ''}" aria-pressed="${on}" ${data} title="${name}" aria-label="${name}" style="background:${css || ''}"></button>`;
  function drawLooks() {
    const L = G.cat.look, box = $('#looks'), top = box.parentElement.scrollTop, slide = [...box.querySelectorAll('.row')].map(r => r.scrollLeft);
    const wear = [['hat', 'Hat'], ['scarf', 'Scarf']].map(([slot, label]) => {
      const on = garment(slot, L[slot]);
      return `<div class="row"><b>${label}</b>${WARDROBE[slot].map((k, i) => chip((on?.key || null) === k.key, `data-slot="${slot}" data-kind="${i}"`, k.name)).join('')}</div>` +
        (on?.colours.length > 1 ? `<div class="row colours"><b>Colour</b>${on.colours.map(c => dot(c === on.colour, `data-slot="${slot}" data-id="${on.key}:${c.key}"`, c.name, c.yarn[1] ? `linear-gradient(135deg, ${c.yarn[0]} 50%, ${c.yarn[1]} 50%)` : c.yarn[0])).join('')}</div>` : '');
    }).join('');
    const rows = [['collar', 'Collar', true], ['tag', 'Tag', true], ['eyes', 'Eyes', true], ['socks', 'Socks', false], ['locket', 'Bib', false]].filter(([k]) => !L.scarf || (k !== 'collar' && k !== 'tag'));
    box.innerHTML = wear + rows.map(([k, label, sw]) => `<div class="row"><b>${label}</b>${LOOK_OPTIONS[k].map(([n, v], i) => (sw ? dot(L[k] === v, `data-look="${k}" data-i="${i}"`, n, v, v === null) : chip(L[k] === v, `data-look="${k}" data-i="${i}"`, n))).join('')}</div>`).join('');
    box.parentElement.scrollTop = top; box.querySelectorAll('.row').forEach((r, i) => { r.scrollLeft = slide[i] || 0; });
  }
  $('#looks').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.id) G.setLook(d.slot, d.id);
    else if (d.slot) { const k = WARDROBE[d.slot][+d.kind]; if ((garment(d.slot, G.cat.look[d.slot])?.key || null) === k.key) return; G.wear(d.slot, k.key && `${k.key}:${k.colours[0].key}`); }
    else G.setLook(d.look, LOOK_OPTIONS[d.look][+d.i][1]);
    drawLooks();
  };

  // ---------- album ----------
  const mini = (p, label, n) => `<button class="mini" data-id="${p.id}" aria-label="${esc(label)}"><img src="${p.photo}" alt=""><span>${esc(label)}</span>${n > 1 ? `<i>${n}</i>` : ''}</button>`;
  function drawAlbum() {
    const poses = album.poses(), found = album.found(), by = (k) => poses.filter(p => p.pose === k), got = MIRROR_POSES.filter(([k]) => by(k).length).length;
    $('#album').innerHTML = `<h3>Poses <span>${got} of ${MIRROR_POSES.length}</span></h3><div class="grid">${MIRROR_POSES.map(([k, n], i) => { const b = by(k); return b.length ? mini(b[0], n, b.length) : `<button class="mini empty" data-pose="${i}" aria-label="${esc(n)}: no photo yet"><em></em><span>${n}</span></button>`; }).join('')}</div>
      <h3>Lost and found <span>${found.length || ''}</span></h3>${found.length ? `<div class="grid">${found.map(p => mini(p, p.kind === 'home' ? 'Carried home' : p.who)).join('')}</div>` : '<p class="none">Nobody\u2019s caught him yet. Give it time.</p>'}`;
  }
  $('#album').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pose) { G.setMirrorPose(+b.dataset.pose); return; }        // an empty frame: strike that pose, ready for the shutter
    const p = album.photos.find(x => x.id === +b.dataset.id); if (p) show(p);
  };
  album.onChange(() => { if (tab === 'album') drawAlbum(); });

  // ---------- the shutter ----------
  function shoot() {
    if (G.mode !== 'mirror' || open) return;
    const s = G.mirrorPhoto(); if (!s) return;
    const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
    album.add({ kind: 'pose', pose: s.pose, photo: s.photo, desc: describe(G.cat.look) }).then(p => {
      const t = $('#snapped'); t.querySelector('img').src = p.photo; t.onclick = () => { t.classList.remove('on'); show(p); };
      t.classList.add('on'); clearTimeout(note); note = setTimeout(() => t.classList.remove('on'), 3200);
    });
  }
  $('#bShoot').onclick = shoot;

  // ---------- a photo, on its poster ----------
  const words = (p) => {
    if (p.kind === 'pose') { const s = SNAPS[p.pose] || SNAPS.sit; return { title: 'Chat perdu', date: day(p.at), desc: p.desc, by: 'Récompense\u00a0: un bisou.', fr: s.fr, en: s.en, back: s.back, name: poseName(p.pose) }; }
    if (p.kind === 'home') return { title: 'Chat rentré', date: day(p.at), desc: p.desc, by: 'Avec son papa. © Théo Laurent.', fr: 'Mon petit chou et moi.', en: 'My little cabbage and me.', back: 'Look at his face. Now look at mine.', name: `Attempt no. ${p.attempt}` };
    return { title: p.own ? 'Chat retrouvé' : 'Chat trouvé', date: day(p.at), desc: p.desc, by: p.own ? 'Avec son papa. © Théo Laurent.' : `Trouvé par ${p.who}.`, fr: p.fr, en: p.en, back: p.mutter, name: `Attempt no. ${p.attempt}` };
  };
  function show(p) {
    const near = p.kind === 'pose' ? MIRROR_POSES.flatMap(([k]) => album.poses().filter(x => x.pose === k)) : album.found();
    open = { p, near, i: near.findIndex(x => x.id === p.id) };
    const w = words(p), v = $('#snap'), t = (s, x) => { v.querySelector(s).textContent = x; };
    v.querySelector('img').src = p.photo; v.querySelector('img').alt = `Pépin: ${w.name}`;
    t('h2', w.title); t('.date', w.date); t('.desc', w.desc); t('.by', w.by); t('.said .fr', quoted(w.fr)); t('.said .en', w.en); t('.mutter', w.back); t('.name', w.name);
    $('#bGone').textContent = 'Bin it'; $('#bGone').dataset.sure = '';
    $('#bPrev').disabled = $('#bNextPhoto').disabled = near.length < 2;
    v.classList.remove('hidden');
  }
  const close = () => { open = null; $('#snap').classList.add('hidden'); };
  const step = (n) => { if (open && open.near.length > 1) show(open.near[(open.i + n + open.near.length) % open.near.length]); };
  $('#bPrev').onclick = () => step(-1); $('#bNextPhoto').onclick = () => step(1); $('#bShut').onclick = close;
  $('#snap').onclick = e => { if (e.target.id === 'snap') close(); };
  $('#bGone').onclick = async () => {
    const b = $('#bGone'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sure?'; return; }
    const { p, near, i } = open, next = near[i + 1] || near[i - 1]; await album.remove(p.id); if (next) show(next); else close();
  };
  $('#bKeep').onclick = async () => {
    if (!open) return; const c = await poster(words(open.p), open.p.photo);
    c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `pepin-${open?.p.pose || 'chat-trouve'}.jpg`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/jpeg', .92);
  };
  // While a photo is open, the keys belong to it.
  addEventListener('keydown', e => {
    if (!open) return; const k = e.key.toLowerCase();
    if (k === 'escape') close(); else if (k === 'arrowleft' || k === 'a') step(-1); else if (k === 'arrowright' || k === 'd') step(1); else if (k === 'tab' || k === 'enter' || k === ' ') { e.stopImmediatePropagation(); return; }
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  return {
    frame, mirrorPose, shoot, close, setTab,
    mirrorView: (v) => { $('#bView').textContent = v === 'face' ? 'Reflection' : 'Face on'; },
    // on: the mirror has just been entered (or left)
    mirror(on) {
      panel.classList.toggle('hidden', !on); document.body.classList.toggle('mirroring', on);
      if (on) { drawLooks(); setTab('poses'); mirrorPose(G.mirror.pose); $('#bView').textContent = 'Face on'; } else { close(); $('#snapped').classList.remove('on'); }
      soon();
    },
    // photos from the game itself; watching it play itself doesn't count
    found(info) { if (!G.watch) album.add({ kind: 'found', photo: info.photo, who: info.who, own: !!info.own, fr: info.line.fr, en: info.line.en, mutter: info.mutter, attempt: G.attempt - 1, plan: G.plan.id, desc: describe(G.cat.look) }); },
    home(info) { if (!G.watch) album.add({ kind: 'home', photo: info.photo, attempt: info.attempt, plan: info.plan, desc: describe(G.cat.look) }); },
  };
}

// The whole poster as one picture, to keep or send to somebody.
async function poster(w, photo) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1080; c.height = 1440;
  const img = new Image(); img.src = photo; await img.decode();
  await Promise.allSettled(['700 100px Oswald', '500 44px "Cormorant Garamond"', 'italic 600 44px "Cormorant Garamond"'].map(f => document.fonts.load(f)));
  const g = x.createRadialGradient(220, 140, 0, 540, 720, 1100); g.addColorStop(0, '#fbf6ea'); g.addColorStop(.6, '#f4ecd9'); g.addColorStop(1, '#e6d9bd'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1440);
  x.textAlign = 'center'; x.fillStyle = '#1f1c18';
  const lines = (t, font, y, lh, colour) => { x.font = font; x.fillStyle = colour; let row = ''; for (const word of t.split(' ')) { if (row && x.measureText(row + ' ' + word).width > 900) { x.fillText(row, 540, y); y += lh; row = word; } else row = row ? row + ' ' + word : word; } x.fillText(row, 540, y); return y + lh; };
  lines(w.title.toUpperCase(), '700 124px Oswald, Impact, sans-serif', 170, 0, '#1f1c18');
  x.save(); x.translate(540, 610); x.rotate(.02); x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = 30; x.shadowOffsetY = 10; x.fillStyle = '#fff'; x.fillRect(-450, -380, 900, 780); x.shadowColor = 'transparent';
  x.filter = 'sepia(.25) contrast(1.05)'; x.drawImage(img, -420, -350, 840, 630); x.filter = 'none'; x.fillStyle = '#333'; x.font = 'italic 500 46px "Cormorant Garamond", Georgia, serif'; x.fillText(w.date, 0, 352); x.restore();
  let y = lines(w.desc, '500 48px "Cormorant Garamond", Georgia, serif', 1090, 56, '#1f1c18');
  y = lines('Répond au nom de Pépin. ' + w.by, '400 32px Jost, sans-serif', y + 4, 44, '#5a5248');
  lines(quoted(w.fr), 'italic 600 48px "Cormorant Garamond", Georgia, serif', y + 34, 56, '#2c2620');
  return c;
}
