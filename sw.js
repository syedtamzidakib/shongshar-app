/* Makes the app work offline once it is hosted. Change VERSION with every release. */
const VERSION = 'shongshar-1';
const FILES = ['./', 'css/app.css', 'js/logic.js', 'js/store.js', 'js/app.js', 'fonts/baloo-latin.woff2', 'fonts/baloo-bengali.woff2', 'fonts/atkinson.woff2',
  'fonts/hind-bengali-400.woff2', 'fonts/hind-bengali-600.woff2', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'privacy.html', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('shongshar-') && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const want = e.request.mode === 'navigate' && !/\/privacy(\.html)?$/.test(url.pathname) ? './' : e.request;
  e.respondWith(caches.open(VERSION).then(c => c.match(want, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
