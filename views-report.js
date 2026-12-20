// Bilan d'une session (fin de série et page d'une session passée) et « carré » de session.
import { catById, LEVELS } from './data-categories.js';
import { byId } from './data-index.js';
import { renderChart } from './chart.js';
import { restore, note20, mention, verdict, PLAYER_LEVELS } from './quiz.js';
import { startQuiz } from './session.js';
import { startAdaptive } from './player.js';
import { render, esc, rich, inline, catTag, lvlDots, bar, fmtDuration, fmtDate, pct, plural } from './ui.js';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

export const TYPE_LABEL = {
  serie: 'Série',
  adaptee: 'Série adaptée',
  examen: 'Examen',
  test: 'Test de niveau',
  revision: 'Révision',
  erreurs: 'Erreurs',
  jour: 'Question du jour',
};

/** Type d'une session, y compris pour celles enregistrées avant l'ajout du champ. */
export function sessionType(s) {
  if (s.type) return s.type;
  if (s.mode === 'exam') return 'examen';
  if (s.title === 'Question du jour') return 'jour';
  if (/^Révision/.test(s.title || '')) return 'revision';
  if (/erreurs/i.test(s.title || '')) return 'erreurs';
  return 'serie';
}

export const sessionId = (s) => String(s.id ?? s.date);
export const fmtNote = (n) => String(n).replace('.', ',');

/** Le carré d'une session : note sur 20, mention, score et durée. */
export function tileHtml(s, { link = true, big = false } = {}) {
  const note = note20(s.correct, s.total);
  const m = mention(note);
  const p = pct(s.correct, s.total);
  const d = new Date(s.date);
  const tag = link ? 'a' : 'div';
  const label = `${TYPE_LABEL[sessionType(s)]} du ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} : ${fmtNote(note)} sur 20, ${s.correct} bonnes réponses sur ${s.total}`;
  return `<${tag} class="tile tone-${m.tone}${big ? ' big' : ''}" ${link ? `href="#/session/${encodeURIComponent(sessionId(s))}"` : ''} aria-label="${esc(label)}">
    <div class="tile-top"><span>${esc(TYPE_LABEL[sessionType(s)])}</span><span>${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span></div>
    <div class="tile-note"><b>${fmtNote(note)}</b><span>/20</span></div>
    <div class="tile-mention">${esc(m.label)}</div>
    <div class="tile-bar"><i style="width:${p}%"></i></div>
    <div class="tile-foot"><span>${s.correct}/${s.total} · ${p} %</span><span>${fmtDuration(s.durationMs)}</span></div>
    <div class="tile-title">${esc(s.title)}</div>
  </${tag}>`;
}

function levelCard(L) {
  const cfg = PLAYER_LEVELS[L.level];
  const theme = (id, name) => `<div class="stat"><span>${name}</span><b>${esc(PLAYER_LEVELS[L.levels[id]].name)}</b><small class="muted">score ${L.scores[id]} %</small></div>`;
  const byL = [1, 2, 3]
    .filter((l) => L.byLevel[l].n)
    .map((l) => {
      const b = L.byLevel[l];
      return `<div class="cat-bar-row"><span>Niveau ${esc(LEVELS[l].toLowerCase())}</span>${bar(pct(b.ok, b.n))}<span class="pct">${b.ok}/${b.n}</span></div>`;
    })
    .join('');
  const chips = (list) => list.map((c) => `<a class="chip" href="#/quiz?cat=${c}&level=-1&go=1">${esc(catById[c].name)}</a>`).join('');
  return `<section class="section"><div class="card level-card">
    <div class="level-head"><span class="level-badge lv-${L.level}">${esc(cfg.name)}</span>
      <div><h2>Ton niveau : ${esc(cfg.name)}</h2><p class="muted" style="margin:0">Score pondéré de ${L.score} % : une question avancée compte triple, une intermédiaire double.</p></div></div>
    <div class="grid g2" style="margin-top:18px">
      <div><h3>Par thème</h3><div class="stats" style="grid-template-columns:repeat(2,minmax(0,1fr))">${theme('macro', '🌍 Macro')}${theme('pa', '📈 Price action')}</div></div>
      <div><h3>Par difficulté</h3><div class="cat-bars">${byL}</div></div>
    </div>
    <h3 style="margin-top:20px">Ce qui change pour toi</h3>
    <ul class="perks">${cfg.perks.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    ${L.weakCats.length ? `<h3 style="margin-top:18px">À travailler en priorité</h3><div class="chips">${chips(L.weakCats)}</div>` : ''}
    ${L.strongCats.length ? `<h3 style="margin-top:18px">Points forts</h3><div class="chips">${chips(L.strongCats)}</div>` : ''}
  </div></section>`;
}

/** Affiche le bilan complet d'une session ; renvoie la fonction de nettoyage des écouteurs. */
export function mountReport(root, s, { fresh = false } = {}) {
  const note = note20(s.correct, s.total);
  const m = mention(note);
  const p = pct(s.correct, s.total);
  const v = verdict(p);
  const rows = (s.items || [])
    .map((it) => {
      const q = byId.get(it.id);
      if (!q) return null;
      const r = restore(q, it.o);
      return { q, ...r, pick: it.p, ok: it.p === r.answer, ms: it.ms || 0 };
    })
    .filter(Boolean);
  const wrong = rows.filter((r) => !r.ok);
  const timedRows = rows.filter((r) => r.ms > 0);
  const avgSec = timedRows.length ? Math.round(timedRows.reduce((a, r) => a + r.ms, 0) / timedRows.length / 1000) : 0;

  const cats = Object.entries(s.byCat || {})
    .sort((a, b) => pct(a[1].ok, a[1].n) - pct(b[1].ok, b[1].n))
    .map(([c, st]) => {
      const cp = pct(st.ok, st.n);
      return `<div class="cat-bar-row"><span>${esc(catById[c]?.name || c)}</span>${bar(cp)}<span class="pct ${cp >= 75 ? 'good' : cp < 50 ? 'bad' : 'warn'}">${st.ok}/${st.n}</span></div>`;
    })
    .join('');

  const list = rows
    .map((r, n) => {
      const yours = r.pick == null ? '<b class="ko">pas de réponse</b>' : `<b class="${r.ok ? 'ok' : 'ko'}">${LETTERS[r.pick]}. ${inline(r.choices[r.pick])}</b>`;
      return `<details class="review-item ${r.ok ? 'ok' : 'ko'}" ${r.ok ? '' : 'open'}>
        <summary><span class="ic">${r.ok ? '✓' : '✗'}</span><span>${n + 1}. ${inline(r.q.q)}</span>${catTag(r.q.c)}</summary>
        <div class="body">
          <p class="small" style="margin:0 0 8px">${lvlDots(r.q.l)}${r.ms ? ` · ${Math.max(1, Math.round(r.ms / 1000))} s` : ''}</p>
          ${r.q.chart ? `<figure class="chart">${renderChart(r.q.chart)}</figure>` : ''}
          <p class="ans">Ta réponse : ${yours}</p>
          ${r.ok ? '' : `<p class="ans">Bonne réponse : <b class="ok">${LETTERS[r.answer]}. ${inline(r.choices[r.answer])}</b></p>`}
          ${rich(r.q.x)}
        </div></details>`;
    })
    .join('');

  const title = s.level ? `Niveau ${PLAYER_LEVELS[s.level.level].name}` : v.title;
  const text = s.level ? 'Le test est terminé : tes séries adaptées, ton chrono d\'examen et les aides suivent maintenant ce niveau. Tu peux le repasser quand tu veux depuis ton profil.' : v.text;

  render(`
    <div class="card result-top">
      ${tileHtml(s, { link: false, big: true })}
      <div>
        <div class="eyebrow">${fresh ? 'Session terminée' : esc(fmtDate(s.date))} · ${esc(TYPE_LABEL[sessionType(s)])}</div>
        <h1>${esc(title)}</h1>
        <p class="muted">${esc(text)}</p>
        <p><b>${s.correct} / ${s.total}</b> bonnes réponses · note ${fmtNote(note)}/20 (${esc(m.label)}) · durée ${fmtDuration(s.durationMs)}${avgSec ? ` · ${avgSec} s par question` : ''}</p>
        <div class="btn-row">
          ${s.level ? '<button type="button" class="btn primary" data-act="adaptive">Lancer ma série adaptée →</button>' : ''}
          ${wrong.length ? `<button type="button" class="btn ${s.level ? '' : 'primary'}" data-act="retry">Rejouer ${fresh ? 'mes' : 'les'} ${plural(wrong.length, 'erreur', 'erreurs')}</button>` : ''}
          ${fresh ? '<a class="btn" href="#/quiz">Nouvelle série</a>' : ''}
          <a class="btn ghost" href="#/sessions">${fresh ? 'Toutes mes sessions' : '← Toutes les sessions'}</a>
        </div>
        ${fresh ? '<p class="small muted" style="margin:12px 0 0">Ce carré a été ajouté à ta page Sessions.</p>' : ''}
      </div>
    </div>
    ${s.level ? levelCard(s.level) : ''}
    ${cats ? `<section class="section"><div class="section-head"><h2>Par catégorie</h2></div><div class="card cat-bars">${cats}</div></section>` : ''}
    ${rows.length ? `<section class="section"><div class="section-head"><h2>Correction détaillée</h2><span class="muted small">Les erreurs sont dépliées</span></div><div class="review-list">${list}</div></section>` : '<p class="muted section">Le détail des réponses n\'a pas été enregistré pour cette ancienne session.</p>'}
  `);

  const onClick = (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    if (el.dataset.act === 'retry') startQuiz({ title: 'Rejouer mes erreurs', mode: 'train', type: 'erreurs', questions: wrong.map((r) => r.q) });
    if (el.dataset.act === 'adaptive') startAdaptive();
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}
