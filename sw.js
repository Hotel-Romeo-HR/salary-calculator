/* 급여계산기 service worker — 네트워크 우선, 오프라인 시 캐시 사용 */
const CACHE_NAME = 'salary-calculator-v2';
const PRECACHE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  /* 페이지 문서는 브라우저 HTTP 캐시(GitHub Pages 10분)를 건너뛰고 항상 네트워크에서 받아
     업데이트가 바로 반영되도록 한다. */
  let networkRequest = request;
  if (request.mode === 'navigate') {
    try {
      networkRequest = new Request(request, { cache: 'no-store' });
    } catch (e) {
      networkRequest = request;
    }
  }

  event.respondWith(
    fetch(networkRequest)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => {
        return caches.match(request, { ignoreSearch: true }).then((cached) => {
          if (cached) return cached;
          if (request.mode === 'navigate') {
            return caches.match('./index.html').then((page) => page || caches.match('./'));
          }
          return Response.error();
        });
      })
  );
});
