-- 010: brands as the front door. Extends the existing commercial_brands + palenque_brand_links (does not replace them).
-- Additive. Existing links keep showing (backfilled to level 'site', flagged to confirm); NEW links start at 'lead' and stay
-- hidden from the public until an admin raises the level. Rollback at the bottom.
BEGIN;
SET lock_timeout = '5s';
SET statement_timeout = '60s';

ALTER TABLE commercial_brands
  ADD COLUMN IF NOT EXISTS brand_type text,
  ADD COLUMN IF NOT EXISTS source_url text,
  ADD COLUMN IF NOT EXISTS note text;
DO $$ BEGIN
  ALTER TABLE commercial_brands ADD CONSTRAINT commercial_brands_brand_type_check
    CHECK (brand_type IS NULL OR brand_type IN ('single_palenque','multi_village_bottler','house'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
COMMENT ON COLUMN commercial_brands.brand_type IS 'single_palenque: one palenque makes it. multi_village_bottler: bottled from several palenques. house: blend/ensamble brand.';
COMMENT ON COLUMN commercial_brands.note IS 'Private admin note. Never sent by public routes (as with contact_* and us_importer).';

-- Backfill the new link columns ONCE (only when they do not exist yet), so re-running never upgrades a new lead.
DO $$
DECLARE fresh boolean;
BEGIN
  fresh := NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'palenque_brand_links' AND column_name = 'link_level');
  ALTER TABLE palenque_brand_links
    ADD COLUMN IF NOT EXISTS maestro_name text,
    ADD COLUMN IF NOT EXISTS expressions text[],
    ADD COLUMN IF NOT EXISTS source_url text,
    ADD COLUMN IF NOT EXISTS link_level text NOT NULL DEFAULT 'lead',
    ADD COLUMN IF NOT EXISTS link_verified_at timestamptz,
    ADD COLUMN IF NOT EXISTS link_note text;
  BEGIN
    ALTER TABLE palenque_brand_links ADD CONSTRAINT palenque_brand_links_level_check CHECK (link_level IN ('lead','site','producer','certificate'));
  EXCEPTION WHEN duplicate_object THEN NULL; END;
  IF fresh THEN
    UPDATE palenque_brand_links SET link_level = 'site', link_note = 'Backfilled from the earlier brand links; confirm the level.';
    UPDATE commercial_brands cb SET brand_type = CASE
        WHEN EXISTS (SELECT 1 FROM palenque_brand_links l WHERE l.brand_id = cb.id AND l.relationship_type = 'multi-palenque')
          OR (SELECT count(*) FROM palenque_brand_links l WHERE l.brand_id = cb.id) > 1 THEN 'multi_village_bottler'
        WHEN EXISTS (SELECT 1 FROM palenque_brand_links l WHERE l.brand_id = cb.id) THEN 'single_palenque'
        ELSE NULL END
      WHERE cb.brand_type IS NULL;
  END IF;
END $$;
COMMENT ON COLUMN palenque_brand_links.link_level IS 'lead (hidden) | site (seen on their own site) | producer (confirmed with the producer) | certificate (document seen). Public pages show anything above lead.';
COMMENT ON COLUMN palenque_brand_links.link_note IS 'Private admin note. Never sent by public routes.';
CREATE INDEX IF NOT EXISTS palenque_brand_links_brand_idx ON palenque_brand_links (brand_id);

SELECT link_level, count(*) FROM palenque_brand_links GROUP BY 1 ORDER BY 1;
SELECT coalesce(brand_type,'(none)') AS brand_type, count(*) FROM commercial_brands GROUP BY 1 ORDER BY 1;
COMMIT;

-- ROLLBACK (only if needed):
--   ALTER TABLE palenque_brand_links DROP COLUMN maestro_name, DROP COLUMN expressions, DROP COLUMN source_url, DROP COLUMN link_level, DROP COLUMN link_verified_at, DROP COLUMN link_note;
--   ALTER TABLE commercial_brands DROP COLUMN brand_type, DROP COLUMN source_url, DROP COLUMN note;
