ALTER TABLE users ADD COLUMN email_verified_at TIMESTAMPTZ;

CREATE TABLE pending_registrations (
    email TEXT PRIMARY KEY CHECK (email = lower(trim(email))),
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    verification_digest TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL
);
