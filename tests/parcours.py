"""Parcours complet des deux jeux (Playwright). Usage : python3 tests/parcours.py <dossier_projet> <dossier_captures>"""
import sys, os, re, asyncio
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
JF_MOT = "STOP"      # verifie contre les donnees au demarrage du parcours

# Les anciennes variantes ne sont plus sur l'accueil : on y entre par leur
# route (#detective-variantes), ce qui affiche le meme formulaire de nom.
VARIANTES = "detective-variantes"

async def inscrire(pg, jeu, nom):
    await pg.goto(URL + "#accueil"); await pg.wait_for_timeout(200)
    if await pg.locator(f".c-{jeu}").count():
        await pg.click(f".c-{jeu}")
    else:
        await pg.goto(URL + "#" + jeu); await pg.wait_for_timeout(250)
    assert await pg.locator("#ip").count(), f"pas de formulaire de nom pour {jeu}"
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
        # Une notification peut glisser par-dessus le bouton au moment precis du
        # clic : l'interface ne promet pas qu'un bouton soit atteignable a
        # l'instant ou on le vise, et c'est voulu — c'est tout le sujet du jeu.
        # On ne relache rien en reessayant au tour suivant : la seule chose que
        # ce parcours affirme, c'est qu'un joueur arrive au bilan, et c'est
        # desormais verifie explicitement apres la boucle.
        if await b.count():
            try:
                await b.first.click(timeout=2000)
            except Exception:
                pass
        if i == 10 and await pg.locator(".notif .voir").count(): await pg.locator(".notif .voir").first.click()
    # Le bilan s'affiche de toute facon a la fin du chrono : l'atteindre ne
    # prouve rien. Ce qui prouve que le joueur a reellement joue, c'est le
    # nombre de bonnes reponses comptees, affiche dans le bilan.
    assert await pg.locator(".jauges").count(),         "le joueur n'a jamais atteint le bilan de Ma Journee 24h en 200 tours"
    bilan = await pg.inner_text("main")
    m = re.search(r"(\d+) bonnes? réponses?", bilan)
    assert m, f"le bilan n'annonce pas de bonnes reponses : {bilan[:120]!r}"
    assert int(m.group(1)) >= 1, "aucune bonne reponse comptee : les clics n'ont pas atteint les boutons"
    print(f"  Ma Journee 24h : {m.group(1)} bonnes reponses comptees")
    await pg.screenshot(path=f"{OUT}/j2-bilan.png", full_page=True)

PLAN = """() => {
  // Ce qu'il faut toucher pour jouer le dossier, lu dans les donnees de la
  // variante REELLEMENT tiree. Le parcours ne code plus aucune reponse en dur :
  // il marche donc pour n'importe quelle variante, presente ou future.
  const D = JF.DETECTIVE, tires = JF.Detective.variantes();
  return D.dossiers.map((d, i) => {
    const v = d.variantes[tires[i]];
    const o = { type: d.type, titre: v.titre, lettre: d.lettre, variante: tires[i] };
    if (d.type === 'indices') {
      o.indices = v.corps.map((c, k) => (typeof c === 'object' ? k : -1)).filter(k => k >= 0);
      o.textes  = v.corps.map((c, k) => (typeof c === 'string' ? k : -1)).filter(k => k >= 0);
    } else if (d.type === 'dialogue') {
      o.bonnes  = v.etapes.map(e => e.choix.findIndex(c => c.ok));
      o.fausses = v.etapes.map(e => e.choix.findIndex(c => !c.ok));
    } else if (d.type === 'profil') {
      o.dangers = v.elements.filter(e => e.danger).map(e => e.id);
      o.sains   = v.elements.filter(e => !e.danger).map(e => e.id);
    } else if (d.type === 'ordre') {
      o.ordre = v.actions.filter(a => a.rang).sort((a, b) => a.rang - b.rang).map(a => a.id);
    }
    return o;
  });
}"""


async def jouer_dossier(pg, d):
    """Joue un dossier a partir de son plan, quelle que soit sa variante.
    On rejoue volontairement le meme schema d'erreurs qu'avant pour que les
    scores restent comparables d'une variante a l'autre."""
    if d["type"] == "indices":
        if d["textes"]:                       # un clic a cote, d'abord
            await pg.locator(f".mot[data-k='{d['textes'][0]}']").first.click()
        for k in d["indices"]:                # puis tous les indices
            await pg.locator(f".mot[data-k='{k}']").first.click()
        await pg.click("[data-act=valider]")

    elif d["type"] == "dialogue":
        for i, bonne in enumerate(d["bonnes"]):
            choix = d["fausses"][i] if i == 1 else bonne   # une mauvaise au milieu
            await pg.click(f"[data-act=choix][data-i='{choix}']")
            await pg.click("[data-act=suite]")

    elif d["type"] == "profil":
        for e in d["dangers"][:-1]:           # un danger manque
            await pg.click(f"[data-act=pz][data-id={e}]")
        await pg.click(f"[data-act=pz][data-id={d['sains'][0]}]")   # et un faux positif
        await pg.click("[data-act=valider]")

    elif d["type"] == "ordre":
        o = d["ordre"]
        for a in [o[0], o[1], o[3], o[2]]:    # 3 et 4 inverses : accepte par « aussi »
            await pg.click(f"[data-act=action][data-id={a}]")
        await pg.click("[data-act=valider]")


async def detective(pg, prefixe, variante=None):
    if variante is not None:
        await pg.goto(URL + "#accueil"); await pg.wait_for_timeout(200)
        await pg.evaluate(f"JF.Detective.forcerVariante({variante})")
    await inscrire(pg, VARIANTES, "Les Hackers Gentils")
    await pg.screenshot(path=f"{OUT}/{prefixe}1-intro.png", full_page=True)
    await pg.click("[data-act=go]")

    plan = await pg.evaluate(PLAN)
    print("  variantes tirees :", ", ".join(f"{d['lettre']}={d['titre']}" for d in plan))
    # Les lettres arrivent dans l'ordre des dossiers (O, P, S, T) : c'est
    # l'equipe qui les remet dans l'ordre. On verifie donc qu'elles permettent
    # de former le mot, pas qu'elles sont deja dans le bon ordre.
    lettres = "".join(d["lettre"] for d in plan)
    assert sorted(lettres) == sorted(JF_MOT),         f"les lettres {lettres} ne permettent pas de former {JF_MOT}"

    for i, d in enumerate(plan):
        await jouer_dossier(pg, d)
        await pg.screenshot(path=f"{OUT}/{prefixe}{2 + i}-dossier{i + 1}.png", full_page=True)
        await pg.click("[data-act=suivant]")
        await pg.wait_for_timeout(200)

    # Final : d'abord un mot faux, puis le bon
    async def poser(mot):
        tuiles = await pg.eval_on_selector_all(".tuile", "els=>els.map(e=>e.textContent)")
        for l in mot:
            await pg.click(f".tuile[data-i='{tuiles.index(l)}']")

    faux = JF_MOT[1] + JF_MOT[0] + JF_MOT[2:]
    await poser(faux); await pg.screenshot(path=f"{OUT}/{prefixe}8-final-faux.png")
    await poser(JF_MOT); await pg.screenshot(path=f"{OUT}/{prefixe}9-final-ok.png")
    await pg.click("[data-act=fin]"); await pg.screenshot(path=f"{OUT}/{prefixe}10-fin.png", full_page=True)
    return await pg.inner_text(".gros")


async def timeout(pg):
    await inscrire(pg, VARIANTES, "Lentes")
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
        mot = await pg.evaluate("JF.DETECTIVE.final.mot")
        assert mot == JF_MOT, f"mot final attendu {JF_MOT}, trouve {mot}"
        nb = await pg.evaluate("JF.DETECTIVE.dossiers.map(d => d.variantes.length)")
        print("variantes par dossier :", nb)
        await pg.click(".c-detective"); await pg.screenshot(path=f"{OUT}/0-accueil.png")
        await journee(pg)
        # Les deux variantes sont jouees : une equipe peut tomber sur l'une ou
        # l'autre, les deux doivent aller au bout et donner le meme barème.
        scores = []
        for v in range(min(nb)):
            print(f"-- variante {v} --")
            scores.append(await detective(pg, f"d{v}-", variante=v))
        print("scores équipe par variante :", scores)
        assert len(set(scores)) == 1, f"les variantes ne donnent pas le meme score : {scores}"
        await pg.evaluate("JF.Detective.forcerVariante(null)")
        await timeout(pg)
        await pg.goto(URL + "#classement"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f"{OUT}/z-classement.png")
        m = await b.new_page(viewport={"width": 390, "height": 844})
        m.on("pageerror", lambda e: errs.append(str(e)))
        await m.goto(URL); await m.wait_for_timeout(200)
        await detective(m, "m")      # variante tiree au hasard, en mobile
        await m.emulate_media(color_scheme="dark")
        await inscrire(m, VARIANTES, "Nuit"); await m.click("[data-act=go]")
        await m.screenshot(path=f"{OUT}/m-dark.png", full_page=True)
        print("ERREURS JS :", errs)
        await b.close()

asyncio.run(main())
