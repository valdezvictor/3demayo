-- 021: newsletter sends and their per-recipient delivery log.
-- A send snapshots its recipients when it is started, so it can be resumed and nobody is emailed twice.
BEGIN;
SET lock_timeout = '5s';
CREATE TABLE IF NOT EXISTS newsletter_sends (
  id          bigserial PRIMARY KEY,
  subject     text NOT NULL,
  body        text NOT NULL,
  status      text NOT NULL DEFAULT 'sending' CHECK (status IN ('sending','done','cancelled')),
  recipients  integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
CREATE TABLE IF NOT EXISTS newsletter_deliveries (
  send_id  bigint NOT NULL REFERENCES newsletter_sends(id) ON DELETE CASCADE,
  email    text NOT NULL CHECK (email = lower(email)),
  status   text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','failed')),
  sent_at  timestamptz,
  PRIMARY KEY (send_id, email)
);
CREATE INDEX IF NOT EXISTS newsletter_deliveries_status_idx ON newsletter_deliveries (send_id, status);
COMMENT ON TABLE newsletter_sends IS 'PRIVATE. One row per newsletter sent from the admin.';
COMMENT ON TABLE newsletter_deliveries IS 'PRIVATE. Who each newsletter was sent to, and whether it went out.';
SELECT (SELECT count(*) FROM newsletter_sends) AS sends, (SELECT count(*) FROM newsletter_deliveries) AS deliveries;
COMMIT;
-- ROLLBACK: DROP TABLE newsletter_deliveries, newsletter_sends;
