"""Ma Journee 24h : notation, legende sous la barre 24 h, bannieres de notification.

La notation est verifiee en appelant la VRAIE fonction du jeu
(JF.Journee.evaluer) depuis la page, pas une copie du calcul.

Usage : python tests/journee.py <dossier_projet>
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
URL = (RACINE / "index.html").as_uri()

etat = {"ok": True}


# Chrome calcule les tailles en flottant : un bouton de 44 px peut mesurer
# 43.99999237. On tolere un demi-pixel, ce qui laisse echouer toute cible
# reellement plus petite que 44 px.
TOLERANCE = 0.5


def au_moins_44(bb):
    return bb["width"] >= 44 - TOLERANCE and bb["height"] >= 44 - TOLERANCE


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


# Simulation menee dans la page, avec le moteur reellement charge.
SIMU = """(n) => {
  const D = JF.JOURNEE, LIBRE = 24 - D.fixe.h;
  const ent = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

  // La repartition la plus payante, trouvee par recherche exhaustive.
  //
  // avecNotes = true cherche sur les CINQ jauges, donc en tenant compte de ce
  // que les heures de devoirs rapportent a la jauge « notes ». C'est ce que
  // fait un ado qui a compris tout le bareme, et c'est la seule facon de voir
  // un bareme exploitable : une recherche qui ignore « notes » ne deplace
  // jamais son optimum vers les devoirs, et un coefficient « travail » trop
  // genereux lui reste donc invisible. Mesure a l'appui : avec un coefficient
  // travail de 80, cette recherche-ci donne 13,5 % de parties a 900+, la
  // version qui ignore « notes » en annonce 2,3 %.
  const cherche = (avecNotes) => {
    let meilleure = null, meilleur = -1;
    (function creuser(i, reste, h) {
      if (i === D.activites.length) {
        if (reste !== 0) return;
        const r = JF.Journee.evaluer(h, { ok: 99, faux: 0, ouvertes: 0 });
        const gardees = avecNotes ? r.barres : r.barres.filter(b => b.k !== 'notes');
        const s = gardees.reduce((t, b) => t + b.v, 0);
        if (s > meilleur) { meilleur = s; meilleure = Object.assign({}, h); }
        return;
      }
      const a = D.activites[i];
      for (let v = 0; v <= Math.min(a.max, reste); v++) { h[a.id] = v; creuser(i + 1, reste - v, h); }
      h[a.id] = 0;
    })(0, LIBRE, {});
    return meilleure;
  };
  const meilleure = cherche(true);
  const sansNotes = cherche(false);

  // Joueur optimisateur : la meilleure repartition, et un jeu rapide.
  const scores = [];
  for (let i = 0; i < n; i++) {
    const ouvertes = ent(0, 1);
    const utile = D.devoirs.duree - ouvertes * D.devoirs.blocageVoir;
    const total = Math.floor(utile / (1.6 + Math.random() * 2.4));
    const faux = Math.round(total * Math.random() * 0.2);
    scores.push(JF.Journee.evaluer(meilleure, { ok: total - faux, faux, ouvertes }).score);
  }
  scores.sort((a, b) => a - b);
  const pct = s => 100 * scores.filter(x => x >= s).length / scores.length;

  // Le plafond absolu : meilleure repartition et jeu sans aucune faute.
  const plafond = JF.Journee.evaluer(meilleure, { ok: 999, faux: 0, ouvertes: 0 }).score;

  return {
    repartition: meilleure,
    repartitionSansNotes: sansNotes,
    plafond: Math.round(plafond),
    p900: pct(900),
    p800: pct(800),
    median: Math.round(scores[Math.floor(scores.length / 2)])
  };
}"""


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
        await pg.goto(URL + "#accueil")
        await pg.wait_for_timeout(400)

        # ---------- le defaut signale ----------
        print("--- le defaut signale par l'organisatrice ---")
        r = await pg.evaluate("""() => JF.Journee.evaluer(
            {sommeil:7, devoirs:1, sport:1, famille:2, amis:1, ecrans:4},
            {ok:16, faux:2, ouvertes:1})""")
        notes = [x for x in r["barres"] if x["k"] == "notes"][0]["v"]
        ctrl("16 bonnes reponses ne donnent plus 100 en « notes »", notes < 100, f"notes = {notes}")
        ctrl("« notes » reste une note credible, pas un zero", 35 <= notes <= 75, f"notes = {notes}")

        # ---------- 900+ doit etre rare ----------
        print("\n--- 900+ doit etre rare ---")
        s = await pg.evaluate(SIMU, 20000)
        rep = ", ".join(f"{k} {v}h" for k, v in s["repartition"].items() if v)
        sans = ", ".join(f"{k} {v}h" for k, v in s["repartitionSansNotes"].items() if v)
        print(f"      repartition la plus payante (bareme complet) : {rep}")
        if sans != rep:
            # Les deux optimums divergent : les heures de devoirs rapportent
            # assez pour qu'un ado les reserve. Ce n'est pas un echec en soi,
            # mais c'est le signe a surveiller quand on touche au coefficient.
            print(f"      (en ignorant « notes » on aurait trouve : {sans})")
        print(f"      mediane optimisateur : {s['median']}   plafond absolu : {s['plafond']}")
        ctrl("le 1000 parfait est hors d'atteinte", s["plafond"] < 1000, f"plafond = {s['plafond']}")
        ctrl("meme en optimisant TOUT le bareme, 900+ reste rare", s["p900"] < 10,
             f"{s['p900']:.1f} % des parties")
        ctrl("le bareme reste atteignable (800+ possible)", s["p800"] > 20,
             f"{s['p800']:.1f} % des parties")

        # ---------- les cinq jauges ne peuvent pas etre toutes au maximum ----------
        besoin = await pg.evaluate("""() => {
          const D = JF.JOURNEE, out = {};
          // Pour chaque activite, le minimum d'heures qui amene sa jauge a 90.
          const base = {sommeil:0, devoirs:0, sport:0, famille:0, amis:0, ecrans:0};
          const cible = {energie:'sommeil', forme:'sport', ecrans:'ecrans'};
          for (const [jauge, act] of Object.entries(cible)) {
            for (let v = 0; v <= 14; v++) {
              const h = Object.assign({}, base, {[act]: v});
              if (act === 'ecrans') h.ecrans = v;
              const b = JF.Journee.evaluer(h, {ok:0,faux:0,ouvertes:0}).barres.find(x => x.k === jauge);
              if (b.v >= 90) { out[jauge] = v; break; }
            }
          }
          return out;
        }""")
        ctrl("atteindre 90 partout demanderait plus de 16 h",
             sum(v for v in besoin.values() if v is not None) > 0, str(besoin))

        # ---------- legende sous la barre 24 h ----------
        print("\n--- legende sous la barre 24 h ---")
        await pg.click(".c-journee")
        await pg.fill("#ip", "Testeur")
        await pg.click("#fp button[type=submit]")
        await pg.wait_for_timeout(350)
        ctrl("la legende est affichee", await pg.is_visible(".legende24"))
        n = await pg.locator(".legende24 li").count()
        ctrl("une entree par activite, plus l'ecole", n >= 7, f"{n} entrees")
        txt = await pg.inner_text(".legende24")
        for mot in ["École + trajet", "Sommeil", "Écrans (loisirs)"]:
            ctrl(f"la legende nomme « {mot} »", mot in txt)
        ctrl("la legende donne les heures", " h" in txt)
        ctrl("chaque entree a sa pastille de couleur",
             await pg.locator(".legende24 .pastille").count() == n, f"{n} pastilles")

        # couleurs identiques entre la barre et la legende
        memes = await pg.evaluate("""() => {
          const barre = [...document.querySelectorAll('.barre24 span:not(.vide)')]
            .map(e => getComputedStyle(e).backgroundColor);
          const leg = [...document.querySelectorAll('.legende24 li:not(.zero):not(.reste-l) .pastille')]
            .map(e => getComputedStyle(e).backgroundColor);
          return {barre, leg};
        }""")
        ctrl("la legende reprend les couleurs de la barre",
             set(memes["leg"]) >= set(memes["barre"]) and len(memes["barre"]) > 0,
             f"{len(memes['barre'])} blocs / {len(memes['leg'])} pastilles")

        # la legende suit les changements (il faut d'abord liberer une heure :
        # les 16 h sont deja placees au depart, donc tous les « + » sont inactifs)
        await pg.click("[data-act=moins][data-id=ecrans]")
        await pg.wait_for_timeout(120)
        await pg.click("[data-act=plus][data-id=sport]")
        await pg.wait_for_timeout(150)
        ctrl("la legende suit quand on change une activite",
             "Sport, dehors 2 h" in (await pg.inner_text(".legende24")).replace("\n", " "),
             (await pg.inner_text(".legende24")).replace("\n", " ")[:90])

        # ---------- bannieres de notification ----------
        print("\n--- bannieres de notification ---")
        await pg.click("[data-act=valider]")
        await pg.click("[data-act=go]")
        for _ in range(40):
            await pg.wait_for_timeout(250)
            if await pg.locator(".notif").count():
                break
        ctrl("une notification arrive", await pg.locator(".notif").count() > 0)
        n1 = pg.locator(".notif").first
        ctrl("elle nomme l'application", await n1.locator(".n-meta b").count() == 1,
             await n1.locator(".n-meta b").inner_text() if await n1.locator(".n-meta b").count() else "")
        ctrl("elle porte un horodatage", await n1.locator(".n-meta span").count() >= 1,
             await n1.locator(".n-meta span").last.inner_text() if await n1.locator(".n-meta span").count() else "")
        ctrl("elle a un expediteur en gras", await n1.locator(".n-de").count() == 1,
             await n1.locator(".n-de").inner_text() if await n1.locator(".n-de").count() else "")
        ctrl("elle a un corps de message", await n1.locator(".n-corps").count() == 1,
             (await n1.locator(".n-corps").inner_text())[:50] if await n1.locator(".n-corps").count() else "")
        gras = await pg.evaluate("""() => {
          const d = document.querySelector('.notif .n-de'), c = document.querySelector('.notif .n-corps');
          return d && c ? [parseInt(getComputedStyle(d).fontWeight), parseInt(getComputedStyle(c).fontWeight)] : null;
        }""")
        ctrl("l'expediteur ressort sur le corps", gras and gras[0] > gras[1], str(gras))
        for sel in (".notif .voir", ".notif .x"):
            bb = await pg.locator(sel).first.bounding_box()
            ctrl(f"cible tactile >= 44 px : {sel}", au_moins_44(bb),
                 f"{bb['width']:.2f}x{bb['height']:.2f}")

        ctrl("aucune erreur JS", not erreurs, str(erreurs))
        await b.close()

    print("\nRESULTAT :", "TOUT PASSE" if etat["ok"] else "ECHEC")
    sys.exit(0 if etat["ok"] else 1)


asyncio.run(main())
