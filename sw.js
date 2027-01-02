// Service worker : le jeu marche hors ligne une fois ouvert une fois en ligne.
// À chaque nouvelle version (BUILD change), tous les fichiers du site sont mis en cache d'un coup puis les anciens caches
// sont supprimés : hors ligne, on retrouve toujours UNE version complète, la dernière visitée en ligne.
// Réseau d'abord (dernière version si on est connecté), cache sinon. Les deux constantes ci-dessous sont remplies au build (vite.config.ts).
const BUILD = 'd6f1a8e-2027-01-02';
const FICHIERS = ["apple-touch-icon.png","assets/analyse-worker-DdThxtQJ.js","assets/cinzel-latin-600-normal-CH_LB4su.woff","assets/cinzel-latin-600-normal-Dd5YO2UX.woff2","assets/cinzel-latin-700-normal-C-gK7hA8.woff","assets/cinzel-latin-700-normal-Dkw14w9r.woff2","assets/cinzel-latin-ext-600-normal-BEFdM_VE.woff2","assets/cinzel-latin-ext-600-normal-BY9Mq9iK.woff","assets/cinzel-latin-ext-700-normal-C24KFjuG.woff2","assets/cinzel-latin-ext-700-normal-CORa-yIv.woff","assets/defis-corrections-OdXpmTih.js","assets/envoi-Nccdd753.js","assets/ia-worker-D8-3oyXM.js","assets/main-DbK4Mp4H.js","assets/main-UGgcU7z-.css","assets/outfit-latin-400-normal-BGsTXAXT.woff2","assets/outfit-latin-400-normal-DMwTpYkH.woff","assets/outfit-latin-600-normal-B7SfZ07L.woff2","assets/outfit-latin-600-normal-BEfTtDA7.woff","assets/outfit-latin-800-normal-BRHLSPcU.woff","assets/outfit-latin-800-normal-CQna6-G7.woff2","assets/outfit-latin-ext-400-normal-5tcqmc2S.woff2","assets/outfit-latin-ext-400-normal-DHm7mdGe.woff","assets/outfit-latin-ext-600-normal-B85nYjL1.woff2","assets/outfit-latin-ext-600-normal-CWJcPgd7.woff","assets/outfit-latin-ext-800-normal-DRv2ic_2.woff2","assets/outfit-latin-ext-800-normal-DyhPHUt-.woff","assets/playfair-display-cyrillic-400-italic-24vVh5t9.woff","assets/playfair-display-cyrillic-400-italic-drKdN10-.woff2","assets/playfair-display-cyrillic-600-normal-DbWAkkgN.woff","assets/playfair-display-cyrillic-600-normal-oLY6jnZ7.woff2","assets/playfair-display-latin-400-italic-hIeePEuE.woff","assets/playfair-display-latin-400-italic-LeeEXsx5.woff2","assets/playfair-display-latin-600-normal-CxxueQ0Z.woff","assets/playfair-display-latin-600-normal-CZLGqjJe.woff2","assets/playfair-display-latin-ext-400-italic-CZOjvne0.woff","assets/playfair-display-latin-ext-400-italic-zVOgzDMq.woff2","assets/playfair-display-latin-ext-600-normal-BumBfC1v.woff","assets/playfair-display-latin-ext-600-normal-CEjQclLc.woff2","assets/playfair-display-vietnamese-400-italic-CD15TOr5.woff2","assets/playfair-display-vietnamese-400-italic-Cpv4sfwY.woff","assets/playfair-display-vietnamese-600-normal-BPJkAZPN.woff","assets/playfair-display-vietnamese-600-normal-ICsRR-qJ.woff2","assets/voix-liste-A3cRU4df.js","cartes/classique/cartes.svg","cartes/classique/CREDITS.txt","cartes/classique/LICENSE-LGPL.txt","cartes/historique-v2.webp","conditions.html","confidentialite.html","etapes/adeux.webp","etapes/atout.webp","etapes/bonus.webp","etapes/choisir.webp","etapes/compte.webp","etapes/contrat.webp","etapes/couper.webp","etapes/depart.webp","etapes/donne.webp","etapes/donner.webp","etapes/ecouter.webp","etapes/encheres.webp","etapes/flair.webp","etapes/laisser.webp","etapes/partie.webp","etapes/piege.webp","etapes/pli.webp","etapes/points.webp","etapes/pousser.webp","etapes/promettre.webp","etapes/retenir.webp","etapes/sauver.webp","etapes/score.webp","etapes/soutenir.webp","exemples-erreurs.json","fx/belote.mp3","fx/rebelote.mp3","fx/reine.png","fx/roi.png","icon-192.png","icon-512.png","icon-entrainer-3.png","icon-maskable-512.png","icon.svg","index.html","logo.svg","manifest.webmanifest","rebelote.jpg","stats-ia.json"];
const CACHE = 'coinche-' + BUILD;
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.add('./index.html'); // indispensable : sans lui, l'installation échoue et l'ancienne version reste
    await Promise.allSettled(['./', ...FICHIERS].map((f) => c.add(f)));
  }));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && !k.startsWith('voix-roi')).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (new URL(req.url).pathname.includes('/voix/')) return; // la voix du roi se garde elle-même (src/voix-roi.ts), d'une version à l'autre
  e.respondWith(
    fetch(req)
      .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })
      .catch(() => caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === 'navigate' ? c.match('./index.html') : undefined) || Response.error()))),
  );
});

// Notifications (défi du jour, classement de la semaine, messages d'amis) : le texte vient du serveur (supabase/functions/rappels).
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json(); } catch { /* message vide ou illisible : texte par défaut */ }
  e.waitUntil(self.registration.showNotification(d.titre || 'Rebelote', { body: d.texte || 'Le défi du jour t’attend.', icon: 'icon-192.png', tag: d.sorte || 'rebelote', data: d.vers || 'defi', lang: 'fr' }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const vers = String(e.notification.data || 'defi'), table = /^table:(\w+)$/.exec(vers); // « defi », « amis » ou « table:CODE »
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((l) => {
    if (l.length) { l[0].postMessage(vers); return l[0].focus(); }
    return self.clients.openWindow(table ? './?table=' + table[1] : vers === 'amis' ? './?amis=1' : './?defi=1');
  }));
});
