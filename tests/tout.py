"""Lance toute la suite de tests, l'une apres l'autre.

    python tests/tout.py                 depuis la racine du projet
    python tests/tout.py <projet> <captures>

Les suites sont lancees en serie, jamais en parallele : deux navigateurs qui
tournent en meme temps se disputent la machine et produisent des rouges de
contention, qui coutent plus cher que le temps gagne.

Code de retour 0 si tout passe, 1 sinon.
"""
import subprocess
import sys
import time
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

ICI = Path(__file__).resolve().parent
RACINE = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ICI.parent
CAPTURES = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else RACINE / "captures"

# (fichier, description, a besoin d'un dossier de captures)
SUITES = [
    ("parcours.py",      "parcours complet des deux jeux, les deux variantes", True),
    ("variantes.py",     "variantes des Cyber Detectives, mot STOP, reflexes", False),
    ("journee.py",       "notation de Ma Journee 24h, legende, bannieres", False),
    ("animateur.py",     "panneau animateur : appui long, pause, reglages", False),
    ("sons.py",          "sons Web Audio, vibrations, coupure du son", False),
    ("effets.py",        "bandeaux, confettis, echantillons, http ET file://", True),
    ("affichage.py",     "1024x768 et 768x1024 : debordement et cibles 44 px", True),
    ("polices.py",       "polices embarquees, zero appel externe", False),
    ("affiches.py",      "QR, affiches A4, telephone 360x740 et tablette", True),
    ("hors_ligne.py",    "le jeu tourne serveur eteint", False),
    ("serveur_fuite.py", "le serveur ne sert que les fichiers du jeu", False),
]


def main():
    CAPTURES.mkdir(parents=True, exist_ok=True)
    resultats = []
    total = time.time()
    for fichier, description, veut_captures in SUITES:
        cmd = [sys.executable, str(ICI / fichier), str(RACINE)]
        if veut_captures:
            cmd.append(str(CAPTURES / Path(fichier).stem))
        print(f"\n{'=' * 72}\n>>> {fichier} — {description}\n{'=' * 72}")
        t = time.time()
        code = subprocess.run(cmd).returncode
        resultats.append((fichier, code, time.time() - t))

    print(f"\n{'=' * 72}\nRESUME\n{'=' * 72}")
    for fichier, code, duree in resultats:
        print(f"  {'VERT ' if code == 0 else 'ROUGE'}  {fichier:20s} {duree:6.1f} s")
    rouges = [f for f, c, _ in resultats if c != 0]
    print(f"\n  {len(resultats) - len(rouges)} / {len(resultats)} suites vertes "
          f"en {time.time() - total:.0f} s")
    if rouges:
        print("  a reprendre : " + ", ".join(rouges))
    print(f"  captures : {CAPTURES}")
    return 1 if rouges else 0


if __name__ == "__main__":
    sys.exit(main())
