// Früher lag die App direkt im Hauptordner und hatte hier einen Service Worker mit Offline-Cache.
// Die App liegt jetzt unter app/. Dieser Service Worker löscht den alten Cache, meldet sich ab
// und lädt offene Fenster neu, damit die neue Startseite bzw. App erscheint.
// Deine eingegebenen Daten sind davon nicht betroffen (sie liegen im Browser-Speicher, nicht im Cache).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('formularhelfer-')).map((k) => caches.delete(k)));
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: 'window' });
    for (const c of clients) c.navigate(c.url);
  })());
});
