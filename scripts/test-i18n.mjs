// Local test: Supabase PostgREST RPC mock (sqlite peeche), Worker fetch direct call
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
const sql=new DatabaseSync(':memory:');
sql.exec(fs.readFileSync('src/db/schema.sql','utf8'));
sql.exec(fs.readFileSync('data/seed.sql','utf8'));
const db={prepare(q){let binds=[];return{
  bind(...b){binds=b;return this;},
  async first(){return sql.prepare(q).get(...binds)??null;},
  async all(){return{results:sql.prepare(q).all(...binds)};},
  async run(){const r=sql.prepare(q).run(...binds);return{meta:{last_row_id:Number(r.lastInsertRowid)}};}
};}};
// Supabase mock: Worker fetch -> PostgREST RPC intercept -> sqlite (reverse PG->sqlite)
const realFetch=globalThis.fetch;
globalThis.fetch=async(url,opts={})=>{
  if(String(url).includes('/rest/v1/rpc/neio_query')){
    const {q,params}=JSON.parse(opts.body);
    let sql=q.replace(/now\(\) \+ interval '(\d+) (hours|days)'/g,"datetime('now','+$1 $2')")
             .replace(/now\(\)/g,"datetime('now')").replace(/\bILIKE\b/g,'LIKE')
             .replace(/\s+RETURNING id$/i,'');
    // PG CTE insert form (signup fix): sqlite data-modifying CTE nahi leta, unwrap karo
    const cte=sql.match(/^WITH _ins AS \(([\s\S]+) RETURNING id\) SELECT id FROM _ins$/i);
    if(cte) sql=cte[1];
    try{
      if(/^\s*(select|with)/i.test(sql)||/RETURNING/i.test(q)){
        const rows=/^\s*(select|with)/i.test(sql)?sqlPrepareAll(sql,params):null;
        if(rows) return Response.json({rows,changes:rows.length});
      }
      const r=sqlRun(sql,params);
      const rows=/RETURNING id/i.test(q)?[{id:Number(r.lastInsertRowid)}]:[];
      return Response.json({rows,changes:Number(r.changes)});
    }catch(e){ return Response.json({message:String(e.message)},{status:400}); }
  }
  if(String(url).includes('api.resend.com')) return Response.json({id:'mock'});
  return realFetch(url,opts);
};
function sqlPrepareAll(q,p){return sql.prepare(q).all(...p);}
function sqlRun(q,p){return sql.prepare(q).run(...p);}
const worker=(await import('../src/index.js')).default;
const env={SUPABASE_URL:'https://mock.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'mock-service-key',RESEND_API_KEY:'mock-resend',SITE_URL:'https://neio.pk'};
let fails=0; const chk=(name,cond)=>{console.log(cond?'PASS':'FAIL',name); if(!cond)fails++;};
async function req(url,opts={}){const r=await worker.fetch(new Request(url,opts),env);return{r,t:await r.text()};}
// www + workers.dev redirect, API excluded
let {r}=await req('https://www.neio.pk/blog/?x=1');
chk('www 301',r.status===301&&r.headers.get('location')==='https://neio.pk/blog/?x=1');
({r}=await req('https://neio.paighammarketing.workers.dev/qatar-visit-visa-guide-for-pakistanis/'));
chk('workers.dev 301 path same',r.status===301&&r.headers.get('location')==='https://neio.pk/qatar-visit-visa-guide-for-pakistanis/');
({r}=await req('https://neio.paighammarketing.workers.dev/api/admin/status'));
chk('workers.dev API no redirect',r.status===200);
// languages
let en=await req('https://neio.pk/');
chk('en home 200 lang=en index',en.r.status===200&&en.t.includes('<html lang="en">')&&en.t.includes('index,follow'));
chk('en switcher',en.t.includes('href="/ur/"')&&en.t.includes('href="/ar/"')&&en.t.includes('اردو')&&en.t.includes('العربية'));
let ur=await req('https://neio.pk/ur/');
chk('ur home rtl noindex nastaliq',ur.r.status===200&&ur.t.includes('<html lang="ur" dir="rtl">')&&ur.t.includes('noindex,nofollow')&&ur.t.includes('Noto+Nastaliq+Urdu'));
chk('ur hero Urdu script',ur.t.includes('پاکستانیوں کے لیے مفت ویزا گائیڈز'));
chk('ur links localized, switcher EN plain',ur.t.includes('href="/ur/blog/"')&&ur.t.includes('href="/" hreflang="en"'));
chk('ur no Roman Urdu hero',!ur.t.includes('Apni manzil'));
let ar=await req('https://neio.pk/ar/blog/');
chk('ar blog rtl noindex cairo',ar.r.status===200&&ar.t.includes('<html lang="ar" dir="rtl">')&&ar.t.includes('noindex,nofollow')&&ar.t.includes('Cairo'));
let urg=await req('https://neio.pk/ur/qatar-visit-visa-guide-for-pakistanis/');
chk('ur guide 200 sidebar css classes',urg.r.status===200&&urg.t.includes('glayout')&&urg.t.includes('متعلقہ گائیڈز'));
let robots=await req('https://neio.pk/robots.txt');
chk('robots disallow ur/ar',robots.t.includes('Disallow: /ur/')&&robots.t.includes('Disallow: /ar/'));
let sm=await req('https://neio.pk/sitemap.xml');
chk('sitemap no ur/ar',!sm.t.includes('neio.pk/ur/')&&!sm.t.includes('neio.pk/ar/'));
let css=await req('https://neio.pk/style.css');
chk('css compact cards + guide layout',css.t.includes('.card img{width:100%;height:180px')&&css.t.includes('.catcard img{height:150px}')&&css.t.includes('.glayout{')&&css.t.includes('.gside{'));
// signup JSON + debug endpoint (mock RPC: plain RETURNING form)
let reg=await req('https://neio.pk/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'T User',email:'t2@example.com',password:'password123'})});
chk('register 200',reg.r.status===200&&reg.t.includes('"ok":true'));
let dbg=await req('https://neio.pk/api/admin/debug-auth',{method:'POST',headers:{'x-seed-key':'mock-service-key'}});
chk('debug-auth ok + cleanup',dbg.r.status===200&&dbg.t.includes('"ok":true')&&dbg.t.includes('deleted'));
let login=await req('https://neio.pk/ur/login');
chk('ur login form action localized',login.r.status===200&&login.t.includes('action="/ur/login"')&&login.t.includes('خوش آمدید'));
let g=await req('https://neio.pk/qatar-visit-visa-guide-for-pakistanis/');
chk('guide premium TOC, no ez-toc',g.t.includes('details class="toc"')&&g.t.includes('data-toc=')&&!g.t.includes('ez-toc-container'));
chk('guide TOC numbered + scrollspy',g.t.includes('toc-n')&&g.t.includes('IntersectionObserver'));
console.log(fails?fails+' FAILS':'ALL PASS'); process.exit(fails?1:0);
