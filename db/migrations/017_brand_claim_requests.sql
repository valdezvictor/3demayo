-- 017: public "Is this your brand?" requests, and private contact details on brands (admin only).
BEGIN;
SET lock_timeout = '5s';
ALTER TABLE commercial_brands ADD COLUMN IF NOT EXISTS contact_email text;
ALTER TABLE commercial_brands ADD COLUMN IF NOT EXISTS contact_phone text;
COMMENT ON COLUMN commercial_brands.contact_email IS 'PRIVATE admin-only. Never sent by public routes.';
COMMENT ON COLUMN commercial_brands.contact_phone IS 'PRIVATE admin-only. Never sent by public routes.';

CREATE TABLE IF NOT EXISTS brand_claim_requests (
  id            bigserial PRIMARY KEY,
  brand_id      integer NOT NULL REFERENCES commercial_brands(id) ON DELETE CASCADE,
  name          text NOT NULL,
  email         text NOT NULL CHECK (email = lower(email)),
  phone         text,
  role          text,
  palenque_name text,
  proof_url     text,
  message       text,
  match_level   text NOT NULL DEFAULT 'low' CHECK (match_level IN ('high','medium','low')),
  match_notes   text[] NOT NULL DEFAULT '{}',
  status        text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  admin_note    text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  reviewed_at   timestamptz
);
CREATE INDEX IF NOT EXISTS brand_claim_requests_status_idx ON brand_claim_requests (status, created_at);
COMMENT ON TABLE brand_claim_requests IS 'PRIVATE. Ownership requests from the public brand page; reviewed by an admin.';
SELECT count(*) AS requests FROM brand_claim_requests;
COMMIT;
-- ROLLBACK: DROP TABLE brand_claim_requests; ALTER TABLE commercial_brands DROP COLUMN contact_email, DROP COLUMN contact_phone;
