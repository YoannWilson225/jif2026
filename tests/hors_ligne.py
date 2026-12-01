"""Le controle qui compte : on installe le service worker, on COUPE le serveur,
puis on recharge. Le jeu doit s'afficher et rester jouable."""
import asyncio, os, sys, subprocess, time, socket
from pathlib import Path
from playwright.async_api import async_playwright

RACINE = Path(sys.argv[1]).resolve(); PORT = 8732

def chrome():
    for c in [os.environ.get("JF_CHROME"), r"C:\Program Files\Google\Chrome\Application\chrome.exe", "/usr/bin/google-chrome"]:
        if c and os.path.isfile(c): return c

async def main():
    srv = subprocess.Popen([sys.executable, str(RACINE/"serveur.py"), str(PORT)],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        try: socket.create_connection(("127.0.0.1", PORT), .2).close(); break
        except OSError: time.sleep(.1)
    ok = True
    def ctrl(n, c, d=""):
        nonlocal ok; ok = ok and c
        print(f"  [{'OK ' if c else 'KO '}] {n}{(' — '+str(d)) if d else ''}")
    try:
        async with async_playwright() as p:
            l = {"args": ["--no-sandbox"]}
            c = chrome()
            if c: l["executable_path"] = c
            b = await p.chromium.launch(**l)
            ctx = await b.new_context(viewport={"width": 1024, "height": 768})
            pg = await ctx.new_page()
            erreurs = []; pg.on("pageerror", lambda e: erreurs.append(str(e)))
            base = f"http://127.0.0.1:{PORT}/index.html"
            await pg.goto(base, wait_until="load"); await pg.wait_for_timeout(1500)
            await pg.evaluate("navigator.serviceWorker.ready"); await pg.wait_for_timeout(1500)
            await pg.reload(wait_until="load"); await pg.wait_for_timeout(800)
            ctrl("service worker aux commandes", await pg.evaluate("()=>!!navigator.serviceWorker.controller"))
    
            print("\n  >>> on coupe le serveur (le portable du stand s'eteint) <<<")
            srv.terminate(); srv.wait(timeout=10)
            for _ in range(50):
                try: socket.create_connection(("127.0.0.1", PORT), .2).close(); time.sleep(.1)
                except OSError: break
            await ctx.set_offline(True)
    
            await pg.goto(base, wait_until="load"); await pg.wait_for_timeout(1200)
            ctrl("la page se charge serveur eteint", await pg.is_visible(".accueil"))
            ctrl("les deux jeux sont proposes", await pg.locator(".carte").count() == 2,
                 f'{await pg.locator(".carte").count()} cartes')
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
        if srv.poll() is None: srv.terminate()
    print("\nRESULTAT :", "TOUT PASSE" if ok else "ECHEC")
    sys.exit(0 if ok else 1)

asyncio.run(main())
