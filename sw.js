const CACHE_NAME = "myhisab-v6-cache";

const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith("myhisab-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) =>
            cache.put(request, copy)
          );
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then((cached) => cached || caches.match("./index.html"))
      )
  );
});
self.addEventListener("message", (event) => {
  const data = event.data;

  if (!data || data.type !== "SHOW_NOTIFICATION") return;

  event.waitUntil(
    self.registration.showNotification(data.title || "My হিসাব", {
      body: data.body || "",
      icon: "./icon-192.png",
      badge: "./icon-192.png",
      data: {
        page: data.page || "home"
      }
    })
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const page = e.notification.data?.page;
  e.waitUntil(clients.matchAll({type:'window', includeUncontrolled:true}).then(async l => {
    const c = l[0] || await clients.openWindow('./');
    if (!c) return;
    await c.focus();
    c.postMessage({type:'notif-click', page});
  }));
});
