// Lit et enregistre un fichier directement dans le dépôt GitHub.
// L'adresse du widget donne le nom du dépôt : https://COMPTE.github.io/DEPOT/

const compte = location.hostname.split('.')[0];
const depot = location.pathname.split('/')[1];

// La page où l'on modifie un fichier à la main.
export const pageDuFichier = (chemin) => `https://github.com/${compte}/${depot}/edit/main/${chemin}`;

// La page où l'on crée une clé, déjà remplie : valable un an, pour écrire dans le dépôt que l'on choisira.
export const pageDeLaCle = `https://github.com/settings/personal-access-tokens/new?name=${depot}&expires_in=366&contents=write`;

// « sha » est le numéro de version du fichier. GitHub le redemande pour enregistrer :
// ainsi, on n'écrase jamais un changement fait ailleurs entre-temps.
export async function lire(chemin) {
  const reponse = await demander(chemin);
  if (!reponse.ok) throw new Error(`GitHub a répondu par une erreur (${reponse.status}). Réessayez plus tard.`);
  const { content, sha } = await reponse.json();
  return { texte: new TextDecoder().decode(Uint8Array.fromBase64(content)), sha };
}

export async function enregistrer(chemin, texte, sha, cle) {
  const reponse = await demander(chemin, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'Phrases modifiées depuis le widget',
      content: new TextEncoder().encode(texte).toBase64(),
      sha,
    }),
  });
  if (reponse.ok) return (await reponse.json()).content.sha;

  const cleRefusee = [401, 403, 404].includes(reponse.status);
  throw Object.assign(new Error(
    cleRefusee ? 'GitHub refuse cette clé : elle a expiré, ou elle ne concerne pas ce dépôt. Cliquez sur « Enregistrer » pour en mettre une autre.'
      : reponse.status === 409 ? 'Le fichier a changé sur GitHub pendant que vous écriviez. Rien n’est enregistré : notez vos changements, puis fermez et rouvrez l’éditeur.'
        : `GitHub a répondu par une erreur (${reponse.status}). Rien n’est enregistré : réessayez plus tard.`,
  ), { cleRefusee });
}

function demander(chemin, options) {
  return fetch(`https://api.github.com/repos/${compte}/${depot}/contents/${chemin}`, { cache: 'no-store', ...options })
    .catch(() => { throw new Error('GitHub ne répond pas : vérifiez la connexion internet.'); });
}
