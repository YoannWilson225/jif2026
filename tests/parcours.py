"""Parcours complet des deux jeux (Playwright). Usage : python3 tests/parcours.py <dossier_projet> <dossier_captures>"""
import sys, os, asyncio
from pathlib import Path
from playwright.async_api import async_playwright

RACINE = Path(sys.argv[1]).resolve()
URL = (RACINE / "index.html").as_uri()          # file:///... correct sur Windows comme sur Linux
OUT = sys.argv[2]
Path(OUT).mkdir(parents=True, exist_ok=True)

# Chemin de Chrome : variable JF_CHROME, sinon premier emplacement connu, sinon le Chromium de Playwright.
def trouver_chrome():
    if os.environ.get("JF_CHROME"):
        return os.environ["JF_CHROME"]
    candidats = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
        "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    ]
    for c in candidats:
        if os.path.isfile(c):
            return c
    return None

CHROME = trouver_chrome()

async def inscrire(pg, jeu, nom):
    await pg.goto(URL + "#accueil"); await pg.wait_for_timeout(200)
    await pg.click(f".c-{jeu}")
    await pg.fill("#ip", nom); await pg.click("#fp button[type=submit]"); await pg.wait_for_timeout(300)

async def journee(pg):
    await pg.goto(URL + "#accueil"); await pg.click(".c-journee"); await pg.click("#fp button[type=submit]")
    assert await pg.is_visible("#err"), "nom vide accepté"
    await inscrire(pg, "journee", "Testeur")
    await pg.screenshot(path=f"{OUT}/j1-repartir.png")
    assert await pg.is_disabled("[data-act=plus][data-id=sommeil]")
    await pg.click("[data-act=moins][data-id=ecrans]"); await pg.click("[data-act=plus][data-id=sommeil]")
    await pg.click("[data-act=valider]"); await pg.click("[data-act=go]")
    for i in range(200):
        await pg.wait_for_timeout(250)
        if await pg.locator(".jauges").count(): break
        q = await pg.evaluate("(()=>{const q=document.getElementById('question');return q?q.textContent:null})()")
        if not q or await pg.is_visible("#voile"): continue
        rep = eval(q.replace(" = ?", "").replace("×", "*"))
        b = pg.locator(f".rep[data-v='{rep}']")
        if await b.count(): await b.first.click()
        if i == 10 and await pg.locator(".notif .voir").count(): await pg.locator(".notif .voir").first.click()
    await pg.screenshot(path=f"{OUT}/j2-bilan.png", full_page=True)

async def detective(pg, prefixe):
    await inscrire(pg, "detective", "Les Hackers Gentils")
    await pg.screenshot(path=f"{OUT}/{prefixe}1-intro.png", full_page=True)
    await pg.click("[data-act=go]")
    # Dossier 1 : un faux clic, puis tous les indices
    await pg.locator(".mot[data-k='0']").first.click()
    for k in (1, 3, 5, 7):
        await pg.locator(f".mot[data-k='{k}']").first.click()
    await pg.screenshot(path=f"{OUT}/{prefixe}2-dossier1.png", full_page=True)
    await pg.click("[data-act=valider]"); await pg.screenshot(path=f"{OUT}/{prefixe}3-resultat1.png", full_page=True)
    await pg.click("[data-act=suivant]")
    # Dossier 2 : bonne, mauvaise, bonne
    for i, choix in enumerate([1, 0, 1]):
        await pg.click(f"[data-act=choix][data-i='{choix}']")
        if i == 1: await pg.screenshot(path=f"{OUT}/{prefixe}4-dossier2.png", full_page=True)
        await pg.click("[data-act=suite]")
    await pg.click("[data-act=suivant]")
    # Dossier 3 : 4 dangers sur 5 + 1 sans risque
    for e in ["ecole", "photo", "quartier", "seule", "foot"]:
        await pg.click(f"[data-act=pz][data-id={e}]")
    await pg.screenshot(path=f"{OUT}/{prefixe}5-dossier3.png", full_page=True)
    await pg.click("[data-act=valider]"); await pg.click("[data-act=suivant]")
    # Dossier 4 : ordre partiellement faux
    for a in ["a1", "a2", "a4", "a3"]:
        await pg.click(f"[data-act=action][data-id={a}]")
    await pg.screenshot(path=f"{OUT}/{prefixe}6-dossier4.png", full_page=True)
    await pg.click("[data-act=valider]"); await pg.screenshot(path=f"{OUT}/{prefixe}7-resultat4.png", full_page=True)
    await pg.click("[data-act=suivant]")
    # Final : d'abord faux (OPST), puis STOP
    async def poser(mot):
        tuiles = await pg.eval_on_selector_all(".tuile", "els=>els.map(e=>e.textContent)")
        for l in mot: await pg.click(f".tuile[data-i='{tuiles.index(l)}']")
    await poser("OPST"); await pg.screenshot(path=f"{OUT}/{prefixe}8-final-faux.png")
    await poser("STOP"); await pg.screenshot(path=f"{OUT}/{prefixe}9-final-ok.png")
    await pg.click("[data-act=fin]"); await pg.screenshot(path=f"{OUT}/{prefixe}10-fin.png", full_page=True)
    return await pg.inner_text(".gros")

async def timeout(pg):
    await inscrire(pg, "detective", "Lentes")
    await pg.evaluate("JF.DETECTIVE.dureeDossier=2")
    await pg.click("[data-act=go]"); await pg.wait_for_timeout(3000)
    assert "Temps écoulé" in await pg.inner_text("main"), "le chrono ne coupe pas le dossier"

async def main():
    async with async_playwright() as p:
        lancement = {"args": ["--no-sandbox"]}
        if CHROME:
            lancement["executable_path"] = CHROME
        print("Chrome :", CHROME or "(Chromium fourni par Playwright)")
        b = await p.chromium.launch(**lancement)
        pg = await b.new_page(viewport={"width": 1024, "height": 768})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(300)
        await pg.click(".c-detective"); await pg.screenshot(path=f"{OUT}/0-accueil.png")
        await journee(pg)
        score = await detective(pg, "d")
        print("score équipe :", score)
        await timeout(pg)
        await pg.goto(URL + "#classement"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f"{OUT}/z-classement.png")
        m = await b.new_page(viewport={"width": 390, "height": 844})
        m.on("pageerror", lambda e: errs.append(str(e)))
        await m.goto(URL); await m.wait_for_timeout(200)
        await detective(m, "m")
        await m.emulate_media(color_scheme="dark")
        await inscrire(m, "detective", "Nuit"); await m.click("[data-act=go]")
        await m.screenshot(path=f"{OUT}/m-dark.png", full_page=True)
        print("ERREURS JS :", errs)
        await b.close()

asyncio.run(main())
