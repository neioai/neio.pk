import fs from 'node:fs';
const UA={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36','Accept':'application/json'};
async function all(type,extra=''){
  let page=1,out=[];
  while(true){
    const r=await fetch(`https://neio.pk/wp-json/wp/v2/${type}?per_page=100&page=${page}${extra}`,{headers:UA});
    if(!r.ok){console.log(type,page,r.status);break;}
    const j=await r.json(); if(!j.length)break; out.push(...j);
    const total=+r.headers.get('x-wp-totalpages')||1; if(page>=total)break; page++;
  }
  return out;
}
const posts=await all('posts','&_embed=1');
const pages=await all('pages','&_embed=1');
const cats=await all('categories');
const media=await all('media','&_fields=id,slug,source_url,alt_text,media_details');
for(const [n,d] of [['posts',posts],['pages',pages],['categories',cats],['media',media]]){
  fs.writeFileSync(`data/${n}.json`,JSON.stringify(d,null,1));
  console.log(n,d.length);
}
console.log('post slugs:',posts.map(p=>p.slug).join(', '));
console.log('page slugs:',pages.map(p=>p.slug).join(', '));
