/* Sons courts et vibrations.

   DEUX COUCHES, et c'est volontaire :

   1. Les cinq sons de retour (ok, ko, notif, lettre, enveloppe) restent
      ENTIÈREMENT SYNTHÉTISÉS avec Web Audio. Ils partent des dizaines de
      fois par partie : il leur faut une latence nulle, et ils ne doivent
      jamais manquer. Aucun fichier, donc rien qui puisse ne pas se charger.
   2. Les moments rares et spectaculaires (célébration finale, fin de chrono,
      décompte, déception, clic) utilisent des ÉCHANTILLONS dans `sons/`.
      Là, la production sonore compte plus que la latence.

   Chaque échantillon a un repli synthétisé : si le fichier ne se charge pas
   — ouverture par file://, fichier absent, navigateur qui refuse — le moment
   sonne quand même. Le jeu ne devient jamais muet.

   Cinq sons, volontairement très différents les uns des autres, parce qu'au
   milieu du bruit d'un stand on les distingue plus par leur forme que par
   leur hauteur :
     ok        deux notes qui montent      bonne réponse
     ko        un grognement bas           erreur
     notif     un « ding » à deux tons     notification qui arrive
     lettre    un arpège qui monte         lettre gagnée
     enveloppe une petite fanfare          enveloppe finale ouverte

   Contraintes respectées :
   - le contexte audio n'est créé qu'au premier geste du joueur, parce que
     les navigateurs refusent de jouer un son avant ;
   - si Web Audio manque ou échoue, tout est silencieux et le jeu continue ;
   - le réglage « son coupé » est retenu par la tablette. */
window.JF = window.JF || {};

JF.sons = (function () {
  var ctx = null, maitre = null, actif = true, pret = false;

  /* ---------- réglage retenu ---------- */
  try {
    var r = JF.store.lireReglages();
    if (r.son === false) actif = false;
  } catch (e) { /* store indisponible : on reste sur le son actif */ }

  function allume() { return actif; }

  function basculer() {
    actif = !actif;
    try { JF.store.ecrireReglage('son', actif); } catch (e) { /* mémoire seule */ }
    if (!actif) toutArreter();   // un son long ne survit pas à la coupure
    if (actif) { demarrer(); bip('ok'); }
    majBouton();
    return actif;
  }

  /* ---------- contexte audio ---------- */
  function demarrer() {
    if (!actif) return null;
    try {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        maitre = ctx.createGain();
        maitre.gain.value = 0.22;        // un stand est bruyant, mais 8 tablettes aussi
        maitre.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      precharger();
      pret = true;
      return ctx;
    } catch (e) { return null; }
  }

  /* Une note : oscillateur + enveloppe, pour qu'aucun son ne « claque ». */
  function note(freq, depart, duree, forme, volume, freqFin) {
    if (!ctx) return;
    var o = ctx.createOscillator(), g = ctx.createGain();
    var t = ctx.currentTime + depart;
    o.type = forme || 'triangle';
    o.frequency.setValueAtTime(freq, t);
    if (freqFin) o.frequency.exponentialRampToValueAtTime(freqFin, t + duree);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume == null ? 0.9 : volume, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g); g.connect(maitre);
    o.start(t); o.stop(t + duree + 0.02);
  }

  var MOTIFS = {
    ok: function () {
      note(660, 0, 0.09, 'triangle', 0.8);
      note(990, 0.07, 0.13, 'triangle', 0.7);
    },
    ko: function () {
      note(190, 0, 0.19, 'square', 0.35, 120);
    },
    notif: function () {
      note(1180, 0, 0.1, 'sine', 0.55);
      note(1570, 0.09, 0.16, 'sine', 0.42);
    },
    lettre: function () {
      note(523, 0, 0.1, 'triangle', 0.7);
      note(659, 0.09, 0.1, 'triangle', 0.7);
      note(784, 0.18, 0.2, 'triangle', 0.8);
    },
    enveloppe: function () {
      [523, 659, 784, 1047].forEach(function (f, i) {
        note(f, i * 0.085, i === 3 ? 0.34 : 0.11, 'triangle', 0.8);
      });
      note(1568, 0.34, 0.3, 'sine', 0.3);
    },

    /* ---- replis des échantillons ----
       Jamais entendus quand les fichiers de `sons/` se chargent. Ils existent
       pour que le jeu garde son relief en ouverture directe par file://. */
    clic: function () {
      note(880, 0, 0.035, 'sine', 0.3);
    },
    celebration: function () {
      [523, 659, 784, 1047, 1319].forEach(function (f, i) {
        note(f, i * 0.07, 0.3, 'triangle', 0.75);
      });
      note(2093, 0.42, 0.5, 'sine', 0.25);
    },
    deception: function () {
      note(392, 0, 0.22, 'triangle', 0.5, 330);
      note(294, 0.2, 0.42, 'triangle', 0.45, 196);
    },
    decompte: function () {
      note(1046, 0, 0.05, 'square', 0.3);
    },
    tempsEcoule: function () {
      note(440, 0, 0.16, 'square', 0.5);
      note(330, 0.15, 0.16, 'square', 0.5);
      note(220, 0.3, 0.42, 'square', 0.55, 110);
    }
  };

  /* ---------- échantillons ----------
     Le nom du fichier est la seule chose à changer pour re-mapper un son. */
  var ECHANTILLONS = {
    clic:        { f: 'click.mp3',          v: 0.45 },
    celebration: { f: 'celebration.mp3',    v: 0.95 },
    deception:   { f: 'disappointment.mp3', v: 0.6 },
    decompte:    { f: 'counter.mp3',        v: 0.5 },
    tempsEcoule: { f: 'timeover.mp3',       v: 0.85 }
  };

  var audios = {};        // nom -> HTMLAudioElement, ou false si indisponible
  var enCours = {};       // nom -> le clone en train de jouer, pour pouvoir l'arrêter

  function precharger() {
    if (!window.Audio) return;
    Object.keys(ECHANTILLONS).forEach(function (nom) {
      if (audios[nom] !== undefined) return;
      try {
        var a = new Audio('sons/' + ECHANTILLONS[nom].f);
        a.preload = 'auto';
        a.volume = ECHANTILLONS[nom].v;
        // Un fichier qui ne se charge pas bascule définitivement sur la
        // synthèse, sans réessayer à chaque son.
        a.addEventListener('error', function () { audios[nom] = false; });
        audios[nom] = a;
      } catch (e) { audios[nom] = false; }
    });
  }

  /* Renvoie true si l'échantillon est vraiment parti. */
  function jouerEchantillon(nom) {
    var a = audios[nom];
    if (!a) return false;
    try {
      // Un clone permet deux déclenchements rapprochés sans se couper.
      var n = a.cloneNode();
      n.volume = a.volume;
      enCours[nom] = n;
      var p = n.play();
      if (p && p.catch) p.catch(function () { /* refus du navigateur : tant pis */ });
      return true;
    } catch (e) { return false; }
  }

  /* Couper un son long avant sa fin.

     Indispensable pour le décompte : counter.mp3 dure 8,1 s, soit plus que
     les 10 dernières secondes d'un dossier. Sans ça, un animateur qui met en
     pause ou qui saute au dossier suivant garderait un décompte qui court
     tout seul par-dessus l'écran suivant. */
  function arreter(nom) {
    var n = enCours[nom];
    if (!n) return false;
    try { n.pause(); n.currentTime = 0; } catch (e) { /* déjà fini */ }
    enCours[nom] = null;
    return true;
  }

  /* Tout couper : changement de jeu, retour à l'accueil, son coupé. */
  function toutArreter() {
    Object.keys(enCours).forEach(arreter);
  }

  var VIBRATIONS = {
    ok: 18,
    ko: [38, 42, 38],
    notif: 14,
    lettre: [26, 36, 26],
    enveloppe: [34, 44, 34, 44, 70],
    clic: 8,
    celebration: [40, 50, 40, 50, 90],
    deception: [60, 60, 60],
    decompte: 10,
    tempsEcoule: [90, 60, 90]
  };

  function vibrer(motif) {
    if (!actif || !navigator.vibrate) return false;
    try { return navigator.vibrate(motif); } catch (e) { return false; }
  }

  /* Le seul point d'entrée des jeux : son + vibration d'un coup. */
  function bip(nom) {
    if (!actif) return;
    if (!pret && !demarrer()) return;
    try {
      // L'échantillon d'abord quand il en existe un ; sinon, ou s'il échoue,
      // le motif synthétisé. Les cinq sons de retour n'ont pas d'échantillon
      // et passent donc toujours par la synthèse.
      if (!(ECHANTILLONS[nom] && jouerEchantillon(nom)) && MOTIFS[nom]) MOTIFS[nom]();
    } catch (e) { /* un son raté ne doit jamais casser une partie */ }
    if (VIBRATIONS[nom] != null) vibrer(VIBRATIONS[nom]);
  }

  /* ---------- bouton de coupure ---------- */
  function majBouton() {
    var b = document.getElementById('son');
    if (!b) return;
    b.textContent = actif ? '🔊' : '🔇';
    b.setAttribute('aria-pressed', actif ? 'false' : 'true');
    b.setAttribute('aria-label', actif ? 'Couper le son' : 'Remettre le son');
    b.title = actif ? 'Couper le son' : 'Remettre le son';
    b.classList.toggle('coupe', !actif);
  }

  function brancher() {
    var b = document.getElementById('son');
    if (b) b.addEventListener('click', function (e) { e.preventDefault(); basculer(); });
    majBouton();
    // Les navigateurs n'autorisent le son qu'après un geste : on prépare le
    // contexte au tout premier contact, pour que la première bonne réponse
    // sonne déjà.
    function amorcer() {
      demarrer();
      document.removeEventListener('pointerdown', amorcer, true);
      document.removeEventListener('keydown', amorcer, true);
    }
    document.addEventListener('pointerdown', amorcer, true);
    document.addEventListener('keydown', amorcer, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher);
  else brancher();

  return {
    bip: bip, vibrer: vibrer, basculer: basculer, allume: allume,
    demarrer: demarrer, majBouton: majBouton,
    arreter: arreter, toutArreter: toutArreter,
    // exposés pour les tests : savoir si un moment passe par un fichier
    echantillons: ECHANTILLONS,
    echantillonPret: function (nom) { return !!audios[nom]; }
  };
})();
