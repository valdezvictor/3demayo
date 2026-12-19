#!/bin/bash
# After `git pull` on EC2: migration 016 (brand owners + edit requests), rebuild, smoke-test.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
echo "== migration 016 =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/migrations/016_brand_owners.sql 2>&1 | grep -v NOTICE || { echo "MIGRATION FAILED, nothing built"; exit 1; }
mkdir -p /opt/3demayo/uploads/brands
bash scripts/rebuild.sh
echo "owner API without login (expect 401): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/api/owner)"
echo "claims admin API without login (expect 401): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/api/admin/brand-claims)"
echo "mi-marca page (expect 200): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/mi-marca)"
echo "marcas (expect 200): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/marcas)"
echo "private fields in public API (expect 0): $(curl -s http://localhost:3003/api/marcas | grep -c -i 'owner_email\|brand_owners\|contact_email')"
