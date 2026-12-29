ALTER TABLE users ALTER COLUMN google_id DROP NOT NULL,
  ADD COLUMN password_hash TEXT,
  ADD COLUMN reset_digest TEXT UNIQUE,
  ADD COLUMN reset_expires_at TIMESTAMPTZ,
  ADD CONSTRAINT users_single_provider CHECK ((google_id IS NULL) <> (password_hash IS NULL));
CREATE UNIQUE INDEX users_email_canonical ON users (lower(trim(email)));
