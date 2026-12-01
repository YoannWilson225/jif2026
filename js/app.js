/* Navigation (#accueil, #journee, #detective, #classement) et écrans d'accueil / inscription. */
(function () {
  var app = document.getElementById('app'), chip = document.getElementById('chip');
  var esc = JF.esc, enCours = null, armeEffacer = false, choix = null;

  var JEUX = {
    journee: {
      nom: 'Ma Journée 24h', mode: 'Solo', mod: JF.Journee,
      desc: 'Construis ta journée, fais tes devoirs pendant que ton téléphone te harcèle, et découvre ce que tes écrans te coûtent vraiment.',
      label: 'Ton pseudo', aide: 'Un pseudo, pas ton vrai nom. Premier réflexe en ligne.', exemple: 'Ex. : NinjaDu225'
    },
    detective: {
      nom: 'Cyber Détectives', mode: 'En équipe', mod: JF.Detective,
      desc: '4 dossiers, 4 lettres, 1 enveloppe finale. Faux cadeau, faux agent, profil trop bavard, compte piraté : menez l\'enquête ensemble.',
      label: 'Nom de votre équipe', aide: 'Une tablette par équipe de 5 à 8. Inventez un nom, pas de vrais noms.', exemple: 'Ex. : Les Hackers Gentils'
    }
  };
  var CLASSEMENT = { journee: 'Ma Journée 24h · joueurs', detective: 'Cyber Détectives · équipes' };

  var ICONES = {
    journee: '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="#fff"/><circle cx="60" cy="60" r="52" fill="none" stroke="#5b6ee1" stroke-width="12" stroke-dasharray="110 330" transform="rotate(-90 60 60)"/><circle cx="60" cy="60" r="52" fill="none" stroke="#241a14" stroke-width="12" stroke-dasharray="70 330" stroke-dashoffset="-110" transform="rotate(-90 60 60)"/><circle cx="60" cy="60" r="52" fill="none" stroke="#2a9d8f" stroke-width="12" stroke-dasharray="40 330" stroke-dashoffset="-180" transform="rotate(-90 60 60)"/><path d="M60 60V30M60 60l20 12" stroke="#241a14" stroke-width="7" stroke-linecap="round"/><circle cx="60" cy="60" r="6" fill="#241a14"/></svg>',
    detective: '<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="14" y="30" width="92" height="64" rx="8" fill="#fff"/><path d="M14 38l46 30 46-30" fill="none" stroke="#00a6c8" stroke-width="6" stroke-linejoin="round"/><circle cx="82" cy="78" r="18" fill="rgba(255,255,255,.4)" stroke="#241a14" stroke-width="7"/><path d="M95 91l13 13" stroke="#241a14" stroke-width="9" stroke-linecap="round"/></svg>'
  };

  function majChip() {
    var p = JF.store.getPseudo(), h = (location.hash || '').slice(1);
    chip.hidden = !p || !JEUX[h];
    chip.textContent = p ? (h === 'detective' ? 'Équipe : ' : 'Joueur : ') + p : '';
  }

  function vueAccueil() {
    var cartes = Object.keys(JEUX).map(function (k) {
      return '<button class="carte c-' + k + (choix === k ? ' choisie' : '') + '" data-jeu="' + k + '">' + ICONES[k] +
        '<span><em class="mode">' + JEUX[k].mode + '</em><b>' + JEUX[k].nom + '</b><small>' + JEUX[k].desc + '</small></span></button>';
    }).join('');
    var form = '';
    if (choix) {
      var J = JEUX[choix];
      form = '<form id="fp" class="pseudo"><label for="ip">' + J.label + '</label>' +
        '<div class="rang-f"><input id="ip" maxlength="24" autocomplete="off" placeholder="' + esc(J.exemple) + '">' +
        '<button class="btn" type="submit">Commencer</button></div><small>' + J.aide + '</small>' +
        '<p id="err" class="oups" hidden>Entrez d\'abord un nom.</p></form>';
    }
    return '<section class="ecran accueil"><h1>Choisis ton défi</h1><div class="cartes">' + cartes + '</div>' + form +
      '<a class="lien" href="#classement">Classement de la tablette</a></section>';
  }

  function vueClassement() {
    var col = Object.keys(JEUX).map(function (k) {
      var top = JF.store.top(k, 10);
      var rows = top.length ? top.map(function (s, i) {
        return '<li><span class="rg">' + (i + 1) + '</span><span class="ps">' + esc(s.pseudo) + '</span><b>' + esc(s.score) + '</b></li>';
      }).join('') : '<li class="vide">Personne n\'a encore joué.</li>';
      return '<div class="podium"><h2>' + CLASSEMENT[k] + '</h2><ol>' + rows + '</ol></div>';
    }).join('');
    return '<section class="ecran"><h1>Classement</h1><p class="sous">Scores enregistrés sur cette tablette uniquement.</p>' +
      '<div class="podiums">' + col + '</div>' +
      '<div class="pied"><a class="btn" href="#accueil">Jouer</a>' +
      '<button class="btn ghost petit" id="eff">' + (armeEffacer ? 'Confirmer l\'effacement' : 'Animateur : effacer') + '</button></div></section>';
  }

  function afficherAccueil(focus) {
    app.innerHTML = vueAccueil();
    var f = document.getElementById('fp');
    if (!f) return;
    var ip = document.getElementById('ip');
    if (focus) ip.focus();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!ip.value.trim()) { document.getElementById('err').hidden = false; ip.focus(); return; }
      JF.store.setPseudo(ip.value);
      location.hash = choix;
    });
  }

  function route() {
    if (enCours) { enCours.stop(); enCours = null; }
    JF.courant = null;
    app.onclick = null; armeEffacer = false;
    var h = (location.hash || '#accueil').slice(1);
    if (JEUX[h] && !JF.store.getPseudo()) { choix = h; h = 'accueil'; }
    if (JEUX[h]) { enCours = JEUX[h].mod; enCours.start(app); JF.courant = { cle: h, nom: JEUX[h].nom, mod: enCours }; }
    else if (h === 'classement') { app.innerHTML = vueClassement(); app.onclick = onClassement; }
    else { JF.store.setPseudo(''); afficherAccueil(false); app.onclick = onAccueil; }
    majChip();
    window.scrollTo(0, 0);
  }

  function onAccueil(e) {
    var c = e.target.closest('[data-jeu]');
    if (!c) return;
    choix = c.dataset.jeu;
    afficherAccueil(true);
    document.getElementById('fp').scrollIntoView({ block: 'center' });
  }

  function onClassement(e) {
    if (e.target.id !== 'eff') return;
    if (!armeEffacer) { armeEffacer = true; app.innerHTML = vueClassement(); return; }
    JF.store.effacer(); armeEffacer = false; app.innerHTML = vueClassement();
  }

  // Le panneau animateur a besoin de rafraichir l'ecran courant (classement efface).
  JF.rafraichir = function () {
    var h = (location.hash || '#accueil').slice(1);
    if (h === 'classement') { armeEffacer = false; app.innerHTML = vueClassement(); }
  };

  window.addEventListener('hashchange', route);
  route();
})();
