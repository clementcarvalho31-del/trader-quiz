// Connexion et création de compte (#/connexion), puis premiers réglages du compte (#/bienvenue).
import { THEMES } from './data-categories.js';
import { signup, login, legacySummary, accountsOnThisComputer, getUser, updateUser, OFFLINE } from './store.js';
import { COLORS, GOALS, FOCUS, DAILY, avatar } from './me.js';
import { render, esc, plural } from './ui.js';

const slug = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '')
    .slice(0, 24);

/** Après connexion : la page demandée au départ, sinon l'accueil (jamais une adresse extérieure). */
function goNext(params) {
  const next = params.get('next') || '';
  location.hash = /^#\/[\w/?=&.-]*$/.test(next) && !next.startsWith('#/connexion') ? next : '#/';
}

export function authView(params) {
  let mode = params.get('mode') === 'inscription' ? 'signup' : 'login';
  let accounts = [];
  const legacy = legacySummary();
  const root = document.getElementById('view');

  const field = (id, label, attrs = '', hint = '') => `<div class="field auth-field">
      <label for="${id}">${label}</label><input class="input" id="${id}" name="${id}" ${attrs}>
      ${hint ? `<p class="muted small hint">${hint}</p>` : ''}<p class="small bad err" data-err="${id}" hidden></p></div>`;

  const draw = () => {
    const picker = mode === 'login' && accounts.length
      ? `<div class="acc-pick"><span class="muted small">Comptes sur ${OFFLINE ? 'cet iPad' : 'cet ordinateur'}</span><div class="acc-list">${accounts
          .map((a) => `<button type="button" class="acc" data-act="pick" data-u="${esc(a.username)}">${avatar({ name: a.name, color: a.color })}<span><b>${esc(a.name)}</b><small>@${esc(a.username)}</small></span></button>`)
          .join('')}</div></div>`
      : '';
    render(`
      <section class="auth">
        <div class="auth-intro">
          <div class="eyebrow">Ton espace Trader Quiz</div>
          <h1>${mode === 'login' ? 'Content de te revoir' : 'Crée ton compte'}</h1>
          <p class="lead">${mode === 'login'
            ? 'Connecte-toi pour retrouver tes sessions, ton niveau, tes révisions et ton programme.'
            : 'Chaque série, chaque note et chaque erreur à revoir est enregistrée sur ton compte. Le quiz s\'adapte à ton niveau et à ton objectif.'}</p>
          <ul class="auth-perks">
            <li>📊 Toutes tes sessions gardées, avec leur correction complète</li>
            <li>🎯 Un programme selon ton objectif : prop firm, swing, macro ou bases</li>
            <li>🔁 Tes erreurs reviennent au bon moment, ${OFFLINE ? 'même sans internet' : 'sur tous tes appareils du réseau'}</li>
          </ul>
        </div>
        <form class="card auth-card" novalidate>
          <div class="seg auth-tabs" role="tablist">
            <button type="button" role="tab" aria-selected="${mode === 'login'}" class="${mode === 'login' ? 'on' : ''}" data-act="mode" data-m="login">Se connecter</button>
            <button type="button" role="tab" aria-selected="${mode === 'signup'}" class="${mode === 'signup' ? 'on' : ''}" data-act="mode" data-m="signup">Créer un compte</button>
          </div>
          ${picker}
          ${mode === 'signup'
            ? `${field('name', 'Prénom ou pseudo', 'autocomplete="nickname" maxlength="30" required', 'C\'est ainsi que le quiz s\'adressera à toi.')}
               ${field('username', 'Identifiant de connexion', 'autocomplete="username" maxlength="24" autocapitalize="off" spellcheck="false" required', '3 à 24 caractères : lettres, chiffres, point ou tiret.')}
               ${field('password', 'Mot de passe', 'type="password" autocomplete="new-password" minlength="6" required', 'Au moins 6 caractères.')}
               ${field('password2', 'Confirme le mot de passe', 'type="password" autocomplete="new-password" required')}
               ${legacy ? `<label class="check legacy"><input type="checkbox" name="legacy" checked> Reprendre la progression déjà faite sur ce navigateur <span class="muted small">(${plural(legacy.answers, 'réponse', 'réponses')}, ${plural(legacy.sessions, 'session', 'sessions')})</span></label>` : ''}`
            : `${field('username', 'Identifiant', 'autocomplete="username" autocapitalize="off" spellcheck="false" required')}
               ${field('password', 'Mot de passe', 'type="password" autocomplete="current-password" required')}`}
          <p class="small bad" data-err="form" role="alert" hidden></p>
          <button type="submit" class="btn primary auth-submit">${mode === 'login' ? 'Se connecter' : 'Créer mon compte'}</button>
          <p class="muted small" style="margin:12px 0 0;text-align:center">${mode === 'login'
            ? 'Pas encore de compte ? <a href="#" data-act="mode" data-m="signup">Crée-le en 30 secondes</a>'
            : 'Déjà un compte ? <a href="#" data-act="mode" data-m="login">Connecte-toi</a>'}</p>
          <p class="muted small auth-note">${OFFLINE ? 'Le compte reste dans cet iPad. Ton mot de passe y est chiffré, rien n\'est envoyé sur internet.' : 'Les comptes restent sur cet ordinateur (dossier data/ du Trader Quiz). Ton mot de passe y est chiffré, jamais envoyé ailleurs.'}</p>
        </form>
      </section>`);
    const first = root.querySelector(mode === 'signup' ? '#name' : '#username');
    if (first && !accounts.length) first.focus();
  };

  const showErr = (key, msg) => {
    const el = root.querySelector(`[data-err="${key}"]`) || root.querySelector('[data-err="form"]');
    el.textContent = msg;
    el.hidden = false;
    root.querySelector(`#${key}`)?.setAttribute('aria-invalid', 'true');
  };
  const clearErr = () => {
    root.querySelectorAll('[data-err]').forEach((el) => (el.hidden = true));
    root.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  };

  let userTouched = false;
  const onInput = (e) => {
    if (e.target.id === 'username') userTouched = true;
    if (e.target.id === 'name' && !userTouched) root.querySelector('#username').value = slug(e.target.value);
  };

  const onClick = (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    if (el.dataset.act === 'mode') {
      e.preventDefault();
      mode = el.dataset.m;
      userTouched = false;
      draw();
    } else if (el.dataset.act === 'pick') {
      root.querySelector('#username').value = el.dataset.u;
      root.querySelectorAll('.acc').forEach((b) => b.classList.toggle('on', b === el));
      root.querySelector('#password').focus();
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    clearErr();
    const f = new FormData(e.target);
    const btn = root.querySelector('.auth-submit');
    const v = (k) => String(f.get(k) || '');
    if (mode === 'signup') {
      if (!v('name').trim()) return showErr('name', 'Indique ton prénom ou ton pseudo.');
      if (v('password').length < 6) return showErr('password', 'Le mot de passe fait au moins 6 caractères.');
      if (v('password') !== v('password2')) return showErr('password2', 'Les deux mots de passe ne sont pas identiques.');
    } else if (!v('username') || !v('password')) {
      return showErr('form', 'Indique ton identifiant et ton mot de passe.');
    }
    btn.disabled = true;
    try {
      if (mode === 'signup') {
        await signup({ name: v('name'), username: v('username'), password: v('password'), importLegacy: f.get('legacy') === 'on' });
        location.hash = '#/bienvenue';
      } else {
        await login({ username: v('username'), password: v('password') });
        goNext(params);
      }
    } catch (err) {
      btn.disabled = false;
      showErr(err.field || 'form', err.message);
    }
  };

  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  root.addEventListener('submit', onSubmit);
  draw();
  accountsOnThisComputer().then((list) => {
    accounts = list;
    if (!list.length && !params.get('mode')) mode = 'signup';
    if (location.hash.startsWith('#/connexion')) draw();
  });
  return () => {
    root.removeEventListener('click', onClick);
    root.removeEventListener('input', onInput);
    root.removeEventListener('submit', onSubmit);
  };
}

/** Formulaire des préférences, partagé par #/bienvenue et #/compte. */
export function prefsForm(p) {
  const opt = (name, value, on, inner, cls = 'chip') => `<button type="button" class="${cls} ${on ? 'on' : ''}" data-pref="${name}" data-v="${value}" aria-pressed="${on}">${inner}</button>`;
  return `
    <div class="field"><span class="label">Ton objectif</span>
      <div class="goal-grid">${Object.entries(GOALS).map(([id, g]) => opt('goal', id, p.goal === id, `<span class="goal-ic">${g.icon}</span><span><b>${esc(g.name)}</b></span>`, 'goal-opt')).join('')}</div></div>
    <div class="field"><span class="label">Ce que tu veux travailler en priorité</span>
      <div class="chips">${Object.entries(FOCUS).map(([id, f]) => opt('focus', id, p.focus === id, `${f.icon} ${esc(id === 'both' ? 'Macro et price action' : f.name)}`)).join('')}</div>
      <p class="muted small hint">${THEMES.map((t) => `${t.icon} ${esc(t.name)}`).join(' · ')}</p></div>
    <div class="field"><span class="label">Objectif quotidien</span>
      <div class="chips">${DAILY.map((n) => opt('dailyGoal', n, p.dailyGoal === n, `${n} questions${n === 10 ? ' · conseillé' : ''}`)).join('')}</div></div>
    <div class="field"><span class="label">Couleur de ton avatar</span>
      <div class="chips">${Object.entries(COLORS).map(([id, c]) => opt('color', id, p.color === id, `<i class="dot" style="background:${c.hex}"></i>${esc(c.name)}`)).join('')}</div></div>`;
}

/** Lit un clic sur une option du formulaire des préférences ; renvoie le changement ou null. */
export function prefFromClick(e) {
  const el = e.target.closest('[data-pref]');
  if (!el) return null;
  const k = el.dataset.pref;
  return { [k]: k === 'dailyGoal' ? Number(el.dataset.v) : el.dataset.v };
}

export function welcomeView() {
  const u = getUser();
  let p = { ...u.prefs };
  const root = document.getElementById('view');
  const draw = () =>
    render(`
      <section class="welcome">
        <div class="welcome-head">${avatar({ ...u, prefs: p }, 'xl')}
          <div><div class="eyebrow">Compte créé</div><h1>Bienvenue, ${esc(u.name)} !</h1>
          <p class="lead" style="margin:0">Trois choix et le quiz est à toi. Tu pourras tout changer plus tard dans ton compte.</p></div></div>
        <div class="card welcome-card">${prefsForm(p)}
          <p class="small bad" data-err="form" role="alert" hidden></p>
          <div class="btn-row" style="margin-top:8px">
            <button type="button" class="btn primary" data-act="save">C'est parti</button>
            <button type="button" class="btn ghost" data-act="skip">Plus tard</button>
          </div>
        </div>
      </section>`);

  const finish = async (patch) => {
    try {
      await updateUser({ prefs: { ...patch, onboarded: true } });
      location.hash = '#/';
    } catch (err) {
      const el = root.querySelector('[data-err="form"]');
      el.textContent = err.message;
      el.hidden = false;
    }
  };

  const onClick = (e) => {
    const change = prefFromClick(e);
    if (change) {
      p = { ...p, ...change };
      draw();
      return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'save') finish(p);
    if (act === 'skip') finish({});
  };
  root.addEventListener('click', onClick);
  draw();
  return () => root.removeEventListener('click', onClick);
}
