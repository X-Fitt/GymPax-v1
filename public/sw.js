const CACHE_NAME = 'gympax-pwa-v4';
const APP_SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png',
  '/icon.svg',
  '/assets/aistudio/Workout_Plans_490f049f.png',
  '/assets/aistudio/My_Workouts_392da7d3.png',
  '/assets/aistudio/Progress___PR_s_614de3ee.png',
  '/assets/aistudio/Social_Feed_11004b18.png',
  '/assets/aistudio/Calendar_41f414bc.png',
  '/assets/aistudio/Exercises_553a3628.png',
  '/assets/Videos/1_workouts_plan.mp4',
  '/assets/Videos/2_my_workouts.mp4',
  '/assets/Videos/3_progress.mp4',
  '/assets/Videos/4_social_feed.mp4',
  '/assets/Videos/5_calendar.mp4',
  '/assets/Videos/6_exercises.mp4'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL_ASSETS).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (
              key !== CACHE_NAME &&
              key !== 'gympax-video-cache-v1' &&
              key !== 'gympax-exercise-video-cache-v1'
            ) {
              return caches.delete(key);
            }
            return undefined;
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const isSameOrigin = url.origin === self.location.origin;
  const isCdnMedia =
    url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'images.unsplash.com';

  if (!isSameOrigin && !isCdnMedia) return;

  // Bypass service worker cache for API calls, partial range headers, and Vite dev-server module requests
  if (
    request.headers.has('range') ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return;
  }

  // Cache-first for all local /assets/ and CDN exercise videos / Unsplash workout images
  if (isCdnMedia || url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) return cachedResponse;
        return fetch(request).then((response) => {
          if (
            response &&
            response.status === 200 &&
            (response.type === 'basic' || response.type === 'cors')
          ) {
            const responseClone = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseClone).catch(() => undefined);
            });
          }
          return response;
        });
      })
    );
    return;
  }

  // Network-first for navigation and static app shell assets with offline cache fallback
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseClone).catch(() => undefined);
          });
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          if (request.mode === 'navigate') {
            return caches.match('/index.html');
          }
          return Response.error();
        })
      )
  );
});
