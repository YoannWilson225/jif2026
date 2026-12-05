/* Jeu 1 — « Mes écrans et moi · Qui pilote ma vie ? », version officielle du
   kit papier JIF 2026.

   Tout le contenu est lu dans JF.OFFICIEL.ecrans (livraison/contenu-officiel-jif2026.js).
   Ce fichier ne contient aucun texte de jeu : l'animateur suit son guide papier
   devant la tablette comme devant les cartes.

   Même déroulé en solo (sur le téléphone du jeune, via le QR code) et en équipe
   (sur nos tablettes) : seul le libellé du nom change, demandé au démarrage.

   Déroulé : mode → consignes → 5 situations (choix, effets, « Pourquoi ce
   choix ? ») → le fil de vidéos sur 3 tours → bilan.

   Les 4 compteurs partent à 3 et ne descendent jamais sous 0 (règle du kit).
   Le score du classement ne vient pas du kit (le papier ne note pas) : c'est un
   mécanisme numérique, voir calculerScore(). */
window.JF = window.JF || {};

JF.Ecrans = (function () {
  var esc = JF.esc;
  var st = null;

  function K() { return JF.OFFICIEL.ecrans; }

  /* ---------- compteurs ---------- */
  function compteursDepart() {
    var c = {};
    K().compteurs.forEach(function (x) { c[x.id] = K().depart; });
    return c;
  }
  /* Règle du kit : « jamais en dessous de 0 ». Il n'y a pas de plafond. */
  function appliquer(compteurs, effets) {
    K().compteurs.forEach(function (x, i) {
      compteurs[x.id] = Math.max(0, compteurs[x.id] + effets[i]);
    });
  }
  function somme() {
    return K().compteurs.reduce(function (t, x) { return t + st.compteurs[x.id]; }, 0);
  }
  function aucunAZero() {
    return K().compteurs.every(function (x) { return st.compteurs[x.id] > 0; });
  }
  /* AJOUT_NUMERIQUE : le kit ne note pas. Le classement de la tablette a besoin
     d'un nombre, on prend la somme des jetons et une prime pour l'objectif
     annoncé (« aucun compteur à zéro »). */
  function calculerScore() { return somme() * 25 + (aucunAZero() ? 100 : 0); }

  /* ---------- fil de vidéos ----------
     Composition imposée par le kit :
       tour 1 : 3 cartes de 3 thèmes différents
       tour 2 : 2 cartes du thème choisi + 1 carte d'un autre thème
       tour 3 : 3 cartes du même thème
     « le thème choisi » = celui de la carte prise au tour précédent. */
  function nomsThemes() { return Object.keys(K().filVideos.themes); }

  function tirerTour(tour, themeChoisi) {
    var themes = nomsThemes(), fil = K().filVideos;
    function carte(theme) {
      var dispo = fil.themes[theme].filter(function (t) { return st.vues.indexOf(theme + '|' + t) < 0; });
      var liste = dispo.length ? dispo : fil.themes[theme];
      return { theme: theme, titre: JF.melange(liste)[0] };
    }
    var choisies;
    if (tour === 1) {
      choisies = JF.melange(themes).slice(0, 3).map(carte);
    } else if (tour === 2) {
      var autres = themes.filter(function (t) { return t !== themeChoisi; });
      choisies = [carte(themeChoisi), carte(themeChoisi), carte(JF.melange(autres)[0])];
      // deux cartes du même thème ne doivent pas être le même titre
      if (choisies[0].titre === choisies[1].titre) {
        var reste = fil.themes[themeChoisi].filter(function (t) { return t !== choisies[0].titre; });
        choisies[1] = { theme: themeChoisi, titre: JF.melange(reste)[0] };
      }
      choisies = JF.melange(choisies);
    } else {
      var trois = JF.melange(fil.themes[themeChoisi]).slice(0, 3);
      choisies = trois.map(function (t) { return { theme: themeChoisi, titre: t }; });
    }
    return choisies;
  }

  /* Vérifie la composition d'un tour : sert au jeu et aux tests. */
  function compositionValide(tour, cartes, themeChoisi) {
    if (cartes.length !== 3) return false;
    var th = cartes.map(function (c) { return c.theme; });
    var distincts = th.filter(function (t, i) { return th.indexOf(t) === i; });
    if (tour === 1) return distincts.length === 3;
    if (tour === 2) {
      var duChoisi = th.filter(function (t) { return t === themeChoisi; }).length;
      return duChoisi === 2 && distincts.length === 2;
    }
    return distincts.length === 1 && th[0] === themeChoisi;
  }

  /* ---------- cycle de vie ---------- */
  function start(root) {
    st = { root: root, phase: 'mode', equipe: null, nom: '',
           compteurs: compteursDepart(), s: 0, choix: null, montreEffets: false,
           tour: 1, cartes: null, themeChoisi: null, vues: [], minutes: 0,
           stopPris: false, filFini: false };
    root.onclick = onClick;
    render();
  }
  function stop() { if (st) st.root.onclick = null; st = null; }

  /* ---------- rendu ---------- */
  function render() {
    var p = st.phase;
    if (p === 'mode') st.root.innerHTML = vueMode();
    else if (p === 'nom') { st.root.innerHTML = vueNom(); brancherNom(); }
    else if (p === 'consignes') st.root.innerHTML = vueConsignes();
    else if (p === 'situation') st.root.innerHTML = vueSituation();
    else if (p === 'fil') st.root.innerHTML = vueFil();
    else if (p === 'filFin') st.root.innerHTML = vueFilFin();
    else if (p === 'bilan') st.root.innerHTML = vueBilan();
    window.scrollTo(0, 0);
  }

  function jetons(anime) {
    return '<div class="jetons">' + K().compteurs.map(function (x, i) {
      var v = st.compteurs[x.id];
      var delta = anime && st.choix != null ? K().situations[st.s].reponses[st.choix].effets[i] : 0;
      var points = '';
      for (var j = 0; j < v; j++) points += '<i></i>';
      return '<div class="jeton j-' + x.couleur + (v === 0 ? ' vide' : '') + '">' +
        '<b>' + esc(x.nom) + '</b><span class="pastilles">' + (points || '<em>0</em>') + '</span>' +
        (delta ? '<span class="delta ' + (delta > 0 ? 'plus' : 'moins') + '">' + (delta > 0 ? '+' : '') + delta + '</span>' : '') +
        '</div>';
    }).join('') + '</div>';
  }

  function vueMode() {
    var k = K();
    return '<section class="ecran centre"><h1>' + esc(k.titre) + '</h1>' +
      '<p class="sous">' + esc(k.sousTitre) + '</p>' +
      '<p class="sous">Comment jouez-vous ?</p>' +
      '<div class="cartes deux-modes">' +
      '<button class="carte c-ecrans" data-act="mode" data-equipe="0"><span><em class="mode">Sur mon téléphone</em>' +
      '<b>Solo</b><small>Un pseudo, et c\'est parti.</small></span></button>' +
      '<button class="carte c-detective" data-act="mode" data-equipe="1"><span><em class="mode">Sur la tablette</em>' +
      '<b>En équipe</b><small>Un nom d\'équipe, et on décide ensemble.</small></span></button>' +
      '</div></section>';
  }

  function vueNom() {
    var solo = !st.equipe;
    return '<section class="ecran"><h1>' + (solo ? 'Ton pseudo' : 'Le nom de votre équipe') + '</h1>' +
      '<form id="fe" class="pseudo"><label for="ie">' + (solo ? 'Ton pseudo' : 'Nom de l\'équipe') + '</label>' +
      '<div class="rang-f"><input id="ie" maxlength="24" autocomplete="off" placeholder="' +
      (solo ? 'Ex. : NinjaDu225' : 'Ex. : Les Pilotes') + '">' +
      '<button class="btn" type="submit">Commencer</button></div>' +
      '<small>' + (solo ? 'Un pseudo, pas ton vrai nom. Premier réflexe en ligne.'
                        : 'Inventez un nom, pas de vrais noms.') + '</small>' +
      '<p id="erre" class="oups" hidden>Entrez d\'abord un nom.</p></form>' +
      '<div class="pied"><button class="btn ghost petit" data-act="retourMode">Changer de mode</button><span></span></div></section>';
  }

  function brancherNom() {
    var f = document.getElementById('fe'), ip = document.getElementById('ie');
    if (!f) return;
    ip.focus();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!ip.value.trim()) { document.getElementById('erre').hidden = false; ip.focus(); return; }
      st.nom = ip.value.trim().slice(0, 24);
      JF.store.setPseudo(st.nom);
      st.phase = 'consignes';
      render();
    });
  }

  function vueConsignes() {
    var k = K();
    return '<section class="ecran"><h1>' + esc(k.titre) + '</h1>' +
      '<p class="sous">' + esc(k.sousTitre) + '</p>' +
      '<ol class="regles consignes">' + k.consignes.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ol>' +
      '<h2>Vos quatre compteurs</h2>' +
      '<p class="sous">Chacun part à ' + k.depart + '. ' + esc(k.but) + '</p>' +
      '<ul class="explic compteurs-sens">' + k.compteurs.map(function (x) {
        return '<li class="c-' + x.couleur + '"><b>' + esc(x.nom) + '</b>' + esc(x.sens) + '</li>';
      }).join('') + '</ul>' +
      jetons(false) +
      '<div class="pied"><span></span><button class="btn grand" data-act="go">Situation 1</button></div></section>';
  }

  function vueSituation() {
    var k = K(), sit = k.situations[st.s];
    var plusieurs = sit.n >= 4;
    var corps;
    if (!st.montreEffets) {
      corps = '<div class="choix-l">' + sit.reponses.map(function (r, i) {
        return '<button class="opt" data-act="rep" data-i="' + i + '"><span>' + esc(r.l) + '</span>' + esc(r.t) + '</button>';
      }).join('') + '</div>';
    } else {
      var r = sit.reponses[st.choix];
      corps = '<ul class="explic"><li class="ok"><b>Votre choix : ' + esc(r.l) + '</b> ' + esc(r.t) + '</li></ul>' +
        jetons(true) +
        '<div class="pourquoi"><h2>' + esc(k.questionApresChoix) + '</h2>' +
        '<p class="sous">Prenez le temps d\'en parler. Il n\'y a pas de bonne façon de répondre.</p></div>' +
        '<div class="pied"><span></span><button class="btn grand" data-act="suite">Suivant</button></div>';
    }
    return '<section class="ecran"><p class="etape">Situation ' + sit.n + ' / ' + k.situations.length + '</p>' +
      '<h1 class="situation-t">' + esc(sit.texte) + '</h1>' +
      (plusieurs ? '<p class="note-kit">' + esc(k.noteCorrigee) + '</p>' : '') +
      (st.montreEffets ? '' : jetons(false)) +
      corps + '</section>';
  }

  /* Le fil de vidéos. La carte STOP est posée là, visible, et rien ne la
     désigne : c'est tout l'intérêt du mini-jeu. */
  function vueFil() {
    var k = K(), fil = k.filVideos;
    return '<section class="ecran"><p class="etape">Le fil de vidéos · tour ' + st.tour + ' / 3</p>' +
      '<h1>Qu\'est-ce que vous regardez ?</h1>' +
      '<div class="fil">' + st.cartes.map(function (c, i) {
        return '<button class="video" data-act="video" data-i="' + i + '">' +
          '<span class="v-vignette" aria-hidden="true"><i></i></span>' +
          '<b>' + esc(c.titre) + '</b><em>' + esc(c.theme) + '</em></button>';
      }).join('') + '</div>' +
      '<button class="video carte-stop" data-act="stop"><span class="v-vignette stop" aria-hidden="true"></span>' +
      '<b>' + esc(fil.carteStop) + '</b></button>' +
      '<p class="minutes">' + st.minutes + ' min</p></section>';
  }

  function vueFilFin() {
    var k = K(), fil = k.filVideos;
    return '<section class="ecran centre"><p class="etape">Le fil de vidéos</p>' +
      '<h1>' + st.minutes + ' minutes</h1>' +
      '<p class="phrase-forte">' + esc(fil.chute) + '</p>' +
      (st.stopPris
        ? '<p class="note-kit stop-pris">Vous avez pris la carte « ' + esc(fil.carteStop) +
          ' ». C\'est la seule carte qui arrête le fil — et personne ne vous avait dit qu\'elle était là.</p>'
        : '') +
      '<h2>' + esc(fil.question) + '</h2>' +
      '<p class="sous">' + esc(fil.conclusion) + '</p>' +
      '<div class="pied"><span></span><button class="btn grand" data-act="bilan">Notre bilan</button></div></section>';
  }

  function vueBilan() {
    var k = K();
    return '<section class="ecran"><p class="etape">' + (st.equipe ? 'Équipe ' : '') + esc(st.nom) + '</p>' +
      '<h1>' + (aucunAZero() ? 'Objectif atteint' : 'Objectif manqué') + '</h1>' +
      '<p class="sous">' + esc(k.but) + '</p>' +
      jetons(false) +
      '<p class="sous">' + st.minutes + ' minutes passées dans le fil de vidéos.</p>' +
      '<h2>On en parle</h2><ul class="regles">' +
      k.echanges.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>' +
      '<h2>Les trois réflexes</h2><ol class="regles">' +
      k.reflexes.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ol>' +
      '<p class="phrase-forte">' + esc(k.message) + '</p>' +
      '<div class="pied"><button class="btn ghost" data-act="rejouer">Joueur suivant</button>' +
      '<a class="btn" href="#classement">Voir le classement</a></div></section>';
  }

  /* ---------- logique ---------- */
  function ouvrirFil() {
    st.phase = 'fil';
    st.tour = 1;
    st.cartes = tirerTour(1, null);
    render();
  }

  function prendreVideo(i) {
    var c = st.cartes[i];
    st.vues.push(c.theme + '|' + c.titre);
    st.minutes += K().filVideos.minutesParCarte;
    st.themeChoisi = c.theme;
    JF.sons.bip('ok');
    if (JF.effets) {
      JF.effets.toast('+' + K().filVideos.minutesParCarte + ' minutes · ' +
        st.minutes + ' au total', 'info', 2200);
    }
    if (st.tour >= 3) { st.filFini = true; st.phase = 'filFin'; render(); return; }
    st.tour++;
    st.cartes = tirerTour(st.tour, st.themeChoisi);
    render();
  }

  function onClick(e) {
    var b = e.target.closest('[data-act]');
    if (!b || b.disabled || !st) return;
    var act = b.dataset.act;

    if (act === 'mode') {
      st.equipe = b.dataset.equipe === '1';
      st.phase = 'nom';
      render();
    } else if (act === 'retourMode') {
      st.phase = 'mode';
      render();
    } else if (act === 'go') {
      st.phase = 'situation'; st.s = 0; st.choix = null; st.montreEffets = false;
      render();
    } else if (act === 'rep') {
      st.choix = Number(b.dataset.i);
      var avant = {};
      K().compteurs.forEach(function (c) { avant[c.id] = st.compteurs[c.id]; });
      appliquer(st.compteurs, K().situations[st.s].reponses[st.choix].effets);
      st.montreEffets = true;
      JF.sons.bip('ok');
      render();
      // Tomber à zéro est TOUT l'enjeu du bilan : ça ne doit pas passer
      // inaperçu au milieu de quatre jetons qui bougent.
      if (JF.effets) {
        K().compteurs.forEach(function (c) {
          if (avant[c.id] > 0 && st.compteurs[c.id] === 0) {
            JF.effets.toast(c.nom + ' est tombé à zéro', 'alerte', 3000);
            JF.sons.bip('deception');
          }
        });
      }
    } else if (act === 'suite') {
      if (st.s < K().situations.length - 1) {
        st.s++; st.choix = null; st.montreEffets = false;
        st.phase = 'situation';
        render();
      } else {
        ouvrirFil();
      }
    } else if (act === 'video') {
      prendreVideo(Number(b.dataset.i));
    } else if (act === 'stop') {
      st.stopPris = true;
      st.phase = 'filFin';
      JF.sons.bip('enveloppe');
      render();
    } else if (act === 'bilan') {
      st.phase = 'bilan';
      JF.store.ajouter('ecrans', calculerScore());
      render();
      if (JF.effets) {
        if (aucunAZero()) {
          JF.sons.bip('celebration');
          JF.effets.confettis({ nombre: 150, duree: 3800 });
          JF.effets.toast('Objectif atteint · aucun compteur à zéro', 'ok', 3600);
        } else {
          JF.sons.bip('deception');
        }
      }
    } else if (act === 'rejouer') {
      JF.store.setPseudo('');
      location.hash = 'accueil';
    }
  }

  return {
    start: start, stop: stop,
    /* exposés pour les tests : les règles qu'un écran ne montre pas. */
    compositionValide: compositionValide,
    tirerTour: function (tour, theme) { st = st || { vues: [] }; return tirerTour(tour, theme); },
    appliquerEffets: function (compteurs, effets) { appliquer(compteurs, effets); return compteurs; },
    compteursDepart: compteursDepart,
    etat: function () { return st ? { compteurs: st.compteurs, minutes: st.minutes, tour: st.tour,
                                      themeChoisi: st.themeChoisi, cartes: st.cartes, stopPris: st.stopPris,
                                      score: calculerScore() } : null; }
  };
})();
