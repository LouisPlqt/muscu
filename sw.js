/* Service worker : l'app marche sans réseau.
   Avec du réseau, on récupère toujours la dernière version des fichiers (donc une mise à jour
   arrive toute seule dès qu'on remplace les fichiers en ligne). Sans réseau, ou si le réseau
   met plus de 2,5 s à répondre, on sert la copie gardée sur le téléphone. */
const CACHE = 'muscu-cache';
const FILES = [
  './', './index.html', './manifest.webmanifest', './foods.js',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png',
  './fonts/barlow-latin-400-normal.woff2', './fonts/barlow-latin-500-normal.woff2', './fonts/barlow-latin-600-normal.woff2',
  './fonts/barlow-condensed-latin-600-normal.woff2', './fonts/barlow-condensed-latin-700-normal.woff2'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;

  const fromNetwork = fetch(new Request(e.request.url, { cache: 'no-cache' })).then(res => {
    if (res && res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
    }
    return res;
  });
  const timeout = new Promise((_, reject) => setTimeout(reject, 2500));

  e.respondWith(
    Promise.race([fromNetwork, timeout]).catch(() =>
      caches.match(e.request, { ignoreSearch: true }).then(hit =>
        hit || (e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())
      )
    )
  );
});
