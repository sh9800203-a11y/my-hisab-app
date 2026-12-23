const CACHE = 'my-hisab-pwa-v2';
const FILES = ['./', './index.html', './manifest.webmanifest'];
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(FILES).catch(()=>{}))
  );
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = event.request.url;
  // Google, Zakat API ইত্যাদি সরাসরি নেটওয়ার্কে যাবে, ক্যাশ হবে না
  if (url.includes('googleapis.com') || url.includes('google.com') ||
      url.includes('gstatic.com') || url.includes('xaus.com')) return;

  // HTML → নেটওয়ার্ক আগে (আপডেট পেতে), বাকি সব → ক্যাশ আগে (দ্রুত)
  const isHTML = event.request.destination === 'document' ||
                 url.endsWith('/') || url.endsWith('index.html');

  if (isHTML) {
    // stale-while-revalidate: ক্যাশ থেকে দাও, আড়ালে নতুনটা আনো
    event.respondWith(
      caches.match(event.request).then(cached => {
        const fetchNew = fetch(event.request).then(res => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE).then(c => c.put(event.request, clone));
          }
          return res;
        }).catch(() => cached);
        return cached || fetchNew;
      })
    );
  } else {
    // বাকি সব: ক্যাশ আগে, না থাকলে নেটওয়ার্ক
    event.respondWith(
      caches.match(event.request).then(cached =>
        cached || fetch(event.request).then(res => {
          if (res && res.ok && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE).then(c => c.put(event.request, clone));
          }
          return res;
        })
      )
    );
  }
});
