// Service worker de Trader Quiz (généré par scripts/build-ipad.mjs) : tout le site est gardé dans l'appareil.
const CACHE = 'trader-quiz-4ed36fae19db';
const ASSETS = ["./","app.js","apple-touch-icon.png","chart.js","data-categories.js","data-glossaire.js","data-index.js","data-macro-annonces.js","data-macro-banques.js","data-macro-devises.js","data-macro-indicateurs.js","data-macro-intermarche.js","data-macro-taux.js","data-pa-bougies.js","data-pa-entrees.js","data-pa-liquidite.js","data-pa-risque.js","data-pa-structure.js","data-pa-zones.js","favicon.svg","fonts.css","icon-192.png","icon-512.png","inter-latin-ext-wght-normal.woff2","inter-latin-wght-normal.woff2","jetbrains-mono-latin-ext-wght-normal.woff2","jetbrains-mono-latin-wght-normal.woff2","local-api.js","manifest.webmanifest","me.js","merge.js","player.js","quiz.js","session.js","sora-latin-ext-wght-normal.woff2","sora-latin-wght-normal.woff2","store.js","style.css","terms.js","ui.js","views-account.js","views-auth.js","views-glossary.js","views-home.js","views-level.js","views-play.js","views-profile.js","views-report.js","views-sessions.js","views-setup.js"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('trader-quiz-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// D'abord la copie gardée dans l'appareil (marche sans internet) ; sinon le réseau.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const key = req.mode === 'navigate' ? './' : req;
  e.respondWith(
    caches.open(CACHE).then((c) =>
      c.match(key, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) c.put(req, res.clone());
        return res;
      })),
    ),
  );
});
