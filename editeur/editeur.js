// L'éditeur de phrases : on écrit directement dans les deux cadres, et la palette fabrique le texte du fichier.
// widget.js ne charge ce dossier que si on clique sur « Modifier les phrases ».

import { lettres, versFichier } from '../mise-en-forme.js';
import * as github from './github.js';

const $ = (id) => document.getElementById(id);
const cadres = [$('question'), $('reponse')];

let widget;          // ce que widget.js nous prête : ecrire, nettoyer, couper, memoire
let fichiers = [];   // les fichiers de questions : { chemin, sha, lignes, surGithub, garde }
                     // surGithub : le texte qui y est déjà ; garde : le dernier texte enregistré ou copié
let position = 0;    // la phrase affichée
let passe = [];      // les états précédents, pour ↶
let frappe = 0;      // l'heure de la dernière lettre tapée
let cle = '';        // la clé GitHub
let fermeture;       // ce qu'il faut appeler pour fermer


// ---------- Ouvrir et fermer ----------

// Ouvre l'éditeur sur une question. À la fermeture, donne le dernier texte gardé de chaque fichier.
export default async function ouvrir(chemins, question, couleurs, outils) {
  widget = outils;
  cle ||= widget.memoire.lire('cle');

  // On part du fichier qui est sur GitHub : le site, lui, peut avoir quelques minutes de retard.
  const lus = await Promise.all(chemins.map(async (chemin) => {
    const { texte, sha } = await github.lire(chemin);
    return { chemin, sha, lignes: texte.split('\n'), surGithub: texte, garde: texte };
  }));
  const page = document.createElement('section');
  page.id = 'editeur';
  page.innerHTML = await (await fetch('editeur/editeur.html')).text();

  fichiers = lus;
  passe = [];
  position = Math.max(0, phrases().findIndex(({ morceaux }) => widget.nettoyer(morceaux[0]) === question));

  document.querySelector('main').after(page);
  document.body.dataset.etat = 'edition';
  for (const cadre of cadres) cadre.contentEditable = 'plaintext-only';
  preparerLesBoutons(couleurs);
  montrer();
  dire('Écrivez dans les cadres. Pour le gras ou une couleur : cliquez sur un mot, puis sur G ou sur la couleur.');

  await new Promise((fermer) => { fermeture = fermer; });

  const textes = fichiers.map(({ garde }) => garde);
  fichiers = [];
  page.remove();
  for (const cadre of cadres) cadre.removeAttribute('contenteditable');
  return textes;
}

function fermer() {
  if (!aGarder().length || confirm('Fermer sans enregistrer ? Vos changements seront perdus.')) fermeture();
}

function preparerLesBoutons(couleurs) {
  for (const [nom, teinte] of Object.entries(couleurs)) {
    const pastille = Object.assign(document.createElement('button'), { type: 'button', title: nom, ariaLabel: nom });
    pastille.dataset.couleur = nom;
    pastille.style.setProperty('--teinte', teinte);
    pastille.onclick = () => mettre('couleur', nom);
    $('retour').before(pastille);
  }
  const actions = {
    gras: () => mettre('gras', 'oui'),
    retour: annuler,
    precedente: () => aller(position - 1),
    suivante: () => aller(position + 1),
    ajouter, supprimer, enregistrer, copier, fermer,
  };
  for (const [bouton, action] of Object.entries(actions)) $(bouton).onclick = action;

  $('editeur').onmousedown = (e) => { if (e.target.closest('.outils')) e.preventDefault(); };   // cliquer sur un bouton garde le mot sélectionné
  $('creer-cle').href = github.pageDeLaCle;
  $('fenetre-cle').onclose = prendreLaCle;
}

for (const cadre of cadres) {
  cadre.addEventListener('input', () => {
    noter(true);
    if (!cadre.textContent.trim()) cadre.replaceChildren();
    cadre.style.setProperty('--longueur', cadre.textContent.length);
    relever();
  });
  cadre.addEventListener('keydown', (e) => {
    const raccourci = (e.ctrlKey || e.metaKey) && { b: () => mettre('gras', 'oui'), z: annuler }[e.key.toLowerCase()];
    if (raccourci) { e.preventDefault(); raccourci(); }
  });
}
document.addEventListener('selectionchange', () => { if (fichiers.length) allumerLaPalette(); });
window.addEventListener('beforeunload', (e) => { if (aGarder().length) e.preventDefault(); });


// ---------- Les phrases ----------

const texteDe = ({ lignes }) => lignes.join('\n');
const aGarder = () => fichiers.filter((fichier) => texteDe(fichier) !== fichier.garde);
const dire = (message) => { $('message').textContent = message; };

// Les phrases de tous les fichiers, dans l'ordre. Les notes et les lignes vides restent dans « lignes », intactes.
const phrases = () => fichiers.flatMap((fichier) => fichier.lignes
  .map((ligne, rang) => ({ fichier, rang, morceaux: widget.couper(ligne) }))
  .filter(({ morceaux }) => morceaux));

function montrer() {
  const { morceaux } = phrases()[position];
  $('numero').textContent = `Question ${position + 1} sur ${phrases().length}`;
  cadres.forEach((cadre, i) => widget.ecrire(cadre.id, widget.nettoyer(morceaux[i])));
}

// Récrit la ligne du fichier à partir des deux cadres.
function relever() {
  const { fichier, rang } = phrases()[position];
  fichier.lignes[rang] = cadres.map(enLigne).join(' -> ');
}

// Ce qu'un cadre donne dans le fichier : l'inverse de « nettoyer », dans widget.js.
function enLigne(cadre) {
  const suite = lettres(cadre);
  const plein = ({ signe }) => signe.trim();
  return versFichier(suite.slice(suite.findIndex(plein), suite.findLastIndex(plein) + 1))
    .replace(/->|→/g, '⇒').replace(/^#/, '♯')          // ces signes ont un rôle dans le fichier
    .replace(/\u00a0/g, ' ').replace(/’/g, "'")
    .replace(/ *\n */g, '|').replace(/\|+/g, ' $& ');
}

function aller(numero) {
  const combien = phrases().length;
  position = (numero + combien) % combien;
  montrer();
}

function ajouter() {
  noter();
  const { fichier, rang } = phrases()[position];
  fichier.lignes.splice(rang + 1, 0, ' -> ');
  aller(position + 1);
  $('question').focus();
}

function supprimer() {
  if (phrases().length === 1) return dire('Il faut garder au moins une phrase.');
  noter();
  const { fichier, rang } = phrases()[position];
  fichier.lignes.splice(rang, 1);
  aller(Math.min(position, phrases().length - 1));
  dire('Phrase supprimée. Le bouton ↶ la fait revenir.');
}


// ---------- Revenir en arrière ----------

// À appeler avant chaque changement. Les lettres tapées à la suite comptent pour un seul.
function noter(parFrappe = false) {
  if (!parFrappe || Date.now() - frappe > 1000) passe.push(JSON.stringify([position, fichiers.map(({ lignes }) => lignes)]));
  frappe = parFrappe ? Date.now() : 0;
}

function annuler() {
  if (!passe.length) return dire('Il n’y a rien à annuler.');
  const [avant, lignes] = JSON.parse(passe.pop());
  fichiers.forEach((fichier, i) => { fichier.lignes = lignes[i]; });
  position = avant;
  frappe = 0;
  montrer();
}


// ---------- La palette ----------

// Ce que la palette va changer : la sélection ou, sans sélection, le mot où se trouve le curseur.
function portee() {
  const zone = getSelection().rangeCount && getSelection().getRangeAt(0);
  const cadre = zone && cadres.find((c) => c.contains(zone.commonAncestorContainer));
  if (!cadre) return { choisies: [] };

  const avant = document.createRange();
  avant.setStart(cadre, 0);
  avant.setEnd(zone.startContainer, zone.startOffset);
  const toutes = lettres(cadre);
  let debut = lettres(avant.cloneContents()).length;
  let fin = debut + lettres(zone.cloneContents()).length;

  const plein = (rang) => toutes[rang]?.signe.trim();
  if (debut === fin) {
    while (plein(debut - 1)) debut -= 1;
    while (plein(fin)) fin += 1;
  }
  while (debut < fin && !plein(debut)) debut += 1;     // les espaces des bords ne comptent pas
  while (debut < fin && !plein(fin - 1)) fin -= 1;
  return { cadre, toutes, debut, fin, choisies: toutes.slice(debut, fin) };
}

const estMis = (choisies, forme, valeur) => choisies.length > 0 && choisies.every((lettre) => lettre[forme] === valeur);

// Met en gras ou en couleur. Un deuxième clic l'enlève.
function mettre(forme, valeur) {
  const { cadre, toutes, debut, fin, choisies } = portee();
  if (!choisies.length) return dire('Cliquez d’abord sur un mot, dans un des deux cadres.');

  noter();
  const enlever = estMis(choisies, forme, valeur);
  for (const lettre of choisies) lettre[forme] = enlever ? '' : valeur;
  widget.ecrire(cadre.id, versFichier(toutes));
  relever();
  cadre.focus();
  getSelection().setBaseAndExtent(...endroit(cadre, debut), ...endroit(cadre, fin));
}

// L'endroit d'une lettre dans un cadre, comme le navigateur le demande : un morceau de texte, et un rang dedans.
function endroit(cadre, rang) {
  const textes = document.createTreeWalker(cadre, NodeFilter.SHOW_TEXT);
  while (textes.nextNode() && rang > textes.currentNode.length) rang -= textes.currentNode.length;
  return [textes.currentNode, rang];
}

// Montre sur la palette la forme du mot choisi.
function allumerLaPalette() {
  const { choisies } = portee();
  $('gras').ariaPressed = estMis(choisies, 'gras', 'oui');
  for (const pastille of $('palette').querySelectorAll('[data-couleur]')) {
    pastille.ariaPressed = estMis(choisies, 'couleur', pastille.dataset.couleur);
  }
}


// ---------- Garder les changements ----------

// Le widget ignorerait une phrase incomplète : on la montre, au lieu de l'enregistrer.
function incomplete() {
  const numero = phrases().findIndex(({ morceaux }) => morceaux.includes(''));
  if (numero < 0) return false;
  aller(numero);
  dire('Il manque la question ou la réponse de cette phrase : complétez-la, ou supprimez-la.');
  return true;
}

async function enregistrer() {
  if (incomplete()) return;
  const changes = fichiers.filter((fichier) => texteDe(fichier) !== fichier.surGithub);
  if (!changes.length) return dire('Rien n’a changé.');

  if (!cle) return $('fenetre-cle').showModal();

  $('enregistrer').disabled = true;
  dire('Enregistrement…');
  try {
    for (const fichier of changes) {
      const texte = texteDe(fichier);
      fichier.sha = await github.enregistrer(fichier.chemin, texte, fichier.sha, cle);
      fichier.surGithub = fichier.garde = texte;
    }
    dire('C’est enregistré sur GitHub. Dans 10 minutes au plus, tous vos ordinateurs le prendront à l’ouverture du widget.');
  } catch (erreur) {
    if (erreur.cleRefusee) retenirLaCle('');
    dire(erreur.message);
  }
  $('enregistrer').disabled = false;
}

function prendreLaCle() {
  const valeur = $('cle').value.trim();
  $('cle').value = '';
  if ($('fenetre-cle').returnValue !== 'enregistrer' || !valeur) return;
  retenirLaCle(valeur);
  enregistrer();
}

function retenirLaCle(valeur) {
  cle = valeur;
  widget.memoire.retenir('cle', valeur);
}

// Sans clé : on copie le texte complet du fichier, à coller soi-même sur GitHub.
async function copier() {
  if (incomplete()) return;
  const { fichier } = phrases()[position];
  fichier.garde = texteDe(fichier);
  $('nom-du-fichier').textContent = fichier.chemin;
  $('ouvrir-github').href = github.pageDuFichier(fichier.chemin);
  $('texte-brut').value = fichier.garde;
  $('fenetre-texte').showModal();
  $('texte-brut').select();
  $('titre-du-texte').textContent = await navigator.clipboard.writeText(fichier.garde)
    .then(() => 'Le texte est copié', () => 'Faites Ctrl + C pour copier ce texte');
}
