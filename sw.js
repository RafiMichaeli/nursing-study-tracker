// sw.js — retired (2026-12-01). The tracker moved to https://www.nstsapp.com.
//
// A browser that installed the old worker fetches this file on its next
// update check, installs it and activates it at once. It deletes every
// cache, unregisters itself and reloads open tabs, which then get the
// redirect page from the network. It has no fetch handler, so it never
// serves anything.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) await caches.delete(k);
    await self.registration.unregister();
    for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
  })());
});
