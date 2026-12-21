// Neio.pk visa tools — premium pro shell around the imported WordPress tool pages.
// The imported page.content_html (markup, inline script, fee/data figures) is rendered
// raw and untouched inside .tool-shell; this module only adds the hero, save/restore
// panels and a generic state serializer that works for all five tools.
// Save/restore API (src/index.js): POST/GET/DELETE /api/tool-data, login required,
// max 20 saved sets per tool. Guests use every tool in full; only saving, restoring
// and keeping multiple saved sets need a free account.

import {webAppSchema,breadcrumbSchema,faqSchema,parseFaqs} from './seo.js';
import {t,toolName} from './i18n.js';
export const TOOL_META = {
  'visa-document-checklist-builder': {
    name: 'Visa Document Checklist',
    icon: '✅',
    desc: 'Build a document checklist for your route and applicant type, tick documents off as you prepare them, then print or download the list.',
    advanced: [
      'Save checklists for different routes and applicant types',
      'Restore a saved checklist with your ticked documents kept',
      'Keep up to 20 saved checklists in your account',
    ],
  },
  'visa-fee-calculator': {
    name: 'Visa Fee Calculator',
    icon: '🧮',
    desc: 'Work out the government visitor visa fee for your route and number of applicants, in the official currency, with an optional rupee conversion at your own rate.',
    advanced: [
      'Save fee calculations for different routes and family sizes',
      'Restore a saved calculation and see the total again',
      'Keep up to 20 saved calculations in your account',
    ],
  },
  'visa-refusal-self-audit': {
    name: 'Visa Refusal Self-Audit',
    icon: '🔍',
    desc: 'Tick the wording that matches your refusal letter and read a plain-words card for each ground, so you can prepare your next application with a clear head.',
    advanced: [
      'Save the grounds you selected for later reading',
      'Restore a saved audit and re-read your cards anytime',
      'Keep up to 20 saved audits in your account',
    ],
  },
  'visa-timeline-planner': {
    name: 'Visa Timeline Planner',
    icon: '🗓️',
    desc: 'Plan backwards from your travel month: choose your route and how many weeks early you want to start, and get a step-by-step start date plan.',
    advanced: [
      'Save timeline plans for different travel months',
      'Restore a saved plan and adjust your dates anytime',
      'Keep up to 20 saved plans in your account',
    ],
  },
  'cover-letter-outline-builder': {
    name: 'Cover Letter Builder',
    icon: '✉️',
    desc: 'Build a cover letter outline for your route, purpose and applicant type — headings and prompts you then write in your own words.',
    advanced: [
      'Save outlines for different routes and purposes',
      'Restore a saved outline and rebuild it anytime',
      'Keep up to 20 saved outlines in your account',
    ],
  },
  'visa-photo-maker': {
    name: 'Visa Photo Maker',
    icon: '📸',
    desc: 'Make passport and visa size photos free in your browser: Pakistan, DGIP, USA, UK, Schengen, Canada, UAE and Saudi sizes, KB resize and print sheet.',
    advanced: [
      'Save your country size and KB limit settings',
      'Restore your settings on any device',
      'Keep up to 20 saved photo setups in your account',
    ],
  },
  'bank-statement-calculator': {
    name: 'Bank Statement Calculator',
    icon: '🏦',
    desc: 'Estimate the bank balance you need for a visit visa from your real trip cost, with a safety buffer and statement checklist.',
    advanced: [
      'Save calculations for different countries and trips',
      'Restore a saved calculation and compare balances',
      'Keep up to 20 saved calculations in your account',
    ],
  },
};

const CSS = `
.neio-tool-page{font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.neio-tool-hero{background:linear-gradient(135deg,#0B2A4A 0%,#0a3a3a 55%,#059669 130%);color:#fff;padding:52px 0 64px;position:relative;overflow:hidden}
.neio-tool-hero:before{content:"";position:absolute;right:-120px;top:-120px;width:380px;height:380px;border-radius:50%;background:rgba(5,150,105,.28)}
.neio-tool-hero:after{content:"";position:absolute;right:140px;bottom:-190px;width:300px;height:300px;border-radius:50%;background:rgba(255,255,255,.07)}
.neio-tool-hero .wrap{position:relative;z-index:1}
.neio-tool-crumb{font-size:13.5px;font-weight:700;color:#bfe3d2;margin-bottom:18px}
.neio-tool-crumb a{color:#fff}
.neio-tool-hero-row{display:flex;gap:20px;align-items:flex-start}
.neio-tool-ic{flex:0 0 auto;width:76px;height:76px;border-radius:20px;background:rgba(255,255,255,.13);border:1px solid rgba(255,255,255,.3);display:flex;align-items:center;justify-content:center;font-size:38px;box-shadow:0 14px 30px rgba(0,0,0,.22)}
.neio-tool-hero h1{font-size:clamp(28px,4.6vw,44px);line-height:1.14;margin:0 0 10px;font-weight:900;max-width:780px}
.neio-tool-hero p{color:#d9ecdf;font-size:17px;max-width:700px;margin:0}
.neio-tool-pills{display:flex;flex-wrap:wrap;gap:9px;margin-top:22px}
.neio-tool-pills span{background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.3);padding:6px 14px;border-radius:999px;font-weight:700;font-size:13.5px}
.neio-tool-main{margin-top:-34px;position:relative;z-index:2;padding-bottom:8px}
.neio-tool-banner{border-radius:16px;padding:16px 20px;margin-bottom:18px;font-size:15.5px;display:flex;gap:12px;align-items:flex-start;box-shadow:0 10px 26px rgba(11,42,74,.10)}
.neio-tool-banner.guest{background:#fff8ec;border:1.5px solid #f2d492;color:#5c4a12}
.neio-tool-banner.member{background:#e6f4ec;border:1.5px solid #a9d8c2;color:#065f46}
.neio-tool-banner a{font-weight:800;text-decoration:underline}
.neio-tool-shell-card{background:#fff;border:1px solid #dce8df;border-radius:22px;box-shadow:0 18px 44px rgba(11,42,74,.10);padding:clamp(20px,4vw,42px)}
.tool-shell{max-width:920px;margin:0 auto;font-size:16.5px;color:#12212e}
.tool-shell h2{color:#0B2A4A;font-size:clamp(21px,3vw,27px);font-weight:900;line-height:1.25;margin:34px 0 12px}
.tool-shell h2:first-child{margin-top:0}
.tool-shell h3{color:#0B2A4A;font-size:18px;font-weight:800;margin:24px 0 8px}
.tool-shell p{margin:0 0 14px}
.tool-shell ul,.tool-shell ol{margin:0 0 16px;padding-left:22px}
.tool-shell li{margin-bottom:7px}
.tool-shell label{font-weight:700;color:#0B2A4A}
.tool-shell input[type=number],.tool-shell input[type=text],.tool-shell input[type=month],.tool-shell input[type=date],.tool-shell select,.tool-shell textarea{border-radius:10px;font:inherit;background:#fbfdfc;max-width:100%}
.tool-shell input[type=checkbox],.tool-shell input[type=radio]{width:18px;height:18px;accent-color:#059669;vertical-align:-3px}
.tool-shell button{border-radius:10px;font:inherit;font-weight:800}
.tool-shell button:hover{filter:brightness(1.08)}
.tool-shell table{width:100%;border-collapse:collapse;margin:16px 0;display:block;overflow-x:auto}
.tool-shell th{background:#0B2A4A;color:#fff;text-align:left;padding:11px 14px}
.tool-shell td{padding:10px 14px;border-bottom:1px solid #dce8df}
.tool-shell img{max-width:100%;height:auto;border-radius:14px}
.neio-tool-panels{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:22px}
.neio-tool-panel{background:#fff;border:1px solid #dce8df;border-radius:20px;box-shadow:0 12px 30px rgba(11,42,74,.07);padding:24px}
.neio-tool-panel h2{color:#0B2A4A;font-size:21px;font-weight:900;margin:0 0 8px}
.neio-tool-panel p{color:#5b6b78;font-size:15px;margin:0 0 14px}
.neio-tool-adv{list-style:none;margin:0 0 18px;padding:0}
.neio-tool-adv li{padding:7px 0 7px 30px;position:relative;font-size:15px;border-bottom:1px solid #eef4f0}
.neio-tool-adv li:last-child{border-bottom:none}
.neio-tool-adv li:before{content:"✓";position:absolute;left:0;top:6px;width:21px;height:21px;border-radius:50%;background:#e6f4ec;color:#047857;font-weight:900;font-size:12.5px;display:flex;align-items:center;justify-content:center}
.neio-tool-actions{display:flex;flex-wrap:wrap;gap:10px}
.neio-tool-btn{display:inline-flex;align-items:center;gap:8px;background:linear-gradient(135deg,#059669,#047857);color:#fff!important;font-weight:800;padding:12px 20px;border-radius:12px;border:none;cursor:pointer;font:inherit;font-size:15px;box-shadow:0 8px 20px rgba(5,150,105,.25);text-decoration:none}
.neio-tool-btn:hover{text-decoration:none;filter:brightness(1.06)}
.neio-tool-btn.ghost{background:#fff;color:#0B2A4A!important;border:1.5px solid #dce8df;box-shadow:none}
.neio-tool-btn.small{padding:8px 14px;font-size:13.5px;border-radius:9px}
.neio-tool-btn.danger{background:#fdf0f0;color:#b91c1c!important;border:1.5px solid #f3d2d2;box-shadow:none}
.neio-tool-btn[disabled]{opacity:.55;cursor:wait}
.neio-tool-lock{background:#f4f8f6;border:1.5px dashed #b9d4c4;border-radius:14px;padding:18px;text-align:center;color:#33513f;font-size:15px}
.neio-tool-lock .neio-tool-actions{justify-content:center;margin-top:14px}
.neio-tool-saved{list-style:none;margin:0;padding:0}
.neio-tool-saved li{display:flex;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid #eef4f0}
.neio-tool-saved li:last-child{border-bottom:none}
.neio-tool-saved .neio-tool-saved-meta{flex:1;min-width:0}
.neio-tool-saved .neio-tool-saved-name{font-weight:800;color:#0B2A4A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.neio-tool-saved .neio-tool-saved-date{font-size:12.5px;color:#5b6b78}
.neio-tool-empty{color:#5b6b78;font-size:15px;background:#f4f8f6;border-radius:12px;padding:16px;text-align:center}
.neio-tool-related{margin-top:34px}
.neio-tool-related h2{color:#0B2A4A;font-size:23px;font-weight:900;margin:0 0 16px}
.neio-tool-related-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:16px}
.neio-tool-related-card{background:#fff;border:1px solid #dce8df;border-radius:16px;padding:18px;box-shadow:0 6px 18px rgba(11,42,74,.05);display:block;color:#12212e}
.neio-tool-related-card:hover{text-decoration:none;border-color:#059669}
.neio-tool-related-card .neio-tool-related-ic{font-size:28px}
.neio-tool-related-card b{display:block;color:#0B2A4A;margin:8px 0 4px}
.neio-tool-related-card span{font-size:13.5px;color:#5b6b78}
.neio-tool-maint{background:#fff;border:1px solid #dce8df;border-radius:22px;box-shadow:0 18px 44px rgba(11,42,74,.10);padding:clamp(26px,5vw,48px);text-align:center}
.neio-tool-maint .neio-tool-maint-ic{font-size:46px}
.neio-tool-maint h2{color:#0B2A4A;font-weight:900;margin:12px 0 8px}
.neio-tool-maint p{color:#5b6b78;max-width:560px;margin:0 auto 20px}
.neio-tool-toast{position:fixed;left:50%;bottom:26px;transform:translate(-50%,80px);background:#0B2A4A;color:#fff;font-weight:700;font-size:15px;padding:13px 22px;border-radius:13px;box-shadow:0 16px 38px rgba(11,42,74,.35);z-index:200;opacity:0;transition:transform .3s,opacity .3s;max-width:min(92vw,520px);text-align:center}
.neio-tool-toast.show{transform:translate(-50%,0);opacity:1}
.neio-tool-sticky{display:none}

/* Inner imported tool form polish (overrides WP inline styles) */
.tool-shell{overflow-wrap:break-word}
.tool-shell label{display:inline-block;margin-bottom:2px}
.tool-shell input[type=number],.tool-shell input[type=text],.tool-shell input[type=month],.tool-shell input[type=date],.tool-shell select,.tool-shell textarea{display:block;width:100%;max-width:560px;padding:13px 15px!important;border:1.5px solid #cfe0d6!important;border-radius:12px!important;font-size:16px!important;color:#12212e!important;background:#fbfdfc!important;min-height:50px}
.tool-shell input:focus,.tool-shell select:focus,.tool-shell textarea:focus{outline:none;border-color:#059669!important;box-shadow:0 0 0 3px rgba(5,150,105,.16)}
.tool-shell label:has(>input[type=checkbox]),.tool-shell label:has(>input[type=radio]){display:flex;align-items:center;gap:11px;background:#f4faf6;border:1.5px solid #d8ecdf;border-radius:13px;padding:13px 16px;margin:0 0 10px;cursor:pointer;max-width:560px;font-weight:700}
.tool-shell label:has(>input[type=checkbox]:checked),.tool-shell label:has(>input[type=radio]:checked){border-color:#059669;background:#e6f4ec}
.tool-shell label>input[type=checkbox],.tool-shell label>input[type=radio]{flex:0 0 auto;width:21px;height:21px}
.tool-shell p:has(>button){display:flex;flex-wrap:wrap;gap:10px;margin:18px 0}
.tool-shell button{background:linear-gradient(135deg,#059669,#047857)!important;color:#fff!important;border:none!important;padding:13px 22px!important;border-radius:12px!important;min-height:50px;font-size:15.5px;cursor:pointer;box-shadow:0 8px 20px rgba(5,150,105,.22)}
.tool-shell button:active{transform:translateY(1px)}
.tool-shell [id$="-result"]{background:#f4faf6!important;border:1.5px solid #d8ecdf!important;border-radius:16px!important;padding:22px!important;margin:18px 0;scroll-margin-top:96px}
.tool-shell [id$="-result"]:empty{display:none}
.tool-shell [id$="-result"] h2,.tool-shell [id$="-result"] h3{margin-top:0}
.tool-shell [id$="-progress"]{font-weight:800;color:#047857!important}
.tool-shell details{border:1.5px solid #dce8df;border-radius:14px;padding:14px 18px;margin:10px 0;background:#fbfdfc}
.tool-shell summary{cursor:pointer;font-weight:800;color:#0B2A4A}
.tool-shell blockquote{margin:18px 0;padding:14px 18px;background:#f0f7f2;border-left:4px solid #059669;border-radius:0 12px 12px 0}
@media(max-width:760px){
 .tool-shell{font-size:16px}
 .tool-shell p:has(>button) button{flex:1 1 100%}
 .tool-shell input[type=number],.tool-shell input[type=text],.tool-shell input[type=month],.tool-shell input[type=date],.tool-shell select,.tool-shell label:has(>input[type=checkbox]){max-width:none}
 .tool-shell [id$="-result"]{padding:17px!important}
 .neio-tool-shell-card{border-radius:18px}
 .neio-tool-banner{padding:14px 16px}
 .neio-tool-saved li{flex-wrap:wrap}
}
@media(max-width:820px){.neio-tool-panels{grid-template-columns:1fr}}
@media(max-width:760px){
 .neio-tool-hero{padding:38px 0 56px}
 .neio-tool-hero-row{gap:14px}
 .neio-tool-ic{width:58px;height:58px;font-size:29px;border-radius:16px}
 .neio-tool-page{padding-bottom:78px}
 .neio-tool-sticky{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:150;background:rgba(255,255,255,.97);backdrop-filter:blur(10px);border-top:1px solid #dce8df;padding:10px 12px calc(10px + env(safe-area-inset-bottom));gap:8px}
 .neio-tool-sticky button{flex:1;padding:12px 4px;font-size:14px}
 .neio-tool-toast{bottom:92px}
}
@media print{
 .neio-tool-hero,.neio-tool-banner,.neio-tool-panels,.neio-tool-related,.neio-tool-sticky,.neio-tool-toast{display:none!important}
 .neio-tool-main{margin-top:0}
 .neio-tool-shell-card{box-shadow:none;border:none;padding:0}
}
`;

// Client script: generic save / restore / print / share for every tool.
// State keys, in priority order: #id, name (name=value for checkbox/radio),
// .class:value (refusal grounds, fee compare boxes), label text (checklist
// tick-boxes the tool generates after Build), then field index as last resort.
const CLIENT_JS = `
(function(){
'use strict';
var cfg=window.NEIO_TOOL||{};
var slug=cfg.slug||'';
var toolName=cfg.name||'Tool';
var shell=document.querySelector('.tool-shell');
var toastEl=document.getElementById('neio-tool-toast');
var toastTimer=null;
function toast(msg){
  if(!toastEl)return;
  toastEl.textContent=msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){toastEl.classList.remove('show');},3600);
}
function fields(){
  if(!shell)return[];
  var all=shell.querySelectorAll('input,select,textarea'),out=[];
  for(var i=0;i<all.length;i++){
    var t=(all[i].type||'').toLowerCase();
    if(t==='file'||t==='submit'||t==='button'||t==='reset'||t==='image')continue;
    out.push(all[i]);
  }
  return out;
}
function keyFor(el,index,used){
  var t=(el.type||'').toLowerCase();
  var checkable=(t==='checkbox'||t==='radio');
  var key='';
  if(el.id)key='#'+el.id;
  else if(el.name)key=checkable?('name:'+el.name+'='+el.value):('name:'+el.name);
  else if(checkable&&el.className&&el.value&&el.value!=='on')key='.'+String(el.className).trim().split(/\\s+/)[0]+':'+el.value;
  else if(checkable&&el.closest&&el.closest('label')){
    var lt=el.closest('label').textContent.replace(/\\s+/g,' ').trim().slice(0,140);
    if(lt)key='lbl:'+lt;
  }
  if(!key)key='idx:'+index;
  if(used[key])key=key+'@'+index;
  used[key]=true;
  return key;
}
function serialize(){
  var list=fields(),used={},out={};
  list.forEach(function(el,i){
    var t=(el.type||'').toLowerCase(),key=keyFor(el,i,used);
    if(t==='checkbox'||t==='radio')out[key]={c:!!el.checked};
    else if(el.tagName==='SELECT'&&el.multiple){
      var vals=[];
      for(var j=0;j<el.options.length;j++)if(el.options[j].selected)vals.push(el.options[j].value);
      out[key]={m:vals};
    }
    else out[key]={v:el.value};
  });
  return {v:1,tool:slug,savedAt:new Date().toISOString(),fields:out};
}
function fire(el){
  el.dispatchEvent(new Event('input',{bubbles:true}));
  el.dispatchEvent(new Event('change',{bubbles:true}));
}
function applyFields(map){
  var list=fields(),used={},byKey={};
  list.forEach(function(el,i){byKey[keyFor(el,i,used)]=el;});
  var applied=0;
  Object.keys(map).forEach(function(key){
    var el=byKey[key];
    if(!el)return;
    var entry=map[key]||{};
    var t=(el.type||'').toLowerCase();
    if(t==='checkbox'||t==='radio')el.checked=!!entry.c;
    else if(el.tagName==='SELECT'&&el.multiple&&Array.isArray(entry.m)){
      for(var j=0;j<el.options.length;j++)el.options[j].selected=entry.m.indexOf(el.options[j].value)>-1;
    }
    else if(typeof entry.v!=='undefined')el.value=entry.v;
    fire(el);
    applied++;
  });
  return applied;
}
function primaryButton(){
  if(!shell)return null;
  var btns=shell.querySelectorAll('button');
  for(var i=0;i<btns.length;i++){
    if(/(build|calc|show)/i.test(btns[i].id||''))return btns[i];
  }
  for(var j=0;j<btns.length;j++){
    if(/^\\s*(build|calculate|show)/i.test(btns[j].textContent||''))return btns[j];
  }
  return null;
}
function restore(data,opts){
  var map=(data&&data.fields&&typeof data.fields==='object')?data.fields:(data||{});
  applyFields(map);
  // Tools build their result on a button press, so press it once the inputs
  // are back in place; this also generates tick-boxes (checklist) that only
  // exist after Build, which the second pass then restores.
  var btn=primaryButton();
  if(btn)btn.click();
  var compareChecked=Object.keys(map).some(function(k){return k.indexOf('compare')>-1&&map[k]&&map[k].c;});
  if(compareChecked&&shell){
    var cbtn=shell.querySelector('button[id*="compare"]');
    if(cbtn)cbtn.click();
  }
  applyFields(map);
  if(shell&&!(opts&&opts.noScroll))shell.scrollIntoView({behavior:'smooth',block:'start'});
}
function apiError(res){
  return res.json().catch(function(){return{};}).then(function(b){
    throw new Error((b&&b.error)||('Request failed ('+res.status+')'));
  });
}
var savedBox=document.getElementById('neio-tool-saved-list');
function renderSaved(items){
  if(!savedBox)return;
  savedBox.innerHTML='';
  if(!items||!items.length){
    var empty=document.createElement('div');
    empty.className='neio-tool-empty';
    empty.textContent='Nothing saved yet. Fill in the tool above and press Save.';
    savedBox.appendChild(empty);
    return;
  }
  var ul=document.createElement('ul');
  ul.className='neio-tool-saved';
  items.forEach(function(item){
    var li=document.createElement('li');
    var meta=document.createElement('div');
    meta.className='neio-tool-saved-meta';
    var name=document.createElement('div');
    name.className='neio-tool-saved-name';
    name.textContent=item.name||'Saved';
    var date=document.createElement('div');
    date.className='neio-tool-saved-date';
    date.textContent=item.updated_at?('Saved '+String(item.updated_at).slice(0,16).replace('T',' ')):'';
    meta.appendChild(name);meta.appendChild(date);
    var load=document.createElement('button');
    load.type='button';load.className='neio-tool-btn small';load.textContent='Load';
    load.addEventListener('click',function(){
      var data=item.data;
      if(typeof data==='undefined'&&typeof item.data_json==='string'){
        try{data=JSON.parse(item.data_json);}catch(e){data=null;}
      }
      if(!data){toast('This saved set could not be read.');return;}
      restore(data);
      toast('Loaded: '+(item.name||'saved set'));
    });
    var del=document.createElement('button');
    del.type='button';del.className='neio-tool-btn small danger';del.textContent='Delete';
    del.addEventListener('click',function(){
      if(!window.confirm('Delete "'+(item.name||'this saved set')+'"?'))return;
      del.disabled=true;
      fetch('/api/tool-data/'+item.id,{method:'DELETE'})
        .then(function(res){if(!res.ok)return apiError(res);toast('Deleted.');refreshSaved();})
        .catch(function(err){del.disabled=false;toast(err.message||'Delete failed. Please try again.');});
    });
    li.appendChild(meta);li.appendChild(load);li.appendChild(del);
    ul.appendChild(li);
  });
  savedBox.appendChild(ul);
}
function refreshSaved(){
  if(!window.NEIO_USER||!savedBox)return;
  fetch('/api/tool-data?tool='+encodeURIComponent(slug))
    .then(function(res){if(!res.ok)return apiError(res);return res.json();})
    .then(function(b){renderSaved(b.items||[]);})
    .catch(function(err){toast(err.message||'Saved list could not be loaded.');});
}
function lockMessage(){
  toast('Saving needs a free account. The tool itself stays fully usable without one.');
  var panel=document.getElementById('neio-tool-save-panel');
  if(panel)panel.scrollIntoView({behavior:'smooth',block:'center'});
}
function save(){
  if(!window.NEIO_USER){lockMessage();return;}
  var today=new Date().toISOString().slice(0,10);
  var name=window.prompt('Name for this saved set:',toolName+' '+today);
  if(name===null){toast('Save cancelled.');return;}
  name=name.trim()||(toolName+' '+today);
  var btns=document.querySelectorAll('[data-neio-save]');
  btns.forEach(function(b){b.disabled=true;});
  fetch('/api/tool-data',{
    method:'POST',
    headers:{'content-type':'application/json'},
    body:JSON.stringify({tool:slug,name:name,data:serialize()})
  }).then(function(res){if(!res.ok)return apiError(res);return res.json();})
    .then(function(){toast('Saved: '+name);refreshSaved();})
    .catch(function(err){
      if(/login/i.test(err.message||''))lockMessage();
      else toast(err.message||'Save failed. Please try again.');
    })
    .then(function(){btns.forEach(function(b){b.disabled=false;});});
}
function share(){
  var url=window.location.href;
  if(navigator.share){
    navigator.share({title:document.title,url:url}).catch(function(){});
    return;
  }
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(url)
      .then(function(){toast('Link copied. Share it anywhere.');})
      .catch(function(){toast('Copy this link: '+url);});
  }else toast('Copy this link: '+url);
}
document.querySelectorAll('[data-neio-save]').forEach(function(b){b.addEventListener('click',save);});
document.querySelectorAll('[data-neio-print]').forEach(function(b){b.addEventListener('click',function(){window.print();});});
document.querySelectorAll('[data-neio-share]').forEach(function(b){b.addEventListener('click',share);});
document.querySelectorAll('[data-neio-saved]').forEach(function(b){
  b.addEventListener('click',function(){
    var panel=document.getElementById('neio-tool-saved-panel');
    if(panel)panel.scrollIntoView({behavior:'smooth',block:'center'});
  });
});

// Polish: numeric keyboards, live regions, scroll to fresh result, clamp hints.
if(shell){
  shell.querySelectorAll('input[type=number]').forEach(function(el){
    el.setAttribute('inputmode','numeric');
    el.addEventListener('change',function(){
      var v=parseFloat(el.value); if(isNaN(v))return;
      var mn=parseFloat(el.min),mx=parseFloat(el.max);
      if(!isNaN(mn)&&v<mn)el.value=mn;
      if(!isNaN(mx)&&v>mx)el.value=mx;
    });
  });
  shell.querySelectorAll('[id$="-result"]').forEach(function(el){el.setAttribute('aria-live','polite');});
  shell.querySelectorAll('button').forEach(function(b){
    if(!/^(build|calculate|show)/i.test((b.textContent||'').trim()))return;
    b.addEventListener('click',function(){
      setTimeout(function(){
        var r=shell.querySelector('[id$="-result"]:not(:empty)');
        if(r&&window.innerWidth<900)r.scrollIntoView({behavior:'smooth',block:'start'});
      },60);
    });
  });
}
/* Guest browser auto-save: without login, tool data saves in this browser
   and restores on refresh / return. Logged-in users keep database saving. */
var GUEST_KEY='neio_tool_guest_'+slug;
var guestTimer=null,guestRestoring=false;
function guestSave(){
  if(window.NEIO_USER||!shell)return;
  clearTimeout(guestTimer);
  guestTimer=setTimeout(function(){
    try{localStorage.setItem(GUEST_KEY,JSON.stringify(serialize()));}catch(e){}
  },350);
}
function guestRestore(){
  if(window.NEIO_USER||!shell)return;
  var raw=null;
  try{raw=localStorage.getItem(GUEST_KEY);}catch(e){}
  if(!raw)return;
  try{
    var data=JSON.parse(raw);
    if(data&&data.fields&&Object.keys(data.fields).length){
      guestRestoring=true;
      restore(data,{noScroll:true});
      guestRestoring=false;
      toast('Welcome back — your work was restored from this browser.');
    }
  }catch(e){guestRestoring=false;}
}
if(shell){
  shell.addEventListener('input',function(){if(!guestRestoring)guestSave();});
  shell.addEventListener('change',function(){if(!guestRestoring)guestSave();});
  shell.addEventListener('click',function(){if(!guestRestoring)guestSave();});
}
document.querySelectorAll('[data-neio-clear-browser]').forEach(function(b){
  b.addEventListener('click',function(){
    if(!window.confirm('Clear this tool data saved in this browser?'))return;
    try{localStorage.removeItem(GUEST_KEY);}catch(e){}
    toast('Browser data cleared. Reloading a fresh tool…');
    setTimeout(function(){location.reload();},500);
  });
});
guestRestore();
refreshSaved();
})();
`;

const normTitle = s => String(s || '')
  .replace(/<[^>]*>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&#8217;|&rsquo;/g, "'").replace(/&quot;/g, '"')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Defensive: none of the five exported tool pages carries an <h1> today (the
// WordPress theme printed the title), but if a re-import ever includes one that
// repeats the page title, drop it so the hero H1 stays the only H1.
function stripDuplicateH1(html, titles) {
  const wanted = titles.map(normTitle).filter(Boolean);
  return String(html || '').replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/i, m =>
    wanted.includes(normTitle(m)) ? '' : m);
}

export function toolPage({ slug, page, user, layout, esc, toolConfig, lang = 'en' } = {}) {
  const T = t(lang), TT = T.tool;
  const meta = TOOL_META[slug] || { name: (page && page.title) || 'Visa Tool', icon: '🧰', desc: '', advanced: [] };
  const title = (page && page.title) || meta.name;
  const desc = (page && page.meta_description) || meta.desc;
  const enabled = !(toolConfig && (toolConfig.enabled === 0 || toolConfig.enabled === '0' || toolConfig.enabled === false));

  const hero = `<section class="neio-tool-hero"><div class="wrap">
    <div class="neio-tool-crumb"><a href="/">${esc(T.home)}</a> &rsaquo; <a href="/tools/">${esc(T.freeTools)}</a> &rsaquo; ${esc(toolName(lang,slug,meta.name))}</div>
    <div class="neio-tool-hero-row"><div class="neio-tool-ic" aria-hidden="true">${meta.icon}</div>
    <div><h1>${esc(title)}</h1><p>${esc(desc)}</p>
    <div class="neio-tool-pills"><span>${esc(TT.freeUse)}</span><span>${esc(TT.officialLinked)}</span><span>${esc(TT.noAgents)}</span><span>${esc(user ? TT.saveUnlocked : TT.worksNoAccount)}</span></div>
    </div></div></div></section>`;

  if (!enabled) {
    return layout({
      title: (page && page.meta_title) || `${title} | Neio`,
      desc, user, canonical: `https://neio.pk/${slug}/`,
      body: `<div class="neio-tool-page"><style>${CSS}</style>${hero}
      <div class="neio-tool-main"><div class="wrap"><div class="neio-tool-maint">
        <div class="neio-tool-maint-ic" aria-hidden="true">🛠️</div>
        <h2>${esc(TT.maintH)}</h2>
        <p>${esc(TT.maintP)}</p>
        <div class="neio-tool-actions" style="justify-content:center">
          <a class="neio-tool-btn" href="/tools/">${esc(TT.seeTools)}</a>
          <a class="neio-tool-btn ghost" href="/blog/">${esc(TT.readGuides)}</a>
        </div>
      </div></div></div></div>`,
    });
  }

  const banner = user
    ? `<div class="neio-tool-banner member"><span aria-hidden="true">🔓</span><div>${TT.memberBanner(esc(String(user.name || '').split(' ')[0]))}</div></div>`
    : `<div class="neio-tool-banner guest"><span aria-hidden="true">🔒</span><div>${TT.guestBanner}</div></div>`;

  const savePanel = `<div class="neio-tool-panel" id="neio-tool-save-panel">
    <h2>${esc(TT.saveH)}</h2>
    <p>${esc(user ? TT.saveMember : TT.saveGuest)}</p>
    <ul class="neio-tool-adv">${meta.advanced.map(a => `<li>${esc(a)}</li>`).join('')}</ul>
    <div class="neio-tool-actions">
      <button type="button" class="neio-tool-btn" data-neio-save>${esc(TT.save)}</button>
      <button type="button" class="neio-tool-btn ghost" data-neio-print>${esc(TT.print)}</button>
      <button type="button" class="neio-tool-btn ghost" data-neio-share>${esc(TT.shareBtn)}</button>
      ${user ? '' : `<a class="neio-tool-btn ghost" href="/signup">${esc(T.freeAccount)}</a><button type="button" class="neio-tool-btn ghost" data-neio-clear-browser>Clear browser data</button>`}
    </div>
  </div>`;

  const savedPanel = `<div class="neio-tool-panel" id="neio-tool-saved-panel">
    <h2>${esc(TT.savedH)}</h2>
    ${user
      ? `<p>${esc(TT.savedMember)}</p>
         <div id="neio-tool-saved-list"><div class="neio-tool-empty">${esc(TT.loadingSaved)}</div></div>`
      : `<div class="neio-tool-lock">🔒<br>${TT.savedGuest}<div class="neio-tool-actions"><a class="neio-tool-btn" href="/signup">${esc(T.freeAccount)}</a><a class="neio-tool-btn ghost" href="/login">${esc(T.login)}</a></div></div>`}
  </div>`;

  const related = Object.entries(TOOL_META).filter(([s]) => s !== slug);
  const relatedHtml = `<div class="neio-tool-related"><h2>${esc(TT.moreTools)}</h2>
    <div class="neio-tool-related-grid">${related.map(([s, m]) =>
      `<a class="neio-tool-related-card" href="/${s}/"><span class="neio-tool-related-ic" aria-hidden="true">${m.icon}</span><b>${esc(toolName(lang,s,m.name))}</b><span>${esc(m.desc)}</span></a>`).join('')}
    </div></div>`;

  const content = stripDuplicateH1(page && page.content_html, [title, meta.name]);
  const toolCfg = JSON.stringify({ slug, name: meta.name }).replace(/</g, '\\u003c');
  const userCfg = user ? JSON.stringify({ name: user.name || '' }).replace(/</g, '\\u003c') : 'null';

  const faqs=parseFaqs(page && page.faq_json);
  return layout({
    title: (page && page.meta_title) || `${title} | Neio`,
    desc, user, canonical: `https://neio.pk/${slug}/`,
    schema:[webAppSchema({slug,name:title,desc}),breadcrumbSchema([{name:'Home',url:'/'},{name:'Free Tools',url:'/all-tools/'},{name:title,url:'/'+slug+'/'}]),...(faqs.length?[faqSchema(faqs)]:[])],
    body: `<div class="neio-tool-page"><style>${CSS}</style>${hero}
    <div class="neio-tool-main"><div class="wrap">
      ${banner}
      <div class="neio-tool-shell-card"><div class="tool-shell">${content}</div></div>
      <div class="neio-tool-panels">${savePanel}${savedPanel}</div>
      ${relatedHtml}
    </div></div>
    <div class="neio-tool-sticky">
      <button type="button" class="neio-tool-btn" data-neio-save>${esc(TT.save)}</button>
      <button type="button" class="neio-tool-btn ghost" data-neio-saved>${esc(TT.saved)}</button>
      <button type="button" class="neio-tool-btn ghost" data-neio-print>${esc(TT.print)}</button>
      <button type="button" class="neio-tool-btn ghost" data-neio-share>${esc(TT.shareBtn)}</button>
    </div>
    <div class="neio-tool-toast" id="neio-tool-toast" role="status" aria-live="polite"></div>
    <script>window.NEIO_USER=${userCfg};window.NEIO_TOOL=${toolCfg};<\/script>
    <script>${CLIENT_JS}<\/script>
    </div>`,
  });
}
