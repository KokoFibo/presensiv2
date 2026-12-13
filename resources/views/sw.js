const CACHE_NAME = 'presensiv2-shell-v10';
const APP_SHELL = [
    '/',
    '/manifest.webmanifest',
    '/favicon.ico',
    '/favicon-16x16.png',
    '/favicon-32x32.png',
    '/pwa-192.png',
    '/pwa-512.png',
    '/pwa-maskable-192.png',
    '/pwa-maskable-512.png',
    '/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    const url = new URL(event.request.url);
    if (url.origin !== self.location.origin) return;

    if (
        url.pathname.startsWith('/@')
        || url.pathname.startsWith('/resources/')
        || url.pathname.startsWith('/node_modules/')
        || url.pathname.startsWith('/__vite')
    ) {
        return;
    }

    if (event.request.mode === 'navigate') {
        event.respondWith(
            fetch(event.request)
                .then((response) => {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put('/', copy));
                    return response;
                })
                .catch(() => caches.match('/')),
        );
        return;
    }

    event.respondWith(
        caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
            if (response.ok) {
                const copy = response.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
            }
            return response;
        })),
    );
});

self.addEventListener('push', (event) => {
    let payload = {};

    try {
        payload = event.data ? event.data.json() : {};
    } catch {
        payload = {};
    }

    const title = payload.title || 'Presensi';
    const options = {
        body: payload.body || 'Ada pembaruan pengajuan cuti.',
        icon: '/pwa-192.png',
        badge: '/pwa-192.png',
        data: {
            url: payload.url || '/leave',
        },
    };

    const badgePromise = typeof self.registration.setAppBadge === 'function'
        ? self.registration.setAppBadge(1).catch(() => undefined)
        : Promise.resolve();

    event.waitUntil(Promise.all([
        self.registration.showNotification(title, options),
        badgePromise,
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
            windows.forEach((client) => client.postMessage({
                type: 'notification-received',
                url: options.data.url,
            }));
        }),
    ]));
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const target = new URL(event.notification.data?.url || '/leave', self.location.origin).href;

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
            const existing = windows.find((client) => client.url.startsWith(self.location.origin));
            if (existing) {
                existing.navigate(target);
                return existing.focus();
            }

            return clients.openWindow(target);
        }),
    );
});
