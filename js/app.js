/* Navigation par hash et écrans d'accueil / inscription.

   Routes :
     #accueil                 choix du jeu, puis pseudo ou nom d'équipe
     #detective               Cyber Détectives, VERSION OFFICIELLE du kit (par défaut)
     #detective-variantes     anciennes variantes, gardées mais plus proposées :
                              pas de carte sur l'accueil, on y va depuis le
                              panneau animateur
     #journee                 Ma Journée 24h, présenté comme bonus
     #classement              scores de cette tablette

   « surAccueil: false » suffit à retirer un jeu de l'accueil sans toucher au
   routage : les anciennes variantes restent jouables et testées. */
(function () {
  var app = document.getElementById('app'), chip = document.getElementById('chip');
  var esc = JF.esc, enCours = null, armeEffacer = false, choix = null;

  var JEUX = {
    ecrans: {
      nom: 'Mes écrans et moi', mode: 'Solo ou en équipe', mod: JF.Ecrans, surAccueil: true,
      desc: 'Qui pilote ma vie ? 5 situations, 4 compteurs, et un fil de vidéos qui ne s\'arrête jamais tout seul.',
      // Ce jeu demande lui-même le mode (solo ou équipe) puis le nom : l'accueil
      // ne doit donc pas réclamer de pseudo avant de le lancer.
      sansPseudo: true, classement: 'ecrans'
    },
    detective: {
      nom: 'Cyber Détectives', mode: 'En équipe', mod: JF.DetectiveOfficiel, surAccueil: true,
      desc: '4 dossiers, 4 lettres, 1 mot secret. Faux cadeau, faux agent, profil trop bavard, compte piraté : menez l\'enquête ensemble.',
      label: 'Nom de votre équipe', aide: 'Une tablette par équipe de 5 à 8. Inventez un nom, pas de vrais noms.', exemple: 'Ex. : Les Hackers Gentils',
      classement: 'detective'
    },
    journee: {
      nom: 'Ma Journée 24h', mode: 'Bonus · solo', mod: JF.Journee, surAccueil: true,
      desc: 'Pour qui finit en avance : construis ta journée, fais tes devoirs pendant que ton téléphone te harcèle, et vois ce que tes écrans te coûtent.',
      label: 'Ton pseudo', aide: 'Un pseudo, pas ton vrai nom. Premier réflexe en ligne.', exemple: 'Ex. : NinjaDu225',
      classement: 'journee'
    },
    'detective-variantes': {
      nom: 'Cyber Détectives · anciennes variantes', mode: 'En équipe', mod: JF.Detective, surAccueil: false,
      desc: 'Version d\'avant le kit papier, gardée pour mémoire.',
      label: 'Nom de votre équipe', aide: 'Deux scénarios par dossier, tirés au hasard.', exemple: 'Ex. : Les Hackers Gentils',
      classement: 'detective'
    }
  };
  // Ordre d'affichage sur l'accueil : le jeu du kit d'abord, le bonus en dernier.
  var ORDRE = ['ecrans', 'detective', 'journee'];
  var CLASSEMENT = { ecrans: 'Mes écrans et moi · joueurs et équipes',
                     detective: 'Cyber Détectives · équipes',
                     journee: 'Ma Journée 24h · joueurs' };

  var ICONES = {
    ecrans: '<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="16" y="12" width="56" height="96" rx="12" fill="#fff"/><rect x="24" y="24" width="40" height="66" rx="5" fill="#5b6ee1"/><circle cx="44" cy="99" r="5" fill="#241a14"/><circle cx="92" cy="40" r="16" fill="#2a9d8f"/><circle cx="92" cy="78" r="16" fill="#e9b10a"/><path d="M38 44l16 10-16 10z" fill="#fff"/></svg>',
    journee: '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="#fff"/><circle cx="60" cy="60" r="52" fill="none" stroke="#5b6ee1" stroke-width="12" stroke-dasharray="110 330" transform="rotate(-90 60 60)"/><circle cx="60" cy="60" r="52" fill="none" stroke="#241a14" stroke-width="12" stroke-dasharray="70 330" stroke-dashoffset="-110" transform="rotate(-90 60 60)"/><circle cx="60" cy="60" r="52" fill="none" stroke="#2a9d8f" stroke-width="12" stroke-dasharray="40 330" stroke-dashoffset="-180" transform="rotate(-90 60 60)"/><path d="M60 60V30M60 60l20 12" stroke="#241a14" stroke-width="7" stroke-linecap="round"/><circle cx="60" cy="60" r="6" fill="#241a14"/></svg>',
    detective: '<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="14" y="30" width="92" height="64" rx="8" fill="#fff"/><path d="M14 38l46 30 46-30" fill="none" stroke="#00a6c8" stroke-width="6" stroke-linejoin="round"/><circle cx="82" cy="78" r="18" fill="rgba(255,255,255,.4)" stroke="#241a14" stroke-width="7"/><path d="M95 91l13 13" stroke="#241a14" stroke-width="9" stroke-linecap="round"/></svg>'
  };

  function majChip() {
    var p = JF.store.getPseudo(), h = (location.hash || '').slice(1);
    var J = JEUX[h];
    chip.hidden = !p || !J;
    chip.textContent = p ? (J && J.mode.indexOf('équipe') >= 0 ? 'Équipe : ' : 'Joueur : ') + p : '';
  }

  function vueAccueil() {
    var cartes = ORDRE.map(function (k) {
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
    var col = Object.keys(CLASSEMENT).map(function (k) {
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
      // On peut DEJA etre sur le hash du jeu : c'est le cas des jeux absents de
      // l'accueil, ou la route a renvoye vers le formulaire sans changer l'URL.
      // Reaffecter un hash identique ne declenche aucun hashchange, donc aucune
      // partie : il faut alors appeler la route a la main.
      if ((location.hash || '').slice(1) === choix) route();
      else location.hash = choix;
    });
  }

  function route() {
    if (enCours) { enCours.stop(); enCours = null; }
    JF.courant = null;
    app.onclick = null; armeEffacer = false;
    var h = (location.hash || '#accueil').slice(1);
    if (JEUX[h] && !JEUX[h].sansPseudo && !JF.store.getPseudo()) { choix = h; h = 'accueil'; }
    if (JEUX[h]) {
      enCours = JEUX[h].mod; enCours.start(app);
      JF.courant = { cle: h, nom: JEUX[h].nom, mod: enCours };
    }
    else if (h === 'classement') { app.innerHTML = vueClassement(); app.onclick = onClassement; }
    else { JF.store.setPseudo(''); afficherAccueil(false); app.onclick = onAccueil; }
    majChip();
    window.scrollTo(0, 0);
  }

  function onAccueil(e) {
    var c = e.target.closest('[data-jeu]');
    if (!c) return;
    choix = c.dataset.jeu;
    // Un jeu qui demande lui-meme le mode puis le nom (sansPseudo) ne doit pas
    // passer par le formulaire de l'accueil : on y va directement.
    if (JEUX[choix].sansPseudo) { JF.allerA(choix); return; }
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
  // Le panneau animateur propose d'aller sur un jeu qui n'est pas sur l'accueil.
  JF.allerA = function (cle) {
    if (!JEUX[cle]) return false;
    choix = cle;
    location.hash = cle;
    if ((location.hash || '').slice(1) !== cle) route();
    return true;
  };

  window.addEventListener('hashchange', route);
  route();
})();
