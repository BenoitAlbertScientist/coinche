// Service worker : le jeu marche hors ligne une fois ouvert une fois en ligne.
// À chaque nouvelle version (BUILD change), tous les fichiers du site sont mis en cache d'un coup puis les anciens caches
// sont supprimés : hors ligne, on retrouve toujours UNE version complète, la dernière visitée en ligne.
// Réseau d'abord (dernière version si on est connecté), cache sinon. Les deux constantes ci-dessous sont remplies au build (vite.config.ts).
const BUILD = '1f5881d-2026-12-19';
const FICHIERS = ["apple-touch-icon.png","assets/analyse-worker-i2vHmTc1.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cinzel-latin-700-normal-C-gK7hA8.woff","assets/cinzel-latin-700-normal-Dkw14w9r.woff2","assets/cinzel-latin-ext-600-normal-BEFdM_VE.woff2","assets/cinzel-latin-ext-600-normal-BY9Mq9iK.woff","assets/cinzel-latin-ext-700-normal-C24KFjuG.woff2","assets/cinzel-latin-ext-700-normal-CORa-yIv.woff","assets/envoi-CujKlV2f.js","assets/ia-worker-OMgQiK30.js","assets/main-BeQ7mDny.css","assets/main-DhmjWcyN.js","assets/outfit-latin-400-normal-BGsTXAXT.woff2","assets/outfit-latin-400-normal-DMwTpYkH.woff","assets/outfit-latin-600-normal-B7SfZ07L.woff2","assets/outfit-latin-600-normal-BEfTtDA7.woff","assets/outfit-latin-800-normal-BRHLSPcU.woff","assets/outfit-latin-800-normal-CQna6-G7.woff2","assets/outfit-latin-ext-400-normal-5tcqmc2S.woff2","assets/outfit-latin-ext-400-normal-DHm7mdGe.woff","assets/outfit-latin-ext-600-normal-B85nYjL1.woff2","assets/outfit-latin-ext-600-normal-CWJcPgd7.woff","assets/outfit-latin-ext-800-normal-DRv2ic_2.woff2","assets/outfit-latin-ext-800-normal-DyhPHUt-.woff","assets/playfair-display-cyrillic-400-italic-24vVh5t9.woff","assets/playfair-display-cyrillic-400-italic-drKdN10-.woff2","assets/playfair-display-cyrillic-600-normal-DbWAkkgN.woff","assets/playfair-display-cyrillic-600-normal-oLY6jnZ7.woff2","assets/playfair-display-latin-400-italic-hIeePEuE.woff","assets/playfair-display-latin-400-italic-LeeEXsx5.woff2","assets/playfair-display-latin-600-normal-CxxueQ0Z.woff","assets/playfair-display-latin-600-normal-CZLGqjJe.woff2","assets/playfair-display-latin-ext-400-italic-CZOjvne0.woff","assets/playfair-display-latin-ext-400-italic-zVOgzDMq.woff2","assets/playfair-display-latin-ext-600-normal-BumBfC1v.woff","assets/playfair-display-latin-ext-600-normal-CEjQclLc.woff2","assets/playfair-display-vietnamese-400-italic-CD15TOr5.woff2","assets/playfair-display-vietnamese-400-italic-Cpv4sfwY.woff","assets/playfair-display-vietnamese-600-normal-BPJkAZPN.woff","assets/playfair-display-vietnamese-600-normal-ICsRR-qJ.woff2","cartes/classique/cartes.svg","cartes/classique/CREDITS.txt","cartes/classique/LICENSE-LGPL.txt","cartes/historique-v2.webp","conditions.html","confidentialite.html","exemples-erreurs.json","icon-192.png","icon-512.png","icon-entrainer-3.png","icon-maskable-512.png","icon.svg","index.html","logo.svg","manifest.webmanifest","rebelote.jpg","stats-ia.json"];
const CACHE = 'coinche-' + BUILD;
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.add('./index.html'); // indispensable : sans lui, l'installation échoue et l'ancienne version reste
    await Promise.allSettled(['./', ...FICHIERS].map((f) => c.add(f)));
  }));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })
      .catch(() => caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === 'navigate' ? c.match('./index.html') : undefined) || Response.error()))),
  );
});
