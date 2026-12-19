import {createDb} from './supabase.js';
// Google Login (OAuth 2.0 / OpenID Connect) — Neio.pk
// Env vars (Worker secrets/vars):
//   GOOGLE_CLIENT_ID     — Google Cloud OAuth Web client ID
//   GOOGLE_CLIENT_SECRET — usi client ka secret (secret, kabhi code mein nahi)
//   SITE_URL             — optional, e.g. https://neio.pk (na ho to request origin)
// DB: users.google_id, users.photo_url, users.plan columns chahiye (parent migration).
// Parent wiring: /auth/google* par handleGoogle(req,env,url,helpers) call karen,
// login/signup forms mein googleButton(env) insert karen.

export const googleConfigured = env => Boolean(env && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

const G_SVG = `<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true" style="flex:none"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>`;

// Login/signup form ke liye button. Client ID set na ho to kuch render nahi hota.
export function googleButton(env) {
  if (!env || !env.GOOGLE_CLIENT_ID) return '';
  return `<a href="/auth/google" style="display:flex;align-items:center;justify-content:center;gap:11px;width:100%;box-sizing:border-box;padding:13px 18px;margin:0 0 18px;background:#fff;color:#0B2A4A;border:1.5px solid #d7e0ea;border-radius:12px;font:700 15.5px Inter,system-ui,sans-serif;text-decoration:none;box-shadow:0 2px 10px rgba(11,42,74,.07)">${G_SVG}Continue with Google</a>
<div style="display:flex;align-items:center;gap:12px;margin:0 0 18px;color:#7d8ea3;font-size:13px"><span style="flex:1;height:1px;background:#e2e9f1"></span>or with email<span style="flex:1;height:1px;background:#e2e9f1"></span></div>`;
}

const STATE_COOKIE = 'neio_gstate';
const stateCookie = v => `${STATE_COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`;
const clearStateCookie = `${STATE_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

// Do Set-Cookie headers ke liye direct Response (helpers.redirect object leta hai).
function redirectCookies(to, cookies) {
  const h = new Headers({ location: to });
  for (const c of cookies) h.append('set-cookie', c);
  return new Response(null, { status: 302, headers: h });
}

// helpers = {redirect, sha256, randHex, hashPassword, createSession, sessionCookie, esc, layout}
export async function handleGoogle(req, env, url, helpers) {
  const { redirect, randHex, hashPassword, createSession, touchLogin, sessionCookie } = helpers;
  const path = url.pathname;
  if (path !== '/auth/google' && path !== '/auth/google/callback') return null;

  const errTo = msg => redirect('/login?err=' + encodeURIComponent(msg));
  if (!googleConfigured(env)) return errTo('Google login is not set up yet.');

  const base = (env.SITE_URL || url.origin).replace(/\/+$/, '');
  const redirectUri = base + '/auth/google/callback';

  // ---- Step 1: Google par bhejen ----
  if (path === '/auth/google') {
    const state = randHex(32);
    const auth = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    auth.searchParams.set('client_id', env.GOOGLE_CLIENT_ID);
    auth.searchParams.set('redirect_uri', redirectUri);
    auth.searchParams.set('response_type', 'code');
    auth.searchParams.set('scope', 'openid email profile');
    auth.searchParams.set('state', state);
    auth.searchParams.set('prompt', 'select_account');
    return redirectCookies(auth.toString(), [stateCookie(state)]);
  }

  // ---- Step 2: Callback ----
  const db = createDb(env);
  const fail = msg => redirectCookies('/login?err=' + encodeURIComponent(msg), [clearStateCookie]);

  if (url.searchParams.get('error'))
    return fail('Google login was cancelled. Please try again or log in with email.');

  const code = url.searchParams.get('code') || '';
  const state = url.searchParams.get('state') || '';
  const cookieState = ((req.headers.get('cookie') || '').match(new RegExp(STATE_COOKIE + '=([a-f0-9]{64})')) || [])[1] || '';
  if (!code || !state || state !== cookieState)
    return fail('Google login security check failed. Please try again.');

  // Code -> access token
  let token;
  try {
    const r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });
    token = await r.json().catch(() => null);
    if (!r.ok || !token || !token.access_token) throw new Error('token');
  } catch {
    return fail('Could not connect to Google. Please try again in a little while.');
  }

  // Token -> profile
  let prof;
  try {
    const r = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { authorization: 'Bearer ' + token.access_token },
    });
    prof = await r.json().catch(() => null);
    if (!r.ok || !prof || !prof.sub || !prof.email) throw new Error('userinfo');
  } catch {
    return fail('Could not load your Google profile. Please try again.');
  }
  if (prof.email_verified !== true)
    return fail('This Google account email is not verified. Please verify your email in Google first.');

  const googleId = String(prof.sub);
  const email = String(prof.email).trim().toLowerCase();
  const name = String(prof.name || email.split('@')[0]).slice(0, 60);
  const photo = String(prof.picture || '').slice(0, 500);

  // User dhunden: pehle google_id, phir email (purana email account link ho jayega)
  let user = await db.prepare('SELECT * FROM users WHERE google_id=?').bind(googleId).first().catch(() => null);
  if (!user) user = await db.prepare('SELECT * FROM users WHERE email=?').bind(email).first();

  let userId;
  if (user) {
    userId = user.id;
    const newPhoto = user.photo_url ? user.photo_url : photo;
    if (user.google_id !== googleId || newPhoto !== (user.photo_url || '')) {
      await db.prepare('UPDATE users SET google_id=?, photo_url=? WHERE id=?')
        .bind(googleId, newPhoto, user.id).run().catch(() => {});
    }
  } else {
    // Naya account: random password (user ko maloom nahi, Google hi login hai;
    // baad mein profile se password set kar sakta hai)
    const salt = randHex(16);
    const passHash = await hashPassword(randHex(32), salt);
    try {
      const r = await db.prepare(
        "INSERT INTO users(name,email,pass_hash,salt,role,plan,photo_url,google_id) VALUES(?,?,?,?,?,'free',?,?)")
        .bind(name, email, passHash, salt, email===String(env.ADMIN_EMAIL||'fazalfiverr@gmail.com').trim().toLowerCase()?'admin':'user', photo, googleId).run();
      userId = r.meta.last_row_id;
    } catch {
      // Migration (plan/photo_url/google_id) abhi na lagi ho to basic insert
      const r = await db.prepare('INSERT INTO users(name,email,pass_hash,salt,role) VALUES(?,?,?,?,?)')
        .bind(name, email, passHash, salt, email===String(env.ADMIN_EMAIL||'fazalfiverr@gmail.com').trim().toLowerCase()?'admin':'user').run();
      userId = r.meta.last_row_id;
    }
  }

  let role = user?.role;
  if (email===String(env.ADMIN_EMAIL||'fazalfiverr@gmail.com').trim().toLowerCase() && role!=='admin') { await db.prepare("UPDATE users SET role='admin' WHERE id=?").bind(userId).run().catch(()=>{}); role='admin'; }
  if (touchLogin) await touchLogin(db, userId); const t = await createSession(db, userId);
  return redirectCookies(role==='admin'?'/admin':'/dashboard', [sessionCookie(t), clearStateCookie]);
}
