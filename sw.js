// Offline support: precache the files listed in precache.json (written by
// `npm run build`), then serve same-origin files from cache while refreshing
// them in the background. Fonts are cached on first use.
//
// (3.0.6) The painted portraits (pictures.json) are large: they are not needed
// to play, and are kept in a store of their own that outlives a new version.
// Each is kept as it is seen; the rest are gathered one by one, once the page
// says there is time for it. Their names change with what is in them, so that
// one that is kept never has to be asked for again.

const VERSION = 'v306';
const CACHE = `yijie-${VERSION}`;
const FONT_CACHE = 'yijie-fonts';
const PICTURES = 'yijie-pictures';
const isPicture = (url) => url.pathname.includes('/assets/faces/');

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const shell = ['./', './index.html', './styles/main.css', './src/main.js', './manifest.webmanifest'];
      let files = [];
      try {
        const res = await fetch('./precache.json', { cache: 'no-cache' });
        if (res.ok) files = await res.json();
      } catch {
        /* dev server without a build: runtime caching still works */
      }
      await cache.addAll([...new Set([...shell, ...files])]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('yijie-v') && k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

async function gather() {
  const res = await fetch('./pictures.json', { cache: 'no-cache' });
  if (!res.ok) return;
  const files = (await res.json()).map((f) => new URL(f, self.registration.scope).href);
  const cache = await caches.open(PICTURES);
  const have = new Set((await cache.keys()).map((r) => r.url));
  for (const url of have) if (!files.includes(url)) await cache.delete(url);
  for (const url of files) {
    if (have.has(url)) continue;
    const got = await fetch(url);
    if (!got.ok) return;
    await cache.put(url, got);
  }
}

let gathering = null;
self.addEventListener('message', (event) => {
  if (event.data !== 'pictures') return;
  // (no network, no room: they come another time)
  gathering ||= gather().catch(() => {}).finally(() => (gathering = null));
  event.waitUntil(gathering);
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
        return res;
      }),
    );
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (isPicture(url)) {
    event.respondWith(
      caches.open(PICTURES).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) event.waitUntil(cache.put(req, res.clone()).catch(() => {}));
        return res;
      }),
    );
    return;
  }
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
      const refresh = fetch(req)
        .then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => hit);
      return hit || refresh;
    }),
  );
});
