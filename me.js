// Personnalisation du compte : avatar, objectif, thème préféré, objectif quotidien.
import { CATEGORIES } from './data-categories.js';
import { getUser, getState, dayKey } from './store.js';
import { esc } from './ui.js';

export const COLORS = {
  emerald: { name: 'Émeraude', hex: '#2fe0b4' },
  blue: { name: 'Bleu', hex: '#4f8cff' },
  amber: { name: 'Ambre', hex: '#f5b041' },
  violet: { name: 'Violet', hex: '#a78bfa' },
  rose: { name: 'Rose', hex: '#fb7185' },
  cyan: { name: 'Cyan', hex: '#22d3ee' },
};

/** Objectifs proposés à l'inscription : chacun a son programme de catégories. */
export const GOALS = {
  prop: {
    icon: '🏆',
    name: 'Réussir un challenge de prop firm',
    short: 'Challenge prop firm',
    pitch: 'Pour passer un challenge, la priorité est de ne jamais toucher la perte max : gestion du risque, structure, entrées propres et annonces qui font sauter les stops.',
    cats: ['risque', 'structure', 'entrees', 'annonces', 'zones'],
  },
  rentable: {
    icon: '📈',
    name: 'Devenir rentable en swing trading',
    short: 'Rentable en swing',
    pitch: 'Lire le graphique comme un pro : structure de marché, zones, chandeliers, liquidité et entrées multi-timeframe, sans oublier le risque.',
    cats: ['structure', 'zones', 'bougies', 'liquidite', 'entrees', 'risque'],
  },
  macro: {
    icon: '🌍',
    name: 'Comprendre la macro et les news',
    short: 'Maîtriser la macro',
    pitch: 'Savoir pourquoi une devise monte : banques centrales, inflation et emploi, taux, flux entre marchés et réaction aux annonces.',
    cats: ['banques-centrales', 'indicateurs', 'taux', 'devises', 'intermarche', 'annonces'],
  },
  bases: {
    icon: '🧭',
    name: 'Apprendre les bases du trading',
    short: 'Apprendre les bases',
    pitch: 'Les fondations d\'abord : structure de marché, supports et résistances, chandeliers, risque, et les banques centrales pour comprendre les grands mouvements.',
    cats: ['structure', 'zones', 'bougies', 'risque', 'banques-centrales', 'indicateurs'],
  },
};

export const FOCUS = {
  both: { name: 'Les deux', icon: '⚖️' },
  macro: { name: 'Plutôt macro', icon: '🌍' },
  pa: { name: 'Plutôt price action', icon: '📈' },
};

export const DAILY = [5, 10, 15, 20, 30];

export const prefs = () => getUser()?.prefs || { color: 'emerald', goal: null, focus: 'both', dailyGoal: 10 };
export const goal = () => GOALS[prefs().goal] || null;
export const firstName = () => getUser()?.name || '';

/** Catégories que le joueur préfère travailler (thème choisi à l'inscription). */
export function focusCats() {
  const f = prefs().focus;
  return CATEGORIES.filter((c) => f === 'both' || !f || c.theme === f).map((c) => c.id);
}

export function initials(name) {
  const parts = String(name || '?').trim().split(/\s+/);
  return ((parts[0]?.[0] || '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

export function avatar(u = getUser(), size = '') {
  if (!u) return '';
  const c = COLORS[u.prefs?.color || u.color]?.hex || COLORS.emerald.hex;
  return `<span class="avatar ${size}" style="--av:${c}" aria-hidden="true">${esc(initials(u.name))}</span>`;
}

/** Questions répondues aujourd'hui face à l'objectif du jour. */
export function dailyProgress() {
  const target = prefs().dailyGoal || 10;
  const done = getState().activity[dayKey()] || 0;
  return { done, target, reached: done >= target, left: Math.max(0, target - done) };
}

export function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 5 ? 'Bonsoir' : h < 18 ? 'Salut' : 'Bonsoir';
}
