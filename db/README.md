# db/

SQL for the 3deMayo registry (database `cafevivo_prod` on RDS `cv-prod-db`).

- `queries/` read-only review queries. Safe to run any time.
- `migrations/` numbered, additive-only changes. Read first, take an RDS snapshot, then run once.
- `research/` prompts used to gather registry data. Anything returned is DRAFT until sources are checked.

Run on EC2 (the app's `.env.local` holds `DATABASE_URL`; never print or commit it):

    cd /opt/3demayo/web
    export $(grep ^DATABASE_URL= .env.local | xargs)
    psql "$DATABASE_URL" -X -f db/queries/000_review_queries.sql
    psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/001_certification_and_claims.sql
    psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migrations/002_merge_exact_duplicates.sql   # needs 001 first; idempotent
