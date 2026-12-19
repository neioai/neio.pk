// Exported WP content (data/*.json) -> supabase/seed.sql (Postgres).
// Run: node scripts/seed-supabase.mjs   then paste supabase/seed.sql in Supabase SQL Editor.
import fs from 'node:fs';
const q = s => s == null ? 'NULL' : `'${String(s).replace(/'/g, "''")}'`;
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const posts = JSON.parse(fs.readFileSync('data/posts.json'));
const pages = JSON.parse(fs.readFileSync('data/pages.json'));
const cats = JSON.parse(fs.readFileSync('data/categories.json'));
const media = JSON.parse(fs.readFileSync('data/media.json'));
let out = ['-- Neio.pk Supabase seed generated ' + new Date().toISOString(), 'begin;'];
for (const c of cats)
  out.push(`insert into public.categories(id,slug,name,description) values(${c.id},${q(c.slug)},${q(c.name)},${q(c.description)}) on conflict (id) do update set slug=excluded.slug,name=excluded.name,description=excluded.description;`);
for (const p of posts) {
  const img = p._embedded?.['wp:featuredmedia']?.[0]?.source_url || '';
  out.push(`insert into public.posts(id,slug,title,excerpt,content_html,featured_image,meta_title,meta_description,status,published_at,updated_at) values(${p.id},${q(p.slug)},${q(strip(p.title.rendered))},${q(strip(p.excerpt.rendered).slice(0, 300))},${q(p.content.rendered)},${q(img)},${q(strip(p.title.rendered))},${q(strip(p.excerpt.rendered).slice(0, 160))},${q(p.status)},${q(p.date)},${q(p.modified)}) on conflict (id) do update set slug=excluded.slug,title=excluded.title,excerpt=excluded.excerpt,content_html=excluded.content_html,featured_image=excluded.featured_image,meta_title=excluded.meta_title,meta_description=excluded.meta_description,status=excluded.status,published_at=excluded.published_at,updated_at=excluded.updated_at;`);
  for (const cid of p.categories || [])
    out.push(`insert into public.post_categories(post_id,category_id) values(${p.id},${cid}) on conflict do nothing;`);
}
for (const p of pages)
  out.push(`insert into public.pages(id,slug,title,content_html,meta_title,meta_description) values(${p.id},${q(p.slug)},${q(strip(p.title.rendered))},${q(p.content.rendered)},${q(strip(p.title.rendered))},${q(strip(p.excerpt?.rendered || '').slice(0, 160))}) on conflict (id) do update set slug=excluded.slug,title=excluded.title,content_html=excluded.content_html,meta_title=excluded.meta_title,meta_description=excluded.meta_description;`);
for (const m of media) {
  const url = m.source_url || m.guid?.rendered || '';
  if (url) out.push(`insert into public.media(url,title,alt) values(${q(url)},${q(strip(m.title?.rendered || ''))},${q(m.alt_text || '')});`);
}
// Identity sequences must continue after imported WP ids.
out.push(`select setval(pg_get_serial_sequence('public.posts','id'), (select max(id) from public.posts));`);
out.push(`select setval(pg_get_serial_sequence('public.pages','id'), (select max(id) from public.pages));`);
out.push(`select setval(pg_get_serial_sequence('public.categories','id'), (select max(id) from public.categories));`);
out.push('commit;');
fs.writeFileSync('supabase/seed.sql', out.join('\n'));
console.log('supabase/seed.sql lines', out.length, 'posts', posts.length, 'pages', pages.length, 'cats', cats.length, 'media', media.length);
