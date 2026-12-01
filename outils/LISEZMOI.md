# Outils de régénération

Ces deux scripts ne tournent **pas** pendant le jeu. Ils servent une fois, quand
on veut refabriquer des fichiers produits. Ils ont besoin d'internet (polices) ou
de Chrome (icônes) ; le jeu, lui, n'a jamais besoin ni de l'un ni de l'autre.

## `polices.py` — retélécharger les woff2

```
python outils/polices.py <fichier-css-google> fonts css/fonts.css
```

Le premier argument est le CSS renvoyé par l'API Google Fonts, à récupérer avec
un navigateur moderne dans l'en-tête `User-Agent` (sinon Google sert du woff1) :

```
curl -A "Mozilla/5.0 ... Chrome/120.0.0.0 ..." \
  "https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&family=Nunito:wght@400;700;800&display=swap" \
  -o gf.css
```

Le script ne garde que les sous-ensembles `latin` et `latin-ext`. Google sert
**un seul fichier variable par famille et par sous-ensemble**, réutilisé pour
toutes les graisses demandées : le script déduplique et déclare les `@font-face`
en plages de graisses (`font-weight: 400 800`).

Après régénération : relancer `python tests/polices.py "$PWD"`, qui vérifie que
les graisses rendent bien différemment et qu'aucune requête externe ne part.

## `icones.py` — refabriquer les PNG depuis les SVG

```
python outils/icones.py <dossier-du-projet>
```

Lit `icons/icone.svg` et `icons/icone-maskable.svg`, les injecte **en ligne**
dans une page Chrome (une `<img src="file://">` serait bloquée) et capture
`icone-192.png`, `icone-512.png`, `apple-touch-icon.png` et
`icone-maskable-512.png`.

Pour changer l'icône, modifier les SVG puis relancer ce script.
