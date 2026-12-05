/* Effets de jeu : bandeaux, confettis, composition d'un mot lettre par lettre.

   Pourquoi un fichier à part : ce sont des effets de surface, sans aucune
   règle de jeu. Les moteurs peuvent les appeler ou les ignorer, et on peut
   tout désactiver sans toucher à une partie.

   Trois contraintes tenues ici, comme partout ailleurs :
   - aucun appel réseau, aucune bibliothèque : tout est fait à la main ;
   - l'ouverture par file:// doit continuer de marcher, donc pas de module ;
   - « mouvement réduit » est respecté. Un vidéoprojecteur devant soixante
     personnes, ça peut aussi être soixante personnes qui n'ont rien demandé :
     si le système demande moins d'animation, on la supprime au lieu de la
     ralentir.

   Le texte affiché passe par textContent, jamais par innerHTML : rien de ce
   qu'un joueur a tapé ne peut devenir du balisage. */
window.JF = window.JF || {};

JF.effets = (function () {
  var COULEURS = ['#ef6a1f', '#008fb0', '#2a9d8f', '#e9b10a', '#d1495b'];

  function reduit() {
    try {
      return !!(window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { return false; }
  }

  /* ---------- bandeaux ----------
     Pensés pour être lus du fond de la salle, pas pour être discrets. */
  function bac() {
    var b = document.getElementById('bandeaux');
    if (!b) {
      b = document.createElement('div');
      b.id = 'bandeaux';
      b.className = 'bandeaux';
      b.setAttribute('aria-live', 'polite');
      b.setAttribute('role', 'status');
      document.body.appendChild(b);
    }
    return b;
  }

  function toast(texte, type, duree) {
    if (!texte) return null;
    var b = bac();
    // Deux bandeaux au maximum : au-delà, plus personne ne lit.
    while (b.children.length >= 2) b.removeChild(b.firstChild);

    var d = document.createElement('div');
    d.className = 'bandeau bandeau-' + (type || 'info');
    d.textContent = texte;
    b.appendChild(d);

    var ms = duree || 2600;
    var partir = function () {
      if (!d.parentNode) return;
      d.classList.add('part');
      setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); },
        reduit() ? 0 : 320);
    };
    setTimeout(partir, ms);
    return d;
  }

  /* ---------- confettis ----------
     Un canvas posé par-dessus, qui se retire tout seul. Pas de dépendance,
     pas de DOM qui gonfle, et aucune capture de clic. */
  function confettis(opts) {
    opts = opts || {};
    if (reduit()) return;

    var cv = document.createElement('canvas');
    cv.className = 'confettis';
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var L = window.innerWidth, H = window.innerHeight;
    cv.width = L * dpr; cv.height = H * dpr;
    cv.style.width = L + 'px'; cv.style.height = H + 'px';
    document.body.appendChild(cv);

    var cx = cv.getContext('2d');
    if (!cx) { document.body.removeChild(cv); return; }
    cx.scale(dpr, dpr);

    var n = opts.nombre || 140;
    var duree = opts.duree || 3200;
    var p = [], i;
    for (i = 0; i < n; i++) {
      p.push({
        x: Math.random() * L,
        y: -20 - Math.random() * H * 0.5,
        l: 7 + Math.random() * 9,
        h: 9 + Math.random() * 12,
        vy: 2.0 + Math.random() * 3.4,
        vx: -1.1 + Math.random() * 2.2,
        a: Math.random() * Math.PI,
        va: -0.12 + Math.random() * 0.24,
        c: COULEURS[(Math.random() * COULEURS.length) | 0]
      });
    }

    var debut = null, fini = false;
    function fin() {
      if (fini) return;
      fini = true;
      if (cv.parentNode) cv.parentNode.removeChild(cv);
    }

    function trame(t) {
      if (fini) return;
      if (debut === null) debut = t;
      var age = t - debut;
      if (age > duree) { fin(); return; }

      // Les derniers 600 ms s'effacent, pour ne pas couper net.
      cx.globalAlpha = age > duree - 600 ? (duree - age) / 600 : 1;
      cx.clearRect(0, 0, L, H);
      for (var k = 0; k < p.length; k++) {
        var o = p[k];
        o.y += o.vy; o.x += o.vx; o.a += o.va;
        if (o.y > H + 30) { o.y = -20; o.x = Math.random() * L; }
        cx.save();
        cx.translate(o.x, o.y);
        cx.rotate(o.a);
        cx.fillStyle = o.c;
        cx.fillRect(-o.l / 2, -o.h / 2, o.l, o.h);
        cx.restore();
      }
      requestAnimationFrame(trame);
    }
    requestAnimationFrame(trame);

    // Filet de sécurité : si l'onglet passe en arrière-plan, requestAnimationFrame
    // s'arrête et le canvas resterait collé à l'écran au retour.
    setTimeout(fin, duree + 1500);
  }

  /* ---------- composer un mot ----------
     Révèle les lettres une par une. `surLettre` est appelé à chaque lettre,
     ce qui permet au moteur d'y accrocher un son sans que ce fichier sache
     quoi que ce soit des sons. */
  function composer(hote, mot, surLettre, fini) {
    if (!hote) return;
    hote.textContent = '';
    var lettres = String(mot).split('');
    var spans = lettres.map(function (c) {
      var s = document.createElement('span');
      s.className = 'lettre-mot';
      s.textContent = c;
      hote.appendChild(s);
      return s;
    });

    if (reduit()) {
      spans.forEach(function (s) { s.classList.add('vue'); });
      if (fini) fini();
      return;
    }

    var i = 0;
    (function suite() {
      if (i >= spans.length) { if (fini) fini(); return; }
      spans[i].classList.add('vue');
      if (surLettre) surLettre(lettres[i], i);
      i++;
      setTimeout(suite, 420);
    })();
  }

  return {
    toast: toast,
    confettis: confettis,
    composer: composer,
    reduit: reduit
  };
})();
