-- 014: per-brand "Show publicly". A brand with no confirmed palenque can still be found by visitors (they start from the bottle).
-- Off by default. Such a brand is shown with "Productor aun no confirmado" and never appears on any palenque page.
BEGIN;
SET lock_timeout = '5s';
ALTER TABLE commercial_brands ADD COLUMN IF NOT EXISTS show_publicly boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN commercial_brands.show_publicly IS 'Admin switch: list the brand publicly even when it has no public palenque link yet.';
SELECT count(*) FILTER (WHERE show_publicly) AS shown_without_link, count(*) AS brands FROM commercial_brands;
COMMIT;
-- ROLLBACK: ALTER TABLE commercial_brands DROP COLUMN show_publicly;
