-- Existing D1 par ek dafa chalao: wrangler d1 execute neio-db --remote --file=src/db/migration-phase2.sql
ALTER TABLE users ADD COLUMN plan TEXT NOT NULL DEFAULT 'free';
ALTER TABLE users ADD COLUMN photo_url TEXT DEFAULT '';
ALTER TABLE users ADD COLUMN google_id TEXT DEFAULT '';
ALTER TABLE posts ADD COLUMN tags TEXT DEFAULT '';
ALTER TABLE posts ADD COLUMN focus_keyword TEXT DEFAULT '';
ALTER TABLE pages ADD COLUMN status TEXT NOT NULL DEFAULT 'publish';
