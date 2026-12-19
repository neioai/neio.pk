# Neio.pk Custom Website
Cloudflare Worker + Supabase Postgres + Resend email (owner order 19 Dec 2026; D1 removed). Blog/guides/categories/tools/auth/admin/user panel — ek hi system.
Saare 6 tools connected: ek account, single session, har tool ka data save (tool_data), guest basic, login advanced unlock.

## Local test
node scripts/export-wp.mjs        # live WP se content export (data/*.json)
node scripts/seed-supabase.mjs    # supabase/seed.sql generate (37 posts, 15 pages, 13 cats, 72 media)
node scripts/local-test.mjs       # Supabase RPC mock (sqlite peeche) se saare routes test

## Deploy (owner approval ke baad) — Supabase + Resend + GitHub
1. Supabase: naya project banao (ya existing alag project; alrebro project mix na karo).
   SQL Editor mein pehle `supabase/schema.sql`, phir `supabase/seed.sql` chalao.
   Project URL copy karo; service_role key sirf secret mein jayegi, chat/code/GitHub mein kabhi nahi.
2. Resend: resend.com par neio.pk domain verified check karo (Neki period mein noreply@neio.pk verified tha),
   API key banao.
3. GitHub: Neki files wala repo `neioai/neki-app` hai (Worker `neiopk` wahi se deploy hota tha:
   build `unzip -o neki-source.zip`, deploy `npx wrangler deploy --config web/wrangler.toml`).
   Owner approval par: repo ki Neki files delete, ye neio-custom files upload (root par),
   Cloudflare Workers Builds settings update: build command khali/`exit 0`, deploy `npx wrangler deploy`,
   root `/`. Pehle staging (workers.dev) par test, phir neio.pk domain.
4. Cloudflare Worker `neiopk` vars/secrets:
   - var `SUPABASE_URL` = project URL (wrangler.toml mein REPLACE wali jagah)
   - `wrangler secret put SUPABASE_SERVICE_ROLE_KEY`
   - `wrangler secret put RESEND_API_KEY`
   - optional var `ADMIN_EMAIL`, Google login ke liye `GOOGLE_CLIENT_ID` + secret `GOOGLE_CLIENT_SECRET`
5. `npx wrangler deploy` -> workers.dev staging full test (signup, login, forgot email, CV save, admin).
6. Admin user: signup karke Supabase SQL mein `update public.users set role='admin' where email='...';`
7. Owner approve kare to neio.pk custom domain Worker `neiopk` par lagao. WordPress backup rakho.

## Structure
src/index.js router · src/lib/auth.js · src/views/ layout+pages+cv-body · src/db/schema.sql
public/style.css design system · data/ export+seed · scripts/ export/seed/test

## Phase 2 — Admin/User panel pro, Google login, tools pro
Admin `/admin`: dashboard stats, Posts/Pages/Categories CRUD (editor, slug auto, SEO meta, FAQ schema, preview),
Media library (72 imported images, URL add, R2 upload jab MEDIA binding on ho), Users (role/plan/delete),
Tools enable/guest limits, Settings (title/logo/favicon/colors/announcement/social), SEO (default meta,
indexing toggle, GA4 ID, Search Console verification), API Keys (generate once, hashed, revoke).
Settings Supabase `settings` table se site-wide apply hoti hain — redeploy nahi chahiye.
User panel `/dashboard`: profile, photo, password change, plan, Google status, har tool ke saved items, delete account.
5 visa tools pro shell + Save/My Saved (guest basic, login save unlock); CV Maker guest 2 templates.

### Google Login setup (owner steps)
1. console.cloud.google.com -> project -> APIs & Services -> OAuth consent screen: External, app name Neio.pk, publish.
2. Credentials -> Create OAuth client ID -> Web application.
3. Authorized JavaScript origin: `https://neio.pk`
4. Authorized redirect URI: `https://neio.pk/auth/google/callback`
5. Worker vars/secrets: `GOOGLE_CLIENT_ID` (wrangler.toml [vars]), `wrangler secret put GOOGLE_CLIENT_SECRET`.
   Secret kabhi chat/code mein nahi. Setup na ho to button hide, /auth/google par saaf message.

### API (app ke liye)
- `GET /api/posts` · `GET /api/categories` · `GET /api/search?q=uk`
- `GET /api/auth/me` (session cookie) · `GET/POST/DELETE /api/tool-data?tool=<slug>`
- Optional app key: header `x-api-key: neio_...` (Admin -> API Keys se generate; ghalat key = 401).
- Tools slugs: cv-maker, visa-document-checklist-builder, visa-fee-calculator,
  visa-refusal-self-audit, visa-timeline-planner, cover-letter-outline-builder.

### Phase 2 deploy notes
Database ab Supabase hai: `supabase/schema.sql` + `supabase/seed.sql` hi kaafi hai
(purani D1 files src/db/ sirf reference hain, deploy mein use nahi hoti).
R2 media upload: wrangler.toml mein [[r2_buckets]] MEDIA uncomment + bucket banao; images `/media/<key>` se serve hongi.
