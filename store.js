// Compte connecté et progression. La progression est enregistrée sur le compte (serveur local, dossier data/),
// avec une copie de secours dans ce navigateur tant qu'elle n'a pas été envoyée.
import { applyAnswer, isDue } from './quiz.js';
import { blankProgress as blank, mergeProgress, normalizeProgress, progressSummary } from './merge.js';
import { localApi, saveProgressNow } from './local-api.js';

/** Version iPad hors ligne (dist/, voir scripts/build-ipad.mjs) : pas de serveur, tout reste dans l'appareil. */
export const OFFLINE = globalThis.TQ_OFFLINE === true;

// profile : niveau du joueur issu du test ({ level, levels: {macro, pa}, score, scores, at, history }).
// sessions : une entrée par série terminée, avec le détail des réponses (items : id, ordre o, choix p, temps ms).
// settings.level : -1 = adapté à mon niveau, 0 = toutes difficultés, 1 à 3 = une seule difficulté.
// settings.showTerms : null = selon le niveau, sinon true / false.

/** Progression d'avant les comptes, restée dans ce navigateur. */
const LEGACY_KEY = 'traderquiz.v1';
const cacheKey = (id) => `traderquiz.u.${id}`;

let state = blank();
let user = null;
const listeners = new Set();
const userListeners = new Set();

// ---- Appels au serveur -------------------------------------------------------------------------------------------

export class ApiError extends Error {
  constructor(status, message, field) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

export async function api(method, path, body, opts = {}) {
  if (OFFLINE) {
    try {
      return await localApi(method, path, body ?? {});
    } catch (err) {
      throw new ApiError(err.status || 500, err.message || 'Erreur inattendue.', err.field);
    }
  }
  let res;
  try {
    res = await fetch(path, {
      method,
      headers: body === undefined ? {} : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'same-origin',
      ...opts,
    });
  } catch {
    throw new ApiError(0, 'Le serveur Trader Quiz ne répond pas. Relance l\'app Trader Quiz.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || 'Erreur inattendue.', data.field);
  return data;
}

// ---- Synchronisation ----------------------------------------------------------------------------------------------

let timer = null;
let inflight = null;
let dirty = false;
let replaceNext = false;
let syncState = 'saved'; // saved | saving | error

const local = {
  get(k) {
    try {
      return globalThis.localStorage?.getItem(k) ?? null;
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      globalThis.localStorage?.setItem(k, v);
    } catch {
      /* stockage plein ou indisponible : le serveur garde tout */
    }
  },
  del(k) {
    try {
      globalThis.localStorage?.removeItem(k);
    } catch {
      /* rien */
    }
  },
};

function setSync(s) {
  syncState = s;
  userListeners.forEach((fn) => fn(user, syncState));
}

export const getSyncState = () => syncState;

function schedule(ms = 500) {
  clearTimeout(timer);
  timer = setTimeout(flush, ms);
}

/** Envoie la progression au compte. Le serveur la fusionne avec ce qu'il a déjà (autre onglet, autre appareil). */
export async function flush() {
  clearTimeout(timer);
  if (inflight) {
    await inflight;
    if (!dirty) return;
  }
  if (!user || !dirty) return;
  dirty = false;
  const replace = replaceNext;
  replaceNext = false;
  const uid = user.id;
  setSync('saving');
  inflight = api('PUT', '/api/progress', { progress: state, replace })
    .then(({ progress }) => {
      if (!user || user.id !== uid) return;
      // Ce qui a pu être joué pendant l'envoi reste prioritaire ; le reste vient du serveur.
      state = mergeProgress(progress, state);
      if (!dirty) local.del(cacheKey(uid));
      setSync(dirty ? 'saving' : 'saved');
      if (dirty) schedule(200);
    })
    .catch(() => {
      dirty = true;
      replaceNext = replaceNext || replace;
      setSync('error');
      schedule(5000);
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function save() {
  listeners.forEach((fn) => fn(state));
  if (!user) return;
  dirty = true;
  local.set(cacheKey(user.id), JSON.stringify(state));
  schedule();
}

// Dernier envoi quand l'onglet se ferme.
globalThis.addEventListener?.('pagehide', () => {
  if (!user || !dirty) return;
  if (OFFLINE) {
    try {
      saveProgressNow(user.id, state, replaceNext);
      dirty = false;
      replaceNext = false;
    } catch {
      /* la copie de secours reste en place */
    }
    return;
  }
  try {
    fetch('/api/progress', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ progress: state, replace: replaceNext }),
      keepalive: true,
      credentials: 'same-origin',
    });
  } catch {
    /* la copie de secours du navigateur sera reprise à la prochaine ouverture */
  }
});

// Au retour sur l'onglet, on récupère ce qui a été joué ailleurs (autre onglet, téléphone).
globalThis.document?.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || !user || dirty || inflight) return;
  try {
    const d = await api('GET', '/api/me');
    if (!user || d.user?.id !== user.id || dirty) return;
    user = d.user;
    state = mergeProgress(state, d.progress);
    listeners.forEach((fn) => fn(state));
  } catch {
    /* hors ligne : on réessaiera */
  }
});

// ---- Compte ------------------------------------------------------------------------------------------------------

function adopt({ user: u, progress }) {
  user = u;
  state = normalizeProgress(progress);
  dirty = false;
  replaceNext = false;
  const cached = local.get(cacheKey(u.id));
  if (cached) {
    try {
      state = mergeProgress(state, JSON.parse(cached));
      dirty = true;
      schedule(50);
    } catch {
      local.del(cacheKey(u.id));
    }
  }
  setSync(dirty ? 'saving' : 'saved');
  listeners.forEach((fn) => fn(state));
}

/** Au chargement de la page : qui est connecté, et sa progression. */
export async function init() {
  try {
    const d = await api('GET', '/api/me');
    if (!d.user) throw new ApiError(401, 'Non connecté.');
    adopt(d);
  } catch (err) {
    user = null;
    state = blank();
    if (err.status === 0) throw err;
  }
}

export const getUser = () => user;
export const onUser = (fn) => userListeners.add(fn);

export function legacyProgress() {
  try {
    const raw = local.get(LEGACY_KEY);
    const p = raw ? normalizeProgress(JSON.parse(raw)) : null;
    return p && (progressSummary(p).answers || progressSummary(p).sessions) ? p : null;
  } catch {
    return null;
  }
}

export const legacySummary = () => {
  const p = legacyProgress();
  return p ? progressSummary(p) : null;
};

/** La progression d'avant les comptes a été reprise : on la met de côté pour ne pas la proposer deux fois. */
function retireLegacy() {
  const raw = local.get(LEGACY_KEY);
  if (raw) local.set(`${LEGACY_KEY}.reprise`, raw);
  local.del(LEGACY_KEY);
}

export async function signup({ username, name, password, importLegacy }) {
  const legacy = importLegacy ? legacyProgress() : null;
  const data = await api('POST', '/api/signup', { username, name, password, ...(legacy ? { progress: legacy } : {}) });
  if (legacy) retireLegacy();
  adopt(data);
  return data.user;
}

export async function login({ username, password }) {
  adopt(await api('POST', '/api/login', { username, password }));
  return user;
}

export async function logout() {
  await flush().catch(() => {});
  await api('POST', '/api/logout').catch(() => {});
  if (user && !dirty) local.del(cacheKey(user.id));
  user = null;
  state = blank();
  dirty = false;
  setSync('saved');
  listeners.forEach((fn) => fn(state));
}

export async function updateUser(patch) {
  const { user: u } = await api('PATCH', '/api/me', patch);
  user = u;
  userListeners.forEach((fn) => fn(user, syncState));
  return user;
}

export const changePassword = (current, next) => api('POST', '/api/password', { current, next });

export async function deleteAccount(password) {
  const id = user?.id;
  await api('DELETE', '/api/me', { password });
  if (id) local.del(cacheKey(id));
  user = null;
  state = blank();
  dirty = false;
  setSync('saved');
  listeners.forEach((fn) => fn(state));
}

/** Ajoute la progression restée dans ce navigateur (d'avant les comptes) au compte connecté. */
export function importLegacy() {
  const legacy = legacyProgress();
  if (!legacy || !user) return false;
  state = mergeProgress(state, legacy);
  retireLegacy();
  save();
  return true;
}

export const accountsOnThisComputer = () => api('GET', '/api/accounts').then((d) => d.accounts).catch(() => []);

// ---- Progression ------------------------------------------------------------------------------------------------

export const getState = () => state;
export const onChange = (fn) => listeners.add(fn);

export function dayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function recordAnswer(qid, ok, now = Date.now()) {
  state.answers[qid] = applyAnswer(state.answers[qid], ok, now);
  const d = dayKey(new Date(now));
  state.activity[d] = (state.activity[d] || 0) + 1;
  save();
}

export function addSession(session) {
  state.sessions.unshift(session);
  state.sessions = state.sessions.slice(0, 300);
  save();
}

export const getSession = (id) => state.sessions.find((s) => String(s.id ?? s.date) === String(id)) || null;

export function setProfile(profile) {
  state.profile = profile;
  save();
}

export function setSettings(patch) {
  state.settings = { ...state.settings, ...patch };
  save();
}

export function setDaily(daily) {
  state.daily = daily;
  save();
}

export function dueIds(now = Date.now()) {
  return Object.entries(state.answers).filter(([, a]) => isDue(a, now)).map(([id]) => id);
}

export function streak(now = new Date()) {
  const d = new Date(now);
  if (!state.activity[dayKey(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  while (state.activity[dayKey(d)]) {
    n += 1;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function exportJson() {
  return JSON.stringify({ app: 'trader-quiz', exportedAt: new Date().toISOString(), account: user?.username, ...state }, null, 2);
}

export function importJson(text) {
  const data = JSON.parse(text);
  if (!data || typeof data !== 'object' || typeof data.answers !== 'object') {
    throw new Error('Ce fichier ne contient pas une progression Trader Quiz.');
  }
  const { app, exportedAt, account, ...rest } = data;
  state = normalizeProgress(rest);
  replaceNext = true;
  save();
}

export function resetAll() {
  state = blank();
  replaceNext = true;
  save();
}
