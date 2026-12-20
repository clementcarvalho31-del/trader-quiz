// Fusion de deux progressions (même compte, deux onglets ou deux appareils) : rien n'est perdu.
// Utilisé par le serveur à chaque enregistrement et par les tests ; aucun accès au navigateur ici.

export const blankProgress = () => ({
  v: 1,
  answers: {},
  sessions: [],
  activity: {},
  daily: null,
  profile: null,
  settings: { count: 15, level: 0, mode: 'train', prefer: 'smart', showTerms: null },
});

const isObj = (x) => x != null && typeof x === 'object' && !Array.isArray(x);

/** Remet une progression reçue dans la forme attendue (champs manquants, types faux). */
export function normalizeProgress(data) {
  const b = blankProgress();
  if (!isObj(data)) return b;
  return {
    ...b,
    answers: isObj(data.answers) ? data.answers : {},
    sessions: Array.isArray(data.sessions) ? data.sessions.filter(isObj) : [],
    activity: isObj(data.activity) ? data.activity : {},
    daily: isObj(data.daily) ? data.daily : null,
    profile: isObj(data.profile) ? data.profile : null,
    settings: { ...b.settings, ...(isObj(data.settings) ? data.settings : {}) },
  };
}

const sessionKey = (s) => String(s.id ?? s.date);

/** Fusionne `incoming` dans `base` : la réponse la plus avancée gagne, les sessions s'additionnent. */
export function mergeProgress(baseRaw, incomingRaw) {
  const base = normalizeProgress(baseRaw);
  const inc = normalizeProgress(incomingRaw);

  const answers = { ...base.answers };
  for (const [id, a] of Object.entries(inc.answers)) {
    const b = answers[id];
    if (!isObj(a)) continue;
    if (!b || (a.n || 0) > (b.n || 0) || ((a.n || 0) === (b.n || 0) && (a.last || 0) >= (b.last || 0))) answers[id] = a;
  }

  const byKey = new Map(base.sessions.map((s) => [sessionKey(s), s]));
  for (const s of inc.sessions) byKey.set(sessionKey(s), s);
  const sessions = [...byKey.values()].sort((x, y) => (y.date || Number(y.id) || 0) - (x.date || Number(x.id) || 0)).slice(0, 300);

  const activity = { ...base.activity };
  for (const [d, n] of Object.entries(inc.activity)) activity[d] = Math.max(activity[d] || 0, Number(n) || 0);

  const later = (x, y, key) => (!x ? y : !y ? x : (y[key] || 0) >= (x[key] || 0) ? y : x);

  return {
    ...base,
    answers,
    sessions,
    activity,
    daily: later(base.daily, inc.daily, 'date'),
    profile: later(base.profile, inc.profile, 'at'),
    settings: inc.settings,
  };
}

/** Résumé court d'une progression (affiché avant d'importer celle d'un navigateur). */
export function progressSummary(p) {
  const n = normalizeProgress(p);
  const answers = Object.values(n.answers).reduce((s, a) => s + (a?.n || 0), 0);
  return { answers, sessions: n.sessions.length, hasProfile: !!n.profile };
}
