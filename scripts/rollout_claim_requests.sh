#!/bin/bash
# After `git pull` on EC2: migration 017 (brand claim requests + private brand contact), rebuild, smoke-test.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
echo "== migration 017 =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/migrations/017_brand_claim_requests.sql 2>&1 | grep -v NOTICE || { echo "MIGRATION FAILED, nothing built"; exit 1; }
mkdir -p /opt/3demayo/uploads/brands
bash scripts/rebuild.sh
echo "owner API without login (expect 401): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/api/owner)"
echo "claim requests admin API (expect 401): $(curl -s -o /dev/null -w "%{http_code}" http://localhost:3003/api/admin/brand-claim-requests)"
echo "reclamar-marca page (expect 200): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/reclamar-marca)"
echo "marcas (expect 200): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/marcas)"
echo "private fields in public API (expect 0): $(curl -s http://localhost:3003/api/marcas | grep -c -i 'owner_email\|brand_owners\|contact_email\|contact_phone\|claim_requests')"
