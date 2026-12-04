"""Arrivee par le QR code : le site en ligne, et les ecrans aux tailles reelles
des appareils du stand.

    python tests/affiches.py <dossier_projet> [dossier_captures]

Ce que ce test verifie :

1. Le site publie repond en HTTPS, sert bien tous ses fichiers, et les deux
   jeux demarrent depuis les adresses des deux QR codes (#ecrans et #detective).
2. Sur un telephone de 360x740 et une tablette de 768x1024, en portrait ET en
   paysage, les ecrans des deux jeux ne debordent pas en largeur et toutes les
   cibles tactiles font au moins 44 px.
3. L'affiche A4 n'appelle aucune ressource externe.

Les passages a toucher dans le SMS du dossier 1 (.mot-p) sont exclus de la
regle des 44 px, comme les mots cliquables de l'ancien moteur (.mot) le sont
deja dans affichage.py : ce sont des morceaux de phrase dans un texte, pas des
boutons. Ils sont rendus confortables par une interligne double.

La variable JF_URL permet de viser un autre site que celui par defaut. Si le
reseau est coupe, la partie « en ligne » est annoncee sautee, et les controles
d'affichage tournent quand meme : ils lisent les fichiers locaux.
"""
import os
import sys
import asyncio
import urllib.request
from pathlib import Path

from playwright.async_api import async_playwright

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

RACINE = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
CAPTURES = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else None
if CAPTURES:
    CAPTURES.mkdir(parents=True, exist_ok=True)

URL_LOCALE = (RACINE / "index.html").as_uri()
URL_SITE = os.environ.get("JF_URL", "https://yoannwilson225.github.io/jif2026/")

# Telephone et tablette, dans les deux sens.
VUES = [("telephone portrait", 360, 740), ("telephone paysage", 740, 360),
        ("tablette portrait", 768, 1024), ("tablette paysage", 1024, 768)]

TOLERANCE = 0.5          # Chrome rend 44 px comme 43.99999

etat = {"ok": True}


def ctrl(nom, cond, detail=""):
    etat["ok"] = etat["ok"] and bool(cond)
    print(f"  [{'OK ' if cond else 'KO '}] {nom}" + (f" — {detail}" if detail else ""))


def chrome():
    for c in [os.environ.get("JF_CHROME"),
              r"C:\Program Files\Google\Chrome\Application\chrome.exe",
              r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
              os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
              "/usr/bin/google-chrome", "/usr/bin/chromium"]:
        if c and os.path.isfile(c):
            return c
    return None


CIBLES = """() => {
  const sel = 'button, a.btn, a.lien, input, [data-act], [data-an], [data-jeu]';
  const out = [];
  for (const e of document.querySelectorAll(sel)) {
    const r = e.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (getComputedStyle(e).visibility === 'hidden') continue;
    if (e.closest('[hidden]')) continue;
    // morceaux de phrase dans un texte, pas des boutons (voir affichage.py)
    if (e.classList.contains('mot') || e.classList.contains('mot-p')) continue;
    out.push({
      quoi: e.tagName + '.' + (e.className || '').toString().split(' ').filter(Boolean).slice(0, 2).join('.'),
      texte: (e.textContent || e.value || '').trim().slice(0, 30),
      w: Math.round(r.width * 100) / 100,
      h: Math.round(r.height * 100) / 100
    });
  }
  return out;
}"""

DEBORDE = """() => ({
  doc: document.documentElement.scrollWidth,
  vue: window.innerWidth,
  coupables: [...document.querySelectorAll('body *')]
    .filter(e => e.getBoundingClientRect().right > window.innerWidth + 1)
    .slice(0, 4)
    .map(e => e.tagName + '.' + (e.className || '').toString().split(' ').filter(Boolean)[0])
})"""


async def mesurer(pg, vue, ecran):
    d = await pg.evaluate(DEBORDE)
    ctrl(f"{vue} · {ecran} : pas de debordement horizontal",
         d["doc"] <= d["vue"] + 1, f"{d['doc']} px pour {d['vue']} px" +
         (f" — {d['coupables']}" if d["coupables"] else ""))
    cibles = await pg.evaluate(CIBLES)
    petites = [c for c in cibles if c["w"] < 44 - TOLERANCE or c["h"] < 44 - TOLERANCE]
    ctrl(f"{vue} · {ecran} : {len(cibles)} cibles tactiles >= 44 px",
         not petites, "; ".join(f"{c['quoi']} « {c['texte']} » {c['w']}x{c['h']}" for c in petites[:3]))
    if CAPTURES:
        await pg.screenshot(path=str(CAPTURES / f"{vue.replace(' ', '-')}-{ecran}.png"), full_page=True)


async def parcourir(pg, vue):
    """Les ecrans ou un jeune passe vraiment, dans les deux jeux."""
    # ---- accueil ----
    await pg.goto(URL_LOCALE + "#accueil"); await pg.wait_for_timeout(250)
    await mesurer(pg, vue, "01-accueil")

    # ---- Mes ecrans et moi ----
    await pg.click(".c-ecrans"); await pg.wait_for_timeout(300)
    await mesurer(pg, vue, "02-ecrans-mode")
    await pg.click("[data-act=mode][data-equipe='0']"); await pg.wait_for_timeout(200)
    await mesurer(pg, vue, "03-ecrans-nom")
    await pg.fill("#ie", "NinjaDu225"); await pg.click("#fe button[type=submit]")
    await pg.wait_for_timeout(250)
    await mesurer(pg, vue, "04-ecrans-consignes")
    await pg.click("[data-act=go]"); await pg.wait_for_timeout(200)
    await mesurer(pg, vue, "05-ecrans-situation")
    await pg.click("[data-act=rep][data-i='0']"); await pg.wait_for_timeout(250)
    await mesurer(pg, vue, "06-ecrans-effets")
    for _ in range(5):
        if await pg.locator("[data-act=suite]").count():
            await pg.click("[data-act=suite]"); await pg.wait_for_timeout(180)
        if await pg.locator("[data-act=rep]").count():
            await pg.click("[data-act=rep][data-i='1']"); await pg.wait_for_timeout(180)
    if await pg.locator("[data-act=suite]").count():
        await pg.click("[data-act=suite]"); await pg.wait_for_timeout(250)
    ctrl(f"{vue} : le fil de videos est atteint", await pg.locator("[data-act=video]").count() == 3,
         f'{await pg.locator("[data-act=video]").count()} videos')
    await mesurer(pg, vue, "07-ecrans-fil")

    # ---- Cyber Detectives ----
    await pg.goto(URL_LOCALE + "#accueil"); await pg.wait_for_timeout(250)
    await pg.click(".c-detective"); await pg.fill("#ip", "Les Limiers")
    await pg.click("#fp button[type=submit]"); await pg.wait_for_timeout(300)
    await mesurer(pg, vue, "08-detective-intro")
    await pg.click("[data-act=go]"); await pg.wait_for_timeout(250)
    await mesurer(pg, vue, "09-detective-dossier1")
    for i in range(4):
        await pg.click(f"[data-act=signe][data-i='{i}']"); await pg.wait_for_timeout(80)
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(200)
    await pg.click("[data-act=choix2][data-i='0']"); await pg.wait_for_timeout(200)
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(250)
    await mesurer(pg, vue, "10-detective-resultat")
    await pg.click("[data-act=suivant]"); await pg.wait_for_timeout(250)
    await mesurer(pg, vue, "11-detective-dossier2")
    # on saute jusqu'au profil (dossier 3), l'ecran le plus charge
    await pg.evaluate("JF.courant.mod.dossierSuivant()"); await pg.wait_for_timeout(200)
    await pg.click("[data-act=suivant]"); await pg.wait_for_timeout(250)
    await mesurer(pg, vue, "12-detective-profil")
    await pg.evaluate("JF.courant.mod.dossierSuivant()"); await pg.wait_for_timeout(200)
    await pg.click("[data-act=suivant]"); await pg.wait_for_timeout(250)
    await mesurer(pg, vue, "13-detective-dossier4")
    await pg.evaluate("JF.courant.mod.dossierSuivant()"); await pg.wait_for_timeout(200)
    await pg.click("[data-act=suivant]"); await pg.wait_for_timeout(300)
    ctrl(f"{vue} : l'enveloppe finale est atteinte", await pg.locator(".tuile").count() == 4,
         f'{await pg.locator(".tuile").count()} tuiles')
    await mesurer(pg, vue, "14-detective-enveloppe")


def verifier_site_en_ligne():
    """Appels reseau volontaires : on verifie le site PUBLIE, pas les fichiers
    locaux. C'est le seul endroit de la suite qui sort de la machine."""
    print(f"\n--- le site publie ({URL_SITE}) ---")
    fichiers = ["", "index.html", "sw.js", "manifest.json", "css/style.css",
                "js/ecrans.js", "js/detective-officiel.js",
                "livraison/contenu-officiel-jif2026.js", "fonts/nunito-latin.woff2",
                "icons/icone-192.png"]
    try:
        urllib.request.urlopen(URL_SITE, timeout=15)
    except Exception as e:
        print(f"  (saute : le site n'est pas joignable — {e})")
        return False
    ctrl("l'adresse est en https", URL_SITE.startswith("https://"), URL_SITE)
    for f in fichiers:
        try:
            r = urllib.request.urlopen(URL_SITE + f, timeout=15)
            code = r.status
        except Exception as e:
            code = getattr(e, "code", "ERR")
        ctrl(f"en ligne : /{f or '(racine)'}", code == 200, str(code))
    # les outils ne doivent pas etre servis : ils ne sont pas dans la liste du SW,
    # mais GitHub Pages sert tout le depot — on verifie donc ce qui est reellement expose
    try:
        r = urllib.request.urlopen(URL_SITE + "outils/equilibrage.js", timeout=15)
        expose = r.status == 200
    except Exception:
        expose = False
    print(f"  (pour information : outils/equilibrage.js est "
          f"{'servi' if expose else 'absent'} sur Pages — depot public, contenu fictif)")
    return True


async def main():
    print("--- affiche A4 ---")
    aff = RACINE / "qr-affiche.html"
    ctrl("l'affiche existe", aff.is_file(), str(aff))
    if aff.is_file():
        html = aff.read_text(encoding="utf-8")
        for mot in ["Scanne pour jouer", "Mes écrans et moi", "Cyber Détectives"]:
            ctrl(f"l'affiche porte « {mot} »", mot in html)
        ctrl("l'affiche contient les deux QR en base64", html.count("data:image/png;base64,") == 2,
             str(html.count("data:image/png;base64,")))
        externes = [l for l in html.splitlines()
                    if ("src=\"http" in l or "href=\"http" in l or "@import" in l)]
        ctrl("l'affiche n'appelle aucune ressource externe", not externes, str(externes[:2]))
    for n in ("qr.png", "qr-ecrans.png", "qr-detective.png"):
        ctrl(f"{n} est genere", (RACINE / n).is_file())

    en_ligne = verifier_site_en_ligne()

    async with async_playwright() as p:
        lanc = {"args": ["--no-sandbox"]}
        c = chrome()
        if c:
            lanc["executable_path"] = c
        print("\nChrome :", c or "(Chromium fourni par Playwright)")
        b = await p.chromium.launch(**lanc)
        erreurs = []

        if en_ligne:
            print(f"\n--- les deux QR ouvrent bien un jeu, sur le site publie ---")
            pg = await b.new_page(viewport={"width": 360, "height": 740})
            pg.on("pageerror", lambda e: erreurs.append(str(e)))
            for cle, attendu in [("ecrans", "[data-act=mode]"), ("detective", "#ip")]:
                await pg.goto(URL_SITE + "#" + cle, wait_until="load")
                await pg.wait_for_timeout(1200)
                ctrl(f"en ligne : #{cle} ouvre son jeu",
                     await pg.locator(attendu).count() >= 1,
                     await pg.inner_text("h1") if await pg.locator("h1").count() else "")
            await pg.close()

        for nom, w, h in VUES:
            print(f"\n--- {nom} ({w}x{h}) ---")
            pg = await b.new_page(viewport={"width": w, "height": h})
            pg.on("pageerror", lambda e: erreurs.append(str(e)))
            await parcourir(pg, nom)
            await pg.close()

        ctrl("aucune erreur JS", not erreurs, str(erreurs[:2]))
        await b.close()

    print("\nRESULTAT :", "TOUT PASSE" if etat["ok"] else "ECHEC")
    sys.exit(0 if etat["ok"] else 1)


asyncio.run(main())
