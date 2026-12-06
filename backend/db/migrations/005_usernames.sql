-- Existing accounts select a username after their next sign-in.
ALTER TABLE users
  ADD COLUMN username TEXT;

ALTER TABLE users
  ADD CONSTRAINT users_username_format_check
  CHECK (username IS NULL OR username ~ '^[a-z0-9_]{3,30}$');

CREATE UNIQUE INDEX users_username_unique
  ON users (username)
  WHERE username IS NOT NULL;
