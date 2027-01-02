const WHSF_CACHE_NAME = 'whsf-pwa-v311';
const WHSF_OFFLINE_URL = '/offline.html';

const WHSF_CORE_ASSETS = [
  '/',
  '/index.html',
  '/about.html',
  '/mobile-app-admin.html',
  '/programs.html',
  // Trust Trail works offline after one visit: keep these versions in step with trust-trail*.html and mil-app.html
  '/mil-lab.html',
  '/trust-trail.html',
  '/trust-trail-kit.html',
  '/trust-trail-results.html',
  '/trust-trail.css?v=2',
  '/trust-trail-data.js?v=1',
  '/trust-trail.js?v=2',
  '/mil-app.html',
  '/mil-app.webmanifest',
  '/mil-app.css?v=2',
  '/mil-check.js?v=1',
  '/mil-app.js?v=3',
  '/learn.html',
  '/learn.css?v=1',
  '/learn.js?v=1',
  '/learn-digital-safety.js?v=1',
  '/assets/home/girls-in-ai-africa.jpg',
  '/mil-lessons.js?v=1',
  '/mil-guides.js?v=1',
  '/assets/programs/mil-lab-team-800.jpg',
  '/trust-trail-pcm.js?v=1',
  '/assets/mil-icon-192.png',
  '/trust-trail-kit.js?v=1',
  '/trust-trail-results.js?v=1',
  '/styles.css?v=154',
  '/gx.css?v=7',
  '/gx-page.css?v=22',
  '/theme.css?v=3',
  '/robotic-drone-programme.html',
  '/girls-in-ict-tech-excursion.html',
  '/media-information-library.html',
  '/media-information-library/',
  '/innovation.html',
  '/contact.html',
  '/privacy-policy.html',
  '/child-safeguarding-policy.html',
  '/opportunities.html',
  '/innovation-support-building.html',
  '/student-projects.html',
  '/impact-dashboard.html',
  '/impact-data.js',
  '/impact-experience.js',
  '/impact-reference.css',
  '/milestone.css',
  '/programme-girls-in-ict.html',
  '/programme-robotics-drones.html',
  '/governance.html',
  '/transparency.html',
  '/responsible-ai.html',
  '/newsroom.html',
  '/media-library.html',
  '/donor-portal.html',
  '/corporate-partnerships.html',
  '/content-data.js',
  '/content-hub.js',
  '/verify-certificate.html',
  '/styles.css',
  '/homepage-reference.css',
  '/programs-reference.css',
  '/mil-platform.js',
  '/script.js',
  '/manifest.webmanifest',
  WHSF_OFFLINE_URL,
  '/assets/whsf-logo.jpg',
  '/assets/impact/whsf-girls-certificates-2026.jpg',
  '/assets/partners/whsf-partnership-recognition.jpg',
  '/assets/contact/whsf-contact-learner.jpg',
  '/assets/programs/whsf-drone-practical-header.jpg',
  '/assets/awards/london-data-center-world-award-2025-winner.jpg',
  '/assets/programs/media-information-library.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(WHSF_CACHE_NAME).then((cache) => cache.addAll(WHSF_CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter((cacheName) => cacheName !== WHSF_CACHE_NAME)
          .map((cacheName) => caches.delete(cacheName))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // A message shared from another app into the installed MIL Lab. It goes after the #, which browsers never send to a server.
  if (event.request.method === 'POST' && new URL(event.request.url).pathname === '/check-shared') {
    event.respondWith(event.request.formData().then((form) => {
      const text = ['title', 'text', 'url'].map((k) => form.get(k)).filter(Boolean).join(' ').slice(0, 4000);
      return Response.redirect(`/mil-app.html#check/text=${encodeURIComponent(text)}`, 303);
    }).catch(() => Response.redirect('/mil-app.html#check', 303)));
    return;
  }
  if (event.request.method !== 'GET') return;

  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) return;
  const shouldRefreshFirst =
    event.request.destination === 'script' ||
    event.request.destination === 'style' ||
    requestUrl.pathname.endsWith('.html') ||
    requestUrl.pathname === '/mobile-app' ||
    requestUrl.pathname === '/mobile-app-admin';

  if (event.request.mode === 'navigate' || shouldRefreshFirst) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (!response || response.status !== 200) return response;
          const copy = response.clone();
          caches.open(WHSF_CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(async () => {
          // links shared on WhatsApp or Facebook often carry extra ?text, so pages match without it
          const cachedPage = await caches.match(event.request, { ignoreSearch: event.request.mode === 'navigate' });
          return cachedPage || caches.match(WHSF_OFFLINE_URL);
        })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) return cachedResponse;
      return fetch(event.request)
        .then((response) => {
          if (!response || response.status !== 200) return response;
          const responseCopy = response.clone();
          caches.open(WHSF_CACHE_NAME).then((cache) => cache.put(event.request, responseCopy));
          return response;
        })
        .catch(() => {
          if (event.request.destination === 'document') {
            return caches.match(WHSF_OFFLINE_URL);
          }
          return Response.error();
        });
    })
  );
});

// Phone / browser push (Forum -> Me -> Phone notifications). Sent by api/official-post-email.js.
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data && event.data.text() }; }
  const url = typeof data.url === 'string' && data.url.startsWith('/') ? data.url : '/forum.html#alerts';
  event.waitUntil(self.registration.showNotification(data.title || 'WHSF Forum', {
    body: data.body || 'There is a new update on the WHSF Forum.',
    icon: '/assets/whsf-logo.jpg',
    badge: '/assets/whsf-logo.jpg',
    tag: data.tag || 'whsf-forum',
    data: { url }
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/forum.html', self.location.origin).href;
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const open = list.find((c) => c.url.startsWith(self.location.origin) && c.url.includes('/forum.html'));
    if (open) { open.navigate(url).catch(() => {}); return open.focus(); }
    return clients.openWindow(url);
  }));
});
