-- D1 database "archiventa-intake" (binding DB). Already applied on 2026-12-02.
-- To re-create: npx wrangler d1 execute archiventa-intake --remote --file worker/schema.sql
CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  form TEXT NOT NULL,            -- holder | adviser | buyer
  form_version TEXT,
  name TEXT,
  email TEXT,
  organisation TEXT,
  company TEXT,
  answers TEXT NOT NULL,         -- JSON, field ids as in public/intake/intake.js
  score INTEGER,                 -- holders only, see worker/score.ts
  band TEXT,                     -- priority | review | decline | hold
  holds TEXT,                    -- JSON array
  breakdown TEXT,                -- JSON, points per criterion
  sync_status TEXT NOT NULL DEFAULT 'pending', -- pending | retrying | synced | failed | not_configured
  sync_attempts INTEGER NOT NULL DEFAULT 0,
  sync_error TEXT,
  synced_at TEXT,
  twenty_person_id TEXT,
  twenty_note_id TEXT,
  ip_hash TEXT,                  -- SHA-256 of IP + date, for rate limiting only
  notified_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_sync ON submissions (sync_status, created_at);
CREATE INDEX IF NOT EXISTS idx_ip ON submissions (ip_hash, created_at);
