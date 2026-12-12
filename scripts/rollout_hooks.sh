#!/bin/bash
# After `git pull` on EC2: apply migration 006 (additive), rebuild, restart, smoke-test. Prints no secrets.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
echo "== migration 006 =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/migrations/006_invite_hooks.sql 2>&1 || { echo "MIGRATION FAILED, nothing built"; exit 1; }
bash scripts/rebuild.sh
echo "hook endpoint without login (expect 401): $(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'content-type: application/json' -d '{}' http://localhost:3003/api/admin/contacts/hook)"
