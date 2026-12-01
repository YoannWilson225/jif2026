/* Contenu du jeu « Cyber Détectives » (mode équipe, 1 tablette par mini-équipe de 5 à 8).
   Calé sur le document JIF 2026 : 4 dossiers de 4 min, chacun donne une lettre-indice,
   puis 2 min pour ouvrir l'enveloppe finale avec les 4 lettres. Scénarios et numéros fictifs.

   DEUX VARIANTES PAR DOSSIER. Elles ont la même mécanique et le même barème, mais
   des scénarios différents, et le jeu en tire une au hasard à chaque partie : deux
   équipes voisines n'ont donc pas les mêmes réponses et ne peuvent pas se copier.

   La lettre, le type et les points sont portés par le dossier, PAS par la variante :
   c'est ce qui garantit que les 4 lettres forment toujours STOP, quelle que soit la
   combinaison tirée. Pour ajouter une 3e variante, il suffit d'ajouter un objet dans
   « variantes » : rien à changer dans detective.js.

   Tous les numéros, noms, comptes, entreprises et sites sont inventés. */
window.JF = window.JF || {};

JF.DETECTIVE = {
  dureeDossier: 240,   // secondes par dossier
  dureeFinal: 120,     // secondes pour l'enveloppe finale

  dossiers: [
    /* ------------------------------------------------------------------ */
    { lettre: 'O', type: 'indices', points: 300, variantes: [

      {
        titre: 'Le faux cadeau',
        consigne: 'Ce SMS annonce un gain Mobile Money. Touchez tous les passages qui montrent que c\'est un piège.',
        app: 'SMS', de: '+225 07 58 ** ** 13',
        corps: [
          'FÉLICITATIONS ! ',
          { t: 'Votre numéro a été tiré au sort', i: 'Vous n\'avez joué à aucune tombola. Un gain qui tombe du ciel, c\'est le premier signal.' },
          ' : vous gagnez 500 000 FCFA avec Mobile Money. Pour débloquer votre gain, ',
          { t: 'envoyez 5 000 F de frais', i: 'On ne paie JAMAIS pour recevoir un gain. Les « frais », c\'est l\'arnaque.' },
          ' au ',
          { t: '07 58 ** ** 13', i: 'Un vrai opérateur n\'écrit pas depuis le numéro d\'un particulier.' },
          ' ',
          { t: 'avant 18 h. Après, l\'offre expire !', i: 'L\'urgence sert à vous empêcher de réfléchir et de demander conseil.' }
        ]
      },

      {
        titre: 'Le faux recrutement',
        consigne: 'Cette annonce d\'embauche circule sur WhatsApp. Touchez tous les passages qui montrent que c\'est un piège.',
        app: 'WhatsApp', de: 'Recrutement Abidjan +225 05 41 ** ** 02',
        corps: [
          'BONNE NOUVELLE : ',
          { t: 'votre profil a été retenu', i: 'Retenu pour quoi ? Vous n\'avez envoyé aucune candidature. Personne ne recrute quelqu\'un qui n\'a rien demandé.' },
          ' pour 12 postes d\'agent de saisie, 150 000 F par mois, ',
          { t: 'sans diplôme ni expérience', i: 'Un très bon salaire sans aucune condition, c\'est l\'appât. Un vrai emploi demande quelque chose.' },
          '. Envoyez votre photo et ',
          { t: 'une copie de votre pièce d\'identité', i: 'Une pièce d\'identité sert à ouvrir des comptes à votre nom. On ne l\'envoie pas à un inconnu sur WhatsApp.' },
          ', puis ',
          { t: '2 500 F de frais de dossier par Wave', i: 'Un employeur vous paie, il ne vous fait jamais payer pour être embauché.' },
          '. Places limitées.'
        ]
      }

    ] },

    /* ------------------------------------------------------------------ */
    { lettre: 'P', type: 'dialogue', points: 300, variantes: [

      {
        titre: 'Le faux agent',
        consigne: 'Un « agent de l\'opérateur » vous écrit. Choisissez ensemble la meilleure réponse à chaque message.',
        app: 'WhatsApp', de: 'Service Client Mobile Money',
        etapes: [
          {
            msg: 'Bonjour, ici le service client. 50 000 F ont été envoyés sur votre compte par erreur. Vous allez recevoir un code par SMS : donnez-le-moi pour annuler l\'opération.',
            choix: [
              { t: 'D\'accord, voici le code : 4829.', ok: false, i: 'Avec ce code, l\'escroc vide votre compte. Le « transfert par erreur » est inventé.' },
              { t: 'Je ne donne jamais mon code. J\'appelle moi-même le numéro officiel de l\'opérateur.', ok: true, i: 'Parfait : on vérifie en passant par un canal qu\'on connaît, pas par celui qui nous contacte.' },
              { t: 'Envoyez-moi d\'abord une photo de votre badge d\'agent.', ok: false, i: 'Un badge se fabrique en deux minutes. Une « preuve » envoyée par l\'escroc ne prouve rien.' }
            ]
          },
          {
            msg: 'Si vous ne donnez pas le code dans 5 minutes, votre compte sera BLOQUÉ définitivement !',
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
        ]
      },

      {
        titre: 'L\'acheteur trop pressé',
        consigne: 'Vous vendez un vieux téléphone sur un site de petites annonces. Un acheteur vous écrit. Choisissez ensemble la meilleure réponse.',
        app: 'Messages', de: 'Acheteur · petites annonces',
        etapes: [
          {
            msg: 'Je prends le téléphone, je le paie le double, pas besoin de négocier. Je vous envoie l\'argent par Wave tout de suite : donnez-moi juste le code à 6 chiffres que vous allez recevoir, c\'est pour valider le paiement.',
            choix: [
              { t: 'Super, le voilà : 731204.', ok: false, i: 'Ce code ne valide pas un paiement : il autorise une opération SUR VOTRE compte. L\'acheteur le vide.' },
              { t: 'Un code reçu par SMS ne sert jamais à encaisser. Je préviens que je ne le donnerai pas.', ok: true, i: 'Exact : un code reçu sert à autoriser, jamais à recevoir. Pour être payé, on n\'a besoin d\'aucun code.' },
              { t: 'Je demande d\'abord une capture d\'écran du virement.', ok: false, i: 'Une capture se truque en une minute. Seul votre vrai solde, consulté par vous, fait foi.' }
            ]
          },
          {
            msg: 'J\'ai déjà envoyé l\'argent, regardez la capture ! Si vous ne validez pas maintenant, je suis obligé de vous signaler comme arnaqueur.',
            choix: [
              { t: 'Je m\'excuse et je donne le code pour éviter les ennuis.', ok: false, i: 'Le renversement de culpabilité est un classique : c\'est lui qui arnaque, pas vous.' },
              { t: 'Je vérifie mon solde moi-même dans l\'application, et je ne bouge pas tant que l\'argent n\'y est pas.', ok: true, i: 'On ne croit pas une capture, on regarde son propre compte. C\'est la seule preuve.' },
              { t: 'Je lui donne mon identifiant pour qu\'il vérifie lui-même.', ok: false, i: 'Donner son identifiant, c\'est ouvrir la porte. Il n\'a rien à vérifier chez vous.' }
            ]
          },
          {
            msg: 'Question bonus : à quoi sert un code à 6 chiffres reçu par SMS ?',
            choix: [
              { t: 'À confirmer qu\'on va bien recevoir de l\'argent.', ok: false, i: 'Non. Recevoir de l\'argent ne demande jamais de code de votre part.' },
              { t: 'À autoriser une opération sur VOTRE compte. On ne le donne à personne.', ok: true, i: 'Exact. Ce code vous protège : le donner, c\'est tendre les clés.' },
              { t: 'À prouver à l\'acheteur qu\'on est une vraie personne.', ok: false, i: 'Il existe d\'autres façons de se montrer sérieux, et aucune ne passe par un code secret.' }
            ]
          }
        ]
      }

    ] },

    /* ------------------------------------------------------------------ */
    { lettre: 'S', type: 'profil', points: 300, variantes: [

      {
        titre: 'Le profil trop bavard',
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
        ]
      },

      {
        titre: 'Le profil qui montre tout',
        consigne: 'Yao vient de tout publier d\'un coup. Ensemble, ces infos disent quoi lui prendre, et quand. Touchez toutes celles qui sont dangereuses, mais attention : une info sans risque fait perdre des points.',
        pseudo: 'yao_le_boss', nom: 'Yao D.',
        elements: [
          { id: 'tel',     zone: 'bio',  t: 'Mon nouveau numéro : 01 02 ** ** 77', danger: true,  i: 'Un numéro public, c\'est la porte d\'entrée des arnaques par SMS et des tentatives sur ses comptes.' },
          { id: 'jeu',     zone: 'bio',  t: 'Niveau 62 sur Royaume Perdu', danger: false, i: 'Son niveau de jeu n\'intéresse personne de mal intentionné.' },
          { id: 'tenue',   zone: 'bio',  t: 'Toujours en maillot jaune', danger: false, i: 'Sa façon de s\'habiller ne donne aucune information exploitable.' },
          { id: 'phone',   zone: 'post', t: 'Photo de son téléphone neuf, acheté hier', danger: true,  i: 'Montrer un objet de valeur tout neuf, c\'est désigner ce qu\'on peut lui voler.' },
          { id: 'maison',  zone: 'post', t: 'Photo devant chez lui, le numéro de la porte est lisible', danger: true,  i: 'Une adresse se lit sur une photo. Ce qu\'on voit à l\'arrière-plan compte autant que le sujet.' },
          { id: 'voyage',  zone: 'post', t: 'Toute la famille part à Yamoussoukro du 20 au 27', danger: true,  i: 'Annoncer des dates d\'absence précises, c\'est annoncer quand la maison sera vide.' },
          { id: 'horaire', zone: 'post', t: 'Entraînement tous les mardis à 17 h au terrain du quartier', danger: true,  i: 'Un lieu plus une heure qui se répètent : on sait exactement où l\'attendre.' },
          { id: 'film',    zone: 'post', t: 'Ce film était trop long', danger: false, i: 'Son avis sur un film ne révèle rien.' }
        ]
      }

    ] },

    /* ------------------------------------------------------------------ */
    { lettre: 'T', type: 'ordre', points: 300, variantes: [

      {
        titre: 'Le compte piraté',
        consigne: 'Votre ami Kevin vous envoie : « Clique vite, t\'es dans cette vidéo » avec un lien. Ça ne lui ressemble pas. Touchez les actions dans le bon ordre. Deux actions sont des pièges : ne les prenez pas.',
        actions: [
          { id: 'a1', t: 'Je ne clique sur rien et je ne réponds pas au message.', rang: 1 },
          { id: 'a2', t: 'J\'appelle Kevin (ou je le vois en vrai) pour le prévenir.', rang: 2 },
          { id: 'a3', t: 'On signale le compte dans l\'appli et on prévient nos amis de ne pas cliquer.', rang: 3, aussi: [4] },
          { id: 'a4', t: 'Kevin change son mot de passe et active la double vérification, avec l\'aide d\'un adulte.', rang: 4, aussi: [3] },
          { id: 'p1', t: 'Je clique sur le lien pour voir si c\'est vrai.', rang: 0, i: 'Le lien peut voler votre compte à son tour.' },
          { id: 'p2', t: 'Je réponds au message pour demander si c\'est bien lui.', rang: 0, i: 'Vous parleriez au pirate, pas à Kevin.' }
        ],
        bilan: 'D\'abord se protéger, puis prévenir Kevin par un autre moyen. Les étapes 3 et 4 peuvent s\'inverser : l\'important est de faire les deux.'
      },

      {
        titre: 'Le faux profil',
        consigne: 'Un compte a repris les photos et le prénom d\'Awa, et demande de l\'argent à ses amis par Wave. Awa vous prévient. Touchez les actions dans le bon ordre. Deux actions sont des pièges : ne les prenez pas.',
        actions: [
          { id: 'b1', t: 'On fait des captures d\'écran du faux compte et des messages, avant qu\'il disparaisse.', rang: 1 },
          { id: 'b2', t: 'Awa prévient ses amis, par un autre moyen, que ce compte n\'est pas elle.', rang: 2 },
          { id: 'b3', t: 'On signale le faux compte dans l\'application pour le faire fermer.', rang: 3, aussi: [4] },
          { id: 'b4', t: 'Awa en parle à un adulte de confiance, qui décide s\'il faut porter plainte.', rang: 4, aussi: [3] },
          { id: 'q1', t: 'On insulte le faux compte en commentaire pour que tout le monde voie.', rang: 0, i: 'Ça prévient l\'escroc qu\'il est repéré : il efface tout, et il ne reste plus aucune preuve.' },
          { id: 'q2', t: 'Awa supprime son vrai compte pour que ça s\'arrête.', rang: 0, i: 'Supprimer son vrai compte n\'efface pas le faux, et retire à Awa le moyen de prévenir ses amis.' }
        ],
        bilan: 'D\'abord garder les preuves, puis couper l\'arnaque en prévenant les amis. Les étapes 3 et 4 peuvent s\'inverser : l\'important est de faire les deux.'
      }

    ] }
  ],

  final: {
    mot: 'STOP',
    enigme: 'Remettez vos 4 lettres dans l\'ordre : c\'est le mot à vous dire avant de cliquer.',
    bonus: [200, 100]   // bon du 1er coup, sinon après
  },

  // Production attendue (document JIF 2026) — repris tel quel, ne pas modifier.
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
