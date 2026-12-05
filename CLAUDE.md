# Notes de passation pour Claude Code

Ce dépôt contient un prototype jouable, complété le 1er décembre 2026 pour
l'événement des 5-6 décembre. Tout fonctionne de bout en bout et la suite de
tests couvre les deux jeux. Il reste des arbitrages à faire valider par
l'organisatrice (voir « Reste à faire »).

## Le dispositif réel (arrêté le 4 décembre, le soir)

**Il n'y a pas de tablette.** Un portable, **un seul vidéoprojecteur**, et tout
le reste du parcours sur papier. Ce qui en découle, et qui change la lecture de
tout le reste de ce fichier :

- **Le vidéoprojecteur est le seul écran du jeu.** Le mode grand écran n'est
  plus un accessoire, c'est le mode normal.
- **Les deux jeux se jouent collectivement** : l'animateur tient la souris, les
  équipes écrivent sur papier, on compare. Un seul passage par salle.
- **Le kit papier porte le parcours**, l'écran montre ce que le papier rend
  mou : les six signes du SMS qui s'allument (dossier 1), le profil de Nina
  qu'on fouille (dossier 3).
- **Le QR et le mode solo restent** mais ne sont plus un maillon : tous les
  jeunes n'ont pas un téléphone avec du forfait. À présenter comme « à refaire
  chez toi ».
- **Le chemin d'installation recommandé est la clé USB + double-clic sur
  `index.html`.** C'est ce qui rend la contrainte `file://` ci-dessous non
  négociable : ce n'est plus le plan de repli, c'est le plan principal.

## Contraintes à respecter

- **Hors ligne obligatoire** : les tablettes n'auront peut-être pas de wifi. Ni
  dépendance CDN pour la logique, ni `fetch` applicatif. Une seule exception,
  bornée : `sw.js` appelle `fetch` en repli pour un fichier absent du cache, et
  uniquement en même origine (`u.origin !== self.location.origin` → on sort).
  Il ne peut donc pas aller chercher quoi que ce soit sur internet.
- **Ouverture par `file://`** : c'est pour ça qu'on utilise des scripts
  classiques et le namespace global `window.JF`, sans modules ES (bloqués par
  CORS en `file://`). **Le double-clic sur `index.html` doit continuer de
  marcher à chaque modification** — c'est le plan de repli du jour J. Tout ce
  qui est lié à la PWA est donc optionnel et sous `try/catch` (`js/pwa.js`), et
  le service worker n'est enregistré qu'en `http(s)`.
- **Aucune donnée perso collectée** : on garde un pseudo seulement, jamais de
  nom, d'âge ou de téléphone. Rien ne sort de la tablette.
- **Public 13-17 ans** : ton sans morale ni contenu choquant. Tous les numéros,
  noms, comptes et entreprises sont fictifs, et doivent le rester
  (`tests/variantes.py` refuse un numéro de téléphone complet non masqué).
- **Contenu séparé du moteur** : le texte va dans `js/data-*.js`, la logique
  dans `journee.js` et `detective.js`.
- **Aucun appel réseau depuis la page** : les polices sont embarquées dans
  `fonts/`. `tests/polices.py` échoue si une requête externe réapparaît.

## Modes (validés par l'organisatrice le 1er déc.)

- **Ma Journée 24h = solo** : pseudo, puis « Joueur suivant » ramène à l'accueil
  et efface le pseudo.
- **Cyber Détectives = équipe** : un nom d'équipe, 4 dossiers de 4 min
  (`dureeDossier`), enveloppe finale de 2 min (`dureeFinal`). **Les tablettes
  étaient confirmées le 1er déc. ; elles ne le sont plus — voir « Le dispositif
  réel » en tête de fichier.** Les équipes jouent donc au vidéoprojecteur.
- Référence contenu : le document JIF 2026 (4 dossiers et 5 réflexes cyber
  repris tels quels). Son jeu « Mes écrans et moi » (5 situations, 3 cartes,
  4 compteurs, fil de vidéos) n'est PAS repris dans Ma Journée 24h. C'est à
  intégrer si l'organisatrice le demande.

## Le kit papier est la source de vérité (4 déc.)

`livraison/contenu-officiel-jif2026.js` expose `JF.OFFICIEL` : tous les textes,
toutes les réponses, toutes les lettres des deux jeux du kit papier de
l'organisatrice (guide animateurs du 3 déc., fiches corrigées, cartes).

**Ce fichier ne se modifie pas pour faire plaisir au code.** Les deux moteurs
officiels (`js/detective-officiel.js`, `js/ecrans.js`) ne contiennent **aucun
texte de jeu** : ils lisent tout là. La raison est précise — un animateur doit
pouvoir suivre son guide papier devant la tablette sans écart d'un mot, et
basculer sur le papier si le réseau tombe.

Deux marqueurs signalent ce qui ne vient **pas** du kit :

- `AJOUT_NUMERIQUE` : là où le papier laisse une réponse libre, le numérique
  propose un choix multiple (dossier 1 question 2, dossier 3 question 3).
- `A_VALIDER` : le texte des **cartes A, B et D du dossier 2** ne figure dans
  aucun document reçu — seule la C (la bonne réponse) vient du guide. Ce sont
  des propositions.

Le panneau animateur affiche un drapeau « à valider » pour chaque élément
marqué `a_valider`. Il les trouve **en parcourant `JF.OFFICIEL`**, pas en les
recopiant : quand l'organisatrice tranchera et que le marqueur disparaîtra, le
drapeau disparaîtra avec lui, sans toucher au code.

Les huit documents d'origine (guide animateurs, fiches, cartes, plateaux, mode
d'emploi d'impression, présentation) **n'étaient pas sur la machine** le 4 déc.
au soir : ils ont été cherchés dans `Downloads`, le Bureau, `Documents` et
`OneDrive`. Le travail s'est donc appuyé sur le seul fichier de contenu. Si un
texte doit être arbitré, c'est le guide animateurs du 3 déc. qui fait foi, puis
les fiches corrigées — jamais le mode opératoire du 28 nov., qui est dépassé.

## Les trois jeux de l'accueil

| Route | Jeu | Moteur | Mode |
|---|---|---|---|
| `#ecrans` | Mes écrans et moi — Qui pilote ma vie ? | `js/ecrans.js` | solo (téléphone) ou équipe (tablette), choisi au démarrage |
| `#detective` | Cyber Détectives | `js/detective-officiel.js` | équipe |
| `#journee` | Ma Journée 24h | `js/journee.js` | bonus, solo |
| `#detective-variantes` | anciennes variantes | `js/detective.js` | équipe, **absent de l'accueil** |

Les anciennes variantes ne sont pas supprimées : elles vivent sur leur propre
route, atteignable depuis le panneau animateur, et restent couvertes par
`variantes.py`, `sons.py` et `affichage.py`.

**Deux pièges rencontrés en branchant tout ça, à ne pas refaire :**

- Réaffecter `location.hash` à une valeur **déjà courante** ne déclenche aucun
  `hashchange`, donc aucune partie ne démarre. `js/app.js` appelle `route()` à
  la main dans ce cas.
- Nommer un moteur en dur (`JF.Detective`) dans le panneau animateur laisse le
  bouton inerte sur l'autre moteur. On interroge `JF.courant.mod`.
- Un jeu qui demande lui-même le mode puis le nom porte `sansPseudo: true`.
  Ce drapeau doit agir **au clic sur la carte ET dans `route()`** : ne le mettre
  que dans `route()` fait réapparaître le formulaire de l'accueil.

## Mode grand écran (vidéoprojecteur)

Le panneau animateur bascule la classe `grand-ecran` sur `<html>` : textes
agrandis, éléments secondaires masqués (aides, liens, boutons fantômes, points,
minutes). Le réglage est retenu par l'appareil, pour qu'un portable branché au
projecteur y reste toute la matinée.

**Attention en touchant ces tailles :** le `h1` de base est
`clamp(32px,5vw,48px)`. Un `clamp` plus petit que celui-là **rapetisse** les
titres au lieu de les agrandir — c'est l'erreur commise au premier essai, vue
seulement en mesurant à l'écran (48 px → 45 px). Les valeurs actuelles donnent
48 px → 67,6 px à 1024 px de large.

## Le vidéoprojecteur, mesuré (4 déc. au soir)

`outils/projecteur.py` mesure les 14 écrans les plus denses des deux jeux en
mode grand écran, à 1024×768, 1280×720 et 1920×1080. Il **mesure**, il
n'affirme rien : `tout.py` ne le lance pas. Un écran qui défile n'est pas un
bug, c'est une information à donner aux animateurs.

**Ce qui va bien :** aucun débordement horizontal, sur aucune des trois
largeurs. Les `clamp()` plafonnent — `h1` à 78 px, `.situation-t` à 52 px. La
crainte d'un `h1` à 127 px à 1920 était infondée : c'est le `max` du `clamp`
qui décide, pas le `vw`.

**Le vrai point faible est vertical.** À 1280×720, **13 écrans sur 14** sont
plus hauts que l'écran. À 1920×1080, 7 sur 14. Les pires : les consignes de
« Mes écrans et moi » (1550 px), ranger les 5 cartes du dossier 4 (1603 px),
les 7 cartes du dossier 4 (1513 px). Sur une tablette tenue en main, scroller
est naturel ; projeté devant quinze personnes, c'est de la friction réelle.

### Le correctif évident est un piège — ne pas le faire

La cause est `.cartes-a{display:grid;gap:10px}` : **une seule colonne**. Passer
le grand écran en deux colonnes halverait la hauteur des dossiers 2 et 4.

**Ne pas le faire pour le dossier 4.** Sa tâche est de **ranger 5 cartes dans
l'ordre**. En deux colonnes, l'ordre de lecture devient ambigu (de haut en bas
ou de gauche à droite ?) : on échangerait un problème de défilement contre un
problème de compréhension, sur la seule épreuve du jeu où l'ordre est la
réponse. C'est pire.

Si on veut gagner de la hauteur un jour, les pistes propres sont : élargir
`.grand-ecran .ecran` (bridé à 1400 px, donc 520 px perdus à 1920) et resserrer
le rythme vertical **sous `.grand-ecran` uniquement**. Les deux demandent de
remesurer avec `outils/projecteur.py` — et le grand écran est mince côté tests,
donc ça ne se fait pas la veille au soir. **Décision du 4 déc. : rien changé,
écrans concernés documentés dans `docs/JOUR-J.md`.**

### Une cible sous 44 px, bénigne

La mesure signale `a.brand 210×27` sur tous les écrans : c'est le lien du titre
dans l'en-tête, celui dont l'appui long de 2 s ouvre le panneau animateur. Ce
n'est pas une commande de jeu, et les suites existantes ne le voient pas parce
qu'elles ciblent `main`. À ne pas confondre avec une régression.

## En ligne

Le jeu est publié sur GitHub Pages : <https://yoannwilson225.github.io/jif2026/>
(dépôt public `YoannWilson225/jif2026`, branche `master`, racine).

`outils/qr.py` génère les QR et les affiches A4 à partir de cette adresse.
`docs/JOUR-J.md` est la fiche des animateurs.

**Différence à connaître :** `serveur.py` ne sert que les fichiers du jeu et
répond 404 pour `outils/`, `tests/`, l'historique git. **GitHub Pages sert tout
le dépôt** — il n'y a donc pas de secret à y mettre. C'est assumé ici : le
dépôt est public et tout le contenu est fictif.

À chaque mise en ligne, **incrémenter `VERSION` dans `sw.js`**. Trois
mécanismes se répartissent le travail, et il vaut la peine de savoir lequel
fait quoi — j'ai d'abord attribué le résultat au mauvais :

1. **`cache: 'reload'`** sur chaque `c.add()` : les fichiers du nouveau cache
   sont pris sur le réseau, pas dans le cache HTTP du navigateur.
2. **`VERSION`** : un nom de cache neuf, donc une installation propre.
3. **`caches.delete(n)` dans `activate`** : la suppression de l'ancien cache.

**Le point 3 est indispensable, pas de l'hygiène.** Le gestionnaire `fetch`
utilise `caches.match(r, ...)` — la forme **globale**, qui cherche dans *tous*
les caches de l'origine. Tant que l'ancien cache existe, il **masque** le
nouveau et le jeu continue de servir l'ancien contenu, même avec le nouveau
service worker aux commandes. Vérifié le 4 déc. en neutralisant ce seul
`caches.delete` : cache `['jf-v1', 'jf-v3']`, service worker neuf aux
commandes… et l'accueil toujours à deux jeux.

**Conséquence pour toute modification du gestionnaire `fetch` :** si on passe
un jour à `caches.open(VERSION).then(c => c.match(r))`, le masquage disparaît
et le point 3 devient facultatif. Tant qu'on garde le `caches.match` global,
ne jamais toucher à la boucle de suppression.

**La bascule prend deux ouvertures, pas une.** Mesuré le 4 déc. sur le vrai
scénario (un cache `jf-v1` garni de 23 fichiers, puis la mise en ligne de
`jf-v3`) : la première ouverture installe le nouveau service worker en
arrière-plan, la seconde l'affiche, et l'ancien cache est supprimé. Un
rechargement trop rapide **annule** l'installation en cours : à 700 ms entre
deux rechargements elle n'aboutit jamais, à 3 s oui. C'est écrit en clair dans
`docs/JOUR-J.md`, parce que c'est le genre de détail qui fait croire à une
panne un matin d'événement.

## Le précache est parallèle — le serveur doit suivre (4 déc.)

`sw.js` demande les 26 fichiers du jeu **en parallèle** (`Promise.all`), et
`c.add(...).catch(...)` avale chaque échec par un simple `console.warn`. Une
installation trouée est donc **indiscernable** d'une installation complète :
la page s'affiche, le jeu marche tant que le serveur tourne, et il meurt dès
qu'on l'éteint. C'est exactement ce que le hors-ligne est censé empêcher.

`serveur.py` était un `socketserver.TCPServer` **mono-thread**, file d'attente
par défaut de 5. Mesure : **2 installations sur 4 ne mettaient RIEN en cache**
(0 fichier sur 26), sans le moindre signe à l'écran. Après passage en
`ThreadingHTTPServer` avec `request_queue_size = 128` : **6 sur 6, 26/26**.
`serveur_fuite.py` reste vert — la liste blanche n'a pas bougé.

Deux garde-fous en sont sortis :

- **`tests/hors_ligne.py` compare le cache à la liste de `sw.js`**, lue dans le
  fichier et jamais recopiée. Vérifier que le jeu démarre ne suffisait pas : un
  trou sur `baloo2-latin-ext.woff2`, une icône ou le manifeste passait vert.
  Assertion vue rouge sous deux mutations du précache avant d'être acceptée.
- **`tests/outils_test.py` vide le journal du serveur en continu.** Il lançait
  `serveur.py` avec `stdout=PIPE` sans personne pour lire : une fois le tuyau
  plein (~64 Ko sous Windows), le serveur **se bloque en écriture au milieu du
  test** et cesse de répondre. L'échec ressemble alors à un défaut du jeu —
  deux diagnostics perdus là-dessus avant de le voir. C'est une cause
  **plausible** de l'instabilité de `polices.py`, à reconfirmer en rejouant,
  pas à décréter.

## Le « game feel » : deux couches de son, et des effets séparés (5 déc.)

Concepts repris du quiz de l'équipe (`venancekpro/quiz-innovation`), **pas son
code** : leur stack est Next/React/Tailwind/framer-motion, la nôtre est du
JavaScript classique sans build qui doit s'ouvrir par `file://`. Rien n'était
copiable en l'état — seuls les **sons** et les **idées** l'étaient.

### Les sons : deux couches, et il ne faut pas les mélanger

- **Les cinq sons de retour** (`ok`, `ko`, `notif`, `lettre`, `enveloppe`)
  restent **entièrement synthétisés**. Ils partent des dizaines de fois par
  partie : latence nulle, et rien qui puisse ne pas se charger. `tests/sons.py`
  vérifie la **forme exacte** de chacun — nombre d'oscillateurs, fréquences,
  motifs de vibration. Les remplacer par des fichiers ferait rougir une dizaine
  d'assertions parfaitement légitimes.
- **Les moments rares** passent par des échantillons dans `sons/` :
  `celebration`, `tempsEcoule`, `decompte`, `deception`, `clic`. Chacun a un
  **repli synthétisé** : fichier absent, `file://` capricieux, navigateur qui
  refuse — le moment sonne quand même.

**Les durées sont mesurées, pas supposées**, et la mesure a corrigé deux
erreurs de mappage :

| Fichier | Durée | Ce que ça impose |
|---|---|---|
| `counter.mp3` | 8,1 s | Un **lit** de décompte, pas un tic. D'où `JF.sons.arreter()` : sans lui, un animateur qui met en pause garde un décompte qui court par-dessus l'écran suivant. |
| `success.mp3` | 3,36 s | Bien trop long pour une bonne réponse. Confirme la couche 1. |
| `click.mp3` | 0,91 s | Trop long pour un clic : **non câblé** sur les boutons. |
| `celebration.mp3` | 3,55 s | Taillé pour l'écran final. |

`ambient.mp3` (5,3 Mo) et `transition.mp3` (**0 octet, vide**) sont écartés.
`success.mp3` et `error.mp3` sont en cache sans être utilisés, pour qu'un
re-mappage soit une ligne dans `sons.js` sans toucher au service worker.

### `js/effets.js` : des effets, zéro règle de jeu

`toast()`, `confettis()`, `composer()`. Les moteurs les appellent ou les
ignorent ; on peut tout retirer sans toucher à une partie.

Trois règles qui ne se négocient pas :

- **`textContent`, jamais `innerHTML`.** Le nom d'équipe est tapé par des ados.
- **`pointer-events:none`** sur les bandeaux et le canvas. Un effet qui vole un
  clic à l'animateur en pleine partie serait grave.
- **« Mouvement réduit » supprime l'animation**, il ne la ralentit pas.

**Piège à connaître :** `composer()` crée **tous** les `<span>` avec leurs
lettres d'un coup et n'anime que l'opacité. Le texte complet est donc dans le
DOM dès le départ — c'est ce qui permet à `parcours.py` de lire « Le mot est
STOP » sans attendre la fin de l'animation. Si on change ça pour ajouter les
lettres une par une, `parcours.py` tombe, et à juste titre.

**Mutation non comportementale rencontrée ici :** neutraliser l'arrêt du canvas
dans la boucle d'animation ne fait pas rougir le test, parce que le filet
`setTimeout(fin, duree + 1500)` le retire quand même. Il faut couper **les
deux** chemins pour voir le rouge. Même famille de piège que la pause des
Détectives.

## Conventions

- Chaque jeu expose `start(root)` et `stop()`. `app.js` appelle `stop()` à chaque
  changement de route, et ce `stop()` doit couper tous les timers.
- Les deux jeux exposent aussi `pause()`, `reprendre()`, `enPause()` et
  `pausable()` pour le panneau animateur. **Une pause doit figer tout ce qui
  mesure du temps**, pas seulement le chrono principal : c'est pour ça que le
  décompte de la notification ouverte est porté par `tick()` et non par un
  `setInterval` à lui.
- Les clics passent par délégation via `data-act` (jeux) et `data-an` (panneau
  animateur). Toute valeur affichée passe par `JF.esc()`.
- Le style est tablette d'abord : **cibles tactiles de 44 px minimum**, thème
  clair/sombre via `light-dark()`. Vérifié automatiquement par
  `tests/affichage.py` en 1024×768 et 768×1024.
- **Pas de pictogramme pris dans une police** pour les symboles d'interface :
  les woff2 embarqués ne contiennent ni ⏸ ni ▶, qui s'afficheraient en carrés
  vides sur la tablette. Les icônes sont des SVG en ligne ou du CSS.
- `JF.courant` (posé par `app.js`) dit quel jeu tourne ; `JF.rafraichir()`
  redessine l'écran courant après une action du panneau animateur.

## Ce qui a été ajouté le 1er déc.

- **PWA** : `manifest.json`, `sw.js` (precache de tout le jeu, puis cache
  d'abord), icônes, plein écran. `serveur.py` sert le dossier en http pour
  permettre l'installation sur les tablettes — un navigateur n'installe jamais
  une PWA depuis `file://`.
- **Polices embarquées** : Baloo 2 et Nunito dans `fonts/` (4 woff2,
  135 288 octets, soit 132 Ko, SIL OFL). Google sert **un seul fichier variable par famille et par
  sous-ensemble** pour toutes les graisses demandées : les `@font-face` sont
  donc déclarés en plages (`font-weight: 400 800`), pas en graisses fixes.
- **Panneau animateur** : appui long de 2 s sur le titre. Pause du chrono,
  dossier suivant, effacement du classement, réglage des durées (retenues par
  la tablette), plein écran, installation.
- **Sons** : cinq sons synthétisés avec Web Audio, zéro fichier audio,
  `navigator.vibrate` quand elle existe, bouton de coupure dans l'en-tête.
- **Notation de Ma Journée 24h rééquilibrée** (voir ci-dessous).
- **Deux variantes par dossier** dans Cyber Détectives, tirées au hasard.

## Modifier le contenu

- `js/data-journee.js` : activités, notifications (`de` = la ligne en gras,
  `t` = le corps), durée, conseils.
- `js/data-detective.js` : 4 dossiers, **chacun avec plusieurs variantes**.

  ```js
  { lettre: 'O', type: 'indices', points: 300, variantes: [ {...}, {...} ] }
  ```

  La **lettre, le type et les points appartiennent au dossier**, jamais à la
  variante. C'est ce qui garantit que les 4 lettres forment toujours STOP quelle
  que soit la combinaison tirée. Pour ajouter une 3e variante : un objet de plus
  dans `variantes`, rien à changer dans `detective.js`.

  Les variantes d'un même dossier doivent garder le **même poids** (même nombre
  d'indices, de dangers, de messages), sinon le classement ne compare plus rien.
  `tests/variantes.py` le vérifie.

- Le mot final `STOP`, les 4 lettres et les 5 réflexes cyber sont **verrouillés
  par un test**. Les changer est possible, mais c'est une décision de contenu à
  prendre avec l'organisatrice, pas un détail technique.

## La notation de Ma Journée 24h

`JF.Journee.evaluer(h, perf)` est une **fonction pure** : elle ne lit que ses
arguments. C'est ce qui permet de mesurer la distribution des scores hors du
navigateur, avec le vrai calcul et non une copie.

```
node outils/equilibrage.js 40000
```

Cinq populations sont mesurées. La dernière ajoutée, **l'optimisateur
complet**, cherche sa répartition en tenant compte de la jauge « notes » : sans
elle, un barème trop généreux sur les heures de devoirs passe inaperçu, parce
qu'une recherche qui ignore « notes » ne déplace jamais son optimum vers elles.
Quand les deux optimums diffèrent, c'est le signe que les devoirs sont devenus
payants — `tests/journee.py` l'affiche.

Le principe du barème : viser 90 sur les cinq jauges demanderait 8 h de sommeil
+ 4 h de sport + 6 h de liens + 1 h d'écran + 3 h de devoirs, soit **22 h**. Il
n'y en a que 16 à placer. Le maximum est donc hors d'atteinte **par
construction** : un bon score suppose un vrai arbitrage, pas une répartition
apprise par cœur. C'était le défaut de fond de l'ancien barème, où les cibles
tenaient dans les 16 h.

Mesures actuelles, 40 000 tirages. Ce sont des **simulations** : les valeurs
bougent de quelques points d'une exécution à l'autre, sauf le plafond qui est
déterministe.

| Population | Médiane | ≥ 800 | ≥ 900 | 1000 |
|---|---|---|---|---|
| Ado plausible (le stand) | ~596 | ~2,8 % | **0 %** | 0 % |
| Optimisateur (il a compris le barème des heures) | ~836 | ~97 % | **~2,6 %** | 0 % |
| Optimisateur complet (il a compris « notes » aussi) | ~836 | ~97 % | **~2,4 %** | 0 % |
| Barème optimal et jeu sans faute | 912 | — | — | **impossible** |

Le plafond absolu est **912** : le 1000 n'existe plus. La jauge « notes » d'un
ado plausible tourne autour de 38, et ne touche jamais 100.

**Si on retouche un coefficient, on relance `outils/equilibrage.js` et on
recopie les chiffres mesurés, jamais ceux d'avant.**

### Ce que le levier « notes » peut et ne peut pas faire

Mesuré le 1er décembre, parce que la question revient : *remonter la médiane
d'un ado plausible vers 700 en relevant le coefficient de « notes »*. Ce n'est
pas possible, et il vaut mieux le savoir avant de réessayer.

- **Le score est la moyenne des cinq jauges × 10.** Une jauge ne pèse donc
  qu'un cinquième. Mesure : avec la jauge « notes » **forcée à 100 pour tout le
  monde**, la médiane plausible plafonne à **722** et le plafond passe à 940.
  700 est hors d'atteinte par ce levier, quel que soit le coefficient.
- **L'optimisateur n'a que 64 points sous le plafond** (836 sur 912). Toute
  générosité sur une jauge partagée lui en donne un cinquième aussi : amener la
  jauge « notes » d'un ado plausible de 38 à 60 fait passer les 900+ de 2,4 % à
  **entre 25 et 38 %** selon la route choisie (cible abaissée, ou coefficient de
  rendement relevé).
- **La seule route asymétrique est le terme « travail »** (heures de devoirs) :
  l'ado plausible y marque, l'optimum des heures n'en réserve aucune. Mais elle
  dégénère. Mesure à 40 000 tirages avec un coefficient travail de 65 :
  jauge « notes » plausible 55, 900+ à 8,2 %, **mais 26,8 % des répartitions
  quelconques mettent la jauge à 100** (0,1 % aujourd'hui) et le cas signalé par
  l'organisatrice remonte de 61 à 78. C'est le défaut qu'elle avait critiqué qui
  revient par une autre porte. **Essayé, mesuré, écarté.**

Si la médiane doit vraiment monter, ce n'est pas un coefficient de jauge qu'il
faut toucher mais **l'échelle du score de tête** : les jauges gardent leur sens
et seul le nombre affiché est recalé par une courbe compressive. Mesure d'une
version à deux segments (pivot sur la médiane plausible, haut calé à 920), avec
la cible du rendement proratisée au temps non bloqué et le coefficient travail
à 30 : **médiane plausible 718, 900+ à 8,3 %, plafond 920, jauge « notes » 51,
jauge non saturable (2,3 %)**. C'est une décision de produit, pas un réglage :
elle change tous les nombres que l'organisatrice a déjà vus. Non appliquée.

**Décision du 4 décembre : ne rien changer avant l'événement.** Arbitrage
demandé et tranché par le propriétaire, à moins de douze heures de
l'installation. Le barème de Ma Journée 24h reste celui mesuré ci-dessus
(médiane plausible ~596, jauge « notes » ~38). Le correctif reste disponible
et mesuré ; la question n'est plus ouverte, elle est reportée après le
5 décembre.

## Tester

```
python tests/tout.py                       # les 11 suites, en série, ~5 min
python tests/tout.py <projet> <captures>
```

| Suite | Ce qu'elle garde |
|---|---|
| `parcours.py` | parcours complet des deux jeux, **les deux variantes**, clair et sombre |
| `variantes.py` | tirage aléatoire, parité des variantes, mot STOP et 5 réflexes intacts |
| `journee.py` | notation (900+ rare **même en optimisant la jauge « notes »**, 1000 impossible), légende, bannières |
| `animateur.py` | appui long, pause **réelle** du chrono, réglages, effacement |
| `sons.py` | Web Audio et vibrations instrumentés, coupure du son |
| `affichage.py` | 1024×768 et 768×1024 : débordement et cibles 44 px |
| `polices.py` | polices embarquées appliquées, **zéro appel externe** |
| `hors_ligne.py` | le jeu tourne **serveur éteint** |
| `serveur_fuite.py` | `serveur.py` ne sert que les fichiers du jeu |
| `effets.py` | bandeaux, confettis, échantillons — **en http ET en `file://`**, plus le mouvement réduit |

Le chemin de Chrome est détecté automatiquement (variable `JF_CHROME` pour le
forcer). Les suites sont lancées **en série** : deux navigateurs en parallèle
produisent des rouges de contention.

Les trois suites qui lancent `serveur.py` prennent un **port libre** à chaque
fois (`tests/outils_test.py`). Un port fixe les rendait instables par
intermittence, à cause du TIME_WAIT du port précédent.

Pour rendre un parcours reproductible : `JF.Detective.forcerVariante(0)` fige la
variante, `forcerVariante(null)` rend la main au hasard.

### Discipline de test

Chaque assertion de cette suite **a été vue rouge** avant d'être acceptée verte,
en mutant le code qu'elle prétend garder. Si vous ajoutez une assertion, faites
pareil : un garde-fou incapable d'échouer est pire que pas de garde-fou, parce
qu'on le cite comme rassurance.

Attention au cas rencontré : retirer `stopTimer()` de la pause des Détectives
laisse le test vert, parce que `battre()` teste déjà `enPause`. Ce n'est pas une
mutation de comportement. Il faut muter la garde réelle.

Deuxième cas, du même genre : le garde-fou « 900+ reste rare » cherchait la
répartition la plus payante **en ignorant la jauge « notes »**. Un barème trop
généreux sur les heures de devoirs lui restait donc invisible — il annonçait
2,4 % quand la vraie valeur était 14,0 %. Un garde-fou qui ne cherche pas où le
joueur va chercher ne garde rien. La recherche porte désormais sur les cinq
jauges, dans `tests/journee.py` comme dans `outils/equilibrage.js`.

## Outils de régénération (pas nécessaires pour jouer)

- `outils/polices.py` — retélécharger les woff2 (seul script qui a besoin
  d'internet). Voir `outils/LISEZMOI.md`.
- `outils/icones.py` — refabriquer les PNG d'icône depuis les SVG, via Chrome.
- `outils/equilibrage.js` — mesurer la distribution des scores du jeu 1.

## Reste à faire (par priorité)

1. **Valider le contenu avec l'organisatrice** : les 4 nouveaux scénarios
   (faux recrutement, acheteur Wave, profil de Yao, faux profil d'Awa), les
   messages, les conseils. Tout est fictif et doit le rester.
2. **Valider la difficulté du jeu 1** : la médiane d'un ado plausible est aux
   alentours de 596 sur 1000, et la jauge « notes » tourne autour de 38. C'est
   volontairement exigeant. **Correction du 1er décembre : relever le
   coefficient de `notes` ne suffit pas** — voir « Ce que le levier « notes »
   peut et ne peut pas faire ». Si des bilans plus encourageants sont demandés,
   le levier est l'échelle du score de tête, et c'est un arbitrage de produit.
   **Tranché le 4 décembre : on ne change rien avant l'événement.** À
   reprendre après le 5 décembre, pas avant.
3. ~~**Agréger le classement de plusieurs tablettes.**~~ **Sans objet depuis le
   4 décembre au soir : il n'y a plus de tablette.** Tout se joue sur un seul
   portable, donc les quatre groupes partagent déjà le même classement — il
   suffit de **ne pas l'effacer** entre deux groupes pour avoir le palmarès de
   la matinée. Je l'ai signalée trois fois comme « le manque le plus visible du
   jour J » ; elle a disparu avec le matériel, pas avec du code. **Ne pas la
   reprendre par réflexe.**
4. **Écran animateur, suite** : statistiques anonymes du stand (nombre de
   parties, score moyen). Le panneau existe, les statistiques non. **Non traité.**
5. **Empêcher la sortie accidentelle du navigateur** : le plein écran est en
   place, mais rien n'empêche un balayage système. Un vrai mode kiosque passe
   par les réglages Android (épinglage d'écran), pas par le code.
6. **Accessibilité** : les mots cliquables du détective sont des `<span>`. Il
   faudrait les rendre focusables au clavier si besoin. **Non traité.**
7. Un seul jeu de variantes par dossier a été écrit (2 au total). Une 3e
   rendrait la collision entre équipes voisines encore plus rare.
