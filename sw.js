const CACHE = 'utaun-v2';

const CORE = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './UtaunWeb%20Korean/',
  './UtaunWeb%20Korean/index.html',
  './-Utaun/',
  './-Utaun/index.html',
  './consonants/list.json'
];

async function precache(cache) {
  // 1つ失敗しても全体を止めない
  await Promise.all(CORE.map(url => cache.add(url).catch(() => {})));
  // 子音wavも最初から全部入れる（初回表示ではSWがまだ効かず保存されないため）
  try {
    const res = await fetch('./consonants/list.json');
    if (!res.ok) return;
    const text = await res.text();
    const names = text.split(/\r?\n/).map(s => s.trim()).filter(s => s.endsWith('.wav'));
    await Promise.all(names.map(name =>
      cache.add('./consonants/' + encodeURIComponent(name)).catch(() => {})
    ));
  } catch (e) { /* オフライン等では次回に回す */ }
}

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(precache).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => {
      const net = fetch(e.request).then(res => {
        if (res.ok && new URL(e.request.url).origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
