"""Refabrique les PNG d'icone a partir des SVG, via le Chrome du poste.
Le SVG est injecte en ligne : une <img src="file://"> serait bloquee."""
import asyncio, sys, os, re
from pathlib import Path
from playwright.async_api import async_playwright

RACINE = Path(sys.argv[1]).resolve()
CIBLES = [("icone.svg", 192, "icone-192.png"), ("icone.svg", 512, "icone-512.png"),
          ("icone.svg", 180, "apple-touch-icon.png"),
          ("icone-maskable.svg", 512, "icone-maskable-512.png")]

def chrome():
    for c in [os.environ.get("JF_CHROME"),
              r"C:\Program Files\Google\Chrome\Application\chrome.exe",
              "/usr/bin/google-chrome"]:
        if c and os.path.isfile(c):
            return c
    return None

async def main():
    async with async_playwright() as p:
        lancement = {"args": ["--no-sandbox", "--force-device-scale-factor=1"]}
        c = chrome()
        if c: lancement["executable_path"] = c
        b = await p.chromium.launch(**lancement)
        for svg, taille, sortie in CIBLES:
            src = (RACINE / "icons" / svg).read_text(encoding="utf-8")
            src = re.sub(r'(<svg[^>]*?)\swidth="\d+"\s+height="\d+"', r"\1", src, count=1)
            src = src.replace("<svg", f'<svg width="{taille}" height="{taille}"', 1)
            pg = await b.new_page(viewport={"width": taille, "height": taille})
            await pg.set_content(
                f"<style>html,body{{margin:0;padding:0;background:transparent}}"
                f"svg{{display:block}}</style>{src}")
            await pg.wait_for_timeout(200)
            dest = RACINE / "icons" / sortie
            await pg.locator("svg").screenshot(path=str(dest), omit_background=True)
            print(f"{sortie:28s} {taille}x{taille}  {dest.stat().st_size} o")
            await pg.close()
        await b.close()

asyncio.run(main())
