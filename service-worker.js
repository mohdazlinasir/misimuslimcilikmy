'use strict';
const scope = new URL(self.registration.scope);
const entry = new URL('index.html', scope);
const cacheName = 'mmc-install:' + scope.pathname + ':v1';
self.addEventListener('install', e => e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.mode !== 'navigate') return;
  const u = new URL(r.url);
  if (u.origin !== scope.origin || ![scope.pathname, entry.pathname].includes(u.pathname)) return;
  const fetched = fetch(r);
  e.waitUntil(fetched.then(response => {
    if (response.ok && response.headers.get('Content-Type')?.includes('text/html')) {
      const copy = response.clone();
      return caches.open(cacheName).then(c => c.put(entry.href, copy));
    }
  }).catch(() => {}));
  e.respondWith(fetched.catch(async () =>
    (await caches.match(entry.href, {cacheName}).catch(() => undefined)) || Response.error()));
});
