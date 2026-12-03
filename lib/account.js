// Optional accounts (Supabase Auth, email + password) that sync your settings across devices.
// Talks to Supabase's REST endpoints directly — no SDK, no extra Vercel function. The URL and the
// public "anon" key come from /api/subscribe?config (Vercel env SUPABASE_URL / SUPABASE_ANON_KEY).
// Data lives in table public.settings (one row per user, RLS: users only see their own row).

const SESSION_KEY = 'wp:session:v1';
const SYNC_AT_KEY = 'wp:synced-at:v1';
// What follows you between devices (everything else — caches, one-time popups — stays on the device).
export const SYNC_KEYS = ['wp:unit:v1', 'wp:len:v1', 'wp:favorites:v1', 'wp:mountains:v1', 'wp:sort:v1', 'wp:view:v1', 'wp:level:v1', 'wp:theme:v1', 'wp:home:v1',
  'wp:vehicle:v1', 'wp:ft:v1', 'wp:aime:v1', 'wp:aiprefs:v1', 'wp:aidays:v1', 'wp:cam-autoplay:v1', 'snowline:prefs:v1', 'wp:passmtn:v1', 'wp:onboarded:v1', 'wp:photo:v1', 'wp:tune:v1', 'wp:intro:v1'];

let cfg = null;
async function config() {
  if (cfg) return cfg;
  const r = await fetch('/api/subscribe?config=1');
  const j = await r.json().catch(() => ({}));
  if (!j.supabaseUrl || !j.supabaseAnonKey) throw new Error('Accounts aren\'t set up yet (Supabase keys missing in Vercel).');
  cfg = { url: j.supabaseUrl.replace(/\/$/, ''), key: j.supabaseAnonKey };
  return cfg;
}
export async function accountsAvailable() { try { await config(); return true; } catch { return false; } }

const readSession = () => { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; } };
const writeSession = (s) => { try { s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s)) : localStorage.removeItem(SESSION_KEY); } catch {} };
export const currentUser = () => readSession()?.user || null;

async function authFetch(path, body, extraHeaders = {}) {
  const { url, key } = await config();
  const r = await fetch(`${url}/auth/v1/${path}`, { method: 'POST', headers: { apikey: key, 'content-type': 'application/json', ...extraHeaders }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(niceError(j));
  return j;
}
function niceError(j) {
  const m = j.error_description || j.msg || j.message || j.error || 'Something went wrong';
  if (/invalid login/i.test(m)) return 'Wrong email or password.';
  if (/already registered|already exists/i.test(m)) return 'There\'s already an account with that email — sign in instead.';
  if (/email not confirmed/i.test(m)) return 'Check your email and tap the confirmation link first.';
  if (/password should be|weak/i.test(m)) return 'Use a password with at least 8 characters.';
  return m;
}
const keep = (j) => {
  if (!j.access_token) return null;
  const s = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, user: { id: j.user?.id, email: j.user?.email, picture: j.user?.user_metadata?.avatar_url || j.user?.user_metadata?.picture || null, provider: j.user?.app_metadata?.provider || 'email' } };
  writeSession(s); return s;
};

export async function signUp(email, password) {
  const j = await authFetch('signup', { email, password, options: { email_redirect_to: location.origin } });
  return keep(j) ? 'signed-in' : 'confirm-email'; // Supabase may require the email link first
}
/** Which social sign-ins are switched on in Supabase (Authentication → Providers). */
export async function providers() {
  try { const { url, key } = await config(); const j = await (await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })).json(); return { google: !!j.external?.google, apple: !!j.external?.apple }; }
  catch { return { google: false, apple: false }; }
}
/** Sign in with Google / Apple: leaves for the provider and comes back with #access_token=… (consumeAuthRedirect). */
export async function oauth(provider) {
  const { url } = await config();
  location.href = `${url}/auth/v1/authorize?provider=${provider}&redirect_to=${encodeURIComponent(location.origin + '/')}`;
}
export async function signIn(email, password) { return keep(await authFetch('token?grant_type=password', { email, password })); }
export async function sendReset(email) { await authFetch('recover', { email, redirect_to: location.origin }); }
export async function setNewPassword(password) {
  const s = await session(); if (!s) throw new Error('Open the reset link from your email again.');
  const { url, key } = await config();
  const r = await fetch(`${url}/auth/v1/user`, { method: 'PUT', headers: { apikey: key, authorization: `Bearer ${s.access_token}`, 'content-type': 'application/json' }, body: JSON.stringify({ password }) });
  if (!r.ok) throw new Error(niceError(await r.json().catch(() => ({}))));
}
export async function signOut() {
  const s = readSession(); writeSession(null); localStorage.removeItem(SYNC_AT_KEY);
  if (s) try { const { url, key } = await config(); await fetch(`${url}/auth/v1/logout`, { method: 'POST', headers: { apikey: key, authorization: `Bearer ${s.access_token}` } }); } catch {}
}
/** Valid session, refreshed if it's about to expire. */
export async function session() {
  let s = readSession(); if (!s) return null;
  if (Date.now() > s.expires_at - 60e3) {
    try { s = keep(await authFetch('token?grant_type=refresh_token', { refresh_token: s.refresh_token })); }
    catch { writeSession(null); return null; }
  }
  return s;
}
/** Email links (confirm / password reset) come back as #access_token=…&type=… — store the session. */
export function consumeAuthRedirect() {
  const h = location.hash;
  if (!/access_token=/.test(h)) return null;
  const p = new URLSearchParams(h.slice(1));
  const s = { access_token: p.get('access_token'), refresh_token: p.get('refresh_token'), expires_at: Date.now() + (+p.get('expires_in') || 3600) * 1000, user: null };
  try { const claims = JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); s.user = { id: claims.sub, email: claims.email, picture: claims.user_metadata?.avatar_url || claims.user_metadata?.picture || null, provider: claims.app_metadata?.provider || 'email' }; } catch {}
  writeSession(s);
  history.replaceState(null, '', `${location.pathname}#/`);
  return p.get('type') || 'signup';
}

// ---------- settings sync ----------
const snapshot = () => Object.fromEntries(SYNC_KEYS.map((k) => [k, localStorage.getItem(k)]).filter(([, v]) => v != null));
async function rest(path, init = {}) {
  const s = await session(); if (!s) throw new Error('signed out');
  const { url, key } = await config();
  const r = await fetch(`${url}/rest/v1/${path}`, { ...init, headers: { apikey: key, authorization: `Bearer ${s.access_token}`, 'content-type': 'application/json', ...(init.headers || {}) } });
  if (!r.ok) throw new Error(`sync ${r.status}`);
  return r.status === 204 ? null : r.json().catch(() => null);
}
export async function pushSettings() {
  const u = currentUser(); if (!u?.id) return;
  const at = new Date().toISOString();
  await rest('settings?on_conflict=user_id', { method: 'POST', headers: { prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ user_id: u.id, data: snapshot(), updated_at: at }) });
  localStorage.setItem(SYNC_AT_KEY, at);
}
/** Pull the account's settings. Returns 'applied' if the device changed (caller should reload), 'empty' if the account has none yet. */
export async function pullSettings() {
  const u = currentUser(); if (!u?.id) return 'none';
  const rows = await rest(`settings?user_id=eq.${u.id}&select=data,updated_at`);
  const row = rows?.[0];
  if (!row) return 'empty';
  const mine = localStorage.getItem(SYNC_AT_KEY);
  if (mine && Date.parse(mine) >= Date.parse(row.updated_at)) return 'current';
  let changed = false;
  for (const k of SYNC_KEYS) {
    const v = row.data?.[k];
    if (v == null) continue;
    if (localStorage.getItem(k) !== v) { localStorage.setItem(k, v); changed = true; }
  }
  localStorage.setItem(SYNC_AT_KEY, row.updated_at);
  return changed ? 'applied' : 'current';
}
export const lastSynced = () => localStorage.getItem(SYNC_AT_KEY);

// Any change to a synced setting is pushed a couple of seconds later.
let pushTimer = 0;
export function watchSettings(onSynced) {
  const orig = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    orig.call(this, k, v);
    if (this === localStorage && SYNC_KEYS.includes(k) && currentUser()) {
      clearTimeout(pushTimer);
      pushTimer = setTimeout(() => pushSettings().then(() => onSynced?.()).catch(() => {}), 2000);
    }
  };
}
