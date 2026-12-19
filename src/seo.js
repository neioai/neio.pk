// SEO / AI-SEO / GEO schema helpers (owner order 19 Dec 2026).
// Sirf asal data — koi fake rating, review ya number nahi.
import {webpImage} from './lib/images.js';
export const SITE='https://neio.pk';
export const LOGO=SITE+'/images-webp/neio-logo-transparent-300x107.webp';
export const abs=u=>!u?'':(/^https?:\/\//.test(u)?u:SITE+(u.startsWith('/')?u:'/'+u));
export const orgSchema=()=>({'@type':'Organization','@id':SITE+'/#organization',name:'Neio',alternateName:'Neio.pk',
  url:SITE+'/',logo:{'@type':'ImageObject',url:LOGO},email:'contact@neio.pk',
  description:'Free visa guides, jobs guides and free tools for Pakistanis, based on official sources. No agents.',
  areaServed:{'@type':'Country',name:'Pakistan'},
  contactPoint:{'@type':'ContactPoint',email:'contact@neio.pk',contactType:'customer support',areaServed:'PK',availableLanguage:['en']},
  knowsAbout:['UK visit visa','Schengen visa','USA B1/B2 visa','Canada visitor visa','UAE visit visa','Saudi visit visa','jobs abroad for Pakistanis','CV making']});
export const websiteSchema=()=>({'@type':'WebSite','@id':SITE+'/#website',url:SITE+'/',name:'Neio.pk',
  publisher:{'@id':SITE+'/#organization'},inLanguage:'en',description:'Free visa guides, jobs guides and free tools for Pakistanis, based on official sources.',
  potentialAction:{'@type':'SearchAction',target:{'@type':'EntryPoint',urlTemplate:SITE+'/search?q={search_term_string}'},
    'query-input':'required name=search_term_string'}});
export const breadcrumbSchema=items=>({'@type':'BreadcrumbList',itemListElement:items.map((it,i)=>(
  {'@type':'ListItem',position:i+1,name:it.name,item:abs(it.url)}))});
export const articleSchema=p=>({'@type':'BlogPosting','@id':`${SITE}/${p.slug}/#article`,
  headline:p.title,description:p.meta_description||p.excerpt||'',
  ...(p.featured_image?{image:[abs(webpImage(p.featured_image))]}:{}),
  author:{'@type':'Organization',name:'Neio editorial team',url:SITE+'/about-neio/'},
  publisher:{'@id':SITE+'/#organization'},
  ...(p.published_at?{datePublished:String(p.published_at).slice(0,10)}:{}),
  ...(p.updated_at||p.published_at?{dateModified:String(p.updated_at||p.published_at).slice(0,10)}:{}),
  mainEntityOfPage:{'@type':'WebPage','@id':`${SITE}/${p.slug}/`},inLanguage:'en',
  ...(p.cat_name?{articleSection:p.cat_name}:{}),...(p.focus_keyword?{keywords:p.focus_keyword}:{})});
export const faqSchema=faqs=>({'@type':'FAQPage',mainEntity:(faqs||[]).filter(f=>f.q&&f.a).map(f=>(
  {'@type':'Question',name:f.q,acceptedAnswer:{'@type':'Answer',text:f.a}}))});
// faq_json column mein ya to poora FAQPage JSON hai ya [{q,a}] array.
export function parseFaqs(raw){
  if(!raw) return [];
  try{ const d=typeof raw==='string'?JSON.parse(raw):raw;
    if(Array.isArray(d)) return d.filter(f=>f&&f.q&&f.a);
    if(d&&d['@type']==='FAQPage') return (d.mainEntity||[]).map(q=>({q:q.name,a:q.acceptedAnswer?.text||''})).filter(f=>f.q&&f.a);
  }catch(e){}
  return [];
}
export const webAppSchema=({slug,name,desc})=>({'@type':'WebApplication',name,
  url:`${SITE}/${slug}/`,description:desc||'',applicationCategory:'UtilitiesApplication',
  operatingSystem:'Web',browserRequirements:'Requires JavaScript',
  offers:{'@type':'Offer',price:'0',priceCurrency:'PKR'},
  publisher:{'@id':SITE+'/#organization'},inLanguage:'en'});
export const itemListSchema=(name,items)=>({'@type':'ItemList',name,numberOfItems:items.length,
  itemListElement:items.map((it,i)=>({'@type':'ListItem',position:i+1,name:it.name,url:abs(it.url)}))});
// Ek hi @graph script har page par: Organization + WebSite + page-specific nodes.
export function jsonLd(nodes=[]){
  const graph=[orgSchema(),websiteSchema(),...nodes].filter(Boolean);
  return `<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')}<\/script>`;
}

export const webPageSchema=({url,name,desc})=>({'@type':'WebPage','@id':abs(url),url:abs(url),name,
  ...(desc?{description:desc}:{}),isPartOf:{'@id':SITE+'/#website'},about:{'@id':SITE+'/#organization'},inLanguage:'en'});
