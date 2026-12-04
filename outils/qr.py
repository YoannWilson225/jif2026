"""Genere les QR codes et les affiches A4 imprimables, une par jeu.

    python outils/qr.py <url-du-site> [dossier-de-sortie]

Exemple :

    python outils/qr.py https://yoannwilson225.github.io/jif2026/

Produit, dans le dossier de sortie (par defaut la racine du depot) :

    qr-ecrans.png        QR vers <url>#ecrans
    qr-detective.png     QR vers <url>#detective
    qr.png               copie du QR de « Mes ecrans et moi », le jeu solo
                         (c'est celui qu'on scanne depuis un telephone)
    qr-affiche.html      les deux affiches A4, une par page, pretes a imprimer

L'affiche n'appelle AUCUNE ressource externe : le QR y est integre en base64 et
les polices sont celles du jeu, prises dans fonts/. On peut donc l'imprimer
depuis un portable hors ligne.

Cet outil a besoin de « segno » (pur Python) :

    python -m pip install segno

Il ne tourne qu'au moment de preparer l'evenement. Le jeu lui-meme n'en depend
pas : les PNG et l'affiche sont des fichiers, et ils sont commites.
"""
import base64
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

try:
    import segno
except ImportError:
    print("Il manque « segno ». Installez-le :\n\n    python -m pip install segno\n",
          file=sys.stderr)
    raise SystemExit(2)

RACINE = Path(__file__).resolve().parent.parent

JEUX = [
    {
        "cle": "ecrans",
        "hash": "#ecrans",
        "titre": "Mes écrans et moi",
        "sous": "Qui pilote ma vie ?",
        "couleur": "#5b6ee1",
        "pour": "Sur ton téléphone, en solo",
    },
    {
        "cle": "detective",
        "hash": "#detective",
        "titre": "Cyber Détectives",
        "sous": "4 dossiers, 4 lettres, 1 mot secret",
        "couleur": "#008fb0",
        "pour": "En équipe, sur la tablette",
    },
]


def fabriquer_qr(url, chemin, couleur):
    """QR en correction d'erreur Q : il reste lisible meme un peu abime ou
    masque par un doigt, ce qui arrive sur un stand."""
    q = segno.make(url, error="q")
    q.save(str(chemin), scale=12, border=3, dark=couleur, light="#ffffff")
    return q


def b64(chemin):
    return base64.b64encode(chemin.read_bytes()).decode("ascii")


def affiche(jeux, url_base):
    """Une page A4 par jeu. Tout est en ligne : aucun appel reseau."""
    pages = []
    for j in jeux:
        pages.append(f"""
  <section class="page" style="--teinte:{j['couleur']}">
    <header>
      <p class="evt">Journée Ivoirienne de la Famille · 5 décembre 2026</p>
      <h1>{j['titre']}</h1>
      <p class="sous">{j['sous']}</p>
    </header>
    <p class="scanne">Scanne pour jouer</p>
    <img class="qr" src="data:image/png;base64,{j['qr64']}"
         alt="QR code vers le jeu {j['titre']}">
    <p class="url">{j['url_affichee']}</p>
    <footer>
      <p class="pour">{j['pour']}</p>
      <p class="note">Aucun compte, aucune inscription. On te demande seulement
        un pseudo ou un nom d'équipe — jamais ton vrai nom.</p>
    </footer>
  </section>""")

    return f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>Affiches à imprimer — Défis numériques</title>
<style>
  @font-face {{ font-family:"Baloo 2"; src:url("fonts/baloo2-latin.woff2") format("woff2");
               font-weight:400 800; font-display:swap }}
  @font-face {{ font-family:"Nunito"; src:url("fonts/nunito-latin.woff2") format("woff2");
               font-weight:200 1000; font-display:swap }}
  @page {{ size:A4; margin:0 }}
  * {{ box-sizing:border-box }}
  html,body {{ margin:0; padding:0; background:#f1ece6 }}
  body {{ font-family:Nunito,system-ui,sans-serif; color:#241a14 }}
  .page {{
    width:210mm; height:297mm; margin:0 auto 8mm; background:#fff;
    padding:18mm 16mm; display:flex; flex-direction:column;
    align-items:center; text-align:center; page-break-after:always;
    border-top:14mm solid var(--teinte);
  }}
  header {{ margin-bottom:6mm }}
  .evt {{ margin:0 0 4mm; font-size:11pt; font-weight:800; letter-spacing:.04em;
          text-transform:uppercase; color:#6f6259 }}
  h1 {{ font-family:"Baloo 2",Nunito,sans-serif; font-size:40pt; line-height:1.05;
        margin:0 0 3mm; color:var(--teinte) }}
  .sous {{ margin:0; font-size:16pt; color:#6f6259 }}
  .scanne {{ font-family:"Baloo 2",Nunito,sans-serif; font-size:28pt; font-weight:800;
             margin:4mm 0 5mm }}
  .qr {{ width:105mm; height:105mm; display:block }}
  .url {{ font-family:"Baloo 2",Nunito,sans-serif; font-size:17pt; font-weight:800;
          margin:6mm 0 0; word-break:break-all; color:#241a14 }}
  footer {{ margin-top:auto; width:100% }}
  .pour {{ font-size:15pt; font-weight:800; margin:0 0 3mm; color:var(--teinte) }}
  .note {{ font-size:11pt; color:#6f6259; margin:0; max-width:150mm;
           margin-inline:auto; line-height:1.45 }}
  @media screen {{ body {{ padding:8mm 0 }} .page {{ box-shadow:0 4px 18px rgba(0,0,0,.18) }} }}
  @media print {{ body {{ background:#fff }} .page {{ margin:0; box-shadow:none }} }}
</style>
</head>
<body>
<!-- Imprimer en A4, sans marges ajoutees par le navigateur, une page par jeu.
     Base du site : {url_base} -->
{"".join(pages)}
</body>
</html>
"""


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        raise SystemExit(2)
    url_base = sys.argv[1].rstrip("/") + "/"
    sortie = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else RACINE
    sortie.mkdir(parents=True, exist_ok=True)

    for j in JEUX:
        url = url_base + j["hash"]
        chemin = sortie / f"qr-{j['cle']}.png"
        q = fabriquer_qr(url, chemin, j["couleur"])
        j["qr64"] = b64(chemin)
        # Sur l'affiche on montre l'adresse sans le https://, plus courte a lire
        j["url_affichee"] = url.replace("https://", "")
        print(f"  {chemin.name:22s} version {q.version}  ->  {url}")

    # qr.png = le jeu solo, celui qu'on scanne depuis un telephone
    solo = sortie / "qr-ecrans.png"
    (sortie / "qr.png").write_bytes(solo.read_bytes())
    print(f"  {'qr.png':22s} copie de qr-ecrans.png")

    html = sortie / "qr-affiche.html"
    html.write_text(affiche(JEUX, url_base), encoding="utf-8")
    print(f"  {html.name:22s} 2 pages A4")


if __name__ == "__main__":
    main()
