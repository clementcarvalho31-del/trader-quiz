// Profil (#/profil) : niveau, carte des compétences, forces et faiblesses, façon de travailler, réglages.
import { THEMES, CATEGORIES, LEVELS, catById } from './data-categories.js';
import { QUESTIONS, byId, countByCat } from './data-index.js';
import { getState, setProfile, setSettings, streak, exportJson, importJson, resetAll, dayKey, OFFLINE } from './store.js';
import { aggregate, note20, PLAYER_LEVELS } from './quiz.js';
import { recentPerformance, showTerms, startAdaptive } from './player.js';
import { startQuiz } from './session.js';
import { sessionType, fmtNote } from './views-report.js';
import { render, esc, pct, bar, fmtDate, plural, download, inline, catTag } from './ui.js';

const THEME_COLOR = { macro: 'var(--blue)', pa: 'var(--accent)' };

/** Carte radar des compétences : une branche par catégorie, réussite de 0 à 100 %. */
function radar(items) {
  const N = items.length;
  const cx = 210;
  const cy = 190;
  const R = 128;
  const pt = (i, r) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / N;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const poly = (r) => items.map((_, i) => pt(i, r).map((v) => v.toFixed(1)).join(',')).join(' ');
  const rings = [0.25, 0.5, 0.75, 1].map((f) => `<polygon points="${poly(R * f)}" class="rd-ring"/>`).join('');
  const axes = items.map((_, i) => {
    const [x, y] = pt(i, R);
    return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="rd-axis"/>`;
  }).join('');
  const data = items.map((it, i) => pt(i, R * (it.value ?? 0)).map((v) => v.toFixed(1)).join(',')).join(' ');
  const dots = items.map((it, i) => {
    const [x, y] = pt(i, R * (it.value ?? 0));
    return it.value == null ? '' : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="${THEME_COLOR[it.theme]}"><title>${esc(it.name)} : ${Math.round(it.value * 100)} %</title></circle>`;
  }).join('');
  const labels = items.map((it, i) => {
    const [x, y] = pt(i, R + 20);
    const anchor = Math.abs(x - cx) < 8 ? 'middle' : x > cx ? 'start' : 'end';
    return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${anchor}" class="rd-label ${it.value == null ? 'off' : ''}">${esc(it.label)}${it.value == null ? '' : ` ${Math.round(it.value * 100)}%`}</text>`;
  }).join('');
  return `<svg viewBox="-70 0 560 380" class="radar" role="img" aria-label="Réussite par catégorie">${rings}${axes}<polygon points="${data}" class="rd-data"/>${dots}${labels}</svg>`;
}

/** Courbe des notes des dernières sessions (hors questions du jour). */
function notesChart(sessions) {
  const list = sessions.filter((s) => sessionType(s) !== 'jour' && s.total > 0).slice(0, 20).reverse();
  if (list.length < 2) return '<p class="muted small" style="margin:0">Termine au moins deux séries pour voir ta courbe.</p>';
  const W = 900;
  const H = 190;
  const X = (i) => 24 + (i * (W - 40)) / (list.length - 1);
  const Y = (n) => 12 + (1 - n / 20) * (H - 30);
  const notes = list.map((s) => note20(s.correct, s.total));
  const mean = notes.reduce((a, b) => a + b, 0) / notes.length;
  const pts = notes.map((n, i) => `${X(i).toFixed(1)},${Y(n).toFixed(1)}`).join(' ');
  const grid = [0, 10, 20].map((n) => `<line x1="20" x2="${W - 10}" y1="${Y(n)}" y2="${Y(n)}" class="nc-grid"/><text x="2" y="${Y(n) + 3}" class="nc-ax">${n}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="notes-chart" role="img" aria-label="Évolution de tes notes">${grid}
    <line x1="20" x2="${W - 10}" y1="${Y(mean)}" y2="${Y(mean)}" class="nc-mean"/><polyline points="${pts}" class="nc-line"/>
    ${notes.map((n, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(n).toFixed(1)}" r="3.5" class="nc-dot"><title>${esc(list[i].title)} : ${fmtNote(n)}/20</title></circle>`).join('')}</svg>
    <p class="muted small" style="margin:6px 0 0">Moyenne ${fmtNote(Math.round(mean * 10) / 10)}/20 sur tes ${list.length} dernières séries (pointillés).</p>`;
}

export default function profileView() {
  const st = getState();
  const { answers, sessions, profile } = st;
  const tries = Object.values(answers).reduce((s, a) => s + a.n, 0);
  const good = Object.values(answers).reduce((s, a) => s + a.ok, 0);
  const seen = QUESTIONS.filter((q) => answers[q.id]).length;

  const byCat = aggregate(answers, QUESTIONS, (q) => q.c);
  const byLevel = aggregate(answers, QUESTIONS, (q) => q.l);
  const byType = aggregate(answers, QUESTIONS, (q) => (q.chart ? 'chart' : q.vf != null ? 'vf' : 'qcm'));
  const accOf = (s) => (s && s.n ? s.ok / s.n : null);

  const radarItems = CATEGORIES.filter((c) => countByCat[c.id]).map((c) => ({ label: c.short, name: c.name, theme: c.theme, value: accOf(byCat[c.id]) }));
  const ranked = CATEGORIES.filter((c) => byCat[c.id]?.n >= 4).map((c) => ({ c, acc: accOf(byCat[c.id]), n: byCat[c.id].n }));
  const strong = ranked.slice().sort((a, b) => b.acc - a.acc).slice(0, 3);
  const weak = ranked.slice().sort((a, b) => a.acc - b.acc).slice(0, 3);
  const strongIds = new Set(strong.filter((x) => x.acc >= 0.6).map((x) => x.c.id));

  // Vitesse : temps par question enregistré dans les sessions (hors pauses de plus de 10 minutes).
  const timed = [];
  for (const s of sessions) for (const it of s.items || []) if (it.ms > 0 && it.ms < 600000 && it.p != null) timed.push(it);
  const fast = timed.filter((it) => it.ms < 15000);
  const slow = timed.filter((it) => it.ms >= 15000);
  const avgSec = timed.length ? Math.max(1, Math.round(timed.reduce((a, it) => a + it.ms, 0) / timed.length / 1000)) : null;

  const graded = sessions.filter((s) => sessionType(s) !== 'jour' && s.total > 0);
  const avgNote = graded.length ? graded.reduce((a, s) => a + note20(s.correct, s.total), 0) / graded.length : null;
  const types = {};
  sessions.forEach((s) => (types[sessionType(s)] = (types[sessionType(s)] || 0) + 1));
  const days14 = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return st.activity[dayKey(d)] || 0;
  });
  const activeDays = days14.filter(Boolean).length;

  const hard = QUESTIONS.map((q) => ({ q, a: answers[q.id] }))
    .filter((x) => x.a && x.a.n - x.a.ok >= 1 && !x.a.mastered)
    .sort((x, y) => y.a.n - y.a.ok - (x.a.n - x.a.ok) || Number(x.a.lastOk) - Number(y.a.lastOk))
    .slice(0, 6);

  const recent = recentPerformance();
  const sugg = recent.suggestion;
  const lvlRow = (l) => {
    const s = byLevel[l];
    return `<div class="cat-bar-row"><span>Niveau ${esc(LEVELS[l].toLowerCase())}</span>${bar(s ? pct(s.ok, s.n) : 0)}<span class="pct">${s ? `${pct(s.ok, s.n)} %` : '—'}</span></div>`;
  };
  const typeRow = (k, label) => {
    const s = byType[k];
    return `<div class="cat-bar-row"><span>${label}</span>${bar(s ? pct(s.ok, s.n) : 0)}<span class="pct">${s ? `${pct(s.ok, s.n)} %` : '—'}</span></div>`;
  };
  const catRows = (list, cls) => list.map((x) => `<li><a class="cat-row" href="#/quiz?cat=${x.c.id}&level=-1&go=1"><span>${esc(x.c.name)}</span>${bar(Math.round(x.acc * 100))}<span class="n ${cls}">${Math.round(x.acc * 100)} %</span></a></li>`).join('');

  const levelBlock = profile
    ? `<div class="card level-card">
        <div class="level-head"><span class="level-badge lv-${profile.level}">${esc(PLAYER_LEVELS[profile.level].name)}</span>
          <div><h2>Niveau ${esc(PLAYER_LEVELS[profile.level].name)}</h2>
          <p class="muted" style="margin:0">Test du ${esc(fmtDate(profile.at))} · 🌍 macro : <b>${esc(PLAYER_LEVELS[profile.levels.macro].name)}</b> (${profile.scores.macro} %) · 📈 price action : <b>${esc(PLAYER_LEVELS[profile.levels.pa].name)}</b> (${profile.scores.pa} %)</p></div></div>
        ${sugg ? `<div class="suggest"><b>${LEVEL_HINT(profile.level, sugg)}</b><span class="muted small">D'après tes ${recent.n} dernières réponses.</span>
          <span class="btn-row"><button type="button" class="btn sm primary" data-act="adopt" data-l="${sugg}">Passer en ${esc(PLAYER_LEVELS[sugg].name)}</button><a class="btn sm" href="#/niveau?go=1">Refaire le test</a></span></div>` : ''}
        <div class="btn-row" style="margin-top:16px"><button type="button" class="btn primary" data-act="adaptive">Série adaptée à mon niveau →</button><a class="btn ghost" href="#/niveau">Test de niveau</a></div>
      </div>`
    : `<div class="card level-card cta"><h2>Tu n'as pas encore passé le test de niveau</h2><p class="muted">24 questions pour savoir si tu es débutant, intermédiaire ou expert, en macro comme en price action. Les séries, le chrono et les aides s'adaptent ensuite à ton niveau.</p><a class="btn primary" href="#/niveau">Passer le test de niveau →</a></div>`;

  const root = render(`
    <div class="eyebrow">Profil</div>
    <h1>Ton profil de trader</h1>
    ${levelBlock}
    <section class="section stats stats-6">
      <div class="stat"><span>Réussite globale</span><b>${tries ? `${pct(good, tries)}&nbsp;%` : '—'}</b></div>
      <div class="stat"><span>Questions vues</span><b>${seen}<small> / ${QUESTIONS.length}</small></b></div>
      <div class="stat"><span>Note moyenne</span><b>${avgNote != null ? `${fmtNote(Math.round(avgNote * 10) / 10)}<small>/20</small>` : '—'}</b></div>
      <div class="stat"><span>Temps par question</span><b>${avgSec != null ? `${avgSec}<small> s</small>` : '—'}</b></div>
      <div class="stat"><span>Sessions</span><b>${sessions.length}</b></div>
      <div class="stat"><span>Jours d'affilée</span><b>${streak()}</b></div>
    </section>
    <section class="section grid g2">
      <div class="card"><h3>Carte des compétences</h3><p class="muted small">Réussite par catégorie. Bleu : macro, vert : price action.</p>${radar(radarItems)}</div>
      <div class="grid" style="align-content:start">
        <div class="card"><h3>💪 Points forts</h3>${strong.length ? `<ul class="cat-list">${catRows(strong, 'good')}</ul>` : '<p class="muted small" style="margin:0">Réponds à au moins 4 questions d\'une catégorie pour la voir ici.</p>'}</div>
        <div class="card"><h3>🎯 Points faibles</h3>${weak.length ? `<ul class="cat-list">${catRows(weak.filter((x) => !strongIds.has(x.c.id) || x.acc < 0.6), 'bad')}</ul><p class="muted small" style="margin:8px 0 0">Clique sur une catégorie pour lancer une série adaptée dessus.</p>` : '<p class="muted small" style="margin:0">Pas encore assez de réponses.</p>'}</div>
      </div>
    </section>
    <section class="section">
      <div class="section-head"><h2>Comment tu travailles</h2></div>
      <div class="grid g2">
        <div class="card"><h3>Par difficulté</h3><div class="cat-bars">${[1, 2, 3].map(lvlRow).join('')}</div></div>
        <div class="card"><h3>Par type de question</h3><div class="cat-bars">${typeRow('qcm', 'Questions à choix')}${typeRow('chart', 'Lecture de graphiques')}${typeRow('vf', 'Vrai ou faux')}</div></div>
        <div class="card"><h3>Vitesse</h3>${timed.length >= 5
          ? `<p style="margin:0 0 10px">Tu mets en moyenne <b>${avgSec} s</b> par question.</p><div class="cat-bars">
              <div class="cat-bar-row"><span>Réponses rapides (&lt; 15 s)</span>${bar(pct(fast.filter((i) => i.ok).length, fast.length))}<span class="pct">${fast.length ? `${pct(fast.filter((i) => i.ok).length, fast.length)} %` : '—'}</span></div>
              <div class="cat-bar-row"><span>Réponses réfléchies</span>${bar(pct(slow.filter((i) => i.ok).length, slow.length))}<span class="pct">${slow.length ? `${pct(slow.filter((i) => i.ok).length, slow.length)} %` : '—'}</span></div></div>
              <p class="muted small" style="margin:10px 0 0">${speedHint(fast, slow)}</p>`
          : '<p class="muted small" style="margin:0">Le temps de réponse est mesuré à chaque question : reviens après quelques séries.</p>'}</div>
        <div class="card"><h3>Régularité</h3><p style="margin:0 0 6px"><b>${activeDays}</b> jour${activeDays > 1 ? 's' : ''} d'entraînement sur les 14 derniers.</p>
          <p class="muted small" style="margin:0">${Object.keys(types).length ? `Tu fais surtout : ${Object.entries(types).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t, n]) => `${esc(TYPE_NAMES[t] || t)} (${n})`).join(', ')}.` : 'Aucune session pour l\'instant.'}</p></div>
      </div>
      <div class="card" style="margin-top:16px"><h3>Évolution de tes notes</h3>${notesChart(sessions)}</div>
    </section>
    ${hard.length ? `<section class="section"><div class="section-head"><h2>Les questions qui te résistent</h2><button type="button" class="btn sm primary" data-act="hard">Les rejouer</button></div>
      <div class="review-list">${hard.map((x) => `<div class="review-item ko"><div class="hard-row"><span class="ic bad">✗ ${x.a.n - x.a.ok}</span><span>${inline(x.q.q)}</span>${catTag(x.q.c)}</div></div>`).join('')}</div></section>` : ''}
    <section class="section"><details class="card"><summary class="summary-h"><h3 style="margin:0">Détail par catégorie</h3><span class="muted small">Maîtrise = dernière réponse juste</span></summary>
      <div class="cat-bars" style="margin-top:14px">${THEMES.map((th) => CATEGORIES.filter((c) => c.theme === th.id && countByCat[c.id]).map((c) => {
        const qs = QUESTIONS.filter((q) => q.c === c.id);
        const m = pct(qs.filter((q) => answers[q.id]?.lastOk).length, qs.length);
        return `<div class="cat-bar-row"><span>${th.icon} ${esc(c.name)} <span class="muted small">· ${byCat[c.id]?.seen || 0}/${qs.length} vues</span></span>${bar(m)}<span class="pct">${m}&nbsp;%</span></div>`;
      }).join('')).join('')}</div></details></section>
    <section class="section"><div class="section-head"><h2>Réglages et données</h2></div>
      <div class="card">
        <label class="check"><input type="checkbox" data-act="terms" ${showTerms() ? 'checked' : ''}> Afficher les définitions des mots-clés sous chaque correction${profile?.level === 'debutant' ? ' (activé par défaut au niveau débutant)' : ''}</label>
        <p class="muted small" style="margin:14px 0 10px">Ta progression est enregistrée sur ton compte, ${OFFLINE ? 'dans cet iPad' : 'sur cet ordinateur'}. Exporte-la pour en garder une copie ailleurs. Prénom, objectif et mot de passe se changent dans <a href="#/compte">Mon compte</a>.</p>
        <div class="btn-row"><button type="button" class="btn sm" data-act="export">Exporter (JSON)</button>
          <label class="btn sm">Importer…<input type="file" accept="application/json,.json" data-act="import" hidden></label>
          <button type="button" class="btn sm danger" data-act="reset">Tout effacer</button></div>
        <p class="small" id="data-msg" role="status" style="margin:10px 0 0"></p>
      </div>
    </section>`);

  const rerender = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
  const onClick = (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.tagName === 'INPUT') return;
    const act = el.dataset.act;
    if (act === 'adaptive') startAdaptive();
    if (act === 'hard') startQuiz({ title: 'Questions qui me résistent', mode: 'train', type: 'erreurs', questions: hard.map((x) => x.q) });
    if (act === 'adopt' && profile) {
      const l = el.dataset.l;
      setProfile({ ...profile, level: l, levels: { macro: l, pa: l }, history: [...(profile.history || []), { at: Date.now(), level: l, score: profile.score, manual: true }].slice(-20) });
      rerender();
    }
    if (act === 'export') download(`trader-quiz-progression-${dayKey()}.json`, exportJson());
    if (act === 'reset' && confirm('Effacer toute ta progression (réponses, sessions, niveau, révisions) ? C\'est définitif.')) {
      resetAll();
      rerender();
    }
  };
  const onChange = async (e) => {
    const act = e.target.dataset.act;
    if (act === 'terms') setSettings({ showTerms: e.target.checked });
    if (act === 'import' && e.target.files[0]) {
      try {
        importJson(await e.target.files[0].text());
        rerender();
      } catch (err) {
        const msg = root.querySelector('#data-msg');
        msg.className = 'small bad';
        msg.textContent = err.message || 'Fichier illisible.';
      }
    }
  };
  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  return () => {
    root.removeEventListener('click', onClick);
    root.removeEventListener('change', onChange);
  };
}

const TYPE_NAMES = { serie: 'séries', adaptee: 'séries adaptées', examen: 'examens', test: 'tests de niveau', revision: 'révisions', erreurs: 'reprises d\'erreurs', jour: 'questions du jour' };

function LEVEL_HINT(current, sugg) {
  const up = ['debutant', 'intermediaire', 'expert'].indexOf(sugg) > ['debutant', 'intermediaire', 'expert'].indexOf(current);
  return up
    ? `Tes résultats récents dépassent le niveau ${PLAYER_LEVELS[current].name} : tu es prêt pour le niveau ${PLAYER_LEVELS[sugg].name}.`
    : `Tes résultats récents sont en dessous du niveau ${PLAYER_LEVELS[current].name} : le niveau ${PLAYER_LEVELS[sugg].name} t'aiderait à consolider les bases.`;
}

function speedHint(fast, slow) {
  if (fast.length < 3 || slow.length < 3) return 'Continue : il faut plus de réponses pour comparer vitesse et justesse.';
  const f = fast.filter((i) => i.ok).length / fast.length;
  const s = slow.filter((i) => i.ok).length / slow.length;
  if (f + 0.1 < s) return 'Tu te trompes plus quand tu réponds vite : prends le temps de relire l\'énoncé et toutes les réponses.';
  if (s + 0.1 < f) return 'Tes réponses réfléchies sont moins justes : quand tu hésites longtemps, c\'est souvent une notion à revoir dans le glossaire.';
  return 'Ta justesse est stable, que tu répondes vite ou non.';
}
