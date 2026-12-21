import {layout,esc,card,cardText} from './layout.js';
import {webpImage,rewriteContentImages} from '../lib/images.js';
import {articleSchema,breadcrumbSchema,faqSchema,parseFaqs,itemListSchema,webAppSchema,webPageSchema} from '../seo.js';
import {t,toolName,toolDesc} from '../i18n.js';
export const home=(posts=[],cats=[],user,settings={},msg='',lang='en')=>{posts=Array.isArray(posts)?posts:[];cats=Array.isArray(cats)?cats:[];settings=settings||{};const T=t(lang);return layout({settings,lang,path:'/',title:'Free Visa Guides Pakistan | Neio',desc:'Complete free visa guides and jobs guides for Pakistanis with tables and official sources. UK, Schengen, USA, Canada, UAE, Saudi and more.',user,canonical:'https://neio.pk/',schema:[webPageSchema({url:'/',name:'Free Visa Guides Pakistan | Neio',desc:'Complete free visa guides and jobs guides for Pakistanis.'}),itemListSchema('Latest Visa and Jobs Guides',posts.slice(0,9).map(p=>({name:p.title,url:'/'+p.slug+'/'})))],body:`
${msg?`<div class="ok" style="margin:18px auto;max-width:760px">${esc(msg)}</div>`:''}<div class="hero"><div class="wrap"><h1>${esc(T.heroTitle)}</h1>
<p>${esc(T.heroText)}</p>
<form class="searchbar" action="/search"><input name="q" type="search" aria-label="Search guides" placeholder="${esc(T.searchPh)}"><button class="btn">${esc(T.search)}</button></form>
<div class="pills"><span>${esc(T.pillOfficial)}</span><span>${esc(T.pillFree)}</span><span>${esc(T.pillNoAgents)}</span><span>${posts.length}+ ${esc(T.guidesWord)}</span></div></div></div>
<section class="block"><div class="wrap"><h2 class="sec">${esc(T.categories)}</h2><p class="sub">${esc(T.catSub)}</p>
<div class="grid catgrid">${cats.length?cats.map(c=>catCard(c,lang)).join(''):`<div class="empty"><b>${esc(T.catsComing)}</b>${esc(T.toolsNow)}</div>`}</div></div></section>
<section class="block latestwrap" style="padding-top:0"><div class="wrap"><div class="sechead"><div><h2 class="sec">Latest Blog Posts</h2><p class="sub">${esc(T.latestSub)}</p></div><a class="btn ghost" href="/blog/">${esc(T.allGuides)} →</a></div>
${posts.length?`<div class="latestgrid"><div class="latestfeat">${card(posts[0],lang)}</div><div class="grid latestcards">${posts.slice(1,7).map(x=>card(x,lang)).join('')}</div></div>`:`<div class="empty"><b>${esc(T.comingSoon)}</b>${esc(T.toolsNow)}</div>`}
</div></section>
<section class="block" style="padding-top:0"><div class="wrap"><h2 class="sec">${esc(T.freeTools)}</h2><p class="sub">${esc(T.toolsSub)}</p>
<div class="grid">${toolsList.map(x=>toolCard(x,lang)).join('')}</div></div></section>`})};

// Category card with generated cover image (public/images-webp/cat-<slug>.webp,
// served via the images-b64 route). Used on homepage + /categories/ (parent
// imports catCard/categoriesPage in index.js for the categories route).
export const catImage=c=>`/images-webp/cat-${String(c&&c.slug||'uncategorized').replace(/[^a-z0-9-]/gi,'')}.webp`;
export const catCard=(c,lang='en')=>{const T=t(lang);return `<div class="card catcard"><a class="catimg" href="/category/${esc(c.slug)}/" aria-label="${esc(c.name)} guides"><img src="${catImage(c)}" alt="${esc(c.name)} — free guides for Pakistanis" width="800" height="450" loading="lazy" onerror="this.onerror=null;this.src='/images-webp/cat-uncategorized.webp'"></a><div class="pad"><h3><a href="/category/${esc(c.slug)}/">${esc(c.name)}</a></h3><span class="count">${Number(c.n)||0} ${esc(Number(c.n)===1?T.guideWord:T.guidesWord)}</span></div></div>`};
export const categoriesPage=(cats=[],user,settings={},lang='en')=>{cats=(Array.isArray(cats)?cats:[]).filter(c=>c&&c.slug!=='uncategorized'&&(c.n==null||Number(c.n)>0));const T=t(lang);return layout({settings,lang,path:'/categories/',title:'Visa & Jobs Categories | Neio',desc:'Browse free visa guides and jobs guides for Pakistanis by country and topic.',user,canonical:'https://neio.pk/categories/',schema:[breadcrumbSchema([{name:'Home',url:'/'},{name:'Categories',url:'/categories/'}]),itemListSchema('Categories',cats.map(c=>({name:c.name,url:'/category/'+c.slug+'/'})))],body:`
<section class="block"><div class="wrap"><h1 class="sec">${esc(T.categories)}</h1><p class="sub">${esc(T.catSubPage)}</p>
<div class="grid catgrid">${cats.length?cats.map(c=>catCard(c,lang)).join(''):`<div class="empty"><b>${esc(T.catsComing)}</b>${esc(T.toolsNow)}</div>`}</div></div></section>`})};

export const toolsList=[
 {slug:'cv-maker',icon:'📄',name:'CV Maker',desc:'22 professional templates. 2 free for guests, all unlocked with a free account.'},
 {slug:'visa-document-checklist-builder',icon:'✅',name:'Visa Document Checklist',desc:'Build the document list for your visa.'},
 {slug:'visa-fee-calculator',icon:'🧮',name:'Visa Fee Calculator',desc:'Work out your visa fee.'},
 {slug:'visa-refusal-self-audit',icon:'🔍',name:'Visa Refusal Self-Audit',desc:'Understand your refusal and prepare again.'},
 {slug:'visa-timeline-planner',icon:'🗓️',name:'Visa Timeline Planner',desc:'Plan your application timeline.'},
 {slug:'cover-letter-outline-builder',icon:'✉️',name:'Cover Letter Builder',desc:'Prepare a cover letter outline.'},
 {slug:'visa-photo-maker',icon:'📸',name:'Visa Photo Maker',desc:'Passport size photo, KB resize and print sheet — free.'},
 {slug:'bank-statement-calculator',icon:'🏦',name:'Bank Statement Calculator',desc:'How much balance for your visit visa trip.'}];
export const toolCard=(x,lang='en')=>`<div class="card"><div class="tool-ic">${x.icon}</div><div class="pad"><h3><a href="/${x.slug}/">${esc(toolName(lang,x.slug,x.name))}</a></h3><p>${esc(toolDesc(lang,x.slug,x.desc))}</p></div></div>`;

export const blog=(posts=[],user,settings={},title='All Visa & Jobs Guides',desc='',canonical='https://neio.pk/blog/',lang='en')=>{posts=Array.isArray(posts)?posts:[];settings=settings||{};const T=t(lang);return layout({lang,noindex:canonical.endsWith('/search'),path:canonical.replace('https://neio.pk','')||'/blog/',title:title+' | Neio',desc:desc||'Free visa guides and jobs guides for Pakistanis, with fees, documents and official sources.',user,settings,canonical,schema:[breadcrumbSchema([{name:'Home',url:'/'},{name:title,url:canonical}]),itemListSchema(title,posts.map(p=>({name:p.title,url:'/'+p.slug+'/'})))],body:`
<section class="block"><div class="wrap"><h1 class="sec">${esc(title)}</h1><p class="sub">${esc(T.blogSub(posts.length))}</p>
<div class="grid">${posts.length?posts.map(x=>card(x,lang)).join(''):`<div class="empty"><b>${esc(T.noGuide)}</b>${esc(T.noGuideSub)} <a href="/blog/">${esc(T.seeAllGuides)}</a>.</div>`}</div></div></section>`})};

export const sanitizeContent=h=>rewriteContentImages(String(h||'')
 .replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<iframe[\s\S]*?<\/iframe>/gi,'')
 .replace(/<form[\s\S]*?<\/form>/gi,'')
 .replace(/<(object|embed|form|base|meta|link)\b[^>]*>/gi,'')
 .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,'')
 .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi,'$1=$2#$2'));
export const guide=(p,user,settings={},extra={})=>{
 extra=extra&&typeof extra==='object'?extra:{};
 const lang=extra.lang||'en', T=t(lang);
 const latest=Array.isArray(extra.latest)?extra.latest:[];
 const related=(Array.isArray(extra.related)&&extra.related.length?extra.related:latest).filter(x=>x&&x.slug!==p.slug).slice(0,3);
 const cats=Array.isArray(extra.categories)?extra.categories:[];
 const faqs=parseFaqs(p.faq_json);
 const url='https://neio.pk/'+p.slug+'/';
 const enc=encodeURIComponent(url), encT=encodeURIComponent(p.title||'');
 // Premium auto TOC: purana ez-toc block hata kar H2/H3 se apna numbered TOC.
 let content=sanitizeContent(p.content_html), toc='';
 const ezStart=content.search(/<div[^>]+id="ez-toc-container"/i);
 if(ezStart>=0){
   let depth=0, i=ezStart, end=-1;
   const re=/<\/?div\b[^>]*>/gi; re.lastIndex=ezStart; let m;
   while((m=re.exec(content))){
     if(m[0][1]==='/'){ depth--; if(depth===0){ end=re.lastIndex; break; } }
     else if(!/\/>$/.test(m[0])) depth++;
   }
   if(end>ezStart) content=content.slice(0,ezStart)+content.slice(end);
 }
 {
   const heads=[]; let i=0;
   content=content.replace(/<h([23])(\s[^>]*)?>([\s\S]*?)<\/h\1>/gi,(m,lvl,attrs,inner)=>{
     const text=inner.replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
     if(!text||/^(faqs?|frequently asked|table of contents)/i.test(text))return m;
     const idm=/\bid="([^"]+)"/.exec(attrs||''); const id=idm?idm[1]:'sec-'+(++i);
     heads.push({id,text,lvl:+lvl});
     return idm?m:`<h${lvl}${attrs||''} id="${id}">${inner}</h${lvl}>`;
   });
   if(heads.length>=3){
     let n=0;
     const items=heads.map(h=>{ if(h.lvl===2)n++; return `<li class="toc-l${h.lvl}"><a href="#${esc(h.id)}" data-toc="${esc(h.id)}">${h.lvl===2?`<span class="toc-n">${n}</span>`:''}<span>${esc(h.text)}</span></a></li>`; }).join('');
     toc=`<details class="toc" open><summary><span class="toc-ic" aria-hidden="true">☰</span>${esc(T.toc)}<span class="toc-count">${heads.filter(h=>h.lvl===2).length}</span></summary><ol>${items}</ol></details>
     <script>(function(){var links=document.querySelectorAll('[data-toc]');if(!links.length||!window.IntersectionObserver)return;var map={};links.forEach(function(a){map[a.getAttribute('data-toc')]=a});var obs=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){links.forEach(function(a){a.classList.remove('active')});var a=map[e.target.id];if(a)a.classList.add('active')}})},{rootMargin:'-80px 0px -70% 0px'});Object.keys(map).forEach(function(id){var el=document.getElementById(id);if(el)obs.observe(el)});if(window.innerWidth<760){var d=document.querySelector('details.toc');if(d)d.removeAttribute('open')}})();<\/script>`;
   }
 }
 const share=`<div class="sharebar"><span>${esc(T.share)}</span>
  <a class="share wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encT}%20${enc}">WhatsApp</a>
  <a class="share fb" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${enc}">Facebook</a>
  <a class="share x" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?text=${encT}&url=${enc}">X</a>
  <button type="button" class="share copy" data-copy="${esc(url)}">${esc(T.copyLink)}</button></div>
  <script>document.querySelectorAll('[data-copy]').forEach(function(b){b.addEventListener('click',function(){var u=b.getAttribute('data-copy');if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(u).then(function(){b.textContent=${JSON.stringify(T.copied)};setTimeout(function(){b.textContent=${JSON.stringify(T.copyLink)}},2200)}).catch(function(){prompt('Copy this link:',u)})}else prompt('Copy this link:',u)})})<\/script>`;
 const fmtDate=d=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(d||''));return m?`${+m[3]} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m[2]-1]} ${m[1]}`:''};
 const postImg=x=>webpImage(x.featured_image)||(x.cat_slug?`/images-webp/cat-${String(x.cat_slug).replace(/[^a-z0-9-]/gi,'')}.webp`:'');
 // Related Guides: full card design (image, category, title, date, hover).
 const relCard=x=>`<article class="card relcard"><a class="relimg" href="/${esc(x.slug)}/" aria-label="${esc(x.title)}">${postImg(x)?`<img src="${esc(postImg(x))}" alt="${esc(x.title)}" loading="lazy" width="800" height="450">`:''}</a><div class="pad"><span class="chip">${esc(x.cat_name||'Guide')}</span><h3><a href="/${esc(x.slug)}/">${esc(x.title)}</a></h3><p>${esc(cardText(x))}</p><div class="relmeta"><time datetime="${esc(String(x.published_at||'').slice(0,10))}">${esc(fmtDate(x.published_at))}</time><a class="readmore" href="/${esc(x.slug)}/">${esc(T.readGuide)} ${lang==='en'?'→':'←'}</a></div></div></article>`;
 // Latest sidebar: mini card style (thumb, category, title, date, hover).
 const sidePost=x=>`<a class="sidepost" href="/${esc(x.slug)}/">${postImg(x)?`<img src="${esc(postImg(x))}" alt="" loading="lazy" width="84" height="64">`:''}<span class="sidepost-body"><span class="sidechip">${esc(x.cat_name||'Guide')}</span><span class="sidepost-title">${esc(x.title)}</span>${fmtDate(x.published_at)?`<time class="sidedate" datetime="${esc(String(x.published_at||'').slice(0,10))}">${esc(fmtDate(x.published_at))}</time>`:''}</span></a>`;
 const sidebar=`<aside class="gside">
  <div class="sidebox toolsbox"><h2>🛠️ ${esc(T.freeTools)}</h2><p>${esc(T.toolsBoxText)}</p>${toolsList.map(x=>`<a class="sidetool" href="/${x.slug}/"><span aria-hidden="true">${x.icon}</span>${esc(toolName(lang,x.slug,x.name))}</a>`).join('')}<a class="btn" href="/all-tools/" style="width:100%;justify-content:center;margin-top:12px">${esc(T.seeAllTools)}</a></div>
  ${latest.filter(x=>x.slug!==p.slug).length?`<div class="sidebox"><h2>${esc(T.latest)}</h2><div class="sidecards">${latest.filter(x=>x.slug!==p.slug).slice(0,5).map(sidePost).join('')}</div></div>`:''}
  ${cats.length?`<div class="sidebox"><h2>${esc(T.categories)}</h2><div class="sidecats">${cats.map(c=>`<a href="/category/${esc(c.slug)}/">${esc(c.name)}${c.n!=null?` <span>${Number(c.n)||0}</span>`:''}</a>`).join('')}</div></div>`:''}
 </aside>`;
 return layout({settings,lang,path:'/'+p.slug+'/',title:p.meta_title||p.title,desc:p.meta_description||p.excerpt,user,canonical:url,image:webpImage(p.featured_image),type:'article',
 schema:[webPageSchema({url:'/'+p.slug+'/',name:p.title,desc:p.meta_description||p.excerpt}),articleSchema({...p,cat_name:extra.cat_name||p.cat_name}),breadcrumbSchema([{name:'Home',url:'/'},{name:'Guides',url:'/blog/'},{name:p.title,url:'/'+p.slug+'/'}]),...(faqs.length?[faqSchema(faqs)]:[])],body:`
 <div class="wrap"><nav aria-label="Breadcrumb" class="crumb"><a href="/">${esc(T.home)}</a> &rsaquo; <a href="/blog/">${esc(T.guides)}</a> &rsaquo; ${esc(p.title)}</nav>
 <div class="glayout"><article class="guide"><h1>${esc(p.title)}</h1>
 <div class="byline"><span class="avatar" aria-hidden="true">N</span><span><b>Neio editorial team</b><br>${esc(T.reviewedBy)} · ${esc(T.lastChecked)}: ${esc((p.updated_at||p.published_at||'').slice(0,10))}</span></div>
 ${share}
 ${p.featured_image?`<img class="ghero" src="${esc(webpImage(p.featured_image))}" alt="${esc(p.title)}">`:''}
 ${toc}
 <div class="gcontent">${content}</div>
 ${share}
 <div class="authorbox"><span class="avatar big" aria-hidden="true">N</span><div><b>Neio editorial team</b><p>${esc(T.authorText)} <a href="/about-neio/">${esc(T.aboutNeio)}</a> · <a href="/all-tools/">${esc(T.useTools)}</a></p></div></div>
 </article>${sidebar}</div>
 ${related.length?`<section class="related" aria-label="${esc(T.related)}"><h2 class="sec">${esc(T.related)}</h2><div class="relgrid">${related.map(relCard).join('')}</div></section>`:''}
 </div>`})};

export const toolsHub=(user,settings={},lang='en')=>{const T=t(lang);return layout({settings,lang,path:'/all-tools/',title:T.freeTools+' | Neio',desc:'Free CV maker, visa fee calculator, document checklist and more tools for Pakistanis.',user,canonical:'https://neio.pk/all-tools/',schema:[breadcrumbSchema([{name:'Home',url:'/'},{name:'Free Tools',url:'/all-tools/'}]),itemListSchema('Free Tools',toolsList.map(t=>({name:t.name,url:'/'+t.slug+'/'})))],body:`
<section class="block"><div class="wrap"><h1 class="sec">${esc(T.freeTools)}</h1><p class="sub">${esc(T.toolsHubSub)}</p>
<div class="grid">${toolsList.map(x=>toolCard(x,lang)).join('')}</div></div></section>`})};

export const authForm=(kind,csrf,msg='',err='',googleHtml='',settings={},lang='en',token='')=>{const T=t(lang),A=T.auth;const path=kind==='signup'?'signup':kind==='forgot'?'forgot-password':kind==='reset'?'reset-password':'login';const logo=(settings&&settings.logo_url)||'/images-webp/neio-logo-transparent-300x107.webp';const benefits=[['📄','All 22 CV templates','Free account unlocks every template and design option.'],['💾','Your work stays saved','CVs and tool results saved in your account.'],['🛂','Visa tools for Pakistanis','Fee calculator, checklist, timeline and more.'],['🔒','Free and private','No card needed. Your data stays in your account.']];return layout({settings,lang,path:'/'+path,noindex:true,title:(kind==='signup'?A.signupTitle:kind==='login'?A.loginTitle:kind==='forgot'?A.forgotTitle:A.resetTitle)+' | Neio',body:`
<section class="authwrap">
<aside class="authside">
<img class="authlogo" src="${esc(logo)}" alt="Neio.pk" width="150" height="54">
<h2>Free visa guides, jobs routes and tools for Pakistanis.</h2>
<p>One free account for your CVs, saved tools and dashboard.</p>
<ul>${benefits.map(b=>`<li><span aria-hidden="true">${b[0]}</span><div><b>${b[1]}</b><small>${b[2]}</small></div></li>`).join('')}</ul>
<p class="authtrust">Official sources linked · No agents · 100% free</p>
</aside>
<form class="auth" method="post" action="/${path}" novalidate>
<img class="authlogo mobile" src="${esc(logo)}" alt="Neio.pk" width="130" height="46">
<h1>${esc(kind==='signup'?A.signupH:kind==='login'?A.loginH:kind==='forgot'?A.forgotH:A.resetH)}</h1>
<p class="authsub">${esc(kind==='signup'?A.signupSub:kind==='login'?A.loginSub:A.forgotSub)}</p>
${err?`<div class="err" role="alert">⚠️ ${esc(err)}</div>`:''}${msg?`<div class="ok" role="status">✅ ${esc(msg)}</div>`:''}
<input type="hidden" name="_csrf" value="${csrf}">${kind==='reset'&&token?`<input type="hidden" name="token" value="${esc(token)}">`:''}
${(kind==='login'||kind==='signup')&&googleHtml?googleHtml+`<div class="authdiv"><span>${esc(A.orEmail.replace(/—/g,'').trim())}</span></div>`:''}
${kind==='signup'?`<label class="fl" for="authName">${esc(A.fullName)}</label><input id="authName" type="text" name="name" required maxlength="60" autocomplete="name" placeholder="Your full name">`:''}
${kind!=='reset'?`<label class="fl" for="authEmail">${esc(A.email)}</label><input id="authEmail" type="email" name="email" required maxlength="254" autocomplete="email" inputmode="email" placeholder="you@example.com">`:''}
${kind!=='forgot'?`<label class="fl" for="authPw">${esc(A.password)}</label><div class="pwwrap"><input id="authPw" type="password" name="password" required minlength="8" maxlength="200" autocomplete="${kind==='login'?'current-password':'new-password'}" placeholder="${esc(A.pwPh)}"><button type="button" class="pweye" aria-label="Show password" onclick="var i=document.getElementById('authPw');var s=i.type==='password';i.type=s?'text':'password';this.textContent=s?'🙈':'👁️';this.setAttribute('aria-label',s?'Hide password':'Show password')">👁️</button></div>${kind!=='login'?`<div class="pwmeter" aria-hidden="true"><span id="pwBar"></span></div><p class="pwhint" id="pwHint">Use 8+ characters with letters and numbers.</p>`:''}`:''}
${kind==='login'?`<div class="authrow"><label class="remember"><input type="checkbox" name="remember" value="1" checked><span><b>Remember me</b><small>30 days</small></span></label><a href="/forgot-password">${esc(A.forgotLink)}</a></div>`:''}
<p class="authbtnwrap"><button class="btn authbtn" type="submit">${esc(kind==='signup'?A.signupBtn:kind==='login'?A.loginBtn:kind==='forgot'?A.forgotBtn:A.resetBtn)}</button></p>
<p class="authswitch">${kind==='login'?`New to Neio? <a href="/signup">${esc(A.makeAccount)}</a>`:kind==='signup'?`<a href="/login">${esc(A.haveAccount)}</a>`:`<a href="/login">${esc(A.backLogin)}</a>`}</p>
<p class="authnote">🔒 Your password is stored securely. We never ask for it by email or WhatsApp.</p>
</form>
</section>
<script>(function(){var pw=document.getElementById('authPw'),bar=document.getElementById('pwBar'),hint=document.getElementById('pwHint');if(pw&&bar){pw.addEventListener('input',function(){var v=pw.value,score=0;if(v.length>=8)score++;if(v.length>=12)score++;if(/[a-z]/.test(v)&&/[A-Z]/.test(v))score++;if(/[0-9]/.test(v))score++;if(/[^A-Za-z0-9]/.test(v))score++;var labels=['Too weak','Weak','Okay','Good','Strong','Very strong'];bar.style.width=(score*20)+'%';bar.style.background=score<2?'#dc2626':score<4?'#f59e0b':'#059669';if(hint)hint.textContent=v?('Password strength: '+labels[score]):'Use 8+ characters with letters and numbers.';});}var f=document.querySelector('form.auth');if(f){f.addEventListener('submit',function(e){var bad=null;f.querySelectorAll('input[required]').forEach(function(i){i.classList.remove('invalid');if(!i.value.trim()||(i.type==='email'&&!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(i.value))||(i.name==='password'&&i.value.length<8)){i.classList.add('invalid');if(!bad)bad=i;}});if(bad){e.preventDefault();bad.focus();var h=document.getElementById('pwHint');if(h&&bad.name==='password')h.textContent='Password must be at least 8 characters.';return;}var b=f.querySelector('.authbtn');if(b){b.disabled=true;b.textContent='Please wait…';}});}})();</script>`})};

// About Us — professional redesign (owner 19 Dec 2026). Owner naam sirf
// "Muhammad Mudassar", koi photo / invented bio nahi. Stats asal DB counts
// se aate hain (index.js route query karta hai), hardcode nahi.
export const aboutPage=(user,settings={},stats={},page={})=>{
 const guides=Number(stats.guides)||0, cats=Number(stats.categories)||0, tools=toolsList.length;
 return layout({settings,lang:'en',path:'/about-neio/',
  title:page.meta_title||'About Neio — Free Visa & Jobs Guides for Pakistanis',
  desc:page.meta_description||'Neio publishes free visa guides, jobs guides and free tools for Pakistanis, based on official sources. No agents, no visa promises.',
  user,canonical:'https://neio.pk/about-neio/',
  schema:[webPageSchema({url:'/about-neio/',name:'About Neio',desc:'Free visa guides, jobs guides and free tools for Pakistanis, based on official sources.'}),
   breadcrumbSchema([{name:'Home',url:'/'},{name:'About Neio',url:'/about-neio/'}])],
  body:`
<div class="about-hero"><div class="wrap">
 <nav aria-label="Breadcrumb" class="crumb light"><a href="/">Home</a> &rsaquo; About Neio</nav>
 <p class="about-eyebrow">About Neio.pk</p>
 <h1>Free visa and jobs guides for Pakistanis, based on official sources</h1>
 <p class="about-lead">Neio helps Pakistanis understand visitor visas and jobs abroad before they apply — the official steps, the real fees, and the documents officers ask for. Every guide and tool is free to read and use.</p>
 <div class="about-btns"><a class="btn" href="/blog/">Read Free Guides</a><a class="btn ghost light" href="/all-tools/">Use Free Tools</a></div>
 <div class="about-stats">
  <div class="about-stat"><b>${guides}</b><span>Free guides</span></div>
  <div class="about-stat"><b>${cats}</b><span>Categories</span></div>
  <div class="about-stat"><b>${tools}</b><span>Free tools</span></div>
  <div class="about-stat"><b>100%</b><span>Free to use</span></div>
 </div>
</div></div>
<section class="block"><div class="wrap">
 <p class="about-eyebrow dark">Our mission</p>
 <h2 class="sec">Clear information, honest words</h2>
 <p class="sub">Too many Pakistanis pay agents for information that governments publish free. Neio exists so you can read the official route first, prepare your documents yourself, and spot fake offers before you lose money.</p>
 <div class="grid about-grid">
  <article class="card about-card"><div class="tool-ic">📘</div><div class="pad"><h3>Complete guides</h3><p>Visit visa and jobs guides for the UK, Schengen, USA, Canada, Australia, UAE, Saudi, Qatar and more — steps, fees, documents and timelines in tables.</p></div></article>
  <article class="card about-card"><div class="tool-ic">🏛️</div><div class="pad"><h3>Official sources</h3><p>Guides are written from official government sources such as GOV.UK, the European Commission, travel.state.gov, Canada.ca and Home Affairs Australia. Each guide shows the date it was last checked.</p></div></article>
  <article class="card about-card"><div class="tool-ic">🛠️</div><div class="pad"><h3>Free tools</h3><p>CV Maker, Visa Fee Calculator, Document Checklist, Timeline Planner and more — built for Pakistanis, free with an optional free account to save your work.</p></div></article>
 </div>
</div></section>
<section class="block" style="padding-top:0"><div class="wrap">
 <p class="about-eyebrow dark">Trust</p>
 <h2 class="sec">What Neio does not do</h2>
 <p class="sub">Neio is a guide website only. It is not a visa agent and it is not an official government website.</p>
 <div class="grid about-grid4">
  <article class="card about-card"><div class="pad"><h3>🚫 No orders</h3><p>Neio does not take visa or job orders.</p></div></article>
  <article class="card about-card"><div class="pad"><h3>🚫 No documents</h3><p>Neio does not ask for your documents or review your file.</p></div></article>
  <article class="card about-card"><div class="pad"><h3>🚫 No money</h3><p>Neio does not handle application money or fees.</p></div></article>
  <article class="card about-card"><div class="pad"><h3>🚫 No promises</h3><p>Neio never promises or predicts a visa outcome. Only the embassy decides.</p></div></article>
 </div>
 <p style="margin-top:18px">Read our <a href="/stay-safe-from-fake-agents/">Stay Safe from Fake Agents</a> page and the <a href="/disclaimer/">Disclaimer</a>. If a guide and an official page ever disagree, the official page is final — rules and fees change, so always check before you pay or apply.</p>
</div></section>
<section class="block" style="padding-top:0"><div class="wrap">
 <div class="about-owner">
  <span class="avatar big" aria-hidden="true">M</span>
  <div>
   <p class="about-eyebrow dark" style="margin:0">Owner</p>
   <h2>Muhammad Mudassar</h2>
   <p>Muhammad Mudassar is the owner of Neio. Neio publishes free visa guides, jobs guides and free tools for Pakistanis.</p>
   <p>Questions about Neio? Email <a href="mailto:contact@neio.pk">contact@neio.pk</a> or use the <a href="/contact/">Contact page</a>.</p>
  </div>
 </div>
 <div class="about-cta">
  <h2>Start with a free guide</h2>
  <p>Pick your country guide, check your documents with a free tool, then apply through the official route.</p>
  <div class="about-btns"><a class="btn" href="/blog/">View Guides</a><a class="btn ghost" href="/cv-maker/">Make Your CV Free</a></div>
 </div>
</div></section>`})};
