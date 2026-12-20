import { THEMES, CATEGORIES } from './data-categories.js';
import { QUESTIONS, countByCat } from './data-index.js';
import { renderChart } from './chart.js';
import { PLAYER_LEVELS } from './quiz.js';
import { getState, dueIds, streak, dayKey } from './store.js';
import { startQuiz } from './session.js';
import { startAdaptive, catAccuracy } from './player.js';
import { launch } from './views-setup.js';
import { tileHtml } from './views-report.js';
import { render, esc, pct, bar, plural, inline, catTag } from './ui.js';
import { catById } from './data-categories.js';
import { goal, prefs, firstName, focusCats, dailyProgress, greeting } from './me.js';

const HERO_CHART = {
  sym: 'EUR/USD', tf: 'D1', seed: 11, per: 5, noise: 0.45,
  seq: [20, 46, [36, 4], 62, [52, 4], 80, [68, 4], 92],
  zones: [{ y1: 50, y2: 54, p0: 4, k: 'd', t: 'Demande' }],
  levels: [{ y: 62, t: 'Ancien sommet', k: 'n', p0: 3 }],
  marks: [{ p: 2, t: 'HL' }, { p: 3, t: 'HH' }, { p: 4, t: 'HL' }, { p: 5, t: 'BOS' }],
  alt: 'Tendance haussière : sommets et creux de plus en plus hauts',
};

/** Question du jour : la même pour toute la journée, tirée de la date. */
function dailyQuestion(day) {
  let h = 2166136261;
  for (const ch of day) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return QUESTIONS[(h >>> 0) % QUESTIONS.length];
}

export default function home() {
  const st = getState();
  const { profile } = st;
  const answers = Object.values(st.answers);
  const n = answers.reduce((s, a) => s + a.n, 0);
  const ok = answers.reduce((s, a) => s + a.ok, 0);
  const due = dueIds().length;
  const today = dayKey();
  const dq = QUESTIONS.length ? dailyQuestion(today) : null;
  const dailyDone = st.daily && st.daily.date === today;

  const acc = catAccuracy();
  const focus = prefs().focus;
  const weakest = CATEGORIES.filter((c) => acc[c.id] != null && (st.answers && Object.keys(st.answers).length))
    .sort((a, b) => acc[a.id] - acc[b.id])[0];

  const levelCard = profile
    ? `<div class="card level-now home-level">
        <span class="level-badge lv-${profile.level}">${esc(PLAYER_LEVELS[profile.level].name)}</span>
        <div style="flex:1;min-width:200px"><b>Ton niveau : ${esc(PLAYER_LEVELS[profile.level].name)}</b>
          <p class="muted small" style="margin:2px 0 0">🌍 Macro : ${esc(PLAYER_LEVELS[profile.levels.macro].name)} · 📈 Price action : ${esc(PLAYER_LEVELS[profile.levels.pa].name)}${weakest ? ` · point faible : <a href="#/quiz?cat=${weakest.id}&level=-1&go=1">${esc(weakest.name)}</a>` : ''}</p></div>
        <span class="btn-row"><button type="button" class="btn sm primary" data-act="adaptive">Série adaptée</button><a class="btn sm ghost" href="#/profil">Mon profil</a></span>
      </div>`
    : `<div class="card level-now home-level cta">
        <span class="level-badge lv-none">?</span>
        <div style="flex:1;min-width:200px"><b>Commence par le test de niveau</b>
          <p class="muted small" style="margin:2px 0 0">24 questions, une dizaine de minutes : tu sauras si tu es débutant, intermédiaire ou expert, et les séries s'adapteront à toi.</p></div>
        <a class="btn sm primary" href="#/niveau">Passer le test →</a>
      </div>`;

  const themeOrder = focus === 'pa' ? [...THEMES].reverse() : THEMES;
  const themeCards = themeOrder.map((th) => {
    const rows = CATEGORIES.filter((c) => c.theme === th.id && countByCat[c.id] > 0)
      .map((c) => {
        const qs = QUESTIONS.filter((q) => q.c === c.id);
        const good = qs.filter((q) => st.answers[q.id]?.lastOk).length;
        return `<li><a class="cat-row" href="#/quiz?cat=${c.id}&go=1" title="${esc(c.desc)}"><span>${esc(c.name)}</span>${bar(pct(good, qs.length))}<span class="n">${good}/${qs.length}</span></a></li>`;
      })
      .join('');
    const total = QUESTIONS.filter((q) => CATEGORIES.find((c) => c.id === q.c)?.theme === th.id).length;
    return `<div class="card theme-card">
      <h3><span aria-hidden="true">${th.icon}</span>${esc(th.name)}</h3>
      <p class="muted small" style="margin:0">${esc(th.desc)} ${plural(total, 'question', 'questions')}.</p>
      <ul class="cat-list">${rows}</ul>
      <div class="btn-row"><a class="btn sm primary" href="#/quiz?theme=${th.id}&go=1">Série ${th.id === 'macro' ? 'macro' : 'price action'}</a><a class="btn sm ghost" href="#/quiz?theme=${th.id}">Personnaliser</a></div>
    </div>`;
  }).join('');

  const daily = dq
    ? `<div class="card daily">
        <div class="eyebrow" style="color:var(--amber)">Question du jour</div>
        <p style="font:600 16.5px/1.45 var(--display);margin:0 0 10px">${inline(dq.q)}</p>
        <div class="btn-row">${catTag(dq.c)}
          ${dailyDone ? `<span class="${st.daily.ok ? 'good' : 'bad'}">${st.daily.ok ? '✓ Réussie' : '✗ Ratée : elle t\'attend en révision'}</span><span class="muted small">Nouvelle question demain</span>` : '<button type="button" class="btn sm primary" data-act="daily">Répondre</button>'}
        </div>
      </div>`
    : '';

  const recent = st.sessions.slice(0, 5);

  // Personnalisation : objectif, thème préféré, objectif du jour.
  const g = goal();
  const day = dailyProgress();
  const lastSession = st.sessions.find((s) => s.type !== 'jour');
  const heroLine = !st.sessions.length
    ? 'ta première série t\'attend.'
    : day.reached
      ? 'objectif du jour atteint, bravo.'
      : day.done
        ? `encore ${plural(day.left, 'question', 'questions')} pour ton objectif du jour.`
        : 'on reprend l\'entraînement&nbsp;?';
  const heroLead = lastSession
    ? `Ta dernière série : <b>${esc(lastSession.title)}</b>, ${lastSession.correct}/${lastSession.total}. ${due ? `${plural(due, 'question t\'attend', 'questions t\'attendent')} en révision.` : 'Aucune révision en retard.'}`
    : `${plural(QUESTIONS.length, 'question', 'questions')} corrigées et expliquées, de la macro au price action. Tout ce que tu fais est enregistré sur ton compte.`;
  const planCats = g ? g.cats.filter((c) => catById[c]) : [];
  const planAcc = planCats.map((c) => acc[c]).filter((v) => v != null);
  const planCard = `<div class="card plan-card">
      <div>
        <div class="eyebrow">${g ? 'Ton programme' : 'Personnalise ton quiz'}</div>
        <h2 style="margin:0 0 6px">${g ? `${g.icon} ${esc(g.name)}` : 'Choisis un objectif'}</h2>
        <p class="muted small" style="margin:0">${g ? esc(g.pitch) : 'Dis au quiz ce que tu vises (prop firm, swing, macro ou bases) : il te préparera un programme sur mesure.'}</p>
        ${g ? `<div class="plan-cats">${planCats.map((c) => catTag(c)).join('')}</div>
          <div class="btn-row"><button type="button" class="btn sm primary" data-act="plan">Série de mon programme</button>
          ${planAcc.length ? `<span class="muted small">Réussite sur ton programme : <b>${Math.round((planAcc.reduce((a, b) => a + b, 0) / planAcc.length) * 100)} %</b></span>` : ''}</div>`
          : '<div class="btn-row" style="margin-top:12px"><a class="btn sm primary" href="#/compte">Choisir mon objectif</a></div>'}
      </div>
      <div class="goal-day">
        <span class="muted small">Objectif du jour</span>
        <b>${Math.min(day.done, day.target)}<span class="muted" style="font-size:16px"> / ${day.target} questions</span></b>
        ${bar(pct(Math.min(day.done, day.target), day.target))}
        ${day.reached ? '<span class="good small">✓ Atteint, à demain !</span>' : `<button type="button" class="btn sm" data-act="goal">Faire les ${day.left} restantes</button>`}
        <a class="small" href="#/compte">Changer mon objectif</a>
      </div>
    </div>`;

  const root = render(`
    <section class="hero">
      <div>
        <div class="eyebrow">${g ? `${g.icon} Objectif : ${esc(g.short)}` : 'Entraînement pour traders'}</div>
        <h1>${esc(greeting())} <span class="hi">${esc(firstName())}</span>,<br>${heroLine}</h1>
        <p class="lead">${heroLead}</p>
        <div class="btn-row">
          ${profile ? '<button type="button" class="btn primary" data-act="adaptive">Série adaptée · 15 questions</button>' : '<a class="btn primary" href="#/niveau">Test de niveau · 24 questions</a>'}
          <button type="button" class="btn" data-act="quick">Série rapide</button>
          <a class="btn ghost" href="#/quiz?charts=1&go=1">Lecture de graphiques</a>
        </div>
      </div>
      <figure class="card hero-chart" style="margin:0">
        <div class="chart" style="margin:0">${renderChart(HERO_CHART, { w: 520, h: 280 })}</div>
      </figure>
    </section>
    <section class="section">${planCard}</section>
    <section class="section">${levelCard}</section>
    <section class="section stats">
      <div class="stat"><span>Réponses données</span><b>${n.toLocaleString('fr-FR')}</b></div>
      <div class="stat"><span>Taux de réussite</span><b>${n ? `${pct(ok, n)}&nbsp;%` : '—'}</b></div>
      <div class="stat"><span>Jours d'affilée</span><b>${streak()} <small>${streak() > 1 ? 'jours' : 'jour'}</small></b></div>
      <div class="stat"><span>À réviser</span><b>${due ? `<a href="#/revision">${due}</a>` : '0'}</b></div>
    </section>
    ${recent.length ? `<section class="section"><div class="section-head"><h2>Tes dernières sessions</h2><a class="small" href="#/sessions">Toutes les sessions →</a></div><div class="tiles">${recent.map((s) => tileHtml(s)).join('')}</div></section>` : ''}
    <section class="section">${daily}</section>
    <section class="section">
      <div class="section-head"><h2>Choisis ton terrain</h2><span class="muted small">Clique sur une catégorie pour lancer une série</span></div>
      <div class="grid g2">${themeCards}</div>
    </section>`);

  const onClick = (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    if (el.dataset.act === 'quick') {
      launch({ cats: focusCats(), count: 15, mode: 'train', prefer: st.settings.prefer, title: 'Série rapide' });
    } else if (el.dataset.act === 'adaptive') {
      startAdaptive();
    } else if (el.dataset.act === 'plan' && g) {
      startAdaptive({ cats: planCats, title: `Programme · ${g.short}` });
    } else if (el.dataset.act === 'goal') {
      startAdaptive({ count: Math.max(5, day.left), title: 'Objectif du jour' });
    } else if (el.dataset.act === 'daily' && dq) {
      startQuiz({ title: 'Question du jour', mode: 'train', type: 'jour', questions: [dq], daily: today });
    }
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}
