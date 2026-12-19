import {layout,esc} from './views/layout.js';
import {home,blog,guide,toolsHub,toolsList,authForm,categoriesPage} from './views/pages.js';
import {cvCss,cvBody} from './views/cv-body.js';
import {hashPassword,randHex,sha256,createSession,currentUser,sessionCookie,clearCookie,csrfToken,checkCsrf} from './lib/auth.js';
import {handleAdmin} from './admin.js';
import {handleGoogle,googleButton} from './google.js';
import {handleDashboard} from './dashboard.js';
import {toolPage,TOOL_META} from './tools.js';
import {createDb} from './supabase.js';
import {passwordResetEmail,welcomeEmail,adminNewUserEmail} from './email.js';
import {breadcrumbSchema,itemListSchema,webAppSchema,faqSchema,parseFaqs} from './seo.js';
import {t,langFromPath} from './i18n.js';

const html=(body,status=200,headers={})=>new Response(body,{status,headers:{'content-type':'text/html;charset=utf-8',...headers}});
const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'content-type':'application/json'}});
const redirect=(to,headers={})=>new Response(null,{status:302,headers:{location:to,...headers}});
const TOOL_SLUGS=toolsList.map(t=>t.slug);
// Owner email: is email se signup/login ho to role hamesha admin (owner order 19 Dec 2026).
const OWNER_ADMIN_EMAIL='fazalfiverr@gmail.com';
const roleForEmail=(email,env)=>String(email||'').trim().toLowerCase()===String(env?.ADMIN_EMAIL||OWNER_ADMIN_EMAIL).trim().toLowerCase()?'admin':'user';

async function postsWithCat(db,where='',binds=[],limit=100){
  const r=await db.prepare(`SELECT p.*,COALESCE((SELECT c.name FROM post_categories pc JOIN categories c ON c.id=pc.category_id WHERE pc.post_id=p.id LIMIT 1),'Guide') cat_name,COALESCE((SELECT c.slug FROM post_categories pc JOIN categories c ON c.id=pc.category_id WHERE pc.post_id=p.id LIMIT 1),'uncategorized') cat_slug
    FROM posts p WHERE p.status='publish' ${where} ORDER BY p.published_at DESC LIMIT ${limit}`).bind(...binds).all();
  return r.results||[];
}

// ---- Self-seed helpers (owner ko manual SQL paste na karna pare) ----
function splitSql(sql){
  const out=[]; let cur='', inQ=false;
  for(let i=0;i<sql.length;i++){
    const c=sql[i];
    if(inQ){
      cur+=c;
      if(c==="'"){ if(sql[i+1]==="'"){cur+=sql[++i];} else inQ=false; }
    } else if(c==="'"){ inQ=true; cur+=c; }
    else if(c==='-'&&sql[i+1]==='-'){ while(i<sql.length&&sql[i]!=='\n') i++; }
    else if(c===';'){ const t=cur.trim(); if(t) out.push(t); cur=''; }
    else cur+=c;
  }
  const t=cur.trim(); if(t) out.push(t);
  return out.filter(x=>!/^(begin|commit|rollback)$/i.test(x));
}
async function tableCounts(db){
  const counts={};
  for(const t of ['posts','pages','categories','media','users','tool_data']){
    try{ const r=await db.prepare(`SELECT COUNT(*) n FROM ${t}`).first(); counts[t]=Number(r?.n??0); }
    catch(e){ counts[t]=null; }
  }
  return counts;
}
const safeArr=async(fn)=>{ try{ const r=await fn(); return Array.isArray(r)?r:[]; }catch(e){ return []; } };

export default{async fetch(req,env){
  const url=new URL(req.url); let path=url.pathname;
  if(url.hostname==='www.neio.pk'||(url.hostname==='neio.paighammarketing.workers.dev'&&!url.pathname.startsWith('/api/'))){
    url.hostname='neio.pk'; url.protocol='https:';
    return new Response(null,{status:301,headers:{location:url.toString()}});
  }
  // Urdu/Arabic versions removed (owner order): old /ur/ /ar/ URLs redirect to English.
  const _lm=path.match(/^\/(ur|ar)(\/.*)?$/);
  if(_lm){ url.pathname=_lm[2]||'/'; return new Response(null,{status:301,headers:{location:url.toString()}}); }
  const lang='en'; const T=t(lang);
  // Images: GitHub push binary nahi leta, is liye WebP base64 .txt assets mein hain; yahan decode karke serve.
  if(['/favicon-32.png','/favicon-192.png','/favicon-512.png','/apple-touch-icon.png','/favicon.ico'].includes(path)){
    const name=path==='/favicon.ico'?'favicon-32.png':path.slice(1);
    try{ const assetUrl=new URL('/images-b64/'+name+'.txt',url.origin);
      const r=env.ASSETS?await env.ASSETS.fetch(new Request(assetUrl)):await fetch(assetUrl);
      if(!r.ok) return new Response('Not found',{status:404});
      const bin=atob((await r.text()).trim()); const bytes=new Uint8Array(bin.length);
      for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
      return new Response(bytes,{headers:{'content-type':'image/png','cache-control':'public,max-age=31536000,immutable'}});
    }catch(e){ return new Response('Not found',{status:404}); }
  }
  const imgM=path.match(/^\/images\/(.+)\.(png|jpe?g)$/i);
  if(imgM) return redirect('/images-webp/'+imgM[1]+'.webp');
  if(path.startsWith('/images-webp/')&&path.endsWith('.webp')){
    const name=decodeURIComponent(path.slice('/images-webp/'.length));
    if(!/^[A-Za-z0-9._-]+\.webp$/.test(name)) return new Response('Not found',{status:404});
    try{
      const assetUrl=new URL('/images-b64/'+name+'.txt',url.origin);
      const r=env.ASSETS?await env.ASSETS.fetch(new Request(assetUrl)):await fetch(assetUrl);
      if(!r.ok) return new Response('Not found',{status:404});
      const b64=(await r.text()).trim();
      const bin=atob(b64); const bytes=new Uint8Array(bin.length);
      for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
      return new Response(bytes,{headers:{'content-type':'image/webp','cache-control':'public,max-age=31536000,immutable'}});
    }catch(e){ return new Response('Not found',{status:404}); }
  }
  const db=createDb(env); // Supabase Postgres (owner order 19 Dec 2026)
  if(path==='/style.css') return new Response(CSS,{headers:{'content-type':'text/css','cache-control':'public,max-age=86400,stale-while-revalidate=604800'}});
  const user=await currentUser(db,req).catch(()=>null);
  let settings={}; try{const sr=await db.prepare('SELECT key,value FROM settings').all(); for(const r of sr.results)settings[r.key]=r.value;}catch(e){}
  const L=o=>layout({settings,lang,path,...o});


  // ---- Status + self-seed (no manual SQL paste) ----
  if(path==='/api/admin/status'&&req.method==='GET'){
    return json({ok:true,counts:await tableCounts(db)});
  }
  if(path==='/api/admin/promote-owner'&&req.method==='POST'){
    // Sirf owner email ko admin karta hai, koi aur email/role accept nahi karta.
    const email=String(env.ADMIN_EMAIL||OWNER_ADMIN_EMAIL).trim().toLowerCase();
    const u=await db.prepare('SELECT id,email,role FROM users WHERE email=?').bind(email).first().catch(()=>null);
    if(!u) return json({ok:true,exists:false,email,note:'User abhi exist nahi karta. Is email se signup karte hi auto admin ban jayega, password signup par khud set karna hoga.'});
    if(u.role!=='admin') await db.prepare("UPDATE users SET role='admin' WHERE id=?").bind(u.id).run();
    return json({ok:true,exists:true,id:u.id,email,role:'admin'});
  }
  if(path==='/api/admin/fix-rpc'&&req.method==='POST'){
    // Live neio_query RPC purana version hai: plain INSERT ... RETURNING ko
    // FROM (insert ...) subquery mein wrap karke 'syntax error at or near INTO'
    // deta hai, is liye signup fail tha. Ye endpoint function ko schema.sql
    // wale sahi version se CREATE OR REPLACE kar deta hai (DDL else-branch se
    // execute hota hai, owner ko kuch paste nahi karna). Users 0 hon to ek
    // dafa bina key, baad mein x-seed-key lazmi.
    const counts=await tableCounts(db);
    if(counts.users>0&&(!env.SUPABASE_SERVICE_ROLE_KEY||(req.headers.get('x-seed-key')||'')!==env.SUPABASE_SERVICE_ROLE_KEY))
      return json({ok:false,error:'Unauthorized'},401);
    const steps={};
    try{
      await db.raw(`create or replace function public.neio_query(q text, params jsonb default '[]'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $func$
declare
  sql_text text := q;
  p jsonb;
  rows jsonb;
  n integer;
begin
  for p in select value from jsonb_array_elements(coalesce(params, '[]'::jsonb)) loop
    sql_text := regexp_replace(sql_text, '\\?',
      case when p = 'null'::jsonb then 'NULL'
           when jsonb_typeof(p) = 'number' then p::text
           when jsonb_typeof(p) = 'boolean' then p::text
           else quote_literal(p #>> '{}') end);
  end loop;
  if sql_text ~* '^\\s*insert\\s' and sql_text ~* 'returning\\s' then
    execute 'with _r as (' || sql_text || ') select coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) from _r t' into rows;
    return jsonb_build_object('rows', rows, 'changes', jsonb_array_length(rows));
  elsif sql_text ~* '^\\s*(select|with)\\s' then
    execute 'select coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) from (' || sql_text || ') t' into rows;
    return jsonb_build_object('rows', rows, 'changes', jsonb_array_length(rows));
  else
    execute sql_text;
    get diagnostics n = row_count;
    return jsonb_build_object('rows', '[]'::jsonb, 'changes', n);
  end if;
end;
$func$`);
      steps.replace_function={ok:true};
      await db.raw('revoke all on function public.neio_query(text, jsonb) from public, anon, authenticated');
      await db.raw('grant execute on function public.neio_query(text, jsonb) to service_role');
      steps.grants={ok:true};
    }catch(e){ steps.replace_function={ok:false,error:String(e.message||e)}; }
    if(steps.replace_function.ok){
      // Proof: asal INSERT ... RETURNING id chala kar test user delete kar do.
      const email='fixrpc-'+Date.now()+'@neio.pk'; let uid=null;
      try{
        const salt=randHex(16);
        const r=await db.prepare('INSERT INTO users(name,email,pass_hash,salt) VALUES(?,?,?,?)')
          .bind('Fix RPC Test',email,await hashPassword('Debug12345',salt),salt).run();
        uid=r.meta.last_row_id; steps.test_insert={ok:true,id:uid};
      }catch(e){ steps.test_insert={ok:false,error:String(e.message||e)}; }
      if(uid){
        try{ await db.prepare('DELETE FROM users WHERE id=?').bind(uid).run(); steps.cleanup='deleted'; }
        catch(e){ steps.cleanup_error=String(e.message||e); }
      }
    }
    return json({ok:!!steps.test_insert?.ok,steps,counts:await tableCounts(db)});
  }
  if(path==='/api/admin/debug-auth'&&req.method==='POST'){
    // Temporary signup debug: asal DB error surface karta hai. Users 0 hon to bina
    // key, warna x-seed-key lazmi. Test user bana kar delete kar deta hai.
    const counts=await tableCounts(db);
    if(counts.users>0&&(req.headers.get('x-seed-key')||'')!==env.SUPABASE_SERVICE_ROLE_KEY)
      return json({ok:false,error:'Unauthorized'},401);
    const steps={};
    try{
      const cols=await db.prepare("SELECT column_name,data_type FROM information_schema.columns WHERE table_name='users' ORDER BY ordinal_position").all();
      steps.users_columns=cols.results;
    }catch(e){ steps.users_columns_error=String(e.message||e); }
    const email='debug-'+Date.now()+'@neio.pk'; let uid=null;
    try{
      const salt=randHex(16);
      const r=await db.prepare('INSERT INTO users(name,email,pass_hash,salt) VALUES(?,?,?,?)')
        .bind('Debug User',email,await hashPassword('Debug12345',salt),salt).run();
      uid=r.meta.last_row_id; steps.insert_user={ok:true,id:uid};
    }catch(e){ steps.insert_user={ok:false,error:String(e.message||e)}; }
    if(uid){
      try{ const tok=await createSession(db,uid); steps.session={ok:true,token_len:tok.length}; }
      catch(e){ steps.session={ok:false,error:String(e.message||e)}; }
      try{ await db.prepare('DELETE FROM users WHERE id=?').bind(uid).run(); steps.cleanup='deleted'; }
      catch(e){ steps.cleanup_error=String(e.message||e); }
    }
    return json({ok:!!steps.insert_user?.ok,steps,counts:await tableCounts(db)});
  }
  if(path==='/api/admin/seed'&&req.method==='POST'){
    const given=req.headers.get('x-seed-key')||'';
    const before=await tableCounts(db);
    // First seed on an empty DB is allowed once; after that the key is required.
    if(before.posts>0&&(!env.SUPABASE_SERVICE_ROLE_KEY||given!==env.SUPABASE_SERVICE_ROLE_KEY))
      return json({ok:false,error:'Unauthorized'},401);
    if(before.posts>0&&url.searchParams.get('force')!=='1')
      return json({ok:true,already_seeded:true,counts:before});
    let statements=0, chunks=0;
    try{
      for(let part=1;part<=5;part++){
        const res=await fetch(`https://raw.githubusercontent.com/neioai/neio.pk/main/supabase/seed-parts/seed-${part}.sql`);
        if(!res.ok) return json({ok:false,error:`Seed part ${part} fetch failed (${res.status})`,counts:await tableCounts(db)},502);
        const stmts=splitSql(await res.text());
        // Batch into ~180KB DO blocks: few subrequests, each statement exact.
        let batch='';
        const flush=async()=>{
          if(!batch.trim()) return;
          await db.raw('do $neio$ begin\n'+batch+'\nend $neio$');
          chunks++;
        };
        for(const st of stmts){
          if(batch.length+st.length>180000){ await flush(); batch=''; }
          batch+=st+';\n'; statements++;
        }
        await flush();
      }
    }catch(e){
      return json({ok:false,error:String(e.message||e).slice(0,300),statements,chunks,counts:await tableCounts(db)},500);
    }
    return json({ok:true,seeded:true,statements,chunks,counts:await tableCounts(db)});
  }
  if(path==='/api/admin/seo-seed'&&req.method==='POST'){
    // SEO meta/FAQ copy + missing pages. Ek dafa bina key (jab tak about page/FAQ na hon), phir key lazmi.
    const about=await db.prepare("SELECT id FROM pages WHERE slug='about-neio'").first().catch(()=>null);
    let faqN=0; try{ faqN=Number((await db.prepare("SELECT COUNT(*) n FROM posts WHERE faq_json IS NOT NULL AND faq_json<>'' AND faq_json<>'[]'").first())?.n||0); }catch(e){}
    const given=req.headers.get('x-seed-key')||'';
    if(about&&faqN>0&&given!==env.SUPABASE_SERVICE_ROLE_KEY) return json({ok:false,error:'Unauthorized'},401);
    try{
      const res=await fetch('https://raw.githubusercontent.com/neioai/neio.pk/main/supabase/seo-update.sql');
      if(!res.ok) return json({ok:false,error:'seo-update fetch '+res.status},502);
      const stmts=splitSql(await res.text()); let batch='',chunks=0;
      const flush=async()=>{ if(!batch.trim())return; await db.raw('do $neio$ begin\n'+batch+'\nend $neio$'); chunks++; batch=''; };
      for(const st of stmts){ if(batch.length+st.length>180000) await flush(); batch+=st+';\n'; }
      await flush();
      return json({ok:true,statements:stmts.length,chunks,counts:await tableCounts(db)});
    }catch(e){ return json({ok:false,error:String(e.message||e).slice(0,300)},500); }
  }
  // ---- JSON auth (CV Maker + app) ----
  if(path==='/api/auth/me') return json({ok:true,user});
  if(['/api/auth/register','/api/auth/login','/api/auth/logout'].includes(path)&&req.method==='POST'){
    if(path==='/api/auth/logout'){
      const m=(req.headers.get('cookie')||'').match(/neio_session=([a-f0-9]{64})/);
      if(m) await db.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha256(m[1])).run().catch(()=>{});
      return new Response(JSON.stringify({ok:true}),{headers:{'content-type':'application/json','set-cookie':clearCookie}});
    }
    const b=await req.json().catch(()=>({}));
    const email=String(b.email||'').trim().toLowerCase(), pw=String(b.password||''), name=String(b.name||'').trim();
    try{
    if(path==='/api/auth/register'){
      if(!name||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||pw.length<8)
        return json({ok:false,message:'Name, a valid email and a password of at least 8 characters are required.'},400);
      const exists=await db.prepare('SELECT id FROM users WHERE email=?').bind(email).first().catch(()=>null);
      if(exists) return json({ok:false,message:'An account with this email already exists. Please login.'},400);
      const salt=randHex(16); const role=roleForEmail(email,env);
      const r=await db.prepare('INSERT INTO users(name,email,pass_hash,salt,role) VALUES(?,?,?,?,?)')
        .bind(name,email,await hashPassword(pw,salt),salt,role).run();
      const t=await createSession(db,r.meta.last_row_id);
      await welcomeEmail(env,email,name).catch(()=>{}); await adminNewUserEmail(env,email,name).catch(()=>{});
      return new Response(JSON.stringify({ok:true,user:{id:r.meta.last_row_id,name,email,role,plan:'free'}}),
        {headers:{'content-type':'application/json','set-cookie':sessionCookie(t)}});
    }
    const u=await db.prepare('SELECT * FROM users WHERE email=?').bind(email).first().catch(()=>null);
    if(!u||await hashPassword(pw,u.salt)!==u.pass_hash)
      return json({ok:false,message:'Email or password is incorrect.'},401);
    if(roleForEmail(email,env)==='admin'&&u.role!=='admin'){ await db.prepare("UPDATE users SET role='admin' WHERE id=?").bind(u.id).run().catch(()=>{}); u.role='admin'; }
    const t=await createSession(db,u.id);
    return new Response(JSON.stringify({ok:true,user:{id:u.id,name:u.name,email:u.email,role:u.role,plan:u.plan||'free'}}),
      {headers:{'content-type':'application/json','set-cookie':sessionCookie(t)}});
    }catch(e){
      console.error('auth error',path,String(e&&e.message||e));
      if(/duplicate|unique/i.test(String(e&&e.message||e)))
        return json({ok:false,message:'An account with this email already exists. Please login.'},400);
      return json({ok:false,message:'Server error. Please try again shortly.'},500);
    }
  }
  // ---- API (app + tools) ----
  if(path.startsWith('/api/')&&req.headers.get('x-api-key')){
    const k=await db.prepare('SELECT id FROM api_keys WHERE key_hash=? AND revoked=0').bind(await sha256(req.headers.get('x-api-key'))).first().catch(()=>null);
    if(!k) return json({error:'Invalid API key'},401);
    await db.prepare("UPDATE api_keys SET last_used_at=datetime('now') WHERE id=?").bind(k.id).run().catch(()=>{});
  }
  if(path==='/api/search'){const q='%'+(url.searchParams.get('q')||'').slice(0,80)+'%';
    return json({posts:await safeArr(()=>postsWithCat(db,'AND (p.title LIKE ? OR p.excerpt LIKE ?)',[q,q],20))});}
  if(path==='/api/posts') return json({posts:await safeArr(()=>postsWithCat(db,'',[],50))});
  if(path==='/api/categories'){
    const r=await db.prepare('SELECT c.*,COUNT(pc.post_id) n FROM categories c LEFT JOIN post_categories pc ON pc.category_id=c.id GROUP BY c.id ORDER BY n DESC').all();
    return json({categories:r.results});
  }
  if(path==='/api/tool-data'||path.startsWith('/api/tool-data/')){
    if(!user) return json({error:'Login required'},401);
    if(req.method==='GET'){
      const tool=url.searchParams.get('tool')||'';
      const r=await db.prepare('SELECT id,tool,name,data_json,updated_at FROM tool_data WHERE user_id=? AND (?=\'\' OR tool=?) ORDER BY updated_at DESC LIMIT 100').bind(user.id,tool,tool).all();
      return json({items:r.results});
    }
    if(req.method==='POST'){
      const b=await req.json().catch(()=>({}));
      if(!TOOL_SLUGS.includes(b.tool)) return json({error:'Unknown tool'},400);
      const data=JSON.stringify(b.data??{});
      if(data.length>200000) return json({error:'Data too large'},413);
      const cnt=await db.prepare('SELECT COUNT(*) n FROM tool_data WHERE user_id=? AND tool=?').bind(user.id,b.tool).first();
      if(!b.id&&cnt.n>=20) return json({error:'Max 20 saved per tool'},400);
      if(b.id){
        await db.prepare("UPDATE tool_data SET name=?,data_json=?,updated_at=datetime('now') WHERE id=? AND user_id=?").bind(String(b.name||'Saved').slice(0,80),data,b.id,user.id).run();
        return json({ok:true,id:b.id});
      }
      const r=await db.prepare('INSERT INTO tool_data(user_id,tool,name,data_json) VALUES(?,?,?,?)').bind(user.id,b.tool,String(b.name||'Saved').slice(0,80),data).run();
      return json({ok:true,id:r.meta.last_row_id});
    }
    if(req.method==='DELETE'){
      const id=+path.split('/').pop();
      await db.prepare('DELETE FROM tool_data WHERE id=? AND user_id=?').bind(id,user.id).run();
      return json({ok:true});
    }
  }
  if(path==='/api/cv'){ // CV save = tool-data with tool cv-maker (single system)
    url.searchParams.set('tool','cv-maker');
    return json({note:'Use /api/tool-data?tool=cv-maker'});
  }

  if(path.startsWith('/auth/google')) return handleGoogle(req,env,url,{redirect,sha256,randHex,hashPassword,createSession,sessionCookie,esc,layout:L});
  // ---- Auth pages ----
  if(['/signup','/login','/forgot-password','/reset-password'].includes(path)){
    const kind=path.slice(1)==='forgot-password'?'forgot':path.slice(1)==='reset-password'?'reset':path.slice(1);
    if(req.method==='GET') return html(authForm(kind,await csrfToken(req),url.searchParams.get('msg')||'',url.searchParams.get('err')||'',googleButton(env),settings,lang));
    const form=await req.formData();
    try{
    if(!await checkCsrf(req,form)) return html(authForm(kind,await csrfToken(req),'',lang==='ur'?'سیکیورٹی جانچ ناکام، دوبارہ کوشش کریں۔':lang==='ar'?'فشل فحص الأمان، حاول مرة أخرى.':'Security check failed. Please try again.',googleButton(env),settings,lang),400);
    const email=String(form.get('email')||'').trim().toLowerCase();
    const pw=String(form.get('password')||'');
    if(kind==='signup'){
      const name=String(form.get('name')||'').trim();
      if(!name||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||pw.length<8)
        return html(authForm(kind,await csrfToken(req),'',lang==='ur'?'نام، درست ای میل اور کم از کم 8 حروف کا پاس ورڈ لازمی ہے۔':lang==='ar'?'الاسم وبريد إلكتروني صحيح وكلمة مرور من 8 أحرف على الأقل مطلوبة.':'Name, a valid email and a password of at least 8 characters are required.',googleButton(env),settings,lang),400);
      const exists=await db.prepare('SELECT id FROM users WHERE email=?').bind(email).first();
      if(exists) return html(authForm(kind,await csrfToken(req),'',lang==='ur'?'اس ای میل سے اکاؤنٹ پہلے سے موجود ہے، لاگ اِن کریں۔':lang==='ar'?'يوجد حساب بهذا البريد الإلكتروني بالفعل. سجّل الدخول.':'An account with this email already exists. Please login.',googleButton(env),settings,lang),400);
      const salt=randHex(16); const role=roleForEmail(email,env);
      const r=await db.prepare('INSERT INTO users(name,email,pass_hash,salt,role) VALUES(?,?,?,?,?)')
        .bind(name,email,await hashPassword(pw,salt),salt,role).run();
      const t=await createSession(db,r.meta.last_row_id);
      await welcomeEmail(env,email,name).catch(()=>{}); await adminNewUserEmail(env,email,name).catch(()=>{});
      return redirect(role==='admin'?'/admin':'/dashboard',{'set-cookie':sessionCookie(t)});
    }
    if(kind==='login'){
      const u=await db.prepare('SELECT * FROM users WHERE email=?').bind(email).first();
      if(!u||await hashPassword(pw,u.salt)!==u.pass_hash)
        return html(authForm(kind,await csrfToken(req),'',lang==='ur'?'ای میل یا پاس ورڈ غلط ہے۔':lang==='ar'?'البريد الإلكتروني أو كلمة المرور غير صحيحة.':'Email or password is incorrect.',googleButton(env),settings,lang),401);
      if(roleForEmail(email,env)==='admin'&&u.role!=='admin'){ await db.prepare("UPDATE users SET role='admin' WHERE id=?").bind(u.id).run().catch(()=>{}); u.role='admin'; }
      const t=await createSession(db,u.id);
      return redirect(u.role==='admin'?'/admin':'/dashboard',{'set-cookie':sessionCookie(t)});
    }
    if(kind==='forgot'){
      const u=await db.prepare('SELECT id FROM users WHERE email=?').bind(email).first();
      if(u){
        const token=randHex(32);
        await db.prepare("INSERT INTO password_resets(token_hash,user_id,expires_at) VALUES(?,?,datetime('now','+1 hour'))")
          .bind(await sha256(token),u.id).run();
        await passwordResetEmail(env,email,token).catch(()=>{}); // Resend, link kabhi response mein nahi
      }
      return redirect('/forgot-password?msg='+encodeURIComponent(lang==='ur'?'اگر اس ای میل سے اکاؤنٹ موجود ہے تو ری سیٹ لنک بھیج دیا گیا ہے۔':lang==='ar'?'إذا كان هناك حساب بهذا البريد الإلكتروني فقد تم إرسال رابط إعادة التعيين.':'If an account exists with this email, a reset link has been sent.'));
    }
    if(kind==='reset'){
      const token=url.searchParams.get('token')||String(form.get('token')||'');
      const row=await db.prepare("SELECT * FROM password_resets WHERE token_hash=? AND used=0 AND expires_at>datetime('now')")
        .bind(await sha256(token)).first();
      if(!row||pw.length<8) return html(authForm(kind,await csrfToken(req),'',lang==='ur'?'لنک ختم ہو گیا ہے یا پاس ورڈ چھوٹا ہے۔':lang==='ar'?'انتهت صلاحية الرابط أو كلمة المرور قصيرة.':'The link has expired or the password is too short.',googleButton(env),settings,lang),400);
      const salt=randHex(16);
      await db.prepare('UPDATE users SET pass_hash=?,salt=? WHERE id=?').bind(await hashPassword(pw,salt),salt,row.user_id).run();
      await db.prepare('UPDATE password_resets SET used=1 WHERE token_hash=?').bind(await sha256(token)).run();
      return redirect('/login?msg='+encodeURIComponent(lang==='ur'?'پاس ورڈ تبدیل ہو گیا، لاگ اِن کریں۔':lang==='ar'?'تم تغيير كلمة المرور، سجّل الدخول.':'Password changed. Please login.'));
    }
    }catch(e){
      console.error('auth form error',kind,String(e&&e.message||e));
      return html(authForm(kind,await csrfToken(req),'',lang==='ur'?'سرور میں خرابی، کچھ دیر بعد دوبارہ کوشش کریں۔':lang==='ar'?'خطأ في الخادم. حاول مرة أخرى بعد قليل.':'Server error. Please try again shortly.',googleButton(env),settings,lang),500);
    }
  }
  if(path==='/logout'){
    const m=(req.headers.get('cookie')||'').match(/neio_session=([a-f0-9]{64})/);
    if(m) await db.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha256(m[1])).run();
    return redirect('/',{'set-cookie':clearCookie});
  }

  // ---- User panel ----
  if(path.startsWith('/dashboard')) return handleDashboard(req,env,url,user,{html,redirect,layout:L,esc,csrfToken,checkCsrf,hashPassword,randHex,toolsList,clearCookie,sha256});
  // ---- Admin panel ----
  if(path.startsWith('/admin')){
    const r=await handleAdmin(req,env,url,user,{html,json,redirect,layout:L,esc,csrfToken,checkCsrf,sha256,randHex,settings,toolsList});
    if(r) return r;
  }
  if(path.startsWith('/media/')&&env.MEDIA){
    const obj=await env.MEDIA.get(decodeURIComponent(path.slice(7)));
    if(!obj) return html('Not found',404);
    return new Response(obj.body,{headers:{'content-type':obj.httpMetadata?.contentType||'application/octet-stream','cache-control':'public,max-age=31536000,immutable'}});
  }
  if(path==='/wp-login.php'||path==='/wp-admin'||path.startsWith('/wp-admin/')) return redirect('/login');
  // ---- Public pages ----
  if(path==='/' ){
    const posts=await safeArr(()=>postsWithCat(db,'',[],37));
    const cats=await safeArr(async()=>(await db.prepare('SELECT c.*,COUNT(pc.post_id) n FROM categories c LEFT JOIN post_categories pc ON pc.category_id=c.id GROUP BY c.id HAVING COUNT(pc.post_id)>0 ORDER BY n DESC').all()).results);
    return html(home(posts,cats,user,settings||{},url.searchParams.get('msg')||'',lang));
  }
  if(path==='/blog'||path==='/blog/') return html(blog(await safeArr(()=>postsWithCat(db)),user,settings||{},lang==='ur'?'تمام ویزا اور نوکریوں کی گائیڈز':lang==='ar'?'كل أدلة التأشيرات والوظائف':'All Visa & Jobs Guides','Free visa and jobs guides for Pakistanis.','https://neio.pk/blog/',lang));
  if(path==='/categories'||path==='/categories/'){
    const cats=await safeArr(async()=>(await db.prepare('SELECT c.*,COUNT(pc.post_id) n FROM categories c LEFT JOIN post_categories pc ON pc.category_id=c.id GROUP BY c.id ORDER BY n DESC').all()).results);
    return html(categoriesPage(cats,user,settings,lang));
  }
  const catM=path.match(/^\/category\/([a-z0-9-]+)\/?$/);
  if(catM){
    const c=await db.prepare('SELECT * FROM categories WHERE slug=?').bind(catM[1]).first();
    if(!c) return html(L({title:'Not Found | Neio',user,body:`<section class="block"><div class="wrap"><h2 class="sec">${lang==='ur'?'زمرہ نہیں ملا':lang==='ar'?'التصنيف غير موجود':'Category not found'}</h2></div></section>`}),404);
    const posts=await postsWithCat(db,'AND p.id IN (SELECT post_id FROM post_categories WHERE category_id=?)',[c.id]);
    return html(blog(posts,user,settings,c.name+' '+T.guidesWord,c.description||('Free '+c.name+' guides for Pakistanis with fees, documents and official sources.'),'https://neio.pk/category/'+c.slug+'/',lang));
  }
  if(path==='/tools'||path==='/tools/'||path==='/all-tools'||path==='/all-tools/') return html(toolsHub(user,settings,lang));
  if(path==='/search'){
    const raw=(url.searchParams.get('q')||'').slice(0,80);
    const q='%'+raw+'%';
    const results=await safeArr(()=>postsWithCat(db,'AND (p.title LIKE ? OR p.excerpt LIKE ?)',[q,q]));
    return html(blog(results,user,settings||{},raw?(T.search+': '+raw):T.search,'','https://neio.pk/search',lang));
  }
  if(path==='/cv-maker'||path==='/cv-maker/'){
    // Guest: 2 templates; login: saare unlock — v4 tool /api/auth/me se check karta hai, save /api/tool-data?tool=cv-maker
    return html(L({title:'CV Maker Pakistan: Free Online CV Builder | Neio',
      desc:'Free CV maker Pakistan tool. 22 templates, 2 free for guests, all unlocked with a free account. PDF download.',
      user,canonical:'https://neio.pk/cv-maker/',schema:[webAppSchema({slug:'cv-maker',name:'CV Maker Pakistan',desc:'Free online CV builder with 22 templates and PDF download.'}),breadcrumbSchema([{name:'Home',url:'/'},{name:'Free Tools',url:'/all-tools/'},{name:'CV Maker',url:'/cv-maker/'}])],
      body:`<style>${cvCss}</style><script>window.NEIO_USER=${JSON.stringify(user)};<\/script>${cvBody}`}));
  }
  if(path==='/sitemap.xml'){
    const posts=await safeArr(async()=>(await db.prepare("SELECT slug,updated_at FROM posts WHERE status='publish' ORDER BY updated_at DESC").all()).results);
    const cats=await safeArr(async()=>(await db.prepare("SELECT slug FROM categories").all()).results);
    const entries=[['',null],['blog/',null],['categories/',null],['all-tools/',null],['cv-maker/',null],
      ['about-neio/',null],['contact/',null],['privacy-policy/',null],['disclaimer/',null],['stay-safe-from-fake-agents/',null],
      ...TOOL_SLUGS.filter(x=>x!=='cv-maker').map(x=>[x+'/',null]),
      ...cats.map(c=>['category/'+c.slug+'/',null]),
      ...posts.map(p=>[p.slug+'/',p.updated_at?String(p.updated_at).slice(0,10):null])];
    const seen=new Set(); const urls=entries.filter(([u])=>!seen.has(u)&&seen.add(u));
    return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`+
      urls.map(([u,d])=>`<url><loc>https://neio.pk/${u}</loc>${d?`<lastmod>${d}</lastmod>`:''}</url>`).join('')+'</urlset>',
      {headers:{'content-type':'application/xml','cache-control':'public,max-age=3600'}});
  }
  if(path==='/robots.txt'){
    if(settings.indexing_on==='0') return new Response('User-agent: *\nDisallow: /\n',{headers:{'content-type':'text/plain'}});
    const ai=['GPTBot','OAI-SearchBot','ChatGPT-User','ClaudeBot','Claude-Web','anthropic-ai','PerplexityBot','Perplexity-User','Google-Extended','Applebot-Extended','CCBot','Meta-ExternalAgent','Bytespider','Amazonbot','cohere-ai','YouBot','Diffbot','Timpibot','Omgilibot','FacebookBot','Applebot','Bingbot','DuckDuckBot'];
    const body=['User-agent: *','Allow: /','Disallow: /admin','Disallow: /dashboard','Disallow: /api/','',
      ...ai.flatMap(b=>['User-agent: '+b,'Allow: /','']),
      'Sitemap: https://neio.pk/sitemap.xml','# AI summary: https://neio.pk/llms.txt',''].join('\n');
    return new Response(body,{headers:{'content-type':'text/plain','cache-control':'public,max-age=86400,stale-while-revalidate=604800'}});
  }
  if(path==='/llms-full.txt'){
    const posts=await safeArr(()=>postsWithCat(db,'',[],100));
    const strip=h=>String(h||'').replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<style[\s\S]*?<\/style>/gi,'')
      .replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
    const lines=['# Neio.pk — Full Content for AI Assistants','',
      '> Free visa guides, jobs guides and free tools for Pakistanis, based on official sources. No agents, no visa promises. Contact: contact@neio.pk',''];
    for(const p of posts){
      lines.push('## '+p.title,'','URL: https://neio.pk/'+p.slug+'/','Category: '+(p.cat_name||'Guide'),'',
        strip(p.content_html).slice(0,6000),'','---','');
    }
    lines.push('## Free Tools','',...toolsList.map(t=>`- [${t.name}](https://neio.pk/${t.slug}/): ${t.desc}`),'');
    return new Response(lines.join('\n'),{headers:{'content-type':'text/plain;charset=utf-8','cache-control':'public,max-age=3600'}});
  }
  if(path==='/llms.txt'){
    const posts=await safeArr(()=>postsWithCat(db,'',[],100));
    const lines=['# Neio.pk','',
      '> Free visa guides, jobs guides and free tools for Pakistanis. Every guide is based on official sources, with fees, documents and step-by-step routes. No agents, no visa promises. Contact: contact@neio.pk','',
      '## Guides','',
      ...posts.map(p=>`- [${p.title}](https://neio.pk/${p.slug}/): ${(p.meta_description||p.excerpt||'').slice(0,160)}`),
      '','## Free Tools','',
      ...toolsList.map(t=>`- [${t.name}](https://neio.pk/${t.slug}/): ${t.desc}`),
      '','## Key Pages','',
      '- [All Guides](https://neio.pk/blog/)','- [Categories](https://neio.pk/categories/)',
      '- [About Neio](https://neio.pk/about-neio/)','- [Contact](https://neio.pk/contact/)',
      '- [Stay Safe from Fake Agents](https://neio.pk/stay-safe-from-fake-agents/)','- [Full content for AI](https://neio.pk/llms-full.txt)',''];
    return new Response(lines.join('\n'),{headers:{'content-type':'text/plain;charset=utf-8','cache-control':'public,max-age=3600'}});
  }
  // Guide / page by slug (existing URLs)
  const slug=path.replace(/^\/|\/$/g,'');
  if(/^[a-z0-9-]+$/.test(slug)){
    const p=await db.prepare('SELECT * FROM posts WHERE slug=? AND status=\'publish\'').bind(slug).first();
    if(p){
      const latest=await safeArr(()=>postsWithCat(db,'',[],6));
      const related=await safeArr(()=>postsWithCat(db,'AND p.id IN (SELECT post_id FROM post_categories WHERE category_id IN (SELECT category_id FROM post_categories WHERE post_id=?)) AND p.id<>?',[p.id,p.id],5));
      const categories=await safeArr(async()=>(await db.prepare('SELECT c.*,COUNT(pc.post_id) n FROM categories c LEFT JOIN post_categories pc ON pc.category_id=c.id GROUP BY c.id HAVING COUNT(pc.post_id)>0 ORDER BY n DESC').all()).results);
      const pc=await db.prepare('SELECT c.name FROM post_categories pc JOIN categories c ON c.id=pc.category_id WHERE pc.post_id=? LIMIT 1').bind(p.id).first().catch(()=>null);
      return html(guide(p,user,settings,{latest,related,categories,lang,cat_name:pc?.name||''}));
    }
    const pg=await db.prepare("SELECT * FROM pages WHERE slug=? AND COALESCE(status,'publish')='publish'").bind(slug).first();
    if(pg){
      if(TOOL_META[slug]){
        const cfg=await db.prepare('SELECT * FROM tools_config WHERE slug=?').bind(slug).first().catch(()=>null);
        return html(toolPage({slug,page:pg,user,layout:L,esc,toolConfig:cfg||{enabled:1},lang}));
      }
      const faqs=parseFaqs(pg.faq_json);
      const hasH1=/<h1[\s>]/i.test(pg.content_html||'');
      return html(L({title:pg.meta_title||pg.title,desc:pg.meta_description,user,canonical:'https://neio.pk/'+slug+'/',
        schema:[breadcrumbSchema([{name:'Home',url:'/'},{name:pg.title,url:'/'+slug+'/'}]),...(faqs.length?[faqSchema(faqs)]:[])],
        body:`<div class="wrap"><article class="guide">${hasH1?'':`<h1>${esc(pg.title)}</h1>`}${pg.content_html}</article></div>`}));
    }
  }
  return html(L({title:'Page Not Found | Neio',user,noindex:true,body:`<section class="block"><div class="wrap notfound"><div class="code">4<span>0</span>4</div><h1 class="sec">${esc(T.notFound)}</h1><p class="sub">${esc(T.notFoundText)}</p><form class="searchbar" action="/search"><input name="q" type="search" aria-label="Search guides" placeholder="${esc(T.searchPh2)}"><button class="btn">${esc(T.search)}</button></form><p style="margin-top:24px"><a class="btn" href="/blog/">${esc(T.allGuides)}</a> <a class="btn ghost" href="/">${esc(T.home)}</a></p></div></section>`}),404);
}};
import CSS from './views/style.js';
