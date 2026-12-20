import { LEVELS, catById } from './data-categories.js';

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

/** Texte des questions et explications : **gras** et paragraphes séparés par une ligne vide. */
export const rich = (s) =>
  esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .split(/\n\n+/)
    .map((p) => `<p>${p}</p>`)
    .join('');

export const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

export function render(html) {
  const v = document.getElementById('view');
  v.innerHTML = html;
  return v;
}

export const pct = (ok, n) => (n ? Math.round((ok / n) * 100) : 0);

export const plural = (n, one, many) => `${n.toLocaleString('fr-FR')} ${n > 1 ? many : one}`;

export function lvlDots(l) {
  const dots = [1, 2, 3].map((i) => `<i class="${i <= l ? 'on' : ''}"></i>`).join('');
  return `<span class="lvl" title="Niveau ${esc(LEVELS[l])}">${dots}&nbsp;${esc(LEVELS[l])}</span>`;
}

export function catTag(catId) {
  const c = catById[catId];
  return `<span class="tag ${c.theme}">${esc(c.name)}</span>`;
}

export function ring(p, label = 'réussite') {
  const r = 52;
  const len = 2 * Math.PI * r;
  return `<div class="ring" role="img" aria-label="${p} % de ${esc(label)}">
    <svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="${r}" fill="none" stroke-width="10"/>
    <circle class="fg" cx="60" cy="60" r="${r}" fill="none" stroke-width="10" stroke-dasharray="${len.toFixed(1)}" stroke-dashoffset="${len.toFixed(1)}" data-target="${(len * (1 - p / 100)).toFixed(1)}"/></svg>
    <b><span>${p}&nbsp;%<small>${esc(label)}</small></span></b></div>`;
}

/** Lance l'animation des anneaux une fois insérés dans la page. */
export function animateRings(root) {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      root.querySelectorAll('.ring .fg').forEach((c) => c.setAttribute('stroke-dashoffset', c.dataset.target));
    }),
  );
}

export function fmtDuration(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

export function fmtDate(ts) {
  const d = new Date(ts);
  return `${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} à ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
}

export function bar(p) {
  return `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><i style="width:${p}%"></i></div>`;
}

export function download(name, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
