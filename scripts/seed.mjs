import fs from 'node:fs';
const q=s=>`'${String(s??'').replace(/'/g,"''")}'`;
const strip=h=>String(h||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const posts=JSON.parse(fs.readFileSync('data/posts.json'));
const pages=JSON.parse(fs.readFileSync('data/pages.json'));
const cats=JSON.parse(fs.readFileSync('data/categories.json'));
let out=['-- Neio.pk seed generated '+new Date().toISOString()];
for(const c of cats) out.push(`INSERT OR REPLACE INTO categories(id,slug,name,description) VALUES(${c.id},${q(c.slug)},${q(c.name)},${q(c.description)});`);
for(const p of posts){
  const img=p._embedded?.['wp:featuredmedia']?.[0]?.source_url||'';
  const rm=p.rank_math_title||''; // may be absent in REST; fallback title
  out.push(`INSERT OR REPLACE INTO posts(id,slug,title,excerpt,content_html,featured_image,meta_title,meta_description,status,published_at,updated_at) VALUES(${p.id},${q(p.slug)},${q(strip(p.title.rendered))},${q(strip(p.excerpt.rendered).slice(0,300))},${q(p.content.rendered)},${q(img)},${q(rm||strip(p.title.rendered))},${q(strip(p.excerpt.rendered).slice(0,160))},${q(p.status)},${q(p.date)},${q(p.modified)});`);
  for(const cid of p.categories||[]) out.push(`INSERT OR IGNORE INTO post_categories(post_id,category_id) VALUES(${p.id},${cid});`);
}
for(const p of pages) out.push(`INSERT OR REPLACE INTO pages(id,slug,title,content_html,meta_title,meta_description) VALUES(${p.id},${q(p.slug)},${q(strip(p.title.rendered))},${q(p.content.rendered)},${q(strip(p.title.rendered))},${q(strip(p.excerpt?.rendered||'').slice(0,160))});`);
fs.writeFileSync('data/seed.sql',out.join('\n'));
console.log('seed.sql lines',out.length,'bytes',out.join('\n').length);
