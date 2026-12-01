# Notes de passation pour Claude Code

Ce dépôt contient un prototype jouable. Il a été construit en une session : tout fonctionne de bout en bout, mais il reste des choses à peaufiner avant l'événement des 5-6 décembre 2026.

## Contraintes à respecter
- **Hors ligne obligatoire** : les tablettes n'auront peut-être pas de wifi. Il ne faut ni dépendance CDN pour la logique, ni `fetch`.
- **Ouverture par `file://`** : c'est pour ça qu'on utilise des scripts classiques et le namespace global `window.JF`, sans modules ES (bloqués par CORS en `file://`). Si tu passes à Vite ou un autre bundler, il faut que le build produise un dossier qui s'ouvre toujours par double-clic, ou bien une PWA.
- **Aucune donnée perso collectée** : c'est cohérent avec le thème du jeu 2. On garde un pseudo seulement, jamais de nom, d'âge ou de téléphone.
- **Public 13-17 ans** : le ton doit rester sans morale ni contenu choquant. Le message « Jessica » (sextorsion) reste volontairement soft.
- Le contenu est séparé du moteur : le texte va dans `js/data-*.js`, la logique dans `journee.js` et `detective.js`.

## Modes (validés par l'organisatrice le 1er déc.)
- **Ma Journée 24h = solo** : pseudo, puis « Joueur suivant » ramène à l'accueil et efface le pseudo.
- **Cyber Détectives = équipe** : un nom d'équipe, 4 dossiers de 4 min (`dureeDossier`), enveloppe finale de 2 min (`dureeFinal`). Les tablettes sont confirmées.
- Référence contenu : le document JIF 2026 (4 dossiers et 5 réflexes cyber repris tels quels). Son jeu « Mes écrans et moi » (5 situations, 3 cartes, 4 compteurs, fil de vidéos) n'est PAS repris dans Ma Journée 24h. C'est à intégrer si l'organisatrice le demande.

## Conventions
- Chaque jeu expose `start(root)` et `stop()`. `app.js` appelle `stop()` à chaque changement de route, et ce `stop()` doit couper tous les timers.
- Les clics passent par délégation via `data-act`. Toute valeur affichée passe par `JF.esc()`.
- Le style est tablette d'abord : cibles tactiles de 44 px minimum, thème clair/sombre via `light-dark()`.

## Reste à faire (par priorité)
1. **Valider le contenu avec l'organisatrice** : messages, profil, conseils. Les numéros et noms sont fictifs, à garder fictifs.
2. **Plein écran / mode kiosque** : PWA avec `manifest.json` et service worker pour l'installation sur tablette et le cache hors ligne. Il faut empêcher la sortie accidentelle du navigateur.
3. **Sons et retour haptique** (`navigator.vibrate`) pour les bonnes et mauvaises réponses et les notifications.
4. **Mode équipe / grand écran** : agréger le classement de plusieurs tablettes. Ça pourrait passer par un petit serveur local sur le réseau du stand, ou par un export/import QR. Pour l'instant chaque tablette a son propre classement.
5. **Jeu 1** : équilibrer le scoring (aujourd'hui 16 bonnes réponses donnent facilement 100 en « notes »), ajouter une légende sous la barre 24 h, et des notifications qui imitent mieux de vraies applis.
6. **Cyber Détectives** : ajouter un bouton animateur « pause chrono », et prévoir plusieurs variantes par dossier pour que les deux sous-espaces ne se copient pas.
7. **Écran animateur** : paramètres (durées, nombre de messages), reset, statistiques anonymes du stand.
8. Accessibilité : les mots cliquables du détective sont des `<span>`. Il faudrait les rendre focusables au clavier si besoin.

## Tester
`python3 tests/parcours.py <dossier_du_projet> <dossier_captures>` lance un parcours complet avec Playwright et prend des captures en 1024×768 et en mobile, clair et sombre. Le chemin de Chrome est en dur dans le script.
