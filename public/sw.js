// Service worker minimale: guscio dell'app in cache, API sempre dalla rete.
const CACHE = 'santa-v8';
const SHELL = ['/', '/style.css', '/app.js', '/ideas.js', '/icon.svg', '/manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  // stale-while-revalidate: apre subito dalla copia salvata e intanto scarica quella nuova per la prossima volta
  const key = u.pathname.startsWith('/g/') ? '/' : e.request;
  e.respondWith(caches.match(key).then((hit) => {
    const net = fetch(e.request).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(key, copy)); }
      return r;
    });
    if (hit) { net.catch(() => {}); return hit; }
    return net;
  }));
});
