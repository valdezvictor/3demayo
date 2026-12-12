-- 006: per-contact invite "hook" sentence in each language. Additive; rollback at the bottom.
BEGIN;
SET lock_timeout = '5s';
SET statement_timeout = '30s';
ALTER TABLE facility_contacts
  ADD COLUMN IF NOT EXISTS invite_hook_es text,
  ADD COLUMN IF NOT EXISTS invite_hook_en text;
COMMENT ON COLUMN facility_contacts.invite_hook_es IS 'One personal sentence (Spanish) inserted into the invite text. PRIVATE outreach data.';
COMMENT ON COLUMN facility_contacts.invite_hook_en IS 'One personal sentence (English) inserted into the invite text. PRIVATE outreach data.';
COMMIT;
-- Rollback: ALTER TABLE facility_contacts DROP COLUMN IF EXISTS invite_hook_es, DROP COLUMN IF EXISTS invite_hook_en;
