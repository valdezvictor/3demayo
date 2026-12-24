#!/bin/bash
# After `git pull` on EC2: migration 020 (palenque owners), rebuild, smoke-test.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
echo "== migration 020 =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/migrations/020_palenque_owners.sql 2>&1 | grep -v NOTICE || { echo "MIGRATION FAILED, nothing built"; exit 1; }
bash scripts/rebuild.sh
echo "owner palenque API signed out (expect 401): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/api/owner/palenque)"
echo "admin palenque edits API signed out (expect 401): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/api/admin/palenque-edits)"
echo "admin palenque owners API signed out (expect 401): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/api/admin/palenque-owners)"
echo "mi-palenque page (expect 200): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/mi-palenque)"
echo "palenques/marcas (expect 200 200): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/palenques) $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/marcas)"
