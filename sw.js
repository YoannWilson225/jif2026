/* Service worker : met tout le jeu en cache au moment de l'installation,
   puis sert toujours depuis le cache. Une fois la tablette visitée une fois,
   le wifi peut tomber, le jeu continue de fonctionner.

   Ce fichier ne sert QUE quand le jeu est servi en http(s). En ouverture
   directe par file://, il n'est jamais enregistré (voir js/pwa.js) et le jeu
   marche de toute façon, puisque tous les fichiers sont déjà locaux.

   À CHAQUE MODIFICATION D'UN FICHIER DU JEU : incrémenter VERSION ci-dessous,
   sinon les tablettes déjà installées garderont l'ancienne version en cache. */

var VERSION = 'jf-v4';

var FICHIERS = [
  './',
  './index.html',
  './manifest.json',
  './css/fonts.css',
  './css/style.css',
  './fonts/baloo2-latin.woff2',
  './fonts/baloo2-latin-ext.woff2',
  './fonts/nunito-latin.woff2',
  './fonts/nunito-latin-ext.woff2',
  './livraison/contenu-officiel-jif2026.js',
  './js/data-journee.js',
  './js/data-detective.js',
  './js/store.js',
  './js/sons.js',
  './js/journee.js',
  './js/detective.js',
  './js/detective-officiel.js',
  './js/ecrans.js',
  './js/effets.js',
  './js/animateur.js',
  './js/app.js',
  './js/pwa.js',
  './icons/icone.svg',
  './icons/icone-192.png',
  './icons/icone-512.png',
  './icons/icone-maskable-512.png',
  './icons/apple-touch-icon.png',
  './sons/click.mp3',
  './sons/success.mp3',
  './sons/error.mp3',
  './sons/celebration.mp3',
  './sons/disappointment.mp3',
  './sons/counter.mp3',
  './sons/timeover.mp3'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (c) {
      // addAll échoue en bloc si un seul fichier manque : on met en cache un par
      // un pour qu'un fichier absent ne prive pas la tablette de tout le reste.
      return Promise.all(FICHIERS.map(function (f) {
        return c.add(new Request(f, { cache: 'reload' })).catch(function (err) {
          console.warn('[sw] non mis en cache :', f, err && err.message);
        });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (noms) {
      return Promise.all(noms.map(function (n) {
        return n === VERSION ? null : caches.delete(n);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* Cache d'abord : hors ligne par défaut, et aucune latence réseau sur le stand.
   Le réseau ne sert que de secours pour un fichier absent du cache. */
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin !== self.location.origin) return;

  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then(function (rep) {
      if (rep) return rep;
      return fetch(r).then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          var copie = res.clone();
          caches.open(VERSION).then(function (c) { c.put(r, copie); });
        }
        return res;
      }).catch(function () {
        // Hors ligne et rien en cache : pour une navigation, on rend l'accueil.
        if (r.mode === 'navigate') return caches.match('./index.html');
        return new Response('', { status: 504, statusText: 'Hors ligne' });
      });
    })
  );
});

/* Permet à la page de forcer la prise en main immédiate après une mise à jour. */
self.addEventListener('message', function (e) {
  if (e.data === 'passe-devant') self.skipWaiting();
});
