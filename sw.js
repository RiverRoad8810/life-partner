// オフラインでも開けるようにするためのキャッシュ（ネット優先、つながらないときはキャッシュ）
// 同じ github.io のドメインにある他のアプリのキャッシュには触れない
const PREFIX = 'subsc-';
const CACHE = PREFIX + 'v9';
const SHELL = ['./', 'index.html', 'privacy.html', 'style.css', 'i18n.js', 'usage.js', 'app.js', 'icon.svg', 'manifest.webmanifest'];
const SCOPE = self.registration.scope;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(SCOPE)) return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
