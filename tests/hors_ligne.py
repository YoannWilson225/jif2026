"""Le controle qui compte : on installe le service worker, on COUPE le serveur,
puis on recharge. Le jeu doit s'afficher et rester jouable."""
import asyncio, os, sys, socket, time
from pathlib import Path
from playwright.async_api import async_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
from outils_test import demarrer_serveur, arreter_serveur, options_lancement

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

RACINE = Path(sys.argv[1]).resolve()
PORT = None


def fichiers_du_sw(racine):
    """La liste de precache, LUE dans sw.js et jamais recopiee ici : si on
    ajoute un fichier au jeu sans l'ajouter a sw.js, ce test ne s'en apercoit
    pas, mais si sw.js le promet et ne le met pas en cache, il tombe."""
    s = (racine / "sw.js").read_text(encoding="utf-8")
    bloc = s.split("var FICHIERS = [", 1)[1].split("];", 1)[0]
    noms = [l.strip().strip("',\"") for l in bloc.splitlines()
            if l.strip().startswith(("'", '"'))]
    return [n.replace("./", "/", 1) for n in noms]

async def main():
    global PORT
    srv, PORT = demarrer_serveur(RACINE)
    ok = True
    def ctrl(n, c, d=""):
        nonlocal ok; ok = ok and c
        print(f"  [{'OK ' if c else 'KO '}] {n}{(' — '+str(d)) if d else ''}")
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(**options_lancement())
            ctx = await b.new_context(viewport={"width": 1024, "height": 768})
            pg = await ctx.new_page()
            erreurs = []; pg.on("pageerror", lambda e: erreurs.append(str(e)))
            base = f"http://127.0.0.1:{PORT}/index.html"
            await pg.goto(base, wait_until="load"); await pg.wait_for_timeout(1500)
            await pg.evaluate("navigator.serviceWorker.ready"); await pg.wait_for_timeout(1500)
            await pg.reload(wait_until="load"); await pg.wait_for_timeout(800)
            ctrl("service worker aux commandes", await pg.evaluate("()=>!!navigator.serviceWorker.controller"))

            # Le precache demande tous les fichiers EN PARALLELE et avale chaque
            # echec (c.add().catch dans sw.js) : une installation trouee est
            # indiscernable d'une installation complete, sauf en comptant.
            attendus = fichiers_du_sw(RACINE)
            en_cache = await pg.evaluate("""async () => {
              const noms = await caches.keys();
              if (!noms.length) return [];
              const c = await caches.open(noms[0]);
              return (await c.keys()).map(r => new URL(r.url).pathname);
            }""")
            manquants = [f for f in attendus if f not in en_cache]
            ctrl(f"les {len(attendus)} fichiers promis par sw.js sont en cache",
                 not manquants,
                 ("manque " + ", ".join(manquants[:5])) if manquants
                 else f"{len(en_cache)} entrees")
    
            print("\n  >>> on coupe le serveur (le portable du stand s'eteint) <<<")
            srv.terminate(); srv.wait(timeout=10)
            for _ in range(50):
                try: socket.create_connection(("127.0.0.1", PORT), .2).close(); time.sleep(.1)
                except OSError: break
            await ctx.set_offline(True)
    
            await pg.goto(base, wait_until="load"); await pg.wait_for_timeout(1200)
            ctrl("la page se charge serveur eteint", await pg.is_visible(".accueil"))
            # On nomme les jeux attendus plutot que de les compter : un compte
            # suit n'importe quel changement d'accueil sans rien garantir, alors
            # qu'un jeu manquant hors ligne est precisement ce qu'on redoute.
            classes = await pg.eval_on_selector_all(".carte", "e=>e.map(x=>x.className).join(' ')")
            for attendu in ("c-ecrans", "c-detective", "c-journee"):
                ctrl(f"hors ligne, le jeu {attendu} est propose", attendu in classes, classes)
            m = await pg.evaluate("""()=>{const s=document.createElement('span');
                s.textContent='Défis';s.style.cssText='position:absolute;visibility:hidden;font:400 80px Nunito';
                document.body.appendChild(s);const a=s.getBoundingClientRect().width;
                s.style.fontFamily='serif';const bq=s.getBoundingClientRect().width;s.remove();
                return {nunito:a,serif:bq};}""")
            ctrl("la police embarquee est servie depuis le cache", abs(m["nunito"]-m["serif"]) > 0.5,
                 f'{round(m["nunito"],1)} vs serif {round(m["serif"],1)}')
            # on joue reellement, hors ligne
            await pg.click(".c-detective"); await pg.fill("#ip", "Hors Ligne")
            await pg.click("#fp button[type=submit]"); await pg.wait_for_timeout(400)
            await pg.click("[data-act=go]"); await pg.wait_for_timeout(500)
            ctrl("un dossier s'ouvre et le chrono tourne", await pg.is_visible("#cd"),
                 await pg.inner_text("#cd") if await pg.is_visible("#cd") else "")
            ctrl("aucune erreur JS hors ligne", not erreurs, erreurs)
            await b.close()
    finally:
        arreter_serveur(srv)
    print("\nRESULTAT :", "TOUT PASSE" if ok else "ECHEC")
    sys.exit(0 if ok else 1)

asyncio.run(main())
