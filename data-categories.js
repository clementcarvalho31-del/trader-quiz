export const THEMES = [
  {
    id: 'macro',
    name: 'Macro',
    icon: '🌍',
    desc: 'Banques centrales, inflation, emploi, taux, devises, intermarché et annonces.',
  },
  {
    id: 'pa',
    name: 'Swing trading · Price action',
    icon: '📈',
    desc: 'Structure, zones, chandeliers, liquidité, entrées multi-timeframe et gestion du risque.',
  },
];

export const CATEGORIES = [
  { id: 'banques-centrales', short: 'Banques', theme: 'macro', name: 'Banques centrales', desc: 'Mandats, réunions, ton hawkish ou dovish, QE et QT.' },
  { id: 'indicateurs', short: 'Indicateurs', theme: 'macro', name: 'Inflation, emploi & croissance', desc: 'CPI, PCE, NFP, PIB, PMI et ce qu\'ils disent.' },
  { id: 'taux', short: 'Taux', theme: 'macro', name: 'Taux & obligations', desc: 'Rendements, courbe des taux, taux réels, anticipations.' },
  { id: 'devises', short: 'Devises', theme: 'macro', name: 'Devises & flux', desc: 'Écarts de taux, carry trade, valeurs refuges, DXY.' },
  { id: 'intermarche', short: 'Intermarché', theme: 'macro', name: 'Intermarché & sentiment', desc: 'Risk-on / risk-off, or, pétrole, VIX, COT.' },
  { id: 'annonces', short: 'Annonces', theme: 'macro', name: 'Annonces & réaction', desc: 'Consensus, surprise, horaires et risque d\'événement.' },
  { id: 'structure', short: 'Structure', theme: 'pa', name: 'Structure de marché', desc: 'Sommets et creux, BOS, CHoCH, tendance ou range.' },
  { id: 'zones', short: 'Zones', theme: 'pa', name: 'Supports, résistances & zones', desc: 'Niveaux clés, offre et demande, cassure et retest.' },
  { id: 'bougies', short: 'Chandeliers', theme: 'pa', name: 'Chandeliers & figures', desc: 'Pin bar, englobante, inside bar, épaule-tête-épaule.' },
  { id: 'liquidite', short: 'Liquidité', theme: 'pa', name: 'Liquidité & concepts institutionnels', desc: 'Chasse aux stops, FVG, order blocks, premium et discount.' },
  { id: 'entrees', short: 'Entrées', theme: 'pa', name: 'Multi-timeframe & entrées', desc: 'Analyse top-down, Fibonacci, confluences, types d\'entrée.' },
  { id: 'risque', short: 'Risque', theme: 'pa', name: 'Risque, gestion & psychologie', desc: 'Taille de position, R multiple, espérance, discipline.' },
];

export const LEVELS = { 1: 'Débutant', 2: 'Intermédiaire', 3: 'Avancé' };

export const catById = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
export const themeById = Object.fromEntries(THEMES.map((t) => [t.id, t]));
