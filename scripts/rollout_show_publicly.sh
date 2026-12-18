#!/bin/bash
# After `git pull` on EC2: migration 014 (brand Show publicly switch), rebuild, smoke-test.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
echo "== migration 014 =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/migrations/014_brand_show_publicly.sql 2>&1 | grep -v NOTICE || { echo "MIGRATION FAILED, nothing built"; exit 1; }
bash scripts/rebuild.sh
echo "marcas (expect 200): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/marcas)"
echo "unknown brand (expect 404): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/marcas/no-such-brand-xyz)"
echo "private fields in public API (expect 0): $(curl -s http://localhost:3003/api/marcas | grep -c -i 'contact_email\|us_importer\|link_note\|show_publicly')"
