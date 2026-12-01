/* Mesure la distribution des scores de « Ma Journée 24h ».

   Il ne recopie aucune formule : il charge le vrai moteur et appelle la vraie
   fonction JF.Journee.evaluer(). Si le calcul du jeu change, ce qui est mesuré
   ici change avec lui.

   Usage :  node outils/equilibrage.js [nombre_de_tirages]

   Le modèle de joueur est explicite et discutable — c'est le but :
   - répartition des 16 h tirée au hasard parmi les répartitions valides ;
   - vitesse de réponse entre 1,6 s et 4,0 s par calcul, ce qui correspond à
     des calculs à 3 choix pour des 13-17 ans ;
   - chaque notification ouverte coûte blocageVoir secondes (3 s) ;
   - un taux d'erreur entre 0 et 20 %.

   On regarde deux populations :
   - « au hasard » : des répartitions quelconques, l'essentiel du stand ;
   - « optimisateur » : l'ado qui a compris le barème et vise le maximum.
     C'est lui qui dit si 900+ est rare ou pas. */

global.window = global;
require('../js/data-journee.js');
require('../js/store.js');
require('../js/journee.js');

var D = JF.JOURNEE;
var LIBRE = 24 - D.fixe.h;

function hasard(a, b) { return a + Math.random() * (b - a); }
function entier(a, b) { return Math.floor(hasard(a, b + 1)); }

/* Une répartition valide : 16 h placées, chaque activité sous son maximum. */
function repartitionAuHasard() {
  var h = {}, reste = LIBRE;
  var ids = JF.melange(D.activites.map(function (a) { return a.id; }));
  ids.forEach(function (id) { h[id] = 0; });
  while (reste > 0) {
    var dispo = ids.filter(function (id) {
      var a = D.activites.filter(function (x) { return x.id === id; })[0];
      return h[id] < a.max;
    });
    if (!dispo.length) break;
    var id = dispo[entier(0, dispo.length - 1)];
    h[id]++; reste--;
  }
  return h;
}

/* La répartition qui maximise le barème, trouvée par recherche et non devinée.

   avecNotes = false : on cherche le meilleur sur les quatre jauges qui ne
   dépendent que de la répartition. C'est l'ado qui a compris le barème des
   heures.
   avecNotes = true : on cherche le meilleur sur les CINQ jauges, donc en
   tenant compte de ce que rapportent les heures de devoirs. C'est l'ado qui a
   AUSSI compris que la jauge « notes » se nourrit de la répartition — et c'est
   cette population-là qui dit si un coefficient « travail » est exploitable.
   Sans elle, un réglage trop généreux sur les devoirs passe inaperçu : la
   recherche qui ignore « notes » ne déplace jamais son optimum vers elles. */
function repartitionOptimale(avecNotes) {
  var acts = D.activites;
  var meilleure = null, meilleurScore = -1;
  // Recherche exhaustive sur les 6 activités, somme = 16, chacune sous son max.
  (function creuser(i, reste, h) {
    if (i === acts.length) {
      if (reste !== 0) return;
      var r = JF.Journee.evaluer(h, { ok: 99, faux: 0, ouvertes: 0 });
      var retenues = avecNotes ? r.barres
                               : r.barres.filter(function (b) { return b.k !== 'notes'; });
      var s = retenues.reduce(function (t, b) { return t + b.v; }, 0);
      if (s > meilleurScore) { meilleurScore = s; meilleure = Object.assign({}, h); }
      return;
    }
    var a = acts[i];
    for (var v = 0; v <= Math.min(a.max, reste); v++) {
      h[a.id] = v;
      creuser(i + 1, reste - v, h);
    }
    h[a.id] = 0;
  })(0, LIBRE, {});
  return meilleure;
}

/* Un ado plausible, pas un tirage uniforme : c'est cette population-la qui
   decrit le stand. Sommeil souvent trop court, ecrans genereux, sport rare,
   devoirs minces. Les bornes sont des hypotheses, pas des mesures — elles
   sont la pour etre discutees avec l'organisatrice. */
function repartitionPlausible() {
  var h = {
    sommeil: entier(5, 9),
    ecrans: entier(2, 7),
    devoirs: entier(0, 2),
    sport: entier(0, 2),
    famille: entier(1, 3),
    amis: entier(1, 3)
  };
  var somme = function () { return Object.keys(h).reduce(function (t, k) { return t + h[k]; }, 0); };
  var maxEcrans = D.activites.filter(function (a) { return a.id === 'ecrans'; })[0].max;
  h.ecrans = Math.max(0, Math.min(maxEcrans, h.ecrans + (LIBRE - somme())));
  h.sommeil = Math.max(0, Math.min(14, h.sommeil + (LIBRE - somme())));
  return h;
}

/* Performance de jeu : combien de bonnes réponses en 40 s, sous notifications. */
function performance(h, style) {
  var duree = D.devoirs.duree;
  // Plus il y a d'heures d'écran, plus les notifications sont fréquentes.
  var ex = Math.max(0, h.ecrans - 2);
  var interval = Math.max(D.devoirs.intervalleMin, D.devoirs.intervalleBase - ex * D.devoirs.parHeureEcran);
  var arrivees = Math.floor(duree / interval);

  var ouvertes;
  if (style === 'parfait') ouvertes = 0;
  else if (style === 'optimisateur') ouvertes = entier(0, 1);
  else ouvertes = entier(0, Math.min(arrivees, 5));

  var perdu = ouvertes * D.devoirs.blocageVoir;
  var utile = Math.max(0, duree - perdu);

  var parCalcul = style === 'parfait' ? 1.6 : hasard(1.6, 4.0);
  var total = Math.floor(utile / parCalcul);
  var tauxErreur = style === 'parfait' ? 0 : hasard(0, 0.20);
  var faux = Math.round(total * tauxErreur);
  return { ok: Math.max(0, total - faux), faux: faux, ouvertes: ouvertes };
}

function mesurer(nom, fabriqueH, style, n) {
  var scores = [], notes = [], parBarre = {};
  for (var i = 0; i < n; i++) {
    var h = fabriqueH();
    var perf = performance(h, style);
    var r = JF.Journee.evaluer(h, perf);
    scores.push(Math.round(r.score));
    r.barres.forEach(function (b) {
      (parBarre[b.k] = parBarre[b.k] || []).push(b.v);
      if (b.k === 'notes') notes.push(b.v);
    });
  }
  scores.sort(function (a, b) { return a - b; });
  var q = function (p) { return scores[Math.min(scores.length - 1, Math.floor(p * scores.length))]; };
  var pct = function (seuil) {
    return (100 * scores.filter(function (s) { return s >= seuil; }).length / scores.length);
  };
  var moy = function (t) { return t.reduce(function (a, b) { return a + b; }, 0) / t.length; };

  console.log('\n### ' + nom + '  (' + n + ' tirages)');
  console.log('  score   min ' + scores[0] + '   médiane ' + q(0.5) + '   p90 ' + q(0.9) +
              '   p99 ' + q(0.99) + '   max ' + scores[scores.length - 1]);
  console.log('  >= 700 : ' + pct(700).toFixed(1) + ' %     >= 800 : ' + pct(800).toFixed(1) +
              ' %     >= 900 : ' + pct(900).toFixed(1) + ' %     = 1000 : ' + pct(1000).toFixed(2) + ' %');
  console.log('  barres (moyenne) : ' + Object.keys(parBarre).map(function (k) {
    return k + ' ' + moy(parBarre[k]).toFixed(0);
  }).join('   '));
  console.log('  « notes » au plafond (100) : ' +
              (100 * notes.filter(function (v) { return v >= 100; }).length / notes.length).toFixed(1) + ' %');
  return { p900: pct(900), median: q(0.5) };
}

/* Le rapport est dans une fonction pour que ce fichier puisse aussi etre
   requis comme module : un script d'exploration peut alors reutiliser le
   VRAI modele de joueur (repartitionPlausible, performance, repartitionOptimale)
   au lieu d'en recopier une version qui divergerait en silence. */
function rapport(n) {
  var TIRAGES = n || Number(process.argv[2]) || 40000;
  console.log('Durée des devoirs : ' + D.devoirs.duree + ' s   ·   blocage par notif : ' +
              D.devoirs.blocageVoir + ' s');

  var opt = repartitionOptimale(false);
  var optC = repartitionOptimale(true);
  var dire = function (h) {
    return D.activites.map(function (a) { return a.id + ' ' + h[a.id] + 'h'; }).join(', ');
  };
  console.log('Répartition la plus payante (hors « notes ») : ' + dire(opt));
  console.log('Répartition la plus payante (« notes » comprise) : ' + dire(optC));

  mesurer('Au hasard — pire cas, repartitions quelconques', repartitionAuHasard, 'normal', TIRAGES);
  mesurer('Plausible — un ado du stand', repartitionPlausible, 'normal', TIRAGES);
  mesurer('Optimisateur — il a compris le barème des heures', function () { return opt; }, 'optimisateur', TIRAGES);
  mesurer('Optimisateur complet — il a compris « notes » aussi', function () { return optC; }, 'optimisateur', TIRAGES);
  mesurer('Parfait — barème optimal et jeu sans faute', function () { return optC; }, 'parfait', 2000);

  /* Le cas que signale l'organisatrice : 16 bonnes réponses. */
  var h16 = { sommeil: 7, devoirs: 1, sport: 1, famille: 2, amis: 1, ecrans: 4 };
  var r16 = JF.Journee.evaluer(h16, { ok: 16, faux: 2, ouvertes: 1 });
  console.log('\n### Le cas signalé : 16 bonnes réponses, 2 erreurs, 1 notif ouverte');
  console.log('  répartition : ' + Object.keys(h16).map(function (k) { return k + ' ' + h16[k] + 'h'; }).join(', '));
  console.log('  ' + r16.barres.map(function (b) { return b.lib + ' = ' + b.v; }).join('\n  '));
  console.log('  score total : ' + Math.round(r16.score));

}

module.exports = {
  rapport: rapport,
  repartitionAuHasard: repartitionAuHasard,
  repartitionPlausible: repartitionPlausible,
  repartitionOptimale: repartitionOptimale,
  performance: performance
};

if (require.main === module) rapport();
