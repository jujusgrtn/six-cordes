// Service worker de Six Cordes : mode hors ligne.
// Tous les fichiers de l'app sont mis en cache à l'installation.
// En ligne, le réseau est prioritaire (le site reste à jour) ; hors ligne, le cache prend le relais.
// Change VERSION quand tu ajoutes, renommes ou supprimes un fichier de la liste ASSETS.
const VERSION = 'six-cordes-v2';
const NETWORK_TIMEOUT = 4000;
const ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/app.js',
  './js/theory.js',
  './js/fretboard.js',
  './js/lessons.js',
  './js/store.js',
  './js/audio.js',
  './favicon.svg',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('six-cordes-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function fromNetwork(request) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), NETWORK_TIMEOUT);
    fetch(request).then((response) => {
      clearTimeout(timer);
      if (response.ok) {
        const copy = response.clone();
        caches.open(VERSION).then((cache) => cache.put(request, copy));
      }
      resolve(response);
    }, (err) => { clearTimeout(timer); reject(err); });
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const isPage = request.mode === 'navigate';
  event.respondWith(
    fromNetwork(request).catch(async () => {
      const cached = await caches.match(request, { ignoreSearch: true });
      if (cached) return cached;
      if (isPage) return caches.match('./index.html');
      return Response.error();
    })
  );
});
