-- 007: per-listing profile mode. 'basic' hides contact info, brands and story text on every public route.
-- Additive; rollback at the bottom.
BEGIN;
SET lock_timeout = '5s';
SET statement_timeout = '30s';
ALTER TABLE facilities
  ADD COLUMN IF NOT EXISTS profile_mode text NOT NULL DEFAULT 'full',
  ADD COLUMN IF NOT EXISTS profile_limited_at timestamptz;
DO $$ BEGIN
  ALTER TABLE facilities ADD CONSTRAINT facilities_profile_mode_check CHECK (profile_mode IN ('full','basic'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
COMMENT ON COLUMN facilities.profile_mode IS 'full | basic. basic = name, type, place and production facts only: no website, phone, map link, brands, ratings or story text. Enforced in the public API routes.';
SELECT profile_mode, count(*) FROM facilities GROUP BY 1;
COMMIT;
-- Rollback: ALTER TABLE facilities DROP CONSTRAINT IF EXISTS facilities_profile_mode_check, DROP COLUMN IF EXISTS profile_mode, DROP COLUMN IF EXISTS profile_limited_at;
