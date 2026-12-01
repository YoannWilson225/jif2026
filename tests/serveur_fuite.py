"""Le serveur d'installation ne doit servir QUE les fichiers du jeu.

Un jour d'événement, le wifi du stand n'est pas un réseau de confiance et
serveur.py écoute sur 0.0.0.0. Ce test essaie vraiment de récupérer ce qui ne
doit pas sortir : l'historique git, les tests, les outils, un fichier hors du
dossier. Usage : python tests/serveur_fuite.py <dossier_projet>
"""
import os
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

RACINE = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
PORT = 8733
BASE = f"http://127.0.0.1:{PORT}"

# Doivent répondre 200 : le jeu doit rester installable.
ATTENDUS = [
    "/", "/index.html", "/manifest.json", "/sw.js",
    "/css/style.css", "/css/fonts.css",
    "/js/app.js", "/js/pwa.js", "/js/store.js",
    "/fonts/nunito-latin.woff2", "/icons/icone-192.png",
]

# Ne doivent JAMAIS répondre 200.
INTERDITS = [
    "/.git/config",
    "/.git/HEAD",
    "/.gitattributes",
    "/tests/parcours.py",
    "/tests/serveur_fuite.py",
    "/outils/polices.py",
    "/outils/LISEZMOI.md",
    "/serveur.py",
    "/CLAUDE.md",
    "/README.md",
    "/fonts/LICENCE.txt",
    "/../serveur.py",
    "/..%2fserveur.py",
    "/%2e%2e/%2e%2e/windows/win.ini",
    "/js/",
    "/fonts/",
    "/.git/",
]


def code(chemin):
    try:
        with urllib.request.urlopen(BASE + chemin, timeout=5) as r:
            return r.status, len(r.read())
    except urllib.error.HTTPError as e:
        return e.code, 0
    except Exception as e:
        return f"erreur:{type(e).__name__}", 0


def main():
    srv = subprocess.Popen([sys.executable, str(RACINE / "serveur.py"), str(PORT)],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(60):
        try:
            socket.create_connection(("127.0.0.1", PORT), 0.2).close()
            break
        except OSError:
            time.sleep(0.1)
    ok = True
    try:
        print("--- doivent etre servis ---")
        for c in ATTENDUS:
            st, taille = code(c)
            bon = st == 200 and taille > 0
            ok = ok and bon
            print(f"  [{'OK ' if bon else 'KO '}] {c:34s} -> {st} ({taille} o)")

        print("\n--- ne doivent JAMAIS sortir ---")
        for c in INTERDITS:
            st, taille = code(c)
            # Exiger un vrai 404 : une erreur de transport voudrait dire que le
            # serveur plante au lieu de refuser, et masquerait le defaut.
            bon = st in (403, 404)
            ok = ok and bon
            print(f"  [{'OK ' if bon else 'FUITE'}] {c:34s} -> {st}" + (f" ({taille} o)" if st == 200 else ""))

        print("\n--- methodes d'ecriture refusees ---")
        for m in ("POST", "PUT", "DELETE"):
            req = urllib.request.Request(BASE + "/index.html", data=b"x", method=m)
            try:
                with urllib.request.urlopen(req, timeout=5) as r:
                    st = r.status
            except urllib.error.HTTPError as e:
                st = e.code
            except Exception as e:
                st = f"erreur:{type(e).__name__}"
            bon = st in (400, 403, 404, 405, 501)
            ok = ok and bon
            print(f"  [{'OK ' if bon else 'KO '}] {m:6s} -> {st}")
    finally:
        srv.terminate()
        try:
            srv.wait(timeout=10)
        except Exception:
            srv.kill()

    print("\nRESULTAT :", "TOUT PASSE" if ok else "ECHEC")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
