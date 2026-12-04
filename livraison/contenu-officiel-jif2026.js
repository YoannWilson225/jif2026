/* CONTENU OFFICIEL — kit papier JIF 2026 (guide animateurs du 3 déc., fiches corrigées, cartes).
   Source de vérité pour les versions numériques : mêmes textes, mêmes réponses, mêmes lettres que le papier,
   pour qu'un animateur puisse utiliser son guide devant la tablette comme devant les cartes.
   Tout est fictif (MobiPay, Nina, Junior, Serge, Awa, numéros 07/05 00 00 00 00).
   Les seuls ajouts qui ne viennent pas du kit sont marqués  AJOUT_NUMERIQUE  ou  A_VALIDER. */
window.JF = window.JF || {};

JF.OFFICIEL = {

  /* ================= JEU 1 · MES ÉCRANS ET MOI — « Qui pilote ma vie ? » ================= */
  ecrans: {
    titre: 'Mes écrans et moi',
    sousTitre: 'Qui pilote ma vie ?',
    message: 'C\'est moi qui décide de mon temps d\'écran, pas mon téléphone.',
    compteurs: [
      { id: 'temps',     nom: 'Temps',     couleur: 'bleu',  sens: 'J\'ai encore du temps pour dormir, travailler, vivre.' },
      { id: 'bienetre',  nom: 'Bien-être', couleur: 'vert',  sens: 'Je me sens bien dans ma tête et mon corps.' },
      { id: 'confiance', nom: 'Confiance', couleur: 'jaune', sens: 'Mes parents, mes amis, mes profs me font confiance.' },
      { id: 'autonomie', nom: 'Autonomie', couleur: 'rouge', sens: 'C\'est moi qui décide, pas l\'écran ou les autres.' }
    ],
    depart: 3,                       // 3 jetons par compteur
    but: 'Aucun compteur à zéro à la fin.',
    consignes: [
      'Vous allez vivre 5 situations que beaucoup d\'ados connaissent.',
      'Pour chaque situation, choisissez une seule réponse : A, B ou C.',
      'Chaque choix change vos compteurs. À la fin, aucun compteur ne doit être à zéro.',
      'Il n\'y a pas de piège. Répondez comme vous feriez vraiment.'
    ],
    // effets : [Temps, Bien-être, Confiance, Autonomie] — recopiés de la fiche corrigée
    situations: [
      { n: 1, texte: 'Ta partie en ligne dure depuis 3 heures. Tes amis écrivent : « Encore une ! »', reponses: [
        { l: 'A', t: 'Je joue encore. Je ne veux pas lâcher mes amis.', effets: [-1, -1, 0, -1] },
        { l: 'B', t: 'Je dis : « Dernière partie ». Ensuite, je me déconnecte vraiment.', effets: [0, 1, 0, 1] },
        { l: 'C', t: 'Je quitte la partie sans rien dire.', effets: [1, 0, -1, 1] } ] },
      { n: 2, texte: 'Il est minuit. Ton téléphone est dans ta chambre. Les messages arrivent sans arrêt.', reponses: [
        { l: 'A', t: 'Je réponds à tout. Je dormirai plus tard.', effets: [-1, -1, 0, -1] },
        { l: 'B', t: 'Je mets le mode silencieux. Je pose le téléphone loin du lit.', effets: [1, 1, 0, 1] },
        { l: 'C', t: 'Je lis sans répondre, juste pour voir.', effets: [-1, -1, 0, 0] } ] },
      { n: 3, texte: 'Ton devoir est à rendre demain. L\'IA peut l\'écrire pour toi en une minute.', reponses: [
        { l: 'A', t: 'Je copie le texte de l\'IA et je le rends.', effets: [1, 0, -1, -1] },
        { l: 'B', t: 'Je fais le devoir moi-même. Puis je demande à l\'IA d\'expliquer ce que je n\'ai pas compris.', effets: [-1, 0, 1, 1] },
        { l: 'C', t: 'Je demande à un ami de me passer son devoir.', effets: [1, 0, -1, -1] } ] },
      { n: 4, texte: 'Tu regardes des influenceurs. Après, tu te sens moins beau, moins riche, moins bien.', reponses: [
        { l: 'A', t: 'Je continue à regarder. Je me dis que je dois leur ressembler.', effets: [-1, -1, 0, -1] },
        { l: 'B', t: 'Je me rappelle que ces images sont choisies et retouchées. Je fais une pause.', effets: [0, 1, 0, 1] },
        { l: 'C', t: 'J\'en parle à une personne de confiance.', effets: [0, 1, 1, 0] } ] },
      { n: 5, texte: 'Tes parents rentrent tard. Le seul moment ensemble, c\'est le repas. Chacun est sur son écran.', reponses: [
        { l: 'A', t: 'Je reste sur mon téléphone. Les autres le font aussi.', effets: [0, -1, -1, 0] },
        { l: 'B', t: 'Je propose : tous les téléphones dans un panier pendant le repas.', effets: [0, 1, 1, 1] },
        { l: 'C', t: 'Je pose mon téléphone et je raconte ma journée.', effets: [0, 1, 1, 0] } ] }
    ],
    noteCorrigee: 'Situations 4 et 5 : deux réponses sont bonnes. Il y a souvent plusieurs bons chemins.',
    questionApresChoix: 'Pourquoi ce choix ?',

    // Mini-jeu « Le fil de vidéos » (3 min)
    filVideos: {
      themes: {
        'FOOT':             ['Le but du siècle', 'Les 10 plus beaux dribbles', 'Le gardien qui marque', 'Le défi jongles', 'Les ratés du week-end', 'L\'entraînement du champion'],
        'DANSE ET MUSIQUE': ['Nouveau défi danse', 'Le pas qui fait le buzz', 'Battle de danse', 'Le clip du moment', 'La choré en 1 minute', 'Le concert en direct'],
        'HUMOUR':           ['Le sketch du jour', 'Les pires chutes', 'Le piège entre amis', 'L\'imitation du prof', 'Les animaux drôles', 'La réaction en direct'],
        'BEAUTÉ ET MODE':   ['Astuce coiffure', 'Ma tenue de la semaine', 'Avant / après maquillage', 'Les baskets du moment', 'Défi tresses', 'Ma routine du matin']
      },
      minutesParCarte: 10,
      tours: [
        'Tour 1 : 3 cartes de 3 thèmes différents.',
        'Tour 2 : 2 cartes du thème choisi + 1 carte d\'un autre thème.',
        'Tour 3 : 3 cartes du même thème.'
      ],
      carteStop: 'Je ferme l\'application',   // texte de la carte STOP (grande carte), posée au milieu SANS rien dire
      chute: 'Chaque carte vaut 10 minutes. Vous venez de passer 30 minutes sans vous en rendre compte.',
      question: 'Qui a vu la carte STOP ? Pourquoi personne ne l\'a prise ?',
      conclusion: 'L\'application ne s\'arrête jamais. C\'est à nous de dire STOP.'
    },

    echanges: [
      'Quelle situation vous ressemble le plus ?',
      'Quel compteur a le plus baissé chez vous ? Pourquoi ?',
      'Que pouvez-vous changer dès ce soir à la maison ?'
    ],
    reflexes: ['Je décide.', 'Je fais une pause.', 'Je garde du temps pour les miens.']
  },

  /* ================= JEU 2 · CYBER DÉTECTIVES ================= */
  cyber: {
    titre: 'Cyber Détectives',
    sousTitre: 'Résolvez les 4 dossiers pour trouver le mot secret',
    message: 'Les pièges en ligne se repèrent, et on n\'est jamais seul face à eux.',
    consignes: [
      'Vous êtes une brigade de détectives. Quatre jeunes ont eu un problème en ligne.',
      'Ouvrez les dossiers dans l\'ordre. Quand vous avez la réponse, levez la main.',
      'Si c\'est juste, vous recevez une lettre. Avec les 4 lettres, trouvez le mot secret.',
      'Tout est inventé. Personne ne donne ses vrais codes ou numéros.'
    ],
    dureeDossier: 240,             // « Après 4 minutes : donner la réponse et la lettre »
    coupDePouceApres: 60,          // « Une équipe bloquée plus d'une minute reçoit un coup de pouce »

    dossiers: [
      {
        n: 1, titre: 'Le faux cadeau', lettre: 'O',
        piece: { type: 'sms', de: '07 00 00 00 00', meta: 'SMS · Aujourd\'hui 14:32',
          texte: 'FELICITATION !!! Vous avez gagner 250 000 FCFA avec la super promo MobiPay. Pour recevoir votre gain, envoyez 2 000 FCFA de frais et votre code secret au 07 00 00 00 00. Offre valable seulement jusqu\'à 18h !!!' },
        question1: 'Entourez au moins 4 signes qui montrent que c\'est un piège.',
        minimum: 4,
        // passages à toucher dans le SMS → signe de la fiche corrigée (6 signes, 4 suffisent)
        signes: [
          { passage: 'Vous avez gagner 250 000 FCFA avec la super promo MobiPay', signe: 'Un gain sans avoir participé.' },
          { passage: 'envoyez 2 000 FCFA de frais', signe: 'Il faut payer pour recevoir.' },
          { passage: 'et votre code secret', signe: 'On demande le code secret.' },
          { passage: 'Offre valable seulement jusqu\'à 18h', signe: 'L\'urgence : « seulement jusqu\'à 18h ».' },
          { passage: 'FELICITATION !!!', signe: 'Fautes et trop de « !!! ».' },   // aussi « gagner » et « 18h !!! »
          { passage: '07 00 00 00 00', signe: 'Numéro d\'un particulier inconnu.' } // l'expéditeur ET le numéro dans le texte
        ],
        question2: 'Que faites-vous en recevant ce message ?',
        // AJOUT_NUMERIQUE : sur papier c'est une réponse libre ; en numérique, choix multiple
        choix2: [
          { t: 'Je ne réponds pas, je n\'envoie rien, je supprime et j\'en parle à un adulte.', ok: true },
          { t: 'J\'envoie les 2 000 FCFA, au cas où ce serait vrai.', ok: false },
          { t: 'Je rappelle le numéro pour demander si c\'est sérieux.', ok: false }
        ],
        bonneAction: 'Ne pas répondre, ne rien envoyer, supprimer, en parler à un adulte.',
        coupDePouce: 'Regardez l\'heure, l\'argent demandé et l\'orthographe.'
      },
      {
        n: 2, titre: 'Le faux agent', lettre: 'P',
        piece: { type: 'appel', nom: 'Serge', sous: '« Service client MobiPay »', numero: 'Numéro masqué',
          dialogue: [
            { qui: 'Serge', t: 'Bonjour, je suis Serge, du service client MobiPay. Votre compte va être bloqué ce soir.' },
            { qui: 'Awa',   t: 'Ah bon ? Pourquoi ?' },
            { qui: 'Serge', t: 'Un problème technique. Je vais vous envoyer un code par SMS. Lisez-le-moi vite pour sauver votre compte.' }
          ] },
        question1: 'Quelle est la bonne carte ?',
        // A_VALIDER : le texte des cartes A, B et D n'est dans AUCUN fichier reçu (le mode d'emploi les annonce
        // dans « 1_Petites_cartes » mais elles n'y sont pas). Seule la C est connue (guide animateurs).
        cartes: [
          { l: 'A', t: 'Je lis le code à Serge : il a l\'air sérieux et il connaît mon nom.', ok: false, a_valider: true },
          { l: 'B', t: 'Je demande à Serge son nom complet et son matricule, puis je lui donne le code.', ok: false, a_valider: true },
          { l: 'C', t: 'Je raccroche. J\'appelle moi-même le numéro officiel de MobiPay.', ok: true },
          { l: 'D', t: 'Je lui donne seulement la moitié du code, pour être prudent.', ok: false, a_valider: true }
        ],
        question2: 'Vrai ou faux : « Un vrai agent peut demander ton code secret. »',
        reponse2: 'FAUX',
        explication2: 'Un vrai agent ne demande jamais le code secret.',
        coupDePouce: 'Qui doit connaître ton code secret ?'
      },
      {
        n: 3, titre: 'Le profil trop bavard', lettre: 'S',
        piece: { type: 'profil', reseau: 'Réseau social', pseudo: 'Nina_15',
          entete: ['15 ans', 'Collège Les Palmiers', 'Quartier Belle-Vue'],
          publications: [
            { n: 1, texte: '', image: 'photo de Nina en uniforme devant le portail « COLLÈGE LES PALMIERS »' },
            { n: 2, texte: '« Comme chaque samedi, foot au terrain derrière la pharmacie à 16h. »' },
            { n: 3, texte: '« Regardez la tête de Junior quand il dort en cours, mdr. »', image: 'photo de Junior endormi sur sa table' },
            { n: 4, texte: '« Joyeux anniversaire à moi ! 15 ans aujourd\'hui, 3 mars. »' }
          ] },
        question1: 'Trouvez 4 informations qui disent où et quand trouver Nina.',
        // 4 infos attendues ; chacune peut être trouvée à plusieurs endroits du profil
        infos: [
          { id: 'college',  nom: 'Le nom du collège',              ou: ['entete:Collège Les Palmiers', 'publication:1'] },
          { id: 'quartier', nom: 'Le quartier',                    ou: ['entete:Quartier Belle-Vue'] },
          { id: 'terrain',  nom: 'Le terrain et l\'heure du samedi', ou: ['publication:2'] },
          { id: 'age',      nom: 'L\'âge et la date de naissance',  ou: ['entete:15 ans', 'publication:4'] }
        ],
        question2: 'Quelle publication pose problème pour quelqu\'un d\'autre ?',
        reponse2: 3,
        explication2: 'La photo de Junior, publiée sans son accord.',
        question3: 'Que doit faire Nina ?',
        // AJOUT_NUMERIQUE : réponse libre sur papier
        choix3: [
          { t: 'La retirer et s\'excuser auprès de Junior.', ok: true },
          { t: 'La laisser : c\'est juste pour rire.', ok: false },
          { t: 'Flouter seulement le nom du collège.', ok: false }
        ],
        coupDePouce: 'Lisez tout le profil comme un puzzle. Chaque pièce seule semble sans danger.'
      },
      {
        n: 4, titre: 'Le compte piraté', lettre: 'T',
        piece: { type: 'messages', de: 'Junior',
          messagePrive: { meta: 'Message privé · 19:05', t: 'Salut, je suis bloqué au marché. Envoie-moi 5 000 FCFA vite au 05 00 00 00 00. Je te rembourse demain. Ne dis rien à personne.' },
          publication:  { meta: 'Publication de Junior · 19:07', t: 'Regarde cette vidéo de toi lol :', lien: 'www.video-de-toi.exemple' } },
        consigne: 'Le dossier contient 7 cartes-actions, de A à G.',
        actions: [
          { l: 'A', t: 'Junior change son mot de passe tout de suite.' },
          { l: 'B', t: 'J\'envoie l\'argent. C\'est mon ami, il a besoin d\'aide.', piege: true },
          { l: 'C', t: 'J\'appelle Junior directement, ou je lui parle en vrai, pour vérifier.' },
          { l: 'D', t: 'Junior prévient ses contacts et signale le problème au réseau social.' },
          { l: 'E', t: 'Je clique sur le lien pour voir la vidéo.', piege: true },
          { l: 'F', t: 'Je n\'envoie pas d\'argent. Je ne clique pas sur le lien.' },
          { l: 'G', t: 'Junior ajoute un code de sécurité reçu par SMS à chaque connexion.' }
        ],
        question1: 'Quelles cartes faut-il retirer ?', retirer: ['B', 'E'],
        question2: 'Dans quel ordre ranger les 5 autres cartes ?',
        ordre: ['F', 'C', 'A', 'G', 'D'],
        regleValidation: 'Accepter si F et C sont en premier (F 1er, C 2e). L\'ordre de A, G et D peut varier.',
        coupDePouce: 'Commencez par ce qu\'il ne faut surtout pas faire.'
      }
    ],

    final: {
      lettres: ['O', 'P', 'S', 'T'],
      indiceCarteT: 'C\'est le premier réflexe avant de cliquer.',
      mot: 'STOP',
      papier: 'L\'équipe dit le mot à l\'oreille du moniteur, puis reçoit son enveloppe : carte des 5 réflexes + diplôme.'
    },
    bonus: 'Lequel de ces 4 pièges est le plus dangereux, selon vous ? Pourquoi ?',
    echanges: [
      'Quel piège ne connaissiez-vous pas ?',
      'Avez-vous déjà reçu un message comme celui du dossier 1 ? Qu\'avez-vous fait ?',
      'À qui pouvez-vous en parler si cela vous arrive ?'
    ],
    phraseImportante: 'Se faire piéger peut arriver à tout le monde. Ce n\'est pas une honte.',
    reflexes: [
      'Je ne clique pas trop vite.',
      'Je vérifie qui m\'écrit.',
      'Je garde mes codes secrets.',
      'Je règle qui voit mes photos et mes informations.',
      'J\'alerte un adulte de confiance.'
    ]
  }
};
