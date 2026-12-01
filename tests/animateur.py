"""Panneau animateur : appui long, pause reelle du chrono, saut de dossier,
reglages persistants, effacement du classement.

Le point delicat est la pause : il ne suffit pas que le bouton change de
libelle, il faut que le temps cesse VRAIMENT de s'ecouler, et qu'il reprenne
la ou il s'etait arrete. Usage : python tests/animateur.py <dossier_projet>
"""
import asyncio
import os
import sys
from pathlib import Path

from playwright.async_api import async_playwright

RACINE = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
URL = (RACINE / "index.html").as_uri()

etat = {"ok": True}


def ctrl(nom, cond, detail=""):
    etat["ok"] = etat["ok"] and bool(cond)
    print(f"  [{'OK ' if cond else 'KO '}] {nom}" + (f" — {detail}" if detail else ""))


def chrome():
    for c in [os.environ.get("JF_CHROME"),
              r"C:\Program Files\Google\Chrome\Application\chrome.exe",
              "/usr/bin/google-chrome"]:
        if c and os.path.isfile(c):
            return c
    return None


async def appui_long(pg, ms):
    """Appui maintenu sur le titre, comme un doigt sur la tablette."""
    box = await pg.locator("#titre").bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    await pg.mouse.move(x, y)
    await pg.mouse.down()
    await pg.wait_for_timeout(ms)
    await pg.mouse.up()
    await pg.wait_for_timeout(250)


async def secondes_chrono(pg):
    t = await pg.inner_text("#cd")
    t = t.replace("\u23f8", "").strip()
    m, s = t.split(":")
    return int(m) * 60 + int(s)


async def entrer_detective(pg, nom="Equipe Test"):
    await pg.goto(URL + "#accueil")
    await pg.wait_for_timeout(250)
    await pg.click(".c-detective")
    await pg.fill("#ip", nom)
    await pg.click("#fp button[type=submit]")
    await pg.wait_for_timeout(300)


async def main():
    async with async_playwright() as p:
        lancement = {"args": ["--no-sandbox"]}
        c = chrome()
        if c:
            lancement["executable_path"] = c
        b = await p.chromium.launch(**lancement)
        pg = await b.new_page(viewport={"width": 1024, "height": 768})
        erreurs = []
        pg.on("pageerror", lambda e: erreurs.append(str(e)))

        # ---- l'appui long, et lui seul, ouvre le panneau ----
        print("--- ouverture cachee ---")
        await pg.goto(URL + "#accueil")
        await pg.wait_for_timeout(300)
        await pg.click("#titre")
        await pg.wait_for_timeout(300)
        ctrl("un clic simple n'ouvre rien", not await pg.is_visible("#panneau-animateur"))

        await appui_long(pg, 800)
        ctrl("un appui de 0,8 s n'ouvre rien", not await pg.is_visible("#panneau-animateur"))

        await appui_long(pg, 2300)
        ctrl("un appui de 2,3 s ouvre le panneau", await pg.is_visible("#panneau-animateur"))
        ctrl("l'appui long n'a pas navigue", "accueil" in (await pg.evaluate("location.hash") or "#accueil"),
             await pg.evaluate("location.hash"))

        await pg.keyboard.press("Escape")
        await pg.wait_for_timeout(200)
        ctrl("Echap referme le panneau", not await pg.is_visible("#panneau-animateur"))

        # ---- pause reelle du chrono des Detectives ----
        print("\n--- pause du chrono (Cyber Detectives) ---")
        await entrer_detective(pg)
        await pg.click("[data-act=go]")
        await pg.wait_for_timeout(1500)
        avant = await secondes_chrono(pg)

        await appui_long(pg, 2300)
        await pg.click("[data-an=pause]")
        await pg.wait_for_timeout(200)
        fige = await secondes_chrono(pg)
        await pg.wait_for_timeout(3000)
        apres_attente = await secondes_chrono(pg)
        ctrl("le chrono est fige pendant la pause", fige == apres_attente,
             f"{fige} s puis {apres_attente} s apres 3 s d'attente")
        # La pastille de pause est tracee en CSS (::before) et non avec un
        # caractere : les polices embarquees n'ont pas le pictogramme, qui
        # s'afficherait en carre vide sur la tablette.
        marque = await pg.evaluate("""() => {
          const e = document.getElementById('cd');
          return { classe: e.classList.contains('pause'),
                   barre: getComputedStyle(e, '::before').content !== 'none',
                   infobulle: e.getAttribute('title') || '' };
        }""")
        ctrl("le chrono est marque en pause",
             marque["classe"] and marque["barre"] and "pause" in marque["infobulle"].lower(),
             str(marque))

        await pg.click("[data-an=pause]")
        await pg.wait_for_timeout(2000)
        repris = await secondes_chrono(pg)
        ctrl("le chrono repart la ou il etait", 0 < (apres_attente - repris) <= 3,
             f"{apres_attente} s -> {repris} s")
        ctrl("aucun temps perdu pendant la pause", repris > avant - 12,
             f"depart {avant} s, apres pause de 3 s + 2 s de jeu : {repris} s")

        # ---- saut de dossier ----
        print("\n--- passer au dossier suivant ---")
        hud_avant = await pg.inner_text(".hud-t")
        await pg.click("[data-an=suivant]")
        await pg.wait_for_timeout(400)
        ctrl("le panneau reste ouvert apres le saut", await pg.is_visible("#panneau-animateur"))
        await pg.click("[data-an=fermer]")
        await pg.wait_for_timeout(200)
        ctrl("le dossier 1 est corrige", "Temps" in await pg.inner_text("main")
             or await pg.locator("[data-act=suivant]").count() > 0, hud_avant)
        await pg.click("[data-act=suivant]")
        await pg.wait_for_timeout(400)
        hud_apres = await pg.inner_text(".hud-t")
        ctrl("on est bien sur le dossier suivant", hud_avant != hud_apres,
             f"{hud_avant} -> {hud_apres}")

        # ---- reglages des durees ----
        print("\n--- reglages des durees ---")
        await appui_long(pg, 2300)
        d0 = await pg.evaluate("JF.DETECTIVE.dureeDossier")
        await pg.click("[data-an=moins][data-cle=dureeDossier]")
        await pg.wait_for_timeout(150)
        d1 = await pg.evaluate("JF.DETECTIVE.dureeDossier")
        ctrl("-30 s retire bien 30 s", d1 == d0 - 30, f"{d0} -> {d1}")
        for _ in range(3):
            await pg.click("[data-an=plus][data-cle=dureeFinal]")
            await pg.wait_for_timeout(120)
        f1 = await pg.evaluate("JF.DETECTIVE.dureeFinal")
        ctrl("+30 s trois fois ajoute 90 s", f1 == 120 + 90, f"{f1} s")

        # bornes
        for _ in range(40):
            await pg.click("[data-an=moins][data-cle=dureeDossier]")
        await pg.wait_for_timeout(200)
        dmin = await pg.evaluate("JF.DETECTIVE.dureeDossier")
        ctrl("la duree ne descend pas sous la borne basse", dmin == 30, f"{dmin} s")

        stocke = await pg.evaluate("JSON.parse(localStorage.getItem('jf-reglages-v1')||'{}')")
        ctrl("les reglages sont ecrits dans la tablette", stocke.get("dureeDossier") == dmin, str(stocke))

        # persistance au rechargement
        await pg.reload()
        await pg.wait_for_timeout(600)
        ctrl("les reglages survivent au rechargement",
             await pg.evaluate("JF.DETECTIVE.dureeDossier") == dmin
             and await pg.evaluate("JF.DETECTIVE.dureeFinal") == f1,
             f"{await pg.evaluate('JF.DETECTIVE.dureeDossier')} s / {await pg.evaluate('JF.DETECTIVE.dureeFinal')} s")

        await appui_long(pg, 2300)
        await pg.click("[data-an=defauts]")
        await pg.wait_for_timeout(200)
        ctrl("le retour aux durees d'origine marche",
             await pg.evaluate("JF.DETECTIVE.dureeDossier") == 240
             and await pg.evaluate("JF.DETECTIVE.dureeFinal") == 120)

        # ---- effacement du classement ----
        print("\n--- effacer le classement ---")
        await pg.evaluate("JF.store.setPseudo('Essai'); JF.store.ajouter('detective', 777)")
        n0 = len(await pg.evaluate("JF.store.top('detective', 10)"))
        ctrl("un score est bien present au depart", n0 >= 1, f"{n0} score(s)")
        await pg.click("[data-an=effacer]")
        await pg.wait_for_timeout(200)
        n1 = len(await pg.evaluate("JF.store.top('detective', 10)"))
        ctrl("un seul appui n'efface pas", n1 == n0, f"{n1} score(s)")
        await pg.click("[data-an=effacer]")
        await pg.wait_for_timeout(200)
        n2 = len(await pg.evaluate("JF.store.top('detective', 10)"))
        ctrl("le second appui efface", n2 == 0, f"{n2} score(s)")

        # ---- pause du jeu 1 ----
        print("\n--- pause du chrono (Ma Journee 24h) ---")
        await pg.click("[data-an=fermer]")
        await pg.goto(URL + "#accueil")
        await pg.wait_for_timeout(250)
        await pg.click(".c-journee")
        await pg.fill("#ip", "Solo")
        await pg.click("#fp button[type=submit]")
        await pg.wait_for_timeout(300)
        await pg.click("[data-act=valider]")
        await pg.click("[data-act=go]")
        await pg.wait_for_timeout(1500)
        # La jauge se lit APRES la mise en pause : l'appui long dure 2,3 s,
        # pendant lesquelles le jeu tourne encore tout a fait normalement.
        # Comparer avant/apres l'appui mesurerait l'appui, pas la pause.
        j_avant = await pg.evaluate("document.getElementById('jauge').style.width")
        await appui_long(pg, 2300)
        await pg.click("[data-an=pause]")
        await pg.wait_for_timeout(300)
        j0 = await pg.evaluate("document.getElementById('jauge').style.width")
        ctrl("le jeu tournait bien avant la pause", j_avant != j0, f"{j_avant} -> {j0}")
        await pg.wait_for_timeout(2500)
        j1 = await pg.evaluate("document.getElementById('jauge').style.width")
        ctrl("la jauge des devoirs est figee en pause", j0 != "" and j0 == j1, f"{j0} puis {j1}")
        nb_notifs = await pg.evaluate("document.querySelectorAll('.notif').length")
        await pg.wait_for_timeout(2000)
        ctrl("aucune notification ne tombe pendant la pause",
             await pg.evaluate("document.querySelectorAll('.notif').length") == nb_notifs,
             f"{nb_notifs} notification(s)")
        await pg.click("[data-an=pause]")
        await pg.wait_for_timeout(1200)
        j2 = await pg.evaluate("document.getElementById('jauge').style.width")
        ctrl("la jauge repart apres la reprise", j2 != j1, f"{j1} -> {j2}")

        print(f"\n  erreurs JS : {erreurs or 'aucune'}")
        ctrl("aucune erreur JS", not erreurs, str(erreurs))
        await b.close()

    print("\nRESULTAT :", "TOUT PASSE" if etat["ok"] else "ECHEC")
    sys.exit(0 if etat["ok"] else 1)


asyncio.run(main())
