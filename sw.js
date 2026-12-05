// オフラインでも遊べるようにするためのサービスワーカー
// ゲームを更新したら VERSION の数字を上げると、みんなのスマホに新しい版が届きます
const VERSION = 'v10';
const CACHE = 'ramen-' + VERSION;
const APP = ['./', 'index.html', 'manifest.webmanifest',
  'icon-180.png', 'icon-192.png', 'icon-512.png', 'maskable-512.png',
  'img/bowl1.webp', 'img/bowl2.webp', 'img/bowl3.webp', 'img/bowl4.webp', 'img/bowl5.webp', 'img/bowl6.webp', 'img/bowl7.webp'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // フォント（Google Fonts）は一度読み込んだら保存して、次からはオフラインでも使う
  if (url.hostname.endsWith('googleapis.com') || url.hostname.endsWith('gstatic.com')) {
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => hit ||
      fetch(req).then(res => { c.put(req, res.clone()); return res; }))));
    return;
  }
  if (url.origin !== location.origin) return;
  // ゲーム本体：まずネットから新しい版を取りに行き、圏外なら保存済みの版で起動
  e.respondWith(fetch(req).then(res => {
    const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res;
  }).catch(() => caches.match(req).then(hit => hit || caches.match('index.html'))));
});
