// Garde une copie du widget sur l'ordinateur, pour qu'il s'ouvre même sans internet.
// Règle : la version de GitHub d'abord ; si elle tarde trop ou ne répond pas, la copie.
// La copie se met à jour toute seule : il n'y a aucune liste de fichiers à tenir.

const PATIENCE = 3000;   // à chaque ouverture, on laisse 3 secondes à GitHub, en tout
let limite = 0;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (evenement) => evenement.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (evenement) => evenement.respondWith(repondre(evenement.request)));

async function repondre(demande) {
  if (demande.mode === 'navigate') limite = Date.now() + PATIENCE;

  const copies = await caches.open('affirmations');
  const copie = await copies.match(demande);

  const enLigne = fetch(demande, { cache: 'no-cache' }).then((reponse) => {
    if (reponse.ok) copies.put(demande, reponse.clone());
    return reponse.ok || !copie ? reponse : copie;
  });
  if (!copie) return enLigne;

  const tropLong = new Promise((fini) => setTimeout(fini, limite - Date.now(), copie));
  return Promise.race([enLigne.catch(() => copie), tropLong]);
}
