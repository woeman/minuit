// Pépin's album: the photos taken at the mirror, one page of poses, and every lost-and-found photo from the game.
// It is kept on this device only, in the browser's own database. Without one (private windows), it lasts until the page is closed.
import { LOOK_OPTIONS } from './cat.js';
import { garment } from './outfits.js';

const PER_POSE = 6, FOUND = 80;      // older ones make room for new ones
let list = null, db = null, loading = null;
const heard = new Set();

const done = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const store = (mode) => db.transaction('photos', mode).objectStore('photos');

function load() {
  return loading ||= (async () => {
    let old = [];
    try {
      const r = indexedDB.open('minuit-album', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' });
      db = await done(r); old = await done(store('readonly').getAll());
    } catch (e) { db = null; console.warn('Minuit: the album can\u2019t be kept here.', e?.message); }
    list = [...old, ...(list || [])].sort((a, b) => b.at - a.at);
  })();
}

export const album = {
  load,
  // newest first
  get photos() { return list || []; },
  poses: () => album.photos.filter(p => p.kind === 'pose'),
  found: () => album.photos.filter(p => p.kind !== 'pose'),
  onChange(fn) { heard.add(fn); },

  // photo: a data URL. kind: 'pose' (at the mirror), 'found' (caught) or 'home' (the last scene).
  async add(entry) {
    if (!entry.photo) return null;
    await load();
    const at = Math.max(Date.now(), (list[0]?.at || 0) + 1), p = { id: at, at, ...entry }; list.unshift(p);
    const same = entry.kind === 'pose' ? list.filter(x => x.kind === 'pose' && x.pose === entry.pose).slice(PER_POSE) : album.found().slice(FOUND);
    try { if (db) await done(store('readwrite').put(p)); } catch (e) { console.warn('Minuit: that photo could not be kept.', e?.message); }
    for (const x of same) await album.remove(x.id, true);
    heard.forEach(f => f()); return p;
  },
  async remove(id, quiet) {
    list = album.photos.filter(p => p.id !== id);
    try { if (db) await done(store('readwrite').delete(id)); } catch { }
    if (!quiet) heard.forEach(f => f());
  },
};

// How a French poster describes him, with whatever he has on.
export function describe(look) {
  const hat = garment('hat', look.hat), scarf = garment('scarf', look.scarf), collar = LOOK_OPTIONS.collar.find(c => c[1] === look.collar);
  return ['Noir, très bavard', hat?.colour.fr, scarf ? scarf.colour.fr : look.collar && `Collier ${collar?.[2] || 'rouge'}`].filter(Boolean).join('. ') + '.';
}
