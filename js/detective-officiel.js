/* Jeu 2 — « Cyber Détectives », VERSION OFFICIELLE du kit papier JIF 2026.

   Tout le contenu (textes, réponses, lettres, coups de pouce) est lu dans
   JF.OFFICIEL.cyber, c'est-à-dire livraison/contenu-officiel-jif2026.js.
   Ce fichier ne contient AUCUN texte de jeu : un animateur doit pouvoir suivre
   son guide papier devant la tablette sans écart d'un mot.

   Les anciennes variantes (JF.Detective / js/data-detective.js) restent dans le
   dépôt mais ne sont plus proposées par défaut : le panneau animateur peut les
   rallumer.

   Durées : lues dans JF.DETECTIVE (dureeDossier / dureeFinal), que le panneau
   animateur règle déjà. Les valeurs d'origine y sont 240 s et 120 s, ce qui est
   exactement ce que demande le kit (4 min par dossier, 2 min pour l'enveloppe).
   Le coup de pouce apparaît après JF.OFFICIEL.cyber.coupDePouceApres secondes.

   Les points ne viennent pas du kit (le papier ne note pas) : c'est un
   mécanisme numérique, qui sert au classement de la tablette. */
window.JF = window.JF || {};

JF.DetectiveOfficiel = (function () {
  var esc = JF.esc;
  var st = null, timer = null;
  var POINTS = 250;            // points par dossier

  function K() { return JF.OFFICIEL.cyber; }
  function dureeDossier() { return JF.DETECTIVE.dureeDossier; }
  function dureeFinal() { return JF.DETECTIVE.dureeFinal; }
  function dos() { return K().dossiers[st.d]; }

  /* Les sous-étapes de chaque dossier, dans l'ordre du guide animateurs. */
  var ETAPES = { 1: ['signes', 'q2'], 2: ['cartes', 'vraifaux'], 3: ['infos', 'publication', 'q3'], 4: ['retirer', 'ordre'] };
  function etapes() { return ETAPES[dos().n]; }
  function etape() { return etapes()[st.sub.e]; }

  function stopTimer() {
    st && (st.urgence = false);
    try { JF.sons.arreter('decompte'); } catch (e) { /* sons indisponibles */ } if (timer) clearInterval(timer); timer = null; }

  /* ---------- découpage du SMS du dossier 1 ----------
     Les 6 passages à toucher sont repérés dans le texte officiel par recherche
     littérale. On vérifie qu'ils ne se chevauchent pas : si le kit changeait et
     que deux passages se recouvraient, mieux vaut un échec visible qu'un
     dossier silencieusement faux. */
  function segmenter(texte, signes) {
    var marques = signes.map(function (s, i) {
      var p = texte.indexOf(s.passage);
      if (p < 0) throw new Error('passage introuvable dans le SMS officiel : ' + s.passage);
      return { i: i, debut: p, fin: p + s.passage.length, t: s.passage };
    }).sort(function (a, b) { return a.debut - b.debut; });
    for (var k = 1; k < marques.length; k++) {
      if (marques[k].debut < marques[k - 1].fin) throw new Error('passages qui se chevauchent : ' + marques[k].t);
    }
    var bouts = [], pos = 0;
    marques.forEach(function (m) {
      if (m.debut > pos) bouts.push({ texte: texte.slice(pos, m.debut) });
      bouts.push({ texte: m.t, signe: m.i });
      pos = m.fin;
    });
    if (pos < texte.length) bouts.push({ texte: texte.slice(pos) });
    return bouts;
  }

  /* ---------- cycle de vie ---------- */
  function start(root) {
    stopTimer();
    st = { root: root, d: 0, score: 0, lettres: [], phase: 'intro', res: null, sub: null,
           enPause: false, reste: 0, finFn: null, pouce: false, bonusChoix: null };
    root.onclick = onClick;
    render();
  }
  function stop() { stopTimer(); if (st) st.root.onclick = null; st = null; }

  /* ---------- chrono ---------- */
  function lancerChrono(duree, finFn) {
    stopTimer();
    st.fin = Date.now() + duree * 1000;
    st.debut = Date.now();
    st.finFn = finFn;
    st.enPause = false;
    battre();
  }
  function battre() {
    timer = setInterval(function () {
      if (!st || st.enPause) return;
      var r = Math.max(0, Math.ceil((st.fin - Date.now()) / 1000));
      majChrono(r);
      // Les dix dernières secondes se voient du fond de la salle, et
      // s'entendent une seule fois : counter.mp3 est un lit de 8,1 s, pas un
      // tic. stopTimer() le coupe si on met en pause ou si on saute.
      if (r <= 10 && !st.urgence) {
        st.urgence = true;
        JF.sons.bip('decompte');
      }
      // Le coup de pouce n'apparaît qu'après la minute prévue par le guide.
      if (!st.pouce && st.phase === 'jeu' && Date.now() - st.debut >= K().coupDePouceApres * 1000) {
        st.pouce = true; render();
      }
      if (r <= 0) { stopTimer(); st.finFn(true); }
    }, 250);
  }
  function majChrono(r) {
    var el = document.getElementById('cd');
    if (!el) return;
    el.textContent = Math.floor(r / 60) + ':' + ('0' + r % 60).slice(-2);
    el.classList.toggle('urgent', r <= 30 && !st.enPause);
    // Les dix dernières secondes doivent se voir du fond de la salle.
    el.classList.toggle('tres-urgent', r <= 10 && !st.enPause);
    el.classList.toggle('pause', !!st.enPause);
    if (st.enPause) el.title = 'Chrono en pause'; else el.removeAttribute('title');
  }

  function pausable() { return !!st && (st.phase === 'jeu' || st.phase === 'final') && !!st.finFn; }
  function enPause() { return !!st && !!st.enPause; }
  function pause() {
    if (!pausable() || st.enPause) return false;
    st.enPause = true;
    st.reste = Math.max(0, st.fin - Date.now());
    st.pauseDepuis = Date.now();
    stopTimer();
    majChrono(Math.ceil(st.reste / 1000));
    return true;
  }
  function reprendre() {
    if (!pausable() || !st.enPause) return false;
    // Le temps passé en pause ne compte pas non plus pour le coup de pouce.
    if (st.pauseDepuis) st.debut += Date.now() - st.pauseDepuis;
    st.fin = Date.now() + st.reste;
    st.enPause = false;
    battre();
    majChrono(Math.ceil(st.reste / 1000));
    return true;
  }
  function dossierSuivant() {
    if (!st) return false;
    if (st.phase === 'jeu') { st.enPause = false; clore(false); return true; }
    if (st.phase === 'resultat') { apresResultat(); return true; }
    return false;
  }

  /* ---------- rendu ---------- */
  function render() {
    var p = st.phase, r = st.root;
    if (p === 'intro') r.innerHTML = vueIntro();
    else if (p === 'jeu') r.innerHTML = hud() + '<div class="dossier">' + vueDossier() + '</div>';
    else if (p === 'resultat') r.innerHTML = hud() + vueResultat();
    else if (p === 'final') r.innerHTML = hud() + vueFinal();
    else if (p === 'bonus') r.innerHTML = vueBonus();
    else if (p === 'fin') r.innerHTML = vueFin();
  }

  function enveloppes() {
    return '<span class="env-slots" aria-label="Lettres trouvées">' + K().dossiers.map(function (d, i) {
      var l = st.lettres[i];
      return '<i class="' + (l ? 'pleine' : '') + '">' + (l ? esc(l) : '?') + '</i>';
    }).join('') + '</span>';
  }

  function hud() {
    var titre = st.phase === 'final' ? 'Enveloppe finale'
      : 'Dossier ' + (st.d + 1) + ' / ' + K().dossiers.length + ' · ' + esc(dos().titre);
    var r = Math.max(0, Math.ceil(((st.fin || 0) - Date.now()) / 1000));
    if (st.enPause) r = Math.max(0, Math.ceil((st.reste || 0) / 1000));
    var cls = st.enPause ? ' pause' : (r <= 30 ? ' urgent' : '');
    var chrono = st.phase === 'resultat' ? '' : '<b id="cd" class="cd' + cls + '"' +
      (st.enPause ? ' title="Chrono en pause"' : '') + '>' + Math.floor(r / 60) + ':' + ('0' + r % 60).slice(-2) + '</b>';
    return '<div class="hud"><span class="hud-t">' + titre + '</span>' + chrono + enveloppes() +
      '<b class="pts">' + st.score + ' pts</b></div>';
  }

  function badge() {
    return '<svg class="badge" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="var(--det)"/>' +
      '<circle cx="52" cy="52" r="24" fill="none" stroke="#fff" stroke-width="9"/>' +
      '<path d="M70 70l22 22" stroke="#fff" stroke-width="11" stroke-linecap="round"/></svg>';
  }

  function vueIntro() {
    var k = K();
    return '<section class="ecran centre">' + badge() +
      '<p class="etape">Équipe ' + esc(JF.store.getPseudo()) + '</p><h1>' + esc(k.titre) + '</h1>' +
      '<p class="sous">' + esc(k.sousTitre) + '</p>' +
      '<ol class="regles consignes">' + k.consignes.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ol>' +
      '<ol class="liste-dos">' + k.dossiers.map(function (d) {
        return '<li><b>Dossier ' + d.n + '</b> ' + esc(d.titre) + '</li>';
      }).join('') + '</ol>' +
      '<button class="btn grand" data-act="go">Ouvrir le dossier 1</button></section>';
  }

  /* ----- pièces à conviction ----- */
  function pieceSms(p) {
    var corps = st.sub.bouts.map(function (b) {
      if (b.signe == null) return esc(b.texte);
      var vu = st.sub.trouves[b.signe];
      return '<button class="mot-p' + (vu ? ' vu' : '') + '" data-act="signe" data-i="' + b.signe + '">' + esc(b.texte) + '</button>';
    }).join('');
    return '<div class="phone"><div class="phone-bar"><span>SMS</span><span>14:32</span></div>' +
      '<div class="de"><span class="avatar">?</span><span>' + esc(p.de) + '</span></div>' +
      '<p class="piece-meta">' + esc(p.meta) + '</p>' +
      '<div class="bulle cherche">' + corps + '</div></div>';
  }

  function pieceAppel(p) {
    return '<div class="phone"><div class="phone-bar"><span>Appel</span><span>18:20</span></div>' +
      '<div class="appel-tete"><span class="avatar gros">' + esc(p.nom.charAt(0)) + '</span>' +
      '<b>' + esc(p.nom) + '</b><small>' + esc(p.sous) + '</small><em class="masque">' + esc(p.numero) + '</em></div>' +
      '<div class="bulle chat">' + p.dialogue.map(function (l) {
        return '<div class="' + (l.qui === 'Awa' ? 'b-out' : 'b-in') + '"><b>' + esc(l.qui) + '</b> ' + esc(l.t) + '</div>';
      }).join('') + '</div></div>';
  }

  function pieceMessages(p) {
    return '<div class="phone"><div class="phone-bar"><span>Réseau social</span><span>19:07</span></div>' +
      '<div class="de"><span class="avatar">' + esc(p.de.charAt(0)) + '</span><span>' + esc(p.de) + '</span></div>' +
      '<p class="piece-meta">' + esc(p.messagePrive.meta) + '</p>' +
      '<div class="bulle chat"><div class="b-in">' + esc(p.messagePrive.t) + '</div></div>' +
      '<p class="piece-meta">' + esc(p.publication.meta) + '</p>' +
      '<div class="bulle chat"><div class="b-in">' + esc(p.publication.t) +
      '<span class="faux-lien">' + esc(p.publication.lien) + '</span></div></div></div>';
  }

  /* Profil de Nina refait en HTML : chaque élément de l'en-tête et chaque
     publication est touchable, et renvoie vers 0, 1 ou plusieurs des 4 infos
     attendues (champ « ou » du kit). La publication 3 ne porte aucune des 4 :
     c'est celle qui pose problème à quelqu'un d'autre, question suivante. */
  function cibles(d) {
    var m = {};
    d.piece.entete.forEach(function (t) { m['entete:' + t] = { libelle: t, infos: [] }; });
    d.piece.publications.forEach(function (p) { m['publication:' + p.n] = { libelle: 'Publication ' + p.n, infos: [] }; });
    d.infos.forEach(function (info) {
      info.ou.forEach(function (cle) { if (m[cle]) m[cle].infos.push(info.id); });
    });
    return m;
  }

  function pieceProfil(d) {
    var p = d.piece;
    function touche(cle, contenu, classe) {
      var pris = !!st.sub.cibles[cle];
      return '<button class="' + classe + (pris ? ' marque' : '') + '" data-act="cible" data-cle="' + esc(cle) + '">' + contenu + '</button>';
    }
    var entete = p.entete.map(function (t) { return touche('entete:' + t, esc(t), 'pz'); }).join('');
    var pubs = p.publications.map(function (pu) {
      var inner = '<em>Publication ' + pu.n + '</em>' +
        (pu.texte ? '<span>' + esc(pu.texte) + '</span>' : '') +
        (pu.image ? '<span class="p-img">' + esc(pu.image) + '</span>' : '');
      return touche('publication:' + pu.n, inner, 'pub');
    }).join('');
    return '<div class="profil"><div class="p-tete"><span class="avatar gros">' + esc(p.pseudo.charAt(0)) + '</span>' +
      '<div><b>' + esc(p.pseudo) + '</b><small>' + esc(p.reseau) + '</small></div></div>' +
      '<div class="p-bio">' + entete + '</div><div class="p-pubs">' + pubs + '</div></div>';
  }

  function piece(d) {
    if (d.piece.type === 'sms') return pieceSms(d.piece);
    if (d.piece.type === 'appel') return pieceAppel(d.piece);
    if (d.piece.type === 'profil') return pieceProfil(d);
    if (d.piece.type === 'messages') return pieceMessages(d.piece);
    return '';
  }

  /* ----- les questions, dossier par dossier ----- */
  function pouce(d) {
    if (!st.pouce) return '';
    return '<div class="pouce">' + (st.sub.pouceOuvert
      ? '<p class="pouce-t"><b>Coup de pouce</b> ' + esc(d.coupDePouce) + '</p>'
      : '<button class="btn ghost petit" data-act="pouce">Coup de pouce</button>') + '</div>';
  }

  function listeChoix(choix, act, avecLettres) {
    return '<div class="choix-l">' + choix.map(function (c, i) {
      var l = avecLettres ? c.l : 'ABCDEFG'.charAt(i);
      return '<button class="opt" data-act="' + act + '" data-i="' + i + '"><span>' + esc(l) + '</span>' + esc(c.t) + '</button>';
    }).join('') + '</div>';
  }

  function reponseDonnee(rep, choix, bonneAction) {
    if (rep == null) return '';
    var c = choix[rep], bon = choix.filter(function (x) { return x.ok; })[0];
    return '<ul class="explic"><li class="' + (c.ok ? 'ok' : 'ko') + '"><b>' +
      (c.ok ? 'Bonne réponse' : 'Mauvaise réponse') + '</b> ' + esc(c.t) + '</li>' +
      (c.ok ? '' : '<li class="ok"><b>La bonne réponse</b> ' + esc(bon.t) + '</li>') +
      (bonneAction ? '<li class="ok"><b>À retenir</b> ' + esc(bonneAction) + '</li>' : '') +
      '</ul><button class="btn" data-act="etape">Terminer le dossier</button>';
  }

  function infosTrouvees(d) {
    var vues = [];
    Object.keys(st.sub.cibles).forEach(function (cle) {
      if (!st.sub.cibles[cle]) return;
      (st.sub.map[cle] ? st.sub.map[cle].infos : []).forEach(function (id) {
        if (vues.indexOf(id) < 0) vues.push(id);
      });
    });
    return vues;
  }

  function vueDossier() {
    var d = dos(), s = st.sub, e = etape();
    var tete = '<h1>' + esc(d.titre) + '</h1>';
    var q = '';

    if (e === 'signes') {
      var n = d.signes.length, tr = Object.keys(s.trouves).length;
      q = '<p class="sous">' + esc(d.question1) + '</p>' +
        '<p class="compteur">Signes entourés : <b>' + tr + ' / ' + d.minimum + '</b>' +
        (tr >= d.minimum ? ' — il y en a ' + n + ' en tout' : '') + '</p>' +
        '<ul class="explic">' + d.signes.map(function (sg, i) {
          return s.trouves[i] ? '<li class="ok"><b>« ' + esc(sg.passage) + ' »</b> ' + esc(sg.signe) + '</li>' : '';
        }).join('') + '</ul>' +
        '<button class="btn" data-act="etape"' + (tr < d.minimum ? ' disabled' : '') + '>' +
        (tr < d.minimum ? 'Il en faut au moins ' + d.minimum : 'Question suivante') + '</button>';
    } else if (e === 'q2') {
      q = '<p class="sous">' + esc(d.question2) + '</p>' + listeChoix(d.choix2, 'choix2', false) +
        reponseDonnee(s.q2, d.choix2, d.bonneAction);
    } else if (e === 'cartes') {
      q = '<p class="sous">' + esc(d.question1) + '</p>' + listeChoix(d.cartes, 'carte', true) +
        reponseDonnee(s.carte, d.cartes, null);
    } else if (e === 'vraifaux') {
      q = '<p class="sous">' + esc(d.question2) + '</p>' +
        '<div class="choix-l deux">' + ['VRAI', 'FAUX'].map(function (v) {
          return '<button class="opt" data-act="vf" data-v="' + v + '"><span>' + v.charAt(0) + '</span>' + v + '</button>';
        }).join('') + '</div>' +
        (s.vf ? '<ul class="explic"><li class="' + (s.vf === d.reponse2 ? 'ok' : 'ko') + '"><b>' +
          (s.vf === d.reponse2 ? 'Bonne réponse : ' + esc(d.reponse2) : 'La bonne réponse était ' + esc(d.reponse2)) +
          '</b> ' + esc(d.explication2) + '</li></ul>' +
          '<button class="btn" data-act="etape">Terminer le dossier</button>' : '');
    } else if (e === 'infos') {
      var trouvees = infosTrouvees(d);
      q = '<p class="sous">' + esc(d.question1) + '</p>' +
        '<p class="compteur">Informations trouvées : <b>' + trouvees.length + ' / ' + d.infos.length + '</b></p>' +
        '<ul class="explic">' + d.infos.map(function (info) {
          return trouvees.indexOf(info.id) >= 0 ? '<li class="ok"><b>' + esc(info.nom) + '</b></li>' : '';
        }).join('') + '</ul>' +
        '<button class="btn" data-act="etape"' + (trouvees.length < d.infos.length ? ' disabled' : '') + '>' +
        (trouvees.length < d.infos.length ? 'Il manque des informations' : 'Question suivante') + '</button>';
    } else if (e === 'publication') {
      q = '<p class="sous">' + esc(d.question2) + '</p>' +
        '<div class="choix-l">' + d.piece.publications.map(function (pu) {
          return '<button class="opt" data-act="pub" data-n="' + pu.n + '"><span>' + pu.n + '</span>Publication ' + pu.n + '</button>';
        }).join('') + '</div>' +
        (s.pub ? '<ul class="explic"><li class="' + (s.pub === d.reponse2 ? 'ok' : 'ko') + '"><b>' +
          (s.pub === d.reponse2 ? 'Bonne réponse : publication ' + d.reponse2 : 'C\'était la publication ' + d.reponse2) +
          '</b> ' + esc(d.explication2) + '</li></ul>' +
          '<button class="btn" data-act="etape">Question suivante</button>' : '');
    } else if (e === 'q3') {
      q = '<p class="sous">' + esc(d.question3) + '</p>' + listeChoix(d.choix3, 'choix3', false) +
        reponseDonnee(s.q3, d.choix3, null);
    } else if (e === 'retirer') {
      q = '<p class="sous">' + esc(d.consigne) + '</p><p class="sous">' + esc(d.question1) + '</p>' +
        '<div class="cartes-a">' + d.actions.map(function (a) {
          var pris = s.retires.indexOf(a.l) >= 0;
          return '<button class="carte-a' + (pris ? ' pris' : '') + '" data-act="retirer" data-l="' + a.l + '">' +
            '<b>' + a.l + '</b>' + esc(a.t) + '</button>';
        }).join('') + '</div>' +
        '<p class="aide">Touchez une carte pour la retirer, touchez-la encore pour la remettre.</p>' +
        (s.retireRate ? '<p class="oups">Ce ne sont pas les bonnes. Cherchez les deux actions à ne surtout pas faire.</p>' : '') +
        '<button class="btn" data-act="etape"' + (s.retires.length !== d.retirer.length ? ' disabled' : '') + '>' +
        'Valider les cartes retirées</button>';
    } else if (e === 'ordre') {
      var restantes = d.actions.filter(function (a) { return d.retirer.indexOf(a.l) < 0; });
      var slots = restantes.map(function (_, i) {
        var l = s.seq[i], a = l && restantes.filter(function (x) { return x.l === l; })[0];
        return '<li class="slot' + (a ? ' plein' : '') + '"><span>' + (i + 1) + '</span>' +
          (a ? '<b>' + a.l + '</b> ' + esc(a.t) : 'Touchez une action') + '</li>';
      }).join('');
      q = '<p class="sous">' + esc(d.question2) + '</p>' +
        '<div class="cartes-a">' + restantes.map(function (a) {
          var pos = s.seq.indexOf(a.l);
          return '<button class="carte-a' + (pos >= 0 ? ' pris' : '') + '" data-act="ranger" data-l="' + a.l + '">' +
            '<b>' + (pos >= 0 ? (pos + 1) : a.l) + '</b>' + esc(a.t) + '</button>';
        }).join('') + '</div>' +
        '<ol class="slots">' + slots + '</ol>' +
        '<button class="btn" data-act="etape"' + (s.seq.length < restantes.length ? ' disabled' : '') + '>Valider l\'ordre</button>';
    }

    return '<div class="det-grille">' + piece(d) + '<div class="panneau">' + tete + q + pouce(d) + '</div></div>';
  }

  /* ---------- correction ---------- */
  function vueResultat() {
    var d = dos(), s = st.sub, r = st.res;
    var corr = '<ul class="explic">';
    if (d.n === 1) {
      corr += d.signes.map(function (sg, i) {
        return '<li class="' + (s.trouves[i] ? 'ok' : 'ko') + '"><b>« ' + esc(sg.passage) + ' »</b> ' + esc(sg.signe) + '</li>';
      }).join('') + '<li class="ok"><b>Que faire</b> ' + esc(d.bonneAction) + '</li>';
    } else if (d.n === 2) {
      var bonneC = d.cartes.filter(function (c) { return c.ok; })[0];
      corr += '<li class="' + (s.carte != null && d.cartes[s.carte].ok ? 'ok' : 'ko') + '"><b>Carte ' + esc(bonneC.l) + '</b> ' + esc(bonneC.t) + '</li>' +
        '<li class="' + (s.vf === d.reponse2 ? 'ok' : 'ko') + '"><b>' + esc(d.reponse2) + '</b> ' + esc(d.explication2) + '</li>';
    } else if (d.n === 3) {
      var tr = infosTrouvees(d);
      corr += d.infos.map(function (info) {
        return '<li class="' + (tr.indexOf(info.id) >= 0 ? 'ok' : 'ko') + '"><b>' + esc(info.nom) + '</b></li>';
      }).join('') +
        '<li class="' + (s.pub === d.reponse2 ? 'ok' : 'ko') + '"><b>Publication ' + d.reponse2 + '</b> ' + esc(d.explication2) + '</li>';
    } else if (d.n === 4) {
      corr += '<li class="' + (s.retireOk ? 'ok' : 'ko') + '"><b>Cartes à retirer : ' + d.retirer.join(' et ') + '</b> ' +
        esc(d.actions.filter(function (a) { return d.retirer.indexOf(a.l) >= 0; }).map(function (a) { return a.t; }).join(' / ')) + '</li>' +
        '<li class="' + (s.ordreOk ? 'ok' : 'ko') + '"><b>Ordre attendu : ' + d.ordre.join(' ') + '</b> ' + esc(d.regleValidation) + '</li>';
    }
    corr += '</ul>';
    var dernier = st.d === K().dossiers.length - 1;
    return '<section class="resultat"><div class="lettre-gagnee">' +
      '<svg viewBox="0 0 160 110" aria-hidden="true"><rect x="4" y="14" width="152" height="92" rx="10" fill="var(--det)"/>' +
      '<path d="M4 22l76 50 76-50" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/></svg>' +
      '<b>' + esc(d.lettre) + '</b></div>' +
      '<div><p class="etape">' + (r.timeout ? 'Temps écoulé' : 'Dossier bouclé') + '</p>' +
      '<h1>Lettre obtenue : ' + esc(d.lettre) + '</h1>' +
      '<p class="sous">+' + r.pts + ' points sur ' + POINTS + '.</p></div></section>' + corr +
      '<div class="pied"><span></span><button class="btn" data-act="suivant">' +
      (dernier ? 'Ouvrir l\'enveloppe finale' : 'Dossier suivant') + '</button></div>';
  }

  /* ---------- enveloppe finale ---------- */
  function vueFinal() {
    var k = K(), s = st.sub;
    var tuiles = s.tuiles.map(function (l, i) {
      return '<button class="tuile' + (s.pose.indexOf(i) >= 0 ? ' pris' : '') + '" data-act="tuile" data-i="' + i + '">' + esc(l) + '</button>';
    }).join('');
    var cases = [0, 1, 2, 3].map(function (i) {
      return '<span class="case">' + (s.pose[i] != null ? esc(s.tuiles[s.pose[i]]) : '') + '</span>';
    }).join('');
    if (s.ouvert) {
      return '<section class="ecran centre final"><p class="etape">' + (s.timeout ? 'Temps écoulé' : 'Enveloppe ouverte') + '</p>' +
        '<h1>Le mot est <span class="mot-final">' + esc(k.final.mot) + '</span></h1>' +
        '<h2>Les cinq réflexes cyber</h2><ol class="regles">' +
        k.reflexes.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ol>' +
        '<div class="diplome"><p class="dip-t">Diplôme de Cyber Détectives</p>' +
        '<p class="dip-n">' + esc(JF.store.getPseudo()) + '</p>' +
        '<p class="dip-s">a résolu les 4 dossiers et trouvé le mot ' + esc(k.final.mot) + '</p>' +
        '<p class="dip-d">Journée Ivoirienne de la Famille · 5 décembre 2026</p></div>' +
        '<div class="pied"><button class="btn ghost" data-act="bonus">Question bonus</button>' +
        '<button class="btn grand" data-act="fin">Voir notre rang</button></div></section>';
    }
    return '<section class="ecran centre final"><h1>L\'enveloppe finale</h1>' +
      '<p class="sous">Remettez les 4 lettres dans l\'ordre pour former le mot secret.</p>' +
      '<p class="indice"><b>Indice de la carte ' + esc(k.dossiers[3].lettre) + '</b> ' + esc(k.final.indiceCarteT) + '</p>' +
      '<div class="cases' + (s.erreur ? ' secoue' : '') + '">' + cases + '</div>' +
      '<div class="tuiles">' + tuiles + '</div>' +
      (s.essais ? '<p class="oups">Pas encore. Essayez un autre ordre.</p>' : '') +
      '<button class="btn ghost petit" data-act="effacerMot">Recommencer le mot</button></section>';
  }

  function vueBonus() {
    var k = K();
    return '<section class="ecran centre"><p class="etape">Pour les équipes qui ont fini en avance</p>' +
      '<h1>Question bonus</h1><p class="sous">' + esc(k.bonus) + '</p>' +
      '<div class="choix-l">' + k.dossiers.map(function (d) {
        return '<button class="opt' + (st.bonusChoix === d.n ? ' choisi' : '') + '" data-act="bchoix" data-n="' + d.n + '">' +
          '<span>' + d.n + '</span>' + esc(d.titre) + '</button>';
      }).join('') + '</div>' +
      (st.bonusChoix ? '<p class="sous">Il n\'y a pas de mauvaise réponse : expliquez pourquoi à votre animateur.</p>' : '') +
      '<div class="pied"><span></span><button class="btn" data-act="fin">Voir notre rang</button></div></section>';
  }

  function vueFin() {
    var k = K();
    return '<section class="ecran centre">' + badge() +
      '<p class="etape">Équipe ' + esc(JF.store.getPseudo()) + '</p>' +
      '<h1>' + st.score + ' points</h1>' +
      '<p class="phrase-forte">' + esc(k.phraseImportante) + '</p>' +
      '<h2>Les cinq réflexes cyber</h2><ol class="regles">' +
      k.reflexes.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ol>' +
      '<h2>On en parle</h2><ul class="regles">' +
      k.echanges.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>' +
      '<div class="pied"><button class="btn ghost" data-act="rejouer">Nouvelle équipe</button>' +
      '<a class="btn" href="#classement">Voir le classement</a></div></section>';
  }

  /* ---------- logique ---------- */
  function ouvrirDossier() {
    var d = dos();
    st.phase = 'jeu';
    st.pouce = false;
    st.sub = { e: 0, trouves: {}, q2: null, carte: null, vf: null,
               cibles: {}, pub: null, q3: null, retires: [], retireRate: false, seq: [] };
    if (d.piece.type === 'sms') st.sub.bouts = segmenter(d.piece.texte, d.signes);
    if (d.piece.type === 'profil') st.sub.map = cibles(d);
    lancerChrono(dureeDossier(), clore);
    render();
  }

  /* Fin d'un dossier : on compte les points, on donne la lettre dans tous les
     cas (le guide dit « après 4 minutes : donner la réponse et la lettre »,
     une équipe n'est donc jamais bloquée), et on montre la correction. */
  function clore(timeout) {
    stopTimer();
    var d = dos(), s = st.sub, pts = 0, part = POINTS / etapes().length;

    if (d.n === 1) {
      pts += part * Math.min(1, Object.keys(s.trouves).length / d.minimum);
      if (s.q2 != null && d.choix2[s.q2].ok) pts += part;
    } else if (d.n === 2) {
      if (s.carte != null && d.cartes[s.carte].ok) pts += part;
      if (s.vf === d.reponse2) pts += part;
    } else if (d.n === 3) {
      pts += part * infosTrouvees(d).length / d.infos.length;
      if (s.pub === d.reponse2) pts += part;
      if (s.q3 != null && d.choix3[s.q3].ok) pts += part;
    } else if (d.n === 4) {
      s.retireOk = s.retires.length === d.retirer.length &&
        d.retirer.every(function (l) { return s.retires.indexOf(l) >= 0; });
      s.ordreOk = ordreAccepte(d, s.seq);
      if (s.retireOk) pts += part;
      if (s.ordreOk) pts += part;
    }

    pts = Math.max(0, Math.round(pts));
    st.score += pts;
    st.lettres[st.d] = d.lettre;
    st.res = { pts: pts, timeout: !!timeout };
    st.phase = 'resultat';
    JF.sons.bip(timeout ? 'tempsEcoule' : 'lettre');
    render();
    window.scrollTo(0, 0);
    if (JF.effets) {
      JF.effets.toast(timeout
        ? 'Temps écoulé · lettre ' + d.lettre + ' tout de même'
        : 'Lettre ' + d.lettre + ' gagnée · +' + pts + ' points', timeout ? 'alerte' : 'ok');
      // Salve mesurée : ça arrive quatre fois, l'enveloppe finale doit rester
      // le moment le plus fort.
      if (!timeout) JF.effets.confettis({ nombre: 55, duree: 1700 });
    }
  }

  /* Règle du kit : « Accepter si F et C sont en premier (F 1er, C 2e).
     L'ordre de A, G et D peut varier. » */
  function ordreAccepte(d, seq) {
    var restantes = d.actions.filter(function (a) { return d.retirer.indexOf(a.l) < 0; })
      .map(function (a) { return a.l; });
    if (seq.length !== restantes.length) return false;
    if (seq[0] !== d.ordre[0] || seq[1] !== d.ordre[1]) return false;
    return restantes.every(function (l) { return seq.indexOf(l) >= 0; });
  }

  function apresResultat() {
    if (st.d < K().dossiers.length - 1) { st.d++; ouvrirDossier(); } else ouvrirFinal();
    window.scrollTo(0, 0);
  }

  function ouvrirFinal() {
    st.phase = 'final';
    st.sub = { tuiles: JF.melange(K().final.lettres.slice()), pose: [], essais: 0, ouvert: false };
    lancerChrono(dureeFinal(), function () { st.sub.ouvert = true; st.sub.timeout = true; render(); });
    render();
  }

  function poserTuile(i) {
    var s = st.sub;
    if (s.ouvert || s.pose.indexOf(i) >= 0 || s.pose.length >= 4) return;
    s.pose.push(i); s.erreur = false;
    if (s.pose.length === 4) {
      var mot = s.pose.map(function (k) { return s.tuiles[k]; }).join('');
      if (mot === K().final.mot) {
        stopTimer(); s.ouvert = true; JF.sons.bip('enveloppe');
        render();
        celebrerLeMot();
        return;
      }
      s.essais++; s.erreur = true; s.pose = []; JF.sons.bip('ko');
    }
    render();
  }

  /* Le moment de la photo de groupe : le mot se compose lettre par lettre,
     chaque lettre sonne, et la célébration tombe quand le mot est entier. */
  function celebrerLeMot() {
    if (!JF.effets) return;
    var hote = document.querySelector('.mot-final');
    if (!hote) return;
    JF.effets.confettis({ nombre: 170, duree: 4200 });
    JF.effets.composer(hote, K().final.mot,
      function () { JF.sons.bip('lettre'); },
      function () {
        JF.sons.bip('celebration');
        JF.effets.toast('Mot trouvé : ' + K().final.mot, 'ok', 3600);
      });
  }

  function avancerEtape() {
    if (st.sub.e < etapes().length - 1) { st.sub.e++; render(); window.scrollTo(0, 0); }
    else clore(false);
  }

  function onClick(e) {
    var b = e.target.closest('[data-act]');
    if (!b || b.disabled || !st) return;
    var act = b.dataset.act, s = st.sub;
    var d = (st.phase === 'jeu' || st.phase === 'resultat') ? dos() : null;

    if (act === 'go') { ouvrirDossier(); return; }
    if (act === 'pouce') { s.pouceOuvert = true; render(); return; }
    if (act === 'signe') {
      var i = Number(b.dataset.i);
      if (!s.trouves[i]) JF.sons.bip('ok');
      s.trouves[i] = true;
      render(); return;
    }
    if (act === 'cible') {
      var cle = b.dataset.cle;
      s.cibles[cle] = !s.cibles[cle];
      JF.sons.bip((s.map[cle] && s.map[cle].infos.length) ? 'ok' : 'ko');
      render(); return;
    }
    if (act === 'choix2') { s.q2 = Number(b.dataset.i); JF.sons.bip(d.choix2[s.q2].ok ? 'ok' : 'ko'); render(); return; }
    if (act === 'carte') { s.carte = Number(b.dataset.i); JF.sons.bip(d.cartes[s.carte].ok ? 'ok' : 'ko'); render(); return; }
    if (act === 'vf') { s.vf = b.dataset.v; JF.sons.bip(s.vf === d.reponse2 ? 'ok' : 'ko'); render(); return; }
    if (act === 'pub') { s.pub = Number(b.dataset.n); JF.sons.bip(s.pub === d.reponse2 ? 'ok' : 'ko'); render(); return; }
    if (act === 'choix3') { s.q3 = Number(b.dataset.i); JF.sons.bip(d.choix3[s.q3].ok ? 'ok' : 'ko'); render(); return; }
    if (act === 'retirer') {
      var l = b.dataset.l, p = s.retires.indexOf(l);
      if (p >= 0) s.retires.splice(p, 1);
      else if (s.retires.length < d.retirer.length) s.retires.push(l);
      s.retireRate = false;
      render(); return;
    }
    if (act === 'ranger') {
      var la = b.dataset.l, pa = s.seq.indexOf(la);
      if (pa >= 0) s.seq.splice(pa, 1); else s.seq.push(la);
      render(); return;
    }
    if (act === 'etape') {
      // Dossier 4 : on ne passe au rangement que si les deux bonnes cartes sont retirées.
      if (d && d.n === 4 && etape() === 'retirer') {
        var bon = d.retirer.every(function (x) { return s.retires.indexOf(x) >= 0; });
        if (!bon) { s.retireRate = true; JF.sons.bip('ko'); render(); return; }
      }
      avancerEtape(); return;
    }
    if (act === 'suivant') { apresResultat(); return; }
    if (act === 'tuile') { poserTuile(Number(b.dataset.i)); return; }
    if (act === 'effacerMot') { s.pose = []; s.erreur = false; render(); return; }
    if (act === 'bonus') { st.phase = 'bonus'; render(); window.scrollTo(0, 0); return; }
    if (act === 'bchoix') { st.bonusChoix = Number(b.dataset.n); render(); return; }
    if (act === 'fin') { st.phase = 'fin'; JF.store.ajouter('detective', st.score); render(); window.scrollTo(0, 0); return; }
    if (act === 'rejouer') { location.hash = 'accueil'; return; }
  }

  return {
    start: start, stop: stop,
    pause: pause, reprendre: reprendre, enPause: enPause, pausable: pausable,
    dossierSuivant: dossierSuivant,
    /* exposés pour les tests : la règle d'ordre et le découpage du SMS sont les
       deux endroits où une erreur serait invisible à l'écran. */
    ordreAccepte: ordreAccepte, segmenter: segmenter,
    maxScore: function () { return POINTS * K().dossiers.length; }
  };
})();
