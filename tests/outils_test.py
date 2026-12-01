"""Petits utilitaires partages par les tests qui ont besoin de serveur.py.

Ils existent pour une raison precise : la premiere version des tests utilisait
un port fixe. Enchaines, ils echouaient de temps en temps, de facon mouvante,
parce que le port precedent etait encore en TIME_WAIT. Un rouge qui se deplace
d'une execution a l'autre fait perdre bien plus de temps qu'il n'en fait gagner,
et surtout il apprend a ne plus croire les tests.

Ici : un port libre a chaque fois, et un demarrage qui echoue bruyamment
plutot que de laisser le test se planter plus loin sur une erreur illisible.
"""
import os
import socket
import subprocess
import sys
import time
from pathlib import Path


def port_libre():
    """Un port que le systeme vient de nous attribuer, donc libre maintenant."""
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


def demarrer_serveur(racine, port=None, attente=15.0):
    """Lance serveur.py et attend qu'il reponde. Renvoie (processus, port).
    Leve une exception claire si le serveur n'ecoute pas : sans ca, l'echec
    se manifesterait plus loin sous forme de « connection refused »."""
    racine = Path(racine).resolve()
    port = port or port_libre()
    proc = subprocess.Popen(
        [sys.executable, str(racine / "serveur.py"), str(port)],
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    fin = time.time() + attente
    while time.time() < fin:
        if proc.poll() is not None:
            sortie = ""
            try:
                sortie = proc.stdout.read() or ""
            except Exception:
                pass
            raise RuntimeError(
                f"serveur.py s'est arrete tout de suite (code {proc.returncode}).\n{sortie}")
        try:
            socket.create_connection(("127.0.0.1", port), 0.2).close()
            return proc, port
        except OSError:
            time.sleep(0.1)
    arreter_serveur(proc)
    raise RuntimeError(f"serveur.py n'ecoute toujours pas sur le port {port} apres {attente} s")


def arreter_serveur(proc, attente=10.0):
    """Arrete le serveur et attend vraiment qu'il soit mort, pour ne pas laisser
    un processus tenir le port pendant le test suivant."""
    if proc is None or proc.poll() is not None:
        return
    proc.terminate()
    try:
        proc.wait(timeout=attente)
    except Exception:
        proc.kill()
        try:
            proc.wait(timeout=attente)
        except Exception:
            pass


def chrome():
    """Le Chrome du poste, ou None pour laisser Playwright utiliser le sien."""
    for c in [os.environ.get("JF_CHROME"),
              r"C:\Program Files\Google\Chrome\Application\chrome.exe",
              r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
              os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
              "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium",
              "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]:
        if c and os.path.isfile(c):
            return c
    return None


def options_lancement(extra=None):
    """Options de lancement Playwright, avec le Chrome du poste s'il existe."""
    opts = {"args": ["--no-sandbox"] + list(extra or [])}
    c = chrome()
    if c:
        opts["executable_path"] = c
    return opts
