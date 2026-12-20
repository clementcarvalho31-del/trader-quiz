import { catById } from './data-categories.js';
import { byId } from './data-index.js';
import { renderChart } from './chart.js';
import { summarize, levelFromAnswers } from './quiz.js';
import { recordAnswer, addSession, setDaily, setProfile, setSettings, getState, getSession } from './store.js';
import { currentQuiz, persist, finishQuiz, dropQuiz, lastResultId } from './session.js';
import { showTerms } from './player.js';
import { termsFor } from './terms.js';
import { mountReport } from './views-report.js';
import { render, esc, rich, inline, catTag, lvlDots, bar, fmtDuration } from './ui.js';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

export function playView() {
  const quiz = currentQuiz();
  const root = document.getElementById('view');
  if (!quiz) {
    render(`<div class="empty card"><h2>Aucune série en cours</h2><p>Compose un quiz pour commencer.</p><a class="btn primary" href="#/quiz">Composer un quiz →</a></div>`);
    return null;
  }
  const deferred = quiz.mode !== 'train'; // examen et test de niveau : correction à la fin
  const timed = quiz.mode === 'exam';
  const isTest = quiz.mode === 'test';
  quiz.times ||= [];
  quiz.shownAt ||= Date.now();
  let tick = null;
  let counting = true;

  const score = () => quiz.items.reduce((n, it, i) => n + (quiz.picks[i] === it.answer ? 1 : 0), 0);

  /** Ajoute le temps passé sur la question affichée. */
  const clock = () => {
    const now = Date.now();
    if (counting) quiz.times[quiz.idx] = (quiz.times[quiz.idx] || 0) + Math.max(0, now - quiz.shownAt);
    quiz.shownAt = now;
  };

  const go = (idx) => {
    clock();
    quiz.idx = idx;
    counting = true;
    persist();
    draw();
  };

  const draw = () => {
    const i = quiz.idx;
    const item = quiz.items[i];
    const pick = quiz.picks[i];
    const revealed = !deferred && pick != null;
    counting = !revealed;
    const last = i === quiz.items.length - 1;
    const done = quiz.picks.filter((p) => p != null).length;
    const choices = item.choices
      .map((c, k) => {
        let cls = '';
        let ic = '';
        if (revealed) {
          if (k === item.answer) { cls = 'ok'; ic = '✓'; }
          else if (k === pick) { cls = 'ko'; ic = '✗'; }
          else cls = 'dim';
        } else if (k === pick) cls = 'sel';
        return `<li><button type="button" class="choice ${cls}" data-act="pick" data-i="${k}" ${revealed ? 'disabled' : ''} aria-pressed="${k === pick}"><kbd>${LETTERS[k]}</kbd><span>${inline(c)}</span><span class="ic" aria-hidden="true">${ic}</span></button></li>`;
      })
      .join('');
    const ok = pick === item.answer;
    let explain = '';
    if (revealed) {
      const terms = showTerms() ? termsFor(item) : [];
      explain = `<div class="explain ${ok ? 'ok' : 'ko'}" role="status"><h3>${ok ? 'Bonne réponse ✓' : `Raté : la bonne réponse était ${LETTERS[item.answer]}`}</h3>${rich(item.x)}
        ${terms.length ? `<div class="terms"><div class="terms-h">Mots-clés</div>${terms.map((g) => `<p><b>${esc(g.t)}</b> : ${esc(g.d)}</p>`).join('')}</div>` : ''}</div>`;
    }
    const canNext = revealed || (deferred && pick != null);
    const nextLabel = last ? (isTest ? 'Voir mon niveau' : timed ? 'Terminer l\'examen' : 'Voir le résultat') : 'Suivante →';

    render(`
      <div class="play">
        <div class="qtop">
          <span class="count">Question ${i + 1} / ${quiz.items.length}</span>
          <span class="muted small">${esc(quiz.title)}</span>
          <span class="btn-row">
            ${timed ? '<span class="timer" id="timer" aria-live="off"></span>' : deferred ? `<span class="count">${done} répondue${done > 1 ? 's' : ''}</span>` : `<span class="count">${score()} ✓</span>`}
            <button type="button" class="btn sm ghost" data-act="quit">Quitter</button>
          </span>
        </div>
        <div class="qbar">${bar(Math.round(((deferred ? done : i + (revealed ? 1 : 0)) / quiz.items.length) * 100))}</div>
        ${isTest && i === 0 && pick == null ? '<p class="muted small" style="margin:-6px 0 14px">Réponds sans chercher : la correction et ton niveau s\'affichent à la fin. Tu peux revenir en arrière avec ← Précédente.</p>' : ''}
        <article class="card qcard">
          <div class="qmeta">${catTag(item.c)} ${isTest ? '' : lvlDots(item.l)}${item.vf != null ? '<span class="tag">Vrai ou faux</span>' : ''}</div>
          <h2 class="qtext">${inline(item.q)}</h2>
          ${item.chart ? `<figure class="chart">${renderChart(item.chart)}</figure>` : ''}
          <ol class="choices">${choices}</ol>
          ${explain}
          <div class="qfoot">
            <span class="hint">Réponds avec <kbd>1</kbd>–<kbd>${item.choices.length}</kbd> ou <kbd>A</kbd>–<kbd>${LETTERS[item.choices.length - 1]}</kbd>, continue avec <kbd>Entrée</kbd></span>
            <span class="btn-row">
              ${deferred && i > 0 ? '<button type="button" class="btn sm" data-act="prev">← Précédente</button>' : ''}
              ${deferred && !last && pick == null ? '<button type="button" class="btn sm ghost" data-act="skip">Passer</button>' : ''}
              ${canNext || (deferred && last) ? `<button type="button" class="btn primary" data-act="next" id="next-btn">${nextLabel}</button>` : ''}
            </span>
          </div>
        </article>
      </div>`);
    if (revealed) root.querySelector('#next-btn')?.focus({ preventScroll: true });
    updateTimer();
  };

  const updateTimer = () => {
    if (!timed) return;
    const left = quiz.limitMs - (Date.now() - quiz.started);
    const el = document.getElementById('timer');
    if (el) el.textContent = `⏱ ${fmtDuration(left)}`;
    if (left <= 0) finish();
  };

  const choose = (k) => {
    const item = quiz.items[quiz.idx];
    if (k >= item.choices.length) return;
    if (!deferred && quiz.picks[quiz.idx] != null) return;
    clock();
    quiz.picks[quiz.idx] = k;
    if (!deferred) recordAnswer(item.id, k === item.answer);
    persist();
    draw();
  };

  const next = () => {
    if (!deferred && quiz.picks[quiz.idx] == null) return;
    if (quiz.idx >= quiz.items.length - 1) return finish();
    go(quiz.idx + 1);
  };

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clock();
    if (tick) clearInterval(tick);
    tick = null;
    const items = quiz.items.map((it, i) => {
      const p = quiz.picks[i] ?? null;
      return { id: it.id, c: it.c, o: it.order, p, ok: p === it.answer, ms: Math.round(quiz.times[i] || 0) };
    });
    if (deferred) items.forEach((it) => recordAnswer(it.id, it.ok));
    const summary = summarize(items);
    const now = Date.now();
    const session = {
      id: quiz.id,
      date: now,
      type: quiz.type,
      mode: quiz.mode,
      title: quiz.title,
      total: summary.total,
      correct: summary.correct,
      durationMs: now - quiz.started,
      byCat: summary.byCat,
      items: items.map(({ c, ...rest }) => rest),
    };
    if (isTest) session.level = placementResult(items);
    addSession(session);
    if (quiz.daily) setDaily({ date: quiz.daily, qid: items[0].id, ok: items[0].ok });
    finishQuiz(session.id);
    location.hash = '#/resultats';
  };

  const onClick = (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'pick') choose(Number(el.dataset.i));
    else if (act === 'next') next();
    else if (act === 'skip') go(quiz.idx + 1);
    else if (act === 'prev') go(Math.max(0, quiz.idx - 1));
    else if (act === 'quit') {
      const msg = deferred ? `Abandonner ${isTest ? 'le test' : 'l\'examen'} ? Il ne sera pas compté.` : 'Quitter la série ? Les réponses déjà données restent comptées dans ta progression.';
      if (confirm(msg)) {
        dropQuiz();
        location.hash = '#/';
      }
    }
  };

  const onKey = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea, select')) return;
    const key = e.key.toLowerCase();
    const idx = ['1', '2', '3', '4', '5'].includes(key) ? Number(key) - 1 : ['a', 'b', 'c', 'd', 'e'].indexOf(key);
    if (idx >= 0 && !e.repeat) {
      e.preventDefault();
      choose(idx);
    } else if (key === 'enter' && !e.target.closest('button')) {
      e.preventDefault();
      next();
    } else if (deferred && key === 'arrowleft' && quiz.idx > 0) {
      go(quiz.idx - 1);
    }
  };

  root.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);
  if (timed) tick = setInterval(updateTimer, 1000);
  draw();
  return () => {
    if (!finished) {
      clock();
      persist();
    }
    root.removeEventListener('click', onClick);
    window.removeEventListener('keydown', onKey);
    if (tick) clearInterval(tick);
  };
}

/** Résultat du test de niveau : niveau global et par thème, catégories à travailler. Met à jour le profil. */
function placementResult(items) {
  const rows = items.map((it) => ({ l: byId.get(it.id).l, ok: it.ok, c: it.c, theme: catById[it.c].theme }));
  const global = levelFromAnswers(rows);
  const levels = {};
  const scores = {};
  for (const th of ['macro', 'pa']) {
    const r = levelFromAnswers(rows.filter((x) => x.theme === th));
    levels[th] = r.level;
    scores[th] = r.score;
  }
  const perCat = {};
  rows.forEach((r) => {
    const p = (perCat[r.c] ||= { n: 0, ok: 0 });
    p.n += 1;
    if (r.ok) p.ok += 1;
  });
  const weakCats = Object.entries(perCat).filter(([, p]) => p.ok === 0).map(([c]) => c);
  const strongCats = Object.entries(perCat).filter(([, p]) => p.n > 0 && p.ok === p.n).map(([c]) => c);
  const at = Date.now();
  const prev = getState().profile;
  setProfile({
    level: global.level,
    levels,
    score: global.score,
    scores,
    at,
    history: [...(prev?.history || []), { at, level: global.level, score: global.score }].slice(-20),
  });
  setSettings({ level: -1 }); // les séries suivantes sont adaptées à ce niveau par défaut
  return { level: global.level, score: global.score, byLevel: global.byLevel, levels, scores, weakCats, strongCats };
}

export function resultsView() {
  const id = lastResultId();
  const session = id ? getSession(id) : null;
  if (!session) {
    render(`<div class="empty card"><h2>Pas encore de résultat</h2><p>Termine une série pour voir ton bilan ici.</p><a class="btn primary" href="#/quiz">Composer un quiz →</a></div>`);
    return null;
  }
  return mountReport(document.getElementById('view'), session, { fresh: true });
}
