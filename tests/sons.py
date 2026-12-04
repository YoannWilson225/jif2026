"""Sons et vibrations.

On ne peut pas ecouter depuis un test : on instrumente donc Web Audio et
navigator.vibrate avant le chargement de la page, et on observe ce qui est
reellement emis (combien d'oscillateurs, a quelles frequences) a chaque
moment de jeu. Un son « branche » mais jamais declenche se verrait ici.

Usage : python tests/sons.py <dossier_projet>
"""
import asyncio
import os
import re
import sys
from pathlib import Path

from playwright.async_api import async_playwright

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

RACINE = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
URL = (RACINE / "index.html").as_uri()

etat = {"ok": True}

INSTRUMENT = """
window.__sons = { osc: [], vib: [], ctx: 0 };
(function () {
  var AC = window.AudioContext || window.webkitAudioContext;
  if (AC) {
    var creer = AC.prototype.createOscillator;
    AC.prototype.createOscillator = function () {
      window.__sons.ctx++;
      var o = creer.call(this);
      var svat = o.frequency.setValueAtTime.bind(o.frequency);
      o.frequency.setValueAtTime = function (v, t) {
        window.__sons.osc.push(Math.round(v));
        return svat(v, t);
      };
      return o;
    };
  }
  // navigator.vibrate n'existe pas sur un Chrome de bureau : on le pose pour
  // verifier que le jeu l'appelle bien quand il est disponible.
  try {
    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      value: function (p) { window.__sons.vib.push(p); return true; }
    });
  } catch (e) {}
})();
"""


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


async def vider(pg):
    await pg.evaluate("window.__sons.osc = []; window.__sons.vib = [];")


async def releve(pg):
    await pg.wait_for_timeout(250)
    return await pg.evaluate("({osc: window.__sons.osc.slice(), vib: window.__sons.vib.slice()})")


async def main():
    async with async_playwright() as p:
        lancement = {"args": ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"]}
        c = chrome()
        if c:
            lancement["executable_path"] = c
        b = await p.chromium.launch(**lancement)
        ctx = await b.new_context(viewport={"width": 1024, "height": 768})
        await ctx.add_init_script(INSTRUMENT)
        pg = await ctx.new_page()
        erreurs = []
        externes = []
        pg.on("pageerror", lambda e: erreurs.append(str(e)))
        pg.on("request", lambda r: externes.append(r.url) if not r.url.startswith(("file://", "data:", "blob:")) else None)

        # ---------- le bouton ----------
        print("--- bouton de coupure ---")
        await pg.goto(URL + "#accueil")
        await pg.wait_for_timeout(400)
        ctrl("le bouton son est dans l'en-tete", await pg.is_visible("#son"))
        bb = await pg.locator("#son").bounding_box()
        # Chrome calcule en flottant : 44 px peut se lire 43.99999237.
        ctrl("cible tactile d'au moins 44 px", bb["width"] >= 43.5 and bb["height"] >= 43.5,
             f"{bb['width']:.2f}x{bb['height']:.2f} px")
        ctrl("le son est actif par defaut", await pg.evaluate("JF.sons.allume()"))

        # ---------- jeu 1 : bonne reponse, erreur, notification ----------
        print("\n--- Ma Journee 24h ---")
        await pg.click(".c-journee")
        await pg.fill("#ip", "Testeur")
        await pg.click("#fp button[type=submit]")
        await pg.wait_for_timeout(300)
        await pg.click("[data-act=valider]")
        await pg.click("[data-act=go]")

        # La notification se mesure EN PREMIER, a son echeance naturelle (la
        # premiere est planifiee en dur a 1,2 s).
        await vider(pg)
        aigus = []
        for _ in range(40):
            await pg.wait_for_timeout(250)
            osc = await pg.evaluate("window.__sons.osc.slice()")
            aigus = [f for f in osc if f >= 1000]
            if len(aigus) >= 2:
                break
        ctrl("notification : un ding a deux tons aigus", len(aigus) >= 2, f"{aigus} Hz")

        # Pour mesurer proprement les sons de reponse, il faut qu'aucune notif ne
        # tombe au milieu. Allonger l'intervalle ne suffit pas : la prochaine notif
        # est deja planifiee. On passe donc par la pause, qui annule la
        # planification en cours, et la reprise replanifie avec la nouvelle valeur.
        await pg.evaluate("JF.Journee.pause();"
                          "JF.JOURNEE.devoirs.intervalleBase = 9999;"
                          "JF.JOURNEE.devoirs.intervalleMin = 9999;"
                          "JF.Journee.reprendre();"
                          "document.querySelectorAll('.notif').forEach(function (n) { n.remove(); });")
        await pg.wait_for_timeout(300)

        def resoudre(q):
            """Le jeu n'affiche que « a × b = ? » ou « a + b = ? » : on lit les
            deux entiers et l'operateur, sans evaluer de chaine."""
            m = re.fullmatch(r"\s*(\d+)\s*([×+])\s*(\d+)\s*=\s*\?\s*", q)
            if not m:
                raise AssertionError(f"question inattendue : {q!r}")
            g, op, d = int(m.group(1)), m.group(2), int(m.group(3))
            return g * d if op == "×" else g + d

        async def repondre(juste):
            q = await pg.inner_text("#question")
            bonne = resoudre(q)
            sel = f".rep[data-v='{bonne}']" if juste else f".rep:not([data-v='{bonne}'])"
            await pg.locator(sel).first.click()

        await vider(pg)
        await repondre(True)
        r = await releve(pg)
        ctrl("bonne reponse : deux notes qui montent", len(r["osc"]) == 2 and r["osc"][1] > r["osc"][0],
             f"{r['osc']} Hz")
        ctrl("bonne reponse : vibration courte", r["vib"] == [18], str(r["vib"]))

        await vider(pg)
        await repondre(False)
        r = await releve(pg)
        ctrl("erreur : une note basse", len(r["osc"]) == 1 and r["osc"][0] < 400, f"{r['osc']} Hz")
        ctrl("erreur : vibration en trois temps", r["vib"] == [[38, 42, 38]], str(r["vib"]))

        # ---------- jeu 2 : lettre gagnee, enveloppe ouverte ----------
        print("\n--- Cyber Detectives ---")
        await pg.goto(URL + "#accueil")
        await pg.wait_for_timeout(250)
        # les .mot cliquables sont ceux des anciennes variantes ; la version
        # officielle emet les memes sons par JF.sons.bip().
        await pg.goto(URL + "#detective-variantes")
        await pg.wait_for_timeout(250)
        await pg.fill("#ip", "Equipe Son")
        await pg.click("#fp button[type=submit]")
        await pg.wait_for_timeout(300)
        await pg.click("[data-act=go]")
        await pg.wait_for_timeout(300)

        await vider(pg)
        await pg.locator(".mot[data-k='1']").first.click()
        r = await releve(pg)
        ctrl("indice trouve : son de bonne reponse", len(r["osc"]) == 2, f"{r['osc']} Hz")

        await vider(pg)
        await pg.locator(".mot[data-k='0']").first.click()
        r = await releve(pg)
        ctrl("mot a cote : son d'erreur", len(r["osc"]) == 1 and r["osc"][0] < 400, f"{r['osc']} Hz")

        await vider(pg)
        await pg.click("[data-act=valider]")
        r = await releve(pg)
        ctrl("lettre gagnee : arpege de trois notes qui montent",
             len(r["osc"]) == 3 and r["osc"] == sorted(r["osc"]), f"{r['osc']} Hz")
        ctrl("lettre gagnee : vibration en trois temps", r["vib"] == [[26, 36, 26]], str(r["vib"]))

        # on file jusqu'a l'enveloppe finale
        for _ in range(3):
            await pg.click("[data-act=suivant]")
            await pg.wait_for_timeout(250)
            await pg.evaluate("JF.animateur.ouvrir()")
            await pg.click("[data-an=suivant]")
            await pg.wait_for_timeout(250)
            await pg.click("[data-an=fermer]")
            await pg.wait_for_timeout(200)
        await pg.click("[data-act=suivant]")
        await pg.wait_for_timeout(400)
        ctrl("on est bien sur l'enveloppe finale", await pg.locator(".tuile").count() == 4,
             f"{await pg.locator('.tuile').count()} tuiles")

        tuiles = await pg.eval_on_selector_all(".tuile", "els=>els.map(e=>e.textContent)")
        await vider(pg)
        for l in "OPST":                      # un mot faux d'abord
            await pg.click(f".tuile[data-i='{tuiles.index(l)}']")
        r = await releve(pg)
        ctrl("mot faux : son d'erreur", len(r["osc"]) == 1 and r["osc"][0] < 400, f"{r['osc']} Hz")

        await vider(pg)
        for l in "STOP":
            await pg.click(f".tuile[data-i='{tuiles.index(l)}']")
        r = await releve(pg)
        ctrl("enveloppe ouverte : petite fanfare", len(r["osc"]) >= 5, f"{r['osc']} Hz")
        ctrl("enveloppe ouverte : vibration la plus longue", r["vib"] == [[34, 44, 34, 44, 70]], str(r["vib"]))

        # ---------- couper le son ----------
        print("\n--- couper le son ---")
        await pg.goto(URL + "#accueil")
        await pg.wait_for_timeout(300)
        await pg.click("#son")
        await pg.wait_for_timeout(200)
        ctrl("le bouton coupe bien le son", not await pg.evaluate("JF.sons.allume()"))
        ctrl("l'icone change", await pg.inner_text("#son") == "🔇", await pg.inner_text("#son"))
        ctrl("l'etat est annonce aux lecteurs d'ecran",
             await pg.get_attribute("#son", "aria-pressed") == "true")

        await pg.click(".c-journee")
        await pg.fill("#ip", "Muet")
        await pg.click("#fp button[type=submit]")
        await pg.wait_for_timeout(300)
        await pg.click("[data-act=valider]")
        # Les notifications sont ecartees le temps de mesurer les sons de reponse :
        # une notif qui tombe au milieu ajoute ses deux notes au releve et rend la
        # mesure illisible. La premiere notif est planifiee en dur a 1,2 s, on la
        # laisse passer avant de commencer.
        await pg.evaluate("JF.JOURNEE.devoirs.intervalleBase = 9999;"
                          "JF.JOURNEE.devoirs.intervalleMin = 9999;")
        await pg.click("[data-act=go]")
        await pg.wait_for_timeout(2200)
        await vider(pg)
        await repondre(True)
        await repondre(False)
        for _ in range(24):
            await pg.wait_for_timeout(250)
            if await pg.locator(".notif").count():
                break
        r = await releve(pg)
        ctrl("son coupe : plus aucun oscillateur", r["osc"] == [], f"{r['osc']}")
        ctrl("son coupe : plus aucune vibration", r["vib"] == [], f"{r['vib']}")

        await pg.goto(URL + "#accueil")
        await pg.wait_for_timeout(400)
        ctrl("la coupure survit au rechargement", not await pg.evaluate("JF.sons.allume()"))
        ctrl("l'icone est juste au rechargement", await pg.inner_text("#son") == "🔇")

        await pg.click("#son")
        await pg.wait_for_timeout(200)
        ctrl("on peut remettre le son", await pg.evaluate("JF.sons.allume()"))

        print(f"\n  requetes externes : {sorted(set(externes)) or 'aucune'}")
        ctrl("aucun fichier audio externe", not externes, str(sorted(set(externes))))
        ctrl("aucune erreur JS", not erreurs, str(erreurs))
        await b.close()

    print("\nRESULTAT :", "TOUT PASSE" if etat["ok"] else "ECHEC")
    sys.exit(0 if etat["ok"] else 1)


asyncio.run(main())
