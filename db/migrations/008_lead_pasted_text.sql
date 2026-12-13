-- 008: text pasted into a research lead (for example a Facebook About section) so it can be read like a web page.
-- Additive; rollback at the bottom.
BEGIN;
SET lock_timeout = '5s';
SET statement_timeout = '30s';
ALTER TABLE research_leads ADD COLUMN IF NOT EXISTS pasted_text text;
DO $$ BEGIN
  ALTER TABLE research_leads ADD CONSTRAINT research_leads_pasted_text_len CHECK (pasted_text IS NULL OR char_length(pasted_text) <= 20000);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
COMMENT ON COLUMN research_leads.pasted_text IS 'Text the admin copied from a page that cannot be fetched (social About sections). PRIVATE. Read by the enrichment like a page; quotes are checked against it.';
SELECT count(*) AS leads, count(pasted_text) AS with_pasted_text FROM research_leads;
COMMIT;
-- Rollback: ALTER TABLE research_leads DROP CONSTRAINT IF EXISTS research_leads_pasted_text_len, DROP COLUMN IF EXISTS pasted_text;
