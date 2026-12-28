# widget-affirmations
Widget pour progressivement intégrer de nouvelles pensées bénéfiques dans le cadre d'une thérapie psychologique.

Quelques questions et leurs réponses, à chaque ouverture de session, sur Windows et sur Mac.

## Le faire évoluer

Chaque ajout est un fichier à part. S'il est mal écrit, le widget le signale en bas de la fenêtre et continue sans lui.

| Pour… | Il suffit de… |
|---|---|
| changer, ajouter ou supprimer une phrase, la mettre en gras ou en couleur | cliquer dans le widget sur **Réglages > Modifier les phrases** (voir plus bas), ou écrire une ligne `question -> réponse` dans `questions/affirmations.txt` |
| ajouter un thème de questions | créer un fichier dans `questions/`, puis ajouter son nom à la ligne `questions` de `reglages.txt` |
| ajouter un design | copier `designs/clair.css` sous un autre nom et changer les couleurs, puis ajouter une ligne `design FICHIER -> Nom affiché` dans `reglages.txt` |
| ajouter un mode | créer un fichier dans `modes/`, puis ajouter une ligne `mode FICHIER -> Nom affiché` dans `reglages.txt` |
| ajouter une couleur à la palette | ajouter une ligne `couleur NOM -> teinte` dans `reglages.txt`. La teinte est un nombre de 0 à 360 : 25 rouge, 55 orange, 145 vert, 195 turquoise, 255 bleu, 300 violet, 350 rose |
| changer les boutons, le message de fin, le nombre de questions | modifier `reglages.txt` |
| changer l'icône | remplacer `icone.png` par une autre image carrée, puis augmenter de 1 le numéro écrit après `icone.png?` dans `manifest.webmanifest` |

Noms de fichiers : en minuscules, sans accent ni espace. Dans `reglages.txt`, on les écrit sans `.txt`, `.css` ou `.js`.

Le numéro de l'icône prévient les ordinateurs où le widget est déjà installé ; sans lui, ils gardent l'ancienne image. À l'ouverture suivante, Edge affiche **Une mise à jour est disponible pour cette application** en haut du widget : cliquer dessus, puis sur **Vérifiez la mise à jour des applications**, puis sur **Mettre à jour**. Sur Mac, supprimer l'application et refaire **Fichier > Ajouter au Dock**.

Un mode reçoit toutes les questions et renvoie celles à poser. Exemple, `modes/une-par-jour.js` :

```js
// Mode « une-par-jour » : une seule question, qui change chaque jour.
export default (questions) => {
  const jour = Math.floor(Date.now() / 86_400_000);
  return [questions[jour % questions.length]];
};
```

Le design et le mode choisis dans le menu « Réglages » du widget ne valent que pour l'ordinateur où on les choisit. Ceux de `reglages.txt` valent pour tous les autres.

## Modifier les phrases depuis le widget

**Réglages > Modifier les phrases** ouvre l'éditeur sur la phrase affichée. On écrit directement dans les deux cadres. Pour le gras ou une couleur : cliquer sur un mot, ou en sélectionner plusieurs, puis cliquer sur **G** ou sur la couleur ; un deuxième clic l'enlève. Le bouton **↶** annule le dernier changement.

L'éditeur écrit ces marques, que l'on peut aussi taper à la main dans les fichiers de `questions/` et dans le message de fin de `reglages.txt` :

```
Quel mot peut **protéger** ta tranquillité ? -> [rouge]Non[/rouge]
```

La clarté des couleurs se règle toute seule, pour rester lisible avec tous les designs.

Ensuite, deux façons de garder ses changements :

- **Copier le texte** : le texte complet du fichier est copié, et un lien ouvre la page de GitHub où le coller.
- **Enregistrer** : le widget fait lui-même le *commit*. La première fois, GitHub demande une clé, que la petite fenêtre explique comment créer.

La clé reste dans le navigateur de cet ordinateur ; ne pas l'enregistrer sur un ordinateur partagé, ni l'écrire dans un fichier du dépôt, qui est public. En choisissant **Only select repositories**, elle ne donne accès qu'à ce dépôt. Elle dure un an, puis le widget en demande une nouvelle. Pour l'annuler avant : sur GitHub, **Settings > Developer settings > Personal access tokens > Fine-grained tokens**, puis **Delete**.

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
| `mise-en-forme.js` | le gras et les couleurs |
| `editeur/` | l'éditeur de phrases : `editeur.html` (ses boutons et leur apparence), `editeur.js` (son fonctionnement), `github.js` (l'enregistrement) |
| `index.html`, `widget.css` | la page et sa mise en page |
| `hors-ligne.js` | la copie locale, pour les jours sans internet |
| `manifest.webmanifest`, `icone.png` | le nom et l'icône de l'application |
