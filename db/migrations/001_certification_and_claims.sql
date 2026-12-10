-- 3deMayo migration 001: certification status, claims, private contacts
-- Target: cafevivo_prod (RDS cv-prod-db), schema public
-- Additive only: no DROP, DELETE or UPDATE of existing data. Safe to re-run (IF NOT EXISTS).
-- Run:  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f 001_certification_and_claims.sql
-- Rollback: see the commented block at the bottom (only clean once real data has been entered).

BEGIN;
SET LOCAL lock_timeout = '5s';        -- fail fast instead of blocking the live site
SET LOCAL statement_timeout = '60s';

-- ---------------------------------------------------------------------------
-- 1. facilities: public-safe columns (OK to show on the site)
--    Existing columns and the dom_included / dom_eligible_municipality booleans are untouched.
-- ---------------------------------------------------------------------------
ALTER TABLE facilities
  ADD COLUMN IF NOT EXISTS product_category text NOT NULL DEFAULT 'unknown'
    CHECK (product_category IN ('mezcal','mezcal_artesanal','mezcal_ancestral','destilado_de_agave','sotol','other_spirit','unknown')),
  ADD COLUMN IF NOT EXISTS certification_status text NOT NULL DEFAULT 'unknown'
    CHECK (certification_status IN ('certified','in_process','not_certified','unknown')),
  ADD COLUMN IF NOT EXISTS certifying_body text,
  ADD COLUMN IF NOT EXISTS certificate_id text,
  ADD COLUMN IF NOT EXISTS certification_source text
    CHECK (certification_source IN ('self_reported','certifier_registry','document_reviewed')),
  ADD COLUMN IF NOT EXISTS certification_checked_at timestamptz,
  ADD COLUMN IF NOT EXISTS dom_status text NOT NULL DEFAULT 'unknown'
    CHECK (dom_status IN ('in_dom','outside_dom','unknown')),
  ADD COLUMN IF NOT EXISTS claim_status text NOT NULL DEFAULT 'unclaimed'
    CHECK (claim_status IN ('unclaimed','claim_pending','claimed')),
  ADD COLUMN IF NOT EXISTS duplicate_of integer REFERENCES facilities(id)
    CHECK (duplicate_of IS NULL OR duplicate_of <> id);

CREATE INDEX IF NOT EXISTS facilities_cert_status_idx ON facilities (certification_status);
CREATE INDEX IF NOT EXISTS facilities_duplicate_of_idx ON facilities (duplicate_of) WHERE duplicate_of IS NOT NULL;

COMMENT ON COLUMN facilities.certification_status IS
  'Honest status shown publicly. Uncertified product is shown as destilado de agave, never as mezcal.';
COMMENT ON COLUMN facilities.duplicate_of IS
  'Non-destructive dedupe: points to the row to keep. Public queries must filter duplicate_of IS NULL.';

-- ---------------------------------------------------------------------------
-- 2. facility_contacts: PRIVATE outreach data (never select from public routes)
--    Kept out of facilities on purpose so a SELECT * on facilities can never leak it.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS facility_contacts (
  id               bigserial PRIMARY KEY,
  facility_id      integer NOT NULL REFERENCES facilities(id) ON DELETE CASCADE,
  owner_name       text,
  contact_email    text,
  whatsapp         text,
  instagram_handle text,
  facebook_url     text,
  contact_source   text,   -- where it came from: self_submitted, business_website, business_social_profile, ...
  consent_status   text NOT NULL DEFAULT 'none'
    CHECK (consent_status IN ('none','contact_ok','listing_ok','both')),
  consent_at       timestamptz,
  outreach_status  text NOT NULL DEFAULT 'not_contacted'
    CHECK (outreach_status IN ('not_contacted','contacted','replied','claimed','declined','do_not_contact')),
  last_contacted_at timestamptz,
  notes            text,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS facility_contacts_facility_idx ON facility_contacts (facility_id);
CREATE INDEX IF NOT EXISTS facility_contacts_outreach_idx ON facility_contacts (outreach_status);
COMMENT ON TABLE facility_contacts IS 'PRIVATE. Contains personal/business contact data. Admin-only access.';

-- ---------------------------------------------------------------------------
-- 3. facility_claims: submissions from the /register form (PRIVATE until approved)
--    facility_id is NULL when the palenque is not in the registry yet.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS facility_claims (
  id                    bigserial PRIMARY KEY,
  facility_id           integer REFERENCES facilities(id) ON DELETE SET NULL,
  submitted_name        text NOT NULL,
  municipality          text,
  state                 text,
  claimant_name         text NOT NULL,
  claimant_role         text CHECK (claimant_role IN ('owner','maestro','maestra','representative','other')),
  contact_email         text,
  whatsapp              text,
  instagram_handle      text,
  -- what the producer says (reviewer compares against facilities before approving)
  product_category      text CHECK (product_category IN ('mezcal','mezcal_artesanal','mezcal_ancestral','destilado_de_agave','sotol','other_spirit','unknown')),
  certification_status  text CHECK (certification_status IN ('certified','in_process','not_certified','unknown')),
  certifying_body       text,
  certificate_id        text,
  agave_species         text[],
  crushing_method       text,
  fermentation_vessel   text,
  distillation_vessel   text,
  pit_fuel              text[],
  production_notes      text,
  -- AI-drafted bilingual narrative (always reviewed by a human before publishing)
  narrative_es          text,
  narrative_en          text,
  narrative_ai_generated boolean NOT NULL DEFAULT false,
  -- consent
  consent_listing       boolean NOT NULL DEFAULT false,
  consent_contact       boolean NOT NULL DEFAULT false,
  consent_at            timestamptz,
  -- workflow
  status                text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','needs_info','approved','rejected','duplicate')),
  source                text NOT NULL DEFAULT 'web_form' CHECK (source IN ('web_form','admin_entry')),
  reviewer_notes        text,
  reviewed_by           text,
  reviewed_at           timestamptz,
  created_at            timestamptz NOT NULL DEFAULT now(),
  CHECK (status <> 'approved' OR consent_listing)   -- cannot approve without listing consent
);
CREATE INDEX IF NOT EXISTS facility_claims_status_idx ON facility_claims (status, created_at DESC);
CREATE INDEX IF NOT EXISTS facility_claims_facility_idx ON facility_claims (facility_id);
COMMENT ON TABLE facility_claims IS 'PRIVATE until approved. Contains contact data.';

-- ---------------------------------------------------------------------------
-- Verification (still inside the transaction; read the output before it commits)
-- ---------------------------------------------------------------------------
SELECT column_name FROM information_schema.columns
 WHERE table_schema='public' AND table_name='facilities'
   AND column_name IN ('product_category','certification_status','certifying_body','certificate_id',
                       'certification_source','certification_checked_at','dom_status','claim_status','duplicate_of')
 ORDER BY 1;
SELECT to_regclass('public.facility_contacts') IS NOT NULL AS contacts_table,
       to_regclass('public.facility_claims')   IS NOT NULL AS claims_table,
       (SELECT count(*) FROM facilities)                    AS facilities_rows_unchanged;

COMMIT;

-- ---------------------------------------------------------------------------
-- OPTIONAL backfill - NOT run by this file. Review first, then run separately.
-- Only the unambiguous rows (55 where both DOM booleans are true):
--   UPDATE facilities SET dom_status = 'in_dom'
--    WHERE dom_included IS TRUE AND dom_eligible_municipality IS TRUE;
-- The other ~43 rows (blank, or the two flags disagree) stay 'unknown' until the
-- DOM municipality table from the research step is loaded.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- ROLLBACK (commented). Destroys any data entered in the new tables/columns.
--   BEGIN;
--   DROP TABLE IF EXISTS facility_claims;
--   DROP TABLE IF EXISTS facility_contacts;
--   DROP INDEX IF EXISTS facilities_cert_status_idx;
--   DROP INDEX IF EXISTS facilities_duplicate_of_idx;
--   ALTER TABLE facilities
--     DROP COLUMN IF EXISTS product_category, DROP COLUMN IF EXISTS certification_status,
--     DROP COLUMN IF EXISTS certifying_body, DROP COLUMN IF EXISTS certificate_id,
--     DROP COLUMN IF EXISTS certification_source, DROP COLUMN IF EXISTS certification_checked_at,
--     DROP COLUMN IF EXISTS dom_status, DROP COLUMN IF EXISTS claim_status, DROP COLUMN IF EXISTS duplicate_of;
--   COMMIT;
-- Hard fallback: restore RDS snapshot cv-prod-db-pre-rotation-20261208 (taken before the password rotation).
-- ---------------------------------------------------------------------------
