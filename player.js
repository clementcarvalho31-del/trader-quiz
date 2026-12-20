// Tout ce qui dépend du niveau du joueur : séries adaptées, chrono, aides, test de niveau.
import { getState } from './store.js';
import { QUESTIONS, poolFor, byId } from './data-index.js';
import { CATEGORIES, catById } from './data-categories.js';
import { PLAYER_LEVELS, pickAdaptive, aggregate, buildPlacementTest, suggestLevel } from './quiz.js';
import { startQuiz } from './session.js';
import { focusCats } from './me.js';

export const profile = () => getState().profile;
export const playerLevel = () => profile()?.level || null;
export const levelName = (lvl) => PLAYER_LEVELS[lvl]?.name || '—';

export function levelForTheme(theme) {
  const p = profile();
  return p ? p.levels?.[theme] || p.level : null;
}

export const levelOfQuestion = (q) => levelForTheme(catById[q.c].theme) || 'intermediaire';

/** Réussite (0 à 1) par catégorie, sur toutes les réponses données. */
export function catAccuracy() {
  const agg = aggregate(getState().answers, QUESTIONS, (q) => q.c);
  return Object.fromEntries(Object.entries(agg).map(([c, s]) => [c, s.n ? s.ok / s.n : null]));
}

export const examSeconds = () => PLAYER_LEVELS[playerLevel()]?.examSec ?? 75;

export function showTerms() {
  const s = getState().settings.showTerms;
  return s ?? playerLevel() === 'debutant';
}

export function adaptiveQuestions({ cats, charts = false, count = 15 }) {
  const pool = poolFor({ cats, charts });
  const n = count === 0 ? pool.length : Math.min(count, pool.length);
  return pickAdaptive(pool, { count: n, answers: getState().answers, levelOf: levelOfQuestion, catAcc: catAccuracy() });
}

export function startAdaptive({ cats = focusCats(), charts = false, count = 15, mode = 'train', title } = {}) {
  const questions = adaptiveQuestions({ cats, charts, count });
  if (!questions.length) return false;
  startQuiz({ title: title || `Série adaptée · ${levelName(playerLevel())}`, mode, type: mode === 'exam' ? 'examen' : 'adaptee', questions, perQuestionSec: examSeconds() });
  return true;
}

export function startPlacementTest() {
  const questions = buildPlacementTest(QUESTIONS, CATEGORIES, { answers: getState().answers });
  startQuiz({ title: 'Test de niveau', mode: 'test', type: 'test', questions });
}

/** Réussite par difficulté sur les dernières réponses enregistrées, et niveau suggéré. */
export function recentPerformance(limit = 80) {
  const byLevel = { 1: { n: 0, ok: 0 }, 2: { n: 0, ok: 0 }, 3: { n: 0, ok: 0 } };
  let count = 0;
  for (const s of getState().sessions) {
    for (const it of s.items || []) {
      const q = byId.get(it.id);
      if (!q || count >= limit) continue;
      byLevel[q.l].n += 1;
      if (it.ok) byLevel[q.l].ok += 1;
      count += 1;
    }
    if (count >= limit) break;
  }
  const current = playerLevel();
  return { byLevel, n: count, suggestion: current ? suggestLevel(current, byLevel) : null };
}
