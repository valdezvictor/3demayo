#!/bin/bash
# After `git pull` on EC2: apply migration 005 (additive), rebuild, restart, smoke-test. Prints no secrets.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
echo "== migration 005 =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/migrations/005_lead_enrichment.sql 2>&1 || { echo "MIGRATION FAILED, nothing built"; exit 1; }
echo "== keys configured? (names only) =="
for k in ANTHROPIC_API_KEY GEMINI_API_KEY GEMINI_MODEL; do
  if grep -q "^$k=." .env.local; then echo "$k: set"; else echo "$k: NOT set"; fi
done
bash scripts/rebuild.sh
echo "enrich endpoint without login (expect 401): $(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'content-type: application/json' -d '{}' http://localhost:3003/api/admin/research-leads/enrich)"
