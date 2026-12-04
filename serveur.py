"""Petit serveur local pour installer le jeu sur les tablettes.

Pourquoi il existe : un navigateur n'accepte d'installer une PWA (et d'activer
un service worker) que si la page est servie en http(s), jamais en file://.
L'ouverture par double-clic sur index.html continue de marcher — c'est juste
l'installation en icône plein écran qui demande de passer par ici.

Sur le stand :
  1. Lancer sur le portable, branché au même wifi / partage de connexion
     que les tablettes :   python serveur.py
  2. Le script affiche une adresse du type http://192.168.1.12:8000
  3. Ouvrir cette adresse dans Chrome sur la tablette, puis
     menu ⋮ > « Installer l'application » (ou « Ajouter à l'écran d'accueil »).
  4. Une fois installé, le jeu tourne hors ligne : le portable peut être éteint.

Ce serveur écoute sur tout le réseau local, qui n'est pas forcément un réseau
de confiance un jour d'événement. Il ne sert donc QUE les fichiers du jeu,
nommés un par un (la liste du service worker, plus sw.js et le manifeste).
Tout le reste — .git et son historique, tests/, outils/, n'importe quel
fichier du disque — répond 404, et les listings de dossiers sont coupés.
Rien n'est jamais lu depuis les tablettes : le serveur n'accepte que GET/HEAD.
"""
import http.server
import os
import re
import socket
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
RACINE = os.path.dirname(os.path.abspath(__file__))


def liste_blanche():
    """Les fichiers servis = ceux que le service worker met en cache, plus
    sw.js lui-même (il ne figure pas dans sa propre liste) et le manifeste."""
    permis = {"index.html", "sw.js", "manifest.json"}
    try:
        with open(os.path.join(RACINE, "sw.js"), encoding="utf-8") as f:
            src = f.read()
        bloc = re.search(r"var FICHIERS\s*=\s*\[(.*?)\]", src, re.S)
        if bloc:
            for chemin in re.findall(r"'\./([^']*)'", bloc.group(1)):
                if chemin:
                    permis.add(chemin)
    except OSError as e:
        print(f"Attention : sw.js illisible ({e}), liste blanche minimale.", file=sys.stderr)
    return permis


PERMIS = liste_blanche()


class Gestionnaire(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=RACINE, **kw)

    def _autorise(self):
        """Vrai si le chemin demandé est un fichier du jeu, et rien d'autre."""
        chemin = self.path.split("?", 1)[0].split("#", 1)[0]
        chemin = chemin.lstrip("/")
        try:
            from urllib.parse import unquote
            chemin = unquote(chemin)
        except Exception:
            return False
        if chemin in ("", "/"):
            chemin = "index.html"
        # Pas de remontée, pas de fichier caché, pas de séparateur Windows.
        if "\\" in chemin or ".." in chemin.split("/"):
            return False
        if any(seg.startswith(".") for seg in chemin.split("/")):
            return False
        if chemin not in PERMIS:
            return False
        # Le fichier doit exister et rester sous la racine, lien symbolique compris.
        reel = os.path.realpath(os.path.join(RACINE, chemin))
        if not reel.startswith(os.path.realpath(RACINE) + os.sep):
            return False
        return os.path.isfile(reel)

    def _refuser(self):
        self.send_error(404, "Fichier non servi")

    def do_GET(self):
        if not self._autorise():
            return self._refuser()
        if self.path.split("?", 1)[0] in ("/", ""):
            self.path = "/index.html"
        return super().do_GET()

    def do_HEAD(self):
        if not self._autorise():
            return self._refuser()
        if self.path.split("?", 1)[0] in ("/", ""):
            self.path = "/index.html"
        return super().do_HEAD()

    def list_directory(self, path):
        # Aucun listing de dossier, jamais.
        self._refuser()
        return None

    def end_headers(self):
        # Pas de cache HTTP : c'est le service worker qui gère le hors ligne.
        # Sans ça, une correction de dernière minute ne redescend pas sur la tablette.
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def log_message(self, fmt, *args):
        # Ne surtout rien supposer du type des arguments : send_error passe un
        # code entier, et une exception ici fermerait la connexion sans reponse
        # (un refus se transformerait en plantage silencieux).
        try:
            super().log_message(fmt, *args)
        except Exception:
            pass


Gestionnaire.extensions_map.update({
    ".js": "text/javascript",
    ".json": "application/manifest+json",
    ".woff2": "font/woff2",
    ".svg": "image/svg+xml",
})


def adresses():
    """Adresses IPv4 du poste, pour que l'animateur sache quoi taper sur la tablette."""
    trouvees = []
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))          # aucune donnée envoyée : juste le routage
        trouvees.append(s.getsockname()[0])
        s.close()
    except OSError:
        pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip = info[4][0]
            if not ip.startswith("127.") and ip not in trouvees:
                trouvees.append(ip)
    except OSError:
        pass
    return trouvees


class Serveur(http.server.ThreadingHTTPServer):
    """Un fil par connexion, et une file d'attente large.

    Pourquoi : à l'installation, le service worker demande les 26 fichiers du
    jeu EN PARALLÈLE (le Promise.all de sw.js). Un serveur mono-thread avec la
    file d'attente par défaut (5) refuse le surplus — et sw.js avale chaque
    échec par un simple console.warn. L'installation « réussit » donc avec un
    cache troué, voire vide, sans le moindre signe à l'écran.

    Mesuré le 4 décembre, 4 installations de suite : 2 ne mettaient RIEN en
    cache (0 fichier sur 26). Une tablette installée comme ça joue tant que le
    portable est allumé, et meurt dès qu'on l'éteint — exactement ce que le
    hors-ligne est censé empêcher.
    """
    daemon_threads = True          # pas de fil qui retient l'arrêt du serveur
    allow_reuse_address = True     # redémarrage immédiat sans attendre TIME_WAIT
    request_queue_size = 128       # 5 par défaut : trop peu pour 26 requêtes


if __name__ == "__main__":
    with Serveur(("0.0.0.0", PORT), Gestionnaire) as srv:
        print(f"Dossier servi : {RACINE}")
        print(f"Fichiers servis : {len(PERMIS)} (le reste répond 404)")
        print(f"  Sur ce poste    : http://localhost:{PORT}/")
        for ip in adresses():
            print(f"  Sur la tablette : http://{ip}:{PORT}/")
        print("\nCtrl+C pour arrêter.")
        try:
            srv.serve_forever()
        except KeyboardInterrupt:
            print("\nServeur arrêté.")
