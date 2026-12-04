"""Mesure le jeu AU VIDEOPROJECTEUR, en mode grand ecran.

Pourquoi cet outil existe : a partir du 4 decembre 2026, il n'y a plus de
tablette. Un portable, un videoprojecteur, et le reste sur papier. Le
videoprojecteur est donc devenu le SEUL ecran du jeu -- et aucune suite ne
l'avait jamais mesure : affichage.py et affiches.py couvrent 360x740,
740x360, 768x1024 et 1024x768. Aucun format 16:9.

Ce que l'outil mesure, sur les 14 ecrans les plus denses des deux jeux :
  - debordement horizontal (aucun trouve le 4 dec.)
  - cibles tactiles sous 44 px
  - hauteur du contenu, donc le DEFILEMENT : c'est le vrai point faible
    quand un seul ecran sert a toute une salle
  - tailles de police calculees (h1, h2, paragraphe)

Ce n'est PAS une suite de tests : tout.py ne le lance pas, il n'affirme rien,
il mesure et il affiche. Un ecran qui defile n'est pas un bug, c'est une
information a donner aux animateurs.

  python outils/projecteur.py <depot> [sortie]
"""
import asyncio
import sys
from pathlib import Path

DEPOT = Path(sys.argv[1]).resolve()
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else DEPOT / "captures" / "projecteur"
OUT.mkdir(parents=True, exist_ok=True)

sys.path.insert(0, str(DEPOT / "tests"))
from outils_test import demarrer_serveur, arreter_serveur, options_lancement  # noqa: E402
from playwright.async_api import async_playwright  # noqa: E402

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

VUES = [
    ("temoin 1024x768", 1024, 768),
    ("projecteur 1280x720", 1280, 720),
    ("projecteur 1920x1080", 1920, 1080),
]

MESURE = """() => {
  const de = document.documentElement;
  const vw = de.clientWidth, vh = de.clientHeight;
  const nom = el => (el.dataset && el.dataset.act ? '@' + el.dataset.act : el.tagName.toLowerCase())
    + (el.className && typeof el.className === 'string' && el.className.trim()
       ? '.' + el.className.trim().split(/\\s+/)[0] : '');
  const larges = [];
  document.querySelectorAll('main *, header *').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.width > vw + 1) larges.push(nom(el) + ' ' + Math.round(r.width) + 'px');
  });
  const petites = [];
  document.querySelectorAll('button, [data-act], a[href]').forEach(el => {
    if (el.classList.contains('mot') || el.classList.contains('mot-p')) return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    if (r.width < 44 || r.height < 44) petites.push(nom(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  });
  const fs = s => { const e = document.querySelector(s); return e ? getComputedStyle(e).fontSize : null; };
  return {
    vw: vw, vh: vh,
    debordeL: de.scrollWidth > vw + 1, scrollW: de.scrollWidth,
    larges: larges.slice(0, 5),
    petites: petites.slice(0, 8), nbPetites: petites.length,
    hauteur: de.scrollHeight, scrolleV: de.scrollHeight > vh + 2,
    h1: fs('h1'), h2: fs('main h2'), p: fs('main p'),
    grand: de.classList.contains('grand-ecran'),
  };
}"""

souci = []


async def mesurer(pg, vue, ecran):
    m = await pg.evaluate(MESURE)
    drapeaux = []
    if m["debordeL"]:
        drapeaux.append(f"DEBORDE EN LARGEUR ({m['scrollW']} > {m['vw']})")
    if m["nbPetites"]:
        drapeaux.append(f"{m['nbPetites']} cible(s) < 44px")
    if m["scrolleV"]:
        drapeaux.append(f"il faut scroller ({m['hauteur']} > {m['vh']})")
    etat = "  ".join(drapeaux) if drapeaux else "ok"
    print(f"    {ecran:<26} h1={m['h1']:<8} h2={str(m['h2']):<8} p={str(m['p']):<7} {etat}")
    for l in m["larges"]:
        print(f"        large : {l}")
    for p in m["petites"][:5]:
        print(f"        petite : {p}")
    if not m["grand"]:
        print("        ATTENTION : le grand ecran n'est PAS actif")
    if drapeaux:
        souci.append((vue, ecran, "  ".join(drapeaux)))
    await pg.screenshot(path=str(OUT / f"{vue.replace(' ', '-')}--{ecran.replace(' ', '-')}.png"),
                        full_page=False)
    return m


async def parcours(pg, url, vue):
    K = await pg.evaluate("JF.OFFICIEL.cyber")
    E = await pg.evaluate("JF.OFFICIEL.ecrans")

    # ---------- accueil ----------
    await pg.goto(url + "#accueil"); await pg.wait_for_timeout(250)
    await pg.evaluate("JF.animateur.appliquerGrandEcran(true)"); await pg.wait_for_timeout(250)
    await mesurer(pg, vue, "accueil")

    # ---------- Mes ecrans et moi ----------
    await pg.click(".c-ecrans"); await pg.wait_for_timeout(300)
    await pg.click("[data-act=mode][data-equipe='1']"); await pg.wait_for_timeout(200)
    await pg.fill("#ie", "Salle 1"); await pg.click("#fe button[type=submit]")
    await pg.wait_for_timeout(300)
    await mesurer(pg, vue, "ecrans consignes")
    await pg.click("[data-act=go]"); await pg.wait_for_timeout(250)
    await mesurer(pg, vue, "ecrans situation 1")
    await pg.click("[data-act=rep][data-i='0']"); await pg.wait_for_timeout(300)
    await mesurer(pg, vue, "ecrans effets+pourquoi")
    # aller jusqu'au fil de videos
    for _ in range(len(E["situations"]) * 3):
        if await pg.locator("[data-act=video]").count():
            break
        if await pg.locator("[data-act=suite]").count():
            await pg.click("[data-act=suite]")
        elif await pg.locator("[data-act=rep][data-i='0']").count():
            await pg.click("[data-act=rep][data-i='0']")
        await pg.wait_for_timeout(220)
    if await pg.locator("[data-act=video]").count():
        await mesurer(pg, vue, "ecrans fil de videos")

    # ---------- Cyber Detectives ----------
    await pg.goto(url + "#accueil"); await pg.wait_for_timeout(250)
    await pg.click(".c-detective"); await pg.wait_for_timeout(250)
    await pg.fill("#ip", "Salle 1"); await pg.click("#fp button[type=submit]")
    await pg.wait_for_timeout(300)
    await mesurer(pg, vue, "detective intro")
    await pg.click("[data-act=go]"); await pg.wait_for_timeout(300)

    d1 = K["dossiers"][0]
    await mesurer(pg, vue, "D1 le SMS MobiPay")
    for i in range(d1["minimum"]):
        await pg.click(f"[data-act=signe][data-i='{i}']")
    await pg.wait_for_timeout(150)
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(250)
    bon2 = [i for i, c in enumerate(d1["choix2"]) if c.get("ok")][0]
    await pg.click(f"[data-act=choix2][data-i='{bon2}']"); await pg.wait_for_timeout(200)
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(300)
    await mesurer(pg, vue, "D1 lettre gagnee")
    await pg.click("[data-act=suivant]"); await pg.wait_for_timeout(300)

    d2 = K["dossiers"][1]
    await mesurer(pg, vue, "D2 appel de Serge")
    okc = [i for i, c in enumerate(d2["cartes"]) if c.get("ok")][0]
    await pg.click(f"[data-act=carte][data-i='{okc}']"); await pg.wait_for_timeout(200)
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(250)
    await pg.click(f'[data-act=vf][data-v={d2["reponse2"]}]'); await pg.wait_for_timeout(200)
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(300)
    await pg.click("[data-act=suivant]"); await pg.wait_for_timeout(300)

    d3 = K["dossiers"][2]
    await mesurer(pg, vue, "D3 profil de Nina")
    for info in d3["infos"]:
        await pg.click(f'[data-act=cible][data-cle="{info["ou"][0]}"]'); await pg.wait_for_timeout(110)
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(250)
    await mesurer(pg, vue, "D3 publications")
    await pg.click(f'[data-act=pub][data-n="{d3["reponse2"]}"]'); await pg.wait_for_timeout(200)
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(250)
    b3 = [i for i, c in enumerate(d3["choix3"]) if c.get("ok")][0]
    await pg.click(f"[data-act=choix3][data-i='{b3}']"); await pg.wait_for_timeout(200)
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(300)
    await pg.click("[data-act=suivant]"); await pg.wait_for_timeout(300)

    d4 = K["dossiers"][3]
    await mesurer(pg, vue, "D4 les 7 cartes")
    for l in d4["retirer"]:
        await pg.click(f"[data-act=retirer][data-l={l}]")
    await pg.wait_for_timeout(150)
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(300)
    await mesurer(pg, vue, "D4 ranger les 5")
    for l in ["F", "C", "D", "A", "G"]:
        await pg.click(f"[data-act=ranger][data-l={l}]"); await pg.wait_for_timeout(100)
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(350)
    await pg.click("[data-act=suivant]"); await pg.wait_for_timeout(400)
    await mesurer(pg, vue, "enveloppe finale")


async def main():
    proc, port = demarrer_serveur(DEPOT)
    url = f"http://127.0.0.1:{port}/index.html"
    try:
        async with async_playwright() as pw:
            nav = await pw.chromium.launch(**options_lancement())
            for vue, w, h in VUES:
                print(f"\n=== {vue} (grand ecran) ===")
                ctx = await nav.new_context(viewport={"width": w, "height": h})
                pg = await ctx.new_page()
                err = []
                pg.on("pageerror", lambda e: err.append(str(e)))
                await pg.goto(url, wait_until="load"); await pg.wait_for_timeout(600)
                try:
                    await parcours(pg, url, vue)
                except Exception as e:
                    print(f"    PARCOURS INTERROMPU : {type(e).__name__} {str(e)[:150]}")
                    souci.append((vue, "parcours", f"interrompu : {str(e)[:80]}"))
                if err:
                    print(f"    erreurs JS : {err[:2]}")
                    souci.append((vue, "js", str(err[:1])))
                await ctx.close()
            await nav.close()
    finally:
        arreter_serveur(proc)

    print("\n" + "=" * 72)
    if not souci:
        print("RIEN A SIGNALER : aucun debordement, aucune cible sous 44 px.")
    else:
        print(f"{len(souci)} POINT(S) A REGARDER :")
        for v, e, d in souci:
            print(f"  - {v:<22} {e:<24} {d}")
    print(f"captures : {OUT}")
    return 1 if souci else 0


sys.exit(asyncio.run(main()))
