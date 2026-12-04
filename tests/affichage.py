"""Affichage sur tablette : 1024x768 (paysage) et 768x1024 (portrait).

Deux choses se verifient ici, sur TOUS les ecrans des deux jeux et sur les
deux variantes des Cyber Detectives :
- aucun debordement horizontal (rien a faire defiler lateralement) ;
- toutes les cibles tactiles font au moins 44 px.

Usage : python tests/affichage.py <dossier_projet> [dossier_captures]
"""
import asyncio
import os
import sys
from pathlib import Path

from playwright.async_api import async_playwright

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

RACINE = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
CAPTURES = Path(sys.argv[2]) if len(sys.argv) > 2 else None
if CAPTURES:
    CAPTURES.mkdir(parents=True, exist_ok=True)
URL = (RACINE / "index.html").as_uri()

VUES = [("paysage", 1024, 768), ("portrait", 768, 1024)]

# Chrome calcule les tailles en flottant : 44 px peut se lire 43.99999237.
TOLERANCE = 0.5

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


# Toutes les cibles tactiles visibles et leur taille reelle.
CIBLES = """() => {
  const sel = 'button, a.btn, a.lien, input, [data-act], [data-an], [data-jeu]';
  const out = [];
  for (const e of document.querySelectorAll(sel)) {
    const r = e.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;            // cache
    if (getComputedStyle(e).visibility === 'hidden') continue;
    if (e.closest('[hidden]')) continue;
    const mot = e.classList.contains('mot');                  // mot d'un texte : pas un bouton
    if (mot) continue;
    out.push({
      quoi: (e.tagName + '.' + (e.className || '').toString().split(' ').filter(Boolean).slice(0, 2).join('.')),
      texte: (e.textContent || e.value || '').trim().slice(0, 28),
      w: Math.round(r.width * 100) / 100,
      h: Math.round(r.height * 100) / 100
    });
  }
  return out;
}"""

DEBORDEMENT = """() => ({
  docW: document.documentElement.scrollWidth,
  vueW: document.documentElement.clientWidth,
  coupables: [...document.querySelectorAll('body *')]
    .filter(e => e.getBoundingClientRect().right > document.documentElement.clientWidth + 1)
    .slice(0, 5)
    .map(e => e.tagName + '.' + (e.className || '').toString().split(' ').filter(Boolean)[0]
              + ' (droite ' + Math.round(e.getBoundingClientRect().right) + 'px)')
})"""


async def verifier(pg, nom_vue, nom_ecran, capture=None):
    await pg.wait_for_timeout(250)
    d = await pg.evaluate(DEBORDEMENT)
    ctrl(f"{nom_vue} · {nom_ecran} : pas de debordement horizontal",
         d["docW"] <= d["vueW"] + 1,
         f"page {d['docW']}px pour {d['vueW']}px" + (f" — {d['coupables']}" if d["coupables"] else ""))

    cibles = await pg.evaluate(CIBLES)
    trop_petites = [c for c in cibles
                    if c["w"] < 44 - TOLERANCE or c["h"] < 44 - TOLERANCE]
    ctrl(f"{nom_vue} · {nom_ecran} : {len(cibles)} cibles tactiles >= 44 px",
         not trop_petites,
         "" if not trop_petites else "; ".join(
             f"{c['quoi']} « {c['texte']} » {c['w']}x{c['h']}" for c in trop_petites[:4]))

    if capture and CAPTURES:
        await pg.screenshot(path=str(CAPTURES / f"{capture}.png"), full_page=True)


async def parcourir(pg, nom_vue, variante):
    await pg.goto(URL + "#accueil")
    await pg.wait_for_timeout(300)
    await verifier(pg, nom_vue, "accueil", f"{nom_vue}-00-accueil")

    # ---- panneau animateur ----
    await pg.evaluate("JF.animateur.ouvrir()")
    await verifier(pg, nom_vue, "panneau animateur", f"{nom_vue}-01-animateur")
    await pg.click("[data-an=fermer]")

    # ---- Ma Journee 24h ----
    await pg.click(".c-journee")
    await pg.wait_for_timeout(150)
    await verifier(pg, nom_vue, "accueil + formulaire")
    await pg.fill("#ip", "Aya")
    await pg.click("#fp button[type=submit]")
    await pg.wait_for_timeout(300)
    await verifier(pg, nom_vue, "journee / repartir", f"{nom_vue}-02-repartir")
    await pg.click("[data-act=valider]")
    await verifier(pg, nom_vue, "journee / intro")
    await pg.click("[data-act=go]")
    for _ in range(40):
        await pg.wait_for_timeout(250)
        if await pg.locator(".notif").count():
            break
    await verifier(pg, nom_vue, "journee / devoirs + notification", f"{nom_vue}-03-devoirs")
    await pg.evaluate("JF.JOURNEE.devoirs.duree = 1")
    await pg.wait_for_timeout(1600)
    await verifier(pg, nom_vue, "journee / bilan", f"{nom_vue}-04-bilan")

    # ---- Cyber Detectives ----
    await pg.goto(URL + "#accueil")
    await pg.wait_for_timeout(250)
    await pg.evaluate(f"JF.Detective.forcerVariante({variante})")
    # cette passe mesure les ecrans des ANCIENNES variantes, qui ne sont plus
    # sur l'accueil : on y entre par leur route.
    await pg.goto(URL + "#detective-variantes")
    await pg.wait_for_timeout(250)
    await pg.fill("#ip", "Les Limiers du 225")
    await pg.click("#fp button[type=submit]")
    await pg.wait_for_timeout(300)
    await verifier(pg, nom_vue, f"detective v{variante} / intro", f"{nom_vue}-05-det-intro-v{variante}")
    await pg.click("[data-act=go]")

    plan = await pg.evaluate("""() => {
      const D = JF.DETECTIVE, t = JF.Detective.variantes();
      return D.dossiers.map((d, i) => {
        const v = d.variantes[t[i]];
        const o = { type: d.type, titre: v.titre };
        if (d.type === 'indices') o.indices = v.corps.map((c, k) => (typeof c === 'object' ? k : -1)).filter(k => k >= 0);
        if (d.type === 'dialogue') o.bonnes = v.etapes.map(e => e.choix.findIndex(c => c.ok));
        if (d.type === 'profil') o.dangers = v.elements.filter(e => e.danger).map(e => e.id);
        if (d.type === 'ordre') o.ordre = v.actions.filter(a => a.rang).sort((a, b) => a.rang - b.rang).map(a => a.id);
        return o;
      });
    }""")

    for i, d in enumerate(plan):
        await verifier(pg, nom_vue, f"detective v{variante} / dossier {i + 1} ({d['type']})",
                       f"{nom_vue}-06-det-d{i + 1}-v{variante}")
        if d["type"] == "indices":
            for k in d["indices"]:
                await pg.locator(f".mot[data-k='{k}']").first.click()
            await pg.click("[data-act=valider]")
        elif d["type"] == "dialogue":
            for choix in d["bonnes"]:
                await pg.click(f"[data-act=choix][data-i='{choix}']")
                await pg.wait_for_timeout(100)
                await pg.click("[data-act=suite]")
        elif d["type"] == "profil":
            for e in d["dangers"]:
                await pg.click(f"[data-act=pz][data-id={e}]")
            await pg.click("[data-act=valider]")
        elif d["type"] == "ordre":
            for a in d["ordre"]:
                await pg.click(f"[data-act=action][data-id={a}]")
            await pg.click("[data-act=valider]")
        await pg.wait_for_timeout(200)
        await verifier(pg, nom_vue, f"detective v{variante} / correction {i + 1}",
                       f"{nom_vue}-07-det-corr{i + 1}-v{variante}")
        await pg.click("[data-act=suivant]")
        await pg.wait_for_timeout(250)

    await verifier(pg, nom_vue, f"detective v{variante} / enveloppe finale",
                   f"{nom_vue}-08-final-v{variante}")
    tuiles = await pg.eval_on_selector_all(".tuile", "els=>els.map(e=>e.textContent)")
    for l in "STOP":
        await pg.click(f".tuile[data-i='{tuiles.index(l)}']")
    await pg.wait_for_timeout(250)
    await pg.click("[data-act=fin]")
    await verifier(pg, nom_vue, f"detective v{variante} / rang et reflexes",
                   f"{nom_vue}-09-reflexes-v{variante}")

    await pg.goto(URL + "#classement")
    await pg.wait_for_timeout(300)
    await verifier(pg, nom_vue, "classement", f"{nom_vue}-10-classement")
    await pg.evaluate("JF.Detective.forcerVariante(null)")


async def main():
    async with async_playwright() as p:
        lancement = {"args": ["--no-sandbox"]}
        c = chrome()
        if c:
            lancement["executable_path"] = c
        b = await p.chromium.launch(**lancement)
        erreurs = []
        for nom, w, h in VUES:
            for variante in (0, 1):
                print(f"\n### {nom} {w}x{h} — variante {variante}")
                pg = await b.new_page(viewport={"width": w, "height": h})
                pg.on("pageerror", lambda e: erreurs.append(str(e)))
                await parcourir(pg, nom, variante)
                await pg.close()
        ctrl("aucune erreur JS", not erreurs, str(erreurs))
        await b.close()

    print("\nRESULTAT :", "TOUT PASSE" if etat["ok"] else "ECHEC")
    sys.exit(0 if etat["ok"] else 1)


asyncio.run(main())
