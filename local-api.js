// Version iPad (hors ligne) : les mêmes adresses que l'API du serveur (lib/api.js), mais tout reste dans
// l'appareil (localStorage). Aucun serveur, aucun envoi : le compte et la progression vivent sur l'iPad.
//   traderquiz.local.accounts   { users: [{ id, username, name, salt, hash, createdAt, lastLoginAt, prefs }] }
//   traderquiz.local.session    id du compte connecté
//   traderquiz.local.p.<id>     progression du compte
import { blankProgress, mergeProgress, normalizeProgress } from './merge.js';

const ACCOUNTS = 'traderquiz.local.accounts';
const SESSION = 'traderquiz.local.session';
const progKey = (id) => `traderquiz.local.p.${id}`;

const COLORS = ['emerald', 'blue', 'amber', 'violet', 'rose', 'cyan'];
const GOALS = ['prop', 'rentable', 'macro', 'bases'];
const FOCUS = ['both', 'macro', 'pa'];
const DAILY = [5, 10, 15, 20, 30];
const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,23}$/;
const MAX_FAILS = 5;
const LOCK_MS = 30_000;
const fails = new Map();

export class LocalError extends Error {
  constructor(status, message, field) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

const ls = globalThis.localStorage;

function read(key, fallback) {
  try {
    const raw = ls.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    ls.setItem(key, JSON.stringify(value));
  } catch {
    throw new LocalError(507, 'La mémoire de l\'iPad réservée au quiz est pleine. Exporte ta progression puis supprime de vieilles sessions.');
  }
}

const db = () => {
  const d = read(ACCOUNTS, null);
  return d && Array.isArray(d.users) ? d : { users: [] };
};
const persist = (d) => write(ACCOUNTS, d);

const defaultPrefs = () => ({ color: 'emerald', goal: null, focus: 'both', dailyGoal: 10, onboarded: false });

function cleanPrefs(patch, current = defaultPrefs()) {
  const p = { ...current };
  if (!patch || typeof patch !== 'object') return p;
  if (COLORS.includes(patch.color)) p.color = patch.color;
  if (patch.goal === null || GOALS.includes(patch.goal)) p.goal = patch.goal;
  if (FOCUS.includes(patch.focus)) p.focus = patch.focus;
  if (DAILY.includes(Number(patch.dailyGoal))) p.dailyGoal = Number(patch.dailyGoal);
  if (typeof patch.onboarded === 'boolean') p.onboarded = patch.onboarded;
  return p;
}

function cleanName(name) {
  const n = String(name ?? '').replace(/\s+/g, ' ').trim();
  if (!n) throw new LocalError(400, 'Indique ton prénom ou ton pseudo.', 'name');
  if (n.length > 30) throw new LocalError(400, 'Le prénom fait au plus 30 caractères.', 'name');
  return n;
}

function cleanUsername(username) {
  const u = String(username ?? '').trim().toLowerCase();
  if (!USERNAME_RE.test(u)) {
    throw new LocalError(400, 'L\'identifiant fait 3 à 24 caractères : lettres sans accent, chiffres, point, tiret ou tiret bas.', 'username');
  }
  return u;
}

function checkPassword(pw) {
  if (typeof pw !== 'string' || pw.length < 6) throw new LocalError(400, 'Le mot de passe fait au moins 6 caractères.', 'password');
  if (pw.length > 200) throw new LocalError(400, 'Mot de passe trop long.', 'password');
}

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const unhex = (s) => new Uint8Array(s.match(/../g).map((h) => parseInt(h, 16)));

async function derive(pw, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 150_000 }, key, 256));
}

async function hashPassword(pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { salt: hex(salt), hash: await derive(pw, salt) };
}

async function passwordMatches(user, pw) {
  if (typeof pw !== 'string') return false;
  return (await derive(pw, unhex(user.salt))) === user.hash;
}

const publicUser = (u) => ({ id: u.id, username: u.username, name: u.name, createdAt: u.createdAt, prefs: u.prefs });

function getProgress(id) {
  return normalizeProgress(read(progKey(id), null) || blankProgress());
}

/** Enregistre la progression tout de suite (aussi utilisé quand l'app passe en arrière-plan). */
export function saveProgressNow(id, incoming, replace = false) {
  const next = replace ? normalizeProgress(incoming) : mergeProgress(getProgress(id), incoming);
  write(progKey(id), next);
  return next;
}

function currentUser(d = db()) {
  const id = ls.getItem(SESSION);
  return (id && d.users.find((u) => u.id === id)) || null;
}

export async function localApi(method, path, body = {}) {
  const route = `${method} ${path}`;
  const d = db();

  if (route === 'GET /api/accounts') {
    return { accounts: d.users.map((u) => ({ username: u.username, name: u.name, color: u.prefs?.color || 'emerald' })) };
  }
  if (route === 'POST /api/signup') {
    const u = cleanUsername(body.username);
    const n = cleanName(body.name);
    checkPassword(body.password);
    if (d.users.some((x) => x.username === u)) throw new LocalError(409, 'Cet identifiant est déjà pris sur cet iPad.', 'username');
    const user = {
      id: hex(crypto.getRandomValues(new Uint8Array(8))),
      username: u,
      name: n,
      ...(await hashPassword(body.password)),
      createdAt: Date.now(),
      lastLoginAt: Date.now(),
      prefs: defaultPrefs(),
    };
    d.users.push(user);
    persist(d);
    const progress = body.progress ? saveProgressNow(user.id, body.progress, true) : getProgress(user.id);
    ls.setItem(SESSION, user.id);
    return { user: publicUser(user), progress };
  }
  if (route === 'POST /api/login') {
    const u = String(body.username ?? '').trim().toLowerCase();
    const now = Date.now();
    const f = fails.get(u);
    if (f && f.count >= MAX_FAILS && now - f.at < LOCK_MS) {
      throw new LocalError(429, `Trop d'essais. Réessaie dans ${Math.ceil((LOCK_MS - (now - f.at)) / 1000)} secondes.`);
    }
    const user = d.users.find((x) => x.username === u);
    if (!user || !(await passwordMatches(user, body.password))) {
      fails.set(u, { count: f && now - f.at < LOCK_MS ? f.count + 1 : 1, at: now });
      throw new LocalError(401, 'Identifiant ou mot de passe incorrect.');
    }
    fails.delete(u);
    user.lastLoginAt = now;
    persist(d);
    ls.setItem(SESSION, user.id);
    return { user: publicUser(user), progress: getProgress(user.id) };
  }
  if (route === 'POST /api/logout') {
    ls.removeItem(SESSION);
    return { ok: true };
  }

  const user = currentUser(d);
  if (!user && route === 'GET /api/me') return { user: null, progress: null };
  if (!user) throw new LocalError(401, 'Connecte-toi pour continuer.');

  if (route === 'GET /api/me') return { user: publicUser(user), progress: getProgress(user.id) };
  if (route === 'PATCH /api/me') {
    if (body.name !== undefined) user.name = cleanName(body.name);
    if (body.prefs !== undefined) user.prefs = cleanPrefs(body.prefs, user.prefs);
    persist(d);
    return { user: publicUser(user) };
  }
  if (route === 'POST /api/password') {
    if (!(await passwordMatches(user, body.current))) throw new LocalError(401, 'Mot de passe actuel incorrect.', 'current');
    checkPassword(body.next);
    Object.assign(user, await hashPassword(body.next));
    persist(d);
    return { ok: true };
  }
  if (route === 'DELETE /api/me') {
    if (!(await passwordMatches(user, body.password))) throw new LocalError(401, 'Mot de passe incorrect.', 'password');
    d.users = d.users.filter((u) => u.id !== user.id);
    persist(d);
    ls.removeItem(progKey(user.id));
    ls.removeItem(SESSION);
    return { ok: true };
  }
  if (route === 'PUT /api/progress') {
    if (!body.progress || typeof body.progress !== 'object') throw new LocalError(400, 'Progression manquante.');
    return { progress: saveProgressNow(user.id, body.progress, body.replace === true), savedAt: Date.now() };
  }
  throw new LocalError(404, 'Adresse inconnue.');
}
