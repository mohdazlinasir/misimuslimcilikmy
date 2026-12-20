'use strict';
const root = new URL(self.registration.scope);
const entry = new URL('index.html', root).href;
const prefix = 'misi-muslim-cilik-pwa:' + root.pathname + ':';
const cacheName = prefix + 'v1';
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.add(new Request(entry, {cache: 'reload'}));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || event.request.mode !== 'navigate') return;
  const url = new URL(event.request.url);
  if (url.origin !== root.origin || (url.pathname !== root.pathname && url.pathname !== new URL(entry).pathname)) return;
  event.respondWith((async () => {
    let res;
    try { res = await fetch(event.request, {cache: 'no-cache'}); } catch {}
    if (res && res.status < 500) {
      if (res.ok && res.headers.get('Content-Type')?.includes('text/html')) {
        try { await (await caches.open(cacheName)).put(entry, res.clone()); } catch {}
      }
      return res;
    }
    return (await caches.match(entry, {cacheName})) || res || Response.error();
  })());
});
