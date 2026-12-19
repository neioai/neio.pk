import {jsonLd,abs,LOGO} from '../seo.js';
export const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
export function layout({title,desc='',body,user=null,canonical='',settings={},image='',type='website',schema=[],noindex=false}){
 const S=settings||{}; const col=(v,d)=>/^#[0-9a-fA-F]{6}$/.test(v||'')?v:d;
 const img=abs(image||S.og_image||'')||LOGO;
 return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
${canonical?`<link rel="canonical" href="${esc(canonical)}">`:''}
<meta name="robots" content="${(noindex||S.indexing_on==='0')?'noindex,nofollow':'index,follow,max-image-preview:large'}">
<meta property="og:site_name" content="Neio.pk"><meta property="og:locale" content="en_PK">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="${esc(type)}">
${canonical?`<meta property="og:url" content="${esc(canonical)}">`:''}
<meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(img)}">
${jsonLd(schema)}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<meta name="theme-color" content="#0B2A4A">
${S.gsc_verification?`<meta name="google-site-verification" content="${esc(S.gsc_verification)}">`:''}
<style>:root{--navy:${col(S.color_primary,'#0B2A4A')};--emerald:${col(S.color_accent,'#059669')}}</style>
${S.ga_id?`<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(S.ga_id)}"><\/script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${esc(S.ga_id)}')<\/script>`:''}
</head><body><a class="skip" href="#main">Skip to content</a>
${S.announcement_on==='1'&&S.announcement_text?`<div style="background:var(--emerald);color:#fff;text-align:center;padding:9px 16px;font-weight:700;font-size:14.5px">${esc(S.announcement_text)}</div>`:''}
<header class="site"><div class="wrap nav"><a class="logo" href="/">${(S.logo_url||'/images-webp/neio-logo-transparent-300x107.webp')?`<img src="${esc(S.logo_url||'/images-webp/neio-logo-transparent-300x107.webp')}" alt="${esc(S.site_title||'Neio.pk')}" style="height:38px;vertical-align:middle">`:`${esc((S.site_title||'Neio.pk').replace(/\.pk$/,''))}<span>.pk</span>`}</a>
<nav><a href="/blog/">Visa Guides</a><a href="/categories/">Categories</a><a href="/tools/">Free Tools</a><a href="/cv-maker/">CV Maker</a><a href="/about-neio/">About</a></nav>
${user?`<a class="btn" href="/dashboard">${esc(user.name.split(' ')[0])} Dashboard</a>`:`<a class="btn ghost" href="/login">Login</a><a class="btn" href="/signup">Free Account</a>`}
<details class="mnav"><summary aria-label="Menu">☰</summary><div class="mpanel"><a href="/blog/">Visa Guides</a><a href="/categories/">Categories</a><a href="/tools/">Free Tools</a><a href="/cv-maker/">CV Maker</a><a href="/about-neio/">About</a><a href="/contact/">Contact</a>${user?'<a class="btn" href="/dashboard">My Dashboard</a>':'<a class="btn" href="/login">Login</a><a class="btn" href="/signup">Free Account</a>'}</div></details>
</div></header>
<main id="main">${body}</main>
<footer class="site"><div class="wrap fgrid">
<div><b style="color:#fff;font-size:20px">${esc(S.site_title||'Neio.pk')}</b><p>${esc(S.tagline||'Free visa guides, jobs guides and tools for Pakistanis. Official sources, no agents.')}</p>
<p>${S.facebook_url?`<a href="${esc(S.facebook_url)}">Facebook</a> `:''}${S.youtube_url?`<a href="${esc(S.youtube_url)}">YouTube</a> `:''}${S.instagram_url?`<a href="${esc(S.instagram_url)}">Instagram</a>`:''}</p></div>
<div><b style="color:#fff">Guides</b><p><a href="/blog/">Blog — All Guides</a><br><a href="/categories/">Categories</a><br><a href="/category/jobs/">Jobs Guides</a><br><a href="/stay-safe-from-fake-agents/">Stay Safe from Fake Agents</a></p></div>
<div><b style="color:#fff">Free Tools</b><p><a href="/cv-maker/">CV Maker</a><br><a href="/visa-fee-calculator/">Visa Fee Calculator</a><br><a href="/visa-document-checklist-builder/">Document Checklist</a><br><a href="/all-tools/">All Tools</a></p></div>
<div><b style="color:#fff">Company</b><p><a href="/about-neio/">About</a><br><a href="/contact/">Contact</a><br><a href="/privacy-policy/">Privacy Policy</a><br><a href="/disclaimer/">Disclaimer</a></p></div>
</div><div class="wrap fbottom"><span>© ${new Date().getFullYear()} Neio.pk — Free guides for Pakistanis, official sources only.</span><span>Always confirm visa rules from official sources before applying.</span></div></footer>
</body></html>`;
}
export const card=p=>{const img=p.featured_image||(p.cat_slug?`/images-webp/cat-${String(p.cat_slug).replace(/[^a-z0-9-]/gi,'')}.webp`:'');return `<div class="card">${img?`<a href="/${p.slug}/"><img src="${esc(img)}" alt="${esc(p.title)}" loading="lazy" width="800" height="500"></a>`:''}
<div class="pad"><span class="chip">${esc(p.cat_name||'Guide')}</span><h3><a href="/${p.slug}/">${esc(p.title)}</a></h3><p>${esc((p.excerpt||'').replace(/^Written by Neio editorial team[^.]*\|\s*/i,''))}</p><a class="readmore" href="/${p.slug}/">Guide parhen →</a></div></div>`};
