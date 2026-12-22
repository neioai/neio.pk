import {layout,esc} from './views/layout.js';
import {home,blog,guide,toolsHub,toolsList,authForm,categoriesPage,sanitizeContent,aboutPage} from './views/pages.js';
import {cvCss,cvBody,cvSeoCss,cvSeoHtml,cvFaqs} from './views/cv-body.js';
import {hashPassword,verifyPassword,randHex,sha256,createSession,touchLogin,currentUser,sessionCookie,clearCookie,csrfToken,checkCsrf,originOk,rateLimit,rateLimitKey,timingSafeEqual} from './lib/auth.js';
import {handleAdmin} from './admin.js';
import {handleGoogle,googleButton} from './google.js';
import {handleDashboard} from './dashboard.js';
import {toolPage,TOOL_META} from './tools.js';
import {BUILTIN_TOOL_PAGES} from './new-tools.js';
import {createDb} from './supabase.js';
import {passwordResetEmail,welcomeEmail,adminNewUserEmail,contactFormEmail,contactReplyEmail} from './email.js';
import {publishTurkeyGuide,turkeyGuideLive,publishMalaysiaGuide,malaysiaGuideLoaded,publishThailandGuide,thailandGuideLoaded,publishItalyGuide,italyGuideLoaded,publishJapanGuide,japanGuideLoaded,publishBankGuide,bankGuideLoaded,publishGulfCvGuide,gulfCvGuideLoaded,promoteScheduled,heroFaqFixDone,applyHeroFaqFix} from './lib/publish.js';
import {breadcrumbSchema,itemListSchema,webAppSchema,faqSchema,parseFaqs} from './seo.js';
import {t,langFromPath} from './i18n.js';
import {shouldTrackPageview,recordPageview} from './analytics.js';

const html=(body,status=200,headers={})=>new Response(body,{status,headers:{'content-type':'text/html;charset=utf-8',...headers}});
const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'content-type':'application/json'}});
const redirect=(to,headers={})=>new Response(null,{status:302,headers:{location:to,...headers}});
const TOOL_SLUGS=toolsList.map(t=>t.slug);
const likeEscape=q=>String(q).replace(/[\\%_]/g,c=>'\\'+c);
const slimPost=p=>({id:p.id,slug:p.slug,title:p.title,excerpt:p.excerpt,featured_image:p.featured_image,
  meta_description:p.meta_description,published_at:p.published_at,updated_at:p.updated_at,
  cat_name:p.cat_name,cat_slug:p.cat_slug,url:'https://neio.pk/'+p.slug+'/'});
const SECURITY_HEADERS={
  'x-content-type-options':'nosniff',
  'x-frame-options':'DENY',
  'referrer-policy':'strict-origin-when-cross-origin',
  'permissions-policy':'camera=(), microphone=(), geolocation=(), payment=()',
  'strict-transport-security':'max-age=31536000',
  'content-security-policy':"default-src 'self'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' https: data: blob:; connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com; frame-src 'self' about:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
};
function withSecurityHeaders(res,path){
  const h=new Headers(res.headers);
  for(const [k,v] of Object.entries(SECURITY_HEADERS)) if(!h.has(k)) h.set(k,v);
  // Cache policy (19 Dec 2026): login state har tab mein ek jaisa rahe.
  // - API + auth/private pages: kabhi store nahi.
  // - HTML: private + har dafa revalidate (header user ke hisab se badalta hai).
  // - Static assets (versioned CSS/images/fonts): lamba immutable cache.
  // - sitemap/robots/llms apni public policy khud set karte hain.
  const type=(h.get('content-type')||'').toLowerCase();
  const isApi=path.startsWith('/api/');
  const isPrivate=/^(\/admin|\/dashboard|\/login|\/signup|\/forgot-password|\/reset-password|\/logout|\/auth\/google)(\/|$)/.test(path);
  const isStatic=/\.(?:css|js|mjs|png|jpe?g|webp|avif|gif|svg|ico|woff2?|ttf|otf)$/i.test(path)
    ||path.startsWith('/images-webp/')||path.startsWith('/media/');
  const isPublicText=['/sitemap.xml','/robots.txt','/llms.txt','/llms-full.txt'].includes(path);
  if(isApi||isPrivate||h.has('set-cookie')){
    h.set('cache-control','private, no-store, max-age=0, must-revalidate');
    h.set('pragma','no-cache');
  }else if(isStatic){
    h.set('cache-control','public, max-age=31536000, immutable');
  }else if(type.includes('text/html')){
    h.set('cache-control','private, no-cache, max-age=0, must-revalidate');
  }else if(!isPublicText&&!h.has('cache-control')){
    h.set('cache-control','private, no-cache, max-age=0, must-revalidate');
  }
  if(isApi||isPrivate||type.includes('text/html')){
    const vary=new Set((h.get('vary')||'').split(',').map(x=>x.trim()).filter(Boolean));
    vary.add('Cookie'); h.set('vary',[...vary].join(', '));
  }
  return new Response(res.body,{status:res.status,statusText:res.statusText,headers:h});
}
// Owner email: is email se signup/login ho to role hamesha admin (owner order 19 Dec 2026).
const OWNER_ADMIN_EMAIL='fazalfiverr@gmail.com';
const roleForEmail=(email,env)=>String(email||'').trim().toLowerCase()===String(env?.ADMIN_EMAIL||OWNER_ADMIN_EMAIL).trim().toLowerCase()?'admin':'user';

async function postsWithCat(db,where='',binds=[],limit=100){
  const r=await db.prepare(`SELECT p.*,COALESCE((SELECT c.name FROM post_categories pc JOIN categories c ON c.id=pc.category_id WHERE pc.post_id=p.id LIMIT 1),'Guide') cat_name,COALESCE((SELECT c.slug FROM post_categories pc JOIN categories c ON c.id=pc.category_id WHERE pc.post_id=p.id LIMIT 1),'uncategorized') cat_slug
    FROM posts p WHERE p.status='publish' ${where} ORDER BY p.published_at DESC LIMIT ${Math.max(1,Math.min(200,parseInt(limit,10)||100))}`).bind(...binds).all();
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
// Scheduled publish + Turkey auto-publish. Isolate-level throttle: promote
// har 60s, Turkey check jab tak live na ho har 5 min, live ho jaye to band.
let _maintAt=0,_turkeyAt=0,_turkeyDone=false,_malaysiaAt=0,_malaysiaDone=false,_thailandAt=0,_thailandDone=false;
const _guideState={};
async function loadGuideOnce(env,db,key,loaded,publish){
  const st=_guideState[key]||(_guideState[key]={at:0,done:false});
  if(env['AUTO_PUBLISH_'+key]!=='1'||st.done||Date.now()-st.at<=300000) return;
  st.at=Date.now();
  if(await loaded(db).catch(()=>false)) st.done=true;
  else { const r=await publish(db).catch(e=>({ok:false,error:String(e?.message||e)}));
    if(r.ok) st.done=true; else console.error(key.toLowerCase()+' load failed:',r.error||'unknown'); }
}
async function runMaintenance(db,env){
  const now=Date.now();
  // Malaysia full content pehle load, phir promote (9 AM ke baad deploy ho to bhi live).
  if(env.AUTO_PUBLISH_MALAYSIA==='1'&&!_malaysiaDone&&now-_malaysiaAt>300000){
    _malaysiaAt=now;
    if(await malaysiaGuideLoaded(db).catch(()=>false)) _malaysiaDone=true;
    else { const r=await publishMalaysiaGuide(db).catch(e=>({ok:false,error:String(e?.message||e)}));
      if(r.ok) _malaysiaDone=true; else console.error('malaysia load failed:',r.error||'unknown'); }
  }
  if(env.AUTO_PUBLISH_THAILAND==='1'&&!_thailandDone&&now-_thailandAt>300000){
    _thailandAt=now;
    if(await thailandGuideLoaded(db).catch(()=>false)) _thailandDone=true;
    else { const r=await publishThailandGuide(db).catch(e=>({ok:false,error:String(e?.message||e)}));
      if(r.ok) _thailandDone=true; else console.error('thailand load failed:',r.error||'unknown'); }
  }
  await loadGuideOnce(env,db,'ITALY',italyGuideLoaded,publishItalyGuide);
  await loadGuideOnce(env,db,'JAPAN',japanGuideLoaded,publishJapanGuide);
  await loadGuideOnce(env,db,'BANK',bankGuideLoaded,publishBankGuide);
  await loadGuideOnce(env,db,'GULF_CV',gulfCvGuideLoaded,publishGulfCvGuide);
  // Hero/FAQ fix: guides loaded hon tab bhi ek dafa apply (state check se done).
  await loadGuideOnce(env,db,'HERO_FIX',heroFaqFixDone,applyHeroFaqFix);
  if(now-_maintAt>60000){ _maintAt=now; await promoteScheduled(db).catch(()=>{}); }
  if(env.AUTO_PUBLISH_TURKEY==='1'&&!_turkeyDone&&now-_turkeyAt>300000){
    _turkeyAt=now;
    if(await turkeyGuideLive(db).catch(()=>false)) _turkeyDone=true;
    else { const r=await publishTurkeyGuide(db).catch(e=>({ok:false,error:String(e?.message||e)}));
      if(r.ok) _turkeyDone=true; else console.error('turkey auto-publish failed:',r.error||'unknown'); }
  }
}

export default{async fetch(req,env,ctx){
  const url=new URL(req.url);
  if(!['GET','HEAD','OPTIONS'].includes(req.method)&&!originOk(req))
    return withSecurityHeaders(json({ok:false,error:'Cross-site request blocked'},403),url.pathname);
  const res=withSecurityHeaders(await handle(req,env,url),url.pathname);
  // Apna analytics: public HTML pageview record (bots alag flag ke sath).
  // Admin ki apni visits count nahi hotin. waitUntil se page slow nahi hota;
  // local test mein ctx nahi hota, wahan await taake assertion foran check ho.
  if(shouldTrackPageview(req,url.pathname,res)){
    const task=(async()=>{
      const db=createDb(env);
      let userId=null;
      if((req.headers.get('cookie')||'').includes('neio_session=')){
        const u=await currentUser(db,req).catch(()=>null);
        if(u?.role==='admin') return;
        userId=u?.id??null;
      }
      await recordPageview(db,env,req,url,userId);
    })().catch(e=>console.error('analytics record failed:',String(e?.message||e)));
    if(ctx?.waitUntil) ctx.waitUntil(task); else await task;
  }
  return res;
}};
async function handle(req,env,url){
  let path=url.pathname;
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
  // Maintenance (throttled per isolate): scheduled posts waqt par publish +
  // Turkey guide auto-publish deploy ke baad pehli request par
  // (AUTO_PUBLISH_TURKEY=1 var). Dono idempotent hain, fail hon to page
  // phir bhi chalta hai aur agle minute dobara try hota hai.
  if(!path.startsWith('/images')&&!path.startsWith('/media-db/')&&path!=='/style.css') await runMaintenance(db,env).catch(()=>{});
  // Admin uploaded images (R2 off): database media.url data URL se serve.
  const mediaDbM=path.match(/^\/media-db\/(\d+)$/);
  if(mediaDbM){
    try{
      const row=await db.prepare('SELECT url FROM media WHERE id=?').bind(+mediaDbM[1]).first();
      const dm=String(row?.url||'').match(/^data:image\/(jpeg|png|webp|gif);base64,([A-Za-z0-9+/]+={0,2})$/);
      if(!dm) return new Response('Not found',{status:404});
      const bin=atob(dm[2]); const bytes=new Uint8Array(bin.length);
      for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
      return new Response(bytes,{headers:{'content-type':'image/'+dm[1],'cache-control':'public,max-age=31536000,immutable','content-security-policy':"default-src 'none'; sandbox",'x-content-type-options':'nosniff'}});
    }catch(e){ return new Response('Not found',{status:404}); }
  }
  if(path==='/style.css') return new Response(CSS,{headers:{'content-type':'text/css','cache-control':'public,max-age=31536000,immutable'}});
  const publicApi=['/api/posts','/api/categories','/api/search','/sitemap.xml','/llms.txt','/llms-full.txt'].includes(path);
  const user=publicApi?null:await currentUser(db,req).catch(()=>null);
  let settings={};
  if(!publicApi){ try{const sr=await db.prepare('SELECT key,value FROM settings').all(); for(const r of sr.results)settings[r.key]=r.value;}catch(e){} }
  const L=o=>layout({settings,lang,path,...o});


  // ---- Status + self-seed (no manual SQL paste) ----
  // Sab /api/admin/* locked: admin session ya x-seed-key header (SUPABASE_SERVICE_ROLE_KEY).
  const adminApiOk=()=>user?.role==='admin'||(!!env.SUPABASE_SERVICE_ROLE_KEY&&timingSafeEqual(req.headers.get('x-seed-key')||'',env.SUPABASE_SERVICE_ROLE_KEY));
  if(path.startsWith('/api/admin/')&&!adminApiOk()) return json({ok:false,error:'Unauthorized'},401);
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
    // Admin session ya x-seed-key lazmi (upar /api/admin/* lock).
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
  out_text text := '';
  params_arr jsonb := coalesce(params, '[]'::jsonb);
  p jsonb;
  rows jsonb;
  n integer;
  i integer := 1;
  pidx integer := 1;
  ch text;
  in_q boolean := false;
begin
  while i <= length(sql_text) loop
    ch := substr(sql_text, i, 1);
    if in_q then
      out_text := out_text || ch;
      if ch = '''' then
        if substr(sql_text, i + 1, 1) = '''' then
          out_text := out_text || '''';
          i := i + 2;
          continue;
        end if;
        in_q := false;
      end if;
      i := i + 1;
      continue;
    end if;
    if ch = '''' then
      in_q := true;
      out_text := out_text || ch;
      i := i + 1;
      continue;
    end if;
    if ch = '?' and pidx <= jsonb_array_length(params_arr) then
      p := params_arr -> (pidx - 1);
      pidx := pidx + 1;
      out_text := out_text || case
        when p = 'null'::jsonb then 'NULL'
        when jsonb_typeof(p) = 'number' then p::text
        when jsonb_typeof(p) = 'boolean' then p::text
        else quote_literal(p #>> '{}') end;
      i := i + 1;
      continue;
    end if;
    out_text := out_text || ch;
    i := i + 1;
  end loop;
  sql_text := out_text;
  if sql_text ~* '^\s*insert\s' and sql_text ~* 'returning\s' then
    execute 'with _r as (' || sql_text || ') select coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) from _r t' into rows;
    return jsonb_build_object('rows', rows, 'changes', jsonb_array_length(rows));
  elsif sql_text ~* '^\s*(select|with)\s' then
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
      await db.raw('alter table public.users add column if not exists last_login_at timestamptz');
      steps.last_login_migration={ok:true};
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
    // Temporary signup debug: asal DB error surface karta hai. Admin session ya
    // x-seed-key lazmi. Test user bana kar delete kar deta hai.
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
    const before=await tableCounts(db);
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
    // SEO meta/FAQ copy + missing pages. Admin session ya x-seed-key lazmi.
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
  if(path==='/api/admin/publish-turkey'&&req.method==='POST'){
    // Turkey visit visa guide publish (19 Dec 2026). Admin session ya x-seed-key lazmi.
    // Admin panel mein ek-click button bhi hai (/admin/publish-turkey), aur
    // AUTO_PUBLISH_TURKEY=1 se deploy ke baad khud bhi publish ho jata hai.
    try{
      const r=await publishTurkeyGuide(db);
      if(r.ok) _turkeyDone=true;
      return json({...r,counts:await tableCounts(db)});
    }catch(e){ return json({ok:false,error:String(e.message||e).slice(0,300)},500); }
  }
  if(path==='/api/admin/publish-malaysia'&&req.method==='POST'){
    try{
      const r=await publishMalaysiaGuide(db);
      if(r.ok){ _malaysiaDone=true; await promoteScheduled(db).catch(()=>{}); }
      return json({...r,counts:await tableCounts(db)});
    }catch(e){ return json({ok:false,error:String(e.message||e).slice(0,300)},500); }
  }
  if(path==='/api/admin/publish-thailand'&&req.method==='POST'){
    try{
      const r=await publishThailandGuide(db);
      if(r.ok){ _thailandDone=true; await promoteScheduled(db).catch(()=>{}); }
      return json({...r,counts:await tableCounts(db)});
    }catch(e){ return json({ok:false,error:String(e.message||e).slice(0,300)},500); }
  }
  const _guideEndpoints={'/api/admin/publish-italy':publishItalyGuide,'/api/admin/publish-japan':publishJapanGuide,'/api/admin/publish-bank':publishBankGuide,'/api/admin/publish-gulf-cv':publishGulfCvGuide};
  if(_guideEndpoints[path]&&req.method==='POST'){
    try{
      const r=await _guideEndpoints[path](db);
      if(r.ok) await promoteScheduled(db).catch(()=>{});
      return json({...r,counts:await tableCounts(db)});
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
    const email=String(b.email||'').trim().toLowerCase().slice(0,254), pw=String(b.password||''), name=String(b.name||'').trim().slice(0,60);
    if(path==='/api/auth/register'&&!rateLimit(req,'register',10))
      return json({ok:false,message:'Too many attempts. Please try again later.'},429);
    if(path==='/api/auth/login'&&(!rateLimit(req,'login',20)||!rateLimitKey('login-email:'+email,10)))
      return json({ok:false,message:'Too many attempts. Please try again later.'},429);
    if(pw.length>200) return json({ok:false,message:'Password is too long.'},400);
    try{
    if(path==='/api/auth/register'){
      if(!name||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||pw.length<8)
        return json({ok:false,message:'Name, a valid email and a password of at least 8 characters are required.'},400);
      const exists=await db.prepare('SELECT id FROM users WHERE email=?').bind(email).first().catch(()=>null);
      if(exists) return json({ok:false,message:'An account with this email already exists. Please login.'},400);
      const salt=randHex(16); const role=roleForEmail(email,env);
      const r=await db.prepare('INSERT INTO users(name,email,pass_hash,salt,role) VALUES(?,?,?,?,?)')
        .bind(name,email,await hashPassword(pw,salt),salt,role).run();
      await touchLogin(db,r.meta.last_row_id); const t=await createSession(db,r.meta.last_row_id);
      await welcomeEmail(env,email,name).catch(()=>{}); await adminNewUserEmail(env,email,name).catch(()=>{});
      return new Response(JSON.stringify({ok:true,user:{id:r.meta.last_row_id,name,email,role,plan:'free'}}),
        {headers:{'content-type':'application/json','set-cookie':sessionCookie(t)}});
    }
    const u=await db.prepare('SELECT * FROM users WHERE email=?').bind(email).first().catch(()=>null);
    const vfy=u?await verifyPassword(pw,u.salt,u.pass_hash):{ok:false};
    if(!u||!vfy.ok)
      return json({ok:false,message:'Email or password is incorrect.'},401);
    if(vfy.legacy){ const ns=randHex(16); await db.prepare('UPDATE users SET pass_hash=?,salt=? WHERE id=?').bind(await hashPassword(pw,ns),ns,u.id).run().catch(()=>{}); }
    if(roleForEmail(email,env)==='admin'&&u.role!=='admin'){ await db.prepare("UPDATE users SET role='admin' WHERE id=?").bind(u.id).run().catch(()=>{}); u.role='admin'; }
    await touchLogin(db,u.id); const remember=b.remember===true||b.remember===1||b.remember==='1'||b.remember==='true'; const t=await createSession(db,u.id,remember);
    return new Response(JSON.stringify({ok:true,user:{id:u.id,name:u.name,email:u.email,role:u.role,plan:u.plan||'free'}}),
      {headers:{'content-type':'application/json','set-cookie':sessionCookie(t,remember)}});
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
  const apiCache={}; // API responses central policy se private/no-store hote hain
  if(path==='/api/search'){const q='%'+likeEscape((url.searchParams.get('q')||'').slice(0,80))+'%';
    const posts=await safeArr(()=>postsWithCat(db,"AND (p.title LIKE ? ESCAPE '\\' OR p.excerpt LIKE ? ESCAPE '\\')",[q,q],20));
    return new Response(JSON.stringify({posts:posts.map(slimPost)}),{headers:{'content-type':'application/json',...apiCache}});}
  if(path==='/api/posts'){
    const posts=await safeArr(()=>postsWithCat(db,'',[],50));
    return new Response(JSON.stringify({posts:posts.map(slimPost)}),{headers:{'content-type':'application/json',...apiCache}});}
  if(path==='/api/categories'){
    const r=await db.prepare('SELECT c.*,COUNT(pc.post_id) n FROM categories c LEFT JOIN post_categories pc ON pc.category_id=c.id GROUP BY c.id ORDER BY n DESC').all();
    return new Response(JSON.stringify({categories:r.results}),{headers:{'content-type':'application/json',...apiCache}});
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
        const id=parseInt(b.id,10);
        if(!Number.isInteger(id)||id<=0) return json({error:'Invalid id'},400);
        const r=await db.prepare("UPDATE tool_data SET name=?,data_json=?,updated_at=datetime('now') WHERE id=? AND user_id=?").bind(String(b.name||'Saved').slice(0,80),data,id,user.id).run();
        if(!r.meta.changes) return json({error:'Saved item not found'},404);
        return json({ok:true,id});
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

  if(path.startsWith('/auth/google')) return handleGoogle(req,env,url,{redirect,sha256,randHex,hashPassword,createSession,touchLogin,sessionCookie,esc,layout:L});
  // ---- Auth pages ----
  if(['/signup','/login','/forgot-password','/reset-password'].includes(path)){
    const kind=path.slice(1)==='forgot-password'?'forgot':path.slice(1)==='reset-password'?'reset':path.slice(1);
    if(req.method==='GET'&&user&&(kind==='login'||kind==='signup'))
      return redirect(user.role==='admin'?'/admin':'/dashboard');
    if(req.method==='GET') return html(authForm(kind,await csrfToken(req),url.searchParams.get('msg')||'',url.searchParams.get('err')||'',googleButton(env),settings,lang,url.searchParams.get('token')||''));
    const form=await req.formData();
    try{
    if(!await checkCsrf(req,form)) return html(authForm(kind,await csrfToken(req),'',lang==='ur'?'سیکیورٹی جانچ ناکام، دوبارہ کوشش کریں۔':lang==='ar'?'فشل فحص الأمان، حاول مرة أخرى.':'Security check failed. Please try again.',googleButton(env),settings,lang),400);
    const email=String(form.get('email')||'').trim().toLowerCase().slice(0,254);
    const pw=String(form.get('password')||'');
    const rlLimit=kind==='signup'?10:kind==='forgot'?5:kind==='login'?20:10;
    if(!rateLimit(req,kind,rlLimit)||(kind==='login'&&!rateLimitKey('login-email:'+email,10))||(kind==='forgot'&&!rateLimitKey('forgot-email:'+email,3)))
      return html(authForm(kind,await csrfToken(req),'','Too many attempts. Please try again later.',googleButton(env),settings,lang,String(form.get('token')||'')),429);
    if(pw.length>200) return html(authForm(kind,await csrfToken(req),'','Password is too long.',googleButton(env),settings,lang,String(form.get('token')||'')),400);
    if(kind==='signup'){
      const name=String(form.get('name')||'').trim().slice(0,60);
      if(!name||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||pw.length<8)
        return html(authForm(kind,await csrfToken(req),'',lang==='ur'?'نام، درست ای میل اور کم از کم 8 حروف کا پاس ورڈ لازمی ہے۔':lang==='ar'?'الاسم وبريد إلكتروني صحيح وكلمة مرور من 8 أحرف على الأقل مطلوبة.':'Name, a valid email and a password of at least 8 characters are required.',googleButton(env),settings,lang),400);
      const exists=await db.prepare('SELECT id FROM users WHERE email=?').bind(email).first();
      if(exists) return html(authForm(kind,await csrfToken(req),'',lang==='ur'?'اس ای میل سے اکاؤنٹ پہلے سے موجود ہے، لاگ اِن کریں۔':lang==='ar'?'يوجد حساب بهذا البريد الإلكتروني بالفعل. سجّل الدخول.':'An account with this email already exists. Please login.',googleButton(env),settings,lang),400);
      const salt=randHex(16); const role=roleForEmail(email,env);
      const r=await db.prepare('INSERT INTO users(name,email,pass_hash,salt,role) VALUES(?,?,?,?,?)')
        .bind(name,email,await hashPassword(pw,salt),salt,role).run();
      await touchLogin(db,r.meta.last_row_id); const t=await createSession(db,r.meta.last_row_id);
      await welcomeEmail(env,email,name).catch(()=>{}); await adminNewUserEmail(env,email,name).catch(()=>{});
      return redirect(role==='admin'?'/admin':'/dashboard',{'set-cookie':sessionCookie(t)});
    }
    if(kind==='login'){
      const u=await db.prepare('SELECT * FROM users WHERE email=?').bind(email).first();
      const vfy=u?await verifyPassword(pw,u.salt,u.pass_hash):{ok:false};
      if(!u||!vfy.ok)
        return html(authForm(kind,await csrfToken(req),'',lang==='ur'?'ای میل یا پاس ورڈ غلط ہے۔':lang==='ar'?'البريد الإلكتروني أو كلمة المرور غير صحيحة.':'Email or password is incorrect.',googleButton(env),settings,lang),401);
      if(vfy.legacy){ const ns=randHex(16); await db.prepare('UPDATE users SET pass_hash=?,salt=? WHERE id=?').bind(await hashPassword(pw,ns),ns,u.id).run().catch(()=>{}); }
      if(roleForEmail(email,env)==='admin'&&u.role!=='admin'){ await db.prepare("UPDATE users SET role='admin' WHERE id=?").bind(u.id).run().catch(()=>{}); u.role='admin'; }
      await touchLogin(db,u.id); const remember=form.get('remember')==='1'; const t=await createSession(db,u.id,remember);
      return redirect(u.role==='admin'?'/admin':'/dashboard',{'set-cookie':sessionCookie(t,remember)});
    }
    if(kind==='forgot'){
      const u=await db.prepare('SELECT id FROM users WHERE email=?').bind(email).first();
      if(u){
        await db.prepare('DELETE FROM password_resets WHERE user_id=?').bind(u.id).run().catch(()=>{});
        const token=randHex(32);
        await db.prepare("INSERT INTO password_resets(token_hash,user_id,expires_at) VALUES(?,?,datetime('now','+1 hour'))")
          .bind(await sha256(token),u.id).run();
        const sentReset=await passwordResetEmail(env,email,token).catch(e=>({ok:false,error:String(e&&e.message||e)})); if(!sentReset.ok) console.error('password reset email not sent:',sentReset.error||sentReset.status||'unknown'); // link kabhi response mein nahi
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
      await db.prepare('DELETE FROM password_resets WHERE user_id=?').bind(row.user_id).run().catch(()=>{});
      await db.prepare('DELETE FROM sessions WHERE user_id=?').bind(row.user_id).run().catch(()=>{});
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

  // ---- Contact form (real, Resend se contact@neio.pk par) ----
  if((path==='/contact'||path==='/contact/')&&req.method==='POST'){
    const form=await req.formData().catch(()=>new FormData());
    if(!await checkCsrf(req,form)) return redirect('/contact/?err='+encodeURIComponent('Security check failed. Please try again.'));
    if(String(form.get('website')||'')) return redirect('/contact/?msg='+encodeURIComponent('Thank you. Your message has been sent.')); // honeypot
    if(!rateLimit(req,'contact',5)) return redirect('/contact/?err='+encodeURIComponent('Too many messages. Please email contact@neio.pk directly.'));
    const cname=String(form.get('name')||'').trim().slice(0,80);
    const cemail=String(form.get('email')||'').trim().toLowerCase().slice(0,254);
    const cmessage=String(form.get('message')||'').trim().slice(0,4000);
    if(!cname||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cemail)||cmessage.length<10)
      return redirect('/contact/?err='+encodeURIComponent('Please enter your name, a valid email and a message (at least 10 characters).'));
    const sent=await contactFormEmail(env,{name:cname,email:cemail,message:cmessage}).catch(()=>({ok:false}));
    if(!sent.ok) return redirect('/contact/?err='+encodeURIComponent('Message could not be sent right now. Please email contact@neio.pk directly.'));
    await contactReplyEmail(env,{name:cname,email:cemail}).catch(()=>{}); // branded auto-reply user ko
    return redirect('/contact/?msg='+encodeURIComponent('Thank you. Your message has been sent — we reply by email.'));
  }
  // ---- User panel ----
  if(path.startsWith('/dashboard')) return handleDashboard(req,env,url,user,{html,redirect,layout:L,esc,csrfToken,checkCsrf,hashPassword,verifyPassword,randHex,toolsList,clearCookie,sha256});
  // ---- Admin panel ----
  if(path.startsWith('/admin')){
    const r=await handleAdmin(req,env,url,user,{html,json,redirect,layout:L,esc,csrfToken,checkCsrf,sha256,randHex,settings,toolsList});
    if(r) return r;
  }
  if(path.startsWith('/media/')&&env.MEDIA){
    const obj=await env.MEDIA.get(decodeURIComponent(path.slice(7)));
    if(!obj) return html('Not found',404);
    return new Response(obj.body,{headers:{'content-type':obj.httpMetadata?.contentType||'application/octet-stream','cache-control':'public,max-age=31536000,immutable','content-security-policy':"default-src 'none'; sandbox"}});
  }
  if(path==='/wp-login.php'||path==='/wp-admin'||path.startsWith('/wp-admin/')) return redirect('/login');
  // ---- Public pages ----
  if(path==='/' ){
    const [posts,cats]=await Promise.all([
      safeArr(()=>postsWithCat(db,'',[],37)),
      safeArr(async()=>(await db.prepare("SELECT c.*,COUNT(pc.post_id) n FROM categories c LEFT JOIN post_categories pc ON pc.category_id=c.id WHERE c.slug<>'uncategorized' GROUP BY c.id HAVING COUNT(pc.post_id)>0 ORDER BY n DESC").all()).results),
    ]);
    return html(home(posts,cats,user,settings||{},url.searchParams.get('msg')||'',lang));
  }
  if(path==='/blog'||path==='/blog/') return html(blog(await safeArr(()=>postsWithCat(db)),user,settings||{},lang==='ur'?'تمام ویزا اور نوکریوں کی گائیڈز':lang==='ar'?'كل أدلة التأشيرات والوظائف':'All Visa & Jobs Guides','Free visa and jobs guides for Pakistanis.','https://neio.pk/blog/',lang));
  if(path==='/categories'||path==='/categories/'){
    const cats=await safeArr(async()=>(await db.prepare("SELECT c.*,COUNT(pc.post_id) n FROM categories c LEFT JOIN post_categories pc ON pc.category_id=c.id WHERE c.slug<>'uncategorized' GROUP BY c.id HAVING COUNT(pc.post_id)>0 ORDER BY n DESC").all()).results);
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
    const q='%'+likeEscape(raw)+'%';
    const results=await safeArr(()=>postsWithCat(db,"AND (p.title LIKE ? ESCAPE '\\' OR p.excerpt LIKE ? ESCAPE '\\')",[q,q]));
    return html(blog(results,user,settings||{},raw?(T.search+': '+raw):T.search,'','https://neio.pk/search',lang));
  }
  if(path==='/cv-maker'||path==='/cv-maker/'){
    const cvCfg=await db.prepare('SELECT enabled FROM tools_config WHERE slug=?').bind('cv-maker').first().catch(()=>null);
    if(cvCfg&&(cvCfg.enabled===0||cvCfg.enabled==='0'))
      return html(L({title:'CV Maker | Neio',user,noindex:true,canonical:'https://neio.pk/cv-maker/',body:'<section class="block"><div class="wrap" style="text-align:center"><h1 class="sec">CV Maker is under maintenance</h1><p class="sub">Please check back soon, or use our other free tools.</p><p><a class="btn" href="/all-tools/">See Free Tools</a></p></div></section>'}));
    // Guest: 2 templates; login: saare unlock — v4 tool /api/auth/me se check karta hai, save /api/tool-data?tool=cv-maker
    return html(L({title:'Free CV Maker Pakistan – CV Format, Templates & PDF | Neio',
      desc:'Make a free CV online in Pakistan: fresher, Gulf, teacher and driver CV formats, 22 templates (2 free for guests), ATS tips and PDF download on mobile.',
      user,canonical:'https://neio.pk/cv-maker/',schema:[webAppSchema({slug:'cv-maker',name:'CV Maker Pakistan',desc:'Free online CV builder with 22 templates and PDF download.'}),breadcrumbSchema([{name:'Home',url:'/'},{name:'Free Tools',url:'/all-tools/'},{name:'CV Maker',url:'/cv-maker/'}]),faqSchema(cvFaqs)],
      body:`<style>${cvCss}${user?'':cvSeoCss}</style><script>window.NEIO_USER=${JSON.stringify(user).replace(/</g,'\\u003c')};<\/script>${cvBody}${user?'':cvSeoHtml}`}));
  }
  if(path==='/sitemap.xml'){
    const posts=await safeArr(async()=>(await db.prepare("SELECT slug,updated_at FROM posts WHERE status='publish' ORDER BY updated_at DESC").all()).results);
    const cats=await safeArr(async()=>(await db.prepare("SELECT c.slug FROM categories c JOIN post_categories pc ON pc.category_id=c.id GROUP BY c.slug").all()).results);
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
    const body=['User-agent: *','Allow: /','Disallow: /admin','Disallow: /dashboard','Disallow: /api/','Disallow: /login','Disallow: /signup','Disallow: /forgot-password','Disallow: /reset-password','Disallow: /logout','',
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
        strip(p.content_html).slice(0,40000),'','---',''); // 6000 par har guide adhoora tha (asal 8k-35k chars)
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
      if(!path.endsWith('/')) return new Response(null,{status:301,headers:{location:'/'+slug+'/'}});
      const [latest,related,categories,pc]=await Promise.all([
        safeArr(()=>postsWithCat(db,'',[],6)),
        safeArr(()=>postsWithCat(db,'AND p.id IN (SELECT post_id FROM post_categories WHERE category_id IN (SELECT category_id FROM post_categories WHERE post_id=?)) AND p.id<>?',[p.id,p.id],5)),
        safeArr(async()=>(await db.prepare("SELECT c.*,COUNT(pc.post_id) n FROM categories c LEFT JOIN post_categories pc ON pc.category_id=c.id WHERE c.slug<>'uncategorized' GROUP BY c.id HAVING COUNT(pc.post_id)>0 ORDER BY n DESC").all()).results),
        db.prepare('SELECT c.name FROM post_categories pc JOIN categories c ON c.id=pc.category_id WHERE pc.post_id=? LIMIT 1').bind(p.id).first().catch(()=>null),
      ]);
      return html(guide(p,user,settings,{latest,related,categories,lang,cat_name:pc?.name||''}));
    }
    let pg=await db.prepare("SELECT * FROM pages WHERE slug=? AND COALESCE(status,'publish')='publish'").bind(slug).first();
    // Code-defined tools (photo maker, bank calculator): DB page na ho tab bhi
    // live; DB page ho to us ke meta fields, content hamesha code wala tool.
    if(BUILTIN_TOOL_PAGES[slug]) pg={...BUILTIN_TOOL_PAGES[slug],...(pg?{meta_title:pg.meta_title||BUILTIN_TOOL_PAGES[slug].meta_title,meta_description:pg.meta_description||BUILTIN_TOOL_PAGES[slug].meta_description}:{})};
    if(pg){
      if(!path.endsWith('/')) return new Response(null,{status:301,headers:{location:'/'+slug+'/'}});
      if(slug==='about-neio'){
        const [g,c]=await Promise.all([
          db.prepare("SELECT COUNT(*) n FROM posts WHERE status='publish'").first().catch(()=>null),
          db.prepare('SELECT COUNT(*) n FROM categories').first().catch(()=>null)]);
        return html(aboutPage(user,settings,{guides:g?.n,categories:c?.n},pg));
      }
      if(TOOL_META[slug]){
        const cfg=await db.prepare('SELECT * FROM tools_config WHERE slug=?').bind(slug).first().catch(()=>null);
        return html(toolPage({slug,page:pg,user,layout:L,esc,toolConfig:cfg||{enabled:1},lang}));
      }
      const faqs=parseFaqs(pg.faq_json);
      const hasH1=/<h1[\s>]/i.test(pg.content_html||'');
      let pageBody=sanitizeContent(pg.content_html);
      if(slug==='contact'){
        // Purana WordPress CF7 form hata kar asal form (POST /contact/)
        pageBody=pageBody.replace(/<form[\s\S]*?<\/form>/gi,'');
        const cmsg=url.searchParams.get('msg')||'', cerr=url.searchParams.get('err')||'';
        pageBody+=`${cerr?`<div class="err">${esc(cerr)}</div>`:''}${cmsg?`<div class="ok">${esc(cmsg)}</div>`:''}
        <form class="auth" method="post" action="/contact/" style="margin:28px 0">
        <h2>Send a Message</h2>
        <input type="hidden" name="_csrf" value="${await csrfToken(req)}">
        <input type="text" name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">
        <label class="fl">Your name</label><input type="text" name="name" required maxlength="80" autocomplete="name">
        <label class="fl">Your email</label><input type="email" name="email" required maxlength="254" autocomplete="email">
        <label class="fl">Message</label><textarea name="message" required minlength="10" maxlength="4000" rows="6"></textarea>
        <p style="margin-top:20px"><button class="btn" style="width:100%;justify-content:center">Send Message</button></p>
        <p style="font-size:14.5px">Or email us directly: <a href="mailto:contact@neio.pk">contact@neio.pk</a></p></form>`;
      }
      return html(L({title:pg.meta_title||pg.title,desc:pg.meta_description,user,canonical:'https://neio.pk/'+slug+'/',
        schema:[breadcrumbSchema([{name:'Home',url:'/'},{name:pg.title,url:'/'+slug+'/'}]),...(faqs.length?[faqSchema(faqs)]:[])],
        body:`<div class="wrap"><article class="guide">${hasH1?'':`<h1>${esc(pg.title)}</h1>`}${pageBody}</article></div>`}));
    }
  }
  return html(L({title:'Page Not Found | Neio',user,noindex:true,body:`<section class="block"><div class="wrap notfound"><div class="code">4<span>0</span>4</div><h1 class="sec">${esc(T.notFound)}</h1><p class="sub">${esc(T.notFoundText)}</p><form class="searchbar" action="/search"><input name="q" type="search" aria-label="Search guides" placeholder="${esc(T.searchPh2)}"><button class="btn">${esc(T.search)}</button></form><p style="margin-top:24px"><a class="btn" href="/blog/">${esc(T.allGuides)}</a> <a class="btn ghost" href="/">${esc(T.home)}</a></p></div></section>`}),404);
}
import CSS from './views/style.js';
