import {layout,esc,card} from './layout.js';
import {articleSchema,breadcrumbSchema,faqSchema,parseFaqs,itemListSchema,webAppSchema} from '../seo.js';
export const home=(posts=[],cats=[],user,settings={},msg='')=>{posts=Array.isArray(posts)?posts:[];cats=Array.isArray(cats)?cats:[];settings=settings||{};return layout({settings,title:'Free Visa Guides Pakistan | Neio',desc:'Complete free visa guides and jobs guides for Pakistanis with tables and official sources. UK, Schengen, USA, Canada, UAE, Saudi and more.',user,canonical:'https://neio.pk/',schema:[itemListSchema('Latest Visa and Jobs Guides',posts.slice(0,9).map(p=>({name:p.title,url:'/'+p.slug+'/'})))],body:`
${msg?`<div class="ok" style="margin:18px auto;max-width:760px">${esc(msg)}</div>`:''}<div class="hero"><div class="wrap"><h1>Free Visa Guides for Pakistanis</h1>
<p>Complete guides for the UK, Schengen, USA, Canada, Australia, UAE and Saudi — with tables, fees and official sources. 100% free, no agents.</p>
<form class="searchbar" action="/search"><input name="q" type="search" aria-label="Search guides" placeholder="Search: UK visa, jobs in UAE, CV maker..."><button class="btn">Search</button></form>
<div class="pills"><span>Official sources</span><span>Always free</span><span>No agents</span><span>${posts.length}+ guides</span></div></div></div>
<section class="block"><div class="wrap"><h2 class="sec">Categories</h2><p class="sub">Apni manzil chunen, guide parhen, sahi tayyari karen.</p>
<div class="grid catgrid">${cats.length?cats.map(catCard).join(''):'<div class="empty"><b>Categories jald aa rahi hain</b>Tools abhi use karen.</div>'}</div></div></section>
<section class="block" style="padding-top:0"><div class="wrap"><h2 class="sec">Latest Guides</h2><p class="sub">Newest visa and jobs guides for Pakistanis.</p>
<div class="grid">${posts.length?posts.slice(0,9).map(card).join(''):'<div class="empty"><b>Guides jald aa rahi hain</b>Tools abhi use karen.</div>'}</div>
<p style="margin-top:26px"><a class="btn" href="/blog/">All Guides Dekhen</a></p></div></section>
<section class="block" style="padding-top:0"><div class="wrap"><h2 class="sec">Free Tools</h2><p class="sub">CV banayen, fees check karen, documents tayyar karen — sab free.</p>
<div class="grid">${toolsList.map(t=>toolCard(t)).join('')}</div></div></section>`})};

// Category card with generated cover image (public/images-webp/cat-<slug>.webp,
// served via the images-b64 route). Used on homepage + /categories/ (parent
// imports catCard/categoriesPage in index.js for the categories route).
export const catImage=c=>`/images-webp/cat-${String(c&&c.slug||'uncategorized').replace(/[^a-z0-9-]/gi,'')}.webp`;
export const catCard=c=>`<div class="card catcard"><a class="catimg" href="/category/${esc(c.slug)}/" aria-label="${esc(c.name)} guides"><img src="${catImage(c)}" alt="${esc(c.name)} — free guides for Pakistanis" width="800" height="500" loading="lazy" onerror="this.onerror=null;this.src='/images-webp/cat-uncategorized.webp'"></a><div class="pad"><h3><a href="/category/${esc(c.slug)}/">${esc(c.name)}</a></h3><span class="count">${Number(c.n)||0} guide${Number(c.n)===1?'':'s'}</span></div></div>`;
export const categoriesPage=(cats=[],user,settings={})=>{cats=Array.isArray(cats)?cats:[];return layout({settings,title:'Visa & Jobs Categories | Neio',desc:'Browse free visa guides and jobs guides for Pakistanis by country and topic.',user,canonical:'https://neio.pk/categories/',schema:[breadcrumbSchema([{name:'Home',url:'/'},{name:'Categories',url:'/categories/'}]),itemListSchema('Categories',cats.map(c=>({name:c.name,url:'/category/'+c.slug+'/'})))],body:`
<section class="block"><div class="wrap"><h1 class="sec">Categories</h1><p class="sub">Apni manzil chunen — har category mein free guides, fees aur documents official sources ke sath.</p>
<div class="grid catgrid">${cats.length?cats.map(catCard).join(''):'<div class="empty"><b>Categories jald aa rahi hain</b>Tools abhi use karen.</div>'}</div></div></section>`})};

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

export const guide=(p,user,settings={},extra={})=>{
 extra=extra&&typeof extra==='object'?extra:{};
 const latest=Array.isArray(extra.latest)?extra.latest:[];
 const related=(Array.isArray(extra.related)&&extra.related.length?extra.related:latest).filter(x=>x&&x.slug!==p.slug).slice(0,4);
 const cats=Array.isArray(extra.categories)?extra.categories:[];
 const faqs=parseFaqs(p.faq_json);
 const url='https://neio.pk/'+p.slug+'/';
 const enc=encodeURIComponent(url), encT=encodeURIComponent(p.title||'');
 // Auto TOC from H2s when the imported content has no ez-toc block; inject ids.
 let content=String(p.content_html||''), toc='';
 if(!/ez-toc/.test(content)){
   const heads=[]; let i=0;
   content=content.replace(/<h2(\s[^>]*)?>([\s\S]*?)<\/h2>/gi,(m,attrs,inner)=>{
     const text=inner.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
     if(!text||/^(faqs?|frequently asked)/i.test(text))return m;
     const idm=/\bid="([^"]+)"/.exec(attrs||''); const id=idm?idm[1]:'sec-'+(++i);
     heads.push({id,text});
     return idm?m:`<h2${attrs||''} id="${id}">${inner}</h2>`;
   });
   if(heads.length>=3)toc=`<nav class="toc" aria-label="Table of contents"><b>Is guide mein</b><ol>${heads.map(h=>`<li><a href="#${esc(h.id)}">${esc(h.text)}</a></li>`).join('')}</ol></nav>`;
 }
 const share=`<div class="sharebar"><span>Share karen:</span>
  <a class="share wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encT}%20${enc}">WhatsApp</a>
  <a class="share fb" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${enc}">Facebook</a>
  <a class="share x" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?text=${encT}&url=${enc}">X</a>
  <button type="button" class="share copy" data-copy="${esc(url)}">Copy link</button></div>
  <script>document.querySelectorAll('[data-copy]').forEach(function(b){b.addEventListener('click',function(){var u=b.getAttribute('data-copy');if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(u).then(function(){b.textContent='Copied ✓';setTimeout(function(){b.textContent='Copy link'},2200)}).catch(function(){prompt('Copy this link:',u)})}else prompt('Copy this link:',u)})})<\/script>`;
 const sidePost=x=>`<a class="sidepost" href="/${esc(x.slug)}/">${x.featured_image?`<img src="${esc(x.featured_image)}" alt="" loading="lazy" width="72" height="54">`:''}<span>${esc(x.title)}</span></a>`;
 const sidebar=`<aside class="gside">
  <div class="sidebox toolsbox"><h2>🛠️ Free Tools</h2><p>CV, fees aur documents — sab free, bina agent.</p>${toolsList.map(t=>`<a class="sidetool" href="/${t.slug}/"><span aria-hidden="true">${t.icon}</span>${t.name}</a>`).join('')}<a class="btn" href="/all-tools/" style="width:100%;justify-content:center;margin-top:12px">Saare Tools Dekhen</a></div>
  ${related.length?`<div class="sidebox"><h2>Related Guides</h2>${related.map(sidePost).join('')}</div>`:''}
  ${latest.filter(x=>x.slug!==p.slug).length?`<div class="sidebox"><h2>Latest Guides</h2>${latest.filter(x=>x.slug!==p.slug).slice(0,5).map(sidePost).join('')}</div>`:''}
  ${cats.length?`<div class="sidebox"><h2>Categories</h2><div class="sidecats">${cats.map(c=>`<a href="/category/${esc(c.slug)}/">${esc(c.name)}${c.n!=null?` <span>${Number(c.n)||0}</span>`:''}</a>`).join('')}</div></div>`:''}
 </aside>`;
 return layout({settings,title:p.meta_title||p.title,desc:p.meta_description||p.excerpt,user,canonical:url,image:p.featured_image,type:'article',
 schema:[articleSchema(p),breadcrumbSchema([{name:'Home',url:'/'},{name:'Guides',url:'/blog/'},{name:p.title,url:'/'+p.slug+'/'}]),...(faqs.length?[faqSchema(faqs)]:[])],body:`
 <div class="wrap"><nav aria-label="Breadcrumb" class="crumb"><a href="/">Home</a> &rsaquo; <a href="/blog/">Guides</a> &rsaquo; ${esc(p.title)}</nav>
 <div class="glayout"><article class="guide"><h1>${esc(p.title)}</h1>
 <div class="byline"><span class="avatar" aria-hidden="true">N</span><span><b>Neio editorial team</b><br>Reviewed by Neio editorial team · Last checked: ${esc((p.updated_at||p.published_at||'').slice(0,10))}</span></div>
 ${share}
 ${p.featured_image?`<img class="ghero" src="${esc(p.featured_image)}" alt="${esc(p.title)}">`:''}
 ${toc}
 <div class="gcontent">${content}</div>
 ${share}
 <div class="authorbox"><span class="avatar big" aria-hidden="true">N</span><div><b>Neio editorial team</b><p>Hum Pakistaniyon ke liye free visa aur jobs guides likhte hain — har guide official sources se check hoti hai, koi agent nahi, koi guarantee ka jhoota wada nahi. <a href="/about-neio/">Neio ke baare mein</a> · <a href="/all-tools/">Free tools use karen</a></p></div></div>
 </article>${sidebar}</div></div>`})};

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
