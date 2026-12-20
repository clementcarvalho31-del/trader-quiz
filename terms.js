// Retrouve les termes du glossaire cités dans une question (aide affichée au niveau débutant).
import { GLOSSAIRE } from './data-glossaire.js';

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Morceaux de termes trop vagues pour être reconnus seuls.
const SKIP = new Set(['rendement', "d'offre", 'creux', 'sommets']);

const INDEX = GLOSSAIRE.flatMap((g) =>
  g.t
    .split(/\s*[()/]\s*/)
    .map((s) => s.trim())
    .filter((a) => (a.length >= 3 || (a.length === 2 && a === a.toUpperCase())) && !SKIP.has(norm(a)))
    .map((a) => ({ g, len: a.length, re: new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRe(norm(a))}($|[^\\p{L}\\p{N}])`, 'u') })),
).sort((a, b) => b.len - a.len);

/** Jusqu'à « max » définitions du glossaire liées au texte d'une question. */
export function termsFor(q, max = 3) {
  const text = norm([q.q, q.x, ...(q.a || [])].join(' '));
  const found = [];
  for (const e of INDEX) {
    if (found.length >= max) break;
    if (!found.includes(e.g) && e.re.test(text)) found.push(e.g);
  }
  return found;
}
