-- 020: palenque owners and their edit requests.
-- palenque_owners: which email may sign in (same magic link as brand owners) to manage which palenque. Added by an admin (or by approving a palenque claim), never self-service.
-- palenque_edit_requests: what an owner proposes. Nothing an owner sends goes public until an admin approves it.
BEGIN;
SET lock_timeout = '5s';
CREATE TABLE IF NOT EXISTS palenque_owners (
  id          bigserial PRIMARY KEY,
  facility_id integer NOT NULL REFERENCES facilities(id) ON DELETE CASCADE,
  email       text NOT NULL CHECK (email = lower(email)),
  added_at    timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz,
  UNIQUE (facility_id, email)
);
CREATE INDEX IF NOT EXISTS palenque_owners_email_idx ON palenque_owners (email);

CREATE TABLE IF NOT EXISTS palenque_edit_requests (
  id          bigserial PRIMARY KEY,
  facility_id integer NOT NULL REFERENCES facilities(id) ON DELETE CASCADE,
  owner_email text NOT NULL,
  payload     jsonb NOT NULL,
  status      text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','withdrawn')),
  admin_note  text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);
CREATE INDEX IF NOT EXISTS palenque_edit_requests_status_idx ON palenque_edit_requests (status, created_at);
CREATE INDEX IF NOT EXISTS palenque_edit_requests_facility_idx ON palenque_edit_requests (facility_id);

COMMENT ON TABLE palenque_owners IS 'PRIVATE. Who may manage which palenque.';
COMMENT ON TABLE palenque_edit_requests IS 'PRIVATE. Owner-proposed palenque changes awaiting admin review.';
SELECT (SELECT count(*) FROM palenque_owners) AS owners, (SELECT count(*) FROM palenque_edit_requests) AS requests;
COMMIT;
-- ROLLBACK: DROP TABLE palenque_edit_requests, palenque_owners;
