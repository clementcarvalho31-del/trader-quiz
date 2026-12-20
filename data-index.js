// Banque de questions. Dans chaque fichier, la PREMIÈRE réponse de « a » est la bonne
// (l'ordre est mélangé à l'affichage, sauf « fixed: true »). « vf » = question vrai / faux.
// Champs : id, l (niveau 1-3), q (question), a (réponses), x (explication), chart (graphique optionnel).
import { CATEGORIES } from './data-categories.js';
import banques from './data-macro-banques.js';
import indicateurs from './data-macro-indicateurs.js';
import taux from './data-macro-taux.js';
import devises from './data-macro-devises.js';
import intermarche from './data-macro-intermarche.js';
import annonces from './data-macro-annonces.js';
import structure from './data-pa-structure.js';
import zones from './data-pa-zones.js';
import bougies from './data-pa-bougies.js';
import liquidite from './data-pa-liquidite.js';
import entrees from './data-pa-entrees.js';
import risque from './data-pa-risque.js';

const BANKS = {
  'banques-centrales': banques,
  indicateurs,
  taux,
  devises,
  intermarche,
  annonces,
  structure,
  zones,
  bougies,
  liquidite,
  entrees,
  risque,
};

export const QUESTIONS = Object.entries(BANKS).flatMap(([c, list]) => list.map((q) => ({ ...q, c })));
export const byId = new Map(QUESTIONS.map((q) => [q.id, q]));

export const countByCat = Object.fromEntries(CATEGORIES.map((c) => [c.id, QUESTIONS.filter((q) => q.c === c.id).length]));

export function poolFor({ cats, level = 0, charts = false } = {}) {
  const set = cats && cats.length ? new Set(cats) : null;
  return QUESTIONS.filter((q) => (!set || set.has(q.c)) && (!level || q.l === level) && (!charts || q.chart));
}
