/* Stockage local : pseudo du joueur en cours et classement de la tablette.
   Aucune donnée ne quitte l'appareil. localStorage peut être indisponible : repli en mémoire. */
window.JF = window.JF || {};

JF.store = (function () {
  var CLE = 'jf-scores-v1';
  var CLE_REG = 'jf-reglages-v1';
  var memoire = [];
  var memoireReg = {};
  var pseudo = '';

  function lire() {
    try { var v = JSON.parse(localStorage.getItem(CLE) || '[]'); return Array.isArray(v) ? v : []; }
    catch (e) { return memoire.slice(); }
  }
  function ecrire(liste) {
    memoire = liste.slice();
    try { localStorage.setItem(CLE, JSON.stringify(liste)); } catch (e) { /* mémoire seule */ }
  }

  return {
    getPseudo: function () { return pseudo; },
    setPseudo: function (p) { pseudo = String(p || '').trim().slice(0, 24); },
    ajouter: function (jeu, score) {
      var l = lire();
      l.push({ pseudo: pseudo || 'Anonyme', jeu: jeu, score: Math.round(score), date: Date.now() });
      ecrire(l);
    },
    top: function (jeu, n) {
      return lire().filter(function (s) { return s.jeu === jeu; })
        .sort(function (a, b) { return b.score - a.score || a.date - b.date; })
        .slice(0, n || 10);
    },
    effacer: function () { ecrire([]); },

    /* Reglages de l'animateur (durees). Ils survivent au rechargement de la
       tablette : l'animateur les pose une fois le matin, pas a chaque equipe. */
    lireReglages: function () {
      try {
        var v = JSON.parse(localStorage.getItem(CLE_REG) || '{}');
        return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
      } catch (e) { return Object.assign({}, memoireReg); }
    },
    ecrireReglage: function (cle, valeur) {
      var r = this.lireReglages();
      if (valeur === null) delete r[cle]; else r[cle] = valeur;
      memoireReg = r;
      try { localStorage.setItem(CLE_REG, JSON.stringify(r)); } catch (e) { /* memoire seule */ }
      return r;
    },
    effacerReglages: function () {
      memoireReg = {};
      try { localStorage.removeItem(CLE_REG); } catch (e) { /* memoire seule */ }
    }
  };
})();

JF.esc = function (s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
};
JF.melange = function (a) {
  a = a.slice();
  for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
};
