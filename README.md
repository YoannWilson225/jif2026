# Défis numériques — Journée ivoirienne de la famille (samedi 5 décembre 2026)

Trois jeux pour le parcours ados 13-17 ans. Environ 60 jeunes, 4 groupes de 15,
4 salles, 6 animateurs. Chaque jeu dure 30 min : 5 min de consignes, 18 min de
jeu, 5 min d'échanges, 2 min de synthèse.

**Le dispositif, arrêté le 4 décembre : pas de tablette.** Un portable, un
vidéoprojecteur, et le reste sur papier. Les jeux se jouent donc **au
vidéoprojecteur, collectivement** : l'animateur tient la souris, les équipes
écrivent leurs réponses sur papier. Le kit papier porte le parcours ; l'écran
sert à montrer ce que le papier ne montre pas bien — les six signes du SMS qui
s'allument, le profil de Nina qu'on fouille.

**Le jeu est en ligne : <https://yoannwilson225.github.io/jif2026/>**

Les versions numériques suivent **exactement** le kit papier de l'organisatrice :
mêmes textes, mêmes réponses, mêmes lettres. Un animateur utilise le même guide
devant le papier et devant l'écran. La source de vérité est
`livraison/contenu-officiel-jif2026.js` ; les moteurs ne contiennent aucun texte
de jeu.

| Jeu | Mode | Déroulé |
|---|---|---|
| **Mes écrans et moi**<br>*Qui pilote ma vie ?* | **Toute la salle au vidéoprojecteur** (le mode équipe). Le mode solo existe toujours, pour un téléphone via le QR | 1. Les 4 consignes et les 4 compteurs (Temps, Bien-être, Confiance, Autonomie), à 3 jetons chacun. 2. Cinq situations, choix A/B/C, les compteurs bougent, puis « Pourquoi ce choix ? ». 3. Le fil de vidéos sur 3 tours — chaque vidéo coûte 10 minutes, et la carte « Je ferme l'application » est posée là depuis le début. 4. Bilan : aucun compteur à zéro. |
| **Cyber Détectives** | **Toute la salle au vidéoprojecteur**, divisée en équipes de 5 à 8 qui écrivent sur papier | 4 dossiers de 4 min, chacun donne une lettre. 1. Le faux cadeau : repérer 4 signes sur 6 dans un SMS. 2. Le faux agent : la bonne carte, puis vrai/faux. 3. Le profil trop bavard : 4 informations, puis la publication qui pose problème. 4. Le compte piraté : retirer 2 cartes, ranger les 5 autres. Puis l'enveloppe finale : les 4 lettres forment **STOP**, et un diplôme au nom de l'équipe. |
| **Ma Journée 24h** | **Bonus**, solo, ~3 min | Pour qui finit en avance. Répartir 16 h libres, faire 40 s de calcul mental sous les notifications, voir le bilan en 5 jauges. |

Les **anciennes variantes** des Cyber Détectives (deux scénarios par dossier,
d'avant le kit) sont gardées mais ne sont plus proposées aux jeunes : on y
accède depuis le panneau animateur.

## Lancer

### 1. Les jeunes : le QR code

Imprimer **`qr-affiche.html`** en A4 — deux pages, une par jeu. Les jeunes
scannent, la page s'ouvre, rien à installer. Les QR seuls sont dans `qr.png`
(jeu solo), `qr-ecrans.png` et `qr-detective.png`.

### 2. Le portable du vidéoprojecteur

C'est la **seule machine à préparer**. Deux chemins, et on prépare les deux,
parce qu'un wifi de salle n'est jamais sûr :

1. **La clé USB — chemin principal.** Copier le dossier et **double-cliquer sur
   `index.html`**. Aucun réseau. Ce chemin ne peut pas tomber.
2. **L'adresse en ligne — secours.** Ouvrir
   <https://yoannwilson225.github.io/jif2026/> dans Chrome **une fois la
   veille** : tout se met en cache et marche ensuite sans réseau.

Puis activer le **grand écran** depuis le panneau animateur, et vérifier que
l'accueil montre bien **les trois jeux**.

**Sortir du 1920×1080 si le projecteur l'accepte.** Mesuré le 4 décembre : en
1080p, sept écrans sur quatorze tiennent d'un seul coup ; en 1280×720, presque
tous demandent de faire défiler. Rien ne déborde sur le côté dans aucun des
deux cas. `outils/projecteur.py` refait la mesure, et `docs/JOUR-J.md` liste
les écrans concernés.

Si l'accueil ne montre que deux jeux, Chrome garde une version précédente :
**la mise à jour s'applique à la deuxième ouverture**, la première se contentant
de la télécharger en arrière-plan. Fermer, rouvrir. Ne pas enchaîner trop vite —
un rechargement moins d'une seconde après le précédent annule l'installation en
cours. Par la clé USB, ce problème n'existe pas.

### 3. Sans réseau du tout : double-cliquer sur `index.html`

Rien à installer, aucun réseau. C'est le **plan de repli** et il doit toujours
fonctionner. Les polices, les sons et le panneau animateur marchent. Seule
l'installation en icône plein écran n'est pas possible — les navigateurs
l'interdisent depuis `file://`.

### 4. Servir depuis le portable (si on préfère ne pas passer par internet)

```
python serveur.py
```

Le script affiche une adresse du type `http://192.168.1.12:8000`, à ouvrir sur
les appareils. Il sert **un fil par connexion** : à l'installation, le service
worker demande les 26 fichiers du jeu en parallèle, et la version mono-thread
en perdait une partie **en silence** — 2 installations sur 4 ne mettaient rien
en cache du tout. Par sécurité, `serveur.py` ne sert **que** les fichiers du jeu :
l'historique git, les tests et les outils répondent 404, parce que le wifi d'un
événement n'est pas un réseau de confiance. (GitHub Pages, lui, sert tout le
dépôt — qui est public et entièrement fictif.)

## Pendant l'événement

**→ Tout est dans [`docs/JOUR-J.md`](docs/JOUR-J.md) : une page pour les
animateurs, avec la liste des réponses.**

En résumé :

- **Panneau animateur** : appuyer **2 secondes sur le titre « Défis
  numériques »**. Pas de bouton visible, pour que les ados ne tombent pas
  dessus. Il permet de mettre le chrono en pause, de passer au dossier suivant,
  de basculer en **grand écran** pour le vidéoprojecteur, d'effacer le
  classement entre deux groupes, de régler les durées, et de voir ce qui reste
  **à valider avec l'organisatrice**.
- **Couper le son** : le bouton haut-parleur dans l'en-tête.
- **Classement** : gardé dans le `localStorage` du navigateur. Ni compte, ni
  serveur, ni donnée envoyée. Tout se jouant sur **un seul portable**, les
  quatre groupes partagent le même classement — ne pas l'effacer entre deux
  groupes donne le palmarès de toute la matinée.

**Aucune donnée personnelle n'est demandée** : un pseudo ou un nom d'équipe,
jamais un vrai nom, un âge ou un numéro. Tous les numéros, noms, comptes et
sites du jeu sont inventés (MobiPay, Nina, Junior, Serge, Awa).

## Modifier le contenu

**Le contenu officiel des deux jeux du kit** est dans
`livraison/contenu-officiel-jif2026.js`. C'est la source de vérité : changer un
texte là le change dans le jeu, sans toucher au code.

Deux marqueurs y signalent ce qui ne vient pas du kit papier :
`AJOUT_NUMERIQUE` (un choix multiple là où le papier laisse une réponse libre)
et `A_VALIDER` (une proposition qui attend l'accord de l'organisatrice — voir
« À valider » plus bas).

Le reste :

- `js/data-journee.js` : le jeu bonus Ma Journée 24h.
- `js/data-detective.js` : les anciennes variantes.

## À valider avec l'organisatrice

Le **texte des cartes A, B et D du dossier 2** (Le faux agent) ne figure dans
aucun document reçu. Seule la **C**, la bonne réponse, vient du guide
animateurs. Les trois autres sont des **propositions**, signalées « à valider »
dans le panneau animateur.

## Structure

```
index.html            coquille + ordre de chargement des scripts
manifest.json         installation en application (plein écran, icônes)
sw.js                 service worker : tout le jeu en cache, puis hors ligne
serveur.py            sert le jeu en http (repli : installer depuis un portable)

livraison/            LE KIT OFFICIEL — source de vérité
  contenu-officiel-jif2026.js   textes, réponses, lettres des deux jeux
  pieces/*.png                  les pièces à conviction, telles que fournies

css/fonts.css         polices embarquées (@font-face)
css/style.css         tout le style (thème clair/sombre, écran tactile d'abord)
fonts/                Baloo 2 et Nunito en woff2 + LICENCE.txt (SIL OFL)
icons/                icône du jeu, en SVG et en PNG

js/ecrans.js          Mes écrans et moi      → JF.Ecrans
js/detective-officiel.js  Cyber Détectives   → JF.DetectiveOfficiel
js/journee.js         Ma Journée 24h (bonus) → JF.Journee
js/detective.js       anciennes variantes    → JF.Detective
js/data-journee.js    contenu du jeu bonus
js/data-detective.js  contenu des anciennes variantes
js/store.js           pseudo, classement, réglages (localStorage + repli mémoire)
js/pwa.js             service worker et plein écran (sans effet en file://)
js/sons.js            sons : synthèse pour les retours, échantillons pour les grands moments
js/effets.js          bandeaux, confettis, mot composé lettre par lettre
sons/                 7 échantillons courts (584 Ko)
js/animateur.js       panneau animateur (appui long de 2 s sur le titre)
js/app.js             routes par hash (#ecrans, #detective, #journee, #classement)

docs/JOUR-J.md        la fiche des animateurs, avec les réponses
qr-affiche.html       les deux affiches A4 à imprimer
qr*.png               les QR codes

tests/tout.py         lance les 11 suites
outils/               polices, icônes, QR, barème, mesure au vidéoprojecteur
```

## Tester

```
python tests/tout.py
```

Onze suites, en série, environ 5 minutes. Elles couvrent : le parcours complet
des trois jeux et des anciennes variantes, les réponses attendues de chaque
dossier, les effets des compteurs comparés au fichier source, la composition du
fil de vidéos, la notation de Ma Journée 24h, le panneau animateur, les sons,
l'affichage en 1024×768, 768×1024, 360×740 et 740×360, les polices, le
fonctionnement hors ligne serveur éteint **et la complétude du cache** (les
26 fichiers promis par `sw.js`), le fait que `serveur.py` ne laisse rien
fuiter, le site publié, et les effets de jeu — bandeaux, confettis, échantillons
sonores — vérifiés **en http et en `file://`**, mouvement réduit compris.

Il faut Playwright (`pip install playwright`) et Chrome. Le chemin de Chrome est
détecté automatiquement ; la variable `JF_CHROME` permet de le forcer.
`JF_URL` permet de viser un autre site que celui publié.

`outils/qr.py` a besoin de `segno` (`pip install segno`) — seulement pour
regénérer les QR, le jeu n'en dépend pas.

### Deux instabilités connues

- `polices.py` peut échouer sur « service worker actif au 2e chargement » :
  l'enregistrement du service worker n'est pas instantané. **Rejouer la suite
  seule** avant de conclure à une régression.

  *Mise à jour du 4 déc. :* une cause racine **plausible** a été trouvée et
  corrigée — `tests/outils_test.py` laissait le journal de `serveur.py` remplir
  un tuyau que personne ne lisait, et le serveur se bloquait en écriture au
  milieu du test. À confirmer en rejouant : si `polices.py` rougit encore, la
  consigne ci-dessus tient toujours.
- Dans `parcours.py`, la boucle de calcul mental de Ma Journée 24h peut viser un
  bouton qu'une notification recouvre à cet instant. Le clic est réessayé au
  tour suivant ; ce qui est vérifié, c'est le nombre de bonnes réponses comptées
  au bilan.
