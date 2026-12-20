// Annonces & réaction du marché. La première réponse de « a » est la bonne.
export default [
  {
    id: 'an01', l: 1,
    q: 'Un chiffre d\'inflation sort à 3,2 %, en baisse par rapport au mois précédent, mais le consensus attendait 3,0 %. Réaction probable de la devise ?',
    a: ['Plutôt à la hausse : le chiffre est plus élevé que prévu', 'Forcément à la baisse, puisque l\'inflation recule', 'Aucune réaction', 'Baisse, car 3,2 % reste au-dessus de 2 %'],
    x: 'Le marché réagit à la **surprise** par rapport au consensus, pas au niveau absolu ni à la tendance. 3,2 % contre 3,0 % attendus = plus d\'inflation que prévu = taux plus hauts anticipés = devise soutenue.',
  },
  {
    id: 'an02', l: 1,
    q: 'Que signifie « c\'est déjà dans les prix » (priced in) ?',
    a: ['L\'information est déjà intégrée dans les cours, elle ne devrait plus faire bouger le marché', 'Les prix vont doubler', 'Le courtier a fixé ses prix', 'L\'inflation est intégrée dans les salaires'],
    x: 'Si une baisse de taux est attendue à 100 %, son annonce ne surprend personne. Ce qui fera bouger le marché, c\'est le message sur la suite (guidance, projections).',
  },
  {
    id: 'an03', l: 2,
    q: '« Buy the rumor, sell the news » décrit quelle situation ?',
    a: ['Le marché monte en anticipation d\'un événement, puis baisse quand il se produit', 'Il faut toujours acheter sur une rumeur', 'Les nouvelles officielles sont toujours fausses', 'Le marché ne réagit qu\'aux rumeurs'],
    x: 'Les positions sont prises avant l\'événement ; quand il arrive, les gagnants encaissent leurs gains. Résultat : une « bonne » nouvelle peut faire baisser le prix. Il faut toujours se demander ce qui est déjà anticipé.',
  },
  {
    id: 'an04', l: 2,
    q: 'Le communiqué de la Fed sort à 14 h, heure de New York. Quelle heure est-il à Paris la plupart de l\'année ?',
    a: ['20 h', '14 h', '16 h', '22 h'],
    x: 'Paris a 6 heures d\'avance sur New York : 14 h → 20 h, puis conférence de presse du président de la Fed à 20 h 30. Pendant les quelques semaines où un seul des deux pays a changé d\'heure (mars, fin octobre), l\'écart n\'est que de 5 heures.',
  },
  {
    id: 'an05', l: 2,
    q: 'À quelle heure (heure de Paris) la BCE publie-t-elle sa décision de taux ?',
    a: ['14 h 15, suivie de la conférence de presse à 14 h 45', '8 h 00', '20 h 00', '12 h 00'],
    x: 'La décision tombe à 14 h 15 et la présidente de la BCE commente à 14 h 45. La conférence de presse et les réponses aux questions font souvent plus bouger l\'euro que la décision elle-même.',
  },
  {
    id: 'an06', l: 2,
    q: 'Pourquoi le spread s\'élargit-il souvent au moment d\'une annonce majeure ?',
    a: ['Les fournisseurs de liquidité retirent leurs prix face à l\'incertitude', 'Les courtiers ferment le marché', 'Parce que le volume est nul toute la journée', 'C\'est une règle fixée par les banques centrales'],
    x: 'Juste avant et après le chiffre, la liquidité se raréfie : le spread s\'élargit, les ordres peuvent glisser et un stop serré peut être touché sur un simple pic. D\'où la prudence (voire l\'interdiction dans certaines prop firms) autour des annonces à fort impact.',
  },
  {
    id: 'an07', l: 2,
    q: 'Tu es en swing avec un bon gain latent, et le NFP sort dans une heure. Quelle approche est la plus raisonnable ?',
    a: ['Décider avant l\'annonce : sécuriser une partie ou protéger le stop, selon son plan', 'Doubler la position pour profiter de la volatilité', 'Retirer son stop pour éviter d\'être sorti par le pic', 'Ne rien regarder et espérer'],
    x: 'L\'annonce peut faire varier le prix de plusieurs dizaines de pips en quelques secondes. Le plan doit dire à l\'avance ce que l\'on fait d\'une position ouverte avant un événement à fort impact. Retirer son stop est la pire option.',
  },
  {
    id: 'an08', l: 3,
    q: 'Le NFP est fort (+300 000), mais le taux de chômage monte et les salaires ralentissent. Que fait souvent le marché ?',
    a: ['Il hésite, puis tranche selon la composante jugée la plus importante pour la Fed', 'Il ne retient que le chiffre principal', 'Il ignore totalement le rapport', 'Il réagit toujours dans le sens du taux de chômage'],
    x: 'Un rapport « mixte » donne souvent une première réaction sur le chiffre principal, puis un retournement quand les détails sont digérés. Selon la période, le marché privilégie les salaires (inflation) ou le chômage (risque de récession).',
  },
  {
    id: 'an09', l: 1,
    q: 'Dans un calendrier économique, que signifie la colonne « Consensus » (ou « Prévision ») ?',
    a: ['La prévision médiane des économistes pour ce chiffre', 'Le chiffre du mois précédent', 'Le chiffre publié', 'La prévision de la banque centrale'],
    x: 'C\'est la référence à laquelle le chiffre réel sera comparé. Les colonnes classiques : Précédent (dernier chiffre, parfois révisé), Consensus, et Actuel (publié à l\'heure dite).',
  },
  {
    id: 'an10', l: 3,
    q: 'Qu\'est-ce qu\'un indice de surprise économique (type Citi) ?',
    a: ['Une mesure de l\'écart cumulé des statistiques récentes par rapport au consensus', 'Le nombre d\'annonces de la semaine', 'Le niveau de l\'inflation surprise', 'Un indice de volatilité'],
    x: 'Positif : les chiffres battent régulièrement les attentes. Négatif : ils déçoivent. Il mesure les attentes plus que l\'économie : après une série de bonnes surprises, les économistes relèvent leurs prévisions et l\'indice revient vers zéro.',
  },
  {
    id: 'an11', l: 2,
    q: 'À quelle heure (heure de Londres) la Banque d\'Angleterre annonce-t-elle sa décision de taux ?',
    a: ['12 h', '9 h', '14 h 15', '19 h'],
    x: 'La BoE publie à midi heure de Londres (13 h à Paris), avec la répartition des votes du MPC. Lors des réunions avec Rapport de politique monétaire, le gouverneur tient une conférence de presse ensuite.',
  },
  {
    id: 'an12', l: 1,
    q: 'Un chiffre meilleur que prévu fait toujours monter la devise du pays.',
    vf: false,
    x: 'Faux. C\'est la tendance générale, mais le contexte compte : révisions des mois précédents, détail du chiffre, ce qui était déjà anticipé, ou une autre information plus importante le même jour. Le marché peut aussi « vendre la nouvelle ».',
  },
  {
    id: 'an13', l: 2,
    q: 'Pourquoi le chiffre de l\'inflation de la région de Tokyo est-il suivi de près ?',
    a: ['Il sort environ trois semaines avant le chiffre national et en donne un bon aperçu', 'Tokyo fixe le taux de la BoJ', 'C\'est le seul chiffre d\'inflation japonais', 'Il sert à calculer le DXY'],
    x: 'Le CPI de Tokyo est publié en fin de mois pour le mois en cours. Il sert d\'indicateur avancé de l\'inflation nationale, qui pèse sur les décisions de la BoJ et donc sur le yen.',
  },
  {
    id: 'an14', l: 3,
    q: 'Le compte rendu (« minutes ») d\'une réunion du FOMC est publié…',
    a: ['Trois semaines après la réunion', 'Le jour même', 'Six mois plus tard', 'Jamais'],
    x: 'Les minutes détaillent les débats : nombre de participants favorables à telle option, risques évoqués. Elles peuvent faire bouger le dollar si le ton diffère de la conférence de presse. Les transcriptions complètes sont publiées cinq ans plus tard.',
  },
  {
    id: 'an15', l: 2,
    q: 'Les premiers indices PMI « flash » du mois sont intéressants parce que…',
    a: ['Ils sont publiés avant la fin du mois et donnent une première lecture de l\'activité', 'Ils sont plus précis que le PIB', 'Ils sont publiés par les banques centrales', 'Ils ne sont jamais révisés'],
    x: 'Les PMI flash (S&P Global, HCOB pour la zone euro) sortent vers le troisième ou quatrième jeudi du mois. Ce sont parmi les premières données disponibles pour un mois : le marché y réagit fortement, surtout en zone euro.',
  },
  {
    id: 'an16', l: 1,
    q: 'Pourquoi beaucoup de prop firms encadrent-elles le trading autour des annonces à fort impact ?',
    a: ['Volatilité extrême, spreads élargis et glissements rendent les exécutions difficiles à reproduire en réel', 'Parce que les annonces sont interdites par la loi', 'Parce que les marchés sont fermés pendant les annonces', 'Pour favoriser les traders débutants'],
    x: 'Gains et pertes y tiennent souvent plus de la loterie que de la méthode, et les prix d\'exécution d\'un compte simulé ne reflètent pas toujours le marché réel. Vérifie toujours les règles « news » de ton compte avant de garder une position.',
  },
];
