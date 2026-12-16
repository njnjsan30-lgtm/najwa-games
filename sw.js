// يجيب الجديد من الإنترنت دايماً، ويستخدم المحفوظ إذا انقطع
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, {cache:'no-cache'}).then(r => { if (r.ok) { const c = r.clone(); caches.open('njw').then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request)));
});
