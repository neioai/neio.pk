import {createDb} from './supabase.js';
import {emailHealth, testEmail, passwordResetEmail} from './email.js';
import {publishTurkeyGuide, turkeyGuideLive, createPlanDrafts, pktInputToUtcSql, utcSqlToPktInput, utcSqlToPktLabel} from './lib/publish.js';
import {ensureAnalytics, pktDayStartSql, pktLabel} from './analytics.js';
// Neio.pk Admin Panel module.
// Parent integration: import {handleAdmin} from './admin.js';
//   const r = await handleAdmin(req, env, url, user, helpers);
//   if (r) return r;
// helpers = {html,json,redirect,layout,esc,csrfToken,checkCsrf,sha256,randHex,settings,getSettings,toolsList}
// Settings/tools_config/media/api_keys tables se direct parha jata hai (source of truth DB hai),
// is liye helpers.settings/getSettings ki signature par dependency nahi.

const NAV = [
  ['/admin', 'Dashboard', '🏠'],
  ['/admin/analytics', 'Analytics', '📈'],
  ['/admin/posts', 'Posts / Guides', '📝'],
  ['/admin/pages', 'Pages', '📄'],
  ['/admin/categories', 'Categories', '🗂️'],
  ['/admin/media', 'Media Library', '🖼️'],
  ['/admin/users', 'Users', '👥'],
  ['/admin/cvs', 'Saved CVs', '🧾'],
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
a.adm-stat{display:block;text-decoration:none;cursor:pointer;transition:.15s}
a.adm-stat:hover{border-color:#059669;box-shadow:0 8px 24px rgba(5,150,105,.15);transform:translateY(-2px)}
a.adm-stat:focus-visible{outline:3px solid #059669;outline-offset:2px}
.adm-health a.h{display:block;text-decoration:none;cursor:pointer}
.adm-health a.h:hover{border-color:#059669}
.adm-kv a.kv{text-decoration:none;color:inherit;display:flex}
.adm-kv a.kv:hover b{color:#059669}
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
.adm-badge.scheduled{background:#dbeafe;color:#1d4ed8}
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
.adm-kv{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}
.adm-kv .kv{border:1px solid #dce8df;border-radius:14px;padding:14px;background:#fbfdfc}
.adm-kv .kv span{display:block;color:#5b6b78;font-weight:700;font-size:12.5px;text-transform:uppercase;letter-spacing:.04em}
.adm-kv .kv b{color:#0B2A4A;font-size:16px;word-break:break-word}
.adm-ava{width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,#059669,#0B2A4A);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:24px;font-weight:900;vertical-align:middle}
.adm-ava img{width:64px;height:64px;border-radius:50%;object-fit:cover}
.adm-danger{border:1.5px solid #f3d2d2;background:#fdf7f7}
.adm-ok-dot{color:#047857;font-weight:900}.adm-bad-dot{color:#b91c1c;font-weight:900}
.adm-cv-sheet{background:#fff;border:1px solid #dce8df;border-radius:6px;box-shadow:0 10px 34px rgba(11,42,74,.13);padding:38px 42px;max-width:820px;margin:0 auto 20px}
.adm-cv-head{border-bottom:3px solid #059669;padding-bottom:16px;margin-bottom:18px;display:flex;gap:18px;align-items:center}
.adm-cv-head img{width:92px;height:92px;border-radius:50%;object-fit:cover;border:3px solid #e6f4ec}
.adm-cv-head h3{margin:0;color:#0B2A4A;font-size:28px;line-height:1.15}
.adm-cv-head .t{color:#059669;font-weight:800;font-size:16px;margin:3px 0 7px}
.adm-cv-head .c{color:#5b6b78;font-size:13.5px;line-height:1.7;word-break:break-word}
.adm-cv-sec{margin:0 0 18px}
.adm-cv-sec>h4{margin:0 0 9px;color:#0B2A4A;font-size:15px;text-transform:uppercase;letter-spacing:.06em;border-bottom:1.5px solid #e6f4ec;padding-bottom:5px}
.adm-cv-sec p{margin:0 0 8px;color:#33475b;font-size:14.5px;line-height:1.65;white-space:pre-line}
.adm-cv-entry{margin:0 0 12px}
.adm-cv-entry b{color:#0B2A4A}
.adm-cv-entry .m{color:#5b6b78;font-size:13px;font-weight:700}
.adm-cv-entry ul{margin:5px 0 0;padding-left:19px;color:#33475b;font-size:14px;line-height:1.6}
.adm-cv-chips{display:flex;flex-wrap:wrap;gap:7px}
.adm-cv-chips span{background:#e6f4ec;color:#065f46;font-weight:700;font-size:13px;padding:5px 12px;border-radius:999px}
.adm-cv-hidden{opacity:.55;border:1.5px dashed #d6b25e;border-radius:12px;padding:12px 14px}
.adm-check-list{list-style:none;margin:0;padding:0}
.adm-check-list li{padding:6px 0;border-bottom:1px solid #eef4f0;font-size:14.5px}
.adm-score{height:14px;background:#e2e9f1;border-radius:99px;overflow:hidden;margin:8px 0 4px}
.adm-score i{display:block;height:100%;background:linear-gradient(90deg,#059669,#10b981);border-radius:99px}
.adm-swatch{display:inline-block;width:18px;height:18px;border-radius:6px;vertical-align:-3px;border:1px solid #dce8df;margin-right:7px}

.adm-edit-grid{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:20px;align-items:start}
.adm-edit-side{position:sticky;top:82px}
.adm-edit-side .adm-box{margin-bottom:16px}
.adm-title-input{font-size:22px!important;font-weight:800;padding:16px!important}
.adm-rte{border:1.5px solid #dce8df;border-radius:14px;overflow:hidden;background:#fff}
.adm-rte-bar{display:flex;flex-wrap:wrap;gap:4px;align-items:center;background:#f4f8f5;border-bottom:1.5px solid #dce8df;padding:8px;position:sticky;top:0;z-index:3}
.adm-rte-bar button,.adm-rte-bar select{min-height:38px;min-width:38px;padding:6px 9px;border:1px solid transparent;border-radius:9px;background:transparent;font:inherit;font-weight:800;color:#0B2A4A;cursor:pointer}
.adm-rte-bar button:hover{background:#e6f4ec;border-color:#cfe5d8}
.adm-rte-bar select{background:#fff;border-color:#dce8df;min-width:118px}
.adm-rte-sep{width:1px;height:26px;background:#dce8df;margin:0 3px}
.adm-rte-tabs{display:flex;gap:6px;margin-left:auto}
.adm-rte-tabs button.on{background:#059669;color:#fff}
.adm-visual{min-height:520px;padding:24px 28px;outline:none;line-height:1.75;color:#22384c;font-size:16.5px;overflow-wrap:anywhere}
.adm-visual:focus{box-shadow:inset 0 0 0 2px #a7d8bf}
.adm-visual h2{color:#0B2A4A;font-size:27px;line-height:1.25;margin:1.1em 0 .45em}
.adm-visual h3{color:#0B2A4A;font-size:21px;margin:1em 0 .4em}
.adm-visual p{margin:0 0 1em}.adm-visual img{max-width:100%;height:auto;border-radius:12px}
.adm-visual table{border-collapse:collapse;width:100%;margin:1em 0;display:block;overflow-x:auto}
.adm-visual td,.adm-visual th{border:1px solid #cbd9d0;padding:9px 12px;text-align:left}
.adm-visual th{background:#0B2A4A;color:#fff}
.adm-visual blockquote{border-left:4px solid #059669;background:#f0f8f3;margin:1em 0;padding:14px 18px;border-radius:0 12px 12px 0}
.adm-html{width:100%;min-height:520px;border:0!important;border-radius:0!important;font-family:ui-monospace,Menlo,Consolas,monospace!important;font-size:13.5px!important;line-height:1.6;padding:20px!important}
.adm-rte-foot{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;background:#fbfdfc;border-top:1px solid #e6efe9;padding:9px 14px;color:#5b6b78;font-size:13px;font-weight:700}
.adm-seo-check{font-size:13.5px;margin:6px 0;color:#5b6b78}.adm-seo-check b.ok{color:#047857}.adm-seo-check b.no{color:#b45309}
.adm-picker{position:fixed;inset:0;background:rgba(11,42,74,.55);z-index:80;display:none;align-items:center;justify-content:center;padding:18px}
.adm-picker.open{display:flex}
.adm-picker-card{background:#fff;border-radius:18px;max-width:860px;width:100%;max-height:86vh;overflow:auto;padding:20px}
.adm-picker-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.adm-picker-grid button{border:2px solid #dce8df;background:#fff;border-radius:14px;padding:6px;cursor:pointer;text-align:left;font:inherit}
.adm-picker-grid button:hover{border-color:#059669}
.adm-picker-grid img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:9px;display:block}
.adm-picker-grid span{display:block;font-size:12px;color:#5b6b78;padding:6px 2px;word-break:break-all}
.adm-feat-preview{width:100%;border-radius:12px;margin-top:10px;display:block}
.adm-autosave{display:none;background:#fff8e6;border:1px solid #f0d48a;color:#7c5a00;border-radius:12px;padding:12px 14px;margin-bottom:16px;font-weight:700}
.adm-publish-bar{position:sticky;bottom:0;background:rgba(255,255,255,.96);border-top:1px solid #dce8df;padding:12px 0;z-index:20;display:flex;gap:10px;flex-wrap:wrap;align-items:center}
@media(max-width:980px){.adm-edit-grid{grid-template-columns:1fr}.adm-edit-side{position:static}.adm-visual{min-height:420px;padding:18px}.adm-rte-tabs{margin-left:0}.adm-title-input{font-size:19px!important}}
@media(max-width:640px){.adm-cv-sheet{padding:24px 18px}.adm-cv-head{flex-direction:column;text-align:center}.adm-cv-head h3{font-size:23px}}
@media print{.adm-side,.adm-noprint{display:none!important}.adm{grid-template-columns:1fr;padding:0}.adm-cv-sheet{box-shadow:none;border:0;max-width:none}}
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
    const healthCard = (n, label) => `<a class="h ${Number(n) > 0 ? 'warn' : 'good'}" href="/admin/posts?status=publish" title="Open published guides to fix"><b>${esc(n ?? 0)}</b><span>${label} →</span></a>`;
    const extra = await safeFirst(`SELECT
      (SELECT COUNT(*) FROM users WHERE created_at > datetime('now','-7 days')) users7,
      (SELECT COUNT(*) FROM users WHERE created_at > datetime('now','-30 days')) users30,
      (SELECT COUNT(*) FROM sessions WHERE expires_at > datetime('now')) active_sessions,
      (SELECT COUNT(*) FROM tool_data WHERE tool='cv-maker') cv_saves,
      (SELECT COUNT(*) FROM users WHERE plan='free') free_users`,
      [], { users7: 0, users30: 0, active_sessions: 0, cv_saves: 0, free_users: 0 });
    const recentSaves = await safeAll(`SELECT td.tool,td.name,td.updated_at,u.name user_name,u.email user_email
      FROM tool_data td JOIN users u ON u.id=td.user_id ORDER BY td.updated_at DESC LIMIT 6`);
    const signupRows = await safeAll("SELECT created_at FROM users WHERE created_at > datetime('now','-7 days')");
    const dayBuckets = [...Array(7)].map((_, i) => {
      const d = new Date(Date.now() - (6 - i) * 864e5);
      const key = d.toISOString().slice(0, 10);
      return { label: d.toLocaleDateString('en-GB', { weekday: 'short' }), n: signupRows.filter(r => String(r.created_at || '').slice(0, 10) === key).length };
    });
    const eh = emailHealth(env);
    const schedN = await safeFirst("SELECT COUNT(*) n FROM posts WHERE status='scheduled'", [], { n: 0 });
    const upcoming = await safeAll("SELECT id,slug,title,published_at,LENGTH(content_html) len FROM posts WHERE status='scheduled' ORDER BY published_at ASC LIMIT 10");
    const turkeyLive = await turkeyGuideLive(db).catch(() => false);
    const recent = await safeAll('SELECT id,slug,title,status,published_at,updated_at FROM posts ORDER BY COALESCE(updated_at,published_at) DESC LIMIT 5');
    const stat = (n, label, href) => `<a class="adm-stat" href="${href}" title="Open ${label}"><b>${esc(n ?? 0)}</b><span>${label} →</span></a>`;
    return shell('Dashboard', '/admin', `
      <h2>Hello, ${esc((user.name || '').split(' ')[0])}</h2>
      <p class="adm-sub">The full state of the site at a glance — guides, users and tools.</p>
      <div class="adm-stats">
        ${stat(c.pub, 'Published Guides', '/admin/posts?status=publish')}${stat(c.draft, 'Draft Guides', '/admin/posts?status=draft')}${stat(schedN.n, 'Scheduled Guides', '/admin/posts?status=scheduled')}${stat(c.pages, 'Pages', '/admin/pages')}
        ${stat(c.users, 'Total Users', '/admin/users')}${stat(pro.n, 'Pro Users', '/admin/users?plan=pro')}${stat(c.saves, 'Tool Saves', '/admin/tools')}
        ${stat(c.cats, 'Categories', '/admin/categories')}${stat(mediaN.n, 'Media Files', '/admin/media')}${stat(extra.users7, 'New Users (7 days)', '/admin/users')}${stat(extra.users30, 'New Users (30 days)', '/admin/users')}${stat(extra.active_sessions, 'Active Sessions', '/admin/users')}${stat(extra.cv_saves, 'Saved CVs', '/admin/cvs')}
      </div>
      <div class="adm-quick">
        <a class="btn adm-btn-small" href="/admin/posts/new">+ New Guide</a>
        <a class="btn ghost adm-btn-small" href="/admin/pages/new">+ New Page</a>
        <a class="btn ghost adm-btn-small" href="/admin/media">🖼️ Add Media</a>
        <a class="btn ghost adm-btn-small" href="/admin/users">👥 Users</a>
        <a class="btn ghost adm-btn-small" href="/admin/analytics">📈 Analytics</a>
        <a class="btn ghost adm-btn-small" href="/admin/seo">🔍 SEO</a>
        <a class="btn ghost adm-btn-small" href="/" target="_blank" rel="noopener">🌐 Live Site ↗</a>
      </div>
      <div class="adm-box"><h3>🗓️ Publishing — Turkey Guide + Next 7 Days Plan</h3>
        <p>${turkeyLive
          ? '<span class="adm-ok-dot">● Turkey Visit Visa guide is LIVE</span> — <a href="/turkey-visit-visa-guide-for-pakistanis/" target="_blank" rel="noopener">neio.pk/turkey-visit-visa-guide-for-pakistanis/ ↗</a>'
          : '<span class="adm-bad-dot">● Turkey Visit Visa guide is NOT published yet</span> — one click se publish karen, ya deploy ke baad auto-publish ho jayega.'}</p>
        <div class="adm-quick" style="margin:12px 0">
          <form method="post" action="/admin/publish-turkey">${csrfField}<button class="btn adm-btn-small">${turkeyLive ? '🇹🇷 Re-publish / Update Turkey Guide' : '🇹🇷 Publish Turkey Guide Now'}</button></form>
          <form method="post" action="/admin/plan-7days">${csrfField}<button class="btn ghost adm-btn-small">🗓️ Create Next 7 Days Plan Drafts</button></form>
          <a class="btn ghost adm-btn-small" href="/admin/posts?status=scheduled">Scheduled Posts →</a>
        </div>
        <p class="adm-muted">7-day plan: Day 1 Turkey (publish), Day 2 Malaysia eVisa, Day 3 Thailand, Day 4 Italy, Day 5 Japan, Day 6 Bank Statement hub, Day 7 Gulf CV — har post 7–10 keywords ke sath scheduled draft banta hai (roz 9:00 AM PKT). Outline drafts content complete hue baghair auto-publish nahi hote.</p>
        ${upcoming.length ? `<h3 style="margin-top:16px">⏰ Upcoming Scheduled</h3>${upcoming.map(p => `<p>• <a href="/admin/posts/${p.id}/edit"><b>${esc(p.title)}</b></a> <span class="adm-badge scheduled">scheduled</span> <span class="adm-muted">${esc(utcSqlToPktLabel(p.published_at))}${Number(p.len) <= 1500 ? ' · ⚠️ outline only — complete content before this time' : ''}</span></p>`).join('')}` : '<p class="adm-muted">No scheduled posts yet.</p>'}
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
      <div class="adm-two">
        <div class="adm-box"><h3>📈 Signups — Last 7 Days</h3>${barChart(dayBuckets, r => r.label)}
          <p class="adm-muted">Free users: ${esc(extra.free_users)} · Pro users: ${esc(pro.n)}</p></div>
        <div class="adm-box"><h3>✉️ Email Health (Password Reset)</h3>
          <p>${eh.resendKeySet ? '<span class="adm-ok-dot">● Resend API key is set</span>' : '<span class="adm-bad-dot">● Resend API key is NOT set — reset emails cannot go out</span>'}</p>
          <p class="adm-muted">From: ${esc(eh.from)}<br>Site URL: ${esc(eh.siteUrl)}${eh.adminEmail ? `<br>Admin email: ${esc(eh.adminEmail)}` : '<br>ADMIN_EMAIL is not set (new-user notices off)'}</p>
          <form method="post" action="/admin/email-test">${csrfField}<button class="btn adm-btn-small">Send Test Email to Me</button></form>
          <p class="adm-muted">Test goes to your admin email (${esc(user.email)}). If it fails, the exact Resend error will show here.</p></div>
      </div>
      <div class="adm-box"><h3>🧰 Recent Tool Saves</h3>
        ${recentSaves.length ? recentSaves.map(r => `<p>• <b>${esc(r.name || 'Saved')}</b> <span class="adm-muted">${esc((toolsList.find(t => t.slug === r.tool) || {}).name || r.tool)} · ${esc(r.user_name)} (${esc(r.user_email)}) · ${esc(String(r.updated_at || '').slice(0, 16))}</span></p>`).join('') : '<p class="adm-muted">No tool saves yet.</p>'}
      </div>
      <div class="adm-box"><h3>🩺 System Health</h3><div class="adm-kv">
        <a class="kv" href="/admin/settings"><span>Database (Supabase)</span><b>${env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY ? 'Connected' : 'Not configured'}</b></a>
        <a class="kv" href="/admin/settings"><span>Email (Resend)</span><b>${eh.resendKeySet ? 'Key set' : 'Key missing'}</b></a>
        <a class="kv" href="/admin/settings"><span>Google Login</span><b>${env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET ? 'Configured' : 'Not configured'}</b></a>
        <a class="kv" href="/admin/media"><span>Media Upload</span><b>On — database storage →</b></a>
      </div></div>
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
          ${signups.length ? signups.map(u => `<p>• <a href="/admin/users/${u.id}"><b>${esc(u.name)}</b></a> <span class="adm-muted">${esc(u.email)} · ${esc(String(u.created_at || '').slice(0, 10))}</span></p>`).join('') : '<p class="adm-muted">No users yet.</p>'}
          <p><a href="/admin/users">All users →</a></p></div>
        <div class="adm-box"><h3>Recent Guides</h3>
          ${recent.length ? recent.map(p => `<p>• <a href="/admin/posts/${p.id}/edit">${esc(p.title)}</a> <span class="adm-badge ${p.status === 'publish' ? '' : p.status}">${esc(p.status)}</span></p>`).join('') : '<p class="adm-muted">No guides yet.</p>'}
          <p><a href="/admin/posts">All guides →</a></p></div>
      </div>`);
  }

  // ================= Turkey publish + 7-day plan (ek click) =================
  if (path === '/admin/publish-turkey' && isPost) {
    try {
      const r = await publishTurkeyGuide(db);
      return redirect('/admin?msg=' + encodeURIComponent(r.ok
        ? 'Turkey Visit Visa guide publish ho gaya hai — neio.pk/turkey-visit-visa-guide-for-pakistanis/'
        : 'Turkey guide publish nahi hua — dobara try karen.'));
    } catch (e) {
      return redirect('/admin?err=' + encodeURIComponent('Turkey publish failed: ' + String(e?.message || e).slice(0, 200)));
    }
  }
  if (path === '/admin/plan-7days' && isPost) {
    try {
      const r = await createPlanDrafts(db);
      const parts = [];
      if (r.created.length) parts.push(`${r.created.length} scheduled plan drafts ban gaye (roz 9:00 AM PKT): ${r.created.map(c => c.title.split(':')[0]).join(', ')}`);
      if (r.skipped.length) parts.push(`${r.skipped.length} pehle se maujood thay, skip ho gaye`);
      return redirect('/admin/posts?status=scheduled&msg=' + encodeURIComponent(parts.join('. ') + '. Har draft ka content scheduled time se pehle complete karen.'));
    } catch (e) {
      return redirect('/admin?err=' + encodeURIComponent('7-day plan drafts failed: ' + String(e?.message || e).slice(0, 200)));
    }
  }

  // ================= Posts =================
  const postEditor = async (p, selectedCats, error = '') => {
    const cats = await safeAll('SELECT id,name,slug FROM categories ORDER BY name');
    const mediaItems = await safeAll(`SELECT id,title,alt,CASE WHEN url LIKE 'data:%' THEN '' ELSE url END AS url,CASE WHEN url LIKE 'data:%' THEN 1 ELSE 0 END AS is_db FROM media ORDER BY id DESC LIMIT 80`);
    const isNew = !p.id;
    const v = k => esc(p[k] ?? '');
    return shell(isNew ? 'New Guide' : 'Guide Edit', '/admin/posts', `
      <h2>${isNew ? 'Create New Guide' : 'Edit Guide'}</h2>
      <p class="adm-sub">${isNew ? 'Enter a title and the slug will be created automatically.' : `/${esc(p.slug)}/ ${p.status === 'publish' ? `· <a href="/${esc(p.slug)}/" target="_blank" rel="noopener">View live guide ↗</a>` : ''}`}</p>
      ${error ? `<div class="err">${esc(error)}</div>` : ''}
      <form method="post" action="${isNew ? '/admin/posts/new' : `/admin/posts/${p.id}/edit`}">${csrfField}
      <div class="adm-autosave" id="adm-autosave-box">💾 Browser mein autosaved draft mila hai. <button type="button" class="btn ghost adm-btn-small" id="adm-autosave-restore">Restore Draft</button> <button type="button" class="btn ghost adm-btn-small" id="adm-autosave-discard">Discard</button></div>
      <div class="adm-edit-grid"><div>
      <div class="adm-box">
        <label class="fl">Title *</label>
        <input type="text" name="title" id="adm-title" class="adm-title-input" value="${v('title')}" required maxlength="220" placeholder="Guide title likhen">
        <label class="fl">Slug (URL) *</label>
        <input type="text" name="slug" id="adm-slug" value="${v('slug')}" required pattern="[a-z0-9-]+" ${isNew ? '' : 'data-locked="1"'}>
        <p class="adm-muted">URL: neio.pk/<span id="adm-slug-preview">${v('slug') || 'slug'}</span>/ ${isNew ? '' : '— changing the slug of a live guide will break the old URL, be careful.'}</p>
      </div>
      <div class="adm-box"><h3>Content</h3>
        <div class="adm-rte">
          <div class="adm-rte-bar" role="toolbar" aria-label="Editor toolbar">
            <select id="adm-block" title="Paragraph style"><option value="p">Paragraph</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option><option value="h4">Heading 4</option></select>
            <span class="adm-rte-sep"></span>
            <button type="button" data-cmd="bold" title="Bold"><b>B</b></button>
            <button type="button" data-cmd="italic" title="Italic"><i>I</i></button>
            <button type="button" data-cmd="underline" title="Underline"><u>U</u></button>
            <button type="button" data-cmd="strikeThrough" title="Strikethrough"><s>S</s></button>
            <span class="adm-rte-sep"></span>
            <button type="button" data-cmd="insertUnorderedList" title="Bullet list">• List</button>
            <button type="button" data-cmd="insertOrderedList" title="Numbered list">1. List</button>
            <button type="button" data-cmd="justifyLeft" title="Align left">⬅</button>
            <button type="button" data-cmd="justifyCenter" title="Align center">↔</button>
            <button type="button" data-cmd="justifyRight" title="Align right">➡</button>
            <span class="adm-rte-sep"></span>
            <button type="button" id="adm-link-btn" title="Add link">🔗 Link</button>
            <button type="button" id="adm-img-btn" title="Insert image">🖼️ Image</button>
            <button type="button" id="adm-table-btn" title="Insert table">▦ Table</button>
            <button type="button" id="adm-quote-btn" title="Quote">❝ Quote</button>
            <button type="button" data-cmd="insertHorizontalRule" title="Divider">―</button>
            <span class="adm-rte-sep"></span>
            <button type="button" data-cmd="undo" title="Undo">↶</button>
            <button type="button" data-cmd="redo" title="Redo">↷</button>
            <button type="button" data-cmd="removeFormat" title="Clear formatting">✕ Format</button>
            <span class="adm-rte-tabs"><button type="button" id="adm-tab-visual" class="on">Visual</button><button type="button" id="adm-tab-html">HTML</button></span>
          </div>
          <div class="adm-visual" id="adm-visual" contenteditable="true" spellcheck="true" aria-label="Guide content visual editor"></div>
          <textarea name="content_html" id="adm-content" class="adm-html" rows="26" spellcheck="false" style="display:none">${v('content_html')}</textarea>
          <div class="adm-rte-foot"><span id="adm-word-count">0 words</span><span id="adm-autosave-status">Autosave on</span></div>
        </div>
        <p style="margin-top:14px"><button type="button" class="btn ghost adm-btn-small" id="adm-preview-btn">Show / Hide Preview</button></p>
        <iframe class="adm-preview" id="adm-preview" sandbox="" title="Guide preview" style="display:none"></iframe>
      </div>
      <div class="adm-box"><label class="fl">Excerpt (short summary)</label>
        <textarea name="excerpt" id="adm-excerpt" rows="3">${v('excerpt')}</textarea></div>
      <div class="adm-box"><h3>SEO</h3>
        <label class="fl">Meta Title <span class="adm-count" data-count-for="adm-meta-title" data-limit="60"></span></label>
        <input type="text" name="meta_title" id="adm-meta-title" value="${v('meta_title')}">
        <label class="fl">Meta Description <span class="adm-count" data-count-for="adm-meta-desc" data-limit="160"></span></label>
        <textarea name="meta_description" id="adm-meta-desc" rows="3">${v('meta_description')}</textarea>
        <label class="fl">Focus Keyword <span class="adm-count" data-count-for="adm-focus-kw" data-limit="60"></span></label>
        <input type="text" name="focus_keyword" id="adm-focus-kw" value="${v('focus_keyword')}">
        <div id="adm-seo-checks"></div>
        <label class="fl">FAQ Schema JSON (optional — must be valid JSON)</label>
        <textarea name="faq_json" rows="6" spellcheck="false" placeholder='{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[...]}'>${v('faq_json')}</textarea>
      </div>
      </div>
      <aside class="adm-edit-side">
      <div class="adm-box"><h3>Publish</h3>
        <label class="fl">Status</label>
        <select name="status" id="adm-status">
          <option value="publish" ${p.status === 'publish' || !p.status ? 'selected' : ''}>Publish — make live now</option>
          <option value="scheduled" ${p.status === 'scheduled' ? 'selected' : ''}>Schedule — publish automatically later</option>
          <option value="draft" ${p.status === 'draft' ? 'selected' : ''}>Draft — keep hidden for now</option>
        </select>
        <div id="adm-schedule-box" style="${p.status === 'scheduled' ? '' : 'display:none'}">
          <label class="fl">Publish date &amp; time (Pakistan time)</label>
          <input type="datetime-local" name="publish_at_pkt" value="${esc(utcSqlToPktInput(p.published_at))}">
          <p class="adm-muted">Is waqt par guide khud live ho jayegi. Content bohat chota (outline) ho to auto-publish ruk jayega.</p>
        </div>
        <p><button class="btn" style="width:100%">${isNew ? 'Publish / Save Guide' : 'Save Changes'}</button></p>
        <p><a class="btn ghost" style="width:100%;text-align:center" href="/admin/posts">Back to List</a></p>
      </div>
      <div class="adm-box"><h3>Featured Image</h3>
        <img id="adm-feat-preview" class="adm-feat-preview" src="${v('featured_image')}" alt="" style="${p.featured_image ? '' : 'display:none'}">
        <label class="fl">Image URL</label>
        <input type="text" name="featured_image" id="adm-featured" value="${v('featured_image')}" placeholder="https://... or /media-db/123">
        <p style="margin-top:10px"><button type="button" class="btn ghost adm-btn-small" id="adm-feat-pick">🖼️ Media Library se Choose</button>
        <button type="button" class="btn ghost adm-btn-small" id="adm-feat-clear">Remove</button></p>
        <p class="adm-muted"><a href="/admin/media" target="_blank" rel="noopener">Upload new image ↗</a></p>
      </div>
      <div class="adm-box"><h3>Categories</h3>
        <div class="adm-cats" style="grid-template-columns:1fr">${cats.length ? cats.map(cat =>
          `<label class="adm-check"><input type="checkbox" name="categories" value="${cat.id}" ${selectedCats.includes(cat.id) ? 'checked' : ''}> ${esc(cat.name)}</label>`).join('')
          : '<span class="adm-muted">No categories yet — <a href="/admin/categories">create a category</a> first.</span>'}</div>
        <label class="fl">Tags (separated by commas)</label>
        <input type="text" name="tags" id="adm-tags" value="${v('tags')}" placeholder="uk visa, bank statement, pakistan">
      </div>
      </aside></div>
      <div class="adm-publish-bar"><button class="btn">${isNew ? 'Publish / Save Guide' : 'Save Changes'}</button>
      <a class="btn ghost" href="/admin/posts">Back to List</a><span class="adm-muted" id="adm-bar-status"></span></div>
      </form>
      <div class="adm-picker" id="adm-picker" role="dialog" aria-modal="true" aria-label="Media library picker">
        <div class="adm-picker-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><h3 style="margin:0;color:#0B2A4A">Media Library</h3><button type="button" class="btn ghost adm-btn-small" id="adm-picker-close">Close ✕</button></div>
        <p class="adm-muted">Image par click karen — featured image ya content mein lag jayegi.</p>
        <div class="adm-picker-grid">${mediaItems.length ? mediaItems.map(it => { const u = it.is_db ? '/media-db/' + it.id : it.url; return `<button type="button" class="adm-pick" data-url="${esc(u)}" data-alt="${esc(it.alt || it.title || '')}"><img src="${esc(u)}" alt="" loading="lazy"><span>${esc(it.title || u)}</span></button>`; }).join('') : '<p class="adm-muted">Media library khaali hai. Pehle <a href="/admin/media">image upload</a> karen.</p>'}</div>
        </div></div>
      ${isNew ? '' : `<div class="adm-box" style="border-color:#f3c2c2"><h3>Delete this guide</h3>
        <p class="adm-muted">Guide aur us ke category links delete ho jayenge. Ye wapas nahi aayega.</p>
        ${deleteForm(`/admin/posts/${p.id}/delete`, 'Delete Guide')}</div>`}
      <script>
      (function(){
        var title=document.getElementById('adm-title'),slug=document.getElementById('adm-slug'),prev=document.getElementById('adm-slug-preview');
        var visual=document.getElementById('adm-visual'),htmlBox=document.getElementById('adm-content');
        var form=title.closest('form'),mode='visual',pickerMode='featured';
        function slugify(s){return s.toLowerCase().trim().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');}
        if(slug&&!slug.dataset.locked){slug.addEventListener('input',function(){slug.dataset.touched='1';prev.textContent=slug.value||'slug';});
          title.addEventListener('input',function(){if(!slug.dataset.touched){slug.value=slugify(title.value);prev.textContent=slug.value||'slug';}});}
        else if(slug){slug.addEventListener('input',function(){prev.textContent=slug.value||'slug';});}
        document.querySelectorAll('[data-count-for]').forEach(function(el){
          var input=document.getElementById(el.dataset.countFor),limit=+el.dataset.limit;
          function upd(){var n=input.value.length;el.textContent='('+n+' / '+limit+' characters)';el.classList.toggle('over',n>limit);}
          input.addEventListener('input',upd);upd();});
        document.getElementById('adm-status').addEventListener('change',function(){document.getElementById('adm-schedule-box').style.display=this.value==='scheduled'?'block':'none';});
        function syncFromVisual(){htmlBox.value=visual.innerHTML;}
        function syncFromHtml(){visual.innerHTML=htmlBox.value||'<p></p>';}
        function words(){var t=(visual.innerText||'').trim();var n=t?t.split(/\s+/).length:0;
          document.getElementById('adm-word-count').textContent=n+' words · '+Math.max(1,Math.round(n/200))+' min read';seoChecks();}
        function seoChecks(){var kw=document.getElementById('adm-focus-kw').value.trim().toLowerCase();var box=document.getElementById('adm-seo-checks');
          if(!kw){box.innerHTML='<p class="adm-seo-check">Focus keyword likhen, SEO checks yahan ayenge.</p>';return;}
          function has(s){return (s||'').toLowerCase().indexOf(kw)>-1;}
          var rows=[['Title mein keyword',has(title.value)],['Meta title mein keyword',has(document.getElementById('adm-meta-title').value)],
            ['Meta description mein keyword',has(document.getElementById('adm-meta-desc').value)],['Content mein keyword',has(visual.innerText)],
            ['Slug mein keyword',has(slug.value.replace(/-/g,' '))],['Featured image set',!!document.getElementById('adm-featured').value.trim()]];
          box.innerHTML=rows.map(function(r){return '<p class="adm-seo-check"><b class="'+(r[1]?'ok':'no')+'">'+(r[1]?'✅':'⚠️')+'</b> '+r[0]+'</p>';}).join('');}
        syncFromHtml();words();
        function setMode(m){if(m===mode)return;if(m==='html'){syncFromVisual();visual.style.display='none';htmlBox.style.display='block';}
          else{syncFromHtml();htmlBox.style.display='none';visual.style.display='block';}
          mode=m;document.getElementById('adm-tab-visual').classList.toggle('on',m==='visual');
          document.getElementById('adm-tab-html').classList.toggle('on',m==='html');words();}
        document.getElementById('adm-tab-visual').addEventListener('click',function(){setMode('visual');});
        document.getElementById('adm-tab-html').addEventListener('click',function(){setMode('html');});
        document.querySelectorAll('[data-cmd]').forEach(function(btn){btn.addEventListener('mousedown',function(e){e.preventDefault();});
          btn.addEventListener('click',function(){setMode('visual');visual.focus();document.execCommand(btn.dataset.cmd,false,null);syncFromVisual();words();queueSave();});});
        document.getElementById('adm-block').addEventListener('change',function(){setMode('visual');visual.focus();
          document.execCommand('formatBlock',false,this.value);syncFromVisual();words();queueSave();});
        function insertHtml(h){setMode('visual');visual.focus();document.execCommand('insertHTML',false,h);syncFromVisual();words();queueSave();}
        document.getElementById('adm-link-btn').addEventListener('click',function(){var u=prompt('Link URL likhen (https://...)');if(!u)return;
          setMode('visual');visual.focus();document.execCommand('createLink',false,u);syncFromVisual();queueSave();});
        document.getElementById('adm-table-btn').addEventListener('click',function(){
          insertHtml('<table><thead><tr><th>Item</th><th>Details</th></tr></thead><tbody><tr><td>—</td><td>—</td></tr><tr><td>—</td><td>—</td></tr></tbody></table><p></p>');});
        document.getElementById('adm-quote-btn').addEventListener('click',function(){setMode('visual');visual.focus();
          document.execCommand('formatBlock',false,'blockquote');syncFromVisual();queueSave();});
        var picker=document.getElementById('adm-picker');
        function openPicker(m){pickerMode=m;picker.classList.add('open');}
        function closePicker(){picker.classList.remove('open');}
        document.getElementById('adm-img-btn').addEventListener('click',function(){openPicker('content');});
        document.getElementById('adm-feat-pick').addEventListener('click',function(){openPicker('featured');});
        document.getElementById('adm-picker-close').addEventListener('click',closePicker);
        picker.addEventListener('click',function(e){if(e.target===picker)closePicker();});
        document.querySelectorAll('.adm-pick').forEach(function(btn){btn.addEventListener('click',function(){
          var u=btn.dataset.url,alt=(btn.dataset.alt||'').replace(/"/g,'&quot;');
          if(pickerMode==='featured'){var f=document.getElementById('adm-featured');f.value=u;featPreview();seoChecks();}
          else insertHtml('<p><img src="'+u+'" alt="'+alt+'"></p><p></p>');
          closePicker();queueSave();});});
        function featPreview(){var u=document.getElementById('adm-featured').value.trim();var img=document.getElementById('adm-feat-preview');
          img.src=u;img.style.display=u?'block':'none';}
        document.getElementById('adm-featured').addEventListener('input',function(){featPreview();seoChecks();});
        document.getElementById('adm-feat-clear').addEventListener('click',function(){document.getElementById('adm-featured').value='';featPreview();seoChecks();queueSave();});
        ['adm-focus-kw','adm-meta-title','adm-meta-desc'].forEach(function(id){document.getElementById(id).addEventListener('input',seoChecks);});
        visual.addEventListener('input',function(){syncFromVisual();words();queueSave();});
        htmlBox.addEventListener('input',function(){syncFromHtml();words();queueSave();});
        var btn=document.getElementById('adm-preview-btn'),frame=document.getElementById('adm-preview');
        btn.addEventListener('click',function(){
          if(frame.style.display==='none'){if(mode==='visual')syncFromVisual();
            frame.srcdoc='<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;line-height:1.65;padding:22px;color:#12212e}img{max-width:100%}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:8px 12px}blockquote{border-left:4px solid #059669;padding:10px 16px;background:#f0f8f3}<\/style></head><body><h1>'+title.value.replace(/</g,'&lt;')+'</h1>'+htmlBox.value+'</body></html>';
            frame.style.display='block';
          }else{frame.style.display='none';}});
        // Autosave draft browser mein
        var key='neio-admin-post-'+(location.pathname.indexOf('/new')>-1?'new':location.pathname);
        var saveTimer=null;
        function snapshot(){if(mode==='visual')syncFromVisual();var data={};
          form.querySelectorAll('input,textarea,select').forEach(function(el){if(!el.name||el.name==='_csrf')return;
            if(el.type==='checkbox'){data[el.name]=data[el.name]||[];if(el.checked)data[el.name].push(el.value);}
            else data[el.name]=el.value;});
          data._savedAt=new Date().toISOString();return data;}
        function queueSave(){clearTimeout(saveTimer);saveTimer=setTimeout(function(){try{localStorage.setItem(key,JSON.stringify(snapshot()));
          var t=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
          document.getElementById('adm-autosave-status').textContent='Autosaved '+t;
          document.getElementById('adm-bar-status').textContent='Draft autosaved '+t;}catch(e){}},700);}
        form.addEventListener('input',queueSave);form.addEventListener('change',queueSave);
        try{var saved=JSON.parse(localStorage.getItem(key)||'null');
          if(saved&&(saved.title||saved.content_html)&&saved.content_html!==htmlBox.value){
            document.getElementById('adm-autosave-box').style.display='block';
            document.getElementById('adm-autosave-restore').addEventListener('click',function(){
              form.querySelectorAll('input,textarea,select').forEach(function(el){if(!el.name||!(el.name in saved))return;
                if(el.type==='checkbox')el.checked=(saved[el.name]||[]).indexOf(el.value)>-1;else el.value=saved[el.name];});
              syncFromHtml();featPreview();words();prev.textContent=slug.value||'slug';
              document.getElementById('adm-status').dispatchEvent(new Event('change'));
              document.getElementById('adm-autosave-box').style.display='none';});
            document.getElementById('adm-autosave-discard').addEventListener('click',function(){
              localStorage.removeItem(key);document.getElementById('adm-autosave-box').style.display='none';});
          }}catch(e){}
        form.addEventListener('submit',function(){if(mode==='visual')syncFromVisual();try{localStorage.removeItem(key);}catch(e){}});
      })();
      <\/script>`, error ? 400 : 200);
  };

  const savePost = async (existing) => {
    const title = field(form, 'title');
    const slug = slugify(field(form, 'slug') || title);
    const rawStatus = field(form, 'status');
    const status = ['draft', 'scheduled'].includes(rawStatus) ? rawStatus : 'publish';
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
    // Schedule: PKT input -> UTC store. Future lazmi hai, warna saaf error.
    let publishedAt;
    if (status === 'scheduled') {
      publishedAt = pktInputToUtcSql(field(form, 'publish_at_pkt'))
        || (existing?.status === 'scheduled' ? existing.published_at : null);
      if (!publishedAt) return postEditor({ ...values, published_at: null }, selectedCats, 'Schedule ke liye publish date aur time (Pakistan time) select karen.');
      if (publishedAt <= nowSql()) return postEditor({ ...values, published_at: publishedAt }, selectedCats, 'Schedule time guzar chuka hai — future ki date/time select karen, ya Publish select karke abhi live karen.');
      values.published_at = publishedAt;
    } else if (status === 'publish') {
      // Scheduled se publish karen to purani future date ki jagah abhi ka waqt.
      publishedAt = (existing?.published_at && existing.published_at <= nowSql()) ? existing.published_at : nowSql();
    } else {
      publishedAt = existing?.published_at || null;
    }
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
    return redirect('/admin/posts?msg=' + encodeURIComponent(
      status === 'publish' ? 'Guide published.'
      : status === 'scheduled' ? `Guide scheduled — ${utcSqlToPktLabel(publishedAt)} par khud live ho jayegi.`
      : 'Draft saved.'));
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
          <option value="scheduled" ${status === 'scheduled' ? 'selected' : ''}>Scheduled</option>
          <option value="draft" ${status === 'draft' ? 'selected' : ''}>Draft</option></select></div>
        <button class="btn">Filter</button>
        <a class="btn ghost" href="/admin/posts/new">+ New Guide</a>
      </form>
      <div class="adm-tablewrap"><table class="adm-table"><tr><th>Title</th><th>Categories</th><th>Status</th><th>Date</th><th>Actions</th></tr>
      ${posts.map(p => `<tr><td><b>${esc(p.title)}</b><br><span class="adm-muted">/${esc(p.slug)}/</span></td>
        <td>${esc(p.cats)}</td>
        <td><span class="adm-badge ${p.status === 'publish' ? '' : p.status}">${esc(p.status)}</span></td>
        <td>${p.status === 'scheduled' ? esc(utcSqlToPktLabel(p.published_at)) : esc(String(p.published_at || p.updated_at || '').slice(0, 10))}</td>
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
  const pageEditor = async (p, error = '') => {
    const mediaItems = await safeAll(`SELECT id,title,alt,CASE WHEN url LIKE 'data:%' THEN '' ELSE url END AS url,CASE WHEN url LIKE 'data:%' THEN 1 ELSE 0 END AS is_db FROM media ORDER BY id DESC LIMIT 80`);
    const isNew = !p.id;
    const v = k => esc(p[k] ?? '');
    const status = p.status || 'publish';
    return shell(isNew ? 'New Page' : 'Page Edit', '/admin/pages', `
      <h2>${isNew ? 'Create New Page' : 'Edit Page'}</h2>
      <p class="adm-sub">${isNew ? 'Pages like About and Contact are created here.' : `/${esc(p.slug)}/ ${status === 'publish' ? `· <a href="/${esc(p.slug)}/" target="_blank" rel="noopener">View live page ↗</a>` : ''}`}</p>
      ${error ? `<div class="err">${esc(error)}</div>` : ''}
      <form method="post" action="${isNew ? '/admin/pages/new' : `/admin/pages/${p.id}/edit`}">${csrfField}
      <div class="adm-autosave" id="adm-autosave-box">💾 Browser mein autosaved draft mila hai. <button type="button" class="btn ghost adm-btn-small" id="adm-autosave-restore">Restore Draft</button> <button type="button" class="btn ghost adm-btn-small" id="adm-autosave-discard">Discard</button></div>
      <div class="adm-edit-grid"><div>
      <div class="adm-box">
        <label class="fl">Title *</label>
        <input type="text" name="title" id="adm-title" class="adm-title-input" value="${v('title')}" required maxlength="220" placeholder="Page title likhen">
        <label class="fl">Slug (URL) *</label>
        <input type="text" name="slug" id="adm-slug" value="${v('slug')}" required pattern="[a-z0-9-]+" ${isNew ? '' : 'data-locked="1"'}>
        <p class="adm-muted">URL: neio.pk/<span id="adm-slug-preview">${v('slug') || 'slug'}</span>/ ${isNew ? '' : '— changing the slug of a live page will break the old URL, be careful.'}</p>
      </div>
      <div class="adm-box"><h3>Content</h3>
        <div class="adm-rte">
          <div class="adm-rte-bar" role="toolbar" aria-label="Editor toolbar">
            <select id="adm-block" title="Paragraph style"><option value="p">Paragraph</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option><option value="h4">Heading 4</option></select>
            <span class="adm-rte-sep"></span>
            <button type="button" data-cmd="bold" title="Bold"><b>B</b></button>
            <button type="button" data-cmd="italic" title="Italic"><i>I</i></button>
            <button type="button" data-cmd="underline" title="Underline"><u>U</u></button>
            <button type="button" data-cmd="strikeThrough" title="Strikethrough"><s>S</s></button>
            <span class="adm-rte-sep"></span>
            <button type="button" data-cmd="insertUnorderedList" title="Bullet list">• List</button>
            <button type="button" data-cmd="insertOrderedList" title="Numbered list">1. List</button>
            <button type="button" data-cmd="justifyLeft" title="Align left">⬅</button>
            <button type="button" data-cmd="justifyCenter" title="Align center">↔</button>
            <button type="button" data-cmd="justifyRight" title="Align right">➡</button>
            <span class="adm-rte-sep"></span>
            <button type="button" id="adm-link-btn" title="Add link">🔗 Link</button>
            <button type="button" id="adm-img-btn" title="Insert image">🖼️ Image</button>
            <button type="button" id="adm-table-btn" title="Insert table">▦ Table</button>
            <button type="button" id="adm-quote-btn" title="Quote">❝ Quote</button>
            <button type="button" data-cmd="insertHorizontalRule" title="Divider">―</button>
            <span class="adm-rte-sep"></span>
            <button type="button" data-cmd="undo" title="Undo">↶</button>
            <button type="button" data-cmd="redo" title="Redo">↷</button>
            <button type="button" data-cmd="removeFormat" title="Clear formatting">✕ Format</button>
            <span class="adm-rte-tabs"><button type="button" id="adm-tab-visual" class="on">Visual</button><button type="button" id="adm-tab-html">HTML</button></span>
          </div>
          <div class="adm-visual" id="adm-visual" contenteditable="true" spellcheck="true" aria-label="Page content visual editor"></div>
          <textarea name="content_html" id="adm-content" class="adm-html" rows="26" spellcheck="false" style="display:none">${v('content_html')}</textarea>
          <div class="adm-rte-foot"><span id="adm-word-count">0 words</span><span id="adm-autosave-status">Autosave on</span></div>
        </div>
        <p style="margin-top:14px"><button type="button" class="btn ghost adm-btn-small" id="adm-preview-btn">Show / Hide Preview</button></p>
        <iframe class="adm-preview" id="adm-preview" sandbox="" title="Page preview" style="display:none"></iframe>
      </div>
      <div class="adm-box"><h3>SEO</h3>
        <label class="fl">Meta Title <span class="adm-count" data-count-for="adm-meta-title" data-limit="60"></span></label>
        <input type="text" name="meta_title" id="adm-meta-title" value="${v('meta_title')}">
        <label class="fl">Meta Description <span class="adm-count" data-count-for="adm-meta-desc" data-limit="160"></span></label>
        <textarea name="meta_description" id="adm-meta-desc" rows="3">${v('meta_description')}</textarea>
        <div id="adm-seo-checks"></div>
      </div>
      </div>
      <aside class="adm-edit-side">
      <div class="adm-box"><h3>Publish</h3>
        <label class="fl">Status</label>
        <select name="status" id="adm-status">
          <option value="publish" ${status !== 'draft' ? 'selected' : ''}>Publish — make live</option>
          <option value="draft" ${status === 'draft' ? 'selected' : ''}>Draft — keep hidden for now</option>
        </select>
        <p><button class="btn" style="width:100%">${isNew ? 'Publish / Save Page' : 'Save Changes'}</button></p>
        <p><a class="btn ghost" style="width:100%;text-align:center" href="/admin/pages">Back to List</a></p>
      </div>
      <div class="adm-box"><h3>Page Image</h3>
        <p class="adm-muted">Content mein image lagane ke liye Media Library se choose karen, ya nayi image upload karen.</p>
        <p><button type="button" class="btn ghost adm-btn-small" id="adm-img-pick">🖼️ Media Library se Choose</button></p>
        <p class="adm-muted"><a href="/admin/media" target="_blank" rel="noopener">Upload new image ↗</a></p>
      </div>
      </aside></div>
      <div class="adm-publish-bar"><button class="btn">${isNew ? 'Publish / Save Page' : 'Save Changes'}</button>
      <a class="btn ghost" href="/admin/pages">Back to List</a><span class="adm-muted" id="adm-bar-status"></span></div>
      </form>
      <div class="adm-picker" id="adm-picker" role="dialog" aria-modal="true" aria-label="Media library picker">
        <div class="adm-picker-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><h3 style="margin:0;color:#0B2A4A">Media Library</h3><button type="button" class="btn ghost adm-btn-small" id="adm-picker-close">Close ✕</button></div>
        <p class="adm-muted">Image par click karen — page content mein lag jayegi.</p>
        <div class="adm-picker-grid">${mediaItems.length ? mediaItems.map(it => { const u = it.is_db ? '/media-db/' + it.id : it.url; return `<button type="button" class="adm-pick" data-url="${esc(u)}" data-alt="${esc(it.alt || it.title || '')}"><img src="${esc(u)}" alt="" loading="lazy"><span>${esc(it.title || u)}</span></button>`; }).join('') : '<p class="adm-muted">Media library khaali hai. Pehle <a href="/admin/media">image upload</a> karen.</p>'}</div>
        </div></div>
      ${isNew ? '' : `<div class="adm-box" style="border-color:#f3c2c2"><h3>Delete this page</h3>
        <p class="adm-muted">Page delete ho jayega. Ye wapas nahi aayega.</p>
        ${deleteForm(`/admin/pages/${p.id}/delete`, 'Delete Page')}</div>`}
      <script>
      (function(){
        var title=document.getElementById('adm-title'),slug=document.getElementById('adm-slug'),prev=document.getElementById('adm-slug-preview');
        var visual=document.getElementById('adm-visual'),htmlBox=document.getElementById('adm-content');
        var form=title.closest('form'),mode='visual';
        function slugify(s){return s.toLowerCase().trim().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');}
        slug.addEventListener('input',function(){slug.dataset.touched='1';prev.textContent=slug.value||'slug';seoChecks();});
        if(!slug.dataset.locked)title.addEventListener('input',function(){if(!slug.dataset.touched){slug.value=slugify(title.value);prev.textContent=slug.value||'slug';}seoChecks();});
        else title.addEventListener('input',seoChecks);
        document.querySelectorAll('[data-count-for]').forEach(function(el){
          var input=document.getElementById(el.dataset.countFor),limit=+el.dataset.limit;
          function upd(){var n=input.value.length;el.textContent='('+n+' / '+limit+' characters)';el.classList.toggle('over',n>limit);}
          input.addEventListener('input',function(){upd();seoChecks();});upd();});
        function syncFromVisual(){htmlBox.value=visual.innerHTML;}
        function syncFromHtml(){visual.innerHTML=htmlBox.value||'<p></p>';}
        function words(){var t=(visual.innerText||'').trim();var n=t?t.split(/\s+/).length:0;
          document.getElementById('adm-word-count').textContent=n+' words · '+Math.max(1,Math.round(n/200))+' min read';seoChecks();}
        function seoChecks(){var box=document.getElementById('adm-seo-checks');if(!box)return;
          var mt=document.getElementById('adm-meta-title').value.trim(),md=document.getElementById('adm-meta-desc').value.trim();
          var t=(visual.innerText||'').trim(),n=t?t.split(/\s+/).length:0;
          var rows=[['Title likha hai',!!title.value.trim()],['Slug set hai',!!slug.value.trim()],
            ['Meta title 60 characters ke andar',!!mt&&mt.length<=60],['Meta description 160 characters ke andar',!!md&&md.length<=160],
            ['Content 100+ words',n>=100],['Content mein heading (H2/H3)',/<h[23][ >]/i.test(htmlBox.value)]];
          box.innerHTML=rows.map(function(r){return '<p class="adm-seo-check"><b class="'+(r[1]?'ok':'no')+'">'+(r[1]?'✅':'⚠️')+'</b> '+r[0]+'</p>';}).join('');}
        syncFromHtml();words();
        function setMode(m){if(m===mode)return;if(m==='html'){syncFromVisual();visual.style.display='none';htmlBox.style.display='block';}
          else{syncFromHtml();htmlBox.style.display='none';visual.style.display='block';}
          mode=m;document.getElementById('adm-tab-visual').classList.toggle('on',m==='visual');
          document.getElementById('adm-tab-html').classList.toggle('on',m==='html');words();}
        document.getElementById('adm-tab-visual').addEventListener('click',function(){setMode('visual');});
        document.getElementById('adm-tab-html').addEventListener('click',function(){setMode('html');});
        document.querySelectorAll('[data-cmd]').forEach(function(btn){btn.addEventListener('mousedown',function(e){e.preventDefault();});
          btn.addEventListener('click',function(){setMode('visual');visual.focus();document.execCommand(btn.dataset.cmd,false,null);syncFromVisual();words();queueSave();});});
        document.getElementById('adm-block').addEventListener('change',function(){setMode('visual');visual.focus();
          document.execCommand('formatBlock',false,this.value);syncFromVisual();words();queueSave();});
        function insertHtml(h){setMode('visual');visual.focus();document.execCommand('insertHTML',false,h);syncFromVisual();words();queueSave();}
        document.getElementById('adm-link-btn').addEventListener('click',function(){var u=prompt('Link URL likhen (https://...)');if(!u)return;
          setMode('visual');visual.focus();document.execCommand('createLink',false,u);syncFromVisual();queueSave();});
        document.getElementById('adm-table-btn').addEventListener('click',function(){
          insertHtml('<table><thead><tr><th>Item</th><th>Details</th></tr></thead><tbody><tr><td>—</td><td>—</td></tr><tr><td>—</td><td>—</td></tr></tbody></table><p></p>');});
        document.getElementById('adm-quote-btn').addEventListener('click',function(){setMode('visual');visual.focus();
          document.execCommand('formatBlock',false,'blockquote');syncFromVisual();queueSave();});
        var picker=document.getElementById('adm-picker');
        function openPicker(){picker.classList.add('open');}
        function closePicker(){picker.classList.remove('open');}
        document.getElementById('adm-img-btn').addEventListener('click',openPicker);
        document.getElementById('adm-img-pick').addEventListener('click',openPicker);
        document.getElementById('adm-picker-close').addEventListener('click',closePicker);
        picker.addEventListener('click',function(e){if(e.target===picker)closePicker();});
        document.querySelectorAll('.adm-pick').forEach(function(btn){btn.addEventListener('click',function(){
          var u=btn.dataset.url,alt=(btn.dataset.alt||'').replace(/"/g,'&quot;');
          insertHtml('<p><img src="'+u+'" alt="'+alt+'"></p><p></p>');closePicker();});});
        visual.addEventListener('input',function(){syncFromVisual();words();queueSave();});
        htmlBox.addEventListener('input',function(){syncFromHtml();words();queueSave();});
        var btn=document.getElementById('adm-preview-btn'),frame=document.getElementById('adm-preview');
        btn.addEventListener('click',function(){
          if(frame.style.display==='none'){if(mode==='visual')syncFromVisual();
            frame.srcdoc='<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;line-height:1.65;padding:22px;color:#12212e}img{max-width:100%}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:8px 12px}blockquote{border-left:4px solid #059669;padding:10px 16px;background:#f0f8f3}<\/style></head><body><h1>'+title.value.replace(/</g,'&lt;')+'</h1>'+htmlBox.value+'</body></html>';
            frame.style.display='block';
          }else{frame.style.display='none';}});
        var key='neio-admin-page-'+(location.pathname.indexOf('/new')>-1?'new':location.pathname);
        var saveTimer=null;
        function snapshot(){if(mode==='visual')syncFromVisual();var data={};
          form.querySelectorAll('input,textarea,select').forEach(function(el){if(!el.name||el.name==='_csrf')return;data[el.name]=el.value;});
          data._savedAt=new Date().toISOString();return data;}
        function queueSave(){clearTimeout(saveTimer);saveTimer=setTimeout(function(){try{localStorage.setItem(key,JSON.stringify(snapshot()));
          var t=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
          document.getElementById('adm-autosave-status').textContent='Autosaved '+t;
          document.getElementById('adm-bar-status').textContent='Draft autosaved '+t;}catch(e){}},700);}
        form.addEventListener('input',queueSave);form.addEventListener('change',queueSave);
        try{var saved=JSON.parse(localStorage.getItem(key)||'null');
          if(saved&&(saved.title||saved.content_html)&&saved.content_html!==htmlBox.value){
            document.getElementById('adm-autosave-box').style.display='block';
            document.getElementById('adm-autosave-restore').addEventListener('click',function(){
              form.querySelectorAll('input,textarea,select').forEach(function(el){if(el.name&&el.name in saved)el.value=saved[el.name];});
              syncFromHtml();words();prev.textContent=slug.value||'slug';
              document.getElementById('adm-autosave-box').style.display='none';});
            document.getElementById('adm-autosave-discard').addEventListener('click',function(){
              localStorage.removeItem(key);document.getElementById('adm-autosave-box').style.display='none';});
          }}catch(e){}
        form.addEventListener('submit',function(){if(mode==='visual')syncFromVisual();try{localStorage.removeItem(key);}catch(e){}});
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
    const items = await safeAll(`SELECT id,title,alt,created_at, CASE WHEN url LIKE 'data:%' THEN '' ELSE url END AS url, CASE WHEN url LIKE 'data:%' THEN 1 ELSE 0 END AS is_db FROM media WHERE (?='' OR title LIKE ? OR alt LIKE ? OR (url NOT LIKE 'data:%' AND url LIKE ?)) ORDER BY id DESC LIMIT 300`, [mq, mlike, mlike, mlike]);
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
        <div class="adm-box"><h3>Upload Image</h3>
          <form method="post" action="/admin/media/upload" enctype="multipart/form-data" id="adm-upload-form">${csrfField}
            <label class="fl">Image File *</label><input type="file" name="file" id="adm-upload-file" accept="image/png,image/jpeg,image/webp,image/gif" required>
            <input type="hidden" name="image_data" id="adm-upload-data">
            <input type="hidden" name="file_name" id="adm-upload-name">
            <p id="adm-upload-note" class="adm-muted">Image khud compress ho kar (max 1200px) database mein save hogi — R2 ki zaroorat nahi.</p>
            <p id="adm-upload-preview"></p>
            <label class="fl">Title</label><input type="text" name="title">
            <label class="fl">Alt Text (for SEO)</label><input type="text" name="alt">
            <p style="margin-top:16px"><button class="btn" id="adm-upload-btn">Upload</button></p>
          </form></div>
      </div>
      <div class="adm-media">
      ${items.map(it => { const durl = it.is_db ? '/media-db/' + it.id : it.url; return `<figure>
        <img src="${esc(durl)}" alt="${esc(it.alt || it.title || '')}" loading="lazy">
        <figcaption><b>${esc(it.title || 'Untitled')}</b>${esc(durl)}<br>
        <span class="adm-muted">${esc(String(it.created_at || '').slice(0, 10))}</span>
        <p style="margin:10px 0 0"><button type="button" class="btn ghost adm-btn-small adm-copy" data-url="${esc(durl)}">Copy URL</button>
        ${deleteForm(`/admin/media/${it.id}/delete`)}</p></figcaption></figure>`; }).join('')
        || '<p class="adm-muted">No media yet — add your first image above.</p>'}
      </div>
      <script>
      (function(){
        var file=document.getElementById('adm-upload-file'),data=document.getElementById('adm-upload-data'),
            name=document.getElementById('adm-upload-name'),note=document.getElementById('adm-upload-note'),
            prev=document.getElementById('adm-upload-preview'),form=document.getElementById('adm-upload-form');
        if(!file)return;
        file.addEventListener('change',function(){
          data.value='';prev.innerHTML='';
          var f=file.files&&file.files[0];if(!f)return;
          name.value=f.name||'image';
          if(f.size>15*1024*1024){note.textContent='File 15 MB se bari hai — choti image select karen.';file.value='';return;}
          var img=new Image(),url=URL.createObjectURL(f);
          img.onload=function(){
            URL.revokeObjectURL(url);
            var scale=Math.min(1,1200/Math.max(img.naturalWidth,img.naturalHeight));
            var c=document.createElement('canvas');
            c.width=Math.max(1,Math.round(img.naturalWidth*scale));
            c.height=Math.max(1,Math.round(img.naturalHeight*scale));
            c.getContext('2d').drawImage(img,0,0,c.width,c.height);
            var out=c.toDataURL('image/webp',0.82);
            if(out.indexOf('data:image/webp')!==0)out=c.toDataURL('image/jpeg',0.85);
            data.value=out;
            note.textContent='Ready: '+c.width+'x'+c.height+', lagbhag '+Math.round(out.length*3/4096)+' KB — Upload dabayen.';
            prev.innerHTML='<img alt="" style="max-width:260px;border-radius:12px">';
            prev.firstChild.src=out;
          };
          img.onerror=function(){URL.revokeObjectURL(url);note.textContent='Ye image parhi nahi gayi — JPG, PNG ya WebP select karen.';};
          img.src=url;
        });
        form.addEventListener('submit',function(){
          var btn=document.getElementById('adm-upload-btn');
          if(btn){btn.disabled=true;btn.textContent='Uploading…';}
        });
      })();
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
    // R2 off hai — image compress ho kar Supabase database (media.url data URL)
    // mein save hoti hai aur /media-db/<id> saaf URL se serve hoti hai.
    let dataUrl = String(form.get('image_data') || '').trim();
    const file = form.get('file');
    if (!dataUrl && file && typeof file !== 'string' && file.size) {
      // JS band ho to raw file server par base64 — sirf choti file.
      if (file.size > 2 * 1024 * 1024) return mediaPage('Image bohat bari hai — browser mein compress nahi hui. 2 MB se choti image ya dobara try karen.', 400);
      if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type || '')) return mediaPage('Upload a PNG, JPG, WebP or GIF image only (SVG is not allowed).', 400);
      const buf = new Uint8Array(await file.arrayBuffer());
      let bin = '';
      for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode(...buf.subarray(i, i + 8192));
      dataUrl = `data:${file.type};base64,${btoa(bin)}`;
    }
    const dm = dataUrl.match(/^data:image\/(jpeg|png|webp|gif);base64,([A-Za-z0-9+/]+={0,2})$/);
    if (!dm) return mediaPage('Choose an image file first (JPG, PNG, WebP or GIF).', 400);
    const approxBytes = Math.floor(dm[2].length * 3 / 4);
    if (approxBytes > 900 * 1024) return mediaPage('Compressed image ab bhi bohat bari hai (900 KB se zyada) — choti ya kam detail wali image try karen.', 400);
    // Magic bytes check — fake/script file reject.
    let head = '';
    try { head = atob(dm[2].slice(0, 24)); } catch { return mediaPage('Image data sahi nahi hai — dobara select karen.', 400); }
    const magicOk =
      (dm[1] === 'jpeg' && head.charCodeAt(0) === 0xff && head.charCodeAt(1) === 0xd8) ||
      (dm[1] === 'png' && head.startsWith('\x89PNG')) ||
      (dm[1] === 'gif' && head.startsWith('GIF8')) ||
      (dm[1] === 'webp' && head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP');
    if (!magicOk) return mediaPage('Ye file asal image nahi lagti — JPG, PNG, WebP ya GIF select karen.', 400);
    const rawName = String(form.get('file_name') || (file && file.name) || 'image');
    const safeName = rawName.toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'image';
    try {
      const r = await db.prepare('INSERT INTO media(url,title,alt,created_at) VALUES(?,?,?,?)')
        .bind(dataUrl, field(form, 'title') || safeName, field(form, 'alt'), nowSql()).run();
      const mediaId = r?.meta?.last_row_id;
      return redirect('/admin/media?msg=' + encodeURIComponent(
        mediaId ? `Image uploaded. URL: /media-db/${mediaId} — Copy URL se guide mein lagayen.` : 'Image uploaded.'));
    } catch (e) {
      return mediaPage('Upload save nahi hua: ' + String(e?.message || e).slice(0, 200), 500);
    }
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

  // ================= Email test =================
  if (path === '/admin/email-test' && isPost) {
    const r = await testEmail(env, user.email).catch(e => ({ ok: false, error: String(e?.message || e) }));
    if (r.ok) return redirect('/admin?msg=' + encodeURIComponent(`Test email sent to ${user.email}. Check inbox and spam folder.`));
    return redirect('/admin?err=' + encodeURIComponent(`Email test failed: ${r.error || ('Resend HTTP ' + r.status)}. Fix this and password reset emails will work.`));
  }

  // ================= Users =================
  const userCounts = async id => safeFirst(`SELECT
    (SELECT COUNT(*) FROM tool_data WHERE user_id=? AND tool='cv-maker') cv_saves,
    (SELECT COUNT(*) FROM tool_data WHERE user_id=?) tool_saves,
    (SELECT COUNT(*) FROM sessions WHERE user_id=? AND expires_at > datetime('now')) active_sessions`,
    [id, id, id], { cv_saves: 0, tool_saves: 0, active_sessions: 0 });
  const fmtDate = v => v ? String(v).slice(0, 16).replace('T', ' ') : '—';
  const initials = name => String(name || 'N').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'N';

  // ---- Saved CV quality check (owner admin, read-only) ----
  const CV_TEMPLATES = {
    modern: 'Modern Emerald', classic: 'Classic Navy', minimal: 'Minimal', pakistan: 'Pakistan Green',
    executive: 'Executive', creative: 'Creative Sidebar', twocol: 'Two Column', ats: 'ATS Plain',
    royal: 'Royal Blue', serif: 'Elegant Serif', bold: 'Bold Header', compact: 'Compact Pro',
    fresher: 'Fresh Graduate', gulf: 'Gulf Job', corporate: 'Corporate Grey', teal: 'Teal Wave',
    maroon: 'Maroon Classic', dark: 'Dark Mode CV', photo: 'Photo Focus', onepage: 'Simple One Page',
    gold: 'Premium Gold', tech: 'Tech Developer',
  };
  const parseCv = row => {
    let d = null, parseError = '';
    try { d = JSON.parse(row?.data_json || 'null'); } catch (e) { parseError = String(e?.message || e); }
    if (!d || typeof d !== 'object' || Array.isArray(d)) { d = {}; if (!parseError) parseError = 'Saved data is empty or not a CV object.'; }
    const p = (d.personal && typeof d.personal === 'object') ? d.personal : {};
    const list = k => Array.isArray(d[k]) ? d[k].filter(x => x && typeof x === 'object') : [];
    const design = (d.design && typeof d.design === 'object') ? d.design : {};
    const checks = [
      ['Name filled', !!String(p.name || '').trim()],
      ['Job title filled', !!String(p.title || '').trim()],
      ['Phone / WhatsApp filled', !!(String(p.phone || '').trim() || String(p.whatsapp || '').trim())],
      ['Email filled', !!String(p.email || '').trim()],
      ['City filled', !!String(p.city || '').trim()],
      ['Summary written', String(d.summary || '').trim().length >= 40],
      ['Experience added', list('experience').length > 0],
      ['Education added', list('education').length > 0],
      ['Skills added (3+)', list('skills').length >= 3],
      ['Photo added', !!String(d.photo || '').trim()],
    ];
    const score = Math.round(checks.filter(c => c[1]).length / checks.length * 100);
    return { d, p, list, design, checks, score, parseError,
      template: CV_TEMPLATES[design.template] || design.template || 'Modern Emerald (default)' };
  };
  const cvScoreBadge = score =>
    `<span class="adm-badge ${score >= 80 ? '' : score >= 50 ? 'draft' : 'off'}">${score}% complete</span>`;

  if (path === '/admin/users' && !isPost) {
    const q = (url.searchParams.get('q') || '').slice(0, 80);
    const like = '%' + q + '%';
    const uplan = url.searchParams.get('plan') || '';
    const urole = url.searchParams.get('role') || '';
    const users = await safeAll(`SELECT u.*,
      (SELECT COUNT(*) FROM tool_data td WHERE td.user_id=u.id AND td.tool='cv-maker') cv_saves,
      (SELECT COUNT(*) FROM tool_data td WHERE td.user_id=u.id) tool_saves
      FROM users u WHERE (?='' OR u.name LIKE ? OR u.email LIKE ?) AND (?='' OR u.plan=?) AND (?='' OR u.role=?) ORDER BY u.id DESC LIMIT 200`,
      [q, like, like, uplan, uplan, urole, urole]);
    const total = await safeFirst('SELECT COUNT(*) n FROM users', [], { n: 0 });
    const pro = await safeFirst("SELECT COUNT(*) n FROM users WHERE plan='pro'", [], { n: 0 });
    const admins = await safeFirst("SELECT COUNT(*) n FROM users WHERE role='admin'", [], { n: 0 });
    const new7 = await safeFirst("SELECT COUNT(*) n FROM users WHERE created_at > datetime('now','-7 days')", [], { n: 0 });
    return shell('Users', '/admin/users', `
      <h2>Users</h2><p class="adm-sub">Total ${esc(total.n)} · Pro ${esc(pro.n)} · Admins ${esc(admins.n)} · New this week ${esc(new7.n)} — click a name or View for full information and editing.</p>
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
      <div class="adm-tablewrap"><table class="adm-table"><tr><th>User</th><th>Joined</th><th>Last Login</th><th>Saved CVs</th><th>Tool Saves</th><th>Role / Plan</th><th>Actions</th></tr>
      ${users.map(u => {
        const role = u.role === 'admin' ? 'admin' : 'user';
        const plan = u.plan === 'pro' ? 'pro' : 'free';
        return `<tr><td>${u.photo_url ? `<img src="${esc(u.photo_url)}" alt="" style="width:34px;height:34px;border-radius:50%;vertical-align:middle;margin-right:8px">` : ''}
          <a href="/admin/users/${u.id}"><b>${esc(u.name)}</b></a>${u.id === user.id ? ' <span class="adm-badge">You</span>' : ''}${u.google_id ? ' <span class="adm-badge">Google</span>' : ''}<br><span class="adm-muted">${esc(u.email)}</span></td>
          <td>${esc(String(u.created_at || '').slice(0, 10))}</td>
          <td>${esc(u.last_login_at ? String(u.last_login_at).slice(0, 16).replace('T', ' ') : 'Never / not recorded')}</td>
          <td><b>${esc(u.cv_saves ?? 0)}</b></td><td>${esc(u.tool_saves ?? 0)}</td>
          <td><form class="adm-inline" method="post" action="/admin/users/${u.id}/save">${csrfField}
            <select name="role" style="width:auto;display:inline-block">
              <option value="user" ${role === 'user' ? 'selected' : ''}>User</option>
              <option value="admin" ${role === 'admin' ? 'selected' : ''}>Admin</option></select>
            <select name="plan" style="width:auto;display:inline-block">
              <option value="free" ${plan === 'free' ? 'selected' : ''}>Free</option>
              <option value="pro" ${plan === 'pro' ? 'selected' : ''}>Pro</option></select>
            ${plan === 'pro' ? '<span class="adm-badge pro">PRO</span>' : ''}
            <button class="btn adm-btn-small">Save</button></form></td>
          <td><a class="btn ghost adm-btn-small" href="/admin/users/${u.id}">View</a>
          ${u.id === user.id ? '' : deleteForm(`/admin/users/${u.id}/delete`)}</td></tr>`;
      }).join('') || '<tr><td colspan="7">No users found.</td></tr>'}
      </table></div>`);
  }

  // ---- User detail / edit ----
  m = path.match(/^\/admin\/users\/(\d+)$/);
  if (m && !isPost) {
    const u = await safeFirst('SELECT * FROM users WHERE id=?', [+m[1]]);
    if (!u) return shell('User Not Found', '/admin/users', '<h2>User not found</h2><p class="adm-sub"><a href="/admin/users">Back to users</a></p>', 404);
    const counts = await userCounts(u.id);
    const breakdown = await safeAll('SELECT tool,COUNT(*) n,MAX(updated_at) last_at FROM tool_data WHERE user_id=? GROUP BY tool ORDER BY n DESC', [u.id]);
    const recentItems = await safeAll('SELECT tool,name,updated_at FROM tool_data WHERE user_id=? ORDER BY updated_at DESC LIMIT 10', [u.id]);
    const savedCvs = await safeAll("SELECT id,name,data_json,updated_at FROM tool_data WHERE user_id=? AND tool='cv-maker' ORDER BY updated_at DESC LIMIT 20", [u.id]);
    const role = u.role === 'admin' ? 'admin' : 'user';
    const plan = u.plan === 'pro' ? 'pro' : 'free';
    return shell('User: ' + u.name, '/admin/users', `
      <p><a href="/admin/users">← All Users</a></p>
      <h2><span class="adm-ava">${u.photo_url ? `<img src="${esc(u.photo_url)}" alt="">` : esc(initials(u.name))}</span>
      ${esc(u.name)} ${u.id === user.id ? '<span class="adm-badge">You</span>' : ''}
      ${plan === 'pro' ? '<span class="adm-badge pro">PRO</span>' : '<span class="adm-badge">FREE</span>'}
      ${role === 'admin' ? '<span class="adm-badge draft">ADMIN</span>' : ''}</h2>
      <p class="adm-sub">${esc(u.email)}</p>
      <div class="adm-box"><h3>Full Information</h3><div class="adm-kv">
        <div class="kv"><span>User ID</span><b>#${esc(u.id)}</b></div>
        <div class="kv"><span>Signup Date</span><b>${esc(fmtDate(u.created_at))}</b></div>
        <div class="kv"><span>Last Login</span><b>${esc(u.last_login_at ? fmtDate(u.last_login_at) : 'Never / not recorded yet')}</b></div>
        <div class="kv"><span>Login Method</span><b>${u.google_id ? 'Google + Email' : 'Email + Password'}</b></div>
        <div class="kv"><span>Saved CVs</span><b>${esc(counts.cv_saves)}</b></div>
        <div class="kv"><span>Total Tool Saves</span><b>${esc(counts.tool_saves)}</b></div>
        <div class="kv"><span>Active Sessions</span><b>${esc(counts.active_sessions)}</b></div>
        <div class="kv"><span>Plan / Role</span><b>${esc(plan)} / ${esc(role)}</b></div>
      </div></div>
      <div class="adm-two">
        <div class="adm-box"><h3>Saves by Tool</h3>
          ${breakdown.length ? breakdown.map(r => `<p>• <b>${esc((toolsList.find(t => t.slug === r.tool) || {}).name || r.tool)}</b> — ${esc(r.n)} saved <span class="adm-muted">(last ${esc(fmtDate(r.last_at))})</span></p>`).join('') : '<p class="adm-muted">Nothing saved yet.</p>'}</div>
        <div class="adm-box"><h3>Recent Saved Items</h3>
          ${recentItems.length ? recentItems.map(r => `<p>• <b>${esc(r.name || 'Saved')}</b> <span class="adm-muted">${esc((toolsList.find(t => t.slug === r.tool) || {}).name || r.tool)} · ${esc(fmtDate(r.updated_at))}</span></p>`).join('') : '<p class="adm-muted">No saved items.</p>'}
          <p class="adm-muted">CV preview below is admin-only, for quality check.</p></div>
      </div>
      <div class="adm-box"><h3>🧾 Saved CVs (${esc(savedCvs.length)})</h3>
        ${savedCvs.length ? savedCvs.map(r => { const cv = parseCv(r); return `<p>• <b>${esc(r.name || 'Saved CV')}</b>
          <span class="adm-badge">${esc(cv.template)}</span> ${cvScoreBadge(cv.score)}
          ${cv.parseError ? '<span class="adm-badge off">Data problem</span>' : ''}
          <span class="adm-muted">updated ${esc(fmtDate(r.updated_at))}</span>
          <a class="btn ghost adm-btn-small" href="/admin/users/${u.id}/cvs/${r.id}">👁 View CV</a></p>`; }).join('')
          : '<p class="adm-muted">This user has not saved any CV yet.</p>'}
      </div>
      <form method="post" action="/admin/users/${u.id}/save">${csrfField}
      <div class="adm-box"><h3>Edit User</h3>
        <label class="fl">Name *</label><input type="text" name="name" value="${esc(u.name)}" required maxlength="60">
        <label class="fl">Email *</label><input type="email" name="email" value="${esc(u.email)}" required maxlength="254">
        <label class="fl">Photo URL</label><input type="url" name="photo_url" value="${esc(String(u.photo_url || '').startsWith('data:image/') ? '' : (u.photo_url || ''))}" maxlength="500" placeholder="${String(u.photo_url || '').startsWith('data:image/') ? 'Uploaded profile photo saved — leave empty to keep it' : 'https://...'}">
        <div class="adm-two">
          <div><label class="fl">Role</label><select name="role">
            <option value="user" ${role === 'user' ? 'selected' : ''}>User</option>
            <option value="admin" ${role === 'admin' ? 'selected' : ''}>Admin</option></select></div>
          <div><label class="fl">Plan</label><select name="plan">
            <option value="free" ${plan === 'free' ? 'selected' : ''}>Free</option>
            <option value="pro" ${plan === 'pro' ? 'selected' : ''}>Pro</option></select></div>
        </div>
        <p style="margin-top:16px"><button class="btn">Save Changes</button></p>
      </div></form>
      <div class="adm-box"><h3>Account Actions</h3>
        <div class="adm-quick" style="margin:0">
          <form class="adm-inline" method="post" action="/admin/users/${u.id}/send-reset">${csrfField}
            <button class="btn ghost adm-btn-small">✉️ Send Password Reset Email</button></form>
          <form class="adm-inline" method="post" action="/admin/users/${u.id}/logout-all" onsubmit="return confirm('Log this user out from all devices?')">${csrfField}
            <button class="btn ghost adm-btn-small">🚪 Logout All Devices</button></form>
        </div>
        <p class="adm-muted">Reset email goes to ${esc(u.email)} and the link stays valid for 1 hour.</p>
      </div>
      ${u.id === user.id ? '<div class="adm-box"><h3>Danger Zone</h3><p class="adm-muted">You cannot delete your own admin account.</p></div>'
        : `<div class="adm-box adm-danger"><h3>Danger Zone</h3>
          <p class="adm-muted">Deleting removes the account, sessions and all saved CVs/tools permanently.</p>
          ${deleteForm(`/admin/users/${u.id}/delete`, 'Delete This User')}</div>`}`);
  }
  m = path.match(/^\/admin\/users\/(\d+)\/send-reset$/);
  if (m && isPost) {
    const u = await safeFirst('SELECT id,email FROM users WHERE id=?', [+m[1]]);
    if (!u) return redirect('/admin/users?err=' + encodeURIComponent('User not found.'));
    await db.prepare('DELETE FROM password_resets WHERE user_id=?').bind(u.id).run().catch(() => {});
    const token = randHex(32);
    await db.prepare("INSERT INTO password_resets(token_hash,user_id,expires_at) VALUES(?,?,datetime('now','+1 hour'))")
      .bind(await sha256(token), u.id).run();
    const sent = await passwordResetEmail(env, u.email, token).catch(e => ({ ok: false, error: String(e?.message || e) }));
    if (sent.ok) return redirect(`/admin/users/${u.id}?msg=` + encodeURIComponent(`Password reset email sent to ${u.email}.`));
    return redirect(`/admin/users/${u.id}?err=` + encodeURIComponent(`Reset email could not be sent: ${sent.error || ('Resend HTTP ' + sent.status)}`));
  }
  m = path.match(/^\/admin\/users\/(\d+)\/logout-all$/);
  if (m && isPost) {
    await db.prepare('DELETE FROM sessions WHERE user_id=?').bind(+m[1]).run().catch(() => {});
    return redirect(`/admin/users/${+m[1]}?msg=` + encodeURIComponent('User logged out from all devices.'));
  }
  m = path.match(/^\/admin\/users\/(\d+)\/save$/);
  if (m && isPost) {
    const id = +m[1];
    const existing = await safeFirst('SELECT * FROM users WHERE id=?', [id]);
    if (!existing) return redirect('/admin/users?err=' + encodeURIComponent('User not found.'));
    let role = field(form, 'role') === 'admin' ? 'admin' : 'user';
    const plan = field(form, 'plan') === 'pro' ? 'pro' : 'free';
    if (id === user.id) role = 'admin'; // apna admin access galti se khatam na ho
    const name = field(form, 'name').slice(0, 60) || existing.name;
    const email = (field(form, 'email') || existing.email).toLowerCase().slice(0, 254);
    const photoInput = field(form, 'photo_url').slice(0, 500);
    // User ki uploaded (data URL) photo admin form mein nahi aati; khaali
    // field par wohi photo mehfooz rahe, admin https link likhe to badal jaye.
    const photo = photoInput || (String(existing.photo_url || '').startsWith('data:image/') ? existing.photo_url : '');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
      return redirect(`/admin/users/${id}?err=` + encodeURIComponent('Enter a valid email address.'));
    if (photo && !/^https:\/\/[^\s]+$/.test(photo) && !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo))
      return redirect(`/admin/users/${id}?err=` + encodeURIComponent('Photo URL must start with https://'));
    const clash = await safeFirst('SELECT id FROM users WHERE email=? AND id<>?', [email, id]);
    if (clash) return redirect(`/admin/users/${id}?err=` + encodeURIComponent('Another account already uses this email.'));
    try {
      await db.prepare('UPDATE users SET name=?,email=?,photo_url=?,role=?,plan=? WHERE id=?')
        .bind(name, email, photo, role, plan, id).run();
    } catch {
      // photo_url column migration na lagi ho to basic update
      await db.prepare('UPDATE users SET name=?,email=?,role=?,plan=? WHERE id=?')
        .bind(name, email, role, plan, id).run();
    }
    const back = form.get('name') ? `/admin/users/${id}` : '/admin/users';
    return redirect(back + '?msg=' + encodeURIComponent('User updated.'));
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

  // ---- All saved CVs (quality check list) ----
  if (path === '/admin/cvs' && !isPost) {
    const q = (url.searchParams.get('q') || '').slice(0, 80);
    const like = '%' + q + '%';
    const rows = await safeAll(`SELECT td.id,td.name,td.data_json,td.updated_at,td.user_id,
      u.name user_name,u.email user_email,u.plan
      FROM tool_data td JOIN users u ON u.id=td.user_id
      WHERE td.tool='cv-maker' AND (?='' OR td.name LIKE ? OR u.name LIKE ? OR u.email LIKE ?)
      ORDER BY td.updated_at DESC LIMIT 50`, [q, like, like, like]);
    const total = await safeFirst("SELECT COUNT(*) n FROM tool_data WHERE tool='cv-maker'", [], { n: 0 });
    return shell('Saved CVs', '/admin/cvs', `
      <h2>Saved CVs</h2><p class="adm-sub">Total ${esc(total.n)} saved CVs — open any CV to check quality: template, sections and missing details. Read-only, admin only.</p>
      <form class="adm-row" method="get" action="/admin/cvs">
        <div class="grow"><label class="fl">Search</label><input type="search" name="q" value="${esc(q)}" placeholder="CV name, user name or email..."></div>
        <button class="btn">Filter</button>
      </form>
      <div class="adm-tablewrap"><table class="adm-table"><tr><th>CV</th><th>User</th><th>Template</th><th>Quality</th><th>Updated</th><th>Action</th></tr>
      ${rows.map(r => { const cv = parseCv(r); return `<tr>
        <td><b>${esc(r.name || 'Saved CV')}</b>${cv.parseError ? ' <span class="adm-badge off">Data problem</span>' : ''}</td>
        <td><a href="/admin/users/${r.user_id}"><b>${esc(r.user_name)}</b></a>${r.plan === 'pro' ? ' <span class="adm-badge pro">PRO</span>' : ''}<br><span class="adm-muted">${esc(r.user_email)}</span></td>
        <td>${esc(cv.template)}</td>
        <td>${cvScoreBadge(cv.score)}</td>
        <td>${esc(fmtDate(r.updated_at))}</td>
        <td><a class="btn ghost adm-btn-small" href="/admin/users/${r.user_id}/cvs/${r.id}">👁 View CV</a></td></tr>`; }).join('')
        || '<tr><td colspan="6">No saved CVs found.</td></tr>'}
      </table></div>`);
  }

  // ---- One saved CV preview (read-only) ----
  m = path.match(/^\/admin\/users\/(\d+)\/cvs\/(\d+)$/);
  if (m && !isPost) {
    const uid = +m[1], cvId = +m[2];
    const u = await safeFirst('SELECT id,name,email,plan,role FROM users WHERE id=?', [uid]);
    const row = await safeFirst("SELECT id,name,data_json,updated_at FROM tool_data WHERE id=? AND user_id=? AND tool='cv-maker'", [cvId, uid]);
    if (!u || !row) return shell('CV Not Found', '/admin/cvs',
      '<h2>CV not found</h2><p class="adm-sub">This saved CV does not exist for this user.</p><p><a class="btn" href="/admin/cvs">← All Saved CVs</a></p>', 404);
    const cv = parseCv(row), d = cv.d, p = cv.p;
    const accent = /^#[0-9a-fA-F]{6}$/.test(cv.design.accent || '') ? cv.design.accent : '#059669';
    const photo = /^(data:image\/|https:\/\/)/.test(String(d.photo || '')) ? String(d.photo) : '';
    const hidden = (d.sectionHidden && typeof d.sectionHidden === 'object') ? d.sectionHidden : {};
    const contact = [p.phone && '📱 ' + p.phone, p.whatsapp && '💬 ' + p.whatsapp,
      p.email && '✉️ ' + p.email, p.city && '📍 ' + p.city, p.linkedin].filter(Boolean);
    const entry = e => `<div class="adm-cv-entry"><b>${esc(e.role || '—')}</b>${e.org ? ' — ' + esc(e.org) : ''}
      ${e.city || e.dates ? `<div class="m">${esc([e.city, e.dates].filter(Boolean).join(' · '))}</div>` : ''}
      ${String(e.bullets || '').trim() ? `<ul>${String(e.bullets).split('\n').filter(x => x.trim()).map(x => `<li>${esc(x.trim())}</li>`).join('')}</ul>` : ''}</div>`;
    const chips = items => `<div class="adm-cv-chips">${items.map(e =>
      `<span>${esc(e.role)}${e.org ? ' · ' + esc(e.org) : ''}</span>`).join('')}</div>`;
    const sectionBody = {
      summary: () => String(d.summary || '').trim() ? `<p>${esc(d.summary)}</p>` : '',
      experience: () => cv.list('experience').map(entry).join(''),
      education: () => cv.list('education').map(entry).join(''),
      skills: () => cv.list('skills').length ? chips(cv.list('skills')) : '',
      projects: () => cv.list('projects').map(entry).join(''),
      languages: () => cv.list('languages').length ? chips(cv.list('languages')) : '',
      certifications: () => cv.list('certifications').map(entry).join(''),
      achievements: () => String(d.achievements || '').trim() ? `<p>${esc(d.achievements)}</p>` : '',
      interests: () => String(d.interests || '').trim() ? `<p>${esc(d.interests)}</p>` : '',
      custom: () => String(d.customBody || '').trim() ? `<p>${esc(d.customBody)}</p>` : '',
      references: () => d.refToggle && String(d.references || '').trim() ? `<p>${esc(d.references)}</p>` : '',
    };
    const sectionLabels = {
      summary: 'Professional Summary', experience: 'Work Experience', education: 'Education',
      skills: 'Skills', projects: 'Projects', languages: 'Languages',
      certifications: 'Certifications', achievements: 'Achievements & Awards',
      interests: 'Interests', custom: d.customTitle || 'Custom Section', references: 'References',
    };
    const order = Array.isArray(d.sectionOrder) && d.sectionOrder.length
      ? [...new Set([...d.sectionOrder.filter(k => sectionBody[k]), ...Object.keys(sectionBody)])]
      : Object.keys(sectionBody);
    const sectionsHtml = order.map(k => {
      const body = sectionBody[k]();
      if (!body) return '';
      const isHidden = !!hidden[k];
      return `<section class="adm-cv-sec${isHidden ? ' adm-cv-hidden' : ''}">
        <h4>${esc(sectionLabels[k])}${isHidden ? ' <span class="adm-badge draft">Hidden in user CV</span>' : ''}</h4>${body}</section>`;
    }).join('');
    const rawSafe = { ...d, photo: d.photo ? `[photo data, ${String(d.photo).length} characters]` : '' };
    return shell('CV Preview: ' + (row.name || 'Saved CV'), '/admin/cvs', `
      <p class="adm-noprint"><a href="/admin/users/${u.id}">← ${esc(u.name)}</a> · <a href="/admin/cvs">All Saved CVs</a></p>
      <h2>🧾 ${esc(row.name || 'Saved CV')}</h2>
      <p class="adm-sub">Saved by <a href="/admin/users/${u.id}"><b>${esc(u.name)}</b></a> (${esc(u.email)}) ·
        Template <b>${esc(cv.template)}</b> · Updated ${esc(fmtDate(row.updated_at))} · Read-only quality check</p>
      ${cv.parseError ? `<div class="err">⚠️ Saved CV data problem: ${esc(cv.parseError)} — user ki CV sahi save nahi hui, neeche jo data mila wohi show ho raha hai.</div>` : ''}
      <div class="adm-two adm-noprint">
        <div class="adm-box"><h3>Quality Check — ${cv.score}% complete</h3>
          <div class="adm-score"><i style="width:${cv.score}%"></i></div>
          <ul class="adm-check-list">${cv.checks.map(([label, ok]) =>
            `<li>${ok ? '<span class="adm-ok-dot">✅</span>' : '<span class="adm-bad-dot">❌</span>'} ${esc(label)}</li>`).join('')}</ul>
          ${Object.keys(hidden).filter(k => hidden[k]).length
            ? `<p class="adm-muted">Hidden sections: ${esc(Object.keys(hidden).filter(k => hidden[k]).map(k => sectionLabels[k] || k).join(', '))}</p>` : ''}
        </div>
        <div class="adm-box"><h3>Design / Details</h3><div class="adm-kv">
          <div class="kv"><span>Template</span><b>${esc(cv.template)}</b></div>
          <div class="kv"><span>Accent Colour</span><b><span class="adm-swatch" style="background:${esc(accent)}"></span>${esc(accent)}</b></div>
          <div class="kv"><span>Page Size</span><b>${esc(String(cv.design.pageSize || 'a4').toUpperCase())}</b></div>
          <div class="kv"><span>Photo</span><b>${photo ? 'Yes' : 'No'}</b></div>
          <div class="kv"><span>Experience Entries</span><b>${esc(cv.list('experience').length)}</b></div>
          <div class="kv"><span>Skills</span><b>${esc(cv.list('skills').length)}</b></div>
        </div>
        <p style="margin-top:14px"><button class="btn ghost adm-btn-small" onclick="window.print()">🖨 Print / PDF</button></p>
        </div>
      </div>
      <div class="adm-cv-sheet">
        <div class="adm-cv-head" style="border-bottom-color:${esc(accent)}">
          ${photo ? `<img src="${esc(photo)}" alt="">` : ''}
          <div><h3>${esc(p.name || '— Name missing —')}</h3>
          ${p.title ? `<div class="t" style="color:${esc(accent)}">${esc(p.title)}</div>` : ''}
          ${contact.length ? `<div class="c">${contact.map(esc).join(' &nbsp;·&nbsp; ')}</div>` : '<div class="c">No contact details filled</div>'}
          </div>
        </div>
        ${sectionsHtml || '<p class="adm-muted">CV mein koi section bhara hua nahi hai — bilkul khaali CV save hui hai.</p>'}
      </div>
      <div class="adm-box adm-noprint"><h3>Raw Saved Data</h3>
        <details><summary style="cursor:pointer;font-weight:800;color:#0B2A4A">Show raw JSON (photo data hidden)</summary>
        <pre style="white-space:pre-wrap;word-break:break-word;font-size:12.5px;background:#fbfdfc;border:1px solid #dce8df;border-radius:12px;padding:14px;max-height:420px;overflow:auto">${esc(JSON.stringify(rawSafe, null, 2))}</pre></details>
      </div>`);
  }

  // ================= Analytics (apna system, 21 Dec 2026) =================
  if (path === '/admin/analytics/ga' && isPost) {
    const ga = field(form, 'ga_id').toUpperCase();
    if (ga && !/^G-[A-Z0-9]{4,20}$/.test(ga))
      return redirect('/admin/analytics?err=' + encodeURIComponent('GA4 Measurement ID G- se shuru hota hai, masalan G-XXXXXXXXXX. Dobara check karke dalen.'));
    await saveSettings({ ga_id: ga });
    return redirect('/admin/analytics?msg=' + encodeURIComponent(ga
      ? 'Google Analytics (GA4) attach ho gaya: ' + ga + '. Data GA4 dashboard mein kuch ghanton mein nazar aana shuru hoga.'
      : 'Google Analytics ID hata diya gaya hai.'));
  }
  if (path === '/admin/analytics' && !isPost) {
    await ensureAnalytics(db).catch(() => {});
    const days = [7, 30, 90].includes(parseInt(url.searchParams.get('days'), 10))
      ? parseInt(url.searchParams.get('days'), 10) : 30;
    const today = pktDayStartSql(0), yesterday = pktDayStartSql(-1);
    const d7 = pktDayStartSql(-6), d30 = pktDayStartSql(-29), rangeStart = pktDayStartSql(-(days - 1));
    const liveSince = new Date(Date.now() - 30 * 60000).toISOString().slice(0, 19).replace('T', ' ');
    const sum = await safeFirst(`SELECT
      COUNT(DISTINCT CASE WHEN is_bot=0 AND created_at>=? THEN visitor_hash END) v_today,
      COALESCE(SUM(CASE WHEN is_bot=0 AND created_at>=? THEN 1 ELSE 0 END),0) p_today,
      COUNT(DISTINCT CASE WHEN is_bot=0 AND created_at>=? AND created_at<? THEN visitor_hash END) v_yesterday,
      COALESCE(SUM(CASE WHEN is_bot=0 AND created_at>=? AND created_at<? THEN 1 ELSE 0 END),0) p_yesterday,
      COUNT(DISTINCT CASE WHEN is_bot=0 AND created_at>=? THEN visitor_hash END) v_7,
      COALESCE(SUM(CASE WHEN is_bot=0 AND created_at>=? THEN 1 ELSE 0 END),0) p_7,
      COUNT(DISTINCT CASE WHEN is_bot=0 AND created_at>=? THEN visitor_hash END) v_30,
      COALESCE(SUM(CASE WHEN is_bot=0 AND created_at>=? THEN 1 ELSE 0 END),0) p_30,
      COALESCE(SUM(CASE WHEN is_bot=1 AND created_at>=? THEN 1 ELSE 0 END),0) bots_today,
      COALESCE(SUM(CASE WHEN is_bot=1 AND created_at>=? THEN 1 ELSE 0 END),0) bots_30,
      COUNT(DISTINCT CASE WHEN is_bot=0 AND created_at>=? THEN visitor_hash END) live_visitors,
      COALESCE(SUM(CASE WHEN is_bot=0 AND created_at>=? THEN 1 ELSE 0 END),0) live_views
      FROM pageviews WHERE created_at>=?`,
      [today, today, yesterday, today, yesterday, today, d7, d7, d30, d30, today, d30, liveSince, liveSince, d30],
      { v_today: 0, p_today: 0, v_yesterday: 0, p_yesterday: 0, v_7: 0, p_7: 0, v_30: 0, p_30: 0, bots_today: 0, bots_30: 0, live_visitors: 0, live_views: 0 });
    // Rozana chart (pichle 14 din, PKT) — ek query, portable SQL.
    const dayCases = [], dayBinds = [];
    for (let i = 13; i >= 0; i--) {
      dayCases.push(`COUNT(DISTINCT CASE WHEN is_bot=0 AND created_at>=? AND created_at<? THEN visitor_hash END) v${i},
        COALESCE(SUM(CASE WHEN is_bot=0 AND created_at>=? AND created_at<? THEN 1 ELSE 0 END),0) p${i}`);
      dayBinds.push(pktDayStartSql(-i), pktDayStartSql(-i + 1), pktDayStartSql(-i), pktDayStartSql(-i + 1));
    }
    const daily = await safeFirst(
      `SELECT ${dayCases.join(',')} FROM pageviews WHERE created_at>=?`,
      [...dayBinds, pktDayStartSql(-13)], {});
    const breakdown = (cols, extra = '', limit = 15) => safeAll(
      `SELECT ${cols}, COUNT(*) views, COUNT(DISTINCT visitor_hash) visitors FROM pageviews
       WHERE is_bot=0 AND created_at>=? ${extra} GROUP BY ${cols} ORDER BY views DESC LIMIT ${limit}`,
      [rangeStart]);
    const [topPages, sources, countries, cities, devices, browsers, bots, recent, settings] = await Promise.all([
      breakdown('path'), breakdown('source'),
      breakdown('country', "AND country<>''"), breakdown('city,country', "AND city<>''"),
      breakdown('device'), breakdown('browser'),
      safeAll(`SELECT bot_name, COUNT(*) views FROM pageviews WHERE is_bot=1 AND created_at>=?
               GROUP BY bot_name ORDER BY views DESC LIMIT 15`, [rangeStart]),
      safeAll(`SELECT path,source,country,city,device,browser,os,is_bot,bot_name,visitor_hash,created_at
               FROM pageviews ORDER BY created_at DESC, id DESC LIMIT 30`),
      readSettings(),
    ]);
    const COUNTRY = { PK: 'Pakistan', IN: 'India', AE: 'UAE', SA: 'Saudi Arabia', QA: 'Qatar', GB: 'UK', US: 'USA', CA: 'Canada', AU: 'Australia', DE: 'Germany', IT: 'Italy', KW: 'Kuwait', OM: 'Oman', BH: 'Bahrain', MY: 'Malaysia', TH: 'Thailand', TR: 'Turkey', JP: 'Japan', BD: 'Bangladesh', NP: 'Nepal', LK: 'Sri Lanka' };
    const num = n => Number(n || 0).toLocaleString('en-US');
    const bars = (rows, labelFn) => {
      if (!rows.length) return '<p class="adm-muted">Abhi data nahi hai.</p>';
      const max = Math.max(...rows.map(r => Number(r.views) || 0), 1);
      return rows.map(r => `<div class="adm-bar-row"><span>${labelFn(r)}</span>
        <span class="adm-bar"><i style="width:${Math.max(2, Math.round(Number(r.views) / max * 100))}%"></i></span>
        <b>${num(r.views)}</b></div>`).join('');
    };
    const pktTime = v => {
      const d = new Date(String(v).replace(' ', 'T') + (/Z|[+-]\d\d:?\d\d$/.test(String(v)) ? '' : 'Z'));
      if (isNaN(d)) return esc(v);
      const p = new Date(d.getTime() + 5 * 3600000);
      return p.toISOString().slice(0, 10) + ' ' + p.toISOString().slice(11, 16) + ' PKT';
    };
    const dayRows = [];
    for (let i = 13; i >= 0; i--) dayRows.push({ label: pktLabel(-i).slice(5), views: daily['p' + i] || 0, visitors: daily['v' + i] || 0 });
    const maxDay = Math.max(...dayRows.map(r => Number(r.views) || 0), 1);
    const gaId = settings.ga_id || '';
    const gaOk = /^G-[A-Z0-9]{4,20}$/i.test(gaId);
    const card = (v, p, label) => `<div class="adm-stat"><b>${num(v)}</b><span>${label} visitors<br>${num(p)} pageviews</span></div>`;
    return shell('Analytics', '/admin/analytics', `
      <h2>📈 Analytics — Neio.pk Traffic</h2>
      <p class="adm-sub">Apna analytics system: har visitor, article, source, city aur device yahan record hota hai (Pakistan time).
      Admin ki apni visits count nahi hotin. Data is system ke live hone ke baad se jama ho raha hai.</p>
      <div class="adm-stats">
        ${card(sum.v_today, sum.p_today, 'Aaj (Today)')}
        ${card(sum.v_yesterday, sum.p_yesterday, 'Kal (Yesterday)')}
        ${card(sum.v_7, sum.p_7, 'Pichle 7 Din')}
        ${card(sum.v_30, sum.p_30, 'Pichle 30 Din')}
        <div class="adm-stat"><b>${num(sum.live_visitors)}</b><span>Live (pichle 30 min)<br>${num(sum.live_views)} pageviews</span></div>
        <div class="adm-stat"><b>${num(sum.bots_today)}</b><span>Bots aaj<br>${num(sum.bots_30)} pichle 30 din</span></div>
      </div>
      <div class="adm-box"><h3>Rozana Traffic (pichle 14 din)</h3>
        ${dayRows.map(r => `<div class="adm-bar-row"><span>${esc(r.label)}</span>
          <span class="adm-bar"><i style="width:${Math.max(1, Math.round(Number(r.views) / maxDay * 100))}%"></i></span>
          <b>${num(r.views)}</b></div>
          <p class="adm-muted" style="margin:-4px 0 4px">${num(r.visitors)} visitors · ${num(r.views)} pageviews</p>`).join('')}
      </div>
      <p class="adm-quick">${[7, 30, 90].map(d => `<a class="btn ${d === days ? '' : 'ghost'} adm-btn-small" href="/admin/analytics?days=${d}">Pichle ${d} din</a>`).join('')}</p>
      <div class="adm-two">
        <div class="adm-box"><h3>🏆 Top Articles / Pages (${days} din)</h3>
          ${bars(topPages, r => `<a href="${esc(r.path)}" target="_blank" rel="noopener">${esc(r.path)}</a> <span class="adm-muted">(${num(r.visitors)} visitors)</span>`)}</div>
        <div class="adm-box"><h3>🔗 Traffic Source (${days} din)</h3>
          ${bars(sources, r => `${esc(r.source || 'Direct')} <span class="adm-muted">(${num(r.visitors)} visitors)</span>`)}
          <p class="adm-muted">Google se aane walon ke exact search words Google nahi deta — wo Search Console mein milte hain.</p></div>
        <div class="adm-box"><h3>🌍 Countries (${days} din)</h3>
          ${bars(countries, r => esc(COUNTRY[r.country] || r.country))}</div>
        <div class="adm-box"><h3>🏙️ Cities (${days} din)</h3>
          ${bars(cities, r => `${esc(r.city)} <span class="adm-muted">(${esc(COUNTRY[r.country] || r.country || '')})</span>`)}
          <p class="adm-muted">Location IP address se approximate city level hai. Exact GPS location kisi website ko
          visitor ki permission ke baghair nahi milti, is liye exact GPS yahan mumkin nahi — city hi sab se exact hai jo mil sakta hai.</p></div>
        <div class="adm-box"><h3>📱 Devices (${days} din)</h3>${bars(devices, r => esc(r.device || 'Unknown'))}</div>
        <div class="adm-box"><h3>🌐 Browsers (${days} din)</h3>${bars(browsers, r => esc(r.browser || 'Unknown'))}</div>
      </div>
      <div class="adm-box"><h3>🤖 Bots (${days} din) — ye asli visitors mein count nahi hote</h3>
        ${bots.length ? bars(bots, r => esc(r.bot_name || 'Other Bot')) : '<p class="adm-muted">Is period mein koi bot visit record nahi hui.</p>'}</div>
      <div class="adm-box"><h3>🔴 Live Recent Visits (akhri 30)</h3>
        <div class="adm-tablewrap" style="margin:0"><table class="adm-table">
        <tr><th>Time (PKT)</th><th>Page</th><th>Source</th><th>Location</th><th>Device</th><th>Visitor</th></tr>
        ${recent.map(r => `<tr><td>${esc(pktTime(r.created_at))}</td>
          <td><a href="${esc(r.path)}" target="_blank" rel="noopener">${esc(r.path)}</a>
          ${Number(r.is_bot) ? `<span class="adm-badge off">🤖 ${esc(r.bot_name || 'Bot')}</span>` : ''}</td>
          <td>${esc(r.source || 'Direct')}</td>
          <td>${esc([r.city, COUNTRY[r.country] || r.country].filter(Boolean).join(', ') || 'Unknown')}</td>
          <td>${esc(r.device || '')} · ${esc(r.browser || '')} · ${esc(r.os || '')}</td>
          <td><code title="Privacy: raw IP store nahi hota, sirf hash">${esc(String(r.visitor_hash || '').slice(0, 8))}</code></td></tr>`).join('')
          || '<tr><td colspan="6">Abhi koi visit record nahi hui. Website par pehli visit aate hi yahan nazar ayegi.</td></tr>'}
        </table></div>
        <p class="adm-muted" style="margin-top:12px">Privacy: visitor ka asal IP address store nahi hota — sirf ek hash code
        banta hai taake unique visitors ginay ja saken. Refresh karne par nayi visits nazar ayengi.</p></div>
      <div class="adm-box"><h3>Google Analytics (GA4) ${gaOk ? '✅ Attach hai' : '— abhi attach nahi'}</h3>
        <p class="adm-muted">${gaOk
          ? 'Measurement ID <b>' + esc(gaId) + '</b> website par laga hua hai. Reports Google Analytics dashboard mein milengi.'
          : 'GA4 property bana kar Measurement ID (G-XXXXXXXXXX) yahan dalen, website par khud attach ho jayega. Apna analytics upar wala phir bhi chalta rahega.'}</p>
        <form method="post" action="/admin/analytics/ga">${csrfField}
        <div class="adm-row" style="margin:0">
          <div class="grow"><label class="fl">GA4 Measurement ID</label>
          <input type="text" name="ga_id" value="${esc(gaId)}" placeholder="G-XXXXXXXXXX"></div>
          <button class="btn">${gaOk ? 'Update ID' : 'Attach GA4'}</button>
        </div></form></div>`);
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
      <div class="adm-box"><h3>Google Analytics (GA4)</h3>
        <label class="fl">GA4 Measurement ID</label>
        <input type="text" name="ga_id" value="${v('ga_id')}" placeholder="G-XXXXXXXXXX">
        <p class="adm-muted">ID dalte hi GA4 website par attach ho jayega. Apni traffic reports
        <a href="/admin/analytics">Analytics page</a> par bhi milti hain, GA4 ke baghair bhi.</p>
      </div>
      <div class="adm-box"><h3>Announcement Bar</h3>
        <label class="adm-check"><input type="checkbox" name="announcement_on" value="1" ${s.announcement_on === '1' ? 'checked' : ''}> Show announcement on the site</label>
        <label class="fl">Announcement Text</label>
        <input type="text" name="announcement_text" value="${v('announcement_text')}" placeholder="e.g. New UK visa guide is live">
      </div>
      <p><button class="btn">Save Settings</button></p></form>`);
  }
  if (path === '/admin/settings' && isPost) {
    const gaId = field(form, 'ga_id').toUpperCase();
    if (gaId && !/^G-[A-Z0-9]{4,20}$/.test(gaId))
      return redirect('/admin/settings?err=' + encodeURIComponent('GA4 Measurement ID G- se shuru hota hai, masalan G-XXXXXXXXXX. Settings save nahi huin, ID theek karke dobara save karen.'));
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
      ga_id: gaId,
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
    const gaId = field(form, 'ga_id').toUpperCase();
    if (gaId && !/^G-[A-Z0-9]{4,20}$/.test(gaId))
      return redirect('/admin/seo?err=' + encodeURIComponent('GA4 Measurement ID G- se shuru hota hai, masalan G-XXXXXXXXXX.'));
    await saveSettings({
      default_meta_title: field(form, 'default_meta_title'),
      default_meta_description: field(form, 'default_meta_description'),
      indexing_on: form.get('indexing_on') ? '1' : '0',
      ga_id: gaId,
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
