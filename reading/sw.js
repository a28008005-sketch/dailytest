// 항상 새 화면을 먼저 받고, 인터넷이 끊겼을 때만 저장해 둔 화면을 연다.
// 같은 주소를 쓰는 다른 고래영어 앱의 보관함은 건드리지 않는다(이름이 gorae-reading- 인 것만 정리).
const BOX = 'gorae-reading-v1';
self.addEventListener('install', e => { e.waitUntil(caches.open(BOX).then(c => c.addAll(['./', 'content.js', 'manifest.webmanifest', 'icon-192.png']))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('gorae-reading-') && k !== BOX).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(BOX).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.open(BOX).then(async c => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('./')) || Response.error())));
});
