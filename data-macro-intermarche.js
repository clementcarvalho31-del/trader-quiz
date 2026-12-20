// Intermarché & sentiment. La première réponse de « a » est la bonne.
export default [
  {
    id: 'im01', l: 1,
    q: 'Dans un environnement « risk-off », quels actifs montent typiquement ?',
    a: ['Le yen, le franc suisse, l\'or et les obligations d\'État américaines', 'Les actions et le dollar australien', 'Le pétrole et le cuivre', 'Les devises émergentes'],
    x: 'Risk-off = les investisseurs fuient le risque. Ils vendent actions, devises cycliques (AUD, NZD) et émergentes, et se replient vers les valeurs refuges. Les rendements des Treasuries baissent car leur prix monte.',
  },
  {
    id: 'im02', l: 1,
    q: 'Que mesure le VIX ?',
    a: ['La volatilité implicite à 30 jours des options sur le S&P 500', 'Le volume échangé sur le Nasdaq', 'L\'inflation anticipée', 'La volatilité passée du dollar'],
    x: 'Calculé par le Cboe à partir des prix des options, il est surnommé « l\'indice de la peur ». Un VIX qui bondit accompagne en général une baisse des actions et un risk-off sur les devises.',
  },
  {
    id: 'im03', l: 2,
    q: 'À quel moment le rapport COT de la CFTC est-il publié, et quelles positions contient-il ?',
    a: ['Le vendredi, avec les positions arrêtées au mardi précédent', 'Le lundi, avec les positions du jour', 'Chaque jour, en temps réel', 'Une fois par mois, avec les positions du mois'],
    x: 'Le Commitments of Traders sort le vendredi à 15 h 30 (New York) avec les données du mardi : il a donc trois jours de retard. Il sert à repérer les positionnements extrêmes des spéculateurs, pas à timer une entrée.',
  },
  {
    id: 'im04', l: 2,
    q: 'Les spéculateurs (non-commerciaux) détiennent une position acheteuse record sur une devise. Comment l\'interpréter ?',
    a: ['Le marché est encombré : un retournement peut être violent si les nouvelles déçoivent', 'Signal d\'achat certain', 'Aucune information utile', 'La devise va forcément baisser dès la semaine suivante'],
    x: 'Quand presque tout le monde est déjà acheteur, il reste peu d\'acheteurs pour pousser plus haut, et beaucoup de vendeurs potentiels. Un extrême est un signal de prudence, pas un timing : une tendance peut rester « encombrée » longtemps.',
  },
  {
    id: 'im05', l: 2,
    q: 'Le cuivre est surnommé « Dr Copper » parce que…',
    a: ['Sa demande industrielle en fait un indicateur de la santé de l\'économie mondiale', 'Il sert à fabriquer des instruments médicaux', 'Il ne réagit jamais aux crises', 'Son prix est fixé par les banques centrales'],
    x: 'Le cuivre est partout (construction, électricité, industrie). Son prix suit le cycle mondial, en particulier chinois. Sa tendance aide à juger le climat pour l\'AUD, le CLP ou les actions cycliques.',
  },
  {
    id: 'im06', l: 2,
    q: 'Quelle relation lie classiquement l\'or au dollar américain ?',
    a: ['Une relation plutôt inverse : un dollar fort pèse souvent sur l\'or', 'Ils montent toujours ensemble', 'Aucune relation', 'L\'or est fixé en euros, le dollar ne compte pas'],
    x: 'L\'or est coté en dollars : quand le dollar monte, l\'or coûte plus cher pour les acheteurs étrangers. La relation n\'est pas fixe : en crise aiguë, les deux peuvent monter ensemble comme valeurs refuges.',
  },
  {
    id: 'im07', l: 1,
    q: 'AUD/JPY monte fortement en même temps que les indices boursiers. Quel climat cela reflète-t-il ?',
    a: ['Un appétit pour le risque (risk-on)', 'Une aversion au risque (risk-off)', 'Une crise au Japon', 'Une baisse des matières premières'],
    x: 'AUD (devise cyclique et de carry) contre JPY (refuge et devise de financement) : c\'est l\'une des paires les plus sensibles au sentiment. Elle monte en risk-on et chute en risk-off.',
  },
  {
    id: 'im08', l: 3,
    q: 'Un pétrole durablement plus cher pénalise en général la devise…',
    a: ['D\'un grand importateur d\'énergie, comme le Japon ou la zone euro', 'D\'un grand exportateur, comme le Canada ou la Norvège', 'Des États-Unis, dans tous les cas', 'D\'aucun pays : le pétrole n\'affecte pas le change'],
    x: 'Pour un importateur, la facture énergétique dégrade la balance commerciale et les termes de l\'échange. C\'est l\'une des raisons de la faiblesse de l\'euro et du yen en 2022, lors de la flambée de l\'énergie.',
  },
  {
    id: 'im09', l: 2,
    q: 'Une large majorité des clients particuliers d\'un courtier sont acheteurs d\'une paire. Comment beaucoup de traders utilisent-ils cette information ?',
    a: ['Comme un indicateur à contre-courant', 'Comme un signal d\'achat', 'Ils l\'ignorent, elle ne change jamais', 'Pour calculer le swap'],
    x: 'Les particuliers ont tendance à acheter les baisses et vendre les hausses, contre la tendance. Un positionnement très déséquilibré signale souvent que le mouvement en cours peut continuer contre eux.',
  },
  {
    id: 'im10', l: 2,
    q: 'Les actions chutent et le VIX passe de 14 à 35 en quelques jours. Quelle paire a le plus de chances de baisser ?',
    a: ['NZD/JPY', 'USD/MXN', 'EUR/AUD', 'USD/ZAR'],
    x: 'NZD/JPY oppose une devise de risque à une devise refuge : c\'est le profil type de la paire qui plonge en risk-off. USD/MXN et USD/ZAR montent au contraire (les devises émergentes souffrent), tout comme EUR/AUD (l\'AUD, devise cyclique, recule plus que l\'euro).',
  },
  {
    id: 'im11', l: 1,
    q: 'Le VIX bondit souvent quand les actions américaines baissent.',
    vf: true,
    x: 'Vrai. La demande de protection (options de vente) augmente quand le marché chute, ce qui fait grimper la volatilité implicite. Un VIX bas et stable accompagne au contraire les marchés calmes et haussiers.',
  },
  {
    id: 'im12', l: 3,
    q: 'Selon l\'analyse intermarché classique (John Murphy), dans un ralentissement économique où l\'inflation recule, quel actif est en général le premier à se reprendre ?',
    a: ['Les obligations', 'Les matières premières', 'Les actions cycliques', 'Le pétrole'],
    x: 'Dans le cycle décrit par Murphy, les obligations montent d\'abord (anticipation de baisses de taux), puis les actions, puis les matières premières quand la reprise s\'installe. À l\'inverse, en fin de cycle, les obligations sont les premières à se retourner.',
  },
  {
    id: 'im13', l: 2,
    q: 'En 2022, actions et obligations ont fortement baissé en même temps. Pourquoi l\'effet de diversification a-t-il disparu ?',
    a: ['L\'inflation élevée a forcé des hausses de taux rapides, mauvaises pour les deux classes d\'actifs', 'Les banques centrales achetaient des actions', 'Les marchés étaient fermés une partie de l\'année', 'La volatilité était nulle'],
    x: 'Quand le choc dominant est l\'inflation, la hausse des taux fait baisser à la fois le prix des obligations et la valorisation des actions. La corrélation négative actions / obligations n\'existe surtout que lorsque l\'inflation est maîtrisée.',
  },
  {
    id: 'im14', l: 2,
    q: 'Pourquoi la Chine compte-t-elle pour l\'AUD et le NZD ?',
    a: ['C\'est le premier client de leurs exportations de matières premières et de produits agricoles', 'Leurs devises sont arrimées au yuan', 'La banque centrale chinoise fixe leurs taux', 'Ils partagent la même monnaie'],
    x: 'Une demande chinoise forte (immobilier, infrastructures, consommation) soutient minerai de fer, charbon, produits laitiers… et donc les devises australienne et néo-zélandaise. Les chiffres chinois (PMI, crédit) les font bouger.',
  },
  {
    id: 'im15', l: 3,
    q: 'Le yuan (CNY) évolue autour d\'un cours pivot fixé chaque jour par la banque centrale chinoise. Dans quelle bande peut-il varier autour de ce cours ?',
    a: ['± 2 %', '± 0,5 %', '± 10 %', 'Aucune limite'],
    x: 'La PBoC publie un « fixing » chaque matin ; le yuan onshore peut s\'en écarter de 2 % au plus. Un fixing plus faible ou plus fort que prévu est lu comme un message de Pékin sur sa devise.',
  },
];
