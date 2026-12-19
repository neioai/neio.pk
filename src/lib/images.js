// Featured/content image PNG/JPG -> WebP, sirf jab /images-webp/<name>.webp
// asal mein mojood ho (webp-manifest.js). Na ho to original path hi rehta hai
// (/images/*.png route redirect kar deta hai), taake koi image 404 na ho.
// DB content/featured_image values change nahi hoten — sirf render par rewrite.
import {WEBP_IMAGES} from './webp-manifest.js';
const BY_LOWER=Object.fromEntries(Object.keys(WEBP_IMAGES).map(k=>[k.toLowerCase(),k]));
const lookup=stem=>BY_LOWER[String(stem).toLowerCase()+'.webp']||'';
// Site-relative ya neio.pk absolute purana path: /images/<name>.png,
// /wp-content/uploads/[2026/01/]<name>.jpg waghera.
const OLD_PATH=/^(?:(?:https?:)?\/\/(?:www\.)?neio\.pk)?\/?(?:wp-content\/uploads\/(?:[A-Za-z0-9._-]+\/)*?|images\/)([A-Za-z0-9._-]+?)\.(?:png|jpe?g|gif|webp)(?:\?.*)?$/i;
export function webpImage(u){
  const s=String(u||'').trim(); if(!s) return s;
  const already=s.match(/^(?:(?:https?:)?\/\/(?:www\.)?neio\.pk)?(\/images-webp\/[A-Za-z0-9._-]+\.webp)(?:\?.*)?$/i);
  if(already) return already[1];
  const m=s.match(OLD_PATH);
  if(m){ const hit=lookup(m[1]); if(hit) return '/images-webp/'+hit; }
  return s;
}
// og:image:width/height ke liye exact dimensions, sirf manifest wali image par.
export function webpSize(u){
  const m=webpImage(u).match(/^\/images-webp\/([A-Za-z0-9._-]+\.webp)$/i);
  const hit=m&&BY_LOWER[m[1].toLowerCase()];
  return hit?WEBP_IMAGES[hit]:null;
}
// Content HTML ke andar ke purane links (src/href/srcset sab) -> /images-webp.
// Dusri websites ke wp-content links ko haath nahi lagta (lookbehind guard),
// aur jo file manifest mein nahi, wo link waisa hi rehta hai.
export function rewriteContentImages(html){
  return String(html||'').replace(
    /(?<![\w./-])(?:(?:https?:)?\/\/(?:www\.)?neio\.pk)?\/?(?:wp-content\/uploads\/(?:[A-Za-z0-9._-]+\/)*?|images\/)([A-Za-z0-9._-]+?)\.(?:png|jpe?g|gif|webp)(?:\?[^"'\s)]*)?/gi,
    (full,stem)=>{ const hit=lookup(stem); return hit?'/images-webp/'+hit:full; });
}
