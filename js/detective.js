/* Jeu 2 — « Cyber Détectives » en équipe : 4 dossiers chronométrés, chacun donne une lettre,
   puis l'enveloppe finale s'ouvre avec le mot formé par les 4 lettres. */
window.JF = window.JF || {};

JF.Detective = (function () {
  var D = JF.DETECTIVE, esc = JF.esc;
  var st = null, timer = null;
  var varianteImposee = null;   // uniquement pour les tests, voir forcerVariante()

  function stopTimer() { if (timer) clearInterval(timer); timer = null; }

  /* Affiche le temps restant dans le HUD, avec la pastille de pause le cas echeant. */
  function majChrono(r) {
    var el = document.getElementById('cd');
    if (!el) return;
    el.textContent = Math.floor(r / 60) + ':' + ('0' + r % 60).slice(-2);
    el.classList.toggle('urgent', r <= 30 && !st.enPause);
    el.classList.toggle('pause', !!st.enPause);
    if (st.enPause) el.title = 'Chrono en pause'; else el.removeAttribute('title');
  }
  /* Le dossier courant = les champs portes par le dossier (lettre, type, points,
     qui ne changent JAMAIS d'une variante a l'autre) fusionnes avec la variante
     tiree. C'est ce qui garantit que les 4 lettres forment toujours STOP. */
  function dos() {
    var d = D.dossiers[st.d];
    var v = d.variantes[st.vari[st.d]] || d.variantes[0];
    var o = { lettre: d.lettre, type: d.type, points: d.points };
    for (var k in v) { if (Object.prototype.hasOwnProperty.call(v, k)) o[k] = v[k]; }
    return o;
  }

  /* Un tirage par dossier et par partie : deux equipes voisines ne tombent pas
     sur les memes scenarios, donc ne peuvent pas se copier. */
  function tirerVariantes() {
    return D.dossiers.map(function (d) {
      if (varianteImposee != null) return Math.min(varianteImposee, d.variantes.length - 1);
      return Math.floor(Math.random() * d.variantes.length);
    });
  }

  // Reservee aux tests : fige la variante pour rendre un parcours reproductible.
  function forcerVariante(n) { varianteImposee = n; }
  function maxScore() { return D.dossiers.reduce(function (s, d) { return s + d.points; }, 0) + D.final.bonus[0]; }

  function start(root) {
    stopTimer();
    st = { root: root, d: 0, score: 0, lettres: [], phase: 'intro', res: null, sub: null, enPause: false, reste: 0, finFn: null };
    st.vari = tirerVariantes();
    root.onclick = onClick;
    render();
  }
  function stop() { stopTimer(); if (st) st.root.onclick = null; st = null; }

  /* ---------- chrono ---------- */
  function lancerChrono(duree, finFn) {
    stopTimer();
    st.fin = Date.now() + duree * 1000;
    st.finFn = finFn;              // retenu pour pouvoir relancer apres une pause
    st.enPause = false;
    battre();
  }

  function battre() {
    timer = setInterval(function () {
      if (!st || st.enPause) return;
      var r = Math.max(0, Math.ceil((st.fin - Date.now()) / 1000));
      majChrono(r);
      if (r <= 0) { stopTimer(); st.finFn(true); }
    }, 250);
  }

  /* ---------- pause animateur ---------- */
  function pausable() { return !!st && (st.phase === 'jeu' || st.phase === 'final') && !!st.finFn; }
  function enPause() { return !!st && !!st.enPause; }

  function pause() {
    if (!pausable() || st.enPause) return false;
    st.enPause = true;
    st.reste = Math.max(0, st.fin - Date.now());   // on fige le temps restant
    stopTimer();
    majChrono(Math.ceil(st.reste / 1000));
    return true;
  }

  function reprendre() {
    if (!pausable() || !st.enPause) return false;
    st.fin = Date.now() + st.reste;                // on repart d'ou on s'etait arrete
    st.enPause = false;
    battre();
    majChrono(Math.ceil(st.reste / 1000));
    return true;
  }

  /* Passer au dossier suivant sans attendre : on valide ce qui est fait,
     puis on enchaine comme le bouton « Dossier suivant ». */
  function dossierSuivant() {
    if (!st) return false;
    if (st.phase === 'jeu') { st.enPause = false; validerDossier(false); return true; }
    if (st.phase === 'resultat') {
      if (st.d < D.dossiers.length - 1) { st.d++; ouvrirDossier(); } else ouvrirFinal();
      window.scrollTo(0, 0);
      return true;
    }
    return false;
  }

  /* ---------- rendu ---------- */
  function render() {
    var p = st.phase, r = st.root;
    if (p === 'intro') r.innerHTML = vueIntro();
    else if (p === 'jeu') r.innerHTML = hud() + '<div class="dossier">' + vueDossier() + '</div>';
    else if (p === 'resultat') r.innerHTML = hud() + vueResultat();
    else if (p === 'final') r.innerHTML = hud() + vueFinal();
    else if (p === 'fin') r.innerHTML = vueFin();
  }

  function enveloppes() {
    return '<span class="env-slots" aria-label="Lettres trouvées">' + D.dossiers.map(function (d, i) {
      var l = st.lettres[i];
      return '<i class="' + (l ? 'pleine' : '') + '">' + (l ? esc(l) : '?') + '</i>';
    }).join('') + '</span>';
  }

  function hud() {
    var titre = st.phase === 'final' ? 'Enveloppe finale' : 'Dossier ' + (st.d + 1) + ' / ' + D.dossiers.length + ' · ' + esc(dos().titre);
    var r = Math.max(0, Math.ceil(((st.fin || 0) - Date.now()) / 1000));
    if (st.enPause) r = Math.max(0, Math.ceil((st.reste || 0) / 1000));
    var cls = st.enPause ? ' pause' : (r <= 30 ? ' urgent' : '');
    var chrono = st.phase === 'resultat' ? '' : '<b id="cd" class="cd' + cls + '"' +
      (st.enPause ? ' title="Chrono en pause"' : '') + '>' +
      Math.floor(r / 60) + ':' + ('0' + r % 60).slice(-2) + '</b>';
    return '<div class="hud"><span class="hud-t">' + titre + '</span>' + chrono + enveloppes() + '<b class="pts">' + st.score + ' pts</b></div>';
  }

  function vueIntro() {
    var liste = D.dossiers.map(function (d, i) {
      var v = d.variantes[st.vari[i]] || d.variantes[0];
      return '<li><b>Dossier ' + (i + 1) + '</b> ' + esc(v.titre) + '</li>';
    }).join('');
    return '<section class="ecran centre"><svg class="badge" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="var(--det)"/><circle cx="52" cy="52" r="24" fill="none" stroke="#fff" stroke-width="9"/><path d="M70 70l22 22" stroke="#fff" stroke-width="11" stroke-linecap="round"/></svg>' +
      '<p class="etape">Équipe ' + esc(JF.store.getPseudo()) + '</p><h1>Cyber Détectives</h1>' +
      '<p class="sous">4 dossiers de ' + Math.round(D.dureeDossier / 60) + ' minutes. Chaque dossier résolu vous donne une lettre. Avec les 4 lettres, vous ouvrez l\'enveloppe finale. Discutez, mettez-vous d\'accord, puis touchez.</p>' +
      '<ol class="liste-dos">' + liste + '</ol>' +
      '<button class="btn grand" data-act="go">Ouvrir le dossier 1</button></section>';
  }

  /* ----- les 4 types de dossiers ----- */
  function vueDossier() {
    var d = dos();
    var tete = '<h1>' + esc(d.titre) + '</h1><p class="sous">' + esc(d.consigne) + '</p>';
    if (d.type === 'indices') return vueIndices(d, tete);
    if (d.type === 'dialogue') return vueDialogue(d, tete);
    if (d.type === 'profil') return vueProfil(d, tete, false);
    if (d.type === 'ordre') return vueOrdre(d, tete);
  }

  function telephone(d, contenu) {
    return '<div class="phone"><div class="phone-bar"><span>' + esc(d.app) + '</span><span>09:41</span></div>' +
      '<div class="de"><span class="avatar">' + esc(d.de.charAt(0)) + '</span><span>' + esc(d.de) + '</span></div>' + contenu + '</div>';
  }

  // Dossier « indices » : chaque mot est cliquable, on ne voit pas où commencent les indices.
  function vueIndices(d, tete) {
    var nb = d.corps.filter(function (c) { return typeof c === 'object'; }).length;
    var trouves = Object.keys(st.sub.trouves).length;
    var corps = d.corps.map(function (c, k) {
      var txt = typeof c === 'string' ? c : c.t;
      if (typeof c === 'object' && st.sub.trouves[k]) return '<mark class="indice vu">' + esc(txt) + '</mark>';
      return txt.split(/( +)/).map(function (w) {
        return /^ *$/.test(w) ? w : '<span class="mot" data-act="mot" data-k="' + k + '">' + esc(w) + '</span>';
      }).join('');
    }).join('');
    var expl = d.corps.map(function (c, k) {
      return typeof c === 'object' && st.sub.trouves[k] ? '<li><b>« ' + esc(c.t) + ' »</b> ' + esc(c.i) + '</li>' : '';
    }).join('');
    return '<div class="det-grille">' + telephone(d, '<div class="bulle cherche">' + corps + '</div>') +
      '<div class="panneau">' + tete + '<p class="compteur">Indices trouvés : <b>' + trouves + ' / ' + nb + '</b></p>' +
      (st.sub.rate ? '<p class="oups">Pas ça. Cherchez ce qui cloche vraiment.</p>' : '') +
      (expl ? '<ul class="explic">' + expl + '</ul>' : '') +
      '<button class="btn" data-act="valider">' + (trouves === nb ? 'Dossier résolu' : 'On a fini') + '</button></div></div>';
  }

  function vueDialogue(d, tete) {
    var s = st.sub, fil = '';
    for (var e = 0; e <= s.etape && e < d.etapes.length; e++) {
      fil += '<div class="b-in">' + esc(d.etapes[e].msg) + '</div>';
      var rep = s.reponses[e];
      if (rep != null) fil += '<div class="b-out' + (d.etapes[e].choix[rep].ok ? '' : ' faux') + '">' + esc(d.etapes[e].choix[rep].t) + '</div>';
    }
    var et = d.etapes[s.etape], rep2 = s.reponses[s.etape], bas;
    if (rep2 == null) {
      bas = '<div class="choix-l">' + et.choix.map(function (c, i) {
        return '<button class="opt" data-act="choix" data-i="' + i + '"><span>' + 'ABC'.charAt(i) + '</span>' + esc(c.t) + '</button>';
      }).join('') + '</div>';
    } else {
      var c = et.choix[rep2], bon = et.choix.filter(function (x) { return x.ok; })[0];
      bas = '<ul class="explic"><li class="' + (c.ok ? 'ok' : 'ko') + '"><b>' + (c.ok ? 'Bonne réponse' : 'Mauvaise réponse') + '</b> ' + esc(c.i) + '</li>' +
        (c.ok ? '' : '<li class="ok"><b>La bonne réponse : « ' + esc(bon.t) + ' »</b> ' + esc(bon.i) + '</li>') + '</ul>' +
        '<button class="btn" data-act="suite">' + (s.etape < d.etapes.length - 1 ? 'Message suivant' : 'Terminer le dossier') + '</button>';
    }
    return '<div class="det-grille">' + telephone(d, '<div class="bulle chat">' + fil + '</div>') +
      '<div class="panneau">' + tete + '<p class="compteur">Message ' + (s.etape + 1) + ' / ' + d.etapes.length + '</p>' + bas + '</div></div>';
  }

  function vueProfil(d, tete, corrige) {
    function pz(e) {
      var m = st.sub.marques[e.id];
      var cl = 'pz' + (m ? ' marque' : '') + (corrige ? (e.danger ? ' danger' : ' sans') : '');
      return '<button class="' + cl + '" data-act="pz" data-id="' + e.id + '"' + (corrige ? ' disabled' : '') + '>' + esc(e.t) + '</button>';
    }
    var bio = d.elements.filter(function (e) { return e.zone === 'bio'; }).map(pz).join('');
    var post = d.elements.filter(function (e) { return e.zone === 'post'; }).map(pz).join('');
    return (tete || '') + '<div class="profil"><div class="p-tete"><span class="avatar gros">' + esc(d.nom.charAt(0)) + '</span><div><b>' + esc(d.pseudo) + '</b><small>' + esc(d.nom) + ' · 312 abonnés</small></div></div>' +
      '<div class="p-bio">' + bio + '</div><div class="p-post"><svg viewBox="0 0 320 120" class="p-photo" aria-hidden="true"><rect width="320" height="120" fill="#f6c48a"/><rect y="92" width="320" height="28" fill="#7aa35a"/>' +
      [40, 92, 144, 196, 248].map(function (x, i) { return '<circle cx="' + (x + 16) + '" cy="58" r="14" fill="' + ['#6b4226', '#8a5a3b', '#5a3720', '#7a4b2e', '#6b4226'][i] + '"/><rect x="' + x + '" y="72" width="32" height="34" rx="10" fill="#fff"/>'; }).join('') +
      '</svg>' + post + '</div></div>' +
      (corrige ? '' : '<div class="panneau large"><button class="btn" data-act="valider">On a fini</button></div>');
  }

  function vueOrdre(d, tete) {
    var seq = st.sub.seq;
    var slots = [0, 1, 2, 3].map(function (i) {
      var a = seq[i] && d.actions.filter(function (x) { return x.id === seq[i]; })[0];
      return '<li class="slot' + (a ? ' plein' : '') + '"><span>' + (i + 1) + '</span>' + (a ? esc(a.t) : 'Touchez une action') + '</li>';
    }).join('');
    var cartes = st.sub.ordreAff.map(function (id) {
      var a = d.actions.filter(function (x) { return x.id === id; })[0], pris = seq.indexOf(id) >= 0;
      return '<button class="carte-a' + (pris ? ' pris' : '') + '" data-act="action" data-id="' + id + '">' + (pris ? '<b>' + (seq.indexOf(id) + 1) + '</b>' : '') + esc(a.t) + '</button>';
    }).join('');
    return tete + '<div class="ordre"><div><h2>Les actions</h2><div class="cartes-a">' + cartes + '</div><p class="aide">Touchez une action déjà choisie pour l\'enlever.</p></div>' +
      '<div><h2>Votre ordre</h2><ol class="slots">' + slots + '</ol>' +
      '<button class="btn" data-act="valider"' + (seq.length < 4 ? ' disabled' : '') + '>Valider l\'ordre</button></div></div>';
  }

  /* ----- correction d'un dossier ----- */
  function vueResultat() {
    var d = dos(), r = st.res, corr = '';
    if (d.type === 'indices') {
      corr = '<ul class="explic">' + d.corps.filter(function (c) { return typeof c === 'object'; }).map(function (c) {
        var k = d.corps.indexOf(c);
        return '<li class="' + (st.sub.trouves[k] ? 'ok' : 'ko') + '"><b>' + (st.sub.trouves[k] ? 'Trouvé' : 'Raté') + ' — « ' + esc(c.t) + ' »</b> ' + esc(c.i) + '</li>';
      }).join('') + '</ul>';
    } else if (d.type === 'dialogue') {
      corr = '<ul class="explic">' + d.etapes.map(function (e, i) {
        var bon = e.choix.filter(function (x) { return x.ok; })[0], rep = st.sub.reponses[i];
        var ok = rep != null && e.choix[rep].ok;
        return '<li class="' + (ok ? 'ok' : 'ko') + '"><b>« ' + esc(bon.t) + ' »</b> ' + esc(bon.i) + '</li>';
      }).join('') + '</ul>';
    } else if (d.type === 'profil') {
      corr = vueProfil(d, '', true) + '<ul class="explic">' + d.elements.map(function (e) {
        var ok = !!st.sub.marques[e.id] === e.danger;
        return '<li class="' + (ok ? 'ok' : 'ko') + '"><b>' + (e.danger ? 'Danger' : 'Sans risque') + ' — « ' + esc(e.t) + ' »</b> ' + esc(e.i) + '</li>';
      }).join('') + '</ul>';
    } else if (d.type === 'ordre') {
      var bons = d.actions.filter(function (a) { return a.rang; }).sort(function (a, b) { return a.rang - b.rang; });
      corr = '<ol class="slots">' + bons.map(function (a, i) {
        return '<li class="slot plein ' + (bienPlacee(a, st.sub.seq) ? 'ok' : 'ko') + '"><span>' + (i + 1) + '</span>' + esc(a.t) + '</li>';
      }).join('') + '</ol><ul class="explic">' + d.actions.filter(function (a) { return !a.rang; }).map(function (a) {
        return '<li class="' + (st.sub.seq.indexOf(a.id) < 0 ? 'ok' : 'ko') + '"><b>Piège — « ' + esc(a.t) + ' »</b> ' + esc(a.i) + '</li>';
      }).join('') + '</ul><p class="sous">' + esc(d.bilan) + '</p>';
    }
    var dernier = st.d === D.dossiers.length - 1;
    return '<section class="resultat"><div class="lettre-gagnee"><svg viewBox="0 0 160 110" aria-hidden="true"><rect x="4" y="14" width="152" height="92" rx="10" fill="var(--det)"/><path d="M4 22l76 50 76-50" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/></svg><b>' + esc(d.lettre) + '</b></div>' +
      '<div><p class="etape">' + (r.timeout ? 'Temps écoulé' : 'Dossier bouclé') + '</p><h1>Lettre obtenue : ' + esc(d.lettre) + '</h1>' +
      '<p class="sous">+' + r.pts + ' points sur ' + d.points + '.</p></div></section>' + corr +
      '<div class="pied"><span></span><button class="btn" data-act="suivant">' + (dernier ? 'Ouvrir l\'enveloppe finale' : 'Dossier suivant') + '</button></div>';
  }

  function vueFinal() {
    var s = st.sub;
    var tuiles = s.tuiles.map(function (l, i) {
      return '<button class="tuile' + (s.pose.indexOf(i) >= 0 ? ' pris' : '') + '" data-act="tuile" data-i="' + i + '">' + esc(l) + '</button>';
    }).join('');
    var cases = [0, 1, 2, 3].map(function (i) { return '<span class="case">' + (s.pose[i] != null ? esc(s.tuiles[s.pose[i]]) : '') + '</span>'; }).join('');
    var corps;
    if (s.ouvert) {
      corps = '<p class="etape">' + (s.timeout ? 'Temps écoulé' : 'Enveloppe ouverte') + '</p><h1>Le mot était ' + esc(D.final.mot) + '</h1>' +
        '<p class="sous">' + (s.gain ? '+' + s.gain + ' points bonus. ' : '') + 'STOP avant de cliquer, de répondre, de publier.</p>' +
        '<button class="btn grand" data-act="fin">Voir notre rang</button>';
    } else {
      corps = '<h1>L\'enveloppe finale</h1><p class="sous">' + esc(D.final.enigme) + '</p>' +
        '<div class="cases' + (s.erreur ? ' secoue' : '') + '">' + cases + '</div><div class="tuiles">' + tuiles + '</div>' +
        (s.essais ? '<p class="oups">Pas encore. Essayez un autre ordre.</p>' : '') +
        '<button class="btn ghost petit" data-act="effacerMot">Recommencer le mot</button>';
    }
    return '<section class="ecran centre final">' + corps + '</section>';
  }

  function vueFin() {
    var ratio = st.score / maxScore(), rang = D.rangs[0];
    D.rangs.forEach(function (r) { if (ratio >= r.min) rang = r; });
    return '<section class="ecran centre"><svg class="badge" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="var(--det)"/><circle cx="52" cy="52" r="24" fill="none" stroke="#fff" stroke-width="9"/><path d="M70 70l22 22" stroke="#fff" stroke-width="11" stroke-linecap="round"/></svg>' +
      '<p class="etape">Équipe ' + esc(JF.store.getPseudo()) + '</p><h1>' + esc(rang.nom) + '</h1>' +
      '<p class="sous"><span class="gros">' + st.score + '</span> pts sur ' + maxScore() + ' possibles</p>' +
      '<h2>Les cinq réflexes cyber</h2><ol class="regles">' + D.reflexes.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ol>' +
      '<div class="pied"><button class="btn ghost" data-act="rejouer">Nouvelle équipe</button><a class="btn" href="#classement">Voir le classement</a></div></section>';
  }

  /* ---------- logique ---------- */
  function ouvrirDossier() {
    var d = dos();
    st.phase = 'jeu';
    if (d.type === 'indices') st.sub = { trouves: {}, rate: false };
    if (d.type === 'dialogue') st.sub = { etape: 0, reponses: {} };
    if (d.type === 'profil') st.sub = { marques: {} };
    if (d.type === 'ordre') st.sub = { seq: [], ordreAff: JF.melange(d.actions.map(function (a) { return a.id; })) };
    lancerChrono(D.dureeDossier, validerDossier);
    render();
  }

  function validerDossier(timeout) {
    stopTimer();
    var d = dos(), s = st.sub, pts = 0;
    if (d.type === 'indices') {
      var nb = d.corps.filter(function (c) { return typeof c === 'object'; }).length;
      pts = d.points * Object.keys(s.trouves).length / nb;
    } else if (d.type === 'dialogue') {
      var bons = d.etapes.filter(function (e, i) { return s.reponses[i] != null && e.choix[s.reponses[i]].ok; }).length;
      pts = d.points * bons / d.etapes.length;
    } else if (d.type === 'profil') {
      var dangers = d.elements.filter(function (e) { return e.danger; }), unite = d.points / dangers.length;
      d.elements.forEach(function (e) { if (s.marques[e.id]) pts += e.danger ? unite : -unite / 2; });
    } else if (d.type === 'ordre') {
      d.actions.forEach(function (a) { if (bienPlacee(a, s.seq)) pts += d.points / 4; });
    }
    pts = Math.max(0, Math.round(pts));
    st.score += pts;
    st.lettres[st.d] = d.lettre;
    st.res = { pts: pts, timeout: !!timeout };
    st.phase = 'resultat';
    JF.sons.bip('lettre');
    render();
    window.scrollTo(0, 0);
  }

  // Une action est bien placée à son rang, ou à un rang accepté (« aussi ») quand l'ordre peut s'inverser.
  function bienPlacee(a, seq) {
    var pos = seq.indexOf(a.id) + 1;
    return !!a.rang && (pos === a.rang || (a.aussi || []).indexOf(pos) >= 0);
  }

  function ouvrirFinal() {
    st.phase = 'final';
    st.sub = { tuiles: st.lettres.slice(), pose: [], essais: 0, ouvert: false };
    lancerChrono(D.dureeFinal, function () { st.sub.ouvert = true; st.sub.timeout = true; render(); });
    render();
  }

  function poserTuile(i) {
    var s = st.sub;
    if (s.ouvert || s.pose.indexOf(i) >= 0 || s.pose.length >= 4) return;
    s.pose.push(i); s.erreur = false;
    if (s.pose.length === 4) {
      var mot = s.pose.map(function (k) { return s.tuiles[k]; }).join('');
      if (mot === D.final.mot) {
        stopTimer();
        s.ouvert = true; s.gain = D.final.bonus[s.essais ? 1 : 0]; st.score += s.gain;
        JF.sons.bip('enveloppe');
      } else { s.essais++; s.erreur = true; s.pose = []; JF.sons.bip('ko'); }
    }
    render();
  }

  function onClick(e) {
    var b = e.target.closest('[data-act]');
    if (!b || !st) return;
    var act = b.dataset.act, d = st.phase === 'final' ? null : dos(), s = st.sub;
    if (act === 'go') ouvrirDossier();
    else if (act === 'mot') {
      var k = Number(b.dataset.k);
      if (typeof d.corps[k] === 'object') {
        if (!s.trouves[k]) JF.sons.bip('ok');
        s.trouves[k] = true; s.rate = false;
      } else { s.rate = true; JF.sons.bip('ko'); }
      render();
    } else if (act === 'choix') {
      var i = Number(b.dataset.i);
      s.reponses[s.etape] = i;
      JF.sons.bip(d.etapes[s.etape].choix[i].ok ? 'ok' : 'ko');
      render();
    }
    else if (act === 'suite') {
      if (s.etape < d.etapes.length - 1) { s.etape++; render(); } else validerDossier(false);
    } else if (act === 'pz') {
      s.marques[b.dataset.id] = !s.marques[b.dataset.id];
      b.classList.toggle('marque', s.marques[b.dataset.id]);
    } else if (act === 'action') {
      var id = b.dataset.id, pos = s.seq.indexOf(id);
      if (pos >= 0) s.seq.splice(pos, 1); else if (s.seq.length < 4) s.seq.push(id);
      render();
    } else if (act === 'valider') validerDossier(false);
    else if (act === 'suivant') {
      if (st.d < D.dossiers.length - 1) { st.d++; ouvrirDossier(); } else ouvrirFinal();
      window.scrollTo(0, 0);
    } else if (act === 'tuile') poserTuile(Number(b.dataset.i));
    else if (act === 'effacerMot') { s.pose = []; s.erreur = false; render(); }
    else if (act === 'fin') { st.phase = 'fin'; JF.store.ajouter('detective', st.score); render(); }
    else if (act === 'rejouer') { location.hash = 'accueil'; }
  }

  return {
    start: start, stop: stop,
    pause: pause, reprendre: reprendre, enPause: enPause, pausable: pausable,
    dossierSuivant: dossierSuivant,
    forcerVariante: forcerVariante,
    variantes: function () { return st ? st.vari.slice() : null; }
  };
})();
