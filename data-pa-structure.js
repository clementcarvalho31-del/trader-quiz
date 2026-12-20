// Structure de marché. La première réponse est la bonne, sauf si « k » indique son index.
const POINTS = ['Point A', 'Point B', 'Point C', 'Point D'];

export default [
  {
    id: 'st01', l: 1,
    q: 'Quelle est la structure de ce marché ?',
    chart: { sym: 'GBP/USD', tf: 'D1', base: 1.25, seed: 3, seq: [20, 45, [35, 4], 60, [50, 4], 78, [67, 4]] },
    a: ['Tendance haussière : sommets et creux de plus en plus hauts', 'Tendance baissière : sommets et creux de plus en plus bas', 'Range entre deux niveaux horizontaux', 'Retournement baissier confirmé'],
    x: 'Chaque creux est plus haut que le précédent (HL) et chaque sommet dépasse le précédent (HH) : c\'est la définition d\'une tendance haussière. Le repli final n\'a cassé aucun creux : la structure reste intacte. En swing, on cherche plutôt des achats sur ces replis.',
  },
  {
    id: 'st02', l: 1,
    q: 'Que montre ce graphique ?',
    chart: { sym: 'EUR/USD', tf: 'H4', seed: 8, seq: [85, 63, [73, 4], 51, [61, 4], 37, [47, 4], 30] },
    a: ['Une tendance baissière : sommets et creux de plus en plus bas', 'Une tendance haussière', 'Un range horizontal', 'Un double creux qui annonce une hausse'],
    x: 'Sommets plus bas (LH) et creux plus bas (LL) : les vendeurs contrôlent le marché. Tant qu\'aucun sommet plus bas n\'est cassé à la hausse, on privilégie les ventes sur les rebonds.',
  },
  {
    id: 'st03', l: 1,
    q: 'Comment qualifier ce marché ?',
    chart: {
      sym: 'USD/CHF', tf: 'H4', base: 0.88, seed: 21, noise: 0.6,
      seq: [52, [70, 5], [52, 5], [69.5, 5], [51.5, 5], [70, 5], [55, 3]],
      levels: [{ y: 70.4, t: 'Résistance', k: 'r' }, { y: 51.2, t: 'Support', k: 's' }],
    },
    a: ['Un range : le prix oscille entre un support et une résistance', 'Une tendance haussière', 'Une tendance baissière', 'Une figure épaule-tête-épaule'],
    x: 'Les sommets butent au même niveau et les creux aussi : ni sommets plus hauts, ni creux plus bas. Dans un range, on achète près du support et on vend près de la résistance, ou on attend une cassure franche suivie d\'un retest.',
  },
  {
    id: 'st04', l: 2,
    q: 'Quel point est le dernier creux plus haut (HL), dont la cassure en clôture signale un changement de caractère (CHoCH) baissier ?',
    chart: {
      sym: 'AUD/USD', tf: 'H4', base: 0.64, seed: 5,
      seq: [20, 50, [38, 4], 64, [52, 4], 76, [44, 7]],
      marks: [{ p: 2, t: 'A' }, { p: 3, t: 'B' }, { p: 4, t: 'C' }, { p: 5, t: 'D' }],
    },
    a: POINTS, k: 2, fixed: true,
    x: 'C est le dernier creux plus haut : c\'est de lui qu\'est parti le dernier sommet (D). Tant qu\'il tient, la tendance haussière reste valide. Sa cassure en clôture = **CHoCH**, le premier signe que les vendeurs prennent la main. A est un creux plus ancien : sa cassure ne serait qu\'une confirmation supplémentaire.',
  },
  {
    id: 'st05', l: 2,
    q: 'Le prix clôture sous le niveau en pointillé (le dernier creux). Comment appelle-t-on cette cassure ?',
    chart: {
      sym: 'NZD/USD', tf: 'H4', base: 0.58, seed: 14,
      seq: [82, 60, [70, 4], 50, [61, 4], [40, 6]],
      levels: [{ y: 50, t: 'Dernier creux', k: 'n', p0: 3 }],
    },
    a: ['Un BOS baissier : la tendance baissière se poursuit', 'Un CHoCH haussier', 'Une fausse cassure haussière', 'Un retournement haussier confirmé'],
    x: 'En tendance baissière, casser le dernier creux dans le sens de la tendance est un **BOS** (Break of Structure) : il confirme la continuation. Un CHoCH serait au contraire la cassure du dernier sommet plus bas, contre la tendance.',
  },
  {
    id: 'st06', l: 1,
    q: 'En tendance haussière, que doit faire le prix pour confirmer que la tendance continue ?',
    a: ['Dépasser le sommet précédent (BOS haussier)', 'Casser le dernier creux', 'Rester dans un range', 'Former un doji'],
    x: 'Une tendance haussière avance par sommets plus hauts. Chaque nouveau sommet au-delà du précédent confirme la continuation. Casser le dernier creux plus haut serait au contraire un signal d\'alerte (CHoCH).',
  },
  {
    id: 'st07', l: 1,
    q: 'Une tendance baissière se définit par une suite de sommets et de creux de plus en plus bas.',
    vf: true,
    x: 'Vrai. Lower Highs et Lower Lows : chaque rebond échoue plus bas que le précédent et chaque baisse va plus loin. C\'est la définition de la théorie de Dow, reprise par tout le price action.',
  },
  {
    id: 'st08', l: 2,
    q: 'Quelle est la différence entre un BOS et un CHoCH ?',
    a: ['Le BOS casse la structure dans le sens de la tendance, le CHoCH contre elle', 'Le BOS ne concerne que les petites unités de temps', 'Le CHoCH confirme toujours la tendance en cours', 'Aucune : ce sont deux noms pour la même chose'],
    x: 'BOS = continuation (nouveau sommet en tendance haussière, nouveau creux en tendance baissière). CHoCH = première cassure contre la tendance : en haussier, la perte du dernier creux plus haut. Le CHoCH ne garantit pas un retournement, il signale que le contrôle change peut-être de camp.',
  },
  {
    id: 'st09', l: 2,
    q: 'Pour valider une cassure de structure, beaucoup de traders exigent…',
    a: ['Une clôture de bougie au-delà du niveau, pas seulement une mèche', 'Que la cassure ait lieu un lundi', 'Un volume nul pendant la cassure', 'Un RSI au-dessus de 70'],
    x: 'Une mèche qui dépasse un niveau puis se retire est souvent une prise de liquidité (les stops au-delà du niveau ont été déclenchés), pas une vraie cassure. La clôture montre où le marché a accepté le prix.',
  },
  {
    id: 'st10', l: 2,
    q: 'En journalier la tendance est haussière, mais en H1 le prix fait des sommets et creux plus bas. Comment le lire en swing trading ?',
    a: ['Probablement une correction dans la tendance de fond : on attend un signal de reprise en H1 sur une zone du journalier', 'Le journalier est forcément faux : il faut vendre', 'Il faut ignorer le journalier et ne suivre que H1', 'Les deux unités se contredisent : cette paire ne se trade jamais'],
    x: 'Une tendance de fond progresse par impulsions et corrections. La baisse en H1 est souvent la correction du journalier. L\'approche top-down : biais donné par le journalier, puis entrée quand H1 recasse à la hausse (CHoCH haussier) sur une zone du journalier.',
  },
  {
    id: 'st11', l: 3,
    q: 'Selon la définition classique des fractales (Bill Williams), qu\'est-ce qu\'un swing high ?',
    a: ['Un plus haut entouré de deux bougies aux plus hauts inférieurs de chaque côté', 'Le plus haut de la journée', 'Toute bougie haussière', 'Un plus haut touché trois fois'],
    x: 'La fractale haussière compte cinq bougies : celle du milieu a le plus haut le plus élevé. Ce type de règle objective aide à marquer les sommets et creux de la même façon à chaque fois, sans biais.',
  },
  {
    id: 'st12', l: 2,
    q: 'La jambe qui mène au point A est une impulsion, celle qui mène au point B une correction. Qu\'est-ce qui les distingue ?',
    chart: {
      sym: 'EUR/JPY', tf: 'H4', base: 160, step: 0.1, dp: 2, seed: 9,
      seq: [25, [68, 5, 0.15], [55, 10, 1.1], [85, 5, 0.15], [74, 6, 1]],
      marks: [{ p: 1, t: 'A' }, { p: 2, t: 'B' }],
    },
    a: ['L\'impulsion avance vite avec de grandes bougies dans un sens ; la correction est lente, avec des bougies qui se chevauchent', 'La correction parcourt toujours plus de distance que l\'impulsion', 'L\'impulsion commence toujours par un gap', 'Rien ne les distingue sur un graphique'],
    x: 'Le marché avance par impulsions (mouvements rapides, corps longs, peu de mèches contraires) et respire par corrections (bougies petites et mélangées). Repérer cette alternance permet d\'acheter les corrections dans le sens des impulsions.',
  },
  {
    id: 'st13', l: 3,
    q: 'Quel sommet le prix doit-il dépasser en clôture pour signaler un CHoCH haussier ?',
    chart: {
      sym: 'GBP/JPY', tf: 'H4', base: 190, step: 0.1, dp: 2, seed: 31,
      seq: [82, 58, [70, 5], 46, [61, 5]],
      marks: [{ p: 1, t: 'A' }, { p: 2, t: 'B' }, { p: 3, t: 'C' }, { p: 4, t: 'D' }],
    },
    a: POINTS, k: 1, fixed: true,
    x: 'B est le dernier sommet plus bas (LH) : c\'est de là qu\'est parti le dernier creux (C). Tant que le prix reste sous B, la tendance baissière est intacte et le rebond actuel (D) n\'est qu\'une correction. Une clôture au-dessus de B serait le CHoCH haussier.',
  },
  {
    id: 'st14', l: 1,
    q: 'Dans un range bien défini, quelle approche est la plus logique ?',
    a: ['Acheter près du support et vendre près de la résistance, avec des stops hors du range', 'Acheter au milieu du range', 'Placer ses stops au milieu du range', 'Toujours jouer la cassure dès la première mèche'],
    x: 'Le milieu du range n\'offre aucun avantage : le risque et le gain potentiel s\'y équilibrent mal. Les bornes offrent un stop court (juste au-delà) et un objectif clair (l\'autre borne).',
  },
  {
    id: 'st15', l: 3,
    q: 'Pourquoi la structure de l\'unité de temps supérieure prime-t-elle sur celle de l\'unité inférieure ?',
    a: ['Elle reflète des mouvements plus larges, suivis par plus d\'intervenants : ses niveaux encadrent ceux des petites unités', 'Parce qu\'elle est plus récente', 'Parce que les courtiers la mettent en avant', 'Elle ne prime pas : la plus petite unité décide toujours'],
    x: 'Une tendance en H1 peut n\'être qu\'une vaguelette dans une correction du journalier. Les niveaux hebdomadaires et journaliers rassemblent plus d\'ordres. En swing, l\'unité supérieure donne le biais, l\'inférieure le timing.',
  },
  {
    id: 'st16', l: 2,
    q: 'Un seul sommet plus haut suffit pour parler de tendance haussière établie.',
    vf: false,
    x: 'Faux. Il faut une séquence : un sommet plus haut, puis un creux plus haut qui tient, puis idéalement un nouveau sommet. Un seul plus haut peut n\'être qu\'une excursion au-dessus d\'un range, voire une prise de liquidité.',
  },
];
