"""Verifie : polices embarquees reellement appliquees, graisses distinctes,
aucun appel reseau externe, service worker actif en http et absent en file://."""
import asyncio, os, sys, subprocess, time, socket
from pathlib import Path
from playwright.async_api import async_playwright

RACINE = Path(sys.argv[1]).resolve()
PORT = 8731

def chrome():
    for c in [os.environ.get("JF_CHROME"), r"C:\Program Files\Google\Chrome\Application\chrome.exe", "/usr/bin/google-chrome"]:
        if c and os.path.isfile(c): return c
    return None

MESURE = """() => {
  const f = (fam, poids) => {
    const s = document.createElement('span');
    s.textContent = 'Défis numériques ÉÈÀÇ';
    s.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font-size:80px;font-family:${fam};font-weight:${poids}`;
    document.body.appendChild(s);
    const w = s.getBoundingClientRect().width;
    s.remove();
    return Math.round(w * 100) / 100;
  };
  return {
    baloo600: f("'Baloo 2'", 600), baloo800: f("'Baloo 2'", 800),
    nunito400: f("Nunito", 400),   nunito800: f("Nunito", 800),
    serif:     f("serif", 400),
    titreFamille: getComputedStyle(document.querySelector('h1') || document.body).fontFamily,
    polices: Array.from(document.fonts).map(x => `${x.family}|${x.weight}|${x.status}`)
  };
}"""

async def sonde(b, url, etiquette, attend_sw):
    pg = await b.new_page(viewport={"width": 1024, "height": 768})
    externes, erreurs = [], []
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.on("request", lambda r: externes.append(r.url)
          if not r.url.startswith(("file://", f"http://127.0.0.1:{PORT}", f"http://localhost:{PORT}", "data:", "blob:")) else None)
    await pg.goto(url, wait_until="load")
    await pg.wait_for_timeout(1200)
    try:
        await pg.evaluate("document.fonts.ready")
    except Exception:
        pass
    await pg.wait_for_timeout(600)
    m = await pg.evaluate(MESURE)
    sw = await pg.evaluate("() => !!(navigator.serviceWorker && navigator.serviceWorker.controller)")
    # Deuxieme chargement : le SW doit avoir pris la main
    if attend_sw:
        await pg.reload(wait_until="load"); await pg.wait_for_timeout(900)
        sw = await pg.evaluate("() => !!(navigator.serviceWorker && navigator.serviceWorker.controller)")
    print(f"\n### {etiquette}  ({url})")
    print(f"  famille calculee du h1 : {m['titreFamille']}")
    print(f"  Baloo 2   600 -> {m['baloo600']:8.2f} px   800 -> {m['baloo800']:8.2f} px")
    print(f"  Nunito    400 -> {m['nunito400']:8.2f} px   800 -> {m['nunito800']:8.2f} px")
    print(f"  serif (temoin)    -> {m['serif']:8.2f} px")
    print(f"  faces chargees    : {[p for p in m['polices'] if p.endswith('loaded')] or m['polices']}")
    print(f"  service worker actif : {sw}")
    print(f"  erreurs JS        : {erreurs or 'aucune'}")
    print(f"  requetes externes : {sorted(set(externes)) or 'aucune'}")
    await pg.close()
    return dict(m=m, sw=sw, erreurs=erreurs, externes=sorted(set(externes)))

async def main():
    srv = subprocess.Popen([sys.executable, str(RACINE / "serveur.py"), str(PORT)],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        try:
            socket.create_connection(("127.0.0.1", PORT), 0.2).close(); break
        except OSError: time.sleep(0.1)
    try:
        async with async_playwright() as p:
            l = {"args": ["--no-sandbox"]}
            c = chrome()
            if c: l["executable_path"] = c
            b = await p.chromium.launch(**l)
            rf = await sonde(b, (RACINE / "index.html").as_uri(), "OUVERTURE PAR DOUBLE-CLIC (file://)", False)
            rh = await sonde(b, f"http://127.0.0.1:{PORT}/index.html", "SERVI EN HTTP (installation PWA)", True)
            await b.close()
    finally:
        srv.terminate()

    print("\n==================== CONTROLES ====================")
    ok = True
    def ctrl(nom, cond, detail=""):
        nonlocal ok
        ok = ok and cond
        print(f"  [{'OK ' if cond else 'KO '}] {nom}{(' — ' + detail) if detail else ''}")
    for nom, r in (("file://", rf), ("http://", rh)):
        m = r["m"]
        ctrl(f"{nom} Baloo 2 : 600 et 800 rendent differemment",
             abs(m["baloo600"] - m["baloo800"]) > 0.5, f"{m['baloo600']} vs {m['baloo800']}")
        ctrl(f"{nom} Nunito : 400 et 800 rendent differemment",
             abs(m["nunito400"] - m["nunito800"]) > 0.5, f"{m['nunito400']} vs {m['nunito800']}")
        ctrl(f"{nom} Nunito != police systeme serif",
             abs(m["nunito400"] - m["serif"]) > 0.5, f"{m['nunito400']} vs {m['serif']}")
        ctrl(f"{nom} aucune requete externe", not r["externes"], str(r["externes"]))
        ctrl(f"{nom} aucune erreur JS", not r["erreurs"], str(r["erreurs"]))
    ctrl("file:// : pas de service worker (interdit, et c'est voulu)", rf["sw"] is False)
    ctrl("http:// : service worker actif au 2e chargement", rh["sw"] is True)
    print("\nRESULTAT :", "TOUT PASSE" if ok else "ECHEC")
    sys.exit(0 if ok else 1)

asyncio.run(main())
