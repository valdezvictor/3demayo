-- 002_merge_exact_duplicates.sql
-- Retires the 6 exact-name duplicate facilities reviewed on 2026-12-09 by pointing
-- facilities.duplicate_of at the row we keep. Nothing is deleted.
-- REQUIRES 001 (duplicate_of column). Idempotent: re-running changes nothing.
-- Reviewed beforehand: only one other row references a retiring facility
-- (palenque_brand_links.palenque_id = 5), and no retiring row holds a field its
-- keeper lacks. That one brand link is repointed to the keeper below.
--
-- ROLLBACK (manual):
--   UPDATE palenque_brand_links SET palenque_id = 5 WHERE palenque_id = 106 AND <the row you moved>;
--   UPDATE facilities SET duplicate_of = NULL WHERE id IN (56,8,52,5,6,86);

\set ON_ERROR_STOP on
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

-- Guard: stop if the data no longer matches what was reviewed.
DO $$
DECLARE bad int;
BEGIN
  SELECT count(*) INTO bad
  FROM (VALUES (122,56),(80,8),(120,52),(106,5),(89,6),(130,86)) p(keep, retire)
  LEFT JOIN facilities k ON k.id = p.keep
  LEFT JOIN facilities r ON r.id = p.retire
  WHERE k.id IS NULL OR r.id IS NULL
     OR lower(btrim(k.name)) <> lower(btrim(r.name))
     OR k.state IS DISTINCT FROM r.state
     OR k.duplicate_of IS NOT NULL
     OR (r.duplicate_of IS NOT NULL AND r.duplicate_of <> p.keep);
  IF bad > 0 THEN
    RAISE EXCEPTION 'merge pairs no longer match reviewed data (% mismatches); nothing changed', bad;
  END IF;
END $$;

-- The only dependent row found in review.
UPDATE palenque_brand_links SET palenque_id = 106 WHERE palenque_id = 5;

UPDATE facilities f
   SET duplicate_of = p.keep
  FROM (VALUES (122,56),(80,8),(120,52),(106,5),(89,6),(130,86)) p(keep, retire)
 WHERE f.id = p.retire AND f.duplicate_of IS NULL;

-- Verify before commit.
SELECT id, slug, name, duplicate_of
  FROM facilities WHERE id IN (122,56,80,8,120,52,106,5,89,6,130,86) ORDER BY name, id;
SELECT palenque_id, count(*) FROM palenque_brand_links WHERE palenque_id IN (5,106) GROUP BY 1;

COMMIT;
