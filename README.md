# widget-affirmations
Widegate pour progressivement intégrer de nouvelles pensées bénéfiques dans le cadre d'une thérapie psychologique.

Quelques questions et leurs réponses, à chaque ouverture de session, sur Windows et sur Mac.

## Le faire évoluer

Chaque ajout est un fichier à part. S'il est mal écrit, le widget le signale en bas de la fenêtre et continue sans lui.

| Pour… | Il suffit de… |
|---|---|
| ajouter une question | écrire une ligne `question -> réponse` dans `questions/affirmations.txt` |
| ajouter un thème de questions | créer un fichier dans `questions/`, puis ajouter son nom à la ligne `questions` de `reglages.txt` |
| ajouter un design | copier `designs/clair.css` sous un autre nom et changer les couleurs, puis ajouter son nom à la ligne `designs proposés` |
| ajouter un mode | créer un fichier dans `modes/`, puis ajouter son nom à la ligne `modes proposés` |
| changer les boutons, le message de fin, le nombre de questions | modifier `reglages.txt` |

Noms de fichiers : en minuscules, sans accent ni espace. Dans `reglages.txt`, on les écrit sans `.txt`, `.css` ou `.js`.

Un mode reçoit toutes les questions et renvoie celles à poser. Exemple, `modes/une-par-jour.js` :

```js
// Mode « une-par-jour » : une seule question, qui change chaque jour.
export default (questions) => {
  const jour = Math.floor(Date.now() / 86_400_000);
  return [questions[jour % questions.length]];
};
```

Le design et le mode choisis dans le menu « Réglages » du widget ne valent que pour l'ordinateur où on les choisit. Ceux de `reglages.txt` valent pour tous les autres.

## Le mettre en ligne (une seule fois)

Dans le dépôt : **Settings > Pages**, source **Deploy from a branch**, branche **main**, dossier **/ (root)**, puis **Save**.

Après quelques minutes, le widget est à l'adresse <https://glasscle.github.io/widget-affirmations/>.

Ensuite, chaque fichier se modifie directement sur le site de GitHub, avec le crayon puis **Commit changes**. La nouveauté est en ligne en 10 minutes au plus, et chaque ordinateur la prend à l'ouverture suivante.

## L'installer (une fois par ordinateur)

**Windows, avec Edge.** Ouvrir l'adresse, puis **… > Autres outils > Applications > Installer ce site en tant qu'application**. Dans la fenêtre qui suit, cocher **Démarrer automatiquement sur la connexion de l'appareil**.

**Mac, avec Safari (macOS Sonoma 14 ou plus récent).** Ouvrir l'adresse, puis **Fichier > Ajouter au Dock**. Ensuite **Réglages Système > Général > Ouverture et extensions**, bouton **+**, et choisir Affirmations dans le dossier Applications de votre dossier personnel.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `reglages.txt`, `questions/`, `modes/`, `designs/` | ce que l'on modifie |
| `widget.js` | le moteur |
| `index.html`, `widget.css` | la page et sa mise en page |
| `hors-ligne.js` | la copie locale, pour les jours sans internet |
| `manifest.webmanifest`, `icone.png` | le nom et l'icône de l'application |

L'écriture d'écolier est la police Playwrite France, qui garde sa propre licence libre, l'OFL (`designs/plume-licence.txt`).
