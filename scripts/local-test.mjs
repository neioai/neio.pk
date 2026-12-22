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
  assert('overview stat cards clickable',adm.includes('class="adm-stat" href="/admin/posts?status=publish"')&&adm.includes('href="/admin/users?plan=pro"')&&adm.includes('href="/admin/cvs"')&&adm.includes('href="/admin/media"')&&adm.includes('href="/admin/categories"')&&adm.includes('href="/admin/pages"'));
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
  // admin saved CV preview (quality check)
  const cvData={personal:{name:'Ahmed Raza',title:'Sales Executive',phone:'0300 1234567',whatsapp:'',email:'ahmed@example.com',city:'Lahore',linkedin:''},
    summary:'Experienced sales executive with strong customer service and cash handling skills in Lahore retail market.',
    experience:[{role:'Sales Executive',org:'City Store',city:'Lahore',dates:'2022 - Present',bullets:'Increased sales\nHandled cash'}],
    education:[{role:'B.Com',org:'University of the Punjab',city:'Lahore',dates:'2018 - 2022',bullets:''}],
    skills:[{role:'Sales',org:'Expert'},{role:'MS Excel',org:'Advanced'},{role:'Cash Handling',org:'Expert'}],
    projects:[],languages:[{role:'Urdu',org:'Native'}],certifications:[],achievements:'',interests:'',
    customTitle:'',customBody:'',refToggle:false,references:'',
    design:{template:'gulf',accent:'#01411C',pageSize:'a4'},sectionOrder:['summary','experience','education','skills'],sectionHidden:{interests:true},photo:''};
  const cvIns=sql.prepare("INSERT INTO tool_data(user_id,tool,name,data_json) VALUES(?,'cv-maker','Ahmed Raza - Sales Executive',?)")
    .run(uid,JSON.stringify(cvData));
  const cvId=Number(cvIns.lastInsertRowid);
  const cvs=await (await worker.fetch(new Request('https://neio.pk/admin/cvs',{headers:{cookie}}),env)).text();
  assert('admin saved cvs list',cvs.includes('Ahmed Raza - Sales Executive')&&cvs.includes('Gulf Job')&&cvs.includes('View CV'));
  const ud2=await (await worker.fetch(new Request('https://neio.pk/admin/users/'+uid,{headers:{cookie}}),env)).text();
  assert('user detail saved cv view link',ud2.includes('Saved CVs (1)')&&ud2.includes('/admin/users/'+uid+'/cvs/'+cvId));
  const cvp=await worker.fetch(new Request('https://neio.pk/admin/users/'+uid+'/cvs/'+cvId,{headers:{cookie}}),env);
  const cvt=await cvp.text();
  assert('admin cv preview quality + sections',cvp.status===200&&cvt.includes('Quality Check')&&cvt.includes('Ahmed Raza')
    &&cvt.includes('Work Experience')&&cvt.includes('City Store')&&cvt.includes('Gulf Job')&&cvt.includes('Raw Saved Data'));
  const cv404=await worker.fetch(new Request('https://neio.pk/admin/users/99999/cvs/'+cvId,{headers:{cookie}}),env);
  assert('admin cv wrong user 404',cv404.status===404);
  const cvGuest=await worker.fetch(new Request('https://neio.pk/admin/cvs'),env);
  assert('admin cvs guest blocked',cvGuest.status===302);
  // Remember me + tab login state + cache policy
  const loginGuest=await worker.fetch(new Request('https://neio.pk/login'),env);
  const loginGuestT=await loginGuest.text();
  assert('login remember me checkbox',loginGuestT.includes('name="remember"')&&loginGuestT.includes('Remember me'));
  assert('login page no-store',(loginGuest.headers.get('cache-control')||'').includes('no-store'));
  const loginLogged=await worker.fetch(new Request('https://neio.pk/login',{headers:{cookie}}),env);
  assert('logged-in /login redirects dashboard/admin',loginLogged.status===302&&['/dashboard','/admin'].includes(loginLogged.headers.get('location')));
  const homeCache=await worker.fetch(new Request('https://neio.pk/'),env);
  assert('html private no-cache + vary cookie',(homeCache.headers.get('cache-control')||'').includes('private')
    &&(homeCache.headers.get('cache-control')||'').includes('no-cache')
    &&(homeCache.headers.get('vary')||'').includes('Cookie'));
  const apiCacheR=await worker.fetch(new Request('https://neio.pk/api/posts'),env);
  assert('api no-store',(apiCacheR.headers.get('cache-control')||'').includes('no-store'));
  const meCache=await worker.fetch(new Request('https://neio.pk/api/auth/me',{headers:{cookie}}),env);
  assert('auth me no-store + user',(meCache.headers.get('cache-control')||'').includes('no-store')&&(await meCache.json()).user?.email==='test@example.com');
  const cssCache=await worker.fetch(new Request('https://neio.pk/style.css?v=20261219-1'),env);
  assert('static css long immutable',(cssCache.headers.get('cache-control')||'').includes('max-age=31536000')
    &&(cssCache.headers.get('cache-control')||'').includes('immutable'));
  const shortLogin=await worker.fetch(new Request('https://neio.pk/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({email:'test@example.com',password:'password123',remember:false})}),env);
  assert('short session 1 day cookie',(shortLogin.headers.get('set-cookie')||'').includes('Max-Age=86400'));
  const longLogin=await worker.fetch(new Request('https://neio.pk/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({email:'test@example.com',password:'password123',remember:true})}),env);
  assert('remember session 30 day cookie',(longLogin.headers.get('set-cookie')||'').includes('Max-Age=2592000'));
  const sessDays=sql.prepare("SELECT CAST(ROUND(julianday(expires_at)-julianday('now')) AS INTEGER) d FROM sessions ORDER BY rowid DESC LIMIT 2").all().map(x=>x.d);
  assert('session db expiry 30d + 1d',sessDays.includes(30)&&sessDays.includes(1));
  const cvPage=await (await worker.fetch(new Request('https://neio.pk/cv-maker/'),env)).text();
  assert('new cv blank reset',cvPage.includes('Start a new blank CV?')&&cvPage.includes('New blank CV started'));
  // profile photo upload (256px compressed data URL -> Supabase users.photo_url)
  const profPhoto=await (await worker.fetch(new Request('https://neio.pk/dashboard/profile',{headers:{cookie}}),env)).text();
  assert('profile photo upload ui',profPhoto.includes('id="ndPhotoFile"')&&profPhoto.includes('accept="image/jpeg,image/png,image/webp"')
    &&profPhoto.includes('Upload Photo')&&profPhoto.includes('maximum 5 MB'));
  const csrfP=profPhoto.match(/name="_csrf" value="([a-f0-9]+)"/)[1];
  // 1x1 JPEG (magic bytes sahi), browser asal mein 256x256 compress karta hai
  const jpegData='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==';
  const pf=new FormData();pf.set('_csrf',csrfP);pf.set('action','photo-upload');pf.set('photo_data',jpegData);
  const pr=await worker.fetch(new Request('https://neio.pk/dashboard/photo',{method:'POST',headers:{cookie},body:pf}),env);
  assert('photo upload saves to db',pr.status===302&&(pr.headers.get('location')||'').includes('msg=')
    &&sql.prepare('SELECT photo_url FROM users WHERE id=?').get(uid).photo_url===jpegData);
  const homePhoto=await (await worker.fetch(new Request('https://neio.pk/',{headers:{cookie}}),env)).text();
  assert('header avatar shows uploaded photo',homePhoto.includes('class="uava"><img src="data:image/jpeg;base64,'));
  const badf=new FormData();badf.set('_csrf',csrfP);badf.set('action','photo-upload');
  badf.set('photo_data','data:image/jpeg;base64,'+Buffer.from('<script>alert(1)</script>').toString('base64'));
  const badr=await worker.fetch(new Request('https://neio.pk/dashboard/photo',{method:'POST',headers:{cookie},body:badf}),env);
  assert('fake photo rejected by magic bytes',badr.status===302&&(badr.headers.get('location')||'').includes('err=')
    &&sql.prepare('SELECT photo_url FROM users WHERE id=?').get(uid).photo_url===jpegData);
  const bigf=new FormData();bigf.set('_csrf',csrfP);bigf.set('action','photo-upload');
  bigf.set('photo_data','data:image/jpeg;base64,/9j/'+'A'.repeat(160000));
  const bigr=await worker.fetch(new Request('https://neio.pk/dashboard/photo',{method:'POST',headers:{cookie},body:bigf}),env);
  assert('oversize photo rejected',bigr.status===302&&(bigr.headers.get('location')||'').includes('err='));
  const guestPhoto=await worker.fetch(new Request('https://neio.pk/dashboard/photo',{method:'POST',body:pf}),env);
  assert('guest photo upload blocked',guestPhoto.status===302&&(guestPhoto.headers.get('location')||'')==='/login');
  // admin edit uploaded photo ko khaali field par delete na kare
  const ud3=await (await worker.fetch(new Request('https://neio.pk/admin/users/'+uid,{headers:{cookie}}),env)).text();
  assert('admin form hides data url, keeps note',!ud3.includes('value="data:image/')&&ud3.includes('leave empty to keep it'));
  const csrfA=ud3.match(/name="_csrf" value="([a-f0-9]+)"/)[1];
  const af=new FormData();af.set('_csrf',csrfA);af.set('name','Test User Edited');af.set('email','test@example.com');
  af.set('photo_url','');af.set('role','admin');af.set('plan','pro');
  const ar=await worker.fetch(new Request('https://neio.pk/admin/users/'+uid+'/save',{method:'POST',headers:{cookie},body:af}),env);
  assert('admin edit preserves uploaded photo',ar.status===302
    &&sql.prepare('SELECT photo_url FROM users WHERE id=?').get(uid).photo_url===jpegData);
  const delf=new FormData();delf.set('_csrf',csrfP);delf.set('action','photo-delete');
  const delr=await worker.fetch(new Request('https://neio.pk/dashboard/photo',{method:'POST',headers:{cookie},body:delf}),env);
  assert('photo delete clears db',delr.status===302
    &&sql.prepare('SELECT photo_url FROM users WHERE id=?').get(uid).photo_url==='');
  // account delete (db.batch crash fix) — test user abhi admin hai, cookie maujood hai
  const prof=await (await worker.fetch(new Request('https://neio.pk/dashboard/profile',{headers:{cookie}}),env)).text();
  const csrfD=prof.match(/name="_csrf" value="([a-f0-9]+)"/)[1];
  const df=new FormData();df.set('_csrf',csrfD);df.set('password','password123');
  const dr=await worker.fetch(new Request('https://neio.pk/dashboard/delete-account',{method:'POST',headers:{cookie},body:df}),env);
  const usersLeft=sql.prepare('SELECT COUNT(*) n FROM users').get().n;
  assert('delete account works',dr.status===302&&usersLeft===0);
}
  // ---- Audit fixes: WebP featured, categories, excerpt, og dims, llms-full, wp-content ----
  const {cleanExcerpt} = await import('../src/views/layout.js');
  const {sanitizeContent} = await import('../src/views/pages.js');
  const {webpImage,webpSize} = await import('../src/lib/images.js');
  assert('webpImage png->webp mojood', webpImage('/images/neio-post-uk-guide-v5.png')==='/images-webp/neio-post-uk-guide-v5.webp');
  assert('webpImage jpg->webp mojood', webpImage('/images/neio-post-qatar-visit-v5-web.jpg')==='/images-webp/neio-post-qatar-visit-v5-web.webp');
  assert('webpImage absolute neio wp-content', webpImage('https://neio.pk/wp-content/uploads/2026/01/neio-post-uk-guide-v5.png')==='/images-webp/neio-post-uk-guide-v5.webp');
  assert('webpImage unknown waisa hi', webpImage('/images/no-such-image-xyz.png')==='/images/no-such-image-xyz.png');
  assert('webpImage external waisa hi', webpImage('https://example.com/images/neio-post-uk-guide-v5.png')==='https://example.com/images/neio-post-uk-guide-v5.png');
  assert('webpSize featured exact', JSON.stringify(webpSize('/images/neio-post-uk-guide-v5.png'))==='[1200,675]');
  assert('excerpt Written by+Last checked strip', cleanExcerpt('Written by Neio editorial team | Reviewed by Neio editorial team | Last checked: 6 November 2026 This guide covers fees [&hellip;]')==='This guide covers fees …');
  assert('excerpt Last checked first strip (no space)', cleanExcerpt('Last checked: 11 November 2026By Neio editorial team In short There is one route [&hellip;]')==='In short There is one route …');
  assert('excerpt plain waisa hi', cleanExcerpt('The UK does not set a fixed minimum bank balance.')==='The UK does not set a fixed minimum bank balance.');
  const sc=sanitizeContent('<p><img src="https://neio.pk/wp-content/uploads/2026/01/neio-post-uk-guide-v5.png"><a href="/wp-content/uploads/neio-post-jobs-japan-v5.png">x</a><img src="https://other.example/wp-content/uploads/neio-post-uk-guide-v5.png"><img src="/wp-content/uploads/unknown-xyz.png"></p>');
  assert('sanitize wp-content -> images-webp', sc.includes('src="/images-webp/neio-post-uk-guide-v5.webp"')&&sc.includes('href="/images-webp/neio-post-jobs-japan-v5.webp"'));
  assert('sanitize external wp-content untouched', sc.includes('https://other.example/wp-content/uploads/neio-post-uk-guide-v5.png'));
  assert('sanitize unknown wp-content untouched', sc.includes('/wp-content/uploads/unknown-xyz.png'));
  const homeT=await (await worker.fetch(new Request('https://neio.pk/'),env)).text();
  assert('home cards webp, no /images/ png', homeT.includes('/images-webp/neio-post-')&&!homeT.includes('src="/images/'));
  assert('home og dims (logo fallback)', homeT.includes('og:image:width" content="300"')&&homeT.includes('og:image:height" content="107"'));
  const blogT=await (await worker.fetch(new Request('https://neio.pk/blog/'),env)).text();
  assert('blog cards excerpt prefix saaf', !blogT.includes('Written by Neio')&&!blogT.includes('Last checked'));
  assert('blog card fragment ki jagah meta', !blogT.includes('Reviewed against …')&&blogT.includes('UK visit visa from Pakistan'));
  assert('blog cards webp', !blogT.includes('src="/images/'));
  const catsT=await (await worker.fetch(new Request('https://neio.pk/categories/'),env)).text();
  assert('categories uncategorized/0-count hidden', !catsT.includes('Uncategorized')&&!catsT.includes('/category/uncategorized/')&&catsT.includes('/category/jobs/'));
  const guideT=await (await worker.fetch(new Request('https://neio.pk/qatar-visit-visa-guide-for-pakistanis/'),env)).text();
  assert('guide hero webp', guideT.includes('class="ghero" src="/images-webp/neio-post-qatar-visit-v5-web.webp"'));
  assert('guide og image webp + dims', guideT.includes('og:image" content="https://neio.pk/images-webp/neio-post-qatar-visit-v5-web.webp"')&&guideT.includes('og:image:width" content="1200"')&&guideT.includes('og:image:height" content="675"'));
  assert('guide schema image webp', guideT.includes('"image":["https://neio.pk/images-webp/neio-post-qatar-visit-v5-web.webp"]'));
  const llmsFull=await (await worker.fetch(new Request('https://neio.pk/llms-full.txt'),env)).text();
  assert('llms-full truncation barha (full content)', llmsFull.length>400000);
  // ---- Branded emails + footer flag + Turkey/scheduling (19 Dec) ----
  const {emailTemplates} = await import('../src/email.js');
  const eEnv={SITE_URL:'https://neio.pk'};
  const wT=emailTemplates.welcome(eEnv,'Ahmed Raza');
  assert('welcome email branded',wT.html.includes('neio-logo-transparent')&&wT.html.includes('#0B2A4A')
    &&wT.html.includes('contact@neio.pk')&&wT.html.includes('22 CV templates')&&wT.text.includes('contact@neio.pk'));
  const rT=emailTemplates.passwordReset(eEnv,'tok123');
  assert('reset email branded + link',rT.html.includes('/reset-password?token=tok123')&&rT.html.includes('1 hour')
    &&rT.html.includes('contact@neio.pk')&&rT.subject.includes('Neio.pk'));
  const cT=emailTemplates.contactAdmin(eEnv,{name:'Ali <b>',email:'ali@example.com',message:'Hello\nWorld'});
  assert('contact admin email branded + escaped',cT.html.includes('Ali &lt;b&gt;')&&cT.html.includes('Hello<br>World')
    &&cT.text.includes('ali@example.com'));
  const crT=emailTemplates.contactReply(eEnv,{name:'Ali',email:'ali@example.com'});
  assert('contact auto-reply branded',crT.html.includes('We received your message')&&crT.html.includes('contact@neio.pk'));
  const auT=emailTemplates.adminNewUser(eEnv,{email:'new@example.com',name:'New User'});
  assert('admin new user email branded',auT.html.includes('new@example.com')&&auT.html.includes('/admin/users'));
  const cssT=await (await worker.fetch(new Request('https://neio.pk/style.css?v=20261222-6'),env)).text();
  assert('footer pakistan flag background',cssT.includes('footer.site')&&cssT.includes('%2301411C')
    &&cssT.includes('preserveAspectRatio')&&cssT.includes('radial-gradient(820px 380px at 92%')&&cssT.includes("cx='1425'")&&cssT.includes('97% 0;background-size:auto,auto,auto,auto 400px')&&!cssT.includes("width='170'")
    &&cssT.includes('footer.site::after')&&cssT.includes('height:4px;background:#059669'));
  assert('layout css version bumped',homeT.includes('/style.css?v=20261222-6'));
  assert('sticky footer no white band below',cssT.includes('html{scroll-behavior:smooth;background:#032117}')
    &&cssT.includes('min-height:100dvh;display:flex;flex-direction:column')
    &&cssT.includes('main{flex:1 0 auto;width:100%}')
    &&cssT.includes('header.site,footer.site{flex-shrink:0;width:100%}')
    &&cssT.includes('footer.site{margin-bottom:0}'));
  assert('footer header logo',homeT.includes('class="flogo"')&&homeT.includes('/images-webp/neio-logo-footer-light.webp')&&cssT.includes('.flogo img{height:52px')&&cssT.includes('.flogo img{height:44px'));
  assert('footer polish classes + hover + mobile',homeT.includes('class="fbrand"')&&homeT.includes('class="fhead"')
    &&homeT.includes('class="flinks"')&&cssT.includes('.fhead::after')&&cssT.includes('.fsocial a:hover')
    &&cssT.includes('.flinks a:hover')&&cssT.includes('@media(max-width:900px){.fgrid'));
  const pub=await import('../src/lib/publish.js');
  assert('pkt input to utc',pub.pktInputToUtcSql('2026-12-20T09:00')==='2026-12-20 04:00:00');
  assert('utc to pkt input roundtrip',pub.utcSqlToPktInput('2026-12-20 04:00:00')==='2026-12-20T09:00');
  assert('splitSql quote aware',pub.splitSql("insert into t values('a;b'); select 1;").length===2);
  // sqlite adapter publish helpers ke liye
  const sdb={prepare(q){let b=[];return{bind(...x){b=x;return this;},
    async first(){return sql.prepare(q).get(...b)??null;},
    async all(){return{results:sql.prepare(q).all(...b)};},
    async run(){const r=sql.prepare(q).run(...b);return{meta:{last_row_id:Number(r.lastInsertRowid),changes:Number(r.changes)}};}};},
    async raw(){throw new Error('raw not in sqlite test');}};
  assert('turkey not live before publish',await pub.turkeyGuideLive(sdb)===false);
  const plan=await pub.createPlanDrafts(sdb,new Date('2026-12-19T15:00:00Z'));
  assert('7-day plan drafts created 6',plan.created.length===6&&plan.skipped.length===0);
  const plan2=await pub.createPlanDrafts(sdb,new Date('2026-12-19T15:00:00Z'));
  assert('7-day plan idempotent skip',plan2.created.length===0&&plan2.skipped.length===6);
  const schedRows=sql.prepare("SELECT slug,status,published_at,focus_keyword,tags FROM posts WHERE status='scheduled' ORDER BY published_at").all();
  assert('plan drafts scheduled 9am pkt dates',schedRows.length===6
    &&schedRows[0].slug==='malaysia-evisa-guide-for-pakistanis'&&schedRows[0].published_at==='2026-12-20 04:00:00'
    &&schedRows[5].published_at==='2026-12-25 04:00:00');
  assert('plan keywords 7-10 each',schedRows.every(r=>r.focus_keyword&&r.tags.split(',').length>=7&&r.tags.split(',').length<=10));
  // promotion: outline (chota content) past date par bhi publish nahi hota
  sql.prepare("UPDATE posts SET published_at=datetime('now','-1 days') WHERE slug='malaysia-evisa-guide-for-pakistanis'").run();
  await pub.promoteScheduled(sdb);
  assert('outline draft not auto-published',sql.prepare("SELECT status FROM posts WHERE slug='malaysia-evisa-guide-for-pakistanis'").get().status==='scheduled');
  // complete content + past time -> publish
  sql.prepare("UPDATE posts SET content_html=? WHERE slug='malaysia-evisa-guide-for-pakistanis'").run('<p>'+'x'.repeat(2000)+'</p>');
  const promoted=await pub.promoteScheduled(sdb);
  assert('due scheduled complete post publishes',promoted===1
    &&sql.prepare("SELECT status FROM posts WHERE slug='malaysia-evisa-guide-for-pakistanis'").get().status==='publish');
  const malayLive=await worker.fetch(new Request('https://neio.pk/malaysia-evisa-guide-for-pakistanis/'),env);
  assert('promoted guide live page 200',malayLive.status===200);
  // future scheduled public par nazar nahi aata
  const thaiGuest=await worker.fetch(new Request('https://neio.pk/thailand-visa-guide-for-pakistanis/'),env);
  assert('future scheduled hidden from public',thaiGuest.status===404);
  // admin one-click routes ke liye naya admin session
  const admIns=sql.prepare("INSERT INTO users(name,email,pass_hash,salt,role,plan) VALUES('Owner','owner@example.com','x','y','admin','pro')").run();
  const admId=Number(admIns.lastInsertRowid);
  const tok='a'.repeat(64);
  const tokHash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(tok)))].map(x=>x.toString(16).padStart(2,'0')).join('');
  sql.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,datetime('now','+30 days'))").run(tokHash,admId);
  const admCookie='neio_session='+tok;
  const admDash=await (await worker.fetch(new Request('https://neio.pk/admin',{headers:{cookie:admCookie}}),env)).text();
  assert('admin dashboard turkey + plan buttons',admDash.includes('Publish Turkey Guide Now')
    &&admDash.includes('Create Next 7 Days Plan Drafts')&&admDash.includes('Scheduled Guides')
    &&admDash.includes('Upcoming Scheduled'));
  const csrfAdm=admDash.match(/name="_csrf" value="([a-f0-9]+)"/)[1];
  const planForm=new FormData();planForm.set('_csrf',csrfAdm);
  const planResp=await worker.fetch(new Request('https://neio.pk/admin/plan-7days',{method:'POST',headers:{cookie:admCookie},body:planForm}),env);
  assert('admin plan button idempotent redirect',planResp.status===302
    &&decodeURIComponent(planResp.headers.get('location')||'').includes('pehle se maujood'));
  const schedList=await (await worker.fetch(new Request('https://neio.pk/admin/posts?status=scheduled',{headers:{cookie:admCookie}}),env)).text();
  assert('admin scheduled list + pkt label',schedList.includes('thailand-visa-guide-for-pakistanis')
    &&schedList.includes('PKT')&&schedList.includes('adm-badge scheduled'));
  const thaiId=sql.prepare("SELECT id FROM posts WHERE slug='thailand-visa-guide-for-pakistanis'").get().id;
  const editor=await (await worker.fetch(new Request('https://neio.pk/admin/posts/'+thaiId+'/edit',{headers:{cookie:admCookie}}),env)).text();
  assert('editor schedule option + pkt input',editor.includes('value="scheduled" selected')
    &&editor.includes('name="publish_at_pkt"')&&editor.includes('Pakistan time'));
  // editor se reschedule future
  const csrfEd=editor.match(/name="_csrf" value="([a-f0-9]+)"/)[1];
  const ef2=new FormData();ef2.set('_csrf',csrfEd);ef2.set('title','Thailand Visa for Pakistanis: eVisa Fee, Documents & Processing Time');
  ef2.set('slug','thailand-visa-guide-for-pakistanis');ef2.set('status','scheduled');ef2.set('publish_at_pkt','2027-01-05T09:00');
  ef2.set('tags','thailand visa');ef2.set('featured_image','');ef2.set('excerpt','x');ef2.set('meta_title','t');
  ef2.set('meta_description','d');ef2.set('focus_keyword','thailand visa from pakistan');ef2.set('faq_json','');
  ef2.set('content_html','<p>'+'y'.repeat(2000)+'</p>');
  const er2=await worker.fetch(new Request('https://neio.pk/admin/posts/'+thaiId+'/edit',{method:'POST',headers:{cookie:admCookie},body:ef2}),env);
  assert('editor reschedule saves utc',er2.status===302
    &&sql.prepare('SELECT published_at FROM posts WHERE id=?').get(thaiId).published_at==='2027-01-05 04:00:00'
    &&decodeURIComponent(er2.headers.get('location')||'').includes('scheduled'));
  // past schedule reject
  const ef3=new FormData();for(const [k,v] of ef2.entries()) ef3.set(k,v);
  ef3.set('publish_at_pkt','2020-01-01T09:00');
  const er3=await worker.fetch(new Request('https://neio.pk/admin/posts/'+thaiId+'/edit',{method:'POST',headers:{cookie:admCookie},body:ef3}),env);
  assert('past schedule rejected',er3.status===400&&(await er3.text()).includes('guzar chuka'));

  // ---- Media upload bina R2 (database) + post publish/edit/delete ----
  const mediaPageHtml=await (await worker.fetch(new Request('https://neio.pk/admin/media',{headers:{cookie:admCookie}}),env)).text();
  assert('media upload on, no R2 off',mediaPageHtml.includes('Upload Image')&&!mediaPageHtml.includes('R2 is off')
    &&mediaPageHtml.includes('adm-upload-data'));
  const csrfMedia=mediaPageHtml.match(/name="_csrf" value="([a-f0-9]+)"/)[1];
  // 1x1 PNG
  const pngB64='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';
  const upForm=new FormData();upForm.set('_csrf',csrfMedia);
  upForm.set('image_data','data:image/png;base64,'+pngB64);
  upForm.set('file_name','Test Guide Image.png');upForm.set('title','Test Guide Image');upForm.set('alt','test image');
  const upResp=await worker.fetch(new Request('https://neio.pk/admin/media/upload',{method:'POST',headers:{cookie:admCookie},body:upForm}),env);
  const upLoc=decodeURIComponent(upResp.headers.get('location')||'');
  const mediaRow=sql.prepare("SELECT id,url FROM media WHERE title='Test Guide Image'").get();
  assert('media upload saves to db',upResp.status===302&&!!mediaRow&&mediaRow.url.startsWith('data:image/png;base64,')
    &&upLoc.includes('/media-db/'+mediaRow.id));
  const served=await worker.fetch(new Request('https://neio.pk/media-db/'+mediaRow.id),env);
  assert('media-db serves image bytes',served.status===200
    &&(served.headers.get('content-type')||'').includes('image/png')
    &&(await served.arrayBuffer()).byteLength>50);
  const mediaList2=await (await worker.fetch(new Request('https://neio.pk/admin/media',{headers:{cookie:admCookie}}),env)).text();
  assert('media list clean url, no data leak',mediaList2.includes('/media-db/'+mediaRow.id)
    &&!mediaList2.includes('data:image/png;base64,iVBOR'));
  // fake image reject
  const fakeForm=new FormData();fakeForm.set('_csrf',csrfMedia);
  fakeForm.set('image_data','data:image/png;base64,'+Buffer.from('<script>alert(1)</script>').toString('base64'));
  const fakeResp=await worker.fetch(new Request('https://neio.pk/admin/media/upload',{method:'POST',headers:{cookie:admCookie},body:fakeForm}),env);
  assert('fake image rejected',fakeResp.status===400);
  // new post publish with uploaded featured image
  const newForm=new FormData();newForm.set('_csrf',csrfMedia);
  newForm.set('title','Admin CRUD Test Guide');newForm.set('slug','admin-crud-test-guide');
  newForm.set('status','publish');newForm.set('tags','test');newForm.set('featured_image','/media-db/'+mediaRow.id);
  newForm.set('excerpt','x');newForm.set('meta_title','t');newForm.set('meta_description','d');
  newForm.set('focus_keyword','test');newForm.set('faq_json','');
  newForm.set('content_html','<p>'+'z'.repeat(2000)+'</p>');
  const newResp=await worker.fetch(new Request('https://neio.pk/admin/posts/new',{method:'POST',headers:{cookie:admCookie},body:newForm}),env);
  const crudRow=sql.prepare("SELECT id,status,featured_image FROM posts WHERE slug='admin-crud-test-guide'").get();
  assert('admin publish new post',newResp.status===302&&crudRow&&crudRow.status==='publish'
    &&crudRow.featured_image==='/media-db/'+mediaRow.id);
  const crudLive=await worker.fetch(new Request('https://neio.pk/admin-crud-test-guide/'),env);
  assert('new post live 200',crudLive.status===200);
  // edit post
  const editHtml=await (await worker.fetch(new Request('https://neio.pk/admin/posts/'+crudRow.id+'/edit',{headers:{cookie:admCookie}}),env)).text();
  assert('editor has delete confirm box',editHtml.includes('Delete this guide')
    &&editHtml.includes("confirm('Are you sure you want to delete this?"));
  assert('rich editor toolbar visual html tabs',editHtml.includes('adm-rte-bar')&&editHtml.includes('data-cmd="bold"')
    &&editHtml.includes('id="adm-tab-visual"')&&editHtml.includes('id="adm-tab-html"')&&editHtml.includes('contenteditable="true"'));
  assert('rich editor table quote link image buttons',editHtml.includes('adm-table-btn')&&editHtml.includes('adm-quote-btn')
    &&editHtml.includes('adm-link-btn')&&editHtml.includes('adm-img-btn'));
  assert('featured media picker + autosave + seo checks',editHtml.includes('adm-picker')&&editHtml.includes('adm-feat-pick')
    &&editHtml.includes('neio-admin-post-')&&editHtml.includes('adm-seo-checks')&&editHtml.includes('adm-word-count'));
  const csrfCrud=editHtml.match(/name="_csrf" value="([a-f0-9]+)"/)[1];
  const editForm=new FormData();for(const [k,v] of newForm.entries()) editForm.set(k,v);
  editForm.set('_csrf',csrfCrud);editForm.set('title','Admin CRUD Test Guide Updated');
  const editResp=await worker.fetch(new Request('https://neio.pk/admin/posts/'+crudRow.id+'/edit',{method:'POST',headers:{cookie:admCookie},body:editForm}),env);
  assert('admin edit post saves',editResp.status===302
    &&sql.prepare('SELECT title FROM posts WHERE id=?').get(crudRow.id).title==='Admin CRUD Test Guide Updated');
  // delete post
  const delForm=new FormData();delForm.set('_csrf',csrfCrud);
  const delResp=await worker.fetch(new Request('https://neio.pk/admin/posts/'+crudRow.id+'/delete',{method:'POST',headers:{cookie:admCookie},body:delForm}),env);
  assert('admin delete post works',delResp.status===302
    &&!sql.prepare('SELECT id FROM posts WHERE id=?').get(crudRow.id));
  const crudGone=await worker.fetch(new Request('https://neio.pk/admin-crud-test-guide/'),env);
  assert('deleted post 404 public',crudGone.status===404);

  const pageEditHtml=await (await worker.fetch(new Request('https://neio.pk/admin/pages/new',{headers:{cookie:admCookie}}),env)).text();
  assert('page rich editor toolbar visual html tabs',pageEditHtml.includes('adm-rte-bar')&&pageEditHtml.includes('data-cmd="bold"')
    &&pageEditHtml.includes('id="adm-tab-visual"')&&pageEditHtml.includes('id="adm-tab-html"')&&pageEditHtml.includes('contenteditable="true"'));
  assert('page editor media picker autosave seo',pageEditHtml.includes('adm-picker')&&pageEditHtml.includes('adm-img-pick')
    &&pageEditHtml.includes('neio-admin-page-')&&pageEditHtml.includes('adm-seo-checks')&&pageEditHtml.includes('adm-word-count'));
  // chaaron full guides scheduled SQL (22-25 Dec 9 AM PKT = 04:00 UTC)
  for(const [f,slug,dt] of [['italy-guide.sql','italy-visit-visa-guide-for-pakistanis','2026-12-22 04:00:00'],
    ['japan-guide.sql','japan-visit-visa-guide-for-pakistanis','2026-12-23 04:00:00'],
    ['bank-statement-guide.sql','bank-statement-required-for-visit-visa-pakistan','2026-12-24 04:00:00'],
    ['gulf-cv-guide.sql','cv-format-for-gulf-jobs-pakistan','2026-12-25 04:00:00']]){
    const gsql=fs.readFileSync('supabase/'+f,'utf8');
    assert(f+' scheduled full content',gsql.includes(slug)&&gsql.includes("'scheduled','"+dt+"'")
      &&gsql.length>15000&&(gsql.match(/"q":/g)||[]).length===8&&!gsql.includes('/blog/'+slug));
  }
  // ---- Apna analytics system (21 Dec 2026) ----
  const ana=await import('../src/analytics.js');
  assert('source google',ana.classifySource('https://www.google.com/search?q=uk+visa')==='Google');
  assert('source facebook',ana.classifySource('https://l.facebook.com/l.php?u=x')==='Facebook');
  assert('source direct',ana.classifySource('')==='Direct');
  assert('source utm whatsapp',ana.classifySource('','whatsapp')==='WhatsApp');
  assert('source internal',ana.classifySource('https://neio.pk/blog/')==='Neio.pk (internal)');
  const mob=ana.parseClient('Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36');
  assert('client mobile chrome android',mob.device==='Mobile'&&mob.browser==='Chrome'&&mob.os==='Android'&&mob.isBot===0);
  const gbot=ana.parseClient('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)');
  assert('bot googlebot detect',gbot.isBot===1&&gbot.botName==='Googlebot');
  assert('pkt day start',/^\d{4}-\d{2}-\d{2} 19:00:00$/.test(ana.pktDayStartSql(0,new Date('2026-12-21T10:00:00Z')))
    &&ana.pktDayStartSql(0,new Date('2026-12-21T10:00:00Z'))==='2026-12-20 19:00:00');
  // asal pageview record: Google se mobile visitor, Lahore
  await worker.fetch(new Request('https://neio.pk/qatar-visit-visa-guide-for-pakistanis/',{headers:{
    referer:'https://www.google.com/search?q=qatar+visa','cf-connecting-ip':'203.0.113.55','cf-ipcountry':'PK',
    'user-agent':'Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36'}}),env);
  const pvRow=sql.prepare("SELECT * FROM pageviews WHERE path='/qatar-visit-visa-guide-for-pakistanis/' ORDER BY id DESC LIMIT 1").get();
  assert('pageview recorded source/device/country',!!pvRow&&pvRow.source==='Google'&&pvRow.device==='Mobile'
    &&pvRow.country==='PK'&&pvRow.is_bot===0);
  assert('visitor hash, raw ip nahi',pvRow.visitor_hash.length===32&&!JSON.stringify(pvRow).includes('203.0.113.55'));
  // bot visit alag flag
  await worker.fetch(new Request('https://neio.pk/blog/',{headers:{
    'cf-connecting-ip':'66.249.66.1','user-agent':'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'}}),env);
  const botRow=sql.prepare("SELECT * FROM pageviews WHERE bot_name='Googlebot' ORDER BY id DESC LIMIT 1").get();
  assert('bot pageview flagged',!!botRow&&botRow.is_bot===1&&botRow.path==='/blog/');
  // admin apni visit count nahi
  const homeBefore=sql.prepare("SELECT COUNT(*) n FROM pageviews WHERE path='/'").get().n;
  await worker.fetch(new Request('https://neio.pk/',{headers:{cookie:admCookie,'user-agent':'Mozilla/5.0 (Windows NT 10.0) Chrome/120.0'}}),env);
  assert('admin visit not counted',sql.prepare("SELECT COUNT(*) n FROM pageviews WHERE path='/'").get().n===homeBefore);
  // admin/login/api track nahi
  const pvBefore=sql.prepare('SELECT COUNT(*) n FROM pageviews').get().n;
  await worker.fetch(new Request('https://neio.pk/admin/analytics',{headers:{cookie:admCookie}}),env);
  await worker.fetch(new Request('https://neio.pk/login'),env);
  await worker.fetch(new Request('https://neio.pk/api/posts'),env);
  assert('admin/login/api not tracked',sql.prepare('SELECT COUNT(*) n FROM pageviews').get().n===pvBefore);
  // kal + city wala sample data dashboard ke liye
  const insPv=sql.prepare(`INSERT INTO pageviews(path,source,country,city,device,browser,os,is_bot,bot_name,visitor_hash,created_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,datetime('now',?))`);
  insPv.run('/uk-visit-visa-guide-for-pakistanis/','Facebook','PK','Lahore','Mobile','Chrome','Android',0,'','hash-yesterday-visitor-00000001','-1 days');
  insPv.run('/uk-visit-visa-guide-for-pakistanis/','Google','PK','Karachi','Desktop','Chrome','Windows',0,'','hash-today-visitor-000000000001','-2 hours');
  insPv.run('/cv-maker/','Direct','AE','Dubai','Mobile','Safari','iOS',0,'','hash-today-visitor-000000000002','-1 hours');
  const anaPage=await worker.fetch(new Request('https://neio.pk/admin/analytics',{headers:{cookie:admCookie}}),env);
  const anaT=await anaPage.text();
  assert('admin analytics page 200 + cards',anaPage.status===200&&anaT.includes('Aaj (Today)')
    &&anaT.includes('Kal (Yesterday)')&&anaT.includes('Pichle 7 Din')&&anaT.includes('Pichle 30 Din')
    &&anaT.includes('Live (pichle 30 min)'));
  assert('analytics top articles + sources',anaT.includes('Top Articles')
    &&anaT.includes('/uk-visit-visa-guide-for-pakistanis/')&&anaT.includes('Traffic Source')
    &&anaT.includes('Facebook')&&anaT.includes('Google'));
  assert('analytics countries cities devices bots',anaT.includes('Pakistan')&&anaT.includes('Lahore')
    &&anaT.includes('Devices')&&anaT.includes('Mobile')&&anaT.includes('Bots')&&anaT.includes('Googlebot'));
  assert('analytics recent + gps note + privacy',anaT.includes('Live Recent Visits')
    &&anaT.includes('Exact GPS')&&anaT.includes('raw IP store nahi hota'));
  assert('analytics daily chart + range',anaT.includes('Rozana Traffic')&&anaT.includes('days=90'));
  const anaGuest=await worker.fetch(new Request('https://neio.pk/admin/analytics'),env);
  assert('analytics guest blocked',anaGuest.status===302);
  // GA4 attach admin se
  const csrfAna=anaT.match(/name="_csrf" value="([a-f0-9]+)"/)[1];
  const gaForm=new FormData();gaForm.set('_csrf',csrfAna);gaForm.set('ga_id','G-TEST123456');
  const gaResp=await worker.fetch(new Request('https://neio.pk/admin/analytics/ga',{method:'POST',headers:{cookie:admCookie},body:gaForm}),env);
  assert('ga4 attach saves',gaResp.status===302
    &&sql.prepare("SELECT value FROM settings WHERE key='ga_id'").get().value==='G-TEST123456');
  const homeGa=await (await worker.fetch(new Request('https://neio.pk/'),env)).text();
  assert('ga4 script on site',homeGa.includes('googletagmanager.com/gtag/js?id=G-TEST123456'));
  const gaBad=new FormData();gaBad.set('_csrf',csrfAna);gaBad.set('ga_id','UA-12345');
  const gaBadResp=await worker.fetch(new Request('https://neio.pk/admin/analytics/ga',{method:'POST',headers:{cookie:admCookie},body:gaBad}),env);
  assert('ga4 invalid id rejected',gaBadResp.status===302
    &&decodeURIComponent(gaBadResp.headers.get('location')||'').includes('err=')
    &&sql.prepare("SELECT value FROM settings WHERE key='ga_id'").get().value==='G-TEST123456');
  const setPage=await (await worker.fetch(new Request('https://neio.pk/admin/settings',{headers:{cookie:admCookie}}),env)).text();
  assert('settings ga4 field',setPage.includes('GA4 Measurement ID')&&setPage.includes('value="G-TEST123456"'));
  const anaSql=fs.readFileSync('supabase/analytics.sql','utf8');
  assert('analytics sql table+rpc+rls',anaSql.includes('create table if not exists public.pageviews')
    &&anaSql.includes('function public.neio_analytics')&&anaSql.includes('enable row level security')
    &&anaSql.includes('grant execute on function public.neio_analytics(integer) to service_role'));

  // Naye tools: Visa Photo Maker + Bank Statement Calculator (21 Dec 2026)
  const photoPage=await worker.fetch(new Request('https://neio.pk/visa-photo-maker/'),env);
  const photoT=await photoPage.text();
  assert('photo maker 200 + presets',photoPage.status===200&&photoT.includes('Visa Photo Maker')
    &&photoT.includes('Pakistan Passport / CNIC')&&photoT.includes('350 x 467')
    &&photoT.includes('USA Visa')&&photoT.includes('Canada Visa')
    &&photoT.includes('UAE Visa')&&photoT.includes('Saudi Visa'));
  assert('photo maker kb + sheet + privacy',photoT.includes('Under 50 KB')
    &&photoT.includes('Download 4x6 Print Sheet')
    &&photoT.includes('never uploaded to any server')
    &&photoT.includes('Make background white'));
  assert('photo maker seo faq schema',photoT.includes('Passport Size Photo')
    &&photoT.includes('FAQPage')&&photoT.includes('passport size photo size in Pakistan'));
  const bankPage=await worker.fetch(new Request('https://neio.pk/bank-statement-calculator/'),env);
  const bankT=await bankPage.text();
  assert('bank calculator 200 + honest framing',bankPage.status===200
    &&bankT.includes('Bank Statement Calculator')
    &&bankT.includes('no fixed official minimum')
    &&bankT.includes('Calculate My Bank Statement'));
  assert('bank calculator countries + faq',bankT.includes('United Kingdom')
    &&bankT.includes('Schengen')&&bankT.includes('FAQPage')
    &&bankT.includes('How much bank balance is required'));
  const hubT=await (await worker.fetch(new Request('https://neio.pk/all-tools/'),env)).text();
  assert('tools hub lists new tools',hubT.includes('/visa-photo-maker/')
    &&hubT.includes('/bank-statement-calculator/'));
  const smT=await (await worker.fetch(new Request('https://neio.pk/sitemap.xml'),env)).text();
  assert('sitemap has new tools',smT.includes('https://neio.pk/visa-photo-maker/')
    &&smT.includes('https://neio.pk/bank-statement-calculator/'));
  const llmsT=await (await worker.fetch(new Request('https://neio.pk/llms.txt'),env)).text();
  assert('llms lists new tools',llmsT.includes('visa-photo-maker')
    &&llmsT.includes('bank-statement-calculator'));
  for(const toolSlug of ['visa-photo-maker','bank-statement-calculator']){
    const sv=await worker.fetch(new Request('https://neio.pk/api/tool-data',{method:'POST',
      headers:{cookie:admCookie,'content-type':'application/json'},
      body:JSON.stringify({tool:toolSlug,name:'Test set',data:{fields:{'#x':{v:'1'}}}})}),env);
    assert('login save '+toolSlug,sv.status===200);
  }
  assert('guest browser save script on new tools',photoT.includes('neio_tool_guest_')
    &&bankT.includes('Clear browser data'));

  // Hero/FAQ fix (22 Dec 2026): 4 visit heroes + Thailand 8 FAQs
  for(const c of ['italy','japan','thailand','malaysia']){
    const seed=fs.readFileSync(`supabase/${c}-guide.sql`,'utf8');
    assert(`hero fix ${c} seed image`,seed.includes(`/images-webp/neio-visit-${c}-hero.webp`)
      &&!seed.includes(`neio-post-jobs-${c}-v5.webp`));
    const b64=fs.readFileSync(`public/images-b64/neio-visit-${c}-hero.webp.txt`,'utf8').trim();
    const bytes=Buffer.from(b64,'base64');
    assert(`hero fix ${c} webp b64 valid`,bytes.length>10000
      &&bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP');
  }
  const thaiSeed=fs.readFileSync('supabase/thailand-guide.sql','utf8');
  assert('thailand seed 8 faqs content+schema',thaiSeed.includes('<h2>FAQs</h2>')
    &&(thaiSeed.match(/<h3>/g)||[]).length>=8
    &&thaiSeed.includes('Is Thailand visa on arrival available for Pakistani passport holders?')
    &&thaiSeed.includes('Can I show the e-Visa on my phone?')
    &&thaiSeed.indexOf('<h2>FAQs</h2>')<thaiSeed.indexOf('<h2>Related Guides and Free Tools</h2>'));
  const fixSql=fs.readFileSync('supabase/hero-faq-fix.sql','utf8');
  assert('hero faq fix sql idempotent',fixSql.includes("slug='italy-visit-visa-guide-for-pakistanis'")
    &&fixSql.includes("slug='malaysia-evisa-guide-for-pakistanis'")
    &&fixSql.includes("content_html not like '%<h2>FAQs</h2>%'")
    &&fixSql.includes('faq_json='));
  const manifest=fs.readFileSync('src/lib/webp-manifest.js','utf8');
  assert('hero fix manifest entries',['italy','japan','thailand','malaysia']
    .every(c=>manifest.includes(`"neio-visit-${c}-hero.webp":[1024,576]`)));
  const {heroFaqFixDone,HERO_FIX_IMAGES}=await import('../src/lib/publish.js');
  const fakeDb=rows=>({prepare(){return{bind(){return this;},
    async all(){return{results:rows};}};}});
  const fixedRows=Object.entries(HERO_FIX_IMAGES).map(([slug,featured_image])=>({slug,featured_image,has_faq:true}));
  assert('hero fix state done when fixed',await heroFaqFixDone(fakeDb(fixedRows))===true);
  const staleRows=fixedRows.map(r=>r.slug.startsWith('italy')?{...r,featured_image:'/images-webp/neio-post-jobs-italy-v5.webp'}:r);
  assert('hero fix state pending when stale',await heroFaqFixDone(fakeDb(staleRows))===false);
  const noFaqRows=fixedRows.map(r=>r.slug.startsWith('thailand')?{...r,has_faq:false}:r);
  assert('hero fix state pending without thailand faqs',await heroFaqFixDone(fakeDb(noFaqRows))===false);


console.log('ALL ASSERTIONS DONE');
