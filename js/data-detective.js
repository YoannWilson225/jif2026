/* Contenu du jeu « Cyber Détectives » (mode équipe, 1 tablette par mini-équipe de 5 à 8).
   Calé sur le document JIF 2026 : 4 dossiers de 4 min, chacun donne une lettre-indice,
   puis 2 min pour ouvrir l'enveloppe finale avec les 4 lettres. Scénarios et numéros fictifs. */
window.JF = window.JF || {};

JF.DETECTIVE = {
  dureeDossier: 240,   // secondes par dossier
  dureeFinal: 120,     // secondes pour l'enveloppe finale

  dossiers: [
    {
      type: 'indices', titre: 'Le faux cadeau', lettre: 'O',
      consigne: 'Ce SMS annonce un gain Mobile Money. Touchez tous les passages qui montrent que c\'est un piège.',
      app: 'SMS', de: '+225 07 58 ** ** 13',
      corps: [
        'FÉLICITATIONS ! ',
        { t: 'Votre numéro a été tiré au sort', i: 'Vous n\'avez joué à aucune tombola. Un gain qui tombe du ciel, c\'est le premier signal.' },
        ' : vous gagnez 500\u00a0000 FCFA avec Mobile Money. Pour débloquer votre gain, ',
        { t: 'envoyez 5\u00a0000\u00a0F de frais', i: 'On ne paie JAMAIS pour recevoir un gain. Les « frais », c\'est l\'arnaque.' },
        ' au ',
        { t: '07 58 ** ** 13', i: 'Un vrai opérateur n\'écrit pas depuis le numéro d\'un particulier.' },
        ' ',
        { t: 'avant 18\u00a0h. Après, l\'offre expire !', i: 'L\'urgence sert à vous empêcher de réfléchir et de demander conseil.' }
      ],
      points: 300
    },
    {
      type: 'dialogue', titre: 'Le faux agent', lettre: 'P',
      consigne: 'Un « agent de l\'opérateur » vous écrit. Choisissez ensemble la meilleure réponse à chaque message.',
      app: 'WhatsApp', de: 'Service Client Mobile Money',
      etapes: [
        {
          msg: 'Bonjour, ici le service client. 50\u00a0000\u00a0F ont été envoyés sur votre compte par erreur. Vous allez recevoir un code par SMS : donnez-le-moi pour annuler l\'opération.',
          choix: [
            { t: 'D\'accord, voici le code : 4829.', ok: false, i: 'Avec ce code, l\'escroc vide votre compte. Le « transfert par erreur » est inventé.' },
            { t: 'Je ne donne jamais mon code. J\'appelle moi-même le numéro officiel de l\'opérateur.', ok: true, i: 'Parfait : on vérifie en passant par un canal qu\'on connaît, pas par celui qui nous contacte.' },
            { t: 'Envoyez-moi d\'abord une photo de votre badge d\'agent.', ok: false, i: 'Un badge se fabrique en deux minutes. Une « preuve » envoyée par l\'escroc ne prouve rien.' }
          ]
        },
        {
          msg: 'Si vous ne donnez pas le code dans 5\u00a0minutes, votre compte sera BLOQUÉ définitivement !',
          choix: [
            { t: 'Je donne juste les 2 premiers chiffres, pour voir.', ok: false, i: 'Un morceau de code, c\'est déjà trop. Ne donnez rien.' },
            { t: 'Je ne réponds plus, je bloque ce numéro et je préviens un adulte.', ok: true, i: 'La menace et le compte à rebours sont des signes d\'arnaque. On coupe et on alerte.' },
            { t: 'Je panique et je donne le code.', ok: false, i: 'C\'est exactement ce que veut l\'escroc. Un vrai service ne menace pas.' }
          ]
        },
        {
          msg: 'Question bonus : qui a le droit de vous demander votre code secret Mobile Money ?',
          choix: [
            { t: 'Un agent de l\'opérateur.', ok: false, i: 'Non : aucun agent n\'en a besoin.' },
            { t: 'Personne. Jamais.', ok: true, i: 'Exact. Votre code secret, c\'est comme la clé de votre maison.' },
            { t: 'Un ami proche, s\'il en a besoin.', ok: false, i: 'Même un ami : son compte peut être piraté, et le code ne se partage pas.' }
          ]
        }
      ],
      points: 300
    },
    {
      type: 'profil', titre: 'Le profil trop bavard', lettre: 'S',
      consigne: 'Chaque info semble petite. Ensemble, elles disent où trouver Léa. Touchez toutes celles qui sont dangereuses, mais attention : une info sans risque fait perdre des points.',
      pseudo: 'lea_2011', nom: 'Léa K.',
      elements: [
        { id: 'ecole',   zone: 'bio',  t: 'Lycée Les Palmiers, 3e B', danger: true,  i: 'Avec l\'école et la classe, un inconnu sait où la trouver chaque jour.' },
        { id: 'anniv',   zone: 'bio',  t: '15 ans le 12 mars', danger: true,  i: 'Âge + date de naissance : utile pour usurper son identité ou deviner ses mots de passe.' },
        { id: 'musique', zone: 'bio',  t: 'Fan de coupé-décalé', danger: false, i: 'Ses goûts musicaux ne mettent personne en danger.' },
        { id: 'photo',   zone: 'post', t: 'Photo de toute la classe, publiée sans demander aux autres', danger: true, i: 'Publier la photo des autres sans leur accord, c\'est exposer aussi leur vie privée.' },
        { id: 'quartier',zone: 'post', t: 'Riviera 3, juste à côté du marché', danger: true,  i: 'Le quartier précis + l\'école : on peut la suivre de l\'un à l\'autre.' },
        { id: 'seule',   zone: 'post', t: 'Seule à la maison tout le week-end', danger: true,  i: 'Annoncer que la maison est vide et qu\'on est seule : très dangereux.' },
        { id: 'foot',    zone: 'post', t: 'Allez les Éléphants !', danger: false, i: 'Soutenir l\'équipe nationale, aucun risque.' },
        { id: 'plat',    zone: 'post', t: 'Garba du soir, le meilleur', danger: false, i: 'Ce qu\'elle mange ne révèle rien de dangereux.' }
      ],
      points: 300
    },
    {
      type: 'ordre', titre: 'Le compte piraté', lettre: 'T',
      consigne: 'Votre ami Kevin vous envoie : « Clique vite, t\'es dans cette vidéo 😱 » avec un lien. Ça ne lui ressemble pas. Touchez les actions dans le bon ordre. Deux actions sont des pièges : ne les prenez pas.',
      actions: [
        { id: 'a1', t: 'Je ne clique sur rien et je ne réponds pas au message.', rang: 1 },
        { id: 'a2', t: 'J\'appelle Kevin (ou je le vois en vrai) pour le prévenir.', rang: 2 },
        { id: 'a3', t: 'On signale le compte dans l\'appli et on prévient nos amis de ne pas cliquer.', rang: 3, aussi: [4] },
        { id: 'a4', t: 'Kevin change son mot de passe et active la double vérification, avec l\'aide d\'un adulte.', rang: 4, aussi: [3] },
        { id: 'p1', t: 'Je clique sur le lien pour voir si c\'est vrai.', rang: 0, i: 'Le lien peut voler votre compte à son tour.' },
        { id: 'p2', t: 'Je réponds au message pour demander si c\'est bien lui.', rang: 0, i: 'Vous parleriez au pirate, pas à Kevin.' }
      ],
      bilan: 'D\'abord se protéger, puis prévenir Kevin par un autre moyen. Les étapes 3 et 4 peuvent s\'inverser : l\'important est de faire les deux.',
      points: 300
    }
  ],

  final: {
    mot: 'STOP',
    enigme: 'Remettez vos 4 lettres dans l\'ordre : c\'est le mot à vous dire avant de cliquer.',
    bonus: [200, 100]   // bon du 1er coup, sinon après
  },

  // Production attendue (document JIF 2026)
  reflexes: [
    'Je ne clique pas trop vite.',
    'Je vérifie qui m\'écrit.',
    'Je garde mes codes secrets.',
    'Je règle qui voit mes photos et mes informations.',
    'J\'alerte un adulte de confiance.'
  ],

  rangs: [
    { min: 0,    nom: 'Équipe stagiaire' },
    { min: 0.45, nom: 'Équipe d\'inspecteurs' },
    { min: 0.75, nom: 'Super Détectives' }
  ]
};
