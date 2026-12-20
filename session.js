// Série en cours et dernier résultat, gardés aussi dans sessionStorage (un rechargement ne perd rien).
import { prepare } from './quiz.js';

const KEY = 'traderquiz.session';
let mem = null;

function read() {
  if (mem) return mem;
  try {
    mem = JSON.parse(globalThis.sessionStorage?.getItem(KEY) || 'null');
  } catch {
    mem = null;
  }
  return mem || (mem = { quiz: null, result: null });
}

export function persist() {
  try {
    globalThis.sessionStorage?.setItem(KEY, JSON.stringify(read()));
  } catch {
    /* stockage indisponible : la série reste en mémoire */
  }
}

export const currentQuiz = () => read().quiz;
/** Identifiant de la dernière session terminée (affichée sur #/resultats). */
export const lastResultId = () => read().result?.id ?? null;

/**
 * Démarre une série : questions déjà tirées, réponses mélangées ici.
 * mode : 'train' (correction immédiate), 'exam' (chrono, correction à la fin), 'test' (test de niveau, sans chrono).
 * type : nature de la série affichée dans l'historique (serie, adaptee, examen, test, revision, erreurs, jour).
 */
export function startQuiz({ title, mode = 'train', type, questions, perQuestionSec = 75, daily = null }) {
  const s = read();
  const now = Date.now();
  s.quiz = {
    id: `${now}`,
    title,
    mode,
    type: type || (mode === 'exam' ? 'examen' : mode === 'test' ? 'test' : 'serie'),
    daily,
    items: questions.map((q) => prepare(q)),
    idx: 0,
    picks: [],
    times: [],
    shownAt: now,
    started: now,
    limitMs: mode === 'exam' ? questions.length * perQuestionSec * 1000 : 0,
  };
  persist();
  location.hash = '#/jouer';
}

export function finishQuiz(sessionId) {
  const s = read();
  s.result = { id: sessionId };
  s.quiz = null;
  persist();
}

export function dropQuiz() {
  read().quiz = null;
  persist();
}

/** À la déconnexion : la série en cours et le dernier résultat appartiennent au compte qui s'en va. */
export function clearSessionStore() {
  mem = { quiz: null, result: null };
  try {
    globalThis.sessionStorage?.removeItem(KEY);
  } catch {
    /* rien */
  }
}
