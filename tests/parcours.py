"""Parcours complet des deux jeux (Playwright). Usage : python3 tests/parcours.py <dossier_projet> <dossier_captures>"""
import sys, os, re, asyncio
from pathlib import Path
from playwright.async_api import async_playwright

RACINE = Path(sys.argv[1]).resolve()
URL = (RACINE / "index.html").as_uri()          # file:///... correct sur Windows comme sur Linux
OUT = sys.argv[2]
Path(OUT).mkdir(parents=True, exist_ok=True)

# Chemin de Chrome : variable JF_CHROME, sinon premier emplacement connu, sinon le Chromium de Playwright.
def trouver_chrome():
    if os.environ.get("JF_CHROME"):
        return os.environ["JF_CHROME"]
    candidats = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
        "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    ]
    for c in candidats:
        if os.path.isfile(c):
            return c
    return None

CHROME = trouver_chrome()
JF_MOT = "STOP"      # verifie contre les donnees au demarrage du parcours

# Les anciennes variantes ne sont plus sur l'accueil : on y entre par leur
# route (#detective-variantes), ce qui affiche le meme formulaire de nom.
VARIANTES = "detective-variantes"

async def inscrire(pg, jeu, nom):
    await pg.goto(URL + "#accueil"); await pg.wait_for_timeout(200)
    if await pg.locator(f".c-{jeu}").count():
        await pg.click(f".c-{jeu}")
    else:
        await pg.goto(URL + "#" + jeu); await pg.wait_for_timeout(250)
    assert await pg.locator("#ip").count(), f"pas de formulaire de nom pour {jeu}"
    await pg.fill("#ip", nom); await pg.click("#fp button[type=submit]"); await pg.wait_for_timeout(300)

async def journee(pg):
    await pg.goto(URL + "#accueil"); await pg.click(".c-journee"); await pg.click("#fp button[type=submit]")
    assert await pg.is_visible("#err"), "nom vide accepté"
    await inscrire(pg, "journee", "Testeur")
    await pg.screenshot(path=f"{OUT}/j1-repartir.png")
    assert await pg.is_disabled("[data-act=plus][data-id=sommeil]")
    await pg.click("[data-act=moins][data-id=ecrans]"); await pg.click("[data-act=plus][data-id=sommeil]")
    await pg.click("[data-act=valider]"); await pg.click("[data-act=go]")
    for i in range(200):
        await pg.wait_for_timeout(250)
        if await pg.locator(".jauges").count(): break
        q = await pg.evaluate("(()=>{const q=document.getElementById('question');return q?q.textContent:null})()")
        if not q or await pg.is_visible("#voile"): continue
        rep = eval(q.replace(" = ?", "").replace("×", "*"))
        b = pg.locator(f".rep[data-v='{rep}']")
        # Une notification peut glisser par-dessus le bouton au moment precis du
        # clic : l'interface ne promet pas qu'un bouton soit atteignable a
        # l'instant ou on le vise, et c'est voulu — c'est tout le sujet du jeu.
        # On ne relache rien en reessayant au tour suivant : la seule chose que
        # ce parcours affirme, c'est qu'un joueur arrive au bilan, et c'est
        # desormais verifie explicitement apres la boucle.
        if await b.count():
            try:
                await b.first.click(timeout=2000)
            except Exception:
                pass
        if i == 10 and await pg.locator(".notif .voir").count(): await pg.locator(".notif .voir").first.click()
    # Le bilan s'affiche de toute facon a la fin du chrono : l'atteindre ne
    # prouve rien. Ce qui prouve que le joueur a reellement joue, c'est le
    # nombre de bonnes reponses comptees, affiche dans le bilan.
    assert await pg.locator(".jauges").count(),         "le joueur n'a jamais atteint le bilan de Ma Journee 24h en 200 tours"
    bilan = await pg.inner_text("main")
    m = re.search(r"(\d+) bonnes? réponses?", bilan)
    assert m, f"le bilan n'annonce pas de bonnes reponses : {bilan[:120]!r}"
    assert int(m.group(1)) >= 1, "aucune bonne reponse comptee : les clics n'ont pas atteint les boutons"
    print(f"  Ma Journee 24h : {m.group(1)} bonnes reponses comptees")
    await pg.screenshot(path=f"{OUT}/j2-bilan.png", full_page=True)

PLAN = """() => {
  // Ce qu'il faut toucher pour jouer le dossier, lu dans les donnees de la
  // variante REELLEMENT tiree. Le parcours ne code plus aucune reponse en dur :
  // il marche donc pour n'importe quelle variante, presente ou future.
  const D = JF.DETECTIVE, tires = JF.Detective.variantes();
  return D.dossiers.map((d, i) => {
    const v = d.variantes[tires[i]];
    const o = { type: d.type, titre: v.titre, lettre: d.lettre, variante: tires[i] };
    if (d.type === 'indices') {
      o.indices = v.corps.map((c, k) => (typeof c === 'object' ? k : -1)).filter(k => k >= 0);
      o.textes  = v.corps.map((c, k) => (typeof c === 'string' ? k : -1)).filter(k => k >= 0);
    } else if (d.type === 'dialogue') {
      o.bonnes  = v.etapes.map(e => e.choix.findIndex(c => c.ok));
      o.fausses = v.etapes.map(e => e.choix.findIndex(c => !c.ok));
    } else if (d.type === 'profil') {
      o.dangers = v.elements.filter(e => e.danger).map(e => e.id);
      o.sains   = v.elements.filter(e => !e.danger).map(e => e.id);
    } else if (d.type === 'ordre') {
      o.ordre = v.actions.filter(a => a.rang).sort((a, b) => a.rang - b.rang).map(a => a.id);
    }
    return o;
  });
}"""


async def jouer_dossier(pg, d):
    """Joue un dossier a partir de son plan, quelle que soit sa variante.
    On rejoue volontairement le meme schema d'erreurs qu'avant pour que les
    scores restent comparables d'une variante a l'autre."""
    if d["type"] == "indices":
        if d["textes"]:                       # un clic a cote, d'abord
            await pg.locator(f".mot[data-k='{d['textes'][0]}']").first.click()
        for k in d["indices"]:                # puis tous les indices
            await pg.locator(f".mot[data-k='{k}']").first.click()
        await pg.click("[data-act=valider]")

    elif d["type"] == "dialogue":
        for i, bonne in enumerate(d["bonnes"]):
            choix = d["fausses"][i] if i == 1 else bonne   # une mauvaise au milieu
            await pg.click(f"[data-act=choix][data-i='{choix}']")
            await pg.click("[data-act=suite]")

    elif d["type"] == "profil":
        for e in d["dangers"][:-1]:           # un danger manque
            await pg.click(f"[data-act=pz][data-id={e}]")
        await pg.click(f"[data-act=pz][data-id={d['sains'][0]}]")   # et un faux positif
        await pg.click("[data-act=valider]")

    elif d["type"] == "ordre":
        o = d["ordre"]
        for a in [o[0], o[1], o[3], o[2]]:    # 3 et 4 inverses : accepte par « aussi »
            await pg.click(f"[data-act=action][data-id={a}]")
        await pg.click("[data-act=valider]")


async def detective(pg, prefixe, variante=None):
    if variante is not None:
        await pg.goto(URL + "#accueil"); await pg.wait_for_timeout(200)
        await pg.evaluate(f"JF.Detective.forcerVariante({variante})")
    await inscrire(pg, VARIANTES, "Les Hackers Gentils")
    await pg.screenshot(path=f"{OUT}/{prefixe}1-intro.png", full_page=True)
    await pg.click("[data-act=go]")

    plan = await pg.evaluate(PLAN)
    print("  variantes tirees :", ", ".join(f"{d['lettre']}={d['titre']}" for d in plan))
    # Les lettres arrivent dans l'ordre des dossiers (O, P, S, T) : c'est
    # l'equipe qui les remet dans l'ordre. On verifie donc qu'elles permettent
    # de former le mot, pas qu'elles sont deja dans le bon ordre.
    lettres = "".join(d["lettre"] for d in plan)
    assert sorted(lettres) == sorted(JF_MOT),         f"les lettres {lettres} ne permettent pas de former {JF_MOT}"

    for i, d in enumerate(plan):
        await jouer_dossier(pg, d)
        await pg.screenshot(path=f"{OUT}/{prefixe}{2 + i}-dossier{i + 1}.png", full_page=True)
        await pg.click("[data-act=suivant]")
        await pg.wait_for_timeout(200)

    # Final : d'abord un mot faux, puis le bon
    async def poser(mot):
        tuiles = await pg.eval_on_selector_all(".tuile", "els=>els.map(e=>e.textContent)")
        for l in mot:
            await pg.click(f".tuile[data-i='{tuiles.index(l)}']")

    faux = JF_MOT[1] + JF_MOT[0] + JF_MOT[2:]
    await poser(faux); await pg.screenshot(path=f"{OUT}/{prefixe}8-final-faux.png")
    await poser(JF_MOT); await pg.screenshot(path=f"{OUT}/{prefixe}9-final-ok.png")
    await pg.click("[data-act=fin]"); await pg.screenshot(path=f"{OUT}/{prefixe}10-fin.png", full_page=True)
    return await pg.inner_text(".gros")


# ======================================================================
#  LES DEUX DEROULES OFFICIELS DU KIT
#  Les reponses attendues sont lues dans le kit, jamais recopiees ici :
#  si le kit change, le test suit, et s'il devient incoherent, il tombe.
# ======================================================================

async def ouvrir_officiel(pg, nom):
    await pg.goto(URL + "#accueil"); await pg.wait_for_timeout(200)
    await pg.click(".c-detective")
    await pg.fill("#ip", nom); await pg.click("#fp button[type=submit]")
    await pg.wait_for_timeout(300)
    await pg.click("[data-act=go]"); await pg.wait_for_timeout(250)


async def detective_officiel(pg, prefixe):
    """Les 4 dossiers du kit, avec les reponses justes ET des refus verifies."""
    K = await pg.evaluate("JF.OFFICIEL.cyber")
    assert [d["lettre"] for d in K["dossiers"]] == list("OPST"), \
        f'les lettres du kit ne forment pas {JF_MOT}'

    await ouvrir_officiel(pg, "Les Limiers du 225")

    # ---------- dossier 1 : il faut au moins 4 signes sur 6 ----------
    d1 = K["dossiers"][0]
    n = await pg.locator("[data-act=signe]").count()
    assert n == len(d1["signes"]), f'{n} passages touchables, le kit en a {len(d1["signes"])}'
    assert await pg.is_disabled("[data-act=etape]"), "0 signe : la suite devrait etre bloquee"
    for i in range(d1["minimum"] - 1):
        await pg.click(f"[data-act=signe][data-i='{i}']")
    assert await pg.is_disabled("[data-act=etape]"), \
        f'{d1["minimum"] - 1} signes : la suite devrait encore etre bloquee'
    await pg.click(f"[data-act=signe][data-i='{d1['minimum'] - 1}']")
    assert not await pg.is_disabled("[data-act=etape]"), \
        f'{d1["minimum"]} signes : la suite devrait etre ouverte'
    await pg.screenshot(path=f"{OUT}/{prefixe}1-dossier1.png", full_page=True)
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(200)
    bon2 = [i for i, c in enumerate(d1["choix2"]) if c.get("ok")][0]
    faux2 = [i for i, c in enumerate(d1["choix2"]) if not c.get("ok")][0]
    await pg.click(f"[data-act=choix2][data-i='{faux2}']"); await pg.wait_for_timeout(150)
    assert "Mauvaise réponse" in await pg.inner_text(".explic"), "un mauvais choix passe pour bon"
    await pg.click(f"[data-act=choix2][data-i='{bon2}']"); await pg.wait_for_timeout(150)
    assert "Bonne réponse" in await pg.inner_text(".explic"), "le bon choix n'est pas reconnu"
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(250)
    assert d1["lettre"] in await pg.inner_text(".lettre-gagnee")
    await pg.click("[data-act=suivant]"); await pg.wait_for_timeout(250)

    # ---------- dossier 2 : seule la carte C est acceptee ----------
    d2 = K["dossiers"][1]
    bonnes = [c["l"] for c in d2["cartes"] if c.get("ok")]
    assert bonnes == ["C"], f"le kit devrait n'avoir que C comme bonne carte, il a {bonnes}"
    for i, c in enumerate(d2["cartes"]):
        await pg.click(f"[data-act=carte][data-i='{i}']"); await pg.wait_for_timeout(120)
        t = await pg.inner_text(".explic")
        if c.get("ok"):
            assert "Bonne réponse" in t, f'carte {c["l"]} : devrait etre acceptee'
        else:
            assert "Mauvaise réponse" in t, f'carte {c["l"]} : devrait etre refusee'
    await pg.click(f"[data-act=carte][data-i='{[i for i, c in enumerate(d2['cartes']) if c.get('ok')][0]}']")
    await pg.wait_for_timeout(150)
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(200)
    autre = "VRAI" if d2["reponse2"] == "FAUX" else "FAUX"
    await pg.click(f"[data-act=vf][data-v={autre}]"); await pg.wait_for_timeout(150)
    assert f'La bonne réponse était {d2["reponse2"]}' in await pg.inner_text(".explic"), \
        f'{autre} ne devrait pas passer'
    await pg.click(f'[data-act=vf][data-v={d2["reponse2"]}]'); await pg.wait_for_timeout(150)
    assert f'Bonne réponse : {d2["reponse2"]}' in await pg.inner_text(".explic")
    await pg.screenshot(path=f"{OUT}/{prefixe}2-dossier2.png", full_page=True)
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(250)
    assert d2["lettre"] in await pg.inner_text(".lettre-gagnee")
    await pg.click("[data-act=suivant]"); await pg.wait_for_timeout(250)

    # ---------- dossier 3 : les 4 infos, puis la publication 3 ----------
    d3 = K["dossiers"][2]
    assert await pg.is_disabled("[data-act=etape]"), "0 info : la suite devrait etre bloquee"
    # une cible par info : la premiere citee dans « ou »
    for k, info in enumerate(d3["infos"]):
        cle = info["ou"][0]
        await pg.click(f'[data-act=cible][data-cle="{cle}"]'); await pg.wait_for_timeout(120)
        reste = k < len(d3["infos"]) - 1
        assert await pg.is_disabled("[data-act=etape]") == reste, \
            f'{k + 1} info(s) sur {len(d3["infos"])} : blocage attendu={reste}'
    await pg.screenshot(path=f"{OUT}/{prefixe}3-dossier3.png", full_page=True)
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(200)
    mauvaise = [p["n"] for p in d3["piece"]["publications"] if p["n"] != d3["reponse2"]][0]
    await pg.click(f"[data-act=pub][data-n='{mauvaise}']"); await pg.wait_for_timeout(150)
    assert f'C\'était la publication {d3["reponse2"]}' in await pg.inner_text(".explic"), \
        f'la publication {mauvaise} ne devrait pas passer'
    await pg.click(f'[data-act=pub][data-n="{d3["reponse2"]}"]'); await pg.wait_for_timeout(150)
    assert f'Bonne réponse : publication {d3["reponse2"]}' in await pg.inner_text(".explic")
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(200)
    bon3 = [i for i, c in enumerate(d3["choix3"]) if c.get("ok")][0]
    await pg.click(f"[data-act=choix3][data-i='{bon3}']"); await pg.wait_for_timeout(150)
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(250)
    assert d3["lettre"] in await pg.inner_text(".lettre-gagnee")
    await pg.click("[data-act=suivant]"); await pg.wait_for_timeout(250)

    # ---------- dossier 4 : retirer B et E, puis l'ordre ----------
    d4 = K["dossiers"][3]
    assert d4["retirer"] == ["B", "E"], f'le kit devrait retirer B et E, il retire {d4["retirer"]}'
    # retirer les mauvaises cartes ne doit pas passer
    pas_a_retirer = [a["l"] for a in d4["actions"] if a["l"] not in d4["retirer"]][:2]
    for l in pas_a_retirer:
        await pg.click(f"[data-act=retirer][data-l={l}]")
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(200)
    assert "Ce ne sont pas les bonnes" in await pg.inner_text(".panneau"), \
        f'retirer {pas_a_retirer} devrait etre refuse'
    for l in pas_a_retirer:
        await pg.click(f"[data-act=retirer][data-l={l}]")
    for l in d4["retirer"]:
        await pg.click(f"[data-act=retirer][data-l={l}]")
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(250)
    restantes = await pg.locator("[data-act=ranger]").count()
    assert restantes == len(d4["actions"]) - len(d4["retirer"]), \
        f"{restantes} cartes a ranger, attendu {len(d4['actions']) - len(d4['retirer'])}"
    await pg.screenshot(path=f"{OUT}/{prefixe}4-dossier4.png", full_page=True)

    # La regle du kit, verifiee sur la fonction elle-meme : F 1er, C 2e.
    cas = [(["F", "C", "A", "G", "D"], True),
           (["F", "C", "D", "A", "G"], True),
           (["C", "F", "A", "G", "D"], False),
           (["F", "A", "C", "G", "D"], False),
           (["F", "C", "A", "G"], False)]
    for seq, attendu in cas:
        obtenu = await pg.evaluate(
            "(a) => JF.DetectiveOfficiel.ordreAccepte(JF.OFFICIEL.cyber.dossiers[3], a)", seq)
        assert obtenu == attendu, f'ordre {" ".join(seq)} : attendu {attendu}, obtenu {obtenu}'
    print("  dossier 4 : F C A G D et F C D A G acceptes, C F A G D refuse")

    # on joue un ordre accepte qui n'est PAS l'ordre de reference
    for l in ["F", "C", "D", "A", "G"]:
        await pg.click(f"[data-act=ranger][data-l={l}]")
    await pg.click("[data-act=etape]"); await pg.wait_for_timeout(250)
    assert d4["lettre"] in await pg.inner_text(".lettre-gagnee")
    await pg.click("[data-act=suivant]"); await pg.wait_for_timeout(300)

    # ---------- enveloppe finale ----------
    tuiles = await pg.eval_on_selector_all(".tuile", "els=>els.map(e=>e.textContent)")
    assert sorted(tuiles) == sorted(JF_MOT), f"les tuiles {tuiles} ne forment pas {JF_MOT}"

    async def poser(mot):
        t = await pg.eval_on_selector_all(".tuile", "els=>els.map(e=>e.textContent)")
        for l in mot:
            await pg.click(f".tuile[data-i='{t.index(l)}']")

    await poser(JF_MOT[1] + JF_MOT[0] + JF_MOT[2:]); await pg.wait_for_timeout(200)
    assert "Pas encore" in await pg.inner_text("main"), "un mot faux ouvre l'enveloppe"
    await poser(JF_MOT); await pg.wait_for_timeout(300)
    fin = await pg.inner_text("main")
    assert f"Le mot est {JF_MOT}" in fin, "le bon mot n'ouvre pas l'enveloppe"
    for r in K["reflexes"]:
        assert r in fin, f"reflexe manquant : {r}"
    assert "Les Limiers du 225" in await pg.inner_text(".diplome"), "le diplome ne porte pas l'equipe"
    await pg.screenshot(path=f"{OUT}/{prefixe}5-enveloppe.png", full_page=True)
    await pg.click("[data-act=bonus]"); await pg.wait_for_timeout(200)
    assert K["bonus"] in await pg.inner_text("main"), "la question bonus n'est pas celle du kit"
    await pg.click("[data-act=fin]"); await pg.wait_for_timeout(250)
    assert K["phraseImportante"] in await pg.inner_text("main"), "la phrase de fin du kit manque"
    await pg.screenshot(path=f"{OUT}/{prefixe}6-fin.png", full_page=True)


async def ecrans(pg, prefixe):
    """« Mes ecrans et moi » : effets des compteurs, plancher a 0, fil de videos."""
    K = await pg.evaluate("JF.OFFICIEL.ecrans")
    noms = [c["id"] for c in K["compteurs"]]

    # ---- les effets appliques sont EXACTEMENT ceux du fichier source ----
    for sit in K["situations"]:
        for r in sit["reponses"]:
            depart = await pg.evaluate("JF.Ecrans.compteursDepart()")
            obtenu = await pg.evaluate(
                "(a) => JF.Ecrans.appliquerEffets(a[0], a[1])", [dict(depart), r["effets"]])
            attendu = {k: max(0, depart[k] + r["effets"][i]) for i, k in enumerate(noms)}
            assert obtenu == attendu, \
                f'situation {sit["n"]} reponse {r["l"]} : {obtenu} != {attendu}'
    print(f'  effets des compteurs : {sum(len(s["reponses"]) for s in K["situations"])} '
          f'combinaisons conformes au fichier source')

    # ---- un compteur ne descend jamais sous 0 ----
    for c in noms:
        bas = await pg.evaluate("(a) => JF.Ecrans.appliquerEffets(a[0], a[1])",
                                [{k: 0 for k in noms}, [-1] * len(noms)])
        assert bas[c] == 0, f"le compteur {c} est descendu a {bas[c]}"
    tres_bas = await pg.evaluate("(a) => JF.Ecrans.appliquerEffets(a[0], a[1])",
                                 [{k: 1 for k in noms}, [-5] * len(noms)])
    assert all(v == 0 for v in tres_bas.values()), f"plancher franchi : {tres_bas}"
    print("  plancher : aucun compteur ne passe sous 0, meme avec -5")

    # ---- la composition des 3 tours du fil ----
    for essai in range(30):
        t1 = await pg.evaluate("JF.Ecrans.tirerTour(1, null)")
        assert await pg.evaluate("(a) => JF.Ecrans.compositionValide(1, a, null)", t1), \
            f'tour 1 invalide : {[c["theme"] for c in t1]}'
        choisi = t1[0]["theme"]
        t2 = await pg.evaluate("(t) => JF.Ecrans.tirerTour(2, t)", choisi)
        assert await pg.evaluate("(a) => JF.Ecrans.compositionValide(2, a[0], a[1])", [t2, choisi]), \
            f'tour 2 invalide : {[c["theme"] for c in t2]} (theme choisi {choisi})'
        assert len({c["titre"] for c in t2}) == 3, f'tour 2 : titres en double {[c["titre"] for c in t2]}'
        t3 = await pg.evaluate("(t) => JF.Ecrans.tirerTour(3, t)", choisi)
        assert await pg.evaluate("(a) => JF.Ecrans.compositionValide(3, a[0], a[1])", [t3, choisi]), \
            f'tour 3 invalide : {[c["theme"] for c in t3]}'
        assert len({c["titre"] for c in t3}) == 3, f'tour 3 : titres en double {[c["titre"] for c in t3]}'
    print("  fil de videos : composition des 3 tours conforme sur 30 tirages")

    # ---- une partie jouee en entier ----
    await pg.goto(URL + "#accueil"); await pg.wait_for_timeout(200)
    await pg.click(".c-ecrans"); await pg.wait_for_timeout(300)
    await pg.click("[data-act=mode][data-equipe='1']"); await pg.wait_for_timeout(180)
    await pg.fill("#ie", "Les Pilotes"); await pg.click("#fe button[type=submit]")
    await pg.wait_for_timeout(250)
    for phrase in K["consignes"]:
        assert phrase in await pg.inner_text("main"), f"consigne absente : {phrase}"
    await pg.screenshot(path=f"{OUT}/{prefixe}1-consignes.png", full_page=True)
    await pg.click("[data-act=go]"); await pg.wait_for_timeout(200)
    for sit in K["situations"]:
        t = await pg.inner_text("main")
        assert f'Situation {sit["n"]} / {len(K["situations"])}' in t
        assert sit["texte"] in t, f'texte de la situation {sit["n"]} absent'
        # la note du corrige n'apparait qu'aux situations 4 et 5
        attendu = sit["n"] >= 4
        assert (K["noteCorrigee"] in t) == attendu, \
            f'situation {sit["n"]} : note « deux reponses sont bonnes » attendue={attendu}'
        await pg.click("[data-act=rep][data-i='0']"); await pg.wait_for_timeout(200)
        assert K["questionApresChoix"] in await pg.inner_text("main")
        if sit["n"] == 1:
            await pg.screenshot(path=f"{OUT}/{prefixe}2-situation.png", full_page=True)
        await pg.click("[data-act=suite]"); await pg.wait_for_timeout(200)

    etat = await pg.evaluate("JF.Ecrans.etat()")
    assert all(v >= 0 for v in etat["compteurs"].values()), f'compteur negatif : {etat["compteurs"]}'
    assert await pg.locator("[data-act=video]").count() == 3, "le fil n'offre pas 3 videos"
    assert await pg.locator("[data-act=stop]").count() == 1, "la carte STOP n'est pas visible"
    assert K["filVideos"]["carteStop"] in await pg.inner_text("[data-act=stop]")
    await pg.screenshot(path=f"{OUT}/{prefixe}3-fil.png", full_page=True)
    for tour in range(3):
        await pg.click("[data-act=video][data-i='0']"); await pg.wait_for_timeout(200)
    m = await pg.evaluate("JF.Ecrans.etat().minutes")
    attendu = 3 * K["filVideos"]["minutesParCarte"]
    assert m == attendu, f"{m} minutes comptees, attendu {attendu}"
    t = await pg.inner_text("main")
    for bout in (K["filVideos"]["chute"], K["filVideos"]["question"], K["filVideos"]["conclusion"]):
        assert bout in t, f"texte de fin de fil absent : {bout}"
    await pg.click("[data-act=bilan]"); await pg.wait_for_timeout(250)
    b = await pg.inner_text("main")
    assert K["but"] in b
    for q in K["echanges"]:
        assert q in b, f"question d'echange absente : {q}"
    for r in K["reflexes"]:
        assert r in b, f"reflexe absent : {r}"
    scores = await pg.evaluate("JF.store.top('ecrans', 5)")
    assert len(scores) >= 1, "le score n'est pas enregistre dans le classement"
    print(f'  partie complete : {m} min, compteurs {etat["compteurs"]}, score {scores[0]["score"]}')
    await pg.screenshot(path=f"{OUT}/{prefixe}4-bilan.png", full_page=True)


async def timeout(pg):
    await inscrire(pg, VARIANTES, "Lentes")
    await pg.evaluate("JF.DETECTIVE.dureeDossier=2")
    await pg.click("[data-act=go]"); await pg.wait_for_timeout(3000)
    assert "Temps écoulé" in await pg.inner_text("main"), "le chrono ne coupe pas le dossier"

async def main():
    async with async_playwright() as p:
        lancement = {"args": ["--no-sandbox"]}
        if CHROME:
            lancement["executable_path"] = CHROME
        print("Chrome :", CHROME or "(Chromium fourni par Playwright)")
        b = await p.chromium.launch(**lancement)
        pg = await b.new_page(viewport={"width": 1024, "height": 768})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(300)
        mot = await pg.evaluate("JF.DETECTIVE.final.mot")
        assert mot == JF_MOT, f"mot final attendu {JF_MOT}, trouve {mot}"
        nb = await pg.evaluate("JF.DETECTIVE.dossiers.map(d => d.variantes.length)")
        print("variantes par dossier :", nb)
        await pg.click(".c-detective"); await pg.screenshot(path=f"{OUT}/0-accueil.png")
        await journee(pg)
        # ---- les deux deroules officiels du kit ----
        print("-- Mes ecrans et moi (kit officiel) --")
        await ecrans(pg, "k-ecrans-")
        print("-- Cyber Detectives (kit officiel) --")
        await detective_officiel(pg, "k-det-")
        # Les deux variantes sont jouees : une equipe peut tomber sur l'une ou
        # l'autre, les deux doivent aller au bout et donner le meme barème.
        scores = []
        for v in range(min(nb)):
            print(f"-- variante {v} --")
            scores.append(await detective(pg, f"d{v}-", variante=v))
        print("scores équipe par variante :", scores)
        assert len(set(scores)) == 1, f"les variantes ne donnent pas le meme score : {scores}"
        await pg.evaluate("JF.Detective.forcerVariante(null)")
        await timeout(pg)
        await pg.goto(URL + "#classement"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f"{OUT}/z-classement.png")
        m = await b.new_page(viewport={"width": 390, "height": 844})
        m.on("pageerror", lambda e: errs.append(str(e)))
        await m.goto(URL); await m.wait_for_timeout(200)
        await detective(m, "m")      # variante tiree au hasard, en mobile
        await m.emulate_media(color_scheme="dark")
        await inscrire(m, VARIANTES, "Nuit"); await m.click("[data-act=go]")
        await m.screenshot(path=f"{OUT}/m-dark.png", full_page=True)
        print("ERREURS JS :", errs)
        await b.close()

asyncio.run(main())
