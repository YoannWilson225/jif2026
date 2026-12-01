# Défis numériques — Journée ivoirienne de la famille (5-6 décembre 2026)

Deux jeux sur tablette pour le parcours ados 13-17 ans (samedi 5 décembre, univers NUMÉRIQUE 9h45-10h45, créneaux de 30 min dont 18 min de jeu). Le contenu suit le document « JIF2026_Parcours_ADO_Final_Proposition_26Nov ».

| Jeu | Mode | Déroulé |
|---|---|---|
| **Ma Journée 24h** | Solo, environ 3 min, les ados se relaient | 1. Répartir 16 h libres (l'école prend 8 h). 2. Faire 40 s de calcul mental pendant que des notifications arrivent. Plus le joueur a mis d'heures d'écran, plus elles sont fréquentes. Ouvrir une notif bloque 3 s. 3. Voir le bilan en 5 jauges, avec des conseils. |
| **Cyber Détectives** | En équipe, 1 tablette par mini-équipe de 5 à 8, 18 min | 4 dossiers de 4 min chronométrés, chacun donne une lettre. 1. Le faux cadeau : toucher les indices dans un SMS. 2. Le faux agent : choisir les bonnes réponses dans un chat. 3. Le profil trop bavard : repérer les infos dangereuses. 4. Le compte piraté : remettre les actions dans l'ordre en évitant 2 pièges. Puis l'enveloppe finale (2 min) : former STOP avec les 4 lettres. À la fin, le rang de l'équipe et les 5 réflexes cyber. |

## Lancer

- Ouvrir `index.html` dans le navigateur de la tablette (Chrome conseillé). Il n'y a rien à installer.
- Le jeu marche **sans internet**. Seules les polices Google ne se chargent pas hors ligne, et le jeu passe alors sur les polices système.
- Le classement est gardé dans le `localStorage` de chaque tablette. Il n'y a ni compte, ni serveur, ni donnée envoyée. Le bouton « Animateur : effacer » sur l'écran Classement remet le classement à zéro (il faut toucher deux fois).

## Modifier le contenu

Tout le texte des jeux se trouve dans les fichiers `js/data-*.js`, et il n'y a pas besoin de toucher au code pour le changer :

- `js/data-journee.js` : activités, notifications, durée, conseils.
- `js/data-detective.js` : les 4 dossiers (type `indices`, `dialogue`, `profil`, `ordre`), durées, mot final, 5 réflexes.

## Structure

```
index.html            coquille + ordre de chargement des scripts
css/style.css         tout le style (thème clair/sombre, tablette d'abord)
js/data-journee.js    contenu jeu 1
js/data-detective.js  contenu jeu 2
js/store.js           pseudo, classement (localStorage avec repli mémoire), utilitaires esc/melange
js/journee.js         moteur jeu 1   → JF.Journee.start(root) / stop()
js/detective.js       moteur jeu 2   → JF.Detective.start(root) / stop()
js/app.js             routes par hash (#accueil, #journee, #detective, #classement)
tests/parcours.py     parcours complet des deux jeux avec Playwright + captures
```

Test : `python3 tests/parcours.py "$PWD" /tmp/captures`. Le script a besoin de Playwright et de Chrome, à adapter selon la machine.
