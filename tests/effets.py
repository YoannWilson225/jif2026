"""Les effets de jeu : bandeaux, confettis, composition d'un mot, echantillons.

Pourquoi cette suite existe : les effets touchent au DOM par-dessus le jeu et
jouent des fichiers. Trois choses peuvent casser une partie sans qu'on le voie
venir -- un bandeau qui intercepte un clic, un canvas qui reste colle a
l'ecran, un fichier audio qui ne se charge pas en file://. Les trois sont
verifiees ici.

Et on verifie les deux chemins : servi en http, ET ouvert par file://. Le
double-clic sur index.html est le chemin principal du jour J depuis que le
dispositif n'a plus de tablette.

  python tests/effets.py <racine> [captures]
"""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from outils_test import demarrer_serveur, arreter_serveur, options_lancement  # noqa: E402
from playwright.async_api import async_playwright  # noqa: E402

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

RACINE = Path(sys.argv[1]).resolve()
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else RACINE / "captures" / "effets"
OUT.mkdir(parents=True, exist_ok=True)

ok = True


def ctrl(n, c, d=""):
    global ok
    ok = ok and bool(c)
    print(f"  [{'OK ' if c else 'KO '}] {n}" + (f" — {d}" if d else ""))


async def verifier(pg, ou):
    print(f"\n--- {ou} ---")
    err = []
    pg.on("pageerror", lambda e: err.append(str(e)))
    await pg.wait_for_timeout(600)

    ctrl("JF.effets est charge", await pg.evaluate("!!(window.JF && JF.effets)"))

    # ---------- bandeaux ----------
    await pg.evaluate("JF.effets.toast('Lettre O gagnee', 'ok')")
    await pg.wait_for_timeout(200)
    ctrl("un bandeau s'affiche", await pg.is_visible(".bandeau"))
    ctrl("il porte le texte demande",
         (await pg.inner_text(".bandeau")) == "Lettre O gagnee",
         await pg.inner_text(".bandeau"))
    # Un bandeau qui vole un clic a l'animateur en pleine partie serait grave.
    ctrl("il n'intercepte aucun clic",
         await pg.evaluate(
             "getComputedStyle(document.querySelector('.bandeau')).pointerEvents") == "none")

    # Le nom d'equipe est saisi par des ados : il ne doit jamais devenir du balisage.
    await pg.evaluate("JF.effets.toast('<img src=x onerror=1>', 'info')")
    await pg.wait_for_timeout(150)
    ctrl("le texte reste du texte", await pg.evaluate("!document.querySelector('.bandeau img')"))

    for i in range(5):
        await pg.evaluate(f"JF.effets.toast('bandeau {i}', 'info')")
    await pg.wait_for_timeout(200)
    n = await pg.locator(".bandeau").count()
    ctrl("deux bandeaux au maximum", n <= 2, f"{n} a l'ecran")
    await pg.wait_for_timeout(3200)
    ctrl("les bandeaux disparaissent seuls", await pg.locator(".bandeau").count() == 0)

    # ---------- confettis ----------
    await pg.evaluate("JF.effets.confettis({duree: 900, nombre: 40})")
    await pg.wait_for_timeout(250)
    ctrl("le canvas est pose", await pg.locator("canvas.confettis").count() == 1)
    ctrl("les confettis n'interceptent aucun clic",
         await pg.evaluate(
             "getComputedStyle(document.querySelector('canvas.confettis')).pointerEvents") == "none")
    await pg.wait_for_timeout(2600)
    # Un canvas colle a l'ecran masquerait le jeu pour le reste de la matinee.
    ctrl("le canvas se retire tout seul", await pg.locator("canvas.confettis").count() == 0)

    # ---------- composition d'un mot ----------
    await pg.evaluate("""() => {
      document.querySelectorAll('#essai-mot').forEach(e => e.remove());
      const d = document.createElement('div');
      d.id = 'essai-mot'; document.body.appendChild(d);
      window.__l = []; window.__fini = false;
      JF.effets.composer(d, 'STOP', c => window.__l.push(c), () => { window.__fini = true; });
    }""")
    # Le texte complet doit etre dans le DOM DES LE DEPART : seule l'opacite
    # anime. C'est ce qui permet au parcours de lire le mot sans attendre.
    await pg.wait_for_timeout(120)
    ctrl("le mot entier est dans le DOM tout de suite",
         (await pg.inner_text("#essai-mot")).replace("\n", "") == "STOP",
         repr(await pg.inner_text("#essai-mot")))
    await pg.wait_for_timeout(2200)
    ctrl("chaque lettre est annoncee", await pg.evaluate("window.__l.join('')") == "STOP",
         await pg.evaluate("window.__l.join('')"))
    ctrl("la fin est signalee", await pg.evaluate("window.__fini === true"))
    vues = await pg.evaluate("document.querySelectorAll('#essai-mot .lettre-mot.vue').length")
    ctrl("les 4 lettres sont revelees", vues == 4, str(vues))

    # ---------- echantillons ----------
    await pg.evaluate("JF.sons.demarrer()")
    await pg.wait_for_timeout(1400)
    prets = await pg.evaluate(
        "Object.keys(JF.sons.echantillons).filter(n => JF.sons.echantillonPret(n))")
    attendus = await pg.evaluate("Object.keys(JF.sons.echantillons)")
    ctrl(f"les {len(attendus)} echantillons se chargent", sorted(prets) == sorted(attendus),
         f"{len(prets)} sur {len(attendus)} : {prets}")

    # Un son long doit pouvoir etre coupe : counter.mp3 dure 8,1 s, plus que
    # les 10 dernieres secondes d'un dossier.
    ctrl("un echantillon long peut etre arrete",
         await pg.evaluate("(() => { JF.sons.bip('decompte'); return JF.sons.arreter('decompte'); })()"))

    # Aucun son ne doit jamais lever.
    for nom in ["ok", "ko", "notif", "lettre", "enveloppe",
                "clic", "celebration", "deception", "decompte", "tempsEcoule"]:
        await pg.evaluate(f"JF.sons.bip('{nom}')")
    await pg.wait_for_timeout(250)
    await pg.evaluate("JF.sons.toutArreter()")

    ctrl("aucune erreur JS", not err, str(err[:2]))


async def mouvement_reduit(nav):
    """« Mouvement reduit » doit SUPPRIMER l'animation, pas la ralentir."""
    print("\n--- mouvement reduit demande par le systeme ---")
    ctx = await nav.new_context(viewport={"width": 1280, "height": 720},
                                reduced_motion="reduce")
    pg = await ctx.new_page()
    await pg.goto((RACINE / "index.html").as_uri(), wait_until="load")
    await pg.wait_for_timeout(500)

    ctrl("le jeu detecte la preference", await pg.evaluate("JF.effets.reduit() === true"))

    await pg.evaluate("JF.effets.confettis({duree: 1200, nombre: 40})")
    await pg.wait_for_timeout(300)
    ctrl("aucun confetti n'est lance", await pg.locator("canvas.confettis").count() == 0)

    await pg.evaluate("""() => {
      const d = document.createElement('div');
      d.id = 'essai-mot2'; document.body.appendChild(d);
      window.__fini2 = false;
      JF.effets.composer(d, 'STOP', null, () => { window.__fini2 = true; });
    }""")
    await pg.wait_for_timeout(200)
    vues = await pg.evaluate("document.querySelectorAll('#essai-mot2 .lettre-mot.vue').length")
    ctrl("le mot est entier tout de suite, sans animation", vues == 4, str(vues))
    ctrl("la fin est signalee immediatement", await pg.evaluate("window.__fini2 === true"))
    await ctx.close()


async def main():
    proc, port = demarrer_serveur(RACINE)
    try:
        async with async_playwright() as pw:
            nav = await pw.chromium.launch(**options_lancement())
            ctx = await nav.new_context(viewport={"width": 1280, "height": 720})

            pg = await ctx.new_page()
            await pg.goto(f"http://127.0.0.1:{port}/index.html", wait_until="load")
            await verifier(pg, "servi en http")
            await pg.screenshot(path=str(OUT / "http.png"))
            await pg.close()

            pg2 = await ctx.new_page()
            await pg2.goto((RACINE / "index.html").as_uri(), wait_until="load")
            await verifier(pg2, "ouvert par file:// (le chemin du jour J)")
            await pg2.screenshot(path=str(OUT / "file.png"))
            await pg2.close()
            await ctx.close()

            await mouvement_reduit(nav)
            await nav.close()
    finally:
        arreter_serveur(proc)

    print("\nRESULTAT :", "TOUT PASSE" if ok else "ECHEC")
    return 0 if ok else 1


sys.exit(asyncio.run(main()))
