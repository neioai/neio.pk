// Publish + scheduling helpers (19 Dec 2026).
// - Turkey guide: ek click admin se, ya deploy ke baad auto (AUTO_PUBLISH_TURKEY=1).
// - Scheduled posts: status='scheduled' + published_at future (UTC store).
//   Waqt aane par promoteScheduled() status='publish' kar deta hai — koi cron
//   nahi chahiye, har request par throttled check chalta hai (src/index.js).
//   Safety: content 1500 chars se chota ho to auto-publish NAHI hota, taake
//   7-day plan ke outline drafts ghalti se live na ho jayen.
// - 7-day plan drafts: plan file ke topics, outline + keywords ke sath
//   scheduled drafts — admin content complete karke publish kare.
export const TURKEY_SLUG = 'turkey-visit-visa-guide-for-pakistanis';
export const TURKEY_SQL_URL = 'https://raw.githubusercontent.com/neioai/neio.pk/main/supabase/turkey-guide.sql';

// SQL splitter: single-quote aware (seed import wala hi pattern).
export function splitSql(sql) {
  const out = []; let cur = '', inQ = false;
  for (let i = 0; i < sql.length; i++) {
    const c = sql[i];
    if (inQ) {
      cur += c;
      if (c === "'") { if (sql[i + 1] === "'") { cur += sql[++i]; } else inQ = false; }
    } else if (c === "'") { inQ = true; cur += c; }
    else if (c === '-' && sql[i + 1] === '-') { while (i < sql.length && sql[i] !== '\n') i++; }
    else if (c === ';') { const t = cur.trim(); if (t) out.push(t); cur = ''; }
    else cur += c;
  }
  const t = cur.trim(); if (t) out.push(t);
  return out.filter(x => !/^(begin|commit|rollback)$/i.test(x));
}

async function runSqlText(db, sqlText) {
  const stmts = splitSql(sqlText);
  let batch = '', chunks = 0;
  const flush = async () => {
    if (!batch.trim()) return;
    await db.raw('do $neio$ begin\n' + batch + '\nend $neio$');
    chunks++; batch = '';
  };
  for (const st of stmts) {
    if (batch.length + st.length > 180000) await flush();
    batch += st + ';\n';
  }
  await flush();
  return { statements: stmts.length, chunks };
}

// Turkey guide GitHub raw SQL se publish. Idempotent: SQL on-conflict update
// hai, dobara chalane par duplicate nahi banta.
export async function publishTurkeyGuide(db, fetchFn = fetch) {
  const res = await fetchFn(TURKEY_SQL_URL);
  if (!res.ok) throw new Error('turkey-guide fetch ' + res.status);
  const { statements, chunks } = await runSqlText(db, await res.text());
  const post = await db.prepare(
    "SELECT id,slug,title,status FROM posts WHERE slug='turkey-visit-visa-guide-for-pakistanis'"
  ).first().catch(() => null);
  return { ok: !!post && post.status === 'publish', post, statements, chunks,
    url: 'https://neio.pk/' + TURKEY_SLUG + '/' };
}

export async function turkeyGuideLive(db) {
  const post = await db.prepare(
    "SELECT id,status FROM posts WHERE slug='turkey-visit-visa-guide-for-pakistanis'"
  ).first().catch(() => null);
  return !!post && post.status === 'publish';
}

// Waqt aa gaya scheduled posts ko publish karo. Content chota (outline draft)
// ho to skip — wo admin ke complete karne ka wait karega.
export async function promoteScheduled(db) {
  const r = await db.prepare(
    `UPDATE posts SET status='publish', updated_at=datetime('now')
     WHERE status='scheduled' AND published_at IS NOT NULL
       AND published_at <= datetime('now') AND LENGTH(content_html) > 1500`
  ).run();
  return Number(r?.meta?.changes ?? 0);
}

// ---- Pakistan time helpers (PKT = UTC+5, store hamesha UTC) ----
// 'YYYY-MM-DDTHH:mm' (PKT input) -> 'YYYY-MM-DD HH:mm:ss' (UTC store)
export function pktInputToUtcSql(v) {
  const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 5, +m[5], 0));
  return isNaN(d) ? null : d.toISOString().slice(0, 19).replace('T', ' ');
}
// UTC store -> 'YYYY-MM-DDTHH:mm' (PKT, datetime-local input ke liye)
export function utcSqlToPktInput(v) {
  if (!v) return '';
  const d = new Date(String(v).replace(' ', 'T') + (String(v).includes('Z') ? '' : 'Z'));
  if (isNaN(d)) return '';
  return new Date(d.getTime() + 5 * 3600e3).toISOString().slice(0, 16);
}
// UTC store -> '20 Dec 2026, 9:00 AM PKT' display
export function utcSqlToPktLabel(v) {
  if (!v) return '';
  const d = new Date(String(v).replace(' ', 'T') + (String(v).includes('Z') ? '' : 'Z'));
  if (isNaN(d)) return String(v).slice(0, 16);
  return d.toLocaleString('en-GB', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short',
    year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }) + ' PKT';
}

// ---- Next 7 days plan (plan file 19 Dec 2026, Day 1 = Turkey) ----
// Har post 7-10 keywords: focus_keyword primary, tags mein cluster.
export const PLAN_7_DAYS = [
  { day: 2, slug: 'malaysia-evisa-guide-for-pakistanis', title: 'Malaysia eVisa for Pakistanis: Fee, Documents & How to Apply Online',
    category: ['malaysia-visa', 'Malaysia Visa'], focus: 'malaysia evisa from pakistan',
    tags: 'malaysia evisa from pakistan, malaysia visa fee for pakistanis, malaysia evisa documents, malaysia evisa processing time, mdac arrival card malaysia, malaysia visa on arrival pakistani, malaysia visa bank statement, single vs multiple entry malaysia visa',
    metaTitle: 'Malaysia eVisa from Pakistan: Fee & Documents | Neio',
    metaDesc: 'Malaysia eVisa for Pakistanis: official fee, documents, MDAC arrival card, processing time and how to apply online step by step.',
    excerpt: 'Malaysia eVisa for Pakistanis — fee, documents, MDAC card and processing time, with official sources.' },
  { day: 3, slug: 'thailand-visa-guide-for-pakistanis', title: 'Thailand Visa for Pakistanis: eVisa Fee, Documents & Processing Time',
    category: ['thailand-visa', 'Thailand Visa'], focus: 'thailand visa from pakistan',
    tags: 'thailand visa from pakistan, thaievisa.go.th pakistan, thailand visa fee pakistanis, thailand visa bank statement, thailand visa on arrival pakistani, thailand visa processing time, tdac arrival card thailand, thailand multiple entry visa balance',
    metaTitle: 'Thailand Visa from Pakistan: eVisa Fee & Documents | Neio',
    metaDesc: 'Thailand visa for Pakistanis via thaievisa.go.th: fee, bank statement, TDAC card, processing time and documents checklist.',
    excerpt: 'Thailand eVisa for Pakistanis — fee, bank statement rule, TDAC and processing time, with official sources.' },
  { day: 4, slug: 'italy-visit-visa-guide-for-pakistanis', title: 'Italy Visit Visa for Pakistanis: Schengen Fee, Documents & Appointment',
    category: ['schengen-visa', 'Schengen Visa'], focus: 'italy visit visa from pakistan',
    tags: 'italy visit visa from pakistan, italy schengen appointment pakistan, italy visa fee euros 2026, italy visa bank statement 6 months, italy visa documents employed self employed, italy visa processing time, italy invitation letter, italy visa rejection reasons',
    metaTitle: 'Italy Visit Visa from Pakistan: Fee & Documents | Neio',
    metaDesc: 'Italy visit visa for Pakistanis: Schengen fee, appointment route, 6 months bank statement, documents and rejection reasons.',
    excerpt: 'Italy visit visa for Pakistanis — Schengen fee, appointment, documents and bank statement, with official sources.' },
  { day: 5, slug: 'japan-visit-visa-guide-for-pakistanis', title: 'Japan Visit Visa for Pakistanis: Fee, Documents & Processing Time',
    category: ['japan-visa', 'Japan Visa'], focus: 'japan visit visa from pakistan',
    tags: 'japan visit visa from pakistan, japan visa fee pakistani, japan visa documents vfs pakistan, japan visa processing time, japan visa bank statement, japan visa refusal 6 months, japan evisa pakistani, japan visa itinerary',
    metaTitle: 'Japan Visit Visa from Pakistan: Fee & Documents | Neio',
    metaDesc: 'Japan visit visa for Pakistanis: fee, VFS documents, itinerary, bank statement, processing time and refusal rule.',
    excerpt: 'Japan visit visa for Pakistanis — fee, documents, itinerary and processing time, with official sources.' },
  { day: 6, slug: 'bank-statement-required-for-visit-visa-pakistan', title: 'Bank Statement Required for Visit Visa from Pakistan: Balance, Months & Mistakes',
    category: ['visa-status', 'Visa Status'], focus: 'bank statement required for visit visa from pakistan',
    tags: 'bank statement required for visit visa from pakistan, schengen visa bank balance pakistan, uk visit visa bank statement, usa visa bank balance kitna, 6 months stamped bank statement, maintenance certificate visa, large deposit visa rejection, bank statement mistakes visa',
    metaTitle: 'Bank Statement for Visit Visa from Pakistan | Neio',
    metaDesc: 'How much bank balance and how many months statement for UK, Schengen and USA visit visas from Pakistan — plus mistakes that cause refusal.',
    excerpt: 'Bank statement for visit visa from Pakistan — balance, months, stamped statement and mistakes to avoid.' },
  { day: 7, slug: 'cv-format-for-gulf-jobs-pakistan', title: 'CV Format for Gulf Jobs from Pakistan: Dubai, Saudi & Qatar CV Guide',
    category: ['jobs', 'Jobs'], focus: 'cv format for gulf jobs from pakistan',
    tags: 'cv format for gulf jobs from pakistan, dubai cv sample pakistani, saudi arabia cv format, cv nationality visa status, one page trade cv gulf, photo on uae cv, ats friendly cv gulf, free cv maker pdf pakistan',
    metaTitle: 'CV Format for Gulf Jobs from Pakistan | Neio',
    metaDesc: 'Gulf jobs CV format for Pakistanis: Dubai and Saudi CV sample structure, photo, nationality and visa status, one page trade CV — make it free.',
    excerpt: 'CV format for Gulf jobs from Pakistan — structure, photo, visa status and free CV Maker templates.' },
];

const outlineHtml = p => `<p><b>Draft outline — admin: complete this guide with official sources before the scheduled time. It will not auto-publish while the content is this short.</b></p>
<h2>Direct answer (first 40-60 words)</h2><p>Write the short answer here so AI search can quote it.</p>
<h2>At a Glance</h2><p>Fee, processing time, validity and official website in a table.</p>
<h2>Documents checklist</h2><p>Complete list with bank statement rule.</p>
<h2>Step by step</h2><p>Numbered official application steps.</p>
<h2>Common mistakes and refusal reasons</h2><p>Real reasons, no guarantees.</p>
<h2>FAQs</h2><p>Add 5-6 FAQs and matching FAQ schema JSON in the editor.</p>
<p>Keywords for this post: ${p.tags}</p>
<p>Internal links to add: <a href="/blog/">all guides</a>, <a href="/cv-maker/">CV Maker</a>, <a href="/tools/">free tools</a>.</p>`;

// Plan drafts scheduled status mein create karo (Day 2 kal 9 AM PKT se).
// Existing slug skip — dobara click par duplicate nahi banta.
export async function createPlanDrafts(db, now = new Date()) {
  const created = [], skipped = [];
  for (const p of PLAN_7_DAYS) {
    const exists = await db.prepare('SELECT id FROM posts WHERE slug=?').bind(p.slug).first().catch(() => null);
    if (exists) { skipped.push(p.slug); continue; }
    // Schedule: aaj se (day-1) din baad, 9:00 AM PKT = 04:00 UTC
    const when = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + (p.day - 1), 4, 0, 0));
    const publishedAt = when.toISOString().slice(0, 19).replace('T', ' ');
    const r = await db.prepare(
      `INSERT INTO posts(slug,title,excerpt,content_html,featured_image,meta_title,meta_description,faq_json,status,tags,focus_keyword,published_at,updated_at)
       VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`
    ).bind(p.slug, p.title, p.excerpt, outlineHtml(p), '', p.metaTitle, p.metaDesc, '',
      'scheduled', p.tags, p.focus, publishedAt, publishedAt).run();
    const postId = r.meta.last_row_id;
    // Category ensure + link
    await db.prepare('INSERT OR IGNORE INTO categories(slug,name,description) VALUES(?,?,?)')
      .bind(p.category[0], p.category[1], '').run().catch(() => {});
    const cat = await db.prepare('SELECT id FROM categories WHERE slug=?').bind(p.category[0]).first().catch(() => null);
    if (cat?.id && postId) {
      await db.prepare('INSERT OR IGNORE INTO post_categories(post_id,category_id) VALUES(?,?)')
        .bind(postId, cat.id).run().catch(() => {});
    }
    created.push({ slug: p.slug, title: p.title, published_at: publishedAt });
  }
  return { created, skipped };
}

// Malaysia guide (Day 2): full draft scheduled post mein load karo.
// Status scheduled rehta hai (20 Dec 2026 04:00 UTC = 9 AM PKT), waqt par
// promoteScheduled publish karega. Pehle se publish ho to SQL status rakhta hai.
export const MALAYSIA_SLUG = 'malaysia-evisa-guide-for-pakistanis';
export const MALAYSIA_SQL_URL = 'https://raw.githubusercontent.com/neioai/neio.pk/main/supabase/malaysia-guide.sql';
export async function malaysiaGuideLoaded(db) {
  const post = await db.prepare(
    "SELECT id,status,LENGTH(content_html) n FROM posts WHERE slug='malaysia-evisa-guide-for-pakistanis'"
  ).first().catch(() => null);
  return !!post && Number(post.n) > 1500;
}
export async function publishMalaysiaGuide(db, fetchFn = fetch) {
  const res = await fetchFn(MALAYSIA_SQL_URL);
  if (!res.ok) throw new Error('malaysia-guide fetch ' + res.status);
  const { statements, chunks } = await runSqlText(db, await res.text());
  const post = await db.prepare(
    "SELECT id,slug,title,status,published_at,LENGTH(content_html) n FROM posts WHERE slug='malaysia-evisa-guide-for-pakistanis'"
  ).first().catch(() => null);
  return { ok: !!post && Number(post.n) > 1500, post, statements, chunks,
    url: 'https://neio.pk/' + MALAYSIA_SLUG + '/' };
}

// Thailand guide (Day 3): full draft scheduled post mein load karo.
// Status scheduled rehta hai (21 Dec 2026 04:00 UTC = 9 AM PKT), waqt par
// promoteScheduled publish karega. Pehle se publish ho to SQL status rakhta hai.
export const THAILAND_SLUG = 'thailand-evisa-guide-for-pakistanis';
export const THAILAND_SQL_URL = 'https://raw.githubusercontent.com/neioai/neio.pk/main/supabase/thailand-guide.sql';
export async function thailandGuideLoaded(db) {
  const post = await db.prepare(
    "SELECT id,status,LENGTH(content_html) n FROM posts WHERE slug='thailand-evisa-guide-for-pakistanis'"
  ).first().catch(() => null);
  return !!post && Number(post.n) > 1500;
}
export async function publishThailandGuide(db, fetchFn = fetch) {
  const res = await fetchFn(THAILAND_SQL_URL);
  if (!res.ok) throw new Error('thailand-guide fetch ' + res.status);
  const { statements, chunks } = await runSqlText(db, await res.text());
  const post = await db.prepare(
    "SELECT id,slug,title,status,published_at,LENGTH(content_html) n FROM posts WHERE slug='thailand-evisa-guide-for-pakistanis'"
  ).first().catch(() => null);
  return { ok: !!post && Number(post.n) > 1500, post, statements, chunks,
    url: 'https://neio.pk/' + THAILAND_SLUG + '/' };
}

// Italy/Japan/Bank Statement/Gulf CV (Day 4-7): full drafts scheduled posts
// mein load, Malaysia pattern. Status scheduled, waqt par promote publish.
function guideLoader(slug, sqlFile) {
  const url = 'https://raw.githubusercontent.com/neioai/neio.pk/main/supabase/' + sqlFile;
  return {
    loaded: async db => {
      const post = await db.prepare(
        'SELECT id,status,LENGTH(content_html) n FROM posts WHERE slug=?'
      ).bind(slug).first().catch(() => null);
      return !!post && Number(post.n) > 1500;
    },
    publish: async (db, fetchFn = fetch) => {
      const res = await fetchFn(url);
      if (!res.ok) throw new Error(sqlFile + ' fetch ' + res.status);
      const { statements, chunks } = await runSqlText(db, await res.text());
      const post = await db.prepare(
        'SELECT id,slug,title,status,published_at,LENGTH(content_html) n FROM posts WHERE slug=?'
      ).bind(slug).first().catch(() => null);
      return { ok: !!post && Number(post.n) > 1500, post, statements, chunks,
        url: 'https://neio.pk/' + slug + '/' };
    },
  };
}
const _italy = guideLoader('italy-visit-visa-guide-for-pakistanis', 'italy-guide.sql');
export const italyGuideLoaded = _italy.loaded;
export const publishItalyGuide = _italy.publish;
const _japan = guideLoader('japan-visit-visa-guide-for-pakistanis', 'japan-guide.sql');
export const japanGuideLoaded = _japan.loaded;
export const publishJapanGuide = _japan.publish;
const _bank = guideLoader('bank-statement-required-for-visit-visa-pakistan', 'bank-statement-guide.sql');
export const bankGuideLoaded = _bank.loaded;
export const publishBankGuide = _bank.publish;
const _gulfCv = guideLoader('cv-format-for-gulf-jobs-pakistan', 'gulf-cv-guide.sql');
export const gulfCvGuideLoaded = _gulfCv.loaded;
export const publishGulfCvGuide = _gulfCv.publish;

// Hero/FAQ fix (22 Dec 2026, owner approval): Italy/Japan/Thailand/Malaysia
// visit guides ki ghalat JOBS hero image sahi visit hero se badlo, Thailand
// ke 8 FAQs content + faq_json (schema) mein lagao. Guides pehle se loaded
// hain is liye normal loader dobara nahi chalta — ye alag idempotent fix hai.
// State check: chaaron featured_image naye hon + Thailand content mein FAQs
// hon to done, SQL dobara nahi chalta.
export const HERO_FIX_SQL_URL = 'https://raw.githubusercontent.com/neioai/neio.pk/main/supabase/hero-faq-fix.sql';
export const HERO_FIX_IMAGES = {
  'italy-visit-visa-guide-for-pakistanis': '/images-webp/neio-visit-italy-hero.webp',
  'japan-visit-visa-guide-for-pakistanis': '/images-webp/neio-visit-japan-hero.webp',
  'thailand-evisa-guide-for-pakistanis': '/images-webp/neio-visit-thailand-hero.webp',
  'malaysia-evisa-guide-for-pakistanis': '/images-webp/neio-visit-malaysia-hero.webp',
};
export async function heroFaqFixDone(db) {
  const r = await db.prepare(
    "SELECT slug,featured_image,content_html LIKE '%<h2>FAQs</h2>%' AS has_faq FROM posts WHERE slug IN (?,?,?,?)"
  ).bind(...Object.keys(HERO_FIX_IMAGES)).all().catch(() => null);
  const rows = r?.results || [];
  if (rows.length < 4) return false;
  return rows.every(row => row.featured_image === HERO_FIX_IMAGES[row.slug]
    && (row.slug !== 'thailand-evisa-guide-for-pakistanis' || row.has_faq === true || row.has_faq === 1));
}
export async function applyHeroFaqFix(db, fetchFn = fetch) {
  const res = await fetchFn(HERO_FIX_SQL_URL);
  if (!res.ok) throw new Error('hero-faq-fix fetch ' + res.status);
  const { statements, chunks } = await runSqlText(db, await res.text());
  return { ok: await heroFaqFixDone(db), statements, chunks };
}
