import { THEMES, CATEGORIES, LEVELS, catById, themeById } from './data-categories.js';
import { poolFor, byId } from './data-index.js';
import { getState, setSettings, dueIds } from './store.js';
import { pickQuestions, shuffle } from './quiz.js';
import { startQuiz } from './session.js';
import { playerLevel, levelName, adaptiveQuestions, examSeconds } from './player.js';
import { render, esc, plural, fmtDate } from './ui.js';

const COUNTS = [10, 15, 20, 30, 0];

function titleFor(cats, charts) {
  let t;
  if (cats.length === 1) t = catById[cats[0]].name;
  else {
    const theme = THEMES.find((th) => {
      const ids = CATEGORIES.filter((c) => c.theme === th.id).map((c) => c.id);
      return ids.length === cats.length && ids.every((id) => cats.includes(id));
    });
    t = theme ? theme.name : cats.length === CATEGORIES.length ? 'Quiz mixte' : `Quiz personnalisé · ${cats.length} catégories`;
  }
  return charts ? `${t} · lecture de graphiques` : t;
}

/**
 * Tire les questions et démarre la série. level = -1 : série adaptée au niveau du joueur.
 * Renvoie false si aucune question ne correspond.
 */
export function launch({ cats, level = 0, count = 15, mode = 'train', charts = false, prefer = 'smart', title }) {
  const type = mode === 'exam' ? 'examen' : level === -1 ? 'adaptee' : 'serie';
  if (level === -1 && playerLevel()) {
    const questions = adaptiveQuestions({ cats, charts, count });
    if (!questions.length) return false;
    startQuiz({ title: title || `${titleFor(cats, charts)} · adaptée`, mode, type, questions, perQuestionSec: examSeconds() });
    return true;
  }
  const pool = poolFor({ cats, level: Math.max(level, 0), charts });
  if (!pool.length) return false;
  const n = count === 0 ? pool.length : Math.min(count, pool.length);
  const questions = pickQuestions(pool, { count: n, answers: getState().answers, prefer });
  startQuiz({ title: title || titleFor(cats, charts), mode, type, questions, perQuestionSec: examSeconds() });
  return true;
}

export function setupView(params) {
  const st = getState().settings;
  const sel = { cats: new Set(), level: st.level, count: st.count, mode: st.mode, charts: params.get('charts') === '1', prefer: st.prefer };
  const cat = params.get('cat');
  const theme = params.get('theme');
  if (cat && catById[cat]) sel.cats.add(cat);
  else if (theme && themeById[theme]) CATEGORIES.filter((c) => c.theme === theme).forEach((c) => sel.cats.add(c.id));
  else CATEGORIES.forEach((c) => sel.cats.add(c.id));
  if (params.get('level')) sel.level = Number(params.get('level')) || 0;
  if (sel.level === -1 && !playerLevel()) sel.level = 0;
  const filterLevel = () => Math.max(sel.level, 0);

  const opts = () => ({ cats: [...sel.cats], level: sel.level, count: sel.count, mode: sel.mode, charts: sel.charts, prefer: sel.prefer });
  if (params.get('go') === '1' && launch(opts())) return null;

  let focusKey = null;
  const root = document.getElementById('view');

  const draw = () => {
    const pool = poolFor({ cats: [...sel.cats], level: filterLevel(), charts: sel.charts });
    const n = sel.count === 0 ? pool.length : Math.min(sel.count, pool.length);
    const levelItems = [[0, 'Toutes'], [1, LEVELS[1]], [2, LEVELS[2]], [3, LEVELS[3]]];
    if (playerLevel()) levelItems.unshift([-1, `Adaptée à mon niveau (${levelName(playerLevel())})`]);
    const groups = THEMES.map((th) => {
      const cats = CATEGORIES.filter((c) => c.theme === th.id);
      const all = cats.every((c) => sel.cats.has(c.id));
      const chips = cats
        .map((c) => {
          const k = poolFor({ cats: [c.id], level: filterLevel(), charts: sel.charts }).length;
          return `<button type="button" class="chip ${sel.cats.has(c.id) ? 'on' : ''}" data-act="cat" data-id="${c.id}" data-key="cat-${c.id}" aria-pressed="${sel.cats.has(c.id)}">${esc(c.name)} <span class="n">${k}</span></button>`;
        })
        .join('');
      return `<div class="field"><div class="label">${th.icon} ${esc(th.name)}
          <button type="button" class="btn sm ghost" data-act="theme" data-id="${th.id}" data-key="theme-${th.id}" style="margin-left:8px">${all ? 'Tout retirer' : 'Tout choisir'}</button></div>
        <div class="chips">${chips}</div></div>`;
    }).join('');
    const seg = (act, items, cur) =>
      `<div class="seg" role="group">${items.map(([v, label]) => `<button type="button" class="${v === cur ? 'on' : ''}" data-act="${act}" data-v="${v}" data-key="${act}-${v}" aria-pressed="${v === cur}">${esc(label)}</button>`).join('')}</div>`;

    render(`
      <div class="eyebrow">Nouveau quiz</div>
      <h1>Compose ta série</h1>
      <p class="muted">Choisis les thèmes, le niveau et le mode. Les questions jamais vues et celles que tu as ratées passent en priorité.</p>
      <div class="card setup">
        ${groups}
        <div class="grid g2">
          <div class="field"><div class="label">Difficulté</div>${seg('level', levelItems, sel.level)}${playerLevel() ? '' : '<p class="muted small" style="margin:8px 0 0">Passe le <a href="#/niveau">test de niveau</a> pour débloquer les séries adaptées.</p>'}</div>
          <div class="field"><div class="label">Nombre de questions</div>${seg('count', COUNTS.map((c) => [c, c === 0 ? 'Toutes' : String(c)]), sel.count)}</div>
        </div>
        <div class="field"><div class="label">Mode</div>${seg('mode', [['train', 'Entraînement : correction à chaque question'], ['exam', 'Examen : chronométré, correction à la fin']], sel.mode)}</div>
        <div class="btn-row">
          <label class="check"><input type="checkbox" data-act="charts" ${sel.charts ? 'checked' : ''}> Seulement les questions avec graphique</label>
          <label class="check"><input type="checkbox" data-act="prefer" ${sel.prefer === 'smart' ? 'checked' : ''}> Priorité aux questions jamais vues et ratées</label>
        </div>
        <div class="summary">
          <span class="muted">${pool.length ? `${plural(n, 'question', 'questions')} sur ${pool.length} disponibles${sel.level === -1 ? `, choisies pour ton niveau et tes points faibles` : ''}${sel.mode === 'exam' ? ` · ${Math.max(1, Math.round((n * examSeconds()) / 60))} min de chrono (${examSeconds()} s par question)` : ''}` : 'Aucune question ne correspond à ces filtres.'}</span>
          <button type="button" class="btn primary" data-act="start" ${pool.length ? '' : 'disabled'}>Commencer →</button>
        </div>
      </div>`);
    if (focusKey) root.querySelector(`[data-key="${focusKey}"]`)?.focus();
  };

  const onClick = (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.tagName === 'INPUT') return;
    const act = el.dataset.act;
    focusKey = el.dataset.key || null;
    if (act === 'cat') sel.cats.has(el.dataset.id) ? sel.cats.delete(el.dataset.id) : sel.cats.add(el.dataset.id);
    else if (act === 'theme') {
      const ids = CATEGORIES.filter((c) => c.theme === el.dataset.id).map((c) => c.id);
      const all = ids.every((id) => sel.cats.has(id));
      ids.forEach((id) => (all ? sel.cats.delete(id) : sel.cats.add(id)));
    } else if (act === 'level' || act === 'count') {
      sel[act] = Number(el.dataset.v);
      setSettings({ [act]: sel[act] });
    } else if (act === 'mode') {
      sel.mode = el.dataset.v;
      setSettings({ mode: sel.mode });
    } else if (act === 'start') {
      launch(opts());
      return;
    }
    draw();
  };
  const onChange = (e) => {
    const act = e.target.dataset.act;
    if (act === 'charts') sel.charts = e.target.checked;
    if (act === 'prefer') {
      sel.prefer = e.target.checked ? 'smart' : 'random';
      setSettings({ prefer: sel.prefer });
    }
    focusKey = null;
    draw();
  };
  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  draw();
  return () => {
    root.removeEventListener('click', onClick);
    root.removeEventListener('change', onChange);
  };
}

export function reviewView() {
  const { answers } = getState();
  const due = dueIds().map((id) => byId.get(id)).filter(Boolean);
  const queued = Object.entries(answers).filter(([id, a]) => a.box > 0 && byId.has(id));
  const mastered = Object.entries(answers).filter(([id, a]) => a.mastered && byId.has(id)).length;
  const next = queued.map(([, a]) => a.due).filter((d) => d > Date.now()).sort((a, b) => a - b)[0];

  const perCat = {};
  due.forEach((q) => (perCat[q.c] = (perCat[q.c] || 0) + 1));
  const catsHtml = Object.entries(perCat)
    .sort((a, b) => b[1] - a[1])
    .map(([c, n]) => `<span class="chip" style="cursor:default">${esc(catById[c].name)} <span class="n">${n}</span></span>`)
    .join('');

  const root = render(`
    <div class="eyebrow">Révision espacée</div>
    <h1>Tes erreurs reviennent jusqu'à ce qu'elles soient acquises</h1>
    <p class="muted">Chaque question ratée arrive ici. Une bonne réponse la fait revenir dans 1, 3, 7 puis 16 jours ; une dernière bonne réponse et elle est maîtrisée. Une erreur la remet au début.</p>
    <div class="stats" style="margin:22px 0">
      <div class="stat"><span>À revoir maintenant</span><b>${due.length}</b></div>
      <div class="stat"><span>En cours de révision</span><b>${queued.length}</b></div>
      <div class="stat"><span>Maîtrisées</span><b>${mastered}</b></div>
      <div class="stat"><span>Prochaine échéance</span><b style="font-size:17px">${next ? esc(fmtDate(next)) : '—'}</b></div>
    </div>
    <div class="card">
      ${
        due.length
          ? `<h2>${plural(due.length, 'question', 'questions')} à revoir</h2><div class="chips" style="margin:12px 0 18px">${catsHtml}</div>
             <button type="button" class="btn primary" data-act="go">Lancer la révision →</button>`
          : `<h2>Rien à réviser pour l'instant</h2><p class="muted">${queued.length ? 'Tes prochaines questions reviendront à la date indiquée.' : 'Fais un quiz : les questions ratées apparaîtront ici.'}</p>
             <a class="btn primary" href="#/quiz">Faire un quiz →</a>`
      }
    </div>`);
  const onClick = (e) => {
    if (!e.target.closest('[data-act="go"]')) return;
    startQuiz({ title: 'Révision des erreurs', mode: 'train', type: 'revision', questions: shuffle(due).slice(0, 40) });
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}
