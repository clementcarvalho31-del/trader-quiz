// Mon compte (#/compte) : prénom, objectif, préférences, mot de passe, déconnexion, suppression.
import { getUser, getState, updateUser, changePassword, logout, deleteAccount, legacySummary, importLegacy } from './store.js';
import { clearSessionStore } from './session.js';
import { avatar, goal } from './me.js';
import { prefsForm, prefFromClick } from './views-auth.js';
import { render, esc, plural } from './ui.js';

export default function accountView() {
  const root = document.getElementById('view');
  let msg = null;

  const draw = () => {
    const u = getUser();
    const st = getState();
    const g = goal();
    const answers = Object.values(st.answers).reduce((s, a) => s + a.n, 0);
    const legacy = legacySummary();
    const since = new Date(u.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    render(`
      <section class="account-head">
        ${avatar(u, 'xl')}
        <div style="flex:1;min-width:220px">
          <div class="eyebrow">Mon compte</div>
          <h1 style="margin:0">${esc(u.name)}</h1>
          <p class="muted" style="margin:4px 0 0">@${esc(u.username)} · membre depuis le ${since}${g ? ` · ${g.icon} ${esc(g.short)}` : ''}</p>
          <p class="small" style="margin:6px 0 0">${plural(st.sessions.length, 'session enregistrée', 'sessions enregistrées')} · ${plural(answers, 'réponse', 'réponses')}</p>
        </div>
        <button type="button" class="btn" data-act="logout">Se déconnecter</button>
      </section>
      ${msg ? `<p class="${msg.ok ? 'good' : 'bad'} small" role="status">${esc(msg.text)}</p>` : ''}
      ${legacy ? `<section class="section"><div class="card cta-card"><div style="flex:1"><b>Une progression d'avant les comptes est restée dans ce navigateur</b>
        <p class="muted small" style="margin:2px 0 0">${plural(legacy.answers, 'réponse', 'réponses')}, ${plural(legacy.sessions, 'session', 'sessions')}. Ajoute-la à ton compte pour ne rien perdre.</p></div>
        <button type="button" class="btn sm primary" data-act="legacy">L'ajouter à mon compte</button></div></section>` : ''}
      <section class="section"><div class="section-head"><h2>Personnalisation</h2><span class="muted small">Enregistré dès que tu cliques</span></div>
        <div class="card">
          <form class="field name-form" data-form="name"><label for="acc-name">Prénom ou pseudo</label>
            <div class="btn-row"><input class="input" id="acc-name" name="name" value="${esc(u.name)}" maxlength="30" required style="max-width:280px"><button class="btn sm" type="submit">Renommer</button></div></form>
          ${prefsForm(u.prefs)}
        </div></section>
      <section class="section"><div class="grid g2">
        <form class="card" data-form="password"><h3>Changer de mot de passe</h3>
          <div class="field"><label for="pw-cur">Mot de passe actuel</label><input class="input" id="pw-cur" name="current" type="password" autocomplete="current-password" required></div>
          <div class="field"><label for="pw-new">Nouveau mot de passe</label><input class="input" id="pw-new" name="next" type="password" autocomplete="new-password" minlength="6" required></div>
          <button class="btn sm" type="submit">Changer</button></form>
        <form class="card danger-zone" data-form="delete"><h3>Supprimer mon compte</h3>
          <p class="muted small">Efface le compte et toute sa progression (sessions, niveau, révisions). Exporte-la d'abord depuis la page Profil si tu veux la garder.</p>
          <div class="field"><label for="del-pw">Mot de passe pour confirmer</label><input class="input" id="del-pw" name="password" type="password" autocomplete="current-password" required></div>
          <button class="btn sm danger" type="submit">Supprimer définitivement</button></form>
      </div></section>`);
  };

  const say = (text, ok = true) => {
    msg = { text, ok };
    draw();
  };

  const onClick = async (e) => {
    const change = prefFromClick(e);
    try {
      if (change) {
        await updateUser({ prefs: change });
        msg = null;
        draw();
        return;
      }
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'logout') {
        await logout();
        clearSessionStore();
        location.hash = '#/connexion';
      }
      if (act === 'legacy') {
        importLegacy();
        say('Progression ajoutée à ton compte.');
      }
    } catch (err) {
      say(err.message, false);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const kind = e.target.dataset.form;
    try {
      if (kind === 'name') {
        await updateUser({ name: f.get('name') });
        say('Prénom mis à jour.');
      }
      if (kind === 'password') {
        await changePassword(f.get('current'), f.get('next'));
        say('Mot de passe changé.');
      }
      if (kind === 'delete') {
        if (!confirm('Supprimer ton compte et toute ta progression ? C\'est définitif.')) return;
        await deleteAccount(f.get('password'));
        clearSessionStore();
        location.hash = '#/connexion';
      }
    } catch (err) {
      say(err.message, false);
    }
  };

  root.addEventListener('click', onClick);
  root.addEventListener('submit', onSubmit);
  draw();
  return () => {
    root.removeEventListener('click', onClick);
    root.removeEventListener('submit', onSubmit);
  };
}
