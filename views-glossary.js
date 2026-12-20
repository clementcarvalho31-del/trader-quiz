import { GLOSSAIRE } from './data-glossaire.js';
import { render, esc, plural } from './ui.js';

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
const SORTED = GLOSSAIRE.slice().sort((a, b) => a.t.localeCompare(b.t, 'fr', { sensitivity: 'base' }));

export default function glossaryView(params) {
  let theme = params.get('th') || 'all';
  let text = params.get('q') || '';

  const root = render(`
    <div class="eyebrow">Glossaire</div>
    <h1>Les mots du trader</h1>
    <p class="muted">${plural(GLOSSAIRE.length, 'définition', 'définitions')} courtes pour la macro et le price action.</p>
    <div class="card" style="display:grid;gap:12px">
      <input class="search" type="search" placeholder="Chercher un terme : CPI, BOS, carry trade…" value="${esc(text)}" aria-label="Chercher dans le glossaire" id="gloss-q">
      <div class="seg" role="group" id="gloss-th">
        <button type="button" data-th="all">Tout</button><button type="button" data-th="macro">🌍 Macro</button><button type="button" data-th="pa">📈 Price action</button>
      </div>
    </div>
    <div class="gloss" id="gloss" aria-live="polite"></div>`);

  const list = root.querySelector('#gloss');
  const draw = () => {
    const q = norm(text.trim());
    root.querySelectorAll('#gloss-th button').forEach((b) => {
      b.classList.toggle('on', b.dataset.th === theme);
      b.setAttribute('aria-pressed', b.dataset.th === theme);
    });
    const items = SORTED.filter((g) => (theme === 'all' || g.th === theme) && (!q || norm(`${g.t} ${g.d}`).includes(q)));
    list.innerHTML = items.length
      ? items.map((g) => `<article class="term"><h3>${esc(g.t)} <span class="tag ${g.th}">${g.th === 'macro' ? 'Macro' : 'Price action'}</span></h3><p>${esc(g.d)}</p></article>`).join('')
      : `<p class="empty" style="grid-column:1/-1">Aucun terme ne correspond à « ${esc(text)} ».</p>`;
  };
  const onInput = (e) => {
    if (e.target.id !== 'gloss-q') return;
    text = e.target.value;
    draw();
  };
  const onClick = (e) => {
    const b = e.target.closest('[data-th]');
    if (!b) return;
    theme = b.dataset.th;
    draw();
  };
  root.addEventListener('input', onInput);
  root.addEventListener('click', onClick);
  draw();
  return () => {
    root.removeEventListener('input', onInput);
    root.removeEventListener('click', onClick);
  };
}
