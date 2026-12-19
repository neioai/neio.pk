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
    let sql=q.replace(/now\(\) ([+-]) interval '(\d+) (hours|days)'/g,"datetime('now','$1$2 $3')")
             .replace(/now\(\)/g,"datetime('now')").replace(/\bILIKE\b/g,'LIKE')
             .replace(/string_agg\(([^,()]+),\s*('[^']*')\)/gi,'GROUP_CONCAT($1,$2)')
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
async function get(path,headers={}){const r=await worker.fetch(new Request('https://neio.pk'+path,{headers}),env);
  const t=await r.text();console.log(path,r.status,t.length+'b',t.slice(0,90).replace(/\n/g,' '));return{r,t};}
await get('/'); await get('/blog/'); await get('/categories/'); await get('/category/jobs/');
await get('/qatar-visit-visa-guide-for-pakistanis/'); await get('/tools/'); await get('/cv-maker/');
await get('/visa-fee-calculator/'); await get('/sitemap.xml'); await get('/robots.txt');
await get('/api/posts'); await get('/api/categories'); await get('/search?q=UK');
// signup -> session -> tool-data save/list -> dashboard
let r=await worker.fetch(new Request('https://neio.pk/signup'),env);
let cookie=''; const csrf=(await r.text()).match(/name="_csrf" value="([a-f0-9]+)"/)[1];
const form=new FormData();form.set('_csrf',csrf);form.set('name','Test User');form.set('email','test@example.com');form.set('password','password123');
r=await worker.fetch(new Request('https://neio.pk/signup',{method:'POST',body:form}),env);
cookie=(r.headers.get('set-cookie')||'').split(';')[0];
console.log('signup',r.status,'cookie',cookie.slice(0,24)+'...');
r=await worker.fetch(new Request('https://neio.pk/api/tool-data',{method:'POST',headers:{cookie,'content-type':'application/json'},
  body:JSON.stringify({tool:'visa-timeline-planner',name:'UK plan',data:{days:30}})}),env);
console.log('tool-data save',r.status,await r.text());
await get('/api/tool-data?tool=visa-timeline-planner',{cookie});
await get('/dashboard',{cookie});
await get('/admin',{cookie}); // non-admin -> redirect login
console.log('counts posts/users/tool_data:',
  sql.prepare('SELECT COUNT(*) n FROM posts').get().n,
  sql.prepare('SELECT COUNT(*) n FROM users').get().n,
  sql.prepare('SELECT COUNT(*) n FROM tool_data').get().n);

// ---- Phase 2 tests ----
sql.exec(fs.readFileSync('data/seed-media.sql','utf8'));
sql.prepare("UPDATE users SET role='admin',plan='pro' WHERE email='test@example.com'").run();
for(const p of ['/admin','/admin/posts','/admin/posts/new','/admin/pages','/admin/categories','/admin/media','/admin/users','/admin/tools','/admin/settings','/admin/seo','/admin/api-keys','/dashboard','/dashboard/profile','/visa-fee-calculator/','/visa-document-checklist-builder/','/api/search?q=UK','/auth/google','/login'])
  await get(p,{cookie});
console.log('media/settings/tools_config:',sql.prepare('SELECT COUNT(*) n FROM media').get().n,
 sql.prepare('SELECT COUNT(*) n FROM settings').get().n,sql.prepare('SELECT COUNT(*) n FROM tools_config').get().n);

// ---- Security / fix assertions ----
const assert=(name,cond)=>{console.log((cond?'PASS':'FAIL'),name); if(!cond) process.exitCode=1;};
{
  const r=await worker.fetch(new Request('https://neio.pk/'),env);
  assert('security headers',r.headers.get('x-frame-options')==='DENY'&&!!r.headers.get('content-security-policy')&&r.headers.get('x-content-type-options')==='nosniff');
  const st=await worker.fetch(new Request('https://neio.pk/api/admin/status'),env);
  assert('admin status locked unauth',st.status===401);
  const st2=await worker.fetch(new Request('https://neio.pk/api/admin/status',{headers:{'x-seed-key':'mock-service-key'}}),env);
  assert('admin status with seed key',st2.status===200);
  const ap=await (await worker.fetch(new Request('https://neio.pk/api/posts'),env)).json();
  assert('api posts slim (no content_html)',ap.posts.length>0&&!('content_html' in ap.posts[0]));
  const rp=await (await worker.fetch(new Request('https://neio.pk/reset-password?token=abc123token'),env)).text();
  assert('reset form carries token',rp.includes('name="token" value="abc123token"'));
  const ct=await (await worker.fetch(new Request('https://neio.pk/contact/'),env)).text();
  assert('contact real form, no wp-json',ct.includes('action="/contact/"')&&!ct.includes('wp-json'));
  const xo=await worker.fetch(new Request('https://neio.pk/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:'https://evil.example'},body:JSON.stringify({email:'test@example.com',password:'password123'})}),env);
  assert('cross-origin POST blocked',xo.status===403);
  const sr=await (await worker.fetch(new Request('https://neio.pk/search?q=UK'),env)).text();
  assert('search noindex',sr.includes('noindex'));
  // contact form submit (Resend mock)
  const csrfC=ct.match(/name="_csrf" value="([a-f0-9]+)"/)[1];
  const cf=new FormData();cf.set('_csrf',csrfC);cf.set('name','Test');cf.set('email','t@example.com');cf.set('message','Hello this is a test message');
  const cr=await worker.fetch(new Request('https://neio.pk/contact/',{method:'POST',body:cf}),env);
  assert('contact submit redirects msg',cr.status===302&&(cr.headers.get('location')||'').includes('msg='));
  const adm=await (await worker.fetch(new Request('https://neio.pk/admin',{headers:{cookie}}),env)).text();
  assert('overview email health + system health',adm.includes('Email Health')&&adm.includes('System Health')&&adm.includes('Signups'));
  const ul=await (await worker.fetch(new Request('https://neio.pk/admin/users',{headers:{cookie}}),env)).text();
  assert('users list counts + last login',ul.includes('Saved CVs')&&ul.includes('Last Login'));
  const uid=sql.prepare("SELECT id FROM users WHERE email='test@example.com'").get().id;
  const ud=await (await worker.fetch(new Request('https://neio.pk/admin/users/'+uid,{headers:{cookie}}),env)).text();
  assert('user detail full info + edit',ud.includes('Full Information')&&ud.includes('Edit User')&&ud.includes('Signup Date'));
  const csrfU=ud.match(/name="_csrf" value="([a-f0-9]+)"/)[1];
  const uf=new FormData();uf.set('_csrf',csrfU);uf.set('name','Test User Edited');uf.set('email','test@example.com');uf.set('photo_url','');uf.set('role','admin');uf.set('plan','pro');
  const ur=await worker.fetch(new Request('https://neio.pk/admin/users/'+uid+'/save',{method:'POST',headers:{cookie},body:uf}),env);
  assert('user edit saves',ur.status===302&&sql.prepare('SELECT name FROM users WHERE id=?').get(uid).name==='Test User Edited');
  const ef=new FormData();ef.set('_csrf',csrfU);
  const er=await worker.fetch(new Request('https://neio.pk/admin/email-test',{method:'POST',headers:{cookie},body:ef}),env);
  assert('email test sends (mock)',er.status===302&&(er.headers.get('location')||'').includes('msg='));
  const rf=new FormData();rf.set('_csrf',csrfU);
  const rr=await worker.fetch(new Request('https://neio.pk/admin/users/'+uid+'/send-reset',{method:'POST',headers:{cookie},body:rf}),env);
  assert('admin send reset email',rr.status===302&&(rr.headers.get('location')||'').includes('msg='));
  // account delete (db.batch crash fix) — test user abhi admin hai, cookie maujood hai
  const prof=await (await worker.fetch(new Request('https://neio.pk/dashboard/profile',{headers:{cookie}}),env)).text();
  const csrfD=prof.match(/name="_csrf" value="([a-f0-9]+)"/)[1];
  const df=new FormData();df.set('_csrf',csrfD);df.set('password','password123');
  const dr=await worker.fetch(new Request('https://neio.pk/dashboard/delete-account',{method:'POST',headers:{cookie},body:df}),env);
  const usersLeft=sql.prepare('SELECT COUNT(*) n FROM users').get().n;
  assert('delete account works',dr.status===302&&usersLeft===0);
}
console.log('ALL ASSERTIONS DONE');
