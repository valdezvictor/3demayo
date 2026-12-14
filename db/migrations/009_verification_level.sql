-- 009: verification levels on listings, plus a one-time cleanup of duplicate agave species.
-- Additive. Keeps facilities.is_verified working (it now follows verified_level). Rollback at the bottom.
BEGIN;
SET lock_timeout = '5s';
SET statement_timeout = '60s';

ALTER TABLE facilities
  ADD COLUMN IF NOT EXISTS verified_level text NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS verified_note text;
DO $$ BEGIN
  ALTER TABLE facilities ADD CONSTRAINT facilities_verified_level_check CHECK (verified_level IN ('none','site','producer','certificate'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
COMMENT ON COLUMN facilities.verified_level IS 'none | site (checked on their own site) | producer (confirmed with the producer) | certificate (NOM/DOM document seen). is_verified = level <> none.';
COMMENT ON COLUMN facilities.verified_note IS 'Private admin note: link, call date or document. Never sent by public routes.';

-- Rows that were already marked verified keep that status, at the lowest level, flagged to be confirmed.
UPDATE facilities
   SET verified_level = 'site',
       verified_note = COALESCE(verified_note, 'Backfilled from the earlier Verificado flag; confirm the level.')
 WHERE is_verified IS TRUE AND verified_level = 'none';

-- Keep the old yes/no and the level in step, whichever one an admin screen changes.
CREATE OR REPLACE FUNCTION facilities_sync_verified() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.verified_level = 'none' AND COALESCE(NEW.is_verified, false) THEN NEW.verified_level := 'site'; END IF;
    NEW.is_verified := NEW.verified_level <> 'none';
  ELSIF NEW.verified_level IS DISTINCT FROM OLD.verified_level THEN
    NEW.is_verified := NEW.verified_level <> 'none';
  ELSIF NEW.is_verified IS DISTINCT FROM OLD.is_verified THEN
    IF COALESCE(NEW.is_verified, false) AND NEW.verified_level = 'none' THEN
      NEW.verified_level := 'site';
      NEW.verified_at := now();
      NEW.verified_note := COALESCE(NEW.verified_note, 'Set from the old Verificado switch; confirm the level.');
    ELSIF NOT COALESCE(NEW.is_verified, false) THEN
      NEW.verified_level := 'none';
      NEW.verified_at := NULL;
    END IF;
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS facilities_sync_verified_trg ON facilities;
CREATE TRIGGER facilities_sync_verified_trg BEFORE INSERT OR UPDATE OF verified_level, is_verified ON facilities
  FOR EACH ROW EXECUTE PROCEDURE facilities_sync_verified();

-- Species cleanup: "Agave Inaequidens" and "inaequidens" are one entry. Names that start with "Agave " lose the
-- prefix and go lowercase (the registry's slug style); later duplicates, ignoring case, are dropped. Nothing else changes.
CREATE TABLE IF NOT EXISTS facilities_species_backup_20261214 AS
  SELECT id, agave_species FROM facilities WHERE agave_species IS NOT NULL;

WITH e AS (
  SELECT f.id, u.ord,
         CASE WHEN u.s ~* '^\s*agave\s+' THEN lower(btrim(regexp_replace(u.s, '^\s*agave\s+', '', 'i'))) ELSE btrim(u.s) END AS disp
    FROM facilities f, unnest(f.agave_species) WITH ORDINALITY AS u(s, ord)
   WHERE f.agave_species IS NOT NULL
), d AS (
  SELECT DISTINCT ON (id, lower(disp)) id, ord, disp FROM e WHERE disp <> '' ORDER BY id, lower(disp), ord
), n AS (
  SELECT id, array_agg(disp ORDER BY ord) AS arr FROM d GROUP BY id
)
UPDATE facilities f SET agave_species = n.arr FROM n WHERE f.id = n.id AND f.agave_species IS DISTINCT FROM n.arr;

SELECT 'species changed' AS what, b.id, f.name, b.agave_species AS before, f.agave_species AS after
  FROM facilities_species_backup_20261214 b JOIN facilities f ON f.id = b.id
 WHERE b.agave_species IS DISTINCT FROM f.agave_species ORDER BY b.id;
SELECT verified_level, count(*) FROM facilities GROUP BY 1 ORDER BY 1;
COMMIT;
-- Rollback (levels): DROP TRIGGER IF EXISTS facilities_sync_verified_trg ON facilities; DROP FUNCTION IF EXISTS facilities_sync_verified();
--   ALTER TABLE facilities DROP CONSTRAINT IF EXISTS facilities_verified_level_check, DROP COLUMN IF EXISTS verified_level, DROP COLUMN IF EXISTS verified_at, DROP COLUMN IF EXISTS verified_note;
-- Rollback (species): UPDATE facilities f SET agave_species = b.agave_species FROM facilities_species_backup_20261214 b WHERE f.id = b.id;
