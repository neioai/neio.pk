// Postgres-semantics regression test for signup 500 (19 Dec 2026).
// Asal wajah: RPC neio_query `INSERT ... RETURNING id` ko
// `SELECT ... FROM (INSERT ...) t` mein wrap karta tha — Postgres mein
// INSERT FROM-subquery mein syntax error hai. SQLite mock ye nahi pakadta tha.
// Ye mock RPC ke exact rules emulate karta hai: param substitution (pehla ?
// har dafa), select/with/returning par FROM-wrap, aur PG validity check.
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
const sql=new DatabaseSync(':memory:');
sql.exec(fs.readFileSync('src/db/schema.sql','utf8'));

function quoteLiteral(v){
  if(v===null||v===undefined) return 'NULL';
  if(typeof v==='number'||typeof v==='boolean') return String(v);
  return "'"+String(v).replace(/'/g,"''")+"'";
}
// Live public.neio_query PURANA version hai: INSERT ... RETURNING ko
// FROM (insert ...) mein wrap karke 'syntax error at or near "INTO"' deta hai.
// POST /api/admin/fix-rpc CREATE OR REPLACE bhejta hai, us ke baad RPC sahi
// (schema.sql wala CTE wrap) ho jata hai. Mock dono states emulate karta hai.
let rpcFixed=false;
function neioQuery(q,params=[]){
  let text=q;
  for(const p of params) text=text.replace('?',quoteLiteral(p)); // regexp_replace bina 'g': pehla match
  if(/^\s*create or replace function public\.neio_query/i.test(text)){
    if(!/with _r as/i.test(text)) throw new Error('fix-rpc body mein CTE wrap nahi');
    rpcFixed=true; return {rows:[],changes:0};
  }
  if(/^\s*(revoke|grant)\s/i.test(text)) return {rows:[],changes:0};
  if(!rpcFixed&&/^\s*insert\s/i.test(text)&&/returning\s/i.test(text))
    throw new Error('syntax error at or near "INTO"');
  let inner=null;
  if(/^\s*(select|with)\s/i.test(text)){
    inner=text;
  } else if(rpcFixed&&/^\s*insert\s/i.test(text)&&/returning\s/i.test(text)){
    inner=text; // sahi RPC: with _r as (insert...returning) select from _r
  }
  // sqlite execution ke liye PG->sqlite translation
  let s=(inner??text)
    .replace(/now\(\) \+ interval '(\d+) (hours|days)'/g,"datetime('now','+$1 $2')")
    .replace(/now\(\)/g,"datetime('now')").replace(/\bILIKE\b/g,'LIKE');
  const cte=s.match(/^WITH _ins AS \(([\s\S]+) RETURNING id\) SELECT id FROM _ins$/i);
  if(cte){
    const r=sql.prepare(cte[1]).run();
    return {rows:[{id:Number(r.lastInsertRowid)}],changes:1};
  }
  if(/^\s*(select|with)\s/i.test(s)){
    const rows=sql.prepare(s).all();
    return {rows,changes:rows.length};
  }
  const r=sql.prepare(s.replace(/\s+RETURNING id$/i,'')).run();
  return {rows:/RETURNING id/i.test(s)?[{id:Number(r.lastInsertRowid)}]:[],changes:Number(r.changes)};
}

const realFetch=globalThis.fetch;
globalThis.fetch=async(url,opts={})=>{
  if(String(url).includes('/rest/v1/rpc/neio_query')){
    const {q,params}=JSON.parse(opts.body);
    try{ return Response.json(neioQuery(q,params)); }
    catch(e){ return Response.json({message:String(e.message)},{status:400}); }
  }
  if(String(url).includes('api.resend.com')) return Response.json({id:'mock'});
  return realFetch(url,opts);
};
const worker=(await import('../src/index.js')).default;
const env={SUPABASE_URL:'https://mock.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'mock',RESEND_API_KEY:'mock',SITE_URL:'https://neio.pk'};
let fail=0;
const check=(name,cond,extra='')=>{console.log((cond?'PASS':'FAIL'),name,extra);if(!cond)fail++;};

// Root cause proof: purana live RPC plain INSERT..RETURNING par INTO error
let threw=false;
try{ neioQuery("INSERT INTO users(name,email,pass_hash,salt) VALUES('X','x@x.pk','h','s') RETURNING id"); }
catch(e){ threw=/INTO/.test(e.message); }
check('old live RPC INSERT..RETURNING syntax error at INTO',threw);

// Fix se pehle register fail hona chahiye (owner wala bug)
let r0=await worker.fetch(new Request('https://neio.pk/api/auth/register',{method:'POST',
  headers:{'content-type':'application/json'},
  body:JSON.stringify({name:'Test',email:'test19dec@neio.pk',password:'Test12345'})}),env);
check('register before fix-rpc fails',r0.status>=400,String(r0.status));

// Auto-fix endpoint (users 0, bina key)
r0=await worker.fetch(new Request('https://neio.pk/api/admin/fix-rpc',{method:'POST'}),env);
let b0=await r0.text();
check('POST /api/admin/fix-rpc ok + test_insert',r0.status===200&&b0.includes('"ok":true'),r0.status+' '+b0.slice(0,200));
check('fix-rpc test user cleanup (users 0)',sql.prepare('SELECT COUNT(*) n FROM users').get().n===0);

// Debug-auth ab pass
r0=await worker.fetch(new Request('https://neio.pk/api/admin/debug-auth',{method:'POST'}),env);
b0=await r0.text();
check('POST /api/admin/debug-auth ok',r0.status===200&&b0.includes('"ok":true'),r0.status+' '+b0.slice(0,160));

// Register (owner wala exact case)
let r=await worker.fetch(new Request('https://neio.pk/api/auth/register',{method:'POST',
  headers:{'content-type':'application/json'},
  body:JSON.stringify({name:'Test',email:'test19dec@neio.pk',password:'Test12345'})}),env);
let body=await r.text();
check('POST /api/auth/register 200',r.status===200,r.status+' '+body.slice(0,120));
const cookie=(r.headers.get('set-cookie')||'').split(';')[0];
check('session cookie set',/^neio_session=[a-f0-9]{64}$/.test(cookie));
check('user row inserted',sql.prepare('SELECT COUNT(*) n FROM users').get().n===1);
check('session row inserted',sql.prepare('SELECT COUNT(*) n FROM sessions').get().n===1);

// Duplicate register -> 400 JSON, 500 nahi
r=await worker.fetch(new Request('https://neio.pk/api/auth/register',{method:'POST',
  headers:{'content-type':'application/json'},
  body:JSON.stringify({name:'Test',email:'test19dec@neio.pk',password:'Test12345'})}),env);
check('duplicate register 400',r.status===400,r.status+' '+(await r.text()).slice(0,100));

// Login sahi password (hash verify + session insert)
r=await worker.fetch(new Request('https://neio.pk/api/auth/login',{method:'POST',
  headers:{'content-type':'application/json'},
  body:JSON.stringify({email:'test19dec@neio.pk',password:'Test12345'})}),env);
check('login 200',r.status===200,r.status+' '+(await r.text()).slice(0,100));

// /api/auth/me cookie ke sath
r=await worker.fetch(new Request('https://neio.pk/api/auth/me',{headers:{cookie}}),env);
body=await r.text();
check('me logged in',r.status===200&&body.includes('test19dec@neio.pk'),body.slice(0,120));

// tool_data insert bhi RETURNING wala tha — wahi bug wahan bhi tha
r=await worker.fetch(new Request('https://neio.pk/api/tool-data',{method:'POST',
  headers:{cookie,'content-type':'application/json'},
  body:JSON.stringify({tool:'cv-maker',name:'My CV',data:{name:'Test'}})}),env);
check('tool-data save 200 + id',r.status===200&&(await r.text()).includes('"id":1'),String(r.status));

console.log(fail?`\n${fail} FAIL`:'\nALL PASS');
process.exit(fail?1:0);
