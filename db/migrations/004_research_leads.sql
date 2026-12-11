-- 004_research_leads.sql
-- Adds the research_leads table used by /admin/research-leads. Additive only: no existing table is touched.
-- A "lead" is a finding that needs a closer look (a source page to check, a spirit type to confirm,
-- a suspected duplicate) before anything is written to the registry.
-- Run:  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/004_research_leads.sql
-- Safe to re-run.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

CREATE TABLE IF NOT EXISTS research_leads (
  id           bigserial PRIMARY KEY,
  lead_key     text UNIQUE,   -- optional stable key so seed files can be re-run without duplicates
  facility_id  integer REFERENCES facilities(id) ON DELETE SET NULL,
  title        text NOT NULL,
  lead_type    text NOT NULL DEFAULT 'other'
    CHECK (lead_type IN ('source_check','spirit_type_check','duplicate_check','dom_check','data_fix','contact_lookup','other')),
  source_url   text CHECK (source_url IS NULL OR source_url ~* '^https?://'),
  note         text,
  status       text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new','checking','works','dead_end','applied')),
  result_note  text,
  created_by   text NOT NULL DEFAULT 'admin',
  checked_at   timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS research_leads_status_idx   ON research_leads (status);
CREATE INDEX IF NOT EXISTS research_leads_facility_idx ON research_leads (facility_id);
COMMENT ON TABLE research_leads IS 'Admin work queue: findings to check before they touch the registry. No contact data here.';

SELECT to_regclass('public.research_leads') IS NOT NULL AS research_leads_table,
       (SELECT count(*) FROM facilities) AS facilities_rows_unchanged;

COMMIT;

-- ROLLBACK (destroys any leads entered):
--   DROP TABLE IF EXISTS research_leads;
