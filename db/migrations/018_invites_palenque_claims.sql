-- 018: email suppression list (opt-outs) and ownership requests from palenque pages.
BEGIN;
SET lock_timeout = '5s';
CREATE TABLE IF NOT EXISTS email_suppressions (
  email      text PRIMARY KEY CHECK (email = lower(email)),
  reason     text NOT NULL DEFAULT 'opt_out',
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE email_suppressions IS 'PRIVATE. Addresses we must never email again. Checked before every invite.';

CREATE TABLE IF NOT EXISTS palenque_claim_requests (
  id          bigserial PRIMARY KEY,
  facility_id integer NOT NULL REFERENCES facilities(id) ON DELETE CASCADE,
  name        text NOT NULL,
  email       text NOT NULL CHECK (email = lower(email)),
  phone       text,
  role        text,
  brand_names text,
  proof_url   text,
  message     text,
  match_level text NOT NULL DEFAULT 'low' CHECK (match_level IN ('high','medium','low')),
  match_notes text[] NOT NULL DEFAULT '{}',
  status      text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  admin_note  text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);
CREATE INDEX IF NOT EXISTS palenque_claim_requests_status_idx ON palenque_claim_requests (status, created_at);
COMMENT ON TABLE palenque_claim_requests IS 'PRIVATE. Ownership requests from palenque pages; reviewed by an admin.';
SELECT (SELECT count(*) FROM email_suppressions) AS suppressed, (SELECT count(*) FROM palenque_claim_requests) AS palenque_requests;
COMMIT;
-- ROLLBACK: DROP TABLE palenque_claim_requests, email_suppressions;
