# Notes de passation pour Claude Code

Ce dépôt contient un prototype jouable, complété le 1er décembre 2026 pour
l'événement des 5-6 décembre. Tout fonctionne de bout en bout et la suite de
tests couvre les deux jeux. Il reste des arbitrages à faire valider par
l'organisatrice (voir « Reste à faire »).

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
  (`dureeDossier`), enveloppe finale de 2 min (`dureeFinal`). Les tablettes sont
  confirmées.
- Référence contenu : le document JIF 2026 (4 dossiers et 5 réflexes cyber
  repris tels quels). Son jeu « Mes écrans et moi » (5 situations, 3 cartes,
  4 compteurs, fil de vidéos) n'est PAS repris dans Ma Journée 24h. C'est à
  intégrer si l'organisatrice le demande.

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
| Ado plausible (le stand) | ~596 | ~2,6 % | **0 %** | 0 % |
| Optimisateur (il a compris le barème) | ~836 | ~97 % | **~2,5 %** | 0 % |
| Barème optimal et jeu sans faute | 912 | — | — | **impossible** |

Le plafond absolu est **912** : le 1000 n'existe plus. La jauge « notes » d'un
ado plausible tourne autour de 38, et ne touche jamais 100.

**Si on retouche un coefficient, on relance `outils/equilibrage.js` et on
recopie les chiffres mesurés, jamais ceux d'avant.**

## Tester

```
python tests/tout.py                       # les 9 suites, en série, ~3 min
python tests/tout.py <projet> <captures>
```

| Suite | Ce qu'elle garde |
|---|---|
| `parcours.py` | parcours complet des deux jeux, **les deux variantes**, clair et sombre |
| `variantes.py` | tirage aléatoire, parité des variantes, mot STOP et 5 réflexes intacts |
| `journee.py` | notation (900+ rare, 1000 impossible), légende, bannières |
| `animateur.py` | appui long, pause **réelle** du chrono, réglages, effacement |
| `sons.py` | Web Audio et vibrations instrumentés, coupure du son |
| `affichage.py` | 1024×768 et 768×1024 : débordement et cibles 44 px |
| `polices.py` | polices embarquées appliquées, **zéro appel externe** |
| `hors_ligne.py` | le jeu tourne **serveur éteint** |
| `serveur_fuite.py` | `serveur.py` ne sert que les fichiers du jeu |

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
   alentours de 596 sur 1000, et la jauge « notes » tourne autour de 38. C'est volontairement
   exigeant. Si l'organisatrice veut des bilans plus encourageants, c'est le
   coefficient de `notes` qu'il faut relever — en remesurant.
3. **Mode équipe / grand écran** : agréger le classement de plusieurs tablettes.
   Petit serveur local sur le réseau du stand, ou export/import QR. Pour
   l'instant chaque tablette a son propre classement. **Non traité.**
4. **Écran animateur, suite** : statistiques anonymes du stand (nombre de
   parties, score moyen). Le panneau existe, les statistiques non. **Non traité.**
5. **Empêcher la sortie accidentelle du navigateur** : le plein écran est en
   place, mais rien n'empêche un balayage système. Un vrai mode kiosque passe
   par les réglages Android (épinglage d'écran), pas par le code.
6. **Accessibilité** : les mots cliquables du détective sont des `<span>`. Il
   faudrait les rendre focusables au clavier si besoin. **Non traité.**
7. Un seul jeu de variantes par dossier a été écrit (2 au total). Une 3e
   rendrait la collision entre équipes voisines encore plus rare.
