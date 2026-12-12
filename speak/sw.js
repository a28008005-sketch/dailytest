/* 웨일리 스피킹 — 오프라인 보관함
 *
 * 설치한 휴대폰에서 인터넷이 약해도 화면과 그림이 빨리 뜨도록 앱 파일을 기기에 보관한다.
 * - 앱 화면(html)과 오늘 배운 내용 자료는 먼저 인터넷에서 새로 받고, 안 되면 보관본을 쓴다.
 *   그래야 선생님이 고치면 다음에 열 때 바로 바뀐다.
 * - 그림·아이콘·글꼴은 보관본을 먼저 쓴다.
 * - 학원 서버(로그인·채점·녹음 전송)는 절대 보관하지 않는다.
 */
var VERSION = 'speak-2026-12-13b';
var SHELL = [
  './', './index.html', './report.html', './install.html', './manifest.webmanifest',
  './audio-map.js', './free-sets.js', './avatar.js', './stress-pat.js', './prosody.js', './whale-scorer.js', './scorer-worker.js', './model/vocab.json', './model/scorer.json', './model/lexicon-ipa.json',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png',
  '../arcade/img/bgSea.jpg',
  '../arcade/img/whale.webp', '../arcade/img/whale_happy.webp', '../arcade/img/whale_sad.webp',
  '../arcade/img/whale_swim.webp', '../arcade/img/whale_wow.webp',
  '../arcade/img/crab_happy.webp', '../arcade/img/octo_happy.webp', '../arcade/img/turtle_happy.webp',
  '../arcade/img/seal_happy.webp', '../arcade/img/clown_happy.webp'
];
var STATIC_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(VERSION).then(function (cache) {
    return Promise.all(SHELL.map(function (u) { return cache.add(u).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('speak-') === 0 && k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function networkFirst(req) {
  return fetch(req).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () { return caches.match(req, { ignoreSearch: true }); });
}
function cacheFirst(req) {
  return caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      if (res && (res.ok || res.type === 'opaque')) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
      return res;
    });
  });
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.hostname.indexOf('workers.dev') >= 0) return;               // 학원 서버는 늘 실제로
  if (STATIC_HOSTS.indexOf(url.hostname) >= 0) { event.respondWith(cacheFirst(req)); return; }
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate' || /\.html$|\/$/.test(url.pathname) || /\.webmanifest$/.test(url.pathname)) { event.respondWith(networkFirst(req)); return; }
  if (/\.(js|json)$/.test(url.pathname)) { event.respondWith(networkFirst(req)); return; }
  if (/\.(png|jpg|webp|svg|woff2?|mp3)$/.test(url.pathname)) { event.respondWith(cacheFirst(req)); return; }
});
