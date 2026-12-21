CREATE TABLE IF NOT EXISTS users(
 id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
 pass_hash TEXT NOT NULL, salt TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user', plan TEXT NOT NULL DEFAULT 'free',
 photo_url TEXT DEFAULT '', google_id TEXT DEFAULT '',
 created_at TEXT NOT NULL DEFAULT (datetime('now')), last_login_at TEXT);
CREATE TABLE IF NOT EXISTS sessions(
 token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS password_resets(
 token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at TEXT NOT NULL, used INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS categories(
 id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, description TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS posts(
 id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, excerpt TEXT DEFAULT '',
 content_html TEXT NOT NULL, featured_image TEXT DEFAULT '', meta_title TEXT DEFAULT '',
 meta_description TEXT DEFAULT '', faq_json TEXT DEFAULT '', tags TEXT DEFAULT '', focus_keyword TEXT DEFAULT '',
 status TEXT NOT NULL DEFAULT 'publish',
 published_at TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS post_categories(
 post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
 category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
 PRIMARY KEY(post_id,category_id));
CREATE TABLE IF NOT EXISTS pages(
 id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL,
 content_html TEXT NOT NULL, meta_title TEXT DEFAULT '', meta_description TEXT DEFAULT '', faq_json TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'publish');
CREATE TABLE IF NOT EXISTS cv_data(
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 name TEXT NOT NULL DEFAULT 'My CV', data_json TEXT NOT NULL,
 updated_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS tools_usage(
 id INTEGER PRIMARY KEY AUTOINCREMENT, tool TEXT NOT NULL, user_id INTEGER,
 created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_posts_status_date ON posts(status,published_at DESC);
CREATE INDEX IF NOT EXISTS idx_cv_user ON cv_data(user_id);
CREATE TABLE IF NOT EXISTS tool_data(
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 tool TEXT NOT NULL, name TEXT NOT NULL DEFAULT 'Saved', data_json TEXT NOT NULL,
 updated_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_tool_data_user ON tool_data(user_id,tool);
-- Phase 2: settings, media, tools config, api keys
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS media(
 id INTEGER PRIMARY KEY AUTOINCREMENT, url TEXT NOT NULL, title TEXT DEFAULT '', alt TEXT DEFAULT '',
 created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS tools_config(
 slug TEXT PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 1, guest_limit TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS api_keys(
 id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, key_hash TEXT NOT NULL UNIQUE,
 prefix TEXT DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')),
 last_used_at TEXT, revoked INTEGER NOT NULL DEFAULT 0);
INSERT OR IGNORE INTO settings(key,value) VALUES
 ('site_title','Neio.pk'),('tagline','Free Visa Guides for Pakistanis'),
 ('logo_url',''),('favicon_url',''),('color_primary','#0B2A4A'),('color_accent','#059669'),
 ('contact_email','contact@neio.pk'),('facebook_url','https://www.facebook.com/neio.pk/'),
 ('youtube_url',''),('instagram_url',''),('announcement_text',''),('announcement_on','0'),
 ('default_meta_title','Free Visa Guides Pakistan | Neio'),
 ('default_meta_description','Complete free visa guides and jobs guides for Pakistanis with tables and official sources.'),
 ('indexing_on','1'),('ga_id',''),('gsc_verification',''),('media_base_url','');
INSERT OR IGNORE INTO tools_config(slug,enabled,guest_limit) VALUES
 ('cv-maker',1,'Guest 2 templates'),('visa-document-checklist-builder',1,'Guest basic'),
 ('visa-fee-calculator',1,'Guest basic'),('visa-refusal-self-audit',1,'Guest basic'),
 ('visa-timeline-planner',1,'Guest basic'),('cover-letter-outline-builder',1,'Guest basic'),('visa-photo-maker',1,'Guest free'),('bank-statement-calculator',1,'Guest basic');
-- Apna analytics pageviews (21 Dec 2026, local sqlite version)
CREATE TABLE IF NOT EXISTS pageviews(
 id INTEGER PRIMARY KEY AUTOINCREMENT, path TEXT NOT NULL,
 source TEXT NOT NULL DEFAULT 'Direct', referrer_host TEXT DEFAULT '',
 utm_source TEXT DEFAULT '', utm_medium TEXT DEFAULT '', utm_campaign TEXT DEFAULT '',
 country TEXT DEFAULT '', city TEXT DEFAULT '', region TEXT DEFAULT '', timezone TEXT DEFAULT '',
 latitude REAL, longitude REAL, device TEXT DEFAULT '', browser TEXT DEFAULT '', os TEXT DEFAULT '',
 is_bot INTEGER NOT NULL DEFAULT 0, bot_name TEXT DEFAULT '',
 visitor_hash TEXT NOT NULL DEFAULT '', user_id INTEGER, language TEXT DEFAULT '',
 created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_pageviews_created ON pageviews(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pageviews_path_created ON pageviews(path,created_at DESC);
