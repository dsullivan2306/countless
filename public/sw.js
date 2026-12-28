// Keeps Countless working with no internet, without ever showing an old version when there is internet.
//   Pages (and the few files whose names never change) are fetched fresh every time; the saved copy is only used
//   when the network doesn't answer within a few seconds.
//   The built script and style files have a different name for every version, so a saved one is always right.
//   When a new version of this file takes over from an old one, it reloads the app once, so the change shows up
//   straight away instead of on the visit after next.
const CACHE = 'countless-2';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.add(new Request('./', { cache: 'reload' })).catch(() => {}))); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => k !== CACHE);
  await Promise.all(old.map(k => caches.delete(k)));
  await self.clients.claim();
  if (old.length) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});   // an older copy was running: show the new one now
})()));
const named = url => /\/assets\/[^/]+-[A-Za-z0-9_-]{6,}\.[a-z0-9]+$/.test(url.pathname);
async function freshFirst(req) {
  const cache = await caches.open(CACHE), saved = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
  const live = fetch(req, { cache: 'no-store' }).then(r => { if (r.ok) cache.put(req, r.clone()); return r; });
  if (!saved) return live;
  // wait a few seconds for the network; if it's slow or gone, the saved copy will do
  return Promise.race([live.catch(() => saved), new Promise(done => setTimeout(() => done(saved), 3500))]);
}
async function savedFirst(req) {
  const cache = await caches.open(CACHE), saved = await cache.match(req);
  if (saved) return saved;
  const r = await fetch(req); if (r.ok) cache.put(req, r.clone()); return r;
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(named(url) ? savedFirst(req) : freshFirst(req));
});
