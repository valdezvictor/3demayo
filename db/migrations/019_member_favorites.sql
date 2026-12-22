-- 019: members' saved shelf (favorite palenques and brands).
BEGIN;
SET lock_timeout = '5s';
CREATE TABLE IF NOT EXISTS member_favorites (
  member_id  bigint NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  kind       text   NOT NULL CHECK (kind IN ('palenque','brand')),
  slug       text   NOT NULL CHECK (length(slug) <= 120),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (member_id, kind, slug)
);
COMMENT ON TABLE member_favorites IS 'PRIVATE. A member''s saved palenques and brands. Deleted with the member.';
SELECT count(*) AS favorites FROM member_favorites;
COMMIT;
-- ROLLBACK: DROP TABLE member_favorites;
