# Défis numériques — Journée ivoirienne de la famille (5-6 décembre 2026)

Deux jeux sur tablette pour le parcours ados 13-17 ans (samedi 5 décembre,
univers NUMÉRIQUE 9h45-10h45, créneaux de 30 min dont 18 min de jeu). Le contenu
suit le document « JIF2026_Parcours_ADO_Final_Proposition_26Nov ».

| Jeu | Mode | Déroulé |
|---|---|---|
| **Ma Journée 24h** | Solo, environ 3 min, les ados se relaient | 1. Répartir 16 h libres (l'école prend 8 h). 2. Faire 40 s de calcul mental pendant que des notifications arrivent. Plus le joueur a mis d'heures d'écran, plus elles sont fréquentes. Ouvrir une notif bloque 3 s. 3. Voir le bilan en 5 jauges, avec des conseils. |
| **Cyber Détectives** | En équipe, 1 tablette par mini-équipe de 5 à 8, 18 min | 4 dossiers de 4 min chronométrés, chacun donne une lettre. 1. Toucher les indices dans un message piégé. 2. Choisir les bonnes réponses dans un chat. 3. Repérer les infos dangereuses d'un profil. 4. Remettre les actions dans l'ordre en évitant 2 pièges. Puis l'enveloppe finale (2 min) : former STOP avec les 4 lettres. À la fin, le rang de l'équipe et les 5 réflexes cyber. |

**Chaque dossier des Cyber Détectives existe en deux versions**, tirées au hasard
à chaque partie : deux équipes voisines n'ont pas les mêmes scénarios et ne
peuvent pas se copier. Le mot final reste STOP dans tous les cas.

## Lancer

Deux façons, selon ce qu'on veut :

### 1. Le plus simple : double-cliquer sur `index.html`

Rien à installer, aucun réseau. C'est le **plan de repli du jour J** et il doit
toujours fonctionner. Les polices, les sons et le panneau animateur marchent.
Seule l'installation en icône plein écran n'est pas possible — les navigateurs
l'interdisent depuis `file://`.

### 2. Installer le jeu sur les tablettes (recommandé pour le stand)

Sur le portable, branché au même wifi ou partage de connexion que les tablettes :

```
python serveur.py
```

Le script affiche une adresse du type `http://192.168.1.12:8000`. Sur la
tablette, ouvrir cette adresse dans Chrome, puis menu ⋮ > **« Installer
l'application »** (ou « Ajouter à l'écran d'accueil »).

Une fois installé, **le jeu tourne hors ligne et le portable peut être éteint** :
le service worker a mis tout le jeu en cache. Le lancement depuis l'icône ouvre
le jeu en plein écran, sans barre d'adresse.

Par sécurité, `serveur.py` ne sert que les fichiers du jeu : le reste du dossier
(l'historique git, les tests, les outils) répond 404, parce que le wifi d'un
événement n'est pas un réseau de confiance.

> **À faire la veille, tablette par tablette.** L'installation demande le réseau
> une fois. Prévoir aussi de régler la luminosité, de couper la mise en veille,
> et d'épingler l'écran (réglages Android) pour éviter les sorties accidentelles.

## Pendant l'événement

- **Panneau animateur** : appuyer **2 secondes sur le titre « Défis
  numériques »**. Il n'y a pas de bouton visible, pour que les ados ne tombent
  pas dessus. Il permet de mettre le chrono en pause et de le reprendre, de
  passer au dossier suivant quand une équipe bloque, d'effacer le classement
  entre deux créneaux, de régler les durées des dossiers, et de basculer en
  plein écran.
- **Couper le son** : le bouton haut-parleur dans l'en-tête. Le choix est retenu
  par la tablette.
- **Classement** : gardé dans le `localStorage` de chaque tablette. Ni compte,
  ni serveur, ni donnée envoyée. Chaque tablette a son propre classement — il
  n'y a pas encore d'agrégation entre tablettes.

## Modifier le contenu

Tout le texte des jeux est dans `js/data-*.js`, il n'y a pas besoin de toucher
au code :

- `js/data-journee.js` : activités, notifications, durée, conseils.
- `js/data-detective.js` : les 4 dossiers et leurs variantes, durées, mot final,
  5 réflexes.

Pour ajouter une **3e variante** à un dossier, ajouter un objet dans son tableau
`variantes`. La lettre, le type et les points appartiennent au dossier et pas à
la variante : le mot final STOP ne peut donc pas être cassé par erreur.

Le mot final et les 5 réflexes cyber sont verrouillés par un test : les changer
est une décision de contenu, pas un détail technique.

## Structure

```
index.html            coquille + ordre de chargement des scripts
manifest.json         installation sur tablette (plein écran, icônes)
sw.js                 service worker : tout le jeu en cache, puis hors ligne
serveur.py            sert le jeu en http le temps d'installer les tablettes

css/fonts.css         polices embarquées (@font-face)
css/style.css         tout le style (thème clair/sombre, tablette d'abord)
fonts/                Baloo 2 et Nunito en woff2 + LICENCE.txt (SIL OFL)
icons/                icône du jeu, en SVG et en PNG

js/data-journee.js    contenu jeu 1
js/data-detective.js  contenu jeu 2 (4 dossiers × 2 variantes)
js/store.js           pseudo, classement, réglages (localStorage + repli mémoire)
js/pwa.js             service worker et plein écran (sans effet en file://)
js/sons.js            sons Web Audio, vibrations, coupure du son
js/journee.js         moteur jeu 1   → JF.Journee.start(root) / stop()
js/detective.js       moteur jeu 2   → JF.Detective.start(root) / stop()
js/animateur.js       panneau animateur (appui long de 2 s sur le titre)
js/app.js             routes par hash (#accueil, #journee, #detective, #classement)

tests/tout.py         lance les 9 suites
outils/               régénération des polices, des icônes, mesure du barème
```

## Tester

```
python tests/tout.py
```

Neuf suites, en série, environ 3 minutes. Elles couvrent le parcours complet des
deux jeux et des deux variantes, la notation, le panneau animateur, les sons,
l'affichage en 1024×768 et 768×1024, les polices, le fonctionnement hors ligne
serveur éteint, et le fait que `serveur.py` ne laisse rien fuiter.

Il faut Playwright (`pip install playwright`) et Chrome. Le chemin de Chrome est
détecté automatiquement ; la variable `JF_CHROME` permet de le forcer.
