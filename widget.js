// Le moteur du widget : il lit les fichiers texte, puis affiche les questions et les réponses.
// Pour ajouter une question, un mode ou un design, il n'y a rien à changer ici : voir README.md.

const $ = (id) => document.getElementById(id);
const aujourdhui = new Date().toDateString();

let reglages = {};    // le contenu de reglages.txt
let fichiers = [];    // les fichiers de questions
let questions = [];   // toutes les questions disponibles
let serie = [];       // les questions choisies par le mode
let position = 0;     // la question en cours
let repondu = false;  // sa réponse est-elle affichée ?


// ---------- Le déroulé : question, réponse, question suivante… puis message de fin ----------

async function commencer(mode) {
  const nombre = Number(reglages['nombre de questions']) || questions.length;
  serie = await essayer(`modes/${mode}.js`, async (fichier) => {
    const { default: choisir } = await import(`./${fichier}`);
    return choisir(questions).slice(0, nombre);
  }, questions);
  position = 0;
  repondu = false;
  afficher();
}

$('bouton').addEventListener('click', () => {
  if (repondu) position += 1;
  repondu = !repondu;
  afficher();
});

function afficher() {
  if (position >= serie.length) return finir();
  const [question, reponse] = serie[position];
  document.body.dataset.etat = repondu ? 'reponse' : 'question';
  $('numero').textContent = `Question ${position + 1} sur ${serie.length}`;
  ecrire('question', question);
  ecrire('reponse', repondu ? reponse : '');
  $('bouton').textContent = reglages[repondu ? 'bouton suivant' : 'bouton réponse'];
}

function finir() {
  document.body.dataset.etat = 'fin';
  ecrire('reponse', reglages['message de fin']);
  memoire.retenir('fini le', aujourdhui);
}

// Écrit dans un cadre, avec le gras et les couleurs.
// Plus la réponse est courte, plus elle s'affiche en grand (voir widget.css).
function ecrire(cadre, texte = '') {
  $(cadre).replaceChildren(...versEcran(texte, proposes('couleur')));
  $(cadre).style.setProperty('--longueur', $(cadre).textContent.length);
}

// Remplacé au démarrage par celui de mise-en-forme.js. Sans ce fichier, le texte s'affiche tel quel.
let versEcran = (texte) => [texte];


// ---------- Le design et les menus ----------

function appliquerDesign(nom) {
  return essayer(`designs/${nom}.css`, async (fichier) => {
    await new Promise((charge, echec) => {
      $('design').onload = charge;
      $('design').onerror = echec;
      $('design').href = fichier;
    });
    // La barre de titre de la fenêtre prend la couleur du design.
    document.querySelector('[name=theme-color]').content = getComputedStyle(document.body).backgroundColor;
  });
}

function preparerMenu(nom, appliquer) {
  const menu = $(`choix-${nom}`);
  for (const [fichier, titre] of Object.entries(proposes(nom))) menu.add(new Option(titre, fichier));
  menu.value = choix(nom);
  menu.addEventListener('change', () => {
    memoire.retenir(nom, menu.value);
    $('alerte').textContent = '';
    appliquer(menu.value);
  });
}


// ---------- L'éditeur de phrases : tout est dans le dossier editeur, chargé seulement si on l'ouvre ----------

// « ?. » : juste après une mise à jour, la page peut être encore l'ancienne, sans ce bouton.
$('modifier')?.addEventListener('click', async () => {
  $('modifier').disabled = true;
  $('alerte').textContent = '';
  try {
    const { default: ouvrir } = await import('./editeur/editeur.js');
    const textes = await ouvrir(fichiers, serie[position]?.[0], proposes('couleur'), { ecrire, nettoyer, couper, memoire });
    questions = textes.flatMap(decouper);
    await commencer(choix('mode'));
  } catch (erreur) {
    console.error(erreur);
    $('alerte').textContent = `L'éditeur ne s'est pas ouvert. ${erreur.message}`;
  }
  $('modifier').disabled = false;
});


// ---------- Les petits outils ----------

// Lit un fichier dont les lignes s'écrivent « gauche -> droite ». Les autres lignes sont ignorées.
async function lire(fichier) {
  const reponse = await fetch(fichier);
  if (!reponse.ok) throw new Error(`Fichier introuvable : ${fichier}`);
  return decouper(await reponse.text());
}

const decouper = (texte) => texte.split('\n').map(couper).filter(Boolean).map((morceaux) => morceaux.map(nettoyer));

// « gauche -> droite » donne ses deux morceaux. Une note (#) ou une ligne sans flèche ne donne rien.
const couper = (ligne) => ligne.trim().match(/^(?!#)(.*?)(?:->|→)(.*)$/)?.slice(1).map((morceau) => morceau.trim());

// Le signe | devient un retour à la ligne, l'apostrophe droite devient courbe,
// et « ? » ou « ! » ne se retrouvent jamais seuls au début d'une ligne.
const nettoyer = (texte) => texte.trim()
  .replace(/ *\| */g, '\n')
  .replace(/'/g, '’')
  .replace(/ ([?!:;»])/g, '\u00a0$1');

// Les choix proposés dans reglages.txt : la ligne « design nuit -> Nuit » donne { nuit: 'Nuit' }.
const proposes = (nom) => Object.fromEntries(Object.entries(reglages)
  .filter(([cle]) => cle.startsWith(`${nom} `))
  .map(([cle, valeur]) => [cle.slice(nom.length + 1), valeur]));

const liste = (texte = '') => texte.split(',').map((nom) => nom.trim()).filter(Boolean);

// Charge un ajout. S'il est cassé, on le signale en bas du widget et tout le reste continue.
async function essayer(fichier, charger, secours) {
  try {
    return await charger(fichier);
  } catch (erreur) {
    console.error(fichier, erreur);
    $('alerte').textContent += `Fichier ignoré : ${fichier}. `;
    return secours;
  }
}

// Ce que cet ordinateur retient. Si le navigateur l'interdit, le widget marche quand même.
const memoire = {
  lire(nom) { try { return localStorage.getItem(`affirmations ${nom}`); } catch { return null; } },
  retenir(nom, valeur) { try { localStorage.setItem(`affirmations ${nom}`, valeur); } catch { /* interdit */ } },
};

// Le choix fait dans le menu passe avant celui de reglages.txt, tant qu'il y est encore proposé.
const choix = (nom) => {
  const retenu = memoire.lire(nom);
  return `${nom} ${retenu}` in reglages ? retenu : reglages[nom];
};


// ---------- Le démarrage ----------

async function demarrer() {
  reglages = Object.fromEntries(await lire('reglages.txt'));

  ({ versEcran } = await essayer('mise-en-forme.js', (fichier) => import(`./${fichier}`), { versEcran }));

  const noms = liste(reglages.questions).map((nom) => `questions/${nom}.txt`);
  const lus = await Promise.all(noms.map((fichier) => essayer(fichier, lire, [])));
  fichiers = noms.filter((_, i) => lus[i].length);
  questions = lus.flat();
  if (!questions.length) throw new Error('Aucune question trouvée dans le dossier questions.');

  await appliquerDesign(choix('design'));
  await commencer(choix('mode'));
  if (reglages['une fois par jour'] === 'oui' && memoire.lire('fini le') === aujourdhui) finir();

  preparerMenu('design', appliquerDesign);
  preparerMenu('mode', commencer);
  document.body.hidden = false;
}

// Garde une copie sur l'ordinateur pour les jours sans internet : voir hors-ligne.js.
// À la toute première visite, ou quand hors-ligne.js a changé, on recharge une fois pour que tout soit à jour.
async function garderUneCopie() {
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload());
  await navigator.serviceWorker.register('hors-ligne.js');
}

// Première ouverture comme application : la fenêtre prend la taille d'un widget.
// Ensuite, l'ordinateur retient la taille que vous lui donnez.
if (matchMedia('(display-mode: standalone)').matches && !memoire.lire('taille')) {
  window.resizeTo(440, 680);
  memoire.retenir('taille', 'réglée');
}

// Fenêtre restée ouverte depuis la veille : on recharge, ce qui prend aussi les nouveautés de GitHub.
// Jamais pendant qu'on écrit dans l'éditeur.
setInterval(() => {
  if (new Date().toDateString() !== aujourdhui && document.body.dataset.etat !== 'edition') location.reload();
}, 60_000);

garderUneCopie().catch(() => { /* le widget marche aussi sans copie */ });

demarrer().catch((erreur) => {
  console.error(erreur);
  $('alerte').textContent = location.protocol === 'file:'
    ? 'Ouvrez le widget depuis son adresse internet : un double-clic sur le fichier ne suffit pas.'
    : `Le widget n'a pas pu démarrer. ${erreur.message}`;
  document.body.hidden = false;
});
