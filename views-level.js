// Page du test de niveau (#/niveau) : présentation, niveau actuel, historique des tests.
import { PLAYER_LEVELS, LEVEL_ORDER } from './quiz.js';
import { getState } from './store.js';
import { currentQuiz } from './session.js';
import { startPlacementTest } from './player.js';
import { render, esc, fmtDate } from './ui.js';

export default function levelView(params) {
  if (params.get('go') === '1') {
    startPlacementTest();
    return null;
  }
  const { profile } = getState();
  const running = currentQuiz()?.mode === 'test';
  const cards = LEVEL_ORDER.map((id) => {
    const cfg = PLAYER_LEVELS[id];
    const mine = profile?.level === id;
    return `<div class="card level-option ${mine ? 'mine' : ''}">
      <span class="level-badge lv-${id}">${esc(cfg.name)}</span>
      ${mine ? '<span class="tag pa" style="margin-left:8px">Ton niveau</span>' : ''}
      <ul class="perks">${cfg.perks.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
    </div>`;
  }).join('');
  const history = (profile?.history || [])
    .slice()
    .reverse()
    .map((h) => `<tr><td>${esc(fmtDate(h.at))}</td><td><span class="level-badge sm lv-${h.level}">${esc(PLAYER_LEVELS[h.level].name)}</span></td><td class="num">${h.score} %</td></tr>`)
    .join('');

  const root = render(`
    <div class="eyebrow">Test de niveau</div>
    <h1>Découvre ton niveau en 24 questions</h1>
    <p class="muted" style="max-width:70ch">12 questions de macro et 12 de price action, deux par catégorie, de toutes les difficultés. Pas de chrono ; la correction et ton niveau (Débutant, Intermédiaire ou Expert, au global et par thème) s'affichent à la fin. Compte une dizaine de minutes.</p>
    ${profile ? `<div class="card level-now"><span class="level-badge lv-${profile.level}">${esc(PLAYER_LEVELS[profile.level].name)}</span><div><b>Niveau actuel</b><p class="muted small" style="margin:0">Test du ${esc(fmtDate(profile.at))} · macro : ${esc(PLAYER_LEVELS[profile.levels.macro].name)} · price action : ${esc(PLAYER_LEVELS[profile.levels.pa].name)}</p></div></div>` : ''}
    <div class="btn-row" style="margin:20px 0 28px">
      ${running ? '<a class="btn primary" href="#/jouer">Reprendre le test en cours →</a>' : `<button type="button" class="btn primary" data-act="start">${profile ? 'Repasser le test' : 'Commencer le test'} →</button>`}
      <a class="btn ghost" href="#/profil">Voir mon profil</a>
    </div>
    <div class="section-head"><h2>Ce que chaque niveau change</h2></div>
    <div class="grid g3">${cards}</div>
    ${history ? `<section class="section"><div class="section-head"><h2>Tes tests</h2></div><div class="card"><table class="table"><thead><tr><th>Date</th><th>Niveau</th><th>Score pondéré</th></tr></thead><tbody>${history}</tbody></table></div></section>` : ''}
  `);
  const onClick = (e) => {
    if (e.target.closest('[data-act="start"]')) startPlacementTest();
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}
