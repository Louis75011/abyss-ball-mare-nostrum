/*
 * Service worker d'ABYSS BALL : Mare Nostrum.
 * - Page : réseau d'abord (nouvelle version dès qu'elle existe), cache en secours hors ligne.
 * - Fichiers du jeu : cache d'abord.
 * Pour forcer une mise à jour chez tous les joueurs, incrémenter VERSION.
 */
const VERSION = 'v1.8.0';
const CACHE = `abyss-${VERSION}`;
const SHELL = ['./', 'index.html', 'css/tailwind.css', 'js/intro.js', 'js/bande.js', 'js/affiche.js', 'img/bande/2.jpg', 'img/bande/3.jpg', 'img/bande/4.jpg', 'img/bande/5.jpg', 'img/bande/6.jpg', 'img/bande/7.jpg', 'js/socle.js', 'js/ambiance.js', 'js/jeu.js', 'js/extras.js', 'polices/polices.css', 'polices/cinzel-700.woff2', 'polices/cinzel-900.woff2', 'polices/inter-400.woff2', 'polices/inter-600.woff2', 'polices/inter-700.woff2', 'polices/inter-800.woff2', 'polices/orbitron-600.woff2', 'polices/orbitron-800.woff2', 'manifest.webmanifest', 'icons/icon.svg'];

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

  // Rien d'extérieur n'est mis en cache : tout le jeu est servi par le site.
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
});
