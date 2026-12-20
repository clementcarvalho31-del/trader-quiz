// Routeur à ancres (#/quiz, #/session/123…) : chaque vue reçoit les paramètres et les segments de l'adresse,
// et peut rendre une fonction de nettoyage.
import { onChange, dueIds, init, getUser, onUser } from './store.js';
import { avatar } from './me.js';
import { authView, welcomeView } from './views-auth.js';
import accountView from './views-account.js';
import home from './views-home.js';
import { setupView, reviewView } from './views-setup.js';
import { playView, resultsView } from './views-play.js';
import { sessionsView, sessionDetailView } from './views-sessions.js';
import profileView from './views-profile.js';
import levelView from './views-level.js';
import glossaryView from './views-glossary.js';

const routes = {
  '': home,
  quiz: setupView,
  jouer: playView,
  resultats: resultsView,
  revision: reviewView,
  sessions: sessionsView,
  session: sessionDetailView,
  profil: profileView,
  progression: profileView,
  niveau: levelView,
  glossaire: glossaryView,
  connexion: authView,
  bienvenue: welcomeView,
  compte: accountView,
};
/** Pages ouvertes sans compte. */
const PUBLIC = new Set(['connexion', 'glossaire']);
const navOf = { compte: 'compte', bienvenue: 'compte', '': 'home', jouer: 'quiz', resultats: 'sessions', session: 'sessions', progression: 'profil', niveau: 'profil' };

let cleanup = null;

function route() {
  const hash = location.hash.replace(/^#\/?/, '');
  const [path, query = ''] = hash.split('?');
  const [name, ...segments] = path.split('/');
  const user = getUser();
  if (!user && !PUBLIC.has(name)) {
    location.replace(`#/connexion${hash ? `?next=${encodeURIComponent(`#/${hash}`)}` : ''}`);
    return;
  }
  if (user && name === 'connexion') {
    location.replace('#/');
    return;
  }
  if (user && !user.prefs?.onboarded && name !== 'bienvenue' && name !== 'compte') {
    location.replace('#/bienvenue');
    return;
  }
  const known = Object.hasOwn(routes, name);
  const view = known ? routes[name] : home;
  if (typeof cleanup === 'function') cleanup();
  cleanup = view(new URLSearchParams(query), ...segments) || null;
  const active = known ? navOf[name] ?? name : 'home';
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === active));
  window.scrollTo({ top: 0 });
  document.getElementById('view').focus({ preventScroll: true });
}

function updateDue() {
  const n = dueIds().length;
  const pill = document.getElementById('due-count');
  pill.hidden = n === 0;
  pill.textContent = n;
  pill.title = `${n} question${n > 1 ? 's' : ''} à réviser`;
}

/** En-tête : navigation et avatar quand on est connecté, rien d'autre sur la page de connexion. */
function updateHeader(user, sync) {
  document.querySelector('.nav').hidden = !user;
  const chip = document.getElementById('me-chip');
  chip.hidden = !user;
  if (!user) return;
  const label = sync === 'error' ? 'Pas encore enregistré : nouvel essai en cours' : sync === 'saving' ? 'Enregistrement…' : 'Tout est enregistré sur ton compte';
  chip.innerHTML = `${avatar(user)}<span class="me-name">${user.name.replace(/[&<>"']/g, '')}</span><i class="sync ${sync}" title="${label}"></i>`;
  chip.title = `${user.name} · ${label}`;
}

async function boot() {
  try {
    await init();
  } catch (err) {
    document.getElementById('view').innerHTML = `<div class="card" style="max-width:560px;margin:40px auto"><h2>Serveur injoignable</h2><p class="muted">${err.message}</p></div>`;
    return;
  }
  window.addEventListener('hashchange', route);
  onChange(updateDue);
  onUser(updateHeader);
  updateHeader(getUser(), 'saved');
  updateDue();
  route();
}

boot();
