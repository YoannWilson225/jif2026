/* Sons courts et vibrations, entièrement synthétisés avec Web Audio.
   Aucun fichier audio : rien à télécharger, rien à mettre en cache, et le
   dossier du jeu ne grossit pas.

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
    }
  };

  var VIBRATIONS = {
    ok: 18,
    ko: [38, 42, 38],
    notif: 14,
    lettre: [26, 36, 26],
    enveloppe: [34, 44, 34, 44, 70]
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
      if (MOTIFS[nom]) MOTIFS[nom]();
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
    demarrer: demarrer, majBouton: majBouton
  };
})();
