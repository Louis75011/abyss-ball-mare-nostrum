/*
 * Service worker d'ABYSS BALL : Mare Nostrum.
 * - Page : réseau d'abord (nouvelle version dès qu'elle existe), cache en secours hors ligne.
 * - Fichiers du jeu : cache d'abord.
 * - Polices Google : cache puis rafraîchissement en arrière-plan.
 * Pour forcer une mise à jour chez tous les joueurs, incrémenter VERSION.
 */
const VERSION = 'v5';
const CACHE = `abyss-${VERSION}`;
const CACHEABLE_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const SHELL = ['./', 'index.html', 'css/tailwind.css', 'js/intro.js', 'js/socle.js', 'js/jeu.js', 'js/extras.js', 'manifest.webmanifest', 'icons/icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    if (req.mode === 'navigate') {
      event.respondWith(
        fetch(req)
          .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('index.html', copy)); return res; })
          .catch(() => caches.match('index.html'))
      );
      return;
    }
    // Scripts du jeu : réseau d'abord aussi, pour ne jamais mélanger une page neuve et un moteur ancien.
    event.respondWith(
      fetch(req)
        .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })
        .catch(() => caches.match(req))
    );
    return;
  }

  if (!CACHEABLE_HOSTS.includes(url.hostname)) return;
  event.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(req).then((hit) => {
        const network = fetch(req)
          .then((res) => { if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()); return res; })
          .catch(() => hit);
        return hit || network;
      })
    )
  );
});
