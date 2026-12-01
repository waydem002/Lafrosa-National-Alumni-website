// Minimal service worker: lets phones offer "Install app". It caches nothing, so members always get the latest site.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', () => {})
