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
console.log('ALL ASSERTIONS DONE');
