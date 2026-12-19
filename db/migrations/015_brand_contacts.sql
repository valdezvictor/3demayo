-- 015: brand_contacts. PRIVATE pipeline of brand owners/people (from your network), separate from facility_contacts
-- because most brands have no palenque listing yet. Never read by any public route.
BEGIN;
SET lock_timeout = '5s';
CREATE TABLE IF NOT EXISTS brand_contacts (
  id               bigserial PRIMARY KEY,
  dedupe_key       text NOT NULL,
  person_name      text,
  brand_name       text,
  brand_id         integer REFERENCES commercial_brands(id) ON DELETE SET NULL,
  email            text,
  phone            text,
  instagram_handle text,
  facebook_url     text,
  website_url      text,
  location         text,
  source           text NOT NULL DEFAULT 'own_network',
  stage            text NOT NULL DEFAULT 'new'
    CHECK (stage IN ('new','invited','replied','claimed','live','declined','do_not_contact')),
  last_contacted_at timestamptz,
  notes            text,
  import_batch     text,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS brand_contacts_dedupe_uq ON brand_contacts (dedupe_key);
CREATE INDEX IF NOT EXISTS brand_contacts_stage_idx ON brand_contacts (stage);
CREATE INDEX IF NOT EXISTS brand_contacts_brand_idx ON brand_contacts (brand_id);
COMMENT ON TABLE brand_contacts IS 'PRIVATE. Personal/business contact data for brand outreach. Admin-only.';
SELECT count(*) AS brand_contacts FROM brand_contacts;
COMMIT;
-- ROLLBACK: DROP TABLE brand_contacts;
