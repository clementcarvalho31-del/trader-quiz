// Page Sessions (#/sessions) : chaque série terminée est un carré avec sa note ; #/session/<id> pour le détail.
import { getState, getSession } from './store.js';
import { note20 } from './quiz.js';
import { tileHtml, sessionType, fmtNote, mountReport } from './views-report.js';
import { render, esc, plural } from './ui.js';

const FILTERS = [
  ['all', 'Toutes', () => true],
  ['series', 'Séries', (t) => t === 'serie' || t === 'adaptee'],
  ['examen', 'Examens', (t) => t === 'examen'],
  ['test', 'Tests de niveau', (t) => t === 'test'],
  ['revision', 'Révisions', (t) => t === 'revision' || t === 'erreurs'],
  ['jour', 'Questions du jour', (t) => t === 'jour'],
];

const avg = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);

export function sessionsView(params) {
  let filter = FILTERS.some(([id]) => id === params.get('f')) ? params.get('f') : 'all';
  const all = getState().sessions;
  const root = document.getElementById('view');

  const draw = () => {
    const test = FILTERS.find(([id]) => id === filter)[2];
    const list = all.filter((s) => test(sessionType(s)));
    // Les questions du jour (une seule question) faussent les moyennes : on les écarte des statistiques.
    const graded = all.filter((s) => sessionType(s) !== 'jour' && s.total > 0);
    const notes = graded.map((s) => note20(s.correct, s.total));
    const best = graded.length ? Math.max(...notes) : null;
    const last5 = notes.slice(0, 5);
    const prev5 = notes.slice(5, 10);
    const trend = prev5.length >= 3 && last5.length >= 3 ? avg(last5) - avg(prev5) : null;

    let month = '';
    const tiles = list
      .map((s) => {
        const d = new Date(s.date);
        const m = d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
        const head = m !== month ? `<h3 class="tiles-month">${esc(m.charAt(0).toUpperCase() + m.slice(1))}</h3>` : '';
        month = m;
        return head + tileHtml(s);
      })
      .join('');

    render(`
      <div class="eyebrow">Sessions</div>
      <h1>Toutes tes sessions</h1>
      <p class="muted">Chaque série terminée devient un carré avec sa note sur 20. Clique sur un carré pour revoir la correction.</p>
      <div class="stats" style="margin:20px 0">
        <div class="stat"><span>Sessions terminées</span><b>${all.length}</b></div>
        <div class="stat"><span>Note moyenne</span><b>${graded.length ? `${fmtNote(Math.round(avg(notes) * 10) / 10)}<small>/20</small>` : '—'}</b></div>
        <div class="stat"><span>Meilleure note</span><b>${best != null ? `${fmtNote(best)}<small>/20</small>` : '—'}</b></div>
        <div class="stat"><span>Tendance (5 dernières)</span><b class="${trend == null ? '' : trend >= 0 ? 'good' : 'bad'}">${trend == null ? '—' : `${trend >= 0 ? '↗ +' : '↘ '}${fmtNote(Math.round(trend * 10) / 10)}`}</b></div>
      </div>
      <div class="seg" role="group" aria-label="Filtrer les sessions">
        ${FILTERS.map(([id, label]) => `<button type="button" data-f="${id}" class="${id === filter ? 'on' : ''}" aria-pressed="${id === filter}">${esc(label)}</button>`).join('')}
      </div>
      ${list.length ? `<div class="tiles">${tiles}</div>` : `<div class="card empty" style="margin-top:18px"><h2>Aucune session ${filter === 'all' ? 'pour l\'instant' : 'de ce type'}</h2><p>Termine une série : son carré apparaîtra ici.</p><a class="btn primary" href="#/quiz">Faire un quiz →</a></div>`}
      ${list.length ? `<p class="muted small" style="margin-top:16px">${plural(list.length, 'session affichée', 'sessions affichées')}.</p>` : ''}
    `);
  };

  const onClick = (e) => {
    const b = e.target.closest('[data-f]');
    if (!b) return;
    filter = b.dataset.f;
    draw();
  };
  root.addEventListener('click', onClick);
  draw();
  return () => root.removeEventListener('click', onClick);
}

export function sessionDetailView(params, id) {
  const s = id ? getSession(decodeURIComponent(id)) : null;
  if (!s) {
    render(`<div class="empty card"><h2>Session introuvable</h2><p>Elle a peut-être été effacée.</p><a class="btn primary" href="#/sessions">← Toutes les sessions</a></div>`);
    return null;
  }
  return mountReport(document.getElementById('view'), s);
}
