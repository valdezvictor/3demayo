-- 013: one-time sign-in links (magic links) for members and admin. Only a SHA-256 hash of the token is stored.
BEGIN;
SET lock_timeout = '5s';
CREATE TABLE IF NOT EXISTS login_tokens (
  id          bigserial PRIMARY KEY,
  token_hash  text NOT NULL UNIQUE,
  email       text NOT NULL,
  purpose     text NOT NULL CHECK (purpose IN ('member','admin')),
  newsletter  boolean NOT NULL DEFAULT false,
  next_path   text,
  expires_at  timestamptz NOT NULL,
  used_at     timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_tokens_email_created ON login_tokens (email, created_at DESC);
COMMENT ON TABLE login_tokens IS 'Private. Hashed one-time sign-in tokens, 15 minute life.';
-- Anything that joined before verification existed is unverified; leave as is (members table was empty at rollout).
SELECT count(*) AS login_tokens FROM login_tokens;
COMMIT;
-- ROLLBACK: DROP TABLE login_tokens;
