import {createDb} from './supabase.js';
// Neio.pk Admin Panel module.
// Parent integration: import {handleAdmin} from './admin.js';
//   const r = await handleAdmin(req, env, url, user, helpers);
//   if (r) return r;
// helpers = {html,json,redirect,layout,esc,csrfToken,checkCsrf,sha256,randHex,settings,getSettings,toolsList}
// Settings/tools_config/media/api_keys tables se direct parha jata hai (source of truth DB hai),
// is liye helpers.settings/getSettings ki signature par dependency nahi.

const NAV = [
  ['/admin', 'Dashboard', '🏠'],
  ['/admin/posts', 'Posts / Guides', '📝'],
  ['/admin/pages', 'Pages', '📄'],
  ['/admin/categories', 'Categories', '🗂️'],
  ['/admin/media', 'Media Library', '🖼️'],
  ['/admin/users', 'Users', '👥'],
  ['/admin/tools', 'Tools Control', '🛠️'],
  ['/admin/settings', 'Site Settings', '⚙️'],
  ['/admin/seo', 'SEO Settings', '🔍'],
  ['/admin/api-keys', 'API Keys', '🔑'],
];

const ADMIN_CSS = `<style>
.adm{display:grid;grid-template-columns:228px minmax(0,1fr);gap:22px;max-width:1280px;margin:0 auto;padding:22px 18px 10px;align-items:start}
.adm-side{background:#0B2A4A;border-radius:18px;padding:18px 12px;position:sticky;top:82px;color:#c8d6e2}
.adm-side h3{color:#fff;margin:2px 10px 4px;font-size:19px}
.adm-side p{margin:0 10px 14px;font-size:12.5px;color:#9db4c8;word-break:break-all}
.adm-side a{display:flex;gap:9px;align-items:center;color:#dbe7f1;padding:9px 10px;border-radius:10px;font-weight:700;font-size:14.5px;margin:2px 0}
.adm-side a:hover{background:rgba(255,255,255,.10);text-decoration:none}
.adm-side a.on{background:#059669;color:#fff}
.adm-side .adm-hr{border-top:1px solid rgba(255,255,255,.16);margin:12px 4px}
.adm-main{min-width:0}
.adm-main h2{color:#0B2A4A;margin:2px 0 6px;font-size:27px;font-weight:900}
.adm-main .adm-sub{color:#5b6b78;margin:0 0 20px}
.adm-stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:14px;margin-bottom:20px}
.adm-stat{background:#fff;border:1px solid #dce8df;border-radius:16px;padding:16px;box-shadow:0 4px 18px rgba(11,42,74,.05)}
.adm-stat b{display:block;font-size:30px;color:#0B2A4A;line-height:1.1}
.adm-stat span{color:#5b6b78;font-weight:700;font-size:13.5px}
.adm-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:14px;margin-bottom:20px}
.adm-card{background:#fff;border:1px solid #dce8df;border-radius:16px;padding:18px;box-shadow:0 4px 18px rgba(11,42,74,.05)}
.adm-card h3{margin:0 0 6px;color:#0B2A4A;font-size:17px}
.adm-card p{margin:0 0 12px;color:#5b6b78;font-size:14px}
.adm-box{background:#fff;border:1px solid #dce8df;border-radius:16px;padding:20px;margin-bottom:20px;box-shadow:0 4px 18px rgba(11,42,74,.05)}
.adm-box h3{margin:0 0 12px;color:#0B2A4A}
.adm-two{display:grid;grid-template-columns:1fr 1fr;gap:20px}
.adm-tablewrap{overflow-x:auto;background:#fff;border:1px solid #dce8df;border-radius:16px;margin-bottom:20px}
table.adm-table{width:100%;border-collapse:collapse;min-width:640px}
table.adm-table th{background:#0B2A4A;color:#fff;text-align:left;padding:11px 14px;font-size:14px}
table.adm-table td{padding:10px 14px;border-bottom:1px solid #dce8df;vertical-align:top;font-size:14.5px}
.adm-badge{display:inline-block;padding:2px 10px;border-radius:999px;font-weight:800;font-size:12px;background:#e6f4ec;color:#047857}
.adm-badge.draft{background:#fef3c7;color:#92400e}
.adm-badge.off{background:#fdf0f0;color:#b91c1c}
.adm-badge.pro{background:#0B2A4A;color:#fff}
.adm-row{display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin-bottom:16px}
.adm-row .grow{flex:1;min-width:180px}
.adm input[type=url],.adm input[type=search],.adm input[type=file]{width:100%;padding:12px 14px;border:1.5px solid #dce8df;border-radius:12px;font:inherit;background:#fbfdfc}
.adm input[type=color]{width:74px;height:46px;padding:3px;border:1.5px solid #dce8df;border-radius:12px;background:#fff;vertical-align:middle}
.adm .adm-check{display:flex;gap:9px;align-items:center;font-weight:700;color:#0B2A4A;margin:10px 0}
.adm .adm-check input{width:19px;height:19px;accent-color:#059669}
.adm-cats{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:4px 16px;background:#fbfdfc;border:1.5px solid #dce8df;border-radius:12px;padding:12px 16px}
.adm-count{font-size:12.5px;color:#5b6b78;font-weight:700}
.adm-count.over{color:#b91c1c}
.adm-btn-danger{display:inline-flex;align-items:center;background:#fdf0f0;color:#b91c1c;font-weight:800;padding:9px 16px;border-radius:12px;border:1.5px solid #f3d2d2;cursor:pointer;font:inherit}
.adm-btn-small{padding:7px 13px;font-size:13.5px}
.adm-media{display:grid;grid-template-columns:repeat(auto-fill,minmax(185px,1fr));gap:16px}
.adm-media figure{margin:0;background:#fff;border:1px solid #dce8df;border-radius:16px;overflow:hidden}
.adm-media img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;background:#e8f1ec}
.adm-media figcaption{padding:12px;font-size:13px;color:#5b6b78;word-break:break-all}
.adm-media figcaption b{color:#0B2A4A;display:block;font-size:14px}
.adm-key{font-family:ui-monospace,Menlo,Consolas,monospace;background:#0B2A4A;color:#fff;padding:16px;border-radius:14px;word-break:break-all;font-size:15px}
.adm-preview{width:100%;height:520px;border:1.5px solid #dce8df;border-radius:14px;background:#fff;margin-top:12px}
.adm-inline{display:inline}
.adm-muted{color:#5b6b78;font-size:13.5px}
.adm-quick{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 20px}
.adm-bar-row{display:grid;grid-template-columns:minmax(110px,1fr) 2fr 44px;gap:12px;align-items:center;padding:7px 0;font-size:14.5px}
.adm-bar{height:12px;background:#e2e9f1;border-radius:99px;overflow:hidden}
.adm-bar i{display:block;height:100%;background:linear-gradient(90deg,#059669,#10b981);border-radius:99px}
.adm-bar-row b{text-align:right;color:#0B2A4A}
.adm-health{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px}
.adm-health .h{border:1px solid #dce8df;border-radius:14px;padding:16px;background:#fbfdfc}
.adm-health .h b{display:block;font-size:26px;color:#0B2A4A}
.adm-health .h span{color:#5b6b78;font-weight:700;font-size:13.5px}
.adm-health .h.warn b{color:#b45309}.adm-health .h.good b{color:#047857}
@media(max-width:900px){.adm{grid-template-columns:1fr}.adm-side{position:static}.adm-side nav{display:flex;flex-wrap:wrap;gap:4px}.adm-side a{min-height:44px}.adm-tablewrap{border-radius:12px}table.adm-table{min-width:560px}.adm-stats{grid-template-columns:repeat(auto-fit,minmax(140px,1fr))}.adm-two{grid-template-columns:1fr}}
</style>`;

export async function handleAdmin(req, env, url, user, helpers = {}) {
  const path = url.pathname.replace(/\/+$/, '') || '/';
  if (path !== '/admin' && !path.startsWith('/admin/')) return null;

  const esc = helpers.esc || (s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));
  const html = helpers.html || ((body, status = 200) => new Response(body, { status, headers: { 'content-type': 'text/html;charset=utf-8' } }));
  const redirect = helpers.redirect || (to => new Response(null, { status: 302, headers: { location: to } }));
  const layout = helpers.layout || (({ title, body }) => `<!DOCTYPE html><html><head><title>${esc(title)}</title></head><body>${body}</body></html>`);
  const csrfToken = helpers.csrfToken || (async () => '');
  const checkCsrf = helpers.checkCsrf || (async () => true);
  const sha256 = helpers.sha256;
  const randHex = helpers.randHex || (n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join(''));
  const toolsList = Array.isArray(helpers.toolsList) ? helpers.toolsList : [];
  const db = createDb(env);

  if (!user || user.role !== 'admin') return redirect('/login');

  const csrf = await csrfToken(req);
  const csrfField = `<input type="hidden" name="_csrf" value="${esc(csrf)}">`;
  const msg = url.searchParams.get('msg') || '';
  const errQ = url.searchParams.get('err') || '';

  const shell = (title, active, content, status = 200) => html(layout({
    title: title + ' | Neio Admin', desc: 'Neio.pk admin panel', user, noindex: true,
    body: `${ADMIN_CSS}<div class="adm">
      <aside class="adm-side"><h3>Neio Admin</h3><p>${esc(user.name || '')}<br>${esc(user.email || '')}</p>
      <nav>${NAV.map(([href, label, icon]) => `<a href="${href}" class="${active === href ? 'on' : ''}">${icon} ${label}</a>`).join('')}</nav>
      <div class="adm-hr"></div>
      <a href="/">🌐 View Site</a><a href="/dashboard">👤 My Dashboard</a><a href="/logout">🚪 Logout</a></aside>
      <main class="adm-main">${errQ ? `<div class="err">${esc(errQ)}</div>` : ''}${msg ? `<div class="ok">${esc(msg)}</div>` : ''}${content}</main>
    </div>`,
  }), status);

  const slugify = s => String(s || '').toLowerCase().trim()
    .replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
  const nowSql = () => new Date().toISOString().slice(0, 19).replace('T', ' ');
  const field = (form, name) => String(form.get(name) ?? '').trim();
  const safeFirst = async (sql, binds = [], fallback = null) => {
    try { return await db.prepare(sql).bind(...binds).first() ?? fallback; } catch { return fallback; }
  };
  const safeAll = async (sql, binds = []) => {
    try { return (await db.prepare(sql).bind(...binds).all()).results || []; } catch { return []; }
  };
  const readSettings = async () => {
    const rows = await safeAll('SELECT key,value FROM settings');
    const out = {}; for (const r of rows) out[r.key] = r.value ?? '';
    return out;
  };
  const saveSettings = async obj => {
    for (const [k, v] of Object.entries(obj)) {
      await db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')
        .bind(k, String(v ?? '')).run();
    }
  };
  const deleteForm = (action, label = 'Delete') =>
    `<form class="adm-inline" method="post" action="${action}" onsubmit="return confirm('Are you sure you want to delete this? This cannot be undone.')">${csrfField}<button class="adm-btn-danger adm-btn-small">${label}</button></form>`;

  // ---- POST: CSRF sab se pehle ----
  let form = null;
  if (req.method === 'POST') {
    form = await req.formData().catch(() => new FormData());
    if (!await checkCsrf(req, form)) {
      return shell('Security Check', '/admin',
        `<h2>Security check failed</h2><p class="adm-sub">Refresh the page and try again.</p><p><a class="btn" href="/admin">Go to Dashboard</a></p>`, 400);
    }
  }
  const isPost = req.method === 'POST';

  // ================= Dashboard =================
  if (path === '/admin' && !isPost) {
    const c = await safeFirst(`SELECT
      (SELECT COUNT(*) FROM posts WHERE status='publish') pub,
      (SELECT COUNT(*) FROM posts WHERE status='draft') draft,
      (SELECT COUNT(*) FROM pages) pages,
      (SELECT COUNT(*) FROM users) users,
      (SELECT COUNT(*) FROM tool_data) saves,
      (SELECT COUNT(*) FROM categories) cats`, [], { pub: 0, draft: 0, pages: 0, users: 0, saves: 0, cats: 0 });
    const pro = await safeFirst("SELECT COUNT(*) n FROM users WHERE plan='pro'", [], { n: 0 });
    const mediaN = await safeFirst('SELECT COUNT(*) n FROM media', [], { n: 0 });
    const signups = await safeAll('SELECT id,name,email,role,created_at FROM users ORDER BY id DESC LIMIT 5');
    const catChart = await safeAll(`SELECT c.name,COUNT(pc.post_id) n FROM categories c LEFT JOIN post_categories pc ON pc.category_id=c.id GROUP BY c.id ORDER BY n DESC LIMIT 8`);
    const toolChart = await safeAll('SELECT tool,COUNT(*) n FROM tool_data GROUP BY tool ORDER BY n DESC LIMIT 6');
    const health = await safeFirst(`SELECT
      (SELECT COUNT(*) FROM posts WHERE status='publish' AND (meta_title IS NULL OR meta_title='')) no_meta_title,
      (SELECT COUNT(*) FROM posts WHERE status='publish' AND (meta_description IS NULL OR meta_description='')) no_meta_desc,
      (SELECT COUNT(*) FROM posts WHERE status='publish' AND (featured_image IS NULL OR featured_image='')) no_image,
      (SELECT COUNT(*) FROM posts WHERE status='publish' AND (faq_json IS NULL OR faq_json='' OR faq_json='[]')) no_faq`,
      [], { no_meta_title: 0, no_meta_desc: 0, no_image: 0, no_faq: 0 });
    const barChart = (rows, label) => {
      const max = Math.max(1, ...rows.map(r => Number(r.n) || 0));
      return rows.length ? rows.map(r => `<div class="adm-bar-row"><span>${esc(label(r))}</span><span class="adm-bar"><i style="width:${Math.round((Number(r.n) || 0) / max * 100)}%"></i></span><b>${esc(r.n)}</b></div>`).join('')
        : '<p class="adm-muted">No data yet.</p>';
    };
    const healthCard = (n, label) => `<div class="h ${Number(n) > 0 ? 'warn' : 'good'}"><b>${esc(n ?? 0)}</b><span>${label}</span></div>`;
    const recent = await safeAll('SELECT id,slug,title,status,published_at,updated_at FROM posts ORDER BY COALESCE(updated_at,published_at) DESC LIMIT 5');
    const stat = (n, label) => `<div class="adm-stat"><b>${esc(n ?? 0)}</b><span>${label}</span></div>`;
    return shell('Dashboard', '/admin', `
      <h2>Hello, ${esc((user.name || '').split(' ')[0])}</h2>
      <p class="adm-sub">The full state of the site at a glance — guides, users and tools.</p>
      <div class="adm-stats">
        ${stat(c.pub, 'Published Guides')}${stat(c.draft, 'Draft Guides')}${stat(c.pages, 'Pages')}
        ${stat(c.users, 'Total Users')}${stat(pro.n, 'Pro Users')}${stat(c.saves, 'Tool Saves')}
        ${stat(c.cats, 'Categories')}${stat(mediaN.n, 'Media Files')}
      </div>
      <div class="adm-quick">
        <a class="btn adm-btn-small" href="/admin/posts/new">+ New Guide</a>
        <a class="btn ghost adm-btn-small" href="/admin/pages/new">+ New Page</a>
        <a class="btn ghost adm-btn-small" href="/admin/media">🖼️ Add Media</a>
        <a class="btn ghost adm-btn-small" href="/admin/users">👥 Users</a>
        <a class="btn ghost adm-btn-small" href="/admin/seo">🔍 SEO</a>
        <a class="btn ghost adm-btn-small" href="/" target="_blank" rel="noopener">🌐 Live Site ↗</a>
      </div>
      <div class="adm-two">
        <div class="adm-box"><h3>📊 Guides by Category</h3>${barChart(catChart, r => r.name)}</div>
        <div class="adm-box"><h3>🧰 Tool Saves by Tool</h3>${barChart(toolChart, r => (toolsList.find(t => t.slug === r.tool) || {}).name || r.tool)}</div>
      </div>
      <div class="adm-box"><h3>🔍 SEO Content Health</h3>
        <p class="adm-sub" style="margin-bottom:14px">Published guides missing SEO items. Zero is perfect — click a guide in Posts to fix.</p>
        <div class="adm-health">
          ${healthCard(health.no_meta_title, 'Missing meta title')}
          ${healthCard(health.no_meta_desc, 'Missing meta description')}
          ${healthCard(health.no_image, 'Missing featured image')}
          ${healthCard(health.no_faq, 'Missing FAQ schema')}
        </div>
        <p style="margin-top:14px"><a href="/admin/seo">SEO settings →</a> · <a href="/sitemap.xml" target="_blank" rel="noopener">Sitemap ↗</a> · <a href="/llms.txt" target="_blank" rel="noopener">llms.txt ↗</a> · <a href="/robots.txt" target="_blank" rel="noopener">robots.txt ↗</a></p>
      </div>
      <div class="adm-cards">
        <div class="adm-card"><h3>📝 New Guide</h3><p>Write and publish a visa or jobs guide.</p><a class="btn adm-btn-small" href="/admin/posts/new">Create Guide</a></div>
        <div class="adm-card"><h3>🖼️ Media</h3><p>Upload images or add them by URL.</p><a class="btn ghost adm-btn-small" href="/admin/media">Open Media</a></div>
        <div class="adm-card"><h3>👥 Users</h3><p>Manage roles and Free/Pro plans.</p><a class="btn ghost adm-btn-small" href="/admin/users">View Users</a></div>
        <div class="adm-card"><h3>⚙️ Settings</h3><p>Site title, colors, social links and announcement.</p><a class="btn ghost adm-btn-small" href="/admin/settings">Open Settings</a></div>
        <div class="adm-card"><h3>🔍 SEO</h3><p>Default meta, indexing, Analytics and Search Console.</p><a class="btn ghost adm-btn-small" href="/admin/seo">Open SEO</a></div>
        <div class="adm-card"><h3>🔑 API Keys</h3><p>Create keys for the app and integrations.</p><a class="btn ghost adm-btn-small" href="/admin/api-keys">View Keys</a></div>
      </div>
      <div class="adm-two">
        <div class="adm-box"><h3>Recent Signups</h3>
          ${signups.length ? signups.map(u => `<p>• <b>${esc(u.name)}</b> <span class="adm-muted">${esc(u.email)} · ${esc(String(u.created_at || '').slice(0, 10))}</span></p>`).join('') : '<p class="adm-muted">No users yet.</p>'}
          <p><a href="/admin/users">All users →</a></p></div>
        <div class="adm-box"><h3>Recent Guides</h3>
          ${recent.length ? recent.map(p => `<p>• <a href="/admin/posts/${p.id}/edit">${esc(p.title)}</a> <span class="adm-badge ${p.status === 'publish' ? '' : 'draft'}">${esc(p.status)}</span></p>`).join('') : '<p class="adm-muted">No guides yet.</p>'}
          <p><a href="/admin/posts">All guides →</a></p></div>
      </div>`);
  }

  // ================= Posts =================
  const postEditor = async (p, selectedCats, error = '') => {
    const cats = await safeAll('SELECT id,name,slug FROM categories ORDER BY name');
    const isNew = !p.id;
    const v = k => esc(p[k] ?? '');
    return shell(isNew ? 'New Guide' : 'Guide Edit', '/admin/posts', `
      <h2>${isNew ? 'Create New Guide' : 'Edit Guide'}</h2>
      <p class="adm-sub">${isNew ? 'Enter a title and the slug will be created automatically.' : `/${esc(p.slug)}/ ${p.status === 'publish' ? `· <a href="/${esc(p.slug)}/" target="_blank" rel="noopener">View live guide ↗</a>` : ''}`}</p>
      ${error ? `<div class="err">${esc(error)}</div>` : ''}
      <form class="adm-row" method="get" action="/admin/media">
        <div class="grow"><label class="fl">Search Media</label><input type="search" name="q" value="${esc(url.searchParams.get('q') || '')}" placeholder="Image title, URL or alt text..."></div>
        <button class="btn">Search</button>
      </form>
      <form method="post" action="${isNew ? '/admin/posts/new' : `/admin/posts/${p.id}/edit`}">${csrfField}
      <div class="adm-box">
        <label class="fl">Title *</label>
        <input type="text" name="title" id="adm-title" value="${v('title')}" required maxlength="220">
        <label class="fl">Slug (URL) *</label>
        <input type="text" name="slug" id="adm-slug" value="${v('slug')}" required pattern="[a-z0-9-]+" ${isNew ? '' : 'data-locked="1"'}>
        <p class="adm-muted">URL: neio.pk/<span id="adm-slug-preview">${v('slug') || 'slug'}</span>/ ${isNew ? '' : '— changing the slug of a live guide will break the old URL, be careful.'}</p>
        <label class="fl">Categories</label>
        <div class="adm-cats">${cats.length ? cats.map(cat =>
          `<label class="adm-check"><input type="checkbox" name="categories" value="${cat.id}" ${selectedCats.includes(cat.id) ? 'checked' : ''}> ${esc(cat.name)}</label>`).join('')
          : '<span class="adm-muted">No categories yet — <a href="/admin/categories">create a category</a> first.</span>'}</div>
        <label class="fl">Tags (separated by commas)</label>
        <input type="text" name="tags" value="${v('tags')}" placeholder="uk visa, bank statement, pakistan">
        <label class="fl">Featured Image URL</label>
        <input type="url" name="featured_image" id="adm-featured" value="${v('featured_image')}" placeholder="https://...">
        <p class="adm-muted"><a href="/admin/media" target="_blank" rel="noopener">Open media library ↗</a> — copy an image URL from there and paste it here.</p>
        ${p.featured_image ? `<p><img src="${v('featured_image')}" alt="" style="max-width:320px;border-radius:12px"></p>` : ''}
        <label class="fl">Status</label>
        <select name="status">
          <option value="publish" ${p.status !== 'draft' ? 'selected' : ''}>Publish — make live</option>
          <option value="draft" ${p.status === 'draft' ? 'selected' : ''}>Draft — keep hidden for now</option>
        </select>
        <label class="fl">Excerpt (short summary)</label>
        <textarea name="excerpt" rows="3">${v('excerpt')}</textarea>
      </div>
      <div class="adm-box"><h3>SEO</h3>
        <label class="fl">Meta Title <span class="adm-count" data-count-for="adm-meta-title" data-limit="60"></span></label>
        <input type="text" name="meta_title" id="adm-meta-title" value="${v('meta_title')}">
        <label class="fl">Meta Description <span class="adm-count" data-count-for="adm-meta-desc" data-limit="160"></span></label>
        <textarea name="meta_description" id="adm-meta-desc" rows="3">${v('meta_description')}</textarea>
        <label class="fl">Focus Keyword <span class="adm-count" data-count-for="adm-focus-kw" data-limit="60"></span></label>
        <input type="text" name="focus_keyword" id="adm-focus-kw" value="${v('focus_keyword')}">
        <label class="fl">FAQ Schema JSON (optional — must be valid JSON)</label>
        <textarea name="faq_json" rows="6" spellcheck="false" placeholder='{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[...]}'>${v('faq_json')}</textarea>
      </div>
      <div class="adm-box"><h3>Content (HTML)</h3>
        <textarea name="content_html" id="adm-content" rows="26" spellcheck="false">${v('content_html')}</textarea>
        <p style="margin-top:14px"><button type="button" class="btn ghost adm-btn-small" id="adm-preview-btn">Show / Hide Preview</button></p>
        <iframe class="adm-preview" id="adm-preview" sandbox="" title="Guide preview" style="display:none"></iframe>
      </div>
      <p><button class="btn">${isNew ? 'Save Guide' : 'Save Changes'}</button>
      <a class="btn ghost" href="/admin/posts">Back to List</a></p>
      </form>
      <script>
      (function(){
        var title=document.getElementById('adm-title'),slug=document.getElementById('adm-slug'),prev=document.getElementById('adm-slug-preview');
        function slugify(s){return s.toLowerCase().trim().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');}
        if(slug&&!slug.dataset.locked){slug.addEventListener('input',function(){slug.dataset.touched='1';prev.textContent=slug.value||'slug';});
          title.addEventListener('input',function(){if(!slug.dataset.touched){slug.value=slugify(title.value);prev.textContent=slug.value||'slug';}});}
        else if(slug){slug.addEventListener('input',function(){prev.textContent=slug.value||'slug';});}
        document.querySelectorAll('[data-count-for]').forEach(function(el){
          var input=document.getElementById(el.dataset.countFor),limit=+el.dataset.limit;
          function upd(){var n=input.value.length;el.textContent='('+n+' / '+limit+' characters)';el.classList.toggle('over',n>limit);}
          input.addEventListener('input',upd);upd();});
        var btn=document.getElementById('adm-preview-btn'),frame=document.getElementById('adm-preview');
        btn.addEventListener('click',function(){
          if(frame.style.display==='none'){
            var body=document.getElementById('adm-content').value;
            frame.srcdoc='<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;line-height:1.65;padding:22px;color:#12212e}img{max-width:100%}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:8px 12px}<\\/style></head><body><h1>'+title.value.replace(/</g,'&lt;')+'</h1>'+body+'</body></html>';
            frame.style.display='block';
          }else{frame.style.display='none';}});
      })();
      <\/script>`, error ? 400 : 200);
  };

  const savePost = async (existing) => {
    const title = field(form, 'title');
    const slug = slugify(field(form, 'slug') || title);
    const status = field(form, 'status') === 'draft' ? 'draft' : 'publish';
    const faq = field(form, 'faq_json');
    const selectedCats = form.getAll('categories').map(x => parseInt(x, 10)).filter(n => Number.isInteger(n) && n > 0);
    const values = {
      ...(existing || {}), title, slug, status,
      tags: field(form, 'tags'), featured_image: field(form, 'featured_image'),
      excerpt: field(form, 'excerpt'), meta_title: field(form, 'meta_title'),
      meta_description: field(form, 'meta_description'), focus_keyword: field(form, 'focus_keyword'),
      faq_json: faq, content_html: String(form.get('content_html') ?? ''),
    };
    if (!title || !slug) return postEditor(values, selectedCats, 'Title and slug are both required.');
    if (faq) { try { JSON.parse(faq); } catch { return postEditor(values, selectedCats, 'FAQ Schema JSON is not valid — check the JSON and save again.'); } }
    const clash = await safeFirst('SELECT id FROM posts WHERE slug=? AND id<>?', [slug, existing?.id || 0]);
    if (clash) return postEditor(values, selectedCats, `Slug "${slug}" is already used by another guide — enter a different slug.`);
    const publishedAt = status === 'publish' ? (existing?.published_at || nowSql()) : (existing?.published_at || null);
    let postId = existing?.id;
    try {
      if (existing) {
        await db.prepare(`UPDATE posts SET slug=?,title=?,excerpt=?,content_html=?,featured_image=?,meta_title=?,
          meta_description=?,faq_json=?,status=?,tags=?,focus_keyword=?,published_at=?,updated_at=? WHERE id=?`)
          .bind(slug, title, values.excerpt, values.content_html, values.featured_image, values.meta_title,
            values.meta_description, faq, status, values.tags, values.focus_keyword, publishedAt, nowSql(), postId).run();
      } else {
        const r = await db.prepare(`INSERT INTO posts(slug,title,excerpt,content_html,featured_image,meta_title,
          meta_description,faq_json,status,tags,focus_keyword,published_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`)
          .bind(slug, title, values.excerpt, values.content_html, values.featured_image, values.meta_title,
            values.meta_description, faq, status, values.tags, values.focus_keyword, publishedAt, nowSql()).run();
        postId = r.meta.last_row_id;
      }
    } catch (e) {
      return postEditor(values, selectedCats, 'Could not save: ' + String(e?.message || e).slice(0, 200));
    }
    await db.prepare('DELETE FROM post_categories WHERE post_id=?').bind(postId).run();
    for (const catId of selectedCats) {
      await db.prepare('INSERT OR IGNORE INTO post_categories(post_id,category_id) VALUES(?,?)').bind(postId, catId).run().catch(() => {});
    }
    return redirect('/admin/posts?msg=' + encodeURIComponent(status === 'publish' ? 'Guide published.' : 'Draft saved.'));
  };

  if (path === '/admin/posts' && !isPost) {
    const q = (url.searchParams.get('q') || '').slice(0, 80);
    const status = url.searchParams.get('status') || '';
    const like = '%' + q + '%';
    const posts = await safeAll(`SELECT p.id,p.slug,p.title,p.status,p.published_at,p.updated_at,
      COALESCE((SELECT GROUP_CONCAT(c.name,', ') FROM post_categories pc JOIN categories c ON c.id=pc.category_id WHERE pc.post_id=p.id),'—') cats
      FROM posts p WHERE (?='' OR p.title LIKE ? OR p.slug LIKE ?) AND (?='' OR p.status=?)
      ORDER BY COALESCE(p.updated_at,p.published_at) DESC LIMIT 300`, [q, like, like, status, status]);
    return shell('Posts', '/admin/posts', `
      <h2>Posts / Guides (${posts.length})</h2><p class="adm-sub">Search, filter by status, edit or delete.</p>
      <form class="adm-row" method="get" action="/admin/posts">
        <div class="grow"><label class="fl">Search</label><input type="search" name="q" value="${esc(q)}" placeholder="Guide title or slug..."></div>
        <div><label class="fl">Status</label><select name="status">
          <option value="" ${status === '' ? 'selected' : ''}>All</option>
          <option value="publish" ${status === 'publish' ? 'selected' : ''}>Published</option>
          <option value="draft" ${status === 'draft' ? 'selected' : ''}>Draft</option></select></div>
        <button class="btn">Filter</button>
        <a class="btn ghost" href="/admin/posts/new">+ New Guide</a>
      </form>
      <div class="adm-tablewrap"><table class="adm-table"><tr><th>Title</th><th>Categories</th><th>Status</th><th>Date</th><th>Actions</th></tr>
      ${posts.map(p => `<tr><td><b>${esc(p.title)}</b><br><span class="adm-muted">/${esc(p.slug)}/</span></td>
        <td>${esc(p.cats)}</td>
        <td><span class="adm-badge ${p.status === 'publish' ? '' : 'draft'}">${esc(p.status)}</span></td>
        <td>${esc(String(p.published_at || p.updated_at || '').slice(0, 10))}</td>
        <td><a class="btn ghost adm-btn-small" href="/admin/posts/${p.id}/edit">Edit</a>
        ${p.status === 'publish' ? `<a class="btn ghost adm-btn-small" href="/${esc(p.slug)}/" target="_blank" rel="noopener">Live ↗</a>` : ''}
        ${deleteForm(`/admin/posts/${p.id}/delete`)}</td></tr>`).join('') || '<tr><td colspan="5">No guides found.</td></tr>'}
      </table></div>`);
  }
  if (path === '/admin/posts/new' && !isPost) return postEditor({ status: 'publish' }, []);
  if ((path === '/admin/posts/new' || path === '/admin/posts') && isPost) return savePost(null);
  let m = path.match(/^\/admin\/posts\/(\d+)\/edit$/);
  if (m) {
    const p = await safeFirst('SELECT * FROM posts WHERE id=?', [+m[1]]);
    if (!p) return shell('Guide Not Found', '/admin/posts', '<h2>Guide not found</h2><p class="adm-sub"><a href="/admin/posts">Back to the list</a></p>', 404);
    if (isPost) return savePost(p);
    const cats = await safeAll('SELECT category_id FROM post_categories WHERE post_id=?', [p.id]);
    return postEditor(p, cats.map(c => c.category_id));
  }
  m = path.match(/^\/admin\/posts\/(\d+)\/delete$/);
  if (m && isPost) {
    await db.prepare('DELETE FROM post_categories WHERE post_id=?').bind(+m[1]).run().catch(() => {});
    await db.prepare('DELETE FROM posts WHERE id=?').bind(+m[1]).run();
    return redirect('/admin/posts?msg=' + encodeURIComponent('Guide deleted.'));
  }

  // ================= Pages =================
  const pageEditor = (p, error = '') => {
    const isNew = !p.id;
    const v = k => esc(p[k] ?? '');
    const status = p.status || 'publish';
    return shell(isNew ? 'New Page' : 'Page Edit', '/admin/pages', `
      <h2>${isNew ? 'Create New Page' : 'Edit Page'}</h2>
      <p class="adm-sub">${isNew ? 'Pages like About and Contact are created here.' : `/${esc(p.slug)}/`}</p>
      ${error ? `<div class="err">${esc(error)}</div>` : ''}
      <form method="post" action="${isNew ? '/admin/pages/new' : `/admin/pages/${p.id}/edit`}">${csrfField}
      <div class="adm-box">
        <label class="fl">Title *</label><input type="text" name="title" id="adm-title" value="${v('title')}" required maxlength="220">
        <label class="fl">Slug (URL) *</label><input type="text" name="slug" id="adm-slug" value="${v('slug')}" required pattern="[a-z0-9-]+" ${isNew ? '' : 'data-locked="1"'}>
        <p class="adm-muted">URL: neio.pk/<span id="adm-slug-preview">${v('slug') || 'slug'}</span>/</p>
        <label class="fl">Status</label>
        <select name="status">
          <option value="publish" ${status !== 'draft' ? 'selected' : ''}>Publish — make live</option>
          <option value="draft" ${status === 'draft' ? 'selected' : ''}>Draft — keep hidden for now</option>
        </select>
        <label class="fl">Meta Title <span class="adm-count" data-count-for="adm-meta-title" data-limit="60"></span></label>
        <input type="text" name="meta_title" id="adm-meta-title" value="${v('meta_title')}">
        <label class="fl">Meta Description <span class="adm-count" data-count-for="adm-meta-desc" data-limit="160"></span></label>
        <textarea name="meta_description" id="adm-meta-desc" rows="3">${v('meta_description')}</textarea>
        <label class="fl">Content (HTML)</label>
        <textarea name="content_html" id="adm-content" rows="22" spellcheck="false">${v('content_html')}</textarea>
        <p style="margin-top:14px"><button type="button" class="btn ghost adm-btn-small" id="adm-preview-btn">Show / Hide Preview</button></p>
        <iframe class="adm-preview" id="adm-preview" sandbox="" title="Page preview" style="display:none"></iframe>
      </div>
      <p><button class="btn">${isNew ? 'Save Page' : 'Save Changes'}</button>
      <a class="btn ghost" href="/admin/pages">Back to List</a></p></form>
      <script>
      (function(){
        var title=document.getElementById('adm-title'),slug=document.getElementById('adm-slug'),prev=document.getElementById('adm-slug-preview');
        function slugify(s){return s.toLowerCase().trim().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');}
        slug.addEventListener('input',function(){slug.dataset.touched='1';prev.textContent=slug.value||'slug';});
        if(!slug.dataset.locked)title.addEventListener('input',function(){if(!slug.dataset.touched){slug.value=slugify(title.value);prev.textContent=slug.value||'slug';}});
        document.querySelectorAll('[data-count-for]').forEach(function(el){
          var input=document.getElementById(el.dataset.countFor),limit=+el.dataset.limit;
          function upd(){var n=input.value.length;el.textContent='('+n+' / '+limit+' characters)';el.classList.toggle('over',n>limit);}
          input.addEventListener('input',upd);upd();});
        var btn=document.getElementById('adm-preview-btn'),frame=document.getElementById('adm-preview');
        btn.addEventListener('click',function(){
          if(frame.style.display==='none'){
            frame.srcdoc='<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;line-height:1.65;padding:22px;color:#12212e}img{max-width:100%}<\\/style></head><body><h1>'+title.value.replace(/</g,'&lt;')+'</h1>'+document.getElementById('adm-content').value+'</body></html>';
            frame.style.display='block';
          }else{frame.style.display='none';}});
      })();
      <\/script>`, error ? 400 : 200);
  };
  const savePage = async (existing) => {
    const title = field(form, 'title');
    const slug = slugify(field(form, 'slug') || title);
    const status = field(form, 'status') === 'draft' ? 'draft' : 'publish';
    const values = {
      ...(existing || {}), title, slug, status,
      meta_title: field(form, 'meta_title'), meta_description: field(form, 'meta_description'),
      content_html: String(form.get('content_html') ?? ''),
    };
    if (!title || !slug) return pageEditor(values, 'Title and slug are both required.');
    const clash = await safeFirst('SELECT id FROM pages WHERE slug=? AND id<>?', [slug, existing?.id || 0]);
    if (clash) return pageEditor(values, `Slug "${slug}" is already used by another page — enter a different slug.`);
    try {
      if (existing) {
        await db.prepare('UPDATE pages SET slug=?,title=?,content_html=?,meta_title=?,meta_description=?,status=? WHERE id=?')
          .bind(slug, title, values.content_html, values.meta_title, values.meta_description, status, existing.id).run();
      } else {
        await db.prepare('INSERT INTO pages(slug,title,content_html,meta_title,meta_description,status) VALUES(?,?,?,?,?,?)')
          .bind(slug, title, values.content_html, values.meta_title, values.meta_description, status).run();
      }
    } catch (e) {
      return pageEditor(values, 'Could not save: ' + String(e?.message || e).slice(0, 200));
    }
    return redirect('/admin/pages?msg=' + encodeURIComponent('Page saved.'));
  };

  if (path === '/admin/pages' && !isPost) {
    const q = (url.searchParams.get('q') || '').slice(0, 80);
    const like = '%' + q + '%';
    const pages = await safeAll(`SELECT * FROM pages WHERE (?='' OR title LIKE ? OR slug LIKE ?) ORDER BY title LIMIT 300`, [q, like, like]);
    return shell('Pages', '/admin/pages', `
      <h2>Pages (${pages.length})</h2><p class="adm-sub">Manage pages like About, Contact and Privacy here.</p>
      <form class="adm-row" method="get" action="/admin/pages">
        <div class="grow"><label class="fl">Search</label><input type="search" name="q" value="${esc(q)}" placeholder="Page title or slug..."></div>
        <button class="btn">Search</button><a class="btn ghost" href="/admin/pages/new">+ New Page</a>
      </form>
      <div class="adm-tablewrap"><table class="adm-table"><tr><th>Title</th><th>Slug</th><th>Status</th><th>Actions</th></tr>
      ${pages.map(p => { const st = p.status || 'publish'; return `<tr><td><b>${esc(p.title)}</b></td><td>/${esc(p.slug)}/</td>
        <td><span class="adm-badge ${st === 'publish' ? '' : 'draft'}">${esc(st)}</span></td>
        <td><a class="btn ghost adm-btn-small" href="/admin/pages/${p.id}/edit">Edit</a>
        ${st === 'publish' ? `<a class="btn ghost adm-btn-small" href="/${esc(p.slug)}/" target="_blank" rel="noopener">Live ↗</a>` : ''}
        ${deleteForm(`/admin/pages/${p.id}/delete`)}</td></tr>`; }).join('') || '<tr><td colspan="4">No pages found.</td></tr>'}
      </table></div>`);
  }
  if (path === '/admin/pages/new' && !isPost) return pageEditor({ status: 'publish' });
  if ((path === '/admin/pages/new' || path === '/admin/pages') && isPost) return savePage(null);
  m = path.match(/^\/admin\/pages\/(\d+)\/edit$/);
  if (m) {
    const p = await safeFirst('SELECT * FROM pages WHERE id=?', [+m[1]]);
    if (!p) return shell('Page Not Found', '/admin/pages', '<h2>Page not found</h2><p class="adm-sub"><a href="/admin/pages">Back to the list</a></p>', 404);
    if (isPost) return savePage(p);
    return pageEditor(p);
  }
  m = path.match(/^\/admin\/pages\/(\d+)\/delete$/);
  if (m && isPost) {
    await db.prepare('DELETE FROM pages WHERE id=?').bind(+m[1]).run();
    return redirect('/admin/pages?msg=' + encodeURIComponent('Page deleted.'));
  }

  // ================= Categories =================
  const catForm = (c, error = '') => shell(c.id ? 'Category Edit' : 'Categories', '/admin/categories', `
    <h2>${c.id ? 'Edit Category' : 'New Category'}</h2><p class="adm-sub">Category name and URL slug.</p>
    ${error ? `<div class="err">${esc(error)}</div>` : ''}
    <form method="post" action="${c.id ? `/admin/categories/${c.id}/edit` : '/admin/categories'}">${csrfField}
    <div class="adm-box">
      <label class="fl">Name *</label><input type="text" name="name" value="${esc(c.name || '')}" required maxlength="80">
      <label class="fl">Slug (leave empty to create it from the name)</label><input type="text" name="slug" value="${esc(c.slug || '')}" pattern="[a-z0-9-]*">
      <label class="fl">Description</label><textarea name="description" rows="3">${esc(c.description || '')}</textarea>
    </div>
    <p><button class="btn">Save</button> <a class="btn ghost" href="/admin/categories">Back to List</a></p></form>`, error ? 400 : 200);

  if (path === '/admin/categories' && !isPost) {
    const cats = await safeAll(`SELECT c.*,COUNT(pc.post_id) n FROM categories c
      LEFT JOIN post_categories pc ON pc.category_id=c.id GROUP BY c.id ORDER BY c.name`);
    return shell('Categories', '/admin/categories', `
      <h2>Categories (${cats.length})</h2><p class="adm-sub">Deleting a category does not delete guides — it only removes the category link.</p>
      <div class="adm-box"><h3>+ Add New Category</h3>
        <form method="post" action="/admin/categories">${csrfField}
        <div class="adm-row" style="margin:0">
          <div class="grow"><label class="fl">Name *</label><input type="text" name="name" required maxlength="80" placeholder="e.g. UK Visa"></div>
          <div class="grow"><label class="fl">Slug (optional)</label><input type="text" name="slug" pattern="[a-z0-9-]*" placeholder="uk-visa"></div>
          <div class="grow"><label class="fl">Description</label><input type="text" name="description"></div>
          <button class="btn">Add</button>
        </div></form></div>
      <div class="adm-tablewrap"><table class="adm-table"><tr><th>Name</th><th>Slug</th><th>Guides</th><th>Description</th><th>Actions</th></tr>
      ${cats.map(c => `<tr><td><b>${esc(c.name)}</b></td><td>/category/${esc(c.slug)}/</td><td>${esc(c.n)}</td><td>${esc(c.description || '')}</td>
        <td><a class="btn ghost adm-btn-small" href="/admin/categories/${c.id}/edit">Edit</a> ${deleteForm(`/admin/categories/${c.id}/delete`)}</td></tr>`).join('')
        || '<tr><td colspan="5">No categories yet.</td></tr>'}
      </table></div>`);
  }
  if (path === '/admin/categories' && isPost) {
    const name = field(form, 'name');
    const slug = slugify(field(form, 'slug') || name);
    if (!name || !slug) return catForm({ name, slug, description: field(form, 'description') }, 'Name is required.');
    const clash = await safeFirst('SELECT id FROM categories WHERE slug=?', [slug]);
    if (clash) return catForm({ name, slug, description: field(form, 'description') }, `Slug "${slug}" already exists — enter a different slug.`);
    await db.prepare('INSERT INTO categories(slug,name,description) VALUES(?,?,?)').bind(slug, name, field(form, 'description')).run();
    return redirect('/admin/categories?msg=' + encodeURIComponent('Category added.'));
  }
  m = path.match(/^\/admin\/categories\/(\d+)\/edit$/);
  if (m) {
    const c = await safeFirst('SELECT * FROM categories WHERE id=?', [+m[1]]);
    if (!c) return shell('Category Not Found', '/admin/categories', '<h2>Category not found</h2><p class="adm-sub"><a href="/admin/categories">Back to the list</a></p>', 404);
    if (!isPost) return catForm(c);
    const name = field(form, 'name');
    const slug = slugify(field(form, 'slug') || name);
    if (!name || !slug) return catForm({ ...c, name, slug, description: field(form, 'description') }, 'Name is required.');
    const clash = await safeFirst('SELECT id FROM categories WHERE slug=? AND id<>?', [slug, c.id]);
    if (clash) return catForm({ ...c, name, slug, description: field(form, 'description') }, `Slug "${slug}" already exists — enter a different slug.`);
    await db.prepare('UPDATE categories SET slug=?,name=?,description=? WHERE id=?').bind(slug, name, field(form, 'description'), c.id).run();
    return redirect('/admin/categories?msg=' + encodeURIComponent('Category updated.'));
  }
  m = path.match(/^\/admin\/categories\/(\d+)\/delete$/);
  if (m && isPost) {
    await db.prepare('DELETE FROM post_categories WHERE category_id=?').bind(+m[1]).run().catch(() => {});
    await db.prepare('DELETE FROM categories WHERE id=?').bind(+m[1]).run();
    return redirect('/admin/categories?msg=' + encodeURIComponent('Category deleted, guides are safe.'));
  }

  // ================= Media =================
  const mediaPage = async (error = '', status = 200) => {
    const mq = (url.searchParams.get('q') || '').slice(0, 80);
    const mlike = '%' + mq + '%';
    const items = await safeAll(`SELECT * FROM media WHERE (?='' OR title LIKE ? OR url LIKE ? OR alt LIKE ?) ORDER BY id DESC LIMIT 300`, [mq, mlike, mlike, mlike]);
    return shell('Media Library', '/admin/media', `
      <h2>Media Library (${items.length})</h2>
      <p class="adm-sub">Copy an image URL and paste it into a guide Featured Image or content.</p>
      ${error ? `<div class="err">${esc(error)}</div>` : ''}
      <div class="adm-two">
        <div class="adm-box"><h3>Add by URL</h3>
          <form method="post" action="/admin/media/add-url">${csrfField}
            <label class="fl">Image URL *</label><input type="url" name="url" required placeholder="https://...">
            <label class="fl">Title</label><input type="text" name="title">
            <label class="fl">Alt Text (for SEO)</label><input type="text" name="alt">
            <p style="margin-top:16px"><button class="btn">Add</button></p>
          </form></div>
        <div class="adm-box"><h3>Upload ${env.MEDIA ? '' : '<span class="adm-badge off">R2 is off</span>'}</h3>
          <form method="post" action="/admin/media/upload" enctype="multipart/form-data">${csrfField}
            <label class="fl">Image File *</label><input type="file" name="file" accept="image/*" required>
            <label class="fl">Title</label><input type="text" name="title">
            <label class="fl">Alt Text (for SEO)</label><input type="text" name="alt">
            <p style="margin-top:16px"><button class="btn">Upload</button></p>
            ${env.MEDIA ? '' : '<p class="adm-muted">R2 storage is not configured yet — uploads will not work, add by URL instead.</p>'}
          </form></div>
      </div>
      <div class="adm-media">
      ${items.map(it => `<figure>
        <img src="${esc(it.url)}" alt="${esc(it.alt || it.title || '')}" loading="lazy">
        <figcaption><b>${esc(it.title || 'Untitled')}</b>${esc(it.url)}<br>
        <span class="adm-muted">${esc(String(it.created_at || '').slice(0, 10))}</span>
        <p style="margin:10px 0 0"><button type="button" class="btn ghost adm-btn-small adm-copy" data-url="${esc(it.url)}">Copy URL</button>
        ${deleteForm(`/admin/media/${it.id}/delete`)}</p></figcaption></figure>`).join('')
        || '<p class="adm-muted">No media yet — add your first image above.</p>'}
      </div>
      <script>
      document.querySelectorAll('.adm-copy').forEach(function(b){b.addEventListener('click',function(){
        var u=b.dataset.url;
        if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(u).then(function(){b.textContent='Copied ✓';});}
        else{window.prompt('Copy this URL:',u);}
      });});
      <\/script>`, status);
  };

  if (path === '/admin/media' && !isPost) return mediaPage();
  if ((path === '/admin/media/add-url' || path === '/admin/media') && isPost) {
    const urlVal = field(form, 'url');
    if (!/^(https:\/\/[^\s]+|\/(?![/\\])[^\s]*)$/.test(urlVal)) return mediaPage('Enter a valid image URL (starting with https://).', 400);
    await db.prepare('INSERT INTO media(url,title,alt,created_at) VALUES(?,?,?,?)')
      .bind(urlVal, field(form, 'title'), field(form, 'alt'), nowSql()).run();
    return redirect('/admin/media?msg=' + encodeURIComponent('Media added.'));
  }
  if (path === '/admin/media/upload' && isPost) {
    if (!env.MEDIA) return mediaPage('R2 is not configured, add by URL', 400);
    const file = form.get('file');
    if (!file || typeof file === 'string' || !file.size) return mediaPage('Choose an image file first.', 400);
    if (file.size > 10 * 1024 * 1024) return mediaPage('File is larger than 10 MB — upload a smaller image.', 400);
    if (!/^image\/(png|jpe?g|webp|gif|avif)$/.test(file.type || '')) return mediaPage('Upload a PNG, JPG, WebP, GIF or AVIF image only (SVG is not allowed).', 400);
    const safeName = String(file.name || 'image').toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '') || 'image';
    const key = `${Date.now()}-${randHex(6)}-${safeName}`;
    await env.MEDIA.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type || 'application/octet-stream' } });
    const s = await readSettings();
    const base = String(s.media_base_url || '').replace(/\/+$/, '');
    const mediaUrl = base ? `${base}/${key}` : `/media/${key}`;
    await db.prepare('INSERT INTO media(url,title,alt,created_at) VALUES(?,?,?,?)')
      .bind(mediaUrl, field(form, 'title') || safeName, field(form, 'alt'), nowSql()).run();
    return redirect('/admin/media?msg=' + encodeURIComponent('Image uploaded.'));
  }
  m = path.match(/^\/admin\/media\/(\d+)\/delete$/);
  if (m && isPost) {
    const it = await safeFirst('SELECT * FROM media WHERE id=?', [+m[1]]);
    if (it && env.MEDIA && String(it.url).startsWith('/media/')) {
      await env.MEDIA.delete(String(it.url).slice('/media/'.length)).catch(() => {});
    }
    await db.prepare('DELETE FROM media WHERE id=?').bind(+m[1]).run();
    return redirect('/admin/media?msg=' + encodeURIComponent('Media deleted.'));
  }

  // ================= Users =================
  if (path === '/admin/users' && !isPost) {
    const q = (url.searchParams.get('q') || '').slice(0, 80);
    const like = '%' + q + '%';
    const uplan = url.searchParams.get('plan') || '';
    const urole = url.searchParams.get('role') || '';
    const users = await safeAll(`SELECT * FROM users WHERE (?='' OR name LIKE ? OR email LIKE ?) AND (?='' OR plan=?) AND (?='' OR role=?) ORDER BY id DESC LIMIT 200`, [q, like, like, uplan, uplan, urole, urole]);
    const total = await safeFirst('SELECT COUNT(*) n FROM users', [], { n: 0 });
    const pro = await safeFirst("SELECT COUNT(*) n FROM users WHERE plan='pro'", [], { n: 0 });
    const admins = await safeFirst("SELECT COUNT(*) n FROM users WHERE role='admin'", [], { n: 0 });
    return shell('Users', '/admin/users', `
      <h2>Users</h2><p class="adm-sub">Total ${esc(total.n)} · Pro ${esc(pro.n)} · Admins ${esc(admins.n)} — change the role/plan in each row and press Save.</p>
      <form class="adm-row" method="get" action="/admin/users">
        <div class="grow"><label class="fl">Search</label><input type="search" name="q" value="${esc(q)}" placeholder="Name or email..."></div>
        <div><label class="fl">Plan</label><select name="plan">
          <option value="" ${uplan === '' ? 'selected' : ''}>All</option>
          <option value="free" ${uplan === 'free' ? 'selected' : ''}>Free</option>
          <option value="pro" ${uplan === 'pro' ? 'selected' : ''}>Pro</option></select></div>
        <div><label class="fl">Role</label><select name="role">
          <option value="" ${urole === '' ? 'selected' : ''}>All</option>
          <option value="user" ${urole === 'user' ? 'selected' : ''}>User</option>
          <option value="admin" ${urole === 'admin' ? 'selected' : ''}>Admin</option></select></div>
        <button class="btn">Filter</button>
      </form>
      <div class="adm-tablewrap"><table class="adm-table"><tr><th>User</th><th>Joined</th><th>Role</th><th>Plan</th><th>Actions</th></tr>
      ${users.map(u => {
        const role = u.role === 'admin' ? 'admin' : 'user';
        const plan = u.plan === 'pro' ? 'pro' : 'free';
        return `<tr><td>${u.photo_url ? `<img src="${esc(u.photo_url)}" alt="" style="width:34px;height:34px;border-radius:50%;vertical-align:middle;margin-right:8px">` : ''}
          <b>${esc(u.name)}</b>${u.id === user.id ? ' <span class="adm-badge">You</span>' : ''}<br><span class="adm-muted">${esc(u.email)}</span></td>
          <td>${esc(String(u.created_at || '').slice(0, 10))}</td>
          <td colspan="2"><form class="adm-inline" method="post" action="/admin/users/${u.id}/save">${csrfField}
            <select name="role" style="width:auto;display:inline-block">
              <option value="user" ${role === 'user' ? 'selected' : ''}>User</option>
              <option value="admin" ${role === 'admin' ? 'selected' : ''}>Admin</option></select>
            <select name="plan" style="width:auto;display:inline-block">
              <option value="free" ${plan === 'free' ? 'selected' : ''}>Free</option>
              <option value="pro" ${plan === 'pro' ? 'selected' : ''}>Pro</option></select>
            ${plan === 'pro' ? '<span class="adm-badge pro">PRO</span>' : ''}
            <button class="btn adm-btn-small">Save</button></form></td>
          <td>${u.id === user.id ? '<span class="adm-muted">You cannot delete your own account</span>' : deleteForm(`/admin/users/${u.id}/delete`)}</td></tr>`;
      }).join('') || '<tr><td colspan="5">No users found.</td></tr>'}
      </table></div>`);
  }
  m = path.match(/^\/admin\/users\/(\d+)\/save$/);
  if (m && isPost) {
    const id = +m[1];
    let role = field(form, 'role') === 'admin' ? 'admin' : 'user';
    const plan = field(form, 'plan') === 'pro' ? 'pro' : 'free';
    if (id === user.id) role = 'admin'; // apna admin access galti se khatam na ho
    await db.prepare('UPDATE users SET role=?,plan=? WHERE id=?').bind(role, plan, id).run();
    return redirect('/admin/users?msg=' + encodeURIComponent('User updated.'));
  }
  m = path.match(/^\/admin\/users\/(\d+)\/delete$/);
  if (m && isPost) {
    const id = +m[1];
    if (id === user.id) return redirect('/admin/users?err=' + encodeURIComponent('You cannot delete your own account.'));
    for (const sql of ['DELETE FROM sessions WHERE user_id=?', 'DELETE FROM password_resets WHERE user_id=?',
      'DELETE FROM tool_data WHERE user_id=?', 'DELETE FROM cv_data WHERE user_id=?']) {
      await db.prepare(sql).bind(id).run().catch(() => {});
    }
    await db.prepare('DELETE FROM users WHERE id=?').bind(id).run();
    return redirect('/admin/users?msg=' + encodeURIComponent('User deleted.'));
  }

  // ================= Tools control =================
  if (path === '/admin/tools' && !isPost) {
    const rows = await safeAll('SELECT * FROM tools_config');
    const cfg = {}; for (const r of rows) cfg[r.slug] = r;
    return shell('Tools Control', '/admin/tools', `
      <h2>Tools Control</h2>
      <p class="adm-sub">Turn each tool on/off and enter the guest limit (e.g. "2 templates" or "3 uses"). Press Save to update everything.</p>
      <form method="post" action="/admin/tools">${csrfField}
      <div class="adm-tablewrap"><table class="adm-table"><tr><th>Tool</th><th>On / Off</th><th>Guest Limit</th><th>URL</th></tr>
      ${toolsList.map(t => {
        const c = cfg[t.slug] || { enabled: 1, guest_limit: '' };
        const on = Number(c.enabled) !== 0;
        return `<tr><td><b>${esc(t.icon || '')} ${esc(t.name || t.slug)}</b><br><span class="adm-muted">${esc(t.desc || '')}</span></td>
          <td><label class="adm-check"><input type="checkbox" name="enabled_${esc(t.slug)}" value="1" ${on ? 'checked' : ''}>
          <span class="adm-badge ${on ? '' : 'off'}">${on ? 'ON' : 'OFF'}</span></label></td>
          <td><input type="text" name="guest_limit_${esc(t.slug)}" value="${esc(c.guest_limit || '')}" placeholder="e.g. 2 templates"></td>
          <td><a href="/${esc(t.slug)}/" target="_blank" rel="noopener">/${esc(t.slug)}/ ↗</a></td></tr>`;
      }).join('') || '<tr><td colspan="4">Tools list is empty.</td></tr>'}
      </table></div>
      <p><button class="btn">Save All Tools</button></p></form>`);
  }
  if (path === '/admin/tools' && isPost) {
    for (const t of toolsList) {
      const enabled = form.get('enabled_' + t.slug) ? 1 : 0;
      const guestLimit = field(form, 'guest_limit_' + t.slug).slice(0, 80);
      await db.prepare(`INSERT INTO tools_config(slug,enabled,guest_limit) VALUES(?,?,?)
        ON CONFLICT(slug) DO UPDATE SET enabled=excluded.enabled,guest_limit=excluded.guest_limit`)
        .bind(t.slug, enabled, guestLimit).run();
    }
    return redirect('/admin/tools?msg=' + encodeURIComponent('Tools settings saved.'));
  }

  // ================= Site settings =================
  if (path === '/admin/settings' && !isPost) {
    const s = await readSettings();
    const v = (k, d = '') => esc(s[k] ?? d);
    const color = (k, d) => /^#[0-9a-fA-F]{6}$/.test(s[k] || '') ? s[k] : d;
    return shell('Site Settings', '/admin/settings', `
      <h2>Site Settings</h2><p class="adm-sub">Site name, logo, colors, social links and the announcement bar at the top.</p>
      <form method="post" action="/admin/settings">${csrfField}
      <div class="adm-box"><h3>Basic</h3>
        <label class="fl">Site Title</label><input type="text" name="site_title" value="${v('site_title', 'Neio.pk')}">
        <label class="fl">Tagline</label><input type="text" name="tagline" value="${v('tagline')}" placeholder="Free visa guides for Pakistanis">
        <label class="fl">Logo URL</label><input type="url" name="logo_url" value="${v('logo_url')}" placeholder="https://...">
        <p class="adm-muted"><a href="/admin/media" target="_blank" rel="noopener">Copy a URL from the media library ↗</a></p>
        <label class="fl">Favicon URL</label><input type="url" name="favicon_url" value="${v('favicon_url')}" placeholder="https://...">
        <label class="fl">Contact Email</label><input type="email" name="contact_email" value="${v('contact_email')}" placeholder="contact@neio.pk">
      </div>
      <div class="adm-box"><h3>Colors</h3>
        <label class="fl">Primary Color (navy)</label>
        <p><input type="color" name="color_primary" value="${color('color_primary', '#0B2A4A')}"> <span class="adm-muted">${esc(color('color_primary', '#0B2A4A'))}</span></p>
        <label class="fl">Accent Color (green)</label>
        <p><input type="color" name="color_accent" value="${color('color_accent', '#059669')}"> <span class="adm-muted">${esc(color('color_accent', '#059669'))}</span></p>
      </div>
      <div class="adm-box"><h3>Social Links</h3>
        <label class="fl">Facebook URL</label><input type="url" name="facebook_url" value="${v('facebook_url')}" placeholder="https://facebook.com/...">
        <label class="fl">YouTube URL</label><input type="url" name="youtube_url" value="${v('youtube_url')}" placeholder="https://youtube.com/@...">
        <label class="fl">Instagram URL</label><input type="url" name="instagram_url" value="${v('instagram_url')}" placeholder="https://instagram.com/...">
      </div>
      <div class="adm-box"><h3>Announcement Bar</h3>
        <label class="adm-check"><input type="checkbox" name="announcement_on" value="1" ${s.announcement_on === '1' ? 'checked' : ''}> Show announcement on the site</label>
        <label class="fl">Announcement Text</label>
        <input type="text" name="announcement_text" value="${v('announcement_text')}" placeholder="e.g. New UK visa guide is live">
      </div>
      <p><button class="btn">Save Settings</button></p></form>`);
  }
  if (path === '/admin/settings' && isPost) {
    const hex = (name, d) => /^#[0-9a-fA-F]{6}$/.test(field(form, name)) ? field(form, name) : d;
    const safeSettingUrl = name => { const v = field(form, name); return (/^https:\/\/[^\s]+$/.test(v) || /^\/(?![/\\])[^\s]*$/.test(v)) ? v : ''; };
    await saveSettings({
      site_title: field(form, 'site_title') || 'Neio.pk',
      tagline: field(form, 'tagline'),
      logo_url: safeSettingUrl('logo_url'),
      favicon_url: safeSettingUrl('favicon_url'),
      color_primary: hex('color_primary', '#0B2A4A'),
      color_accent: hex('color_accent', '#059669'),
      contact_email: field(form, 'contact_email'),
      facebook_url: safeSettingUrl('facebook_url'),
      youtube_url: safeSettingUrl('youtube_url'),
      instagram_url: safeSettingUrl('instagram_url'),
      announcement_text: field(form, 'announcement_text'),
      announcement_on: form.get('announcement_on') ? '1' : '0',
    });
    return redirect('/admin/settings?msg=' + encodeURIComponent('Site settings saved.'));
  }

  // ================= SEO settings =================
  if (path === '/admin/seo' && !isPost) {
    const s = await readSettings();
    const v = k => esc(s[k] ?? '');
    return shell('SEO Settings', '/admin/seo', `
      <h2>SEO Settings</h2>
      <p class="adm-sub">Default meta is used for pages that have no meta of their own. The sitemap (<a href="/sitemap.xml" target="_blank" rel="noopener">/sitemap.xml</a>) updates itself — nothing else to do.</p>
      <form method="post" action="/admin/seo">${csrfField}
      <div class="adm-box"><h3>Default Meta</h3>
        <label class="fl">Default Meta Title</label>
        <input type="text" name="default_meta_title" value="${v('default_meta_title')}" placeholder="Free Visa Guides Pakistan | Neio">
        <label class="fl">Default Meta Description</label>
        <textarea name="default_meta_description" rows="3">${v('default_meta_description')}</textarea>
        <label class="adm-check"><input type="checkbox" name="indexing_on" value="1" ${s.indexing_on !== '0' ? 'checked' : ''}>
        Keep Google indexing ON (turning it off can remove the site from search)</label>
      </div>
      <div class="adm-box"><h3>Tracking</h3>
        <label class="fl">Google Analytics ID (GA4)</label>
        <input type="text" name="ga_id" value="${v('ga_id')}" placeholder="G-XXXXXXXXXX">
        <label class="fl">Google Search Console Verification Code</label>
        <input type="text" name="gsc_verification" value="${v('gsc_verification')}" placeholder="the content part of the meta tag">
        <p class="adm-muted">In Search Console, choose the HTML tag method, then paste only the code inside content="..." here.</p>
      </div>
      <p><button class="btn">Save SEO Settings</button></p></form>`);
  }
  if (path === '/admin/seo' && isPost) {
    await saveSettings({
      default_meta_title: field(form, 'default_meta_title'),
      default_meta_description: field(form, 'default_meta_description'),
      indexing_on: form.get('indexing_on') ? '1' : '0',
      ga_id: field(form, 'ga_id'),
      gsc_verification: field(form, 'gsc_verification'),
    });
    return redirect('/admin/seo?msg=' + encodeURIComponent('SEO settings saved.'));
  }

  // ================= API keys =================
  const apiKeysPage = async (newKey = '', newName = '') => {
    const keys = await safeAll('SELECT id,name,created_at,last_used_at,revoked FROM api_keys ORDER BY id DESC LIMIT 100');
    return shell('API Keys', '/admin/api-keys', `
      <h2>API Keys</h2>
      <p class="adm-sub">The app and integrations use these keys to talk to the site. A key is shown only once when created — only its hash is stored in the database.</p>
      ${newKey ? `<div class="adm-box"><h3>✅ New Key Created — ${esc(newName)}</h3>
        <p class="err" style="margin-top:0">Copy this key now. It will never be shown again.</p>
        <div class="adm-key" id="adm-new-key">${esc(newKey)}</div>
        <p style="margin-top:14px"><button type="button" class="btn adm-btn-small" id="adm-copy-key">Copy Key</button></p>
        <script>document.getElementById('adm-copy-key').addEventListener('click',function(){
          var k=document.getElementById('adm-new-key').textContent;
          if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(k).then(function(){document.getElementById('adm-copy-key').textContent='Copied ✓';});}
          else{window.prompt('Copy this key:',k);}});<\/script></div>` : ''}
      <div class="adm-box"><h3>+ Create New Key</h3>
        <form method="post" action="/admin/api-keys">${csrfField}
        <div class="adm-row" style="margin:0">
          <div class="grow"><label class="fl">Key Name *</label>
          <input type="text" name="name" required maxlength="60" placeholder="e.g. Android App, Website Integration"></div>
          <button class="btn">Create Key</button>
        </div></form></div>
      <div class="adm-tablewrap"><table class="adm-table"><tr><th>Name</th><th>Key</th><th>Created</th><th>Last Used</th><th>Status</th><th>Action</th></tr>
      ${keys.map(k => `<tr><td><b>${esc(k.name)}</b></td><td><code>neio_••••••••</code></td>
        <td>${esc(String(k.created_at || '').slice(0, 10))}</td>
        <td>${esc(k.last_used_at ? String(k.last_used_at).slice(0, 16) : 'Never')}</td>
        <td><span class="adm-badge ${Number(k.revoked) ? 'off' : ''}">${Number(k.revoked) ? 'Revoked' : 'Active'}</span></td>
        <td>${Number(k.revoked) ? '<span class="adm-muted">Revoked</span>'
          : `<form class="adm-inline" method="post" action="/admin/api-keys/${k.id}/revoke" onsubmit="return confirm('Revoke this key? The app/integration using it will stop working.')">${csrfField}<button class="adm-btn-danger adm-btn-small">Revoke</button></form>`}</td></tr>`).join('')
        || '<tr><td colspan="6">No API keys created yet.</td></tr>'}
      </table></div>`);
  };

  if (path === '/admin/api-keys' && !isPost) return apiKeysPage();
  if (path === '/admin/api-keys' && isPost) {
    const name = field(form, 'name').slice(0, 60) || 'API Key';
    const key = 'neio_' + randHex(32);
    const hash = sha256 ? await sha256(key) : key;
    await db.prepare('INSERT INTO api_keys(name,key_hash,created_at,revoked) VALUES(?,?,?,0)')
      .bind(name, hash, nowSql()).run();
    return apiKeysPage(key, name);
  }
  m = path.match(/^\/admin\/api-keys\/(\d+)\/revoke$/);
  if (m && isPost) {
    await db.prepare('UPDATE api_keys SET revoked=1 WHERE id=?').bind(+m[1]).run();
    return redirect('/admin/api-keys?msg=' + encodeURIComponent('API key revoked.'));
  }

  // ---- Unknown admin route ----
  return shell('Page Not Found', '/admin', `
    <h2>Admin page not found</h2>
    <p class="adm-sub">This admin URL does not exist.</p>
    <p><a class="btn" href="/admin">Go to Dashboard</a></p>`, 404);
}
