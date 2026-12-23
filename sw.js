const CACHE = 'my-hisab-pwa-v3';
const FILES = ['./', './index.html', './manifest.webmanifest'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES).catch(()=>{})));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = event.request.url;
  if (url.includes('googleapis.com') || url.includes('google.com') || url.includes('gstatic.com') || url.includes('xaus.com')) return;
  const isHTML = event.request.destination === 'document' || url.endsWith('/') || url.endsWith('index.html');
  if (isHTML) {
    event.respondWith(caches.match(event.request).then(cached => {
      const net = fetch(event.request).then(res => {
        if (res && res.ok) { const clone = res.clone(); caches.open(CACHE).then(c => c.put(event.request, clone)); }
        return res;
      }).catch(() => cached);
      return cached || net;
    }));
  } else {
    event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(res => {
      if (res && res.ok && res.type === 'basic') { const clone = res.clone(); caches.open(CACHE).then(c => c.put(event.request, clone)); }
      return res;
    })));
  }
});
