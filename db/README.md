# db/

SQL for the 3deMayo registry (database `cafevivo_prod` on RDS `cv-prod-db`).

- `queries/` read-only review queries. Safe to run any time.
- `migrations/` numbered, additive-only changes. Read first, take an RDS snapshot, then run once.
- `research/` prompts and draft data used to gather registry data. Anything returned is DRAFT until sources are checked.
  - `gemini_task_c_production_methods.md`: prompt for spirit-type checks and production methods.
  - `dom_territory_DRAFT.csv` + `dom_territory_DRAFT_notes.md`: DOM Mezcal territory from DOF resolutions; read the notes for what is unverified.

Run on EC2 (the app's `.env.local` holds `DATABASE_URL`; never print or commit it):

    cd /opt/3demayo/web
    export $(grep ^DATABASE_URL= .env.local | xargs)
    psql "$DATABASE_URL" -X -f db/queries/000_review_queries.sql
    psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/001_certification_and_claims.sql
    psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/002_merge_exact_duplicates.sql   # needs 001 first; idempotent
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/003_normalize_production_vocabulary.sql   # backs up originals to facilities_vocab_backup_20261210 first
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/004_research_leads.sql   # admin work queue table (additive)
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/seeds/001_research_leads.sql        # opening leads from the Task C research (idempotent, no contact data)
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/005_lead_enrichment.sql   # AI enrichment results on research leads (additive)
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/006_invite_hooks.sql          # per-contact invite hook sentences (additive)
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/007_profile_mode.sql          # facilities.profile_mode full/basic (additive; public routes depend on it, apply before deploying)
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/008_lead_pasted_text.sql          # research_leads.pasted_text (additive; apply before deploying)
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/009_verification_level.sql          # facilities.verified_level + species duplicate cleanup (additive; apply before deploying)
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/010_brands.sql          # brand_type, link levels (additive; apply before deploying: scripts/rollout_brands.sh does it)
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/011_brand_expressions.sql   # brand expressions + permissioned bottle images (additive; scripts/rollout_expressions.sh also creates the uploads folder)
- 012 members (free accounts); 013 login_tokens (hashed one-time sign-in links)
- 014 commercial_brands.show_publicly (brand listed without a confirmed palenque)
- 015 brand_contacts (private brand-owner pipeline, CSV import)
- 016 brand_owners + brand_edit_requests + brand descriptions (owner claim flow)
- 017 brand_claim_requests + commercial_brands.contact_email/contact_phone (private)
- 018 email_suppressions + palenque_claim_requests
- 019 member_favorites (saved shelf)
- 020 palenque_owners + palenque_edit_requests (palenque owner sign-in)
- 021 newsletter_sends + newsletter_deliveries (admin newsletter send tool)
