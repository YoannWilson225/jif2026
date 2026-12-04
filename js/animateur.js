/* Panneau animateur, volontairement caché : appui long de 2 s sur le titre
   « Défis numériques ». Les ados ne doivent pas tomber dessus par hasard, et
   l'animateur ne doit pas avoir à retenir un code.

   Ce qu'il permet, pendant que la partie tourne :
   - mettre le chrono en pause et le reprendre (un groupe qui décroche, une
     question, un passage du responsable) ;
   - passer au dossier suivant quand une équipe bloque ;
   - effacer le classement de la tablette entre deux créneaux ;
   - régler dureeDossier et dureeFinal, qui sont retenus par la tablette ;
   - passer en plein écran et installer l'application.

   Aucune donnée personnelle n'est manipulée ici : le panneau ne voit que des
   durées, des scores et un pseudo déjà saisi. */
window.JF = window.JF || {};

JF.animateur = (function () {
  var D = JF.DETECTIVE;
  var APPUI = 2000;                 // durée de l'appui long, en millisecondes
  var BORNES = { dureeDossier: [30, 900], dureeFinal: [30, 600] };
  var DEFAUTS = { dureeDossier: D.dureeDossier, dureeFinal: D.dureeFinal };
  var ouvert = false, boite = null, pressT = null, pressDepuis = 0, longFait = false;
  var armeEffacer = false;

  /* ---------- réglages ---------- */
  function borner(cle, v) {
    var b = BORNES[cle];
    v = Math.round(Number(v));
    if (!isFinite(v)) return DEFAUTS[cle];
    return Math.max(b[0], Math.min(b[1], v));
  }

  // Les durées vivent dans JF.DETECTIVE (le moteur les y lit) ; le store ne
  // sert qu'à les retrouver au prochain démarrage de la tablette.
  function appliquerReglages() {
    var r = JF.store.lireReglages();
    Object.keys(DEFAUTS).forEach(function (cle) {
      if (r[cle] != null) D[cle] = borner(cle, r[cle]);
    });
  }

  function regler(cle, v) {
    var n = borner(cle, v);
    D[cle] = n;
    JF.store.ecrireReglage(cle, n);
    return n;
  }

  function reinitialiserReglages() {
    Object.keys(DEFAUTS).forEach(function (cle) { D[cle] = DEFAUTS[cle]; });
    JF.store.effacerReglages();
  }

  /* ---------- état du jeu en cours ---------- */
  function jeu() { return JF.courant && JF.courant.mod; }
  function peutPauser() { var m = jeu(); return !!(m && m.pausable && m.pausable()); }
  function estEnPause() { var m = jeu(); return !!(m && m.enPause && m.enPause()); }
  /* Deux moteurs portent les Cyber Detectives : la version officielle du kit
     (JF.DetectiveOfficiel, par defaut) et les anciennes variantes
     (JF.Detective). On interroge le module en cours plutot que de nommer l'un
     des deux : sinon le bouton reste gris sur le moteur qu'on a oublie. */
  function peutSauter() {
    var m = jeu();
    return !!(m && typeof m.dossierSuivant === 'function');
  }

  function mmss(s) { return Math.floor(s / 60) + ' min ' + ('0' + (s % 60)).slice(-2) + ' s'; }

  /* Icones dessinees plutot que des caracteres : les polices embarquees ne
     contiennent pas les pictogrammes de lecture, qui s'afficheraient en carres
     vides sur la tablette. */
  var ICO = {
    pause: '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="4" height="12" rx="1.2"/><rect x="9" y="2" width="4" height="12" rx="1.2"/></svg>',
    lire: '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z"/></svg>',
    suivant: '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2.5v11l8-5.5z"/><rect x="11" y="2.5" width="3" height="11" rx="1.2"/></svg>'
  };


  /* ---------- elements « a valider » ----------
     Le kit papier est la source de verite, mais quelques elements n'y figurent
     pas et ont ete proposes : ils portent a_valider dans
     livraison/contenu-officiel-jif2026.js. On les retrouve en parcourant le
     contenu plutot qu'en les recopiant ici : si l'organisatrice tranche et que
     le marqueur disparait, le drapeau disparait avec lui, sans toucher au code. */
  function aValider() {
    var trouves = [];
    function creuser(noeud, chemin) {
      if (!noeud || typeof noeud !== 'object') return;
      if (noeud.a_valider === true) {
        trouves.push({ ou: chemin, texte: noeud.t || noeud.texte || noeud.nom || '' });
      }
      Object.keys(noeud).forEach(function (k) {
        var v = noeud[k];
        if (v && typeof v === 'object') {
          var nom = Array.isArray(noeud) ? (noeud[k].l || noeud[k].n || (Number(k) + 1)) : k;
          creuser(v, chemin ? chemin + ' · ' + nom : String(nom));
        }
      });
    }
    creuser(JF.OFFICIEL, '');
    return trouves;
  }

  /* ---------- grand ecran (videoprojecteur) ----------
     Agrandit les textes et masque le secondaire. L'animateur projette une
     situation ou un dossier depuis un portable pendant que les equipes
     repondent sur la tablette ou sur le papier. Retenu par l'appareil : un
     portable branche au projecteur reste en grand ecran toute la matinee. */
  function grandEcran() { return document.documentElement.classList.contains('grand-ecran'); }

  function appliquerGrandEcran(actif) {
    document.documentElement.classList.toggle('grand-ecran', !!actif);
    JF.store.ecrireReglage('grandEcran', actif ? 1 : null);
  }

  /* ---------- rendu ---------- */
  function ligneDuree(cle, libelle) {
    var v = D[cle];
    return '<div class="an-reglage">' +
      '<span class="an-lib">' + libelle + '<small>' + mmss(v) + '</small></span>' +
      '<button class="an-pm" data-an="moins" data-cle="' + cle + '" aria-label="Diminuer ' + libelle + '">−30 s</button>' +
      '<b class="an-val">' + v + ' s</b>' +
      '<button class="an-pm" data-an="plus" data-cle="' + cle + '" aria-label="Augmenter ' + libelle + '">+30 s</button>' +
      '</div>';
  }

  function contenu() {
    var m = jeu();
    var quoi = JF.courant ? JF.esc(JF.courant.nom) : 'aucune partie en cours';
    var pause = peutPauser()
      ? '<button class="btn ' + (estEnPause() ? 'sur' : '') + '" data-an="pause">' +
        (estEnPause() ? ICO.lire + 'Reprendre le chrono' : ICO.pause + 'Mettre le chrono en pause') + '</button>'
      : '<button class="btn" data-an="pause" disabled>' + ICO.pause + 'Aucun chrono en cours</button>';
    var saut = peutSauter()
      ? '<button class="btn ghost" data-an="suivant">' + ICO.suivant + 'Passer au dossier suivant</button>'
      : '<button class="btn ghost" data-an="suivant" disabled>' + ICO.suivant + 'Dossier suivant</button>';

    var pe = JF.pwa && JF.pwa.enPleinEcran && JF.pwa.enPleinEcran();
    var boutonsPwa = '<button class="btn ghost petit" data-an="plein">' +
      (pe ? 'Quitter le plein écran' : 'Passer en plein écran') + '</button>';
    if (JF.pwa && JF.pwa.installable && JF.pwa.installable()) {
      boutonsPwa += '<button class="btn petit" data-an="installer">Installer l\'application</button>';
    }

    var variantes = '<button class="btn ghost petit" data-an="variantes">' +
      'Ouvrir les anciennes variantes</button>';

    return '<div class="an-boite" role="dialog" aria-modal="true" aria-labelledby="an-titre">' +
      '<div class="an-tete"><h2 id="an-titre">Panneau animateur</h2>' +
      '<button class="an-x" data-an="fermer" aria-label="Fermer le panneau">×</button></div>' +
      '<p class="an-quoi">En cours : <b>' + quoi + '</b></p>' +

      '<div class="an-bloc"><h3>Partie en cours</h3>' + pause + saut + variantes +
      '<p class="an-note">Les anciennes variantes des Cyber Détectives ne sont plus proposées aux jeunes. ' +
      'Le jeu par défaut suit le kit papier.</p></div>' +

      '<div class="an-bloc"><h3>Durées des Cyber Détectives</h3>' +
      '<p class="an-note">Prennent effet au prochain dossier ouvert. Retenues par cette tablette.</p>' +
      ligneDuree('dureeDossier', 'Un dossier') +
      ligneDuree('dureeFinal', 'Enveloppe finale') +
      '<button class="btn ghost petit" data-an="defauts">Revenir aux durées d\'origine (4 min / 2 min)</button>' +
      '</div>' +

      '<div class="an-bloc"><h3>Projection</h3>' +
      '<button class="btn ' + (grandEcran() ? 'sur' : 'ghost') + '" data-an="grand">' +
      (grandEcran() ? 'Quitter le grand écran' : 'Passer en grand écran') + '</button>' +
      '<p class="an-note">Pour le vidéoprojecteur : textes agrandis, éléments secondaires masqués.</p>' +
      '</div>' +

      blocAValider() +

      '<div class="an-bloc"><h3>Tablette</h3>' +
      '<button class="btn ' + (armeEffacer ? 'alerte' : 'ghost') + '" data-an="effacer">' +
      (armeEffacer ? 'Confirmer : effacer le classement' : 'Effacer le classement') + '</button>' +
      '<p class="an-note">' + (armeEffacer ? 'Touchez une seconde fois pour confirmer.' : 'Scores des deux jeux, sur cette tablette seulement.') + '</p>' +
      boutonsPwa +
      '</div></div>';
  }

  function blocAValider() {
    var l = aValider();
    if (!l.length) return '';
    return '<div class="an-bloc"><h3>À valider avec l\'organisatrice</h3>' +
      '<p class="an-note">Ces éléments ne figurent dans aucun document reçu : ce sont des propositions.</p>' +
      '<ul class="an-valider">' + l.map(function (x) {
        return '<li><span class="an-drapeau">à valider</span><b>' + JF.esc(x.ou) + '</b>' +
          (x.texte ? '<small>' + JF.esc(x.texte) + '</small>' : '') + '</li>';
      }).join('') + '</ul></div>';
  }

  function dessiner() { if (ouvert && boite) boite.innerHTML = contenu(); }

  /* ---------- ouverture / fermeture ---------- */
  function ouvrir() {
    if (ouvert) return;
    ouvert = true; armeEffacer = false;
    boite = document.createElement('div');
    boite.className = 'an-fond';
    boite.id = 'panneau-animateur';
    document.body.appendChild(boite);
    dessiner();
    boite.addEventListener('click', onClick);
    document.addEventListener('keydown', onEchap, true);
    var p = boite.querySelector('[data-an=pause]');
    if (p) p.focus();
  }

  function fermer() {
    if (!ouvert) return;
    ouvert = false; armeEffacer = false;
    document.removeEventListener('keydown', onEchap, true);
    if (boite && boite.parentNode) boite.parentNode.removeChild(boite);
    boite = null;
  }

  function onEchap(e) { if (e.key === 'Escape') { e.preventDefault(); fermer(); } }

  function onClick(e) {
    if (e.target === boite) return fermer();          // clic sur le fond
    var b = e.target.closest('[data-an]');
    if (!b || b.disabled) return;
    var act = b.dataset.an, m = jeu();

    if (act === 'fermer') return fermer();
    if (act !== 'effacer') armeEffacer = false;

    if (act === 'pause') {
      if (!m) return;
      if (estEnPause()) m.reprendre(); else m.pause();
    } else if (act === 'suivant') {
      // le module en cours, pas un moteur nomme : voir peutSauter()
      if (peutSauter()) m.dossierSuivant();
    } else if (act === 'plus' || act === 'moins') {
      regler(b.dataset.cle, D[b.dataset.cle] + (act === 'plus' ? 30 : -30));
    } else if (act === 'defauts') {
      reinitialiserReglages();
    } else if (act === 'effacer') {
      if (!armeEffacer) { armeEffacer = true; dessiner(); return; }
      JF.store.effacer(); armeEffacer = false;
      if (JF.rafraichir) JF.rafraichir();
    } else if (act === 'grand') {
      appliquerGrandEcran(!grandEcran());
    } else if (act === 'variantes') {
      fermer();
      if (JF.allerA) JF.allerA('detective-variantes');
      return;
    } else if (act === 'plein') {
      if (JF.pwa) JF.pwa.basculerPleinEcran().then(dessiner);
      return;
    } else if (act === 'installer') {
      if (JF.pwa) JF.pwa.proposerInstallation().then(dessiner);
      return;
    }
    dessiner();
  }

  /* ---------- appui long sur le titre ---------- */
  function brancher() {
    var titre = document.getElementById('titre');
    if (!titre) return;

    function debut(e) {
      if (ouvert || (e.button != null && e.button !== 0)) return;
      longFait = false;
      pressDepuis = Date.now();
      titre.classList.add('press');
      pressT = setTimeout(function () {
        longFait = true;
        titre.classList.remove('press');
        if (navigator.vibrate) { try { navigator.vibrate(30); } catch (err) { /* ignoré */ } }
        ouvrir();
      }, APPUI);
    }
    function fin() {
      if (pressT) clearTimeout(pressT);
      pressT = null;
      titre.classList.remove('press');
    }

    titre.addEventListener('pointerdown', debut);
    titre.addEventListener('pointerup', fin);
    titre.addEventListener('pointercancel', fin);
    titre.addEventListener('pointerleave', fin);
    // L'appui long ne doit pas naviguer vers #accueil ni ouvrir le menu tactile.
    titre.addEventListener('click', function (e) {
      if (longFait || Date.now() - pressDepuis >= APPUI) { e.preventDefault(); e.stopPropagation(); longFait = false; }
    }, true);
    titre.addEventListener('contextmenu', function (e) { if (pressT || ouvert) e.preventDefault(); });
  }

  appliquerReglages();
  if (JF.store.lireReglages().grandEcran) appliquerGrandEcran(true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher);
  else brancher();

  return {
    ouvrir: ouvrir, fermer: fermer,
    estOuvert: function () { return ouvert; },
    regler: regler, appliquerReglages: appliquerReglages,
    aValider: aValider, grandEcran: grandEcran, appliquerGrandEcran: appliquerGrandEcran,
    reinitialiserReglages: reinitialiserReglages,
    APPUI: APPUI
  };
})();
