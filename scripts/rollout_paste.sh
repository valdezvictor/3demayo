#!/bin/bash
# After `git pull` on EC2: apply migration 008 (additive) BEFORE building, because the research-leads API
# now selects research_leads.pasted_text. Then rebuild, restart, smoke-test. Prints no secrets.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
echo "== migration 008 =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/migrations/008_lead_pasted_text.sql 2>&1 || { echo "MIGRATION FAILED, nothing built"; exit 1; }
bash scripts/rebuild.sh
echo "research-leads API without login (expect 401): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/api/admin/research-leads)"
