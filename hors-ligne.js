// Garde une copie du widget sur l'ordinateur, pour qu'il s'ouvre même sans internet.
// Règle : la version de GitHub d'abord ; si elle tarde trop ou ne répond pas, la copie.
// La copie se met à jour toute seule : il n'y a aucune liste de fichiers à tenir.

const PATIENCE = 3000;   // à chaque ouverture, on laisse 3 secondes à GitHub, en tout
let limite = 0;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (evenement) => evenement.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (evenement) => {
  const { request: demande } = evenement;
  // Seuls les fichiers du widget sont copiés. Ce que l'éditeur demande à GitHub passe toujours en direct.
  if (new URL(demande.url).origin === location.origin) evenement.respondWith(repondre(demande));
});

async function repondre(demande) {
  // Ce qui est demandé plus tard (un autre design, l'éditeur) a droit à son propre délai.
  if (demande.mode === 'navigate' || Date.now() > limite + PATIENCE) limite = Date.now() + PATIENCE;

  const copies = await caches.open('affirmations');
  const copie = await copies.match(demande);

  // On redemande l'adresse, et non « demande » : sinon le navigateur peut ressortir sa propre réserve, vieille de 10 minutes.
  const enLigne = fetch(demande.url, { cache: 'no-cache' }).then((reponse) => {
    if (reponse.ok) copies.put(demande, reponse.clone());
    return reponse.ok || !copie ? reponse : copie;
  });
  if (!copie) return enLigne;

  const tropLong = new Promise((fini) => setTimeout(fini, limite - Date.now(), copie));
  return Promise.race([enLigne.catch(() => copie), tropLong]);
}
