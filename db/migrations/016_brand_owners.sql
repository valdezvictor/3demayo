-- 016: brand owners and their edit requests.
-- brand_owners: which email may sign in (magic link) to manage which brand. Added by an admin, never self-service.
-- brand_edit_requests: what an owner proposes. Nothing an owner sends goes public until an admin approves it.
BEGIN;
SET lock_timeout = '5s';
ALTER TABLE commercial_brands ADD COLUMN IF NOT EXISTS description_es text;
ALTER TABLE commercial_brands ADD COLUMN IF NOT EXISTS description_en text;

CREATE TABLE IF NOT EXISTS brand_owners (
  id         bigserial PRIMARY KEY,
  brand_id   integer NOT NULL REFERENCES commercial_brands(id) ON DELETE CASCADE,
  email      text NOT NULL CHECK (email = lower(email)),
  added_at   timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz,
  UNIQUE (brand_id, email)
);
CREATE INDEX IF NOT EXISTS brand_owners_email_idx ON brand_owners (email);

CREATE TABLE IF NOT EXISTS brand_edit_requests (
  id           bigserial PRIMARY KEY,
  brand_id     integer NOT NULL REFERENCES commercial_brands(id) ON DELETE CASCADE,
  owner_email  text NOT NULL,
  kind         text NOT NULL CHECK (kind IN ('brand','expression','image')),
  payload      jsonb NOT NULL,
  status       text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','withdrawn')),
  admin_note   text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  reviewed_at  timestamptz
);
CREATE INDEX IF NOT EXISTS brand_edit_requests_status_idx ON brand_edit_requests (status, created_at);
CREATE INDEX IF NOT EXISTS brand_edit_requests_brand_idx ON brand_edit_requests (brand_id);

-- login links may now be for owners
ALTER TABLE login_tokens DROP CONSTRAINT IF EXISTS login_tokens_purpose_check;
ALTER TABLE login_tokens ADD CONSTRAINT login_tokens_purpose_check CHECK (purpose IN ('member','admin','owner'));

COMMENT ON TABLE brand_owners IS 'PRIVATE. Who may manage which brand.';
COMMENT ON TABLE brand_edit_requests IS 'PRIVATE. Owner-proposed changes awaiting admin review.';
SELECT (SELECT count(*) FROM brand_owners) AS owners, (SELECT count(*) FROM brand_edit_requests) AS requests;
COMMIT;
-- ROLLBACK: DROP TABLE brand_edit_requests, brand_owners; ALTER TABLE commercial_brands DROP COLUMN description_es, DROP COLUMN description_en;
