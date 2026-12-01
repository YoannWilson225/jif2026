"""Retelecharge les woff2 de Google Fonts et regenere css/fonts.css.
Usage : python outils/polices.py <css-google> <dossier-fonts> <css-sortie>
Voir outils/LISEZMOI.md. Seul script du depot qui a besoin d'internet."""
import re, sys, urllib.request, pathlib, hashlib
css = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
dest = pathlib.Path(sys.argv[2]); dest.mkdir(parents=True, exist_ok=True)
GARDE = ("latin", "latin-ext")
# Plages d'axe de graisse declarees par les familles (verifiees ensuite dans Chrome).
FAM = {"Baloo 2": ("baloo2", "400 800"), "Nunito": ("nunito", "200 1000")}

morceaux = re.split(r"/\*\s*([a-z-]+)\s*\*/", css)
vu = {}
for i in range(1, len(morceaux), 2):
    sub, bloc = morceaux[i], morceaux[i + 1]
    if sub not in GARDE:
        continue
    fam = re.search(r"font-family:\s*'([^']+)'", bloc).group(1)
    url = re.search(r"url\((https://[^)]+\.woff2)\)", bloc).group(1)
    ur = re.search(r"unicode-range:\s*([^;}]+)", bloc)
    vu.setdefault((fam, sub), dict(url=url, ur=ur.group(1).strip() if ur else None))

ua = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"}
lignes = ["/* Polices embarquees : Baloo 2 et Nunito, SIL Open Font License 1.1 (voir fonts/LICENCE.txt).",
          "   Un seul fichier variable par famille et par sous-ensemble (latin, latin-ext),",
          "   declare en plage de graisses. Aucun appel reseau : tout est dans fonts/. */", ""]
# Ordre stable : famille puis latin avant latin-ext
for fam, (slug, plage) in FAM.items():
    for sub in GARDE:
        f = vu[(fam, sub)]
        nom = f"{slug}-{sub}.woff2"
        data = urllib.request.urlopen(urllib.request.Request(f["url"], headers=ua), timeout=60).read()
        assert data[:4] == b"wOF2", f"{nom} : en-tete {data[:4]!r}, ce n'est pas un woff2"
        (dest / nom).write_bytes(data)
        print(f"{nom:26s} {len(data):7d} o  sha256 {hashlib.sha256(data).hexdigest()[:16]}  {fam} [{plage}]")
        lignes += ["@font-face{", f"  font-family:'{fam}';", "  font-style:normal;",
                   f"  font-weight:{plage};", "  font-display:swap;",
                   f"  src:url('../fonts/{nom}') format('woff2');"]
        if f["ur"]:
            lignes.append(f"  unicode-range:{f['ur']};")
        lignes.append("}")
pathlib.Path(sys.argv[3]).write_text("\n".join(lignes) + "\n", encoding="utf-8")
print("\n-> " + sys.argv[3])
