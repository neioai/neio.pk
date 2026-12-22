import {jsonLd,abs,LOGO} from '../seo.js';
import {t,prefix} from '../i18n.js';
import {webpImage,webpSize} from '../lib/images.js';
export const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
// Settings/user URLs: sirf https:// ya site-relative path — javascript:/data:/protocol-relative band.
export const safeUrl=u=>{u=String(u||'').trim();return (/^https:\/\/[^\s]+$/.test(u)||/^\/(?![/\\])[^\s]*$/.test(u)||/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u))?u:'';};
// Urdu/Arabic versions: internal links usi language mein rahen, assets/api/dashboard/admin nahi.
function localizeLinks(html,lang){
 if(lang==='en')return html;
 const p=prefix(lang);
 return html.replace(/(href|action)="(\/(?:[^"]*)?)"/g,(m,attr,u)=>{
   if(/^\/(ur|ar)(\/|$)/.test(u)||/^\/(api|images|images-webp|images-b64|style\.css|favicon|apple-touch|dashboard|admin|auth\/|media\/|logout|sitemap|robots|llms)/.test(u))return m;
   return `${attr}="${p}${u==='/'?'/':u}"`;
 });
}
export function layout({title,desc='',body,user=null,canonical='',settings={},image='',type='website',schema=[],noindex=false,lang='en',path='/'}){
 const S=settings||{}; const col=(v,d)=>/^#[0-9a-fA-F]{6}$/.test(v||'')?v:d;
 const imgPath=webpImage(image||S.og_image||'');
 const img=abs(imgPath)||LOGO;
 const imgDims=webpSize(imgPath||LOGO); // exact dims sirf manifest wali WebP par
 const T=t(lang), rtl=false, p=''; lang='en';
 const cur=path&&path.startsWith('/')?path:'/'+(path||'');
 const fontCss=`<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap" rel="stylesheet">`;
 const doc=`<!DOCTYPE html><html lang="${lang}"${rtl?' dir="rtl"':''}><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
${canonical?`<link rel="canonical" href="${esc(canonical)}">`:''}
<meta name="robots" content="${(noindex||rtl||S.indexing_on==='0')?'noindex,nofollow':'index,follow,max-image-preview:large'}">
<meta property="og:site_name" content="Neio.pk"><meta property="og:locale" content="${lang==='ur'?'ur_PK':lang==='ar'?'ar_PK':'en_PK'}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="${esc(type)}">
${canonical?`<meta property="og:url" content="${esc(canonical)}">`:''}
<meta property="og:image" content="${esc(img)}">${imgDims?`<meta property="og:image:width" content="${imgDims[0]}"><meta property="og:image:height" content="${imgDims[1]}">`:''}<meta property="og:image:alt" content="${esc(title)}">
<meta name="author" content="Neio editorial team">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(img)}">
${lang==='en'?jsonLd(schema):''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>${fontCss}
<link rel="stylesheet" href="/style.css?v=20261222-6">
${safeUrl(S.favicon_url)?`<link rel="icon" href="${esc(safeUrl(S.favicon_url))}">`:''}<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<meta name="theme-color" content="#0B2A4A">
${S.gsc_verification?`<meta name="google-site-verification" content="${esc(S.gsc_verification)}">`:''}
<style>:root{--navy:${col(S.color_primary,'#0B2A4A')};--emerald:${col(S.color_accent,'#059669')}}</style>
${/^G-[A-Z0-9]{4,20}$/i.test(S.ga_id||'G-LG0LS0QY82')?`<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(S.ga_id||'G-LG0LS0QY82')}"><\/script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${esc(S.ga_id||'G-LG0LS0QY82')}')<\/script>`:''}
</head><body data-authenticated="${user?'1':'0'}"><a class="skip" href="#main">${esc(T.skip)}</a>
${S.announcement_on==='1'&&S.announcement_text?`<div style="background:var(--emerald);color:#fff;text-align:center;padding:9px 16px;font-weight:700;font-size:14.5px">${esc(S.announcement_text)}</div>`:''}
<header class="site"><div class="wrap nav"><a class="logo" href="${p}/">${(safeUrl(S.logo_url)||'/images-webp/neio-logo-transparent-300x107.webp')?`<img src="${esc(safeUrl(S.logo_url)||'/images-webp/neio-logo-transparent-300x107.webp')}" alt="${esc(S.site_title||'Neio.pk')}">`:`${esc((S.site_title||'Neio.pk').replace(/\.pk$/,''))}<span>.pk</span>`}</a>
<nav><a href="/blog/">${esc(T.guides)}</a><a href="/categories/">${esc(T.categories)}</a><a href="/tools/">${esc(T.freeTools)}</a><a href="/cv-maker/">${esc(T.cvMaker)}</a><a href="/about-neio/">${esc(T.about)}</a></nav>
${user?`<details class="umenu"><summary aria-label="Account menu"><span class="uava">${safeUrl(user.photo_url)?`<img src="${esc(safeUrl(user.photo_url))}" alt="" referrerpolicy="no-referrer">`:esc(String(user.name||'N').trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'N')}</span><span class="uname">${esc(String(user.name||'').split(' ')[0])}</span><span class="uplan">${esc(user.role==='admin'?'Admin':(user.plan||'free'))}</span><span class="ucaret" aria-hidden="true">▾</span></summary><div class="upanel"><div class="uhead"><b>${esc(user.name)}</b><span>${esc(user.email||'')}</span></div><a href="/dashboard">🏠 My Dashboard</a><a href="/dashboard/profile">👤 Profile Settings</a><a href="/cv-maker/">📄 My CV Maker</a><a href="/tools/">🧰 Free Tools</a>${user.role==='admin'?'<a href="/admin">🛡️ Admin Panel</a>':''}<a class="ulogout" href="/logout">🚪 Logout</a></div></details>`:`<a class="btn ghost hbtn" href="/login">${esc(T.login)}</a><a class="btn hbtn signupbtn" href="/signup">${esc(T.freeAccount)}</a>`}
<details class="mnav"><summary aria-label="Menu"><span class="burger"><span></span><span></span><span></span></span></summary><div class="mpanel"><a href="/blog/">${esc(T.guides)}</a><a href="/categories/">${esc(T.categories)}</a><a href="/tools/">${esc(T.freeTools)}</a><a href="/cv-maker/">${esc(T.cvMaker)}</a><a href="/about-neio/">${esc(T.about)}</a><a href="/contact/">${esc(T.contact)}</a>${user?`<a class="btn" href="/dashboard">${esc(T.myDashboard)}</a><a href="/dashboard/profile">👤 Profile Settings</a>${user.role==='admin'?'<a href="/admin">🛡️ Admin Panel</a>':''}<a href="/logout">🚪 Logout</a>`:`<a class="btn" href="/login">${esc(T.login)}</a><a class="btn" href="/signup">${esc(T.freeAccount)}</a>`}</div></details>
</div></header>
<main id="main">${body}</main>
<footer class="site"><div class="wrap fgrid">
<div class="fbrand"><a class="flogo" href="/" aria-label="${esc(S.site_title||'Neio.pk')} home"><img src="${esc(safeUrl(S.logo_url)||'/images-webp/neio-logo-footer-light.webp')}" alt="${esc(S.site_title||'Neio.pk')}" width="300" height="107" loading="lazy"></a><p class="ftagline">${lang==='en'?esc(S.tagline||T.tagline):esc(T.tagline)}</p>
${(safeUrl(S.facebook_url)||safeUrl(S.youtube_url)||safeUrl(S.instagram_url))?`<p class="fsocial">${safeUrl(S.facebook_url)?`<a href="${esc(safeUrl(S.facebook_url))}" rel="noopener">Facebook</a>`:''}${safeUrl(S.youtube_url)?`<a href="${esc(safeUrl(S.youtube_url))}" rel="noopener">YouTube</a>`:''}${safeUrl(S.instagram_url)?`<a href="${esc(safeUrl(S.instagram_url))}" rel="noopener">Instagram</a>`:''}</p>`:''}</div>
<div class="fcol"><b class="fhead">${esc(T.footerGuides)}</b><p class="flinks"><a href="/blog/">${esc(T.blogAll)}</a><a href="/categories/">${esc(T.categories)}</a><a href="/category/jobs/">${esc(T.jobsGuides)}</a><a href="/stay-safe-from-fake-agents/">${esc(T.staySafe)}</a></p></div>
<div class="fcol"><b class="fhead">${esc(T.freeTools)}</b><p class="flinks"><a href="/cv-maker/">${esc(T.cvMaker)}</a><a href="/visa-fee-calculator/">${esc(T.feeCalc)}</a><a href="/visa-document-checklist-builder/">${esc(T.docChecklist)}</a><a href="/all-tools/">${esc(T.allTools)}</a></p></div>
<div class="fcol"><b class="fhead">${esc(T.company)}</b><p class="flinks"><a href="/about-neio/">${esc(T.about)}</a><a href="/contact/">${esc(T.contact)}</a><a href="/privacy-policy/">${esc(T.privacy)}</a><a href="/disclaimer/">${esc(T.disclaimer)}</a></p></div>
</div><div class="wrap fbottom"><span class="fcopy">© ${new Date().getFullYear()} Neio.pk — ${esc(T.footerNote)}</span><span class="fconfirm">${esc(T.footerConfirm)}</span></div></footer>
<script>(function(){var rendered=document.body.dataset.authenticated==='1',checking=false,last=0;
function syncAuth(){var now=Date.now();if(checking||now-last<3000)return;checking=true;last=now;
fetch('/api/auth/me',{credentials:'same-origin',cache:'no-store',headers:{accept:'application/json'}})
.then(function(r){return r.ok?r.json():null}).then(function(d){if(d&&!!d.user!==rendered)location.reload()})
.catch(function(){}).finally(function(){checking=false})}
addEventListener('pageshow',function(e){if(e.persisted)location.reload();else syncAuth()});
addEventListener('focus',syncAuth);
document.addEventListener('visibilitychange',function(){if(!document.hidden)syncAuth()});})();</script>
</body></html>`;
 return localizeLinks(doc,lang).replaceAll('__EN__','').replaceAll('__UR__','/ur').replaceAll('__AR__','/ar');
}
// Card excerpt: DB excerpt ke dono prefix patterns strip —
// "Written by ... | Reviewed by ... | Last checked: 5 November 2026 ..." aur
// "Last checked: 11 November 2026By Neio editorial team ..." (space ho ya na ho).
export const cleanExcerpt=s=>{
 let x=String(s||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
 for(let i=0;i<6;i++){
   const y=x
    .replace(/^(written|reviewed) by [^|]{0,60}\|\s*/i,'')
    .replace(/^last checked:?\s*(?:\d{1,2}\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{4}|\d{4}-\d{2}-\d{2})\s*(?:\||—|–|-)?\s*/i,'')
    .replace(/^by neio editorial team\s*(?:\||—|–|-)?\s*/i,'')
    .replace(/^\|\s*/,'').trim();
   if(y===x) break; x=y;
 }
 return x.replace(/\s*\[&hellip;\]\s*$/i,' …').trim();
};
// Prefix strip ke baad excerpt aksar sirf fragment reh jata hai
// ("Reviewed against …") — tab card par meta_description dikhao, wo hamesha
// mukammal jumla hota hai. DB data change nahi hota.
export const cardText=p=>{const ex=cleanExcerpt(p&&p.excerpt);return ex.length>=40?ex:(cleanExcerpt(p&&p.meta_description)||ex);};
export const card=(p,lang='en')=>{const T=t(lang);const img=webpImage(p.featured_image)||(p.cat_slug?`/images-webp/cat-${String(p.cat_slug).replace(/[^a-z0-9-]/gi,'')}.webp`:'');return `<div class="card">${img?`<a href="/${p.slug}/"><img src="${esc(img)}" alt="${esc(p.title)}" loading="lazy" width="800" height="450"></a>`:''}
<div class="pad"><span class="chip">${esc(p.cat_name||'Guide')}</span><h3><a href="/${p.slug}/">${esc(p.title)}</a></h3><p>${esc(cardText(p))}</p><div class="cardmeta">${p.published_at?`<time datetime="${esc(String(p.published_at).slice(0,10))}">${esc(String(p.published_at).slice(0,10))}</time>`:''}<a class="readmore" href="/${p.slug}/">${esc(T.readGuide)} →</a></div></div></div>`};
