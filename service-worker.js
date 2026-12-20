'use strict';
const root = new URL(self.registration.scope);
const entry = new URL('index.html', root).href;
const art = ['misi-a-v2.css','misi-b-v2.css'].map(name => new URL(name, root).href);
const prefix = 'misi-muslim-cilik-pwa:' + root.pathname + ':';
const cacheName = prefix + 'v2';
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([entry,...art].map(url=>new Request(url,{cache:'reload'})));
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
function saveCopy(response){
  if (!response.ok || !response.headers.get('Content-Type')?.includes('text/html')) return;
  const copy=response.clone();
  return caches.open(cacheName).then(cache=>cache.put(entry,copy)).catch(()=>{});
}
self.addEventListener('fetch', event => {
  const req=event.request;
  if(req.method!=='GET')return;
  if(art.includes(req.url)){
    event.respondWith((async()=>{
      const hit=await caches.match(req,{cacheName});
      return hit||fetch(req);
    })());
    return;
  }
  if(req.mode!=='navigate')return;
  const url=new URL(req.url);
  if(url.origin!==root.origin || (url.pathname!==root.pathname && url.pathname!==new URL(entry).pathname))return;
  const cached=caches.match(entry,{cacheName}).catch(()=>undefined);
  const network=fetch(req,{cache:'no-cache'}).catch(()=>undefined);
  event.waitUntil(network.then(res=>res&&saveCopy(res)));
  const refresh=url.search||['reload','no-cache','no-store'].includes(req.cache);
  event.respondWith((async()=>{
    if(!refresh){
      const hit=await cached;
      if(hit)return hit;
    }
    const res=await network;
    if(res&&res.status<500)return res;
    return (await cached)||res||Response.error();
  })());
});
