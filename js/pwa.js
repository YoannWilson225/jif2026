/* Installation PWA et plein écran.

   Règle d'or : ce fichier ne doit JAMAIS empêcher le jeu de tourner en
   ouverture directe (file://). Tout y est donc optionnel et sous try/catch.
   - En file://, les service workers sont interdits par le navigateur :
     on n'enregistre rien et on ne montre aucun message d'erreur.
   - En http(s), on enregistre sw.js : après une première visite, la tablette
     garde tout en cache et peut jouer sans réseau. */
window.JF = window.JF || {};

JF.pwa = (function () {
  var servi = location.protocol === 'http:' || location.protocol === 'https:';
  var invite = null;   // événement beforeinstallprompt mis de côté

  function installable() { return !!invite; }

  function estAutonome() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
        (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) ||
        navigator.standalone === true;
    } catch (e) { return false; }
  }

  /* ---------- plein écran ---------- */
  function enPleinEcran() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function demanderPleinEcran() {
    var el = document.documentElement;
    var f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!f) return Promise.resolve(false);
    try {
      // Le navigateur refuse hors geste utilisateur : le rejet est normal, on l'avale.
      return Promise.resolve(f.call(el, { navigationUI: 'hide' }))
        .then(function () { return true; })
        .catch(function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }

  function quitterPleinEcran() {
    var f = document.exitFullscreen || document.webkitExitFullscreen;
    if (!f || !enPleinEcran()) return Promise.resolve(false);
    try {
      return Promise.resolve(f.call(document)).then(function () { return true; })
        .catch(function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }

  function basculerPleinEcran() {
    return enPleinEcran() ? quitterPleinEcran() : demanderPleinEcran();
  }

  /* Lancée comme appli installée : on passe en plein écran au premier contact,
     parce que le navigateur l'exige dans un geste utilisateur. On n'essaie
     qu'une fois, et jamais quand le jeu tourne dans un onglet normal. */
  function pleinEcranAuPremierGeste() {
    if (!estAutonome()) return;
    var fait = false;
    function tenter() {
      if (fait) return;
      fait = true;
      document.removeEventListener('pointerdown', tenter, true);
      document.removeEventListener('keydown', tenter, true);
      demanderPleinEcran();
    }
    document.addEventListener('pointerdown', tenter, true);
    document.addEventListener('keydown', tenter, true);
  }

  /* ---------- service worker ---------- */
  function enregistrer() {
    if (!servi || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('sw.js', { scope: './' }).then(function (reg) {
      reg.addEventListener('updatefound', function () {
        var neuf = reg.installing;
        if (!neuf) return;
        neuf.addEventListener('statechange', function () {
          if (neuf.state === 'installed' && navigator.serviceWorker.controller) {
            // Une version plus récente est prête : elle servira au prochain lancement.
            JF.pwa.majPrete = true;
          }
        });
      });
    }).catch(function (e) {
      console.warn('[pwa] service worker non enregistré :', e && e.message);
    });
  }

  /* ---------- installation ---------- */
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    invite = e;
  });
  window.addEventListener('appinstalled', function () { invite = null; });

  function proposerInstallation() {
    if (!invite) return Promise.resolve('indisponible');
    var e = invite; invite = null;
    try {
      e.prompt();
      return e.userChoice.then(function (c) { return c && c.outcome; })
        .catch(function () { return 'erreur'; });
    } catch (err) { return Promise.resolve('erreur'); }
  }

  enregistrer();
  pleinEcranAuPremierGeste();

  return {
    servi: servi,
    estAutonome: estAutonome,
    enPleinEcran: enPleinEcran,
    basculerPleinEcran: basculerPleinEcran,
    demanderPleinEcran: demanderPleinEcran,
    installable: installable,
    proposerInstallation: proposerInstallation,
    majPrete: false
  };
})();
