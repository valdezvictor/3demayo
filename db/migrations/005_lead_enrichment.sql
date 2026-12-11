-- 005: AI enrichment results stored on research leads. Additive; rollback at the bottom.
BEGIN;
SET lock_timeout = '5s';
SET statement_timeout = '30s';
ALTER TABLE research_leads
  ADD COLUMN IF NOT EXISTS enrichment jsonb,        -- {"anthropic": {...pass...}, "gemini": {...pass...}}
  ADD COLUMN IF NOT EXISTS enriched_at timestamptz;
COMMENT ON COLUMN research_leads.enrichment IS 'Draft findings per AI pass, each with the exact quote and source URL. Never applied to the registry automatically.';
COMMIT;
-- Rollback: ALTER TABLE research_leads DROP COLUMN IF EXISTS enrichment, DROP COLUMN IF EXISTS enriched_at;
