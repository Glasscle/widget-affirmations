// Le gras et les couleurs des phrases, du fichier à l'écran et de l'écran au fichier.
// Dans les fichiers texte, on écrit :  **mot en gras**  et  [rouge]mot en rouge[/rouge]
// Les couleurs sont dans reglages.txt.

const MARQUE = /\*\*(.+?)\*\*|\[([^[\]/]+)\](.+?)\[\/\2\]/s;

// Du fichier à l'écran : donne les morceaux à placer dans un cadre.
// Une couleur inconnue reste écrite telle quelle, crochets compris : l'erreur se voit.
export function versEcran(texte, couleurs) {
  const trouve = texte.match(MARQUE);
  if (!trouve) return texte ? [texte] : [];

  const [marque, gras, couleur, colore] = trouve;
  const connue = gras || Object.hasOwn(couleurs, couleur);
  const fin = trouve.index + (connue ? marque.length : 1);
  const suite = versEcran(texte.slice(fin), couleurs);
  if (!connue) return [texte.slice(0, fin), ...suite];

  const element = document.createElement(gras ? 'b' : 'span');
  if (couleur) {
    element.dataset.couleur = couleur;
    element.style.setProperty('--teinte', couleurs[couleur]);
  }
  element.append(...versEcran(gras ?? colore, couleurs));
  return [texte.slice(0, trouve.index), element, ...suite].filter(Boolean);
}

// De l'écran au fichier, en deux temps. D'abord le contenu d'un cadre, lettre par lettre, avec la forme de chacune…
export function lettres(noeud, gras = '', couleur = '') {
  if (noeud.nodeType === Node.TEXT_NODE) return noeud.data.split('').map((signe) => ({ signe, gras, couleur }));
  if (noeud.nodeName === 'BR') return [{ signe: '\n', gras, couleur }];
  if (noeud.nodeName === 'B') gras = 'oui';
  couleur = noeud.dataset?.couleur ?? couleur;
  return [...noeud.childNodes].flatMap((enfant) => lettres(enfant, gras, couleur));
}

// … puis ces lettres redeviennent du texte, avec ses marques.
export const versFichier = (suite) => voisines(suite, 'couleur').map((groupe) => {
  const texte = voisines(groupe, 'gras').map((lettresVoisines) => {
    const mots = lettresVoisines.map(({ signe }) => signe).join('');
    return lettresVoisines[0].gras ? `**${mots}**` : mots;
  }).join('');
  const { couleur } = groupe[0];
  return couleur ? `[${couleur}]${texte}[/${couleur}]` : texte;
}).join('');

// Regroupe les lettres voisines qui ont le même gras, ou la même couleur.
function voisines(suite, forme) {
  const groupes = [];
  for (const lettre of suite) {
    const dernier = groupes.at(-1);
    if (dernier?.[0][forme] === lettre[forme]) dernier.push(lettre);
    else groupes.push([lettre]);
  }
  return groupes;
}
