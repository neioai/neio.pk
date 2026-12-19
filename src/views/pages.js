import {layout,esc,card} from './layout.js';
import {articleSchema,breadcrumbSchema,faqSchema,parseFaqs,itemListSchema,webAppSchema} from '../seo.js';
export const home=(posts=[],cats=[],user,settings={},msg='')=>{posts=Array.isArray(posts)?posts:[];cats=Array.isArray(cats)?cats:[];settings=settings||{};return layout({settings,title:'Free Visa Guides Pakistan | Neio',desc:'Complete free visa guides and jobs guides for Pakistanis with tables and official sources. UK, Schengen, USA, Canada, UAE, Saudi and more.',user,canonical:'https://neio.pk/',schema:[itemListSchema('Latest Visa and Jobs Guides',posts.slice(0,9).map(p=>({name:p.title,url:'/'+p.slug+'/'})))],body:`
${msg?`<div class="ok" style="margin:18px auto;max-width:760px">${esc(msg)}</div>`:''}<div class="hero"><div class="wrap"><h1>Free Visa Guides for Pakistanis</h1>
<p>Complete guides for the UK, Schengen, USA, Canada, Australia, UAE and Saudi — with tables, fees and official sources. 100% free, no agents.</p>
<form class="searchbar" action="/search"><input name="q" type="search" aria-label="Search guides" placeholder="Search: UK visa, jobs in UAE, CV maker..."><button class="btn">Search</button></form>
<div class="pills"><span>Official sources</span><span>Always free</span><span>No agents</span><span>${posts.length}+ guides</span></div></div></div>
<section class="block"><div class="wrap"><h2 class="sec">Categories</h2><p class="sub">Apni manzil chunen, guide parhen, sahi tayyari karen.</p>
<div class="grid">${cats.length?cats.map(c=>`<div class="card catcard"><div class="pad"><h3><a href="/category/${c.slug}/">${esc(c.name)}</a></h3><span class="count">${c.n} guides</span></div></div>`).join(''):'<div class="empty"><b>Categories jald aa rahi hain</b>Tools abhi use karen.</div>'}</div></div></section>
<section class="block" style="padding-top:0"><div class="wrap"><h2 class="sec">Latest Guides</h2><p class="sub">Newest visa and jobs guides for Pakistanis.</p>
<div class="grid">${posts.length?posts.slice(0,9).map(card).join(''):'<div class="empty"><b>Guides jald aa rahi hain</b>Tools abhi use karen.</div>'}</div>
<p style="margin-top:26px"><a class="btn" href="/blog/">All Guides Dekhen</a></p></div></section>
<section class="block" style="padding-top:0"><div class="wrap"><h2 class="sec">Free Tools</h2><p class="sub">CV banayen, fees check karen, documents tayyar karen — sab free.</p>
<div class="grid">${toolsList.map(t=>toolCard(t)).join('')}</div></div></section>`})};

export const toolsList=[
 {slug:'cv-maker',icon:'📄',name:'CV Maker',desc:'22 professional templates. Guest 2 free, free account se saare unlock.'},
 {slug:'visa-document-checklist-builder',icon:'✅',name:'Visa Document Checklist',desc:'Apne visa ke documents ki list banayen.'},
 {slug:'visa-fee-calculator',icon:'🧮',name:'Visa Fee Calculator',desc:'Visa fees ka hisab lagayen.'},
 {slug:'visa-refusal-self-audit',icon:'🔍',name:'Visa Refusal Self-Audit',desc:'Refusal ki wajah samjhen, dobara tayyari karen.'},
 {slug:'visa-timeline-planner',icon:'🗓️',name:'Visa Timeline Planner',desc:'Application ka time plan banayen.'},
 {slug:'cover-letter-outline-builder',icon:'✉️',name:'Cover Letter Builder',desc:'Cover letter ka outline tayyar karen.'}];
export const toolCard=t=>`<div class="card"><div class="tool-ic">${t.icon}</div><div class="pad"><h3><a href="/${t.slug}/">${t.name}</a></h3><p>${t.desc}</p></div></div>`;

export const blog=(posts=[],user,settings={},title='All Visa & Jobs Guides',desc='',canonical='https://neio.pk/blog/')=>{posts=Array.isArray(posts)?posts:[];settings=settings||{};return layout({title:title+' | Neio',desc:desc||'Free visa guides and jobs guides for Pakistanis, with fees, documents and official sources.',user,settings,canonical,schema:[breadcrumbSchema([{name:'Home',url:'/'},{name:title,url:canonical}]),itemListSchema(title,posts.map(p=>({name:p.title,url:'/'+p.slug+'/'})))],body:`
<section class="block"><div class="wrap"><h1 class="sec">${esc(title)}</h1><p class="sub">${posts.length} guides — free, official sources ke sath.</p>
<div class="grid">${posts.length?posts.map(card).join(''):'<div class="empty"><b>Koi guide nahi mili</b>Search badal kar try karen, ya <a href="/blog/">saari guides dekhen</a>.</div>'}</div></div></section>`})};

export const guide=(p,user,settings={})=>{const faqs=parseFaqs(p.faq_json);return layout({settings,title:p.meta_title||p.title,desc:p.meta_description||p.excerpt,user,canonical:'https://neio.pk/'+p.slug+'/',image:p.featured_image,type:'article',
schema:[articleSchema(p),breadcrumbSchema([{name:'Home',url:'/'},{name:'Guides',url:'/blog/'},{name:p.title,url:'/'+p.slug+'/'}]),...(faqs.length?[faqSchema(faqs)]:[])],body:`
<div class="wrap"><nav aria-label="Breadcrumb" class="crumb"><a href="/">Home</a> &rsaquo; <a href="/blog/">Guides</a> &rsaquo; ${esc(p.title)}</nav><article class="guide"><h1>${esc(p.title)}</h1>
<div class="byline">Written by Neio editorial team | Reviewed by Neio editorial team | Last checked: ${esc((p.updated_at||p.published_at||'').slice(0,10))}</div>
${p.featured_image?`<img src="${esc(p.featured_image)}" alt="${esc(p.title)}">`:''}
${p.content_html}
</article></div>`})};

export const toolsHub=(user,settings={})=>layout({settings,title:'Free Tools | Neio',desc:'Free CV maker, visa fee calculator, document checklist and more tools for Pakistanis.',user,canonical:'https://neio.pk/all-tools/',schema:[breadcrumbSchema([{name:'Home',url:'/'},{name:'Free Tools',url:'/all-tools/'}]),itemListSchema('Free Tools',toolsList.map(t=>({name:t.name,url:'/'+t.slug+'/'})))],body:`
<section class="block"><div class="wrap"><h1 class="sec">Free Tools</h1><p class="sub">Sab tools free hain. Free account banayen aur advanced options unlock karen.</p>
<div class="grid">${toolsList.map(toolCard).join('')}</div></div></section>`});

export const authForm=(kind,csrf,msg='',err='',googleHtml='',settings={})=>layout({settings,noindex:true,title:(kind==='signup'?'Create Free Account':kind==='login'?'Login':kind==='forgot'?'Forgot Password':'Reset Password')+' | Neio',body:`
<form class="auth" method="post" action="/${kind==='signup'?'signup':kind}">
<h1>${kind==='signup'?'Free Account Banayen':kind==='login'?'Welcome Back':kind==='forgot'?'Forgot Password':'New Password'}</h1>
<p style="color:var(--muted)">${kind==='signup'?'Saare CV templates aur advanced tools unlock karen. Account bilkul free hai.':kind==='login'?'Login karke apne saved CV aur tools kholen.':'Email par reset link bheja jayega.'}</p>
${err?`<div class="err">${esc(err)}</div>`:''}${msg?`<div class="ok">${esc(msg)}</div>`:''}
<input type="hidden" name="_csrf" value="${csrf}">
${kind==='signup'?'<label class="fl">Full name</label><input type="text" name="name" required maxlength="60">':''}
${kind!=='reset'?'<label class="fl">Email</label><input type="email" name="email" required>':''}
${kind!=='forgot'?'<label class="fl">Password</label><input type="password" name="password" required minlength="8" placeholder="Minimum 8 characters">':''}
${(kind==='login'||kind==='signup')&&googleHtml?googleHtml+'<p style="text-align:center;color:var(--muted);margin:14px 0 4px">— ya email se —</p>':''}
<p style="margin-top:22px"><button class="btn" style="width:100%;justify-content:center">${kind==='signup'?'Create Account':kind==='login'?'Login':kind==='forgot'?'Send Reset Link':'Set New Password'}</button></p>
<p style="font-size:14.5px">${kind==='login'?'<a href="/forgot-password">Forgot password?</a> · <a href="/signup">Free account banayen</a>':kind==='signup'?'<a href="/login">Pehle se account hai? Login karen</a>':'<a href="/login">Login par wapas</a>'}</p>
</form>`});
