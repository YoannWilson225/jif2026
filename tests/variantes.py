"""Cyber Detectives : deux variantes par dossier, tirees au hasard.

Ce qui doit tenir :
- deux equipes voisines ne doivent pas tomber sur la meme combinaison ;
- les deux variantes d'un dossier doivent avoir la meme mecanique et le meme
  poids, sinon le classement ne compare plus rien ;
- le mot final STOP et les 5 reflexes cyber doivent rester intacts.

Usage : python tests/variantes.py <dossier_projet>
"""
import asyncio
import os
import re
import sys
from collections import Counter
from pathlib import Path

from playwright.async_api import async_playwright

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

RACINE = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
URL = (RACINE / "index.html").as_uri()

# Repris tels quels du document JIF 2026 : ils ne doivent pas bouger.
REFLEXES = [
    "Je ne clique pas trop vite.",
    "Je vérifie qui m'écrit.",
    "Je garde mes codes secrets.",
    "Je règle qui voit mes photos et mes informations.",
    "J'alerte un adulte de confiance.",
]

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

        D = await pg.evaluate("JF.DETECTIVE")

        # ---------- ce qui ne doit pas bouger ----------
        print("--- le mot final et les reflexes restent intacts ---")
        ctrl("le mot final est STOP", D["final"]["mot"] == "STOP", D["final"]["mot"])
        lettres = [d["lettre"] for d in D["dossiers"]]
        ctrl("les 4 lettres permettent de former STOP",
             sorted(lettres) == sorted("STOP"), "".join(lettres))
        ctrl("il y a exactement 5 reflexes cyber", len(D["reflexes"]) == 5, str(len(D["reflexes"])))
        ctrl("les 5 reflexes sont inchanges", D["reflexes"] == REFLEXES,
             "" if D["reflexes"] == REFLEXES else str(D["reflexes"]))
        ctrl("les rangs d'equipe sont inchanges", len(D["rangs"]) == 3)

        # ---------- deux variantes par dossier ----------
        print("\n--- deux variantes par dossier ---")
        for i, d in enumerate(D["dossiers"]):
            n = len(d["variantes"])
            ctrl(f"dossier {i + 1} ({d['lettre']}) a au moins 2 variantes", n >= 2,
                 " / ".join(v["titre"] for v in d["variantes"]))

        # ---------- meme mecanique, meme poids ----------
        print("\n--- meme mecanique et meme poids entre variantes ---")
        for i, d in enumerate(D["dossiers"]):
            vs = d["variantes"]
            titres = [v["titre"] for v in vs]
            ctrl(f"dossier {i + 1} : les titres sont distincts", len(set(titres)) == len(titres), str(titres))
            ctrl(f"dossier {i + 1} : la lettre est portee par le dossier, pas la variante",
                 all("lettre" not in v for v in vs))
            ctrl(f"dossier {i + 1} : les points sont portes par le dossier",
                 "points" in d and all("points" not in v for v in vs))

            if d["type"] == "indices":
                n = [len([c for c in v["corps"] if isinstance(c, dict)]) for v in vs]
                ctrl(f"dossier {i + 1} : meme nombre d'indices a trouver", len(set(n)) == 1, str(n))
                for v in vs:
                    for c in v["corps"]:
                        if isinstance(c, dict):
                            ctrl(f"  « {c['t'][:28]}… » a son explication", bool(c.get("i")))
            elif d["type"] == "dialogue":
                n = [len(v["etapes"]) for v in vs]
                ctrl(f"dossier {i + 1} : meme nombre de messages", len(set(n)) == 1, str(n))
                for v in vs:
                    for e in v["etapes"]:
                        bons = [c for c in e["choix"] if c["ok"]]
                        ctrl(f"  « {e['msg'][:28]}… » a exactement une bonne reponse",
                             len(bons) == 1, f"{len(bons)} bonnes")
                        ctrl(f"  … et toutes ses options sont expliquees",
                             all(c.get("i") for c in e["choix"]))
            elif d["type"] == "profil":
                dang = [len([e for e in v["elements"] if e["danger"]]) for v in vs]
                sains = [len([e for e in v["elements"] if not e["danger"]]) for v in vs]
                ctrl(f"dossier {i + 1} : meme nombre d'infos dangereuses", len(set(dang)) == 1, str(dang))
                ctrl(f"dossier {i + 1} : meme nombre d'infos sans risque", len(set(sains)) == 1, str(sains))
                for v in vs:
                    ids = [e["id"] for e in v["elements"]]
                    ctrl(f"  identifiants uniques dans « {v['titre']} »", len(set(ids)) == len(ids))
                    ctrl(f"  les deux zones bio et post sont utilisees",
                         {e["zone"] for e in v["elements"]} == {"bio", "post"})
            elif d["type"] == "ordre":
                for v in vs:
                    rangs = sorted(a["rang"] for a in v["actions"] if a["rang"])
                    pieges = [a for a in v["actions"] if not a["rang"]]
                    ctrl(f"  « {v['titre']} » : 4 actions ordonnees 1 a 4", rangs == [1, 2, 3, 4], str(rangs))
                    ctrl(f"  « {v['titre']} » : exactement 2 pieges", len(pieges) == 2, str(len(pieges)))
                    ctrl(f"  « {v['titre']} » : chaque piege est explique",
                         all(a.get("i") for a in pieges))
                    ctrl(f"  « {v['titre']} » : un bilan est fourni", bool(v.get("bilan")))

        # ---------- numeros fictifs ----------
        print("\n--- numeros et sites fictifs ---")
        import json
        brut = json.dumps(D, ensure_ascii=False)
        # Un numero ivoirien complet non masque ressemblerait a 10 chiffres d'affilee.
        suspects = re.findall(r"(?<!\d)(?:\+225[\s\d]{10,}|0\d[\s]?\d{2}[\s]?\d{2}[\s]?\d{2}[\s]?\d{2})(?!\d)", brut)
        vrais = [n for n in suspects if "*" not in n]
        ctrl("aucun numero de telephone complet", not vrais, str(vrais))
        liens = re.findall(r"https?://\S+", brut)
        ctrl("aucun lien cliquable vers un vrai site", not liens, str(liens))

        # ---------- le tirage est bien aleatoire ----------
        print("\n--- deux equipes voisines n'ont pas les memes dossiers ---")
        combos = await pg.evaluate("""(n) => {
          const out = [];
          const racine = document.createElement('div');
          document.body.appendChild(racine);
          JF.Detective.forcerVariante(null);
          for (let i = 0; i < n; i++) {
            JF.Detective.start(racine);
            out.push(JF.Detective.variantes().join(''));
            JF.Detective.stop();
          }
          racine.remove();
          return out;
        }""", 400)
        distinctes = Counter(combos)
        ctrl("le tirage change d'une partie a l'autre", len(distinctes) > 1,
             f"{len(distinctes)} combinaisons differentes sur 400 parties")
        attendu = 1
        for d in D["dossiers"]:
            attendu *= len(d["variantes"])
        ctrl("toutes les combinaisons possibles sortent", len(distinctes) == attendu,
             f"{len(distinctes)} / {attendu}")
        for i in range(len(D["dossiers"])):
            vus = {c[i] for c in combos}
            ctrl(f"dossier {i + 1} : les deux variantes sortent", len(vus) >= 2, str(sorted(vus)))
        # Deux equipes voisines : la probabilite de tomber sur la meme combinaison
        paires = sum(v * (v - 1) for v in distinctes.values())
        total = len(combos) * (len(combos) - 1)
        ctrl("deux equipes voisines ont rarement les memes dossiers",
             paires / total < 0.25, f"{100 * paires / total:.1f} % de chances")

        # ---------- la variante tiree est bien celle affichee ----------
        print("\n--- la partie joue bien la variante tiree ---")
        for v in (0, 1):
            await pg.goto(URL + "#accueil")
            await pg.wait_for_timeout(250)
            await pg.evaluate(f"JF.Detective.forcerVariante({v})")
            # les anciennes variantes ne sont plus sur l'accueil : on passe par leur route
            await pg.goto(URL + "#detective-variantes")
            await pg.wait_for_timeout(250)
            await pg.fill("#ip", f"Equipe {v}")
            await pg.click("#fp button[type=submit]")
            await pg.wait_for_timeout(300)
            intro = await pg.inner_text(".liste-dos")
            attendus = [d["variantes"][v]["titre"] for d in D["dossiers"]]
            ctrl(f"variante {v} : l'intro annonce les bons dossiers",
                 all(t in intro for t in attendus), intro.replace("\n", " · ")[:95])
            await pg.click("[data-act=go]")
            await pg.wait_for_timeout(300)
            ctrl(f"variante {v} : le dossier 1 ouvre le bon scenario",
                 attendus[0] in await pg.inner_text(".hud-t"), await pg.inner_text(".hud-t"))
        await pg.evaluate("JF.Detective.forcerVariante(null)")

        ctrl("aucune erreur JS", not erreurs, str(erreurs))
        await b.close()

    print("\nRESULTAT :", "TOUT PASSE" if etat["ok"] else "ECHEC")
    sys.exit(0 if etat["ok"] else 1)


asyncio.run(main())
