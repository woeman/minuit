// Lets Minuit be installed as an app and opened offline.
// The game's own files always come from the network when there is one, so a new
// version shows up the next time the app is opened. The cache is only a fallback.
// three.js and the fonts have versioned addresses, so those come from the cache first.
const CACHE = 'minuit-v1';
const LIBS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('minuit-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

// Look only in our own cache: every woeman.github.io page shares the same storage.
const find = async (req, opts) => (await caches.open(CACHE)).match(req, { ignoreVary: true, ...opts });

const save = async (req, res) => {
  if (res.ok) await (await caches.open(CACHE)).put(req, res);
};

async function fresh(e) {
  try {
    // 'no-cache' asks GitHub Pages whether the file changed instead of trusting its 10-minute cache
    const res = await fetch(e.request, { cache: 'no-cache' });
    e.waitUntil(save(e.request, res.clone()).catch(() => { }));
    return res;
  } catch (err) {
    const hit = await find(e.request, { ignoreSearch: e.request.mode === 'navigate' });
    if (hit) return hit;
    throw err;
  }
}

async function cached(e) {
  const hit = await find(e.request);
  if (hit) return hit;
  const res = await fetch(e.request);
  e.waitUntil(save(e.request, res.clone()).catch(() => { }));
  return res;
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.href.startsWith(self.registration.scope)) e.respondWith(fresh(e));
  else if (LIBS.includes(url.hostname)) e.respondWith(cached(e));
});

// The first visit loads before this worker is running, so the page sends the list of
// files it used and they are saved here. After that one visit the game works offline.
self.addEventListener('message', e => {
  if (!Array.isArray(e.data?.keep)) return;
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(e.data.keep.map(async u => {
      const { href, hostname } = new URL(u);
      if (!href.startsWith(self.registration.scope) && !LIBS.includes(hostname)) return;
      if (!await cache.match(href)) await cache.add(href);
    }));
  })());
});
