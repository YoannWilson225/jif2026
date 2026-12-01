/* Contenu du jeu « Ma Journée 24h ». Tout le texte modifiable est ici, pas dans journee.js. */
window.JF = window.JF || {};

JF.JOURNEE = {
  // Bloc imposé, non modifiable par le joueur
  fixe: { id: 'ecole', label: 'École + trajet', h: 8, couleur: '#9a8f86' },

  // 16 h à répartir. La somme des valeurs par défaut doit faire 16.
  activites: [
    { id: 'sommeil', label: 'Sommeil',                  def: 7, max: 14, couleur: '#5b6ee1' },
    { id: 'devoirs', label: 'Devoirs, révisions',        def: 1, max: 6,  couleur: '#2a9d8f' },
    { id: 'sport',   label: 'Sport, dehors',            def: 1, max: 6,  couleur: '#e9b10a' },
    { id: 'famille', label: 'Famille, repas, tâches',   def: 2, max: 8,  couleur: '#d1495b' },
    { id: 'amis',    label: 'Amis (en vrai)',           def: 1, max: 8,  couleur: '#8e5bd1' },
    { id: 'ecrans',  label: 'Écrans (loisirs)',         def: 4, max: 14, couleur: '#ef6a1f' }
  ],

  // Phase « devoirs » : durée et fréquence des notifications
  devoirs: {
    duree: 40,            // secondes
    blocageVoir: 3,       // secondes perdues quand on ouvre une notif
    intervalleBase: 4.2,  // secondes entre deux notifs avec 2 h d'écran
    parHeureEcran: 0.35,  // l'intervalle raccourcit de X s par heure d'écran au-delà de 2 h
    intervalleMin: 1.6,
    maxEmpilees: 3
  },

  // Notifications. « de » est la ligne en gras (qui écrit), « t » le corps du
  // message, comme dans une vraie bannière Android. Tous les noms, comptes et
  // chaînes sont inventés.
  notifs: [
    { app: 'TikTok',    c: '#111',     de: '@drole225',           t: 'a publié une vidéo : « attends la fin »' },
    { app: 'WhatsApp',  c: '#1fa855',  de: 'Les Boss · 47 messages', t: "Fatou : « T'as vu ce qui s'est passé ?? »" },
    { app: 'Snapchat',  c: '#e6c700',  de: 'Kevin',               t: "Ta flamme va s'éteindre dans 1 h !" },
    { app: 'Instagram', c: '#c13584',  de: 'awa_k',               t: 'et 12 autres ont aimé ta photo' },
    { app: 'YouTube',   c: '#e62117',  de: 'Abidjan Beats',       t: 'Nouvelle vidéo : « Le son de la rentrée »' },
    { app: 'Royaume',   c: '#3b5bdb',  de: 'Royaume Perdu',       t: 'Ton coffre gratuit est prêt. Viens le récupérer !' },
    { app: 'WhatsApp',  c: '#1fa855',  de: 'Maman',               t: 'Tu as fini tes devoirs ?' },
    { app: 'TikTok',    c: '#111',     de: 'Live en cours',       t: '3 de tes amis regardent' },
    { app: 'Messenger', c: '#0084ff',  de: 'Yann',                t: 'a réagi à ton message' },
    { app: 'Instagram', c: '#c13584',  de: 'ton_crush_225',       t: 'a commencé à te suivre' },
    { app: 'Facebook',  c: '#1877f2',  de: 'Facebook',            t: 'Tu as 5 nouvelles notifications' },
    { app: 'Mail',      c: '#d93025',  de: 'Lycée Les Palmiers',  t: 'Rappel : devoir de maths à rendre demain' }
  ],

  // Heure affichée dans la bannière, comme sur un vrai téléphone.
  quand: ['maintenant', 'il y a 1 min', 'il y a 2 min'],

  // Ce que le joueur voit quand il ouvre une notif
  scroll: ['Tu scrolles…', 'Encore une vidéo…', 'Juste une dernière…', 'Tu réponds au groupe…'],

  // Repères affichés dans le bilan (13-17 ans)
  conseils: {
    energie: 'À ton âge, il faut 8 à 10 h de sommeil. L\'écran le soir retarde l\'endormissement : pose le téléphone 1 h avant de dormir.',
    forme:   'L\'OMS recommande au moins 1 h d\'activité physique par jour entre 5 et 17 ans.',
    liens:   'Les amis en vrai et la famille comptent : un repas sans téléphone, c\'est déjà une victoire.',
    ecrans:  'Au-delà de 2 h d\'écran loisir par jour, ça grignote le sommeil, le sport et les devoirs. Fixe-toi un créneau.',
    notes:   'Chaque notification ouverte casse ta concentration. Pendant les devoirs : mode « Ne pas déranger », téléphone dans une autre pièce.',
    bravo:   'Journée équilibrée. Tu gères ton temps, pas l\'inverse.'
  }
};
