// Auth: PBKDF2 WebCrypto, session cookie, CSRF
const enc=new TextEncoder();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
export const randHex=(n=32)=>hex(crypto.getRandomValues(new Uint8Array(n)));
export async function sha256(s){return hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));}
export async function hashPassword(pw,salt){
  const key=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:100000},key,256);
  return hex(bits);
}
export async function createSession(db,userId){
  const token=randHex(32);
  await db.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,datetime('now','+30 days'))")
    .bind(await sha256(token),userId).run();
  return token;
}
export async function currentUser(db,req){
  const m=(req.headers.get('cookie')||'').match(/neio_session=([a-f0-9]{64})/);
  if(!m)return null;
  return await db.prepare(`SELECT u.id,u.name,u.email,u.role,u.plan,u.photo_url,u.google_id FROM sessions s JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>datetime('now')`).bind(await sha256(m[1])).first();
}
export const sessionCookie=t=>`neio_session=${t}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`;
export const clearCookie='neio_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
export async function csrfToken(req){const m=(req.headers.get('cookie')||'').match(/neio_session=([a-f0-9]{64})/);return sha256('csrf:'+(m?m[1]:'guest'));}
export async function checkCsrf(req,form){return form.get('_csrf')===await csrfToken(req);}
// Rate limit note: production mein KV counter per IP+action (login 20/hr, register 10/hr, reset 5/hr).
