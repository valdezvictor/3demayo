#!/bin/bash
# After `git pull` on EC2: apply migration 012 (members), rebuild, smoke-test the member endpoint.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
echo "== migration 012 =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/migrations/012_members.sql 2>&1 || { echo "MIGRATION FAILED, nothing built"; exit 1; }
bash scripts/rebuild.sh
echo "member join with a bad email (expect 400): $(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d '{"email":"nope"}' http://localhost:3003/api/member)"
echo "marcas (expect 200): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/marcas)"
