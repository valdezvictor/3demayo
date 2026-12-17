-- 012: site members (free accounts). A member is an email + a signed cookie; no passwords.
-- Emails are NOT verified yet (email_verified_at stays NULL) so nothing here may be treated as a confirmed address.
-- Newsletter is a SEPARATE, unchecked opt-in (subscribers table); joining as a member never subscribes anyone by itself.
BEGIN;
SET lock_timeout = '5s';
CREATE TABLE IF NOT EXISTS members (
  id                bigserial PRIMARY KEY,
  email             text NOT NULL,
  newsletter_opt_in boolean NOT NULL DEFAULT false,
  source            text,
  email_verified_at timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  last_seen_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT members_email_lower CHECK (email = lower(email)),
  CONSTRAINT members_email_shape CHECK (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' AND length(email) <= 254)
);
CREATE UNIQUE INDEX IF NOT EXISTS members_email_uq ON members (email);
COMMENT ON TABLE members IS 'Free site accounts. Private: never sent by public routes. email_verified_at NULL = typed, not confirmed.';
SELECT count(*) AS members FROM members;
COMMIT;
-- ROLLBACK: DROP TABLE members;
