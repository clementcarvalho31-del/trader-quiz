// Logique pure du quiz (sans DOM) : tirage des questions, mélange des réponses, révision espacée,
// niveau du joueur, séries adaptées et notes.

export const DAY = 86400000;
// Révision espacée (boîtes de Leitner) : une question ratée va en boîte 1 (à revoir tout de suite).
// Chaque bonne réponse la fait monter d'une boîte ; après la boîte 5 elle est considérée maîtrisée.
export const BOX_DAYS = { 2: 1, 3: 3, 4: 7, 5: 16 };

export function shuffle(list, rand = Math.random) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Nouvel état d'une question après une réponse. */
export function applyAnswer(prev, ok, now = Date.now()) {
  const a = { n: 0, ok: 0, box: 0, due: 0, last: 0, lastOk: false, ...prev };
  a.n += 1;
  if (ok) a.ok += 1;
  a.last = now;
  a.lastOk = ok;
  if (!ok) {
    a.box = 1;
    a.due = now;
    a.mastered = false;
  } else if (a.box > 0) {
    a.box += 1;
    if (a.box > 5) {
      a.box = 0;
      a.due = 0;
      a.mastered = true;
    } else {
      a.due = now + BOX_DAYS[a.box] * DAY;
    }
  }
  return a;
}

export function isDue(entry, now = Date.now()) {
  return !!entry && entry.box > 0 && entry.due <= now;
}

/**
 * Choix et réponses dans un ordre aléatoire ; « answer » est l'index de la bonne réponse affichée
 * et « order » l'ordre d'origine des réponses (pour revoir la session plus tard).
 * « k » désigne la bonne réponse quand ce n'est pas la première (choix « Point A… D » dans l'ordre).
 */
export function prepare(q, rand = Math.random) {
  if (q.vf != null) return { ...q, choices: ['Vrai', 'Faux'], answer: q.vf ? 0 : 1, order: null };
  const order = q.fixed ? q.a.map((_, i) => i) : shuffle(q.a.map((_, i) => i), rand);
  return { ...q, choices: order.map((i) => q.a[i]), answer: order.indexOf(q.k ?? 0), order };
}

/** Choix tels qu'ils étaient affichés pendant une session enregistrée (ordre « o »). */
export function restore(q, o) {
  if (q.vf != null) return { choices: ['Vrai', 'Faux'], answer: q.vf ? 0 : 1 };
  const order = Array.isArray(o) && o.length === q.a.length ? o : q.a.map((_, i) => i);
  return { choices: order.map((i) => q.a[i]), answer: order.indexOf(q.k ?? 0) };
}

/**
 * Tire « count » questions dans « pool ».
 * prefer = 'smart' : jamais vues et ratées d'abord, puis les plus anciennes ; 'random' : au hasard.
 */
export function pickQuestions(pool, { count = 15, answers = {}, prefer = 'smart', rand = Math.random } = {}) {
  let ranked;
  if (prefer === 'random') {
    ranked = shuffle(pool, rand);
  } else {
    const now = Date.now();
    const score = (q) => {
      const a = answers[q.id];
      let s;
      if (!a) s = 3;
      else if (!a.lastOk) s = 2.5;
      else s = 1 + Math.min((now - a.last) / (30 * DAY), 1);
      return s + rand() * 0.9;
    };
    ranked = pool.map((q) => ({ q, s: score(q) })).sort((x, y) => y.s - x.s).map((x) => x.q);
  }
  return shuffle(ranked.slice(0, count), rand);
}

// ---------------------------------------------------------------------------
// Niveau du joueur

export const PLAYER_LEVELS = {
  debutant: {
    name: 'Débutant',
    mix: { 1: 0.6, 2: 0.35, 3: 0.05 },
    examSec: 90,
    terms: true,
    chartBoost: 1,
    perks: ['Séries centrées sur les bases : 60 % de questions débutant, 35 % intermédiaire', 'Définitions des mots-clés affichées sous chaque correction', 'Chrono d\'examen confortable : 90 s par question'],
  },
  intermediaire: {
    name: 'Intermédiaire',
    mix: { 1: 0.2, 2: 0.55, 3: 0.25 },
    examSec: 75,
    terms: false,
    chartBoost: 1.15,
    perks: ['Séries surtout intermédiaires, avec 25 % de questions avancées', 'Un peu plus de lectures de graphiques', 'Chrono d\'examen standard : 75 s par question'],
  },
  expert: {
    name: 'Expert',
    mix: { 1: 0.05, 2: 0.35, 3: 0.6 },
    examSec: 45,
    terms: false,
    chartBoost: 1.4,
    perks: ['Séries avancées : 60 % de questions expertes', 'Lectures de graphiques en priorité', 'Chrono d\'examen serré : 45 s par question'],
  },
};
export const LEVEL_ORDER = ['debutant', 'intermediaire', 'expert'];

/** Niveau estimé à partir de réponses { l, ok } : réussite pondérée par la difficulté (1, 2 ou 3 points). */
export function levelFromAnswers(list) {
  let total = 0;
  let got = 0;
  const byLevel = { 1: { n: 0, ok: 0 }, 2: { n: 0, ok: 0 }, 3: { n: 0, ok: 0 } };
  for (const r of list) {
    if (!byLevel[r.l]) continue;
    total += r.l;
    byLevel[r.l].n += 1;
    if (r.ok) {
      got += r.l;
      byLevel[r.l].ok += 1;
    }
  }
  const score = total ? Math.round((got / total) * 100) : 0;
  const level = score >= 70 ? 'expert' : score >= 40 ? 'intermediaire' : 'debutant';
  return { score, level, byLevel, n: list.length };
}

/**
 * Suggestion de changement de niveau d'après la réussite récente par difficulté
 * (byLevel = { 1: {n, ok}, 2: {n, ok}, 3: {n, ok} }), ou null si le niveau actuel convient.
 */
export function suggestLevel(current, byLevel) {
  const n = (l) => byLevel[l]?.n || 0;
  const acc = (l) => (n(l) ? byLevel[l].ok / n(l) : 0);
  if (current === 'debutant' && n(2) >= 10 && acc(2) >= 0.65 && (n(1) < 5 || acc(1) >= 0.8)) return 'intermediaire';
  if (current === 'intermediaire') {
    if (n(3) >= 10 && acc(3) >= 0.65 && (n(2) < 5 || acc(2) >= 0.75)) return 'expert';
    if (n(1) + n(2) >= 20 && (byLevel[1].ok + byLevel[2].ok) / (n(1) + n(2)) < 0.45) return 'debutant';
  }
  if (current === 'expert' && n(3) >= 12 && acc(3) < 0.4) return 'intermediaire';
  return null;
}

const TEST_PAIRS = [[1, 2], [1, 3], [2, 3], [1, 2], [1, 3], [2, 3]];
const NEAREST = { 1: [1, 2, 3], 2: [2, 1, 3], 3: [3, 2, 1] };

/**
 * Test de niveau : 2 questions par catégorie, et dans chaque thème autant de questions
 * de chaque difficulté. Les questions jamais vues passent en priorité.
 */
export function buildPlacementTest(questions, categories, { rand = Math.random, answers = {} } = {}) {
  const used = new Set();
  const out = [];
  const pickOne = (cat, l) => {
    const inCat = questions.filter((q) => q.c === cat && !used.has(q.id));
    for (const lv of NEAREST[l]) {
      const cands = shuffle(inCat.filter((q) => q.l === lv), rand).sort((a, b) => (answers[a.id] ? 1 : 0) - (answers[b.id] ? 1 : 0));
      if (cands.length) {
        used.add(cands[0].id);
        return cands[0];
      }
    }
    return null;
  };
  for (const theme of [...new Set(categories.map((c) => c.theme))]) {
    shuffle(categories.filter((c) => c.theme === theme), rand).forEach((c, i) => {
      for (const l of TEST_PAIRS[i % TEST_PAIRS.length]) {
        const q = pickOne(c.id, l);
        if (q) out.push(q);
      }
    });
  }
  return shuffle(out, rand);
}

/**
 * Série adaptée : la difficulté suit le niveau du joueur (par thème), et les catégories faibles,
 * les questions ratées et jamais vues sont favorisées. Tirage pondéré sans remise.
 * levelOf(q) renvoie le niveau du joueur pour le thème de q ; catAcc = réussite (0-1) par catégorie.
 */
export function pickAdaptive(pool, { count = 15, answers = {}, levelOf = () => 'intermediaire', catAcc = {}, rand = Math.random, now = Date.now() } = {}) {
  const groups = {};
  for (const q of pool) {
    const key = `${levelOf(q)}:${q.l}`;
    groups[key] = (groups[key] || 0) + 1;
  }
  return pool
    .map((q) => {
      const lvl = PLAYER_LEVELS[levelOf(q)] ? levelOf(q) : 'intermediaire';
      const cfg = PLAYER_LEVELS[lvl];
      let w = cfg.mix[q.l] / groups[`${levelOf(q)}:${q.l}`];
      const acc = catAcc[q.c];
      w *= acc == null ? 1.2 : 0.6 + (1 - acc) * 1.4;
      const a = answers[q.id];
      if (!a) w *= 1.3;
      else if (!a.lastOk) w *= 1.6;
      else w *= 0.35 + 0.65 * Math.min((now - a.last) / (30 * DAY), 1);
      if (q.chart) w *= cfg.chartBoost;
      return { q, key: Math.pow(rand(), 1 / Math.max(w, 1e-9)) };
    })
    .sort((x, y) => y.key - x.key)
    .slice(0, count)
    .map((x) => x.q);
}

/** Réussite agrégée (n réponses, ok justes, seen questions vues) selon une clé : catégorie, difficulté… */
export function aggregate(answers, questions, keyFn) {
  const out = {};
  for (const q of questions) {
    const a = answers[q.id];
    if (!a) continue;
    const k = keyFn(q);
    if (k == null) continue;
    const s = (out[k] ||= { n: 0, ok: 0, seen: 0 });
    s.n += a.n;
    s.ok += a.ok;
    s.seen += 1;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Bilan et notes

/** Bilan d'une série : total, bonnes réponses et détail par catégorie. */
export function summarize(results) {
  const byCat = {};
  let correct = 0;
  for (const r of results) {
    if (r.ok) correct += 1;
    const c = (byCat[r.c] ||= { n: 0, ok: 0 });
    c.n += 1;
    if (r.ok) c.ok += 1;
  }
  return { total: results.length, correct, pct: results.length ? Math.round((correct / results.length) * 100) : 0, byCat };
}

/** Note sur 20, au demi-point près. */
export function note20(correct, total) {
  return total ? Math.round((correct / total) * 40) / 2 : 0;
}

export function mention(note) {
  if (note >= 18) return { label: 'Excellent', tone: 'a' };
  if (note >= 16) return { label: 'Très bien', tone: 'a' };
  if (note >= 14) return { label: 'Bien', tone: 'b' };
  if (note >= 12) return { label: 'Assez bien', tone: 'b' };
  if (note >= 10) return { label: 'Passable', tone: 'c' };
  return { label: 'Insuffisant', tone: 'd' };
}

export function verdict(pct) {
  if (pct >= 90) return { title: 'Niveau desk pro', text: 'Excellente maîtrise. Passe au niveau supérieur ou vise le sans-faute.' };
  if (pct >= 75) return { title: 'Très solide', text: 'Les bases sont là. Revois les quelques erreurs pour les verrouiller.' };
  if (pct >= 55) return { title: 'En progrès', text: 'Bon début. La révision des erreurs va faire la différence.' };
  return { title: 'À retravailler', text: 'Pas de panique : lis les explications et relance une série ciblée.' };
}
