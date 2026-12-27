/* 고래 학습패드 보관함 — 같은 주소에 다른 앱(보카·스피킹·카드)의 보관함도 있으니 pad- 로 시작하는 것만 정리한다 */
var VERSION = 'pad-2026-12-27';
var SHELL = ['./', './manifest.webmanifest', '../shared/pad.js', './icons/icon-192.png', '../voca/icons/icon-512.png?v=set1', '../speak/icons/icon-512.png?v=set1', '../cards/icons/icon-512.png?v=set1', '../speak/img/bg-sea-hd.webp', '../arcade/img/whale_happy.webp'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return Promise.all(SHELL.map(function (u) { return c.add(new Request(u, { cache: 'no-cache' })).catch(function () {}); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('pad-') === 0 && k !== VERSION; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  var net = fetch(e.request).then(function (r) { if (r && r.ok) { var c2 = r.clone(); caches.open(VERSION).then(function (c) { c.put(e.request, c2); }); } return r; });
  var kept = function () { return caches.match(e.request, { ignoreSearch: true }); };
  // 새 화면을 먼저 받되 3초 넘게 걸리면 보관본을 바로 보여 준다
  e.respondWith(Promise.race([net.catch(function () { return null; }), new Promise(function (ok) { setTimeout(ok, 3000); }).then(kept)]).then(function (r) { return r || kept().then(function (k) { return k || net; }); }));
});
