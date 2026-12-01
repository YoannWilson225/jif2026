/* Jeu 1 — « Ma Journée 24h » : répartir sa journée, faire ses devoirs sous les notifications, voir le bilan. */
window.JF = window.JF || {};

JF.Journee = (function () {
  var D = JF.JOURNEE, esc = JF.esc;
  var st = null;      // état de la partie
  var timers = [];    // tous les timers, pour tout couper en sortant

  function clearTimers() { timers.forEach(function (t) { clearInterval(t); clearTimeout(t); }); timers = []; }
  function totalLibre() { return 24 - D.fixe.h; }
  function utilise() { return D.activites.reduce(function (s, a) { return s + st.h[a.id]; }, 0); }
  function clamp(v) { return Math.max(0, Math.min(100, Math.round(v))); }

  function start(root) {
    clearTimers();
    st = { root: root, phase: 'repartir', h: {} };
    D.activites.forEach(function (a) { st.h[a.id] = a.def; });
    root.onclick = onClick;
    render();
  }
  function stop() { clearTimers(); if (st) st.root.onclick = null; st = null; }

  /* ---------- pause animateur ---------- */
  function pausable() { return !!st && st.phase === 'devoirs'; }
  function enPause() { return !!st && !!st.enPause; }

  function pause() {
    if (!pausable() || st.enPause) return false;
    st.enPause = true;
    st.pauseDepuis = Date.now();
    clearTimers();                 // chrono et notifications a venir
    return true;
  }

  function reprendre() {
    if (!pausable() || !st.enPause) return false;
    var ecart = Date.now() - st.pauseDepuis;
    st.t0 += ecart;                            // le temps de jeu n'avance pas en pause
    if (st.bloqueJusqu) st.bloqueJusqu += ecart;
    st.enPause = false;
    st.pauseDepuis = 0;
    timers.push(setInterval(tick, 100));
    planifierNotif(intervalle() * (0.7 + Math.random() * 0.6));
    return true;
  }

  /* ---------- rendu ---------- */
  function render() {
    var r = st.root;
    if (st.phase === 'repartir') r.innerHTML = vueRepartir();
    else if (st.phase === 'intro') r.innerHTML = vueIntro();
    else if (st.phase === 'devoirs') { r.innerHTML = vueDevoirs(); nouvelleQuestion(); }
    else if (st.phase === 'bilan') r.innerHTML = vueBilan();
  }

  function barre24() {
    var blocs = [D.fixe].concat(D.activites).map(function (a) {
      var h = a.id === D.fixe.id ? a.h : st.h[a.id];
      return h ? '<span style="flex:' + h + ';background:' + a.couleur + '" title="' + esc(a.label) + '">' + (h > 1 ? h + 'h' : '') + '</span>' : '';
    }).join('');
    var reste = totalLibre() - utilise();
    if (reste > 0) blocs += '<span class="vide" style="flex:' + reste + '">' + reste + 'h</span>';
    return '<div class="barre24" aria-label="Ta journée de 24 heures">' + blocs + '</div>' + legende24(reste);
  }

  /* Legende sous la barre : sans elle, les couleurs ne disent rien.
     Les activites a 0 h sont montrees en grise, pour qu'on voie ce qui manque. */
  function legende24(reste) {
    var items = [D.fixe].concat(D.activites).map(function (a) {
      var h = a.id === D.fixe.id ? a.h : st.h[a.id];
      return '<li class="' + (h ? '' : 'zero') + '">' +
        '<span class="pastille" style="background:' + a.couleur + '"></span>' +
        esc(a.label) + ' <b>' + h + ' h</b></li>';
    }).join('');
    if (reste > 0) {
      items += '<li class="reste-l"><span class="pastille vide"></span>À placer <b>' + reste + ' h</b></li>';
    }
    return '<ul class="legende24">' + items + '</ul>';
  }

  function vueRepartir() {
    var reste = totalLibre() - utilise();
    var lignes = D.activites.map(function (a) {
      var h = st.h[a.id];
      return '<div class="ligne"><span class="pastille" style="background:' + a.couleur + '"></span>' +
        '<span class="lib">' + esc(a.label) + '</span>' +
        '<button class="pm" data-act="moins" data-id="' + a.id + '" aria-label="Moins de ' + esc(a.label) + '"' + (h <= 0 ? ' disabled' : '') + '>−</button>' +
        '<b class="val">' + h + ' h</b>' +
        '<button class="pm" data-act="plus" data-id="' + a.id + '" aria-label="Plus de ' + esc(a.label) + '"' + (reste <= 0 || h >= a.max ? ' disabled' : '') + '>+</button></div>';
    }).join('');
    return '<section class="ecran"><p class="etape">Étape 1 sur 3</p>' +
      '<h1>Construis ta journée type</h1>' +
      '<p class="sous">L\'école prend déjà 8 h. Répartis les ' + totalLibre() + ' h qui restent comme dans ta vraie vie, pas comme il « faudrait ».</p>' +
      barre24() +
      '<div class="lignes"><div class="ligne fixe"><span class="pastille" style="background:' + D.fixe.couleur + '"></span><span class="lib">' + esc(D.fixe.label) + '</span><b class="val">' + D.fixe.h + ' h</b></div>' + lignes + '</div>' +
      '<div class="pied"><span class="reste' + (reste ? '' : ' ok') + '">' + (reste ? 'Encore ' + reste + ' h à placer' : 'Tes 24 h sont placées') + '</span>' +
      '<button class="btn" data-act="valider"' + (reste ? ' disabled' : '') + '>Lancer ma journée</button></div></section>';
  }

  function vueIntro() {
    return '<section class="ecran centre"><p class="etape">Étape 2 sur 3</p>' +
      '<h1>Mode devoirs</h1>' +
      '<p class="sous">Tu as ' + D.devoirs.duree + ' secondes pour résoudre un maximum de calculs. Ton téléphone est posé à côté de toi… et il va sonner.</p>' +
      '<button class="btn grand" data-act="go">C\'est parti</button></section>';
  }

  function vueDevoirs() {
    return '<section class="ecran devoirs"><div id="notifs" class="notifs"></div>' +
      '<div class="chrono"><span id="jauge"></span></div>' +
      '<div class="score-live">Bonnes réponses : <b id="nbOk">0</b></div>' +
      '<div id="question" class="question"></div><div id="choix" class="choix"></div>' +
      '<div id="voile" class="voile" hidden><p id="voileTxt"></p><b id="voileN"></b></div></section>';
  }

  /* ---------- phase devoirs ---------- */
  function lancerDevoirs() {
    st.phase = 'devoirs';
    st.ok = 0; st.faux = 0; st.ouvertes = 0; st.ignorees = 0; st.bloque = false; st.bloqueJusqu = 0;
    st.enPause = false; st.pauseDepuis = 0;
    st.t0 = Date.now();
    render();
    timers.push(setInterval(tick, 100));
    planifierNotif(1200);
  }

  function tick() {
    if (st.enPause) return;
    majVoile();
    var ecoule = (Date.now() - st.t0) / 1000, duree = D.devoirs.duree;
    var j = document.getElementById('jauge');
    if (j) j.style.width = Math.max(0, 100 - ecoule / duree * 100) + '%';
    if (ecoule >= duree) finDevoirs();
  }

  function intervalle() {
    var d = D.devoirs, ex = Math.max(0, st.h.ecrans - 2);
    return Math.max(d.intervalleMin, d.intervalleBase - ex * d.parHeureEcran) * 1000;
  }

  function planifierNotif(delai) {
    timers.push(setTimeout(function () {
      if (!st || st.phase !== 'devoirs' || st.enPause) return;
      afficherNotif();
      planifierNotif(intervalle() * (0.7 + Math.random() * 0.6));
    }, delai));
  }

  function afficherNotif() {
    var box = document.getElementById('notifs');
    if (!box || box.children.length >= D.devoirs.maxEmpilees) return;
    var n = D.notifs[Math.floor(Math.random() * D.notifs.length)];
    var el = document.createElement('div');
    el.className = 'notif';
    JF.sons.bip('notif');
    var quand = D.quand[rnd(D.quand.length)];
    el.innerHTML = '<span class="app" style="background:' + n.c + '">' + esc(n.app.charAt(0)) + '</span>' +
      '<span class="txt">' +
        '<span class="n-meta"><b>' + esc(n.app) + '</b><i>•</i><span>' + esc(quand) + '</span></span>' +
        '<span class="n-de">' + esc(n.de) + '</span>' +
        '<span class="n-corps">' + esc(n.t) + '</span>' +
      '</span>' +
      '<button class="voir" data-act="voir">Voir</button>' +
      '<button class="x" data-act="ignorer" aria-label="Ignorer">×</button>';
    box.appendChild(el);
  }

  function nouvelleQuestion() {
    var q, rep;
    if (Math.random() < 0.5) { var a = 3 + rnd(7), b = 3 + rnd(7); q = a + ' × ' + b; rep = a * b; }
    else { var c = 12 + rnd(49), d = 8 + rnd(33); q = c + ' + ' + d; rep = c + d; }
    var opts = [rep];
    while (opts.length < 3) { var o = rep + (rnd(2) ? 1 : -1) * (1 + rnd(10)); if (o > 0 && opts.indexOf(o) < 0) opts.push(o); }
    st.rep = rep;
    document.getElementById('question').textContent = q + ' = ?';
    document.getElementById('choix').innerHTML = JF.melange(opts).map(function (o) {
      return '<button class="rep" data-act="rep" data-v="' + o + '">' + o + '</button>';
    }).join('');
  }
  function rnd(n) { return Math.floor(Math.random() * n); }

  function ouvrirNotif(el) {
    el.remove();
    st.ouvertes++; st.bloque = true;
    // Le decompte est porte par tick() et non par un interval a lui : sinon une
    // pause animateur arreterait le chrono mais laisserait tourner le voile.
    st.bloqueJusqu = Date.now() + D.devoirs.blocageVoir * 1000;
    var voile = document.getElementById('voile');
    document.getElementById('voileTxt').textContent = D.scroll[rnd(D.scroll.length)];
    document.getElementById('voileN').textContent = D.devoirs.blocageVoir;
    voile.hidden = false;
  }

  function majVoile() {
    if (!st.bloque) return;
    var reste = Math.ceil((st.bloqueJusqu - Date.now()) / 1000);
    var vn = document.getElementById('voileN');
    if (vn) vn.textContent = Math.max(0, reste);
    if (reste <= 0) {
      st.bloque = false; st.bloqueJusqu = 0;
      var voile = document.getElementById('voile');
      if (voile) voile.hidden = true;
    }
  }

  function finDevoirs() {
    clearTimers();
    st.phase = 'bilan';
    st.res = calculer();
    JF.store.ajouter('journee', st.res.score);
    render();
  }

  /* ---------- bilan ---------- */
  /* Notation. Fonction pure : elle ne lit que ses arguments, pour qu'on puisse
     mesurer la distribution des scores hors du navigateur (outils/equilibrage.js).
     h    : heures par activite      perf : { ok, faux, ouvertes } */
  function evaluer(h, perf) {
    var ok = perf.ok || 0, faux = perf.faux || 0, ouvertes = perf.ouvertes || 0;

    /* Le principe du bareme : viser 90 sur les cinq jauges demanderait
       8 h de sommeil + 4 h de sport + 6 h de liens + 1 h d'ecran + 3 h de
       devoirs, soit 22 h. Il n'y en a que 16 a placer. Le maximum est donc
       hors d'atteinte par construction, et un score eleve suppose un vrai
       compromis plutot qu'une repartition « optimale » apprise par coeur. */

    // Energie : 9 h est la cible, et l'ecart coute de plus en plus cher.
    // Les ecrans tardifs retardent l'endormissement : ils grignotent la jauge.
    var ecart = Math.abs(h.sommeil - 9);
    var energie = clamp(100 - ecart * ecart * 3.4 - Math.max(0, h.ecrans - 4) * 3);

    // Forme : une heure par jour fait deja beaucoup de chemin, le reste
    // rapporte de moins en moins.
    var FORME = [12, 52, 76, 88, 95, 99, 100];
    var forme = FORME[Math.min(h.sport, 6)];

    // Liens : il faut les deux. Quatre heures d'amis et zero de famille
    // (ou l'inverse) ne fait pas une journee equilibree.
    var somme = h.famille + h.amis;
    var liens = clamp(Math.min(100, somme * 16) * ((h.famille === 0 || h.amis === 0) ? 0.6 : 1));

    // Ecrans : 100 ne s'obtient qu'en dessous d'une heure de loisir.
    var ecrans = clamp(100 - Math.pow(Math.max(0, h.ecrans - 1), 1.35) * 12);

    // Notes : le rendement compte, mais la precision et la concentration
    // aussi. 22 bonnes reponses en 40 s, c'est deja tres rapide.
    var cible = 22;
    var rendement = Math.min(1, ok / cible);
    var tentes = ok + faux;
    var precision = tentes ? ok / tentes : 0;
    var travail = Math.min(h.devoirs, 3) / 3;
    var notes = clamp(70 * rendement + 16 * precision + 14 * travail - 5 * ouvertes - 2 * faux);
    var barres = [
      { k: 'energie', lib: 'Énergie (sommeil)', v: energie },
      { k: 'notes',   lib: 'Notes (devoirs)',   v: notes },
      { k: 'forme',   lib: 'Forme (sport)',     v: forme },
      { k: 'liens',   lib: 'Liens (famille, amis)', v: liens },
      { k: 'ecrans',  lib: 'Équilibre écran',   v: ecrans }
    ];
    var moy = barres.reduce(function (s, b) { return s + b.v; }, 0) / barres.length;
    return { barres: barres, score: moy * 10 };
  }

  function calculer() {
    return evaluer(st.h, { ok: st.ok, faux: st.faux, ouvertes: st.ouvertes });
  }

  function vueBilan() {
    var r = st.res;
    var rows = r.barres.map(function (b) {
      var cl = b.v >= 70 ? 'bon' : b.v >= 45 ? 'moyen' : 'faible';
      return '<div class="jauge-l"><span>' + b.lib + '</span><div class="piste"><i class="' + cl + '" style="width:' + b.v + '%"></i></div><b>' + b.v + '</b></div>';
    }).join('');
    var tips = r.barres.filter(function (b) { return b.v < 70; }).map(function (b) { return '<li>' + esc(D.conseils[b.k]) + '</li>'; });
    if (st.ouvertes >= 2 && !r.barres.some(function (b) { return b.k === 'notes' && b.v < 70; })) tips.push('<li>' + esc(D.conseils.notes) + '</li>');
    if (!tips.length) tips.push('<li>' + esc(D.conseils.bravo) + '</li>');
    var perdu = st.ouvertes * D.devoirs.blocageVoir;
    return '<section class="ecran"><p class="etape">Étape 3 sur 3</p>' +
      '<h1>Ton bilan : <span class="gros">' + Math.round(r.score) + '</span> pts</h1>' +
      '<p class="sous">' + st.ok + ' bonnes réponses. ' + st.ouvertes + ' notification' + (st.ouvertes > 1 ? 's' : '') + ' ouverte' + (st.ouvertes > 1 ? 's' : '') +
      (perdu ? ', soit ' + perdu + ' s perdues sur ' + D.devoirs.duree + '.' : '. Bravo, tu as résisté !') + '</p>' +
      barre24() + '<div class="jauges">' + rows + '</div>' +
      '<h2>À retenir</h2><ul class="tips">' + tips.join('') + '</ul>' +
      '<div class="pied"><a class="btn ghost" href="#accueil">Joueur suivant</a><a class="btn" href="#classement">Voir le classement</a></div></section>';
  }

  /* ---------- événements ---------- */
  function onClick(e) {
    var b = e.target.closest('[data-act]');
    if (!b || !st) return;
    var act = b.dataset.act;
    if (act === 'plus' || act === 'moins') {
      var a = D.activites.filter(function (x) { return x.id === b.dataset.id; })[0];
      var v = st.h[a.id] + (act === 'plus' ? 1 : -1);
      if (v >= 0 && v <= a.max && (act === 'moins' || utilise() < totalLibre())) st.h[a.id] = v;
      render();
    } else if (act === 'valider') { st.phase = 'intro'; render(); }
    else if (act === 'go') lancerDevoirs();
    else if (act === 'rep') {
      if (st.bloque) return;
      var juste = Number(b.dataset.v) === st.rep;
      if (juste) { st.ok++; } else { st.faux++; }
      JF.sons.bip(juste ? 'ok' : 'ko');
      document.getElementById('nbOk').textContent = st.ok;
      b.closest('.choix').classList.remove('flash-ok', 'flash-ko');
      void b.offsetWidth;
      b.closest('.choix').classList.add(Number(b.dataset.v) === st.rep ? 'flash-ok' : 'flash-ko');
      nouvelleQuestion();
    }
    else if (act === 'voir') { if (!st.bloque) ouvrirNotif(b.closest('.notif')); }
    else if (act === 'ignorer') { st.ignorees++; b.closest('.notif').remove(); }
    else if (act === 'rejouer') start(st.root);
  }

  return { start: start, stop: stop, pause: pause, reprendre: reprendre, enPause: enPause, pausable: pausable, evaluer: evaluer };
})();
