// Auth: PBKDF2 WebCrypto, session cookie, CSRF, rate limiting
const enc=new TextEncoder();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
export const randHex=(n=32)=>hex(crypto.getRandomValues(new Uint8Array(n)));
export async function sha256(s){return hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));}
// 100k iterations (pehle 10k tha — brute-force ke liye kamzor). Purane hashes
// verifyPassword se legacy 10k par bhi verify hote hain aur login par rehash ho jate hain.
export const PBKDF2_ITERATIONS=100000;
const LEGACY_ITERATIONS=10000;
export async function hashPassword(pw,salt,iterations=PBKDF2_ITERATIONS){
  const key=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations},key,256);
  return hex(bits);
}
export function timingSafeEqual(a,b){
  a=String(a??''); b=String(b??'');
  let diff=a.length^b.length;
  const n=Math.max(a.length,b.length);
  for(let i=0;i<n;i++) diff|=(a.charCodeAt(i%n||0)||0)^(b.charCodeAt(i%n||0)||0);
  return diff===0&&a.length===b.length;
}
// Returns {ok, legacy}: legacy=true matlab hash purane 10k iterations se bana tha,
// caller login success par naye salt+hash se rehash kar de.
export async function verifyPassword(pw,salt,expected){
  if(!salt||!expected) return {ok:false,legacy:false};
  if(timingSafeEqual(await hashPassword(pw,salt),expected)) return {ok:true,legacy:false};
  if(timingSafeEqual(await hashPassword(pw,salt,LEGACY_ITERATIONS),expected)) return {ok:true,legacy:true};
  return {ok:false,legacy:false};
}
export async function touchLogin(db,userId){
  // last_login_at column migration ke baad aata hai; na ho to login na ruke.
  try{ await db.prepare("UPDATE users SET last_login_at=datetime('now') WHERE id=?").bind(userId).run(); }catch(e){}
}
// Remember me: tick = 30 din, untick = 1 din. DB expiry aur cookie Max-Age
// hamesha ek jitne rakho, warna ek tab purani session par atka reh sakta hai.
export const SESSION_MAX_AGE_REMEMBER=30*24*60*60;
export const SESSION_MAX_AGE_SHORT=24*60*60;
export const sessionMaxAge=remember=>remember?SESSION_MAX_AGE_REMEMBER:SESSION_MAX_AGE_SHORT;
export async function createSession(db,userId,remember=true){
  const token=randHex(32);
  const days=remember?30:1;
  await db.prepare(`INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,datetime('now','+${days} days'))`)
    .bind(await sha256(token),userId).run();
  return token;
}
export async function currentUser(db,req){
  const m=(req.headers.get('cookie')||'').match(/neio_session=([a-f0-9]{64})/);
  if(!m)return null;
  return await db.prepare(`SELECT u.id,u.name,u.email,u.role,u.plan,u.photo_url,u.google_id FROM sessions s JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>datetime('now')`).bind(await sha256(m[1])).first();
}
export const sessionCookie=(t,remember=true)=>`neio_session=${t}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${sessionMaxAge(remember)}`;
export const clearCookie='neio_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT';
export async function csrfToken(req){const m=(req.headers.get('cookie')||'').match(/neio_session=([a-f0-9]{64})/);return sha256('csrf:'+(m?m[1]:'guest'));}
// Guest CSRF token sab ke liye ek hi hota hai (session nahi), is liye asal hifazat
// Origin check hai: cross-site POST par browser hamesha Origin bhejta hai.
// SameSite=Lax session cookie bhi cross-site POST par cookie nahi bhejti.
export function originOk(req){
  const origin=req.headers.get('origin');
  if(!origin) return true; // curl/app/native client — browser POST hamesha Origin deta hai
  try{ return new URL(origin).host===new URL(req.url).host; }catch(e){ return false; }
}
export async function checkCsrf(req,form){
  if(!originOk(req)) return false;
  return timingSafeEqual(form.get('_csrf')||'',await csrfToken(req));
}
// Rate limiting: per-isolate in-memory counter (best effort — Cloudflare par
// kai isolates ho sakte hain, is liye production mein WAF rate-limit rule bhi
// lagana chahiye: /login /signup /forgot-password /api/auth/* par).
const rlBuckets=new Map();
export function rateLimit(req,action,limit,windowMs=3600000){
  const ip=req.headers.get('cf-connecting-ip')||(req.headers.get('x-forwarded-for')||'').split(',')[0].trim()||'unknown';
  const key=action+':'+ip, now=Date.now();
  let b=rlBuckets.get(key);
  if(!b||now-b.start>=windowMs){ b={start:now,count:0}; rlBuckets.set(key,b); }
  b.count++;
  if(rlBuckets.size>5000){ for(const [k,v] of rlBuckets) if(now-v.start>=windowMs) rlBuckets.delete(k); }
  return b.count<=limit;
}
export function rateLimitKey(key,limit,windowMs=3600000){
  const now=Date.now();
  let b=rlBuckets.get(key);
  if(!b||now-b.start>=windowMs){ b={start:now,count:0}; rlBuckets.set(key,b); }
  b.count++;
  return b.count<=limit;
}
