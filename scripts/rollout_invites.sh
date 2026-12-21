#!/bin/bash
# After `git pull` on EC2: migration 018 (brand claim requests + private brand contact), rebuild, smoke-test.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
echo "== migration 018 =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/migrations/018_invites_palenque_claims.sql 2>&1 | grep -v NOTICE || { echo "MIGRATION FAILED, nothing built"; exit 1; }
mkdir -p /opt/3demayo/uploads/brands
bash scripts/rebuild.sh
echo "baja page (expect 200): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/baja)"
if grep -q '^INVITE_POSTAL_ADDRESS=\|INVITE_POSTAL_ADDRESS' /opt/3demayo/ecosystem.config.json 2>/dev/null; then echo 'INVITE_POSTAL_ADDRESS: set'; else echo 'INVITE_POSTAL_ADDRESS: NOT SET (invites will refuse to send until you set it)'; fi
echo "palenque requests admin API (expect 401): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/api/admin/palenque-claim-requests)"
echo "reclamar-palenque page (expect 200): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/reclamar-palenque)"
echo "marcas (expect 200): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/marcas)"
echo "private fields in public API (expect 0): $(curl -s http://localhost:3003/api/marcas | grep -c -i 'owner_email\|brand_owners\|contact_email\|contact_phone\|claim_requests')"
