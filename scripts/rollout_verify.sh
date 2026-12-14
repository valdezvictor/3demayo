#!/bin/bash
# After `git pull` on EC2: apply migration 009 (additive + species cleanup) BEFORE building, because the public
# and admin routes now select facilities.verified_level. Then rebuild, restart, smoke-test. Prints no secrets.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
echo "== migration 009 =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/migrations/009_verification_level.sql 2>&1 || { echo "MIGRATION FAILED, nothing built"; exit 1; }
bash scripts/rebuild.sh
echo "verification endpoint without login (expect 401): $(curl -s -o /dev/null -w '%{http_code}' -X PATCH http://localhost:3003/api/admin/facility-verification)"
echo "don mateo species (expect no duplicates): $(curl -s http://localhost:3003/api/palenques/vinata-don-mateo | python3 -c "import json,sys; d=json.load(sys.stdin); print(d.get('agave_species') or d.get('palenque',{}).get('agave_species'))")"
