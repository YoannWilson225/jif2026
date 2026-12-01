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

Aucune donnée ne quitte le réseau local ; le serveur ne fait que lire des
fichiers du dossier et ne reçoit rien des tablettes.
"""
import http.server
import os
import socket
import socketserver
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
RACINE = os.path.dirname(os.path.abspath(__file__))


class Gestionnaire(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=RACINE, **kw)

    def end_headers(self):
        # Pas de cache HTTP : c'est le service worker qui gère le hors ligne.
        # Sans ça, une correction de dernière minute ne redescend pas sur la tablette.
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        if "GET" in (args[0] if args else ""):
            super().log_message(fmt, *args)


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


if __name__ == "__main__":
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("0.0.0.0", PORT), Gestionnaire) as srv:
        print(f"Dossier servi : {RACINE}")
        print(f"  Sur ce poste    : http://localhost:{PORT}/")
        for ip in adresses():
            print(f"  Sur la tablette : http://{ip}:{PORT}/")
        print("\nCtrl+C pour arrêter.")
        try:
            srv.serve_forever()
        except KeyboardInterrupt:
            print("\nServeur arrêté.")
