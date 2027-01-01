/**
 * Service Worker: macht die App offline nutzbar und nimmt Dateien aus dem Teilen-Menü an.
 *
 * Alle Dateien der App liegen vorab im Cache und kommen immer von dort. So passt nie eine alte
 * Datei zu einer neuen. VERSION nach jeder Änderung an der App erhöhen, sonst sehen die Handys sie nicht.
 */

const VERSION = '1.0.0';
const APP_CACHE = `liegestuetze-app-${VERSION}`;
/** Muss zu js/exchange.js passen. */
const INBOX_CACHE = 'liegestuetze-eingang';
const INBOX_URL = './eingang.txt';

const FILES = [
  './',
  './manifest.webmanifest',
  './css/app.css',
  './fonts/FiraSans-Regular.woff',
  './fonts/FiraSans-SemiBold.woff',
  './fonts/FiraSans-ExtraBold.woff',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './js/app.js',
  './js/context.js',
  './js/exchange.js',
  './js/storage.js',
  './js/sync.js',
  './js/core/dates.js',
  './js/core/model.js',
  './js/core/stats.js',
  './js/core/training.js',
  './js/ui/chart.js',
  './js/ui/dom.js',
  './js/ui/tally.js',
  './js/views/more.js',
  './js/views/overview.js',
  './js/views/setup.js',
  './js/views/shared.js',
  './js/views/statistics.js',
  './js/views/today.js',
  './js/views/training.js',
];

self.addEventListener('install', (event) => {
  // cache: 'reload' umgeht den HTTP-Cache, GitHub Pages liefert sonst bis zu 10 Minuten alte Dateien.
  const requests = FILES.map((url) => new Request(url, { cache: 'reload' }));
  event.waitUntil(caches.open(APP_CACHE).then((cache) => cache.addAll(requests)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      const outdated = names.filter((name) => name.startsWith('liegestuetze-app-') && name !== APP_CACHE);
      await Promise.all(outdated.map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'aktivieren') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.method === 'POST' && url.pathname.endsWith('/empfangen')) event.respondWith(receiveSharedFile(request));
  else if (request.method === 'GET') event.respondWith(fromCache(request));
});

async function fromCache(request) {
  const cache = await caches.open(APP_CACHE);
  // ignoreSearch, damit "./?empfangen" dieselbe Startseite trifft.
  const cached = await cache.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true });
  return cached ?? fetch(request);
}

/** Legt die geteilte Datei ab und öffnet die App, die sie über takeFromInbox() abholt. */
async function receiveSharedFile(request) {
  const file = (await request.formData()).get('datei');
  if (file instanceof File) {
    const inbox = await caches.open(INBOX_CACHE);
    await inbox.put(INBOX_URL, new Response(file));
  }
  return Response.redirect('./?empfangen', 303);
}
